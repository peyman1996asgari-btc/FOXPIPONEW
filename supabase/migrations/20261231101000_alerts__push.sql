-- 0.18.0.5: push notifications on phones (installed web app).
-- Run once, after every earlier migration. Then deploy the Edge Function "push-send" (see docs/PUSH_SETUP.md).

create extension if not exists http with schema extensions;
create extension if not exists pg_cron;

-- What the admins choose. The public key is public by design (browsers need it to subscribe).
create table public.push_settings (
  id boolean primary key default true check (id),
  enabled boolean not null default true,
  news boolean not null default true,
  trades boolean not null default true,
  announcements boolean not null default true,
  -- How long before a high-impact release the notification goes out.
  news_minutes integer not null default 15 check (news_minutes between 5 and 120),
  public_key text not null default '' check (char_length(public_key) <= 200),
  updated_at timestamptz not null default now()
);
alter table public.push_settings enable row level security;
insert into public.push_settings (id) values (true);
create policy push_settings_read on public.push_settings for select to authenticated using (true);
create policy push_settings_update on public.push_settings for update to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
revoke all on public.push_settings from anon;
revoke insert, update, delete on public.push_settings from authenticated;
grant update (enabled, news, trades, announcements, news_minutes, updated_at) on public.push_settings to authenticated;

-- Keys of the sender. No grants at all: only the Edge Function (service role) and the database job read them.
create table public.push_secrets (
  id boolean primary key default true check (id),
  public_key text not null default '',
  private_key text not null default '',
  function_url text not null default '',
  cron_token text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
);
alter table public.push_secrets enable row level security;
insert into public.push_secrets (id) values (true);
revoke all on public.push_secrets from anon, authenticated;

-- One row per device. The address must belong to a browser push service, so the sender cannot be aimed elsewhere.
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint text not null unique check (
    char_length(endpoint) <= 1000 and endpoint ~
    '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+(\.[a-z0-9-]+)*\.(push\.apple\.com|notify\.windows\.com))/'),
  p256dh text not null check (char_length(p256dh) between 20 and 200),
  auth text not null check (char_length(auth) between 8 and 100),
  lang text not null default 'fa' check (lang in ('fa', 'en')),
  news boolean not null default true,
  trades boolean not null default true,
  announcements boolean not null default true,
  created_at timestamptz not null default now()
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
create policy push_subscriptions_select_own on public.push_subscriptions for select to authenticated
  using (user_id = (select auth.uid()));
create policy push_subscriptions_update_own on public.push_subscriptions for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy push_subscriptions_delete_own on public.push_subscriptions for delete to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.push_subscriptions from anon;
revoke insert, update on public.push_subscriptions from authenticated;
grant update (news, trades, announcements, lang) on public.push_subscriptions to authenticated;

-- Registers this device for the signed-in person. A device belongs to whoever signed in on it last.
create function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_lang text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  delete from public.push_subscriptions where endpoint = p_endpoint;
  -- At most ten devices per person: the oldest makes room.
  delete from public.push_subscriptions where id in (
    select id from public.push_subscriptions where user_id = me order by created_at desc offset 9);
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, lang)
  values (me, p_endpoint, p_p256dh, p_auth, case when p_lang = 'en' then 'en' else 'fa' end);
end $$;
revoke all on function public.push_subscribe(text, text, text, text) from public, anon;
grant execute on function public.push_subscribe(text, text, text, text) to authenticated;

-- What was already sent, so nothing arrives twice.
create table public.push_sent (
  key text primary key check (char_length(key) <= 200),
  sent_at timestamptz not null default now()
);
alter table public.push_sent enable row level security;
revoke all on public.push_sent from anon, authenticated;

-- Wakes the sender every minute, only when it is set up and somebody has subscribed.
create function public.push_tick() returns void
language plpgsql security definer set search_path = '' as $$
declare
  target text;
  token text;
begin
  select function_url, cron_token into target, token from public.push_secrets;
  if coalesce(target, '') = ''
     or not exists (select 1 from public.push_settings where enabled)
     or not exists (select 1 from public.push_subscriptions) then
    return;
  end if;
  delete from public.push_sent where sent_at < now() - interval '7 days';
  begin
    perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '20000');
  exception when others then
    null;
  end;
  perform extensions.http((
    'POST', target, array[extensions.http_header('x-cron-token', token)], 'application/json', '{"action":"tick"}'
  )::extensions.http_request);
end $$;
revoke all on function public.push_tick() from public, anon, authenticated;

select cron.schedule('foxpipo-push', '* * * * *', 'select public.push_tick()');
