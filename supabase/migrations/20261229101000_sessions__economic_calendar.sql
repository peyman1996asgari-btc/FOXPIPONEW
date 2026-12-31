-- 0.18.0.4: economic calendar of the sessions module.
-- The database itself downloads the calendar (extensions "http" and "pg_cron"), so visitors never call the
-- data provider, no key is stored in the site and no Edge Function has to be deployed.
-- Run once, after every earlier migration.

create extension if not exists http with schema extensions;
create extension if not exists pg_cron;

create table public.econ_events (
  id text primary key check (char_length(id) between 1 and 160),
  source text not null check (source in ('biquote', 'forexfactory', 'manual')),
  at timestamptz not null,
  exact_time boolean not null default true,
  country text not null default '' check (char_length(country) <= 3),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  name text not null check (char_length(name) between 1 and 200),
  importance smallint not null check (importance between 1 and 3),
  kind text not null default 'indicator' check (kind in ('indicator', 'event', 'holiday')),
  unit text not null default '' check (char_length(unit) <= 30),
  multiplier text not null default '' check (char_length(multiplier) <= 30),
  actual numeric,
  forecast numeric,
  previous numeric,
  -- Chosen by the admins; a download never overwrites these.
  hidden boolean not null default false,
  importance_override smallint check (importance_override between 1 and 3),
  note_fa text check (char_length(note_fa) <= 600),
  note_en text check (char_length(note_en) <= 600),
  fetched_at timestamptz not null default now()
);
create index econ_events_at_idx on public.econ_events (at);
alter table public.econ_events enable row level security;

create table public.econ_config (
  id boolean primary key default true check (id),
  enabled boolean not null default true,
  source text not null default 'biquote' check (source in ('biquote', 'forexfactory')),
  currencies text[] not null default array['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD', 'CNY']
    check (array_length(currencies, 1) between 1 and 20),
  -- How long a published result keeps its icon.
  result_minutes integer not null default 60 check (result_minutes between 5 and 720),
  -- How long before a release the clock announces it.
  before_minutes integer not null default 60 check (before_minutes between 5 and 720),
  last_run timestamptz,
  last_count integer,
  last_error text
);
alter table public.econ_config enable row level security;
insert into public.econ_config (id) values (true);

create policy econ_config_read on public.econ_config for select to anon, authenticated using (true);
create policy econ_config_update on public.econ_config for update to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
grant select on public.econ_config to anon, authenticated;
revoke insert, update, delete on public.econ_config from anon, authenticated;
grant update (enabled, source, currencies, result_minutes, before_minutes) on public.econ_config to authenticated;

-- Public market information: visitors read it too, while the sessions module is open.
create policy econ_events_visitor on public.econ_events for select to anon
  using (not hidden and exists (
    select 1 from public.module_state m where m.module_id = 'sessions' and m.status = 'enabled'));
create policy econ_events_member on public.econ_events for select to authenticated
  using ((not hidden and public.module_is_enabled('sessions')) or public.has_role('admin'));
create policy econ_events_insert on public.econ_events for insert to authenticated
  with check (public.has_role('admin') and source = 'manual');
create policy econ_events_update on public.econ_events for update to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
create policy econ_events_delete on public.econ_events for delete to authenticated
  using (public.has_role('admin') and source = 'manual');
grant select on public.econ_events to anon, authenticated;
revoke insert, update, delete on public.econ_events from anon, authenticated;
grant insert (id, source, at, exact_time, country, currency, name, importance, kind, forecast, previous, actual,
  note_fa, note_en) on public.econ_events to authenticated;
grant update (hidden, importance_override, note_fa, note_en, actual, forecast, previous)
  on public.econ_events to authenticated;
grant delete on public.econ_events to authenticated;

-- A number from the feed, or null for anything else ("3.2%", "", "n/a").
create function public.econ_number(value text) returns numeric
language plpgsql immutable set search_path = '' as $$
declare
  t text := replace(replace(btrim(coalesce(value, '')), ',', ''), '%', '');
begin
  -- "120K" stays 120; the K is kept separately as the multiplier.
  t := regexp_replace(t, '[kKmMbBtT]$', '');
  if t !~ '^[-+]?[0-9]+(\.[0-9]+)?$' then
    return null;
  end if;
  return t::numeric;
end $$;

-- Stores one downloaded calendar. Bad rows are skipped, never guessed.
create function public.econ_ingest(payload jsonb, feed text) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  item jsonb;
  stored integer := 0;
  wanted text[];
  v_id text; v_at timestamptz; v_currency text; v_name text; v_importance smallint; v_kind text;
  v_unit text; v_multiplier text;
