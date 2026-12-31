-- 0.18.0.4: home page choices (tool titles, public boards, clock and timeline designs) and social links.
-- Run once, after every earlier migration.

-- Admins choose the home page and the session designs. The app validates the content; here only shape and size.
alter table public.site_settings
  add column config jsonb not null default '{}'::jsonb
  check (jsonb_typeof(config) = 'object' and pg_column_size(config) < 8000);
grant update (config) on public.site_settings to authenticated;

-- Social links of the footer. Everyone reads the visible ones; only the Owner writes.
create table public.site_social (
  platform text primary key check (platform in ('telegram', 'instagram', 'youtube', 'discord', 'x')),
  url text not null default '' check (url = '' or url ~ '^https://[^\s<>"'']{3,200}$'),
  visible boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.site_social enable row level security;
-- anon cannot execute has_role, so visitors get their own policy.
create policy site_social_read_visitor on public.site_social for select to anon using (visible and url <> '');
create policy site_social_read_member on public.site_social for select to authenticated
  using ((visible and url <> '') or public.has_role('owner'));
create policy site_social_update on public.site_social for update to authenticated
  using (public.has_role('owner')) with check (public.has_role('owner'));
grant select on public.site_social to anon, authenticated;
revoke insert, update, delete on public.site_social from anon, authenticated;
grant update (url, visible, updated_at) on public.site_social to authenticated;

insert into public.site_social (platform) values ('telegram'), ('instagram'), ('youtube'), ('discord'), ('x');

create trigger site_social_audit after update on public.site_social
  for each row execute function public.audit_row('platform');
