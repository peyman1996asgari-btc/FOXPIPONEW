-- M6 analytics: privacy-first site statistics, stored in our own database (free, no third-party service).
-- What is stored, and nothing more:
--   * page views: time, an anonymous random visitor id made by the browser, and a normalized path (no query, no ids)
--   * sign-ins:   user id + the time of a real sign-in (from auth.users.last_sign_in_at)
--   * active days: user id + a day, at most one row per person per day
-- NOT stored: IP address, e-mail, user agent, referrer, query strings, page content.
-- Tables have RLS and no policy: clients cannot read or write them. Writing goes through the two RPCs below
-- (throttled), reading through analytics_summary(), which only admin/owner may call.

create table public.analytics_page_views (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  visitor_id uuid not null,
  path text not null check (char_length(path) <= 120 and path ~ '^/[A-Za-z0-9/_:.-]*$')
);
create index analytics_page_views_at_idx on public.analytics_page_views (at desc);
create index analytics_page_views_visitor_idx on public.analytics_page_views (visitor_id, path, at desc);

create table public.analytics_sign_ins (
  user_id uuid not null references auth.users(id) on delete cascade,
  signed_in_at timestamptz not null,
  primary key (user_id, signed_in_at)
);
create index analytics_sign_ins_at_idx on public.analytics_sign_ins (signed_in_at desc);

create table public.analytics_active_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);
create index analytics_active_days_day_idx on public.analytics_active_days (day);

alter table public.analytics_page_views enable row level security;
alter table public.analytics_sign_ins enable row level security;
alter table public.analytics_active_days enable row level security;
revoke all on public.analytics_page_views, public.analytics_sign_ins, public.analytics_active_days from anon, authenticated;

-- Records one page view. Bad input is ignored. The same visitor and path within 30 seconds counts once (refresh),
-- and one visitor id is limited to 300 views per hour.
create function public.analytics_track_view(p_path text, p_visitor uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_path is null or p_visitor is null
     or char_length(p_path) > 120 or p_path !~ '^/[A-Za-z0-9/_:.-]*$' then
    return;
  end if;
  if exists (
    select 1 from public.analytics_page_views v
    where v.visitor_id = p_visitor and v.path = p_path and v.at > now() - interval '30 seconds'
  ) then
    return;
  end if;
  if (
    select count(*) from public.analytics_page_views v
    where v.visitor_id = p_visitor and v.at > now() - interval '1 hour'
  ) >= 300 then
    return;
  end if;
  insert into public.analytics_page_views (visitor_id, path) values (p_visitor, p_path);
end $$;

-- Called by a signed-in browser when its session starts. Idempotent: a restored session adds nothing new.
create function public.analytics_note_session() returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  last_in timestamptz;
begin
  if uid is null then
    return;
  end if;
  select u.last_sign_in_at into last_in from auth.users u where u.id = uid;
  if last_in is not null then
    insert into public.analytics_sign_ins (user_id, signed_in_at) values (uid, last_in) on conflict do nothing;
  end if;
  insert into public.analytics_active_days (user_id, day) values (uid, (now() at time zone 'utc')::date)
  on conflict do nothing;
end $$;

-- The numbers for the admin page. Days are UTC days; the first week/month bucket may be partial.
create function public.analytics_summary(p_range_days integer default 30, p_bucket text default 'day')
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  since_ts timestamp;
  since_tz timestamptz;
  result jsonb;
begin
  if not public.has_role('admin') then
    raise exception 'admins only' using errcode = '42501';
  end if;
  if p_range_days is null or p_range_days not between 1 and 366 then
    raise exception 'invalid range' using errcode = '22023';
  end if;
  if p_bucket is null or p_bucket not in ('day', 'week', 'month') then
    raise exception 'invalid bucket' using errcode = '22023';
  end if;
  since_ts := date_trunc('day', now() at time zone 'utc') - (p_range_days - 1) * interval '1 day';
  since_tz := since_ts at time zone 'utc';

  select jsonb_build_object(
    'generated_at', now(),
    'range_days', p_range_days,
    'bucket', p_bucket,
    'since', since_tz,
    'totals', jsonb_build_object(
      'page_views', (select count(*) from public.analytics_page_views where at >= since_tz),
      'unique_visitors', (select count(distinct visitor_id) from public.analytics_page_views where at >= since_tz),
      'registered_users', (select count(*) from auth.users where deleted_at is null),
      'new_signups', (select count(*) from auth.users where deleted_at is null and created_at >= since_tz),
      'confirmed_signups', (select count(*) from auth.users where deleted_at is null and email_confirmed_at >= since_tz),
      'active_users', (select count(distinct user_id) from public.analytics_active_days where day >= since_ts::date),
      'sign_ins', (select count(*) from public.analytics_sign_ins where signed_in_at >= since_tz)
    ),
    'top_pages', (
      select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from (
        select v.path, count(*) as views, count(distinct v.visitor_id) as visitors
        from public.analytics_page_views v
        where v.at >= since_tz
        group by v.path
        order by count(*) desc, v.path
        limit 10
      ) t
    ),
    'series', (
      with b as (
        select generate_series(
          date_trunc(p_bucket, since_ts),
          date_trunc(p_bucket, now() at time zone 'utc'),
          ('1 ' || p_bucket)::interval
        ) as t
      ),
      pv as (
        select date_trunc(p_bucket, v.at at time zone 'utc') as t,
               count(*) as views, count(distinct v.visitor_id) as visitors
        from public.analytics_page_views v where v.at >= since_tz group by 1
      ),
      su as (
        select date_trunc(p_bucket, u.created_at at time zone 'utc') as t, count(*) as n
        from auth.users u where u.deleted_at is null and u.created_at >= since_tz group by 1
      ),
      si as (
        select date_trunc(p_bucket, s.signed_in_at at time zone 'utc') as t, count(*) as n
        from public.analytics_sign_ins s where s.signed_in_at >= since_tz group by 1
      )
      select coalesce(jsonb_agg(jsonb_build_object(
        't', b.t,
        'views', coalesce(pv.views, 0),
        'visitors', coalesce(pv.visitors, 0),
        'signups', coalesce(su.n, 0),
        'sign_ins', coalesce(si.n, 0)
      ) order by b.t), '[]'::jsonb)
      from b
      left join pv on pv.t = b.t
      left join su on su.t = b.t
      left join si on si.t = b.t
    )
  ) into result;
  return result;
end $$;

revoke all on function public.analytics_track_view(text, uuid) from public;
revoke all on function public.analytics_note_session() from public, anon;
revoke all on function public.analytics_summary(integer, text) from public, anon;
grant execute on function public.analytics_track_view(text, uuid) to anon, authenticated;
grant execute on function public.analytics_note_session() to authenticated;
grant execute on function public.analytics_summary(integer, text) to authenticated;