begin
  if jsonb_typeof(payload) <> 'array' or feed not in ('biquote', 'forexfactory') then
    raise exception 'invalid calendar payload' using errcode = '22023';
  end if;
  select currencies into wanted from public.econ_config where id;

  for item in select value from jsonb_array_elements(payload) limit 3000 loop
    begin
      if feed = 'biquote' then
        v_name := item ->> 'name';
        v_at := (item ->> 'time')::timestamptz;
        v_currency := upper(item ->> 'currency');
        v_id := 'bq:' || coalesce(item ->> 'eventId', md5(v_name || v_currency)) || ':' ||
          extract(epoch from v_at)::bigint;
        v_importance := case lower(item ->> 'importance') when 'high' then 3 when 'medium' then 2 else 1 end;
        v_kind := case when item ->> 'type' in ('event', 'holiday') then item ->> 'type' else 'indicator' end;
        v_unit := lower(left(coalesce(item ->> 'unit', ''), 30));
        v_multiplier := lower(left(coalesce(item ->> 'multiplier', ''), 30));
      else
        v_name := item ->> 'title';
        v_at := (item ->> 'date')::timestamptz;
        v_currency := upper(item ->> 'country');
        v_id := 'ff:' || md5(v_name || '|' || v_currency || '|' || (item ->> 'date'));
        v_importance := case item ->> 'impact' when 'High' then 3 when 'Medium' then 2 else 1 end;
        v_kind := case when item ->> 'impact' = 'Holiday' then 'holiday' else 'indicator' end;
        v_unit := case when coalesce(item ->> 'forecast', item ->> 'previous', '') like '%\%' then 'percent' else '' end;
        v_multiplier := case lower(right(coalesce(nullif(item ->> 'forecast', ''), item ->> 'previous', ''), 1))
          when 'k' then 'thousands' when 'm' then 'millions' when 'b' then 'billions' when 't' then 'trillions'
          else '' end;
      end if;
      if v_name is null or v_at is null or v_currency is null or not (v_currency = any (wanted)) then
        continue;
      end if;
      insert into public.econ_events as e (id, source, at, exact_time, country, currency, name, importance, kind,
        unit, multiplier, actual, forecast, previous, fetched_at)
      values (v_id, feed, v_at, coalesce(item ->> 'timeMode', 'exact') = 'exact',
        left(coalesce(item ->> 'countryCode', ''), 3), v_currency, left(v_name, 200), v_importance, v_kind,
        v_unit, v_multiplier, public.econ_number(item ->> 'actual'), public.econ_number(item ->> 'forecast'),
        public.econ_number(item ->> 'previous'), now())
      on conflict (id) do update set
        at = excluded.at, exact_time = excluded.exact_time, name = excluded.name,
        importance = excluded.importance, unit = excluded.unit, multiplier = excluded.multiplier,
        actual = coalesce(excluded.actual, e.actual), forecast = coalesce(excluded.forecast, e.forecast),
        previous = coalesce(excluded.previous, e.previous), fetched_at = now();
      stored := stored + 1;
    exception when others then
      -- One unreadable row must not lose the rest of the week.
      null;
    end;
  end loop;
  return stored;
end $$;
revoke all on function public.econ_ingest(jsonb, text) from public, anon, authenticated;

-- Downloads and stores. Called by the schedule below; the result is written to econ_config.
create function public.econ_refresh() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  cfg public.econ_config%rowtype;
  address text;
  answer extensions.http_response;
  stored integer;
begin
  select * into cfg from public.econ_config where id;
  if not cfg.enabled then
    return 0;
  end if;
  if cfg.source = 'biquote' then
    address := 'https://biquote.io/api/calendar';
  else
    -- This export refuses frequent requests, so it is asked at most every 30 minutes.
    if cfg.last_run > now() - interval '30 minutes' and cfg.last_error is null then
      return 0;
    end if;
    address := 'https://nfs.faireconomy.media/ff_calendar_thisweek.json';
  end if;
  begin
    perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '20');
    answer := extensions.http_get(address);
    if answer.status <> 200 then
      raise exception 'HTTP %', answer.status;
    end if;
    stored := public.econ_ingest(answer.content::jsonb, cfg.source);
    update public.econ_config set last_run = now(), last_count = stored, last_error = null where id;
    delete from public.econ_events where source <> 'manual' and at < now() - interval '45 days';
    return stored;
  exception when others then
    update public.econ_config set last_run = now(), last_error = left(sqlerrm, 200) where id;
    return -1;
  end;
end $$;
revoke all on function public.econ_refresh() from public, anon, authenticated;

-- The "update now" button of the admin page.
create function public.econ_refresh_now() returns integer
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('admin') then
    raise exception 'admins only' using errcode = '42501';
  end if;
  if exists (select 1 from public.econ_config where id and last_run > now() - interval '1 minute') then
    raise exception 'too soon' using errcode = 'P0001';
  end if;
  return public.econ_refresh();
end $$;
revoke all on function public.econ_refresh_now() from public, anon;
grant execute on function public.econ_refresh_now() to authenticated;

-- Every five minutes, so a published result appears soon after the release.
select cron.schedule('foxpipo-econ-calendar', '*/5 * * * *', 'select public.econ_refresh()');
-- First download now.
select public.econ_refresh();
