-- FOXPIPO core bootstrap (milestone M4).
-- Tables: profiles, user_roles, module_state, audit_log, system_alerts.
-- Rule R6: every table has RLS enabled, explicit policies and a test (supabase/tests).
-- Roles are never read from user metadata (the user can edit it); only from user_roles.

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  preferences jsonb not null default '{}'::jsonb check (pg_column_size(preferences) < 4000),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy profiles_select_own on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- A person can change only display_name and preferences; id and created_at are fixed.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (display_name, preferences) on public.profiles to authenticated;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Roles. "user" is implicit. Only the SQL Editor or the service role can grant admin/owner.
-- ---------------------------------------------------------------------------
create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'owner')),
  primary key (user_id, role)
);

alter table public.user_roles enable row level security;

create policy user_roles_select_own on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));
-- No write policy on purpose: the client can never grant itself a role.
revoke insert, update, delete on public.user_roles from anon, authenticated;

create function public.has_role(required text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and (role = required or role = 'owner')
  );
$$;

revoke all on function public.has_role(text) from public, anon;
grant execute on function public.has_role(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Module state (decision D17: a new module always starts "disabled")
-- ---------------------------------------------------------------------------
create table public.module_state (
  module_id text primary key check (module_id ~ '^[a-z][a-z0-9-]{1,31}$'),
  status text not null default 'disabled' check (status in ('enabled', 'disabled', 'updating')),
  message jsonb check (message is null or pg_column_size(message) < 1200), -- {"fa":"...","en":"..."}
  eta timestamptz,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);

alter table public.module_state enable row level security;

create policy module_state_read on public.module_state for select to anon, authenticated using (true);
create policy module_state_admin_update on public.module_state for update to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));

-- There is no insert policy: rows are created by each module's own migration (section 7.1 of the standard).
-- An admin can change only status, message and eta; module_id never changes.
revoke insert, update, delete on public.module_state from anon, authenticated;
grant update (status, message, eta) on public.module_state to authenticated;

-- Fail closed: a module without a row counts as not enabled. Admins can always write.
create function public.module_is_enabled(mid text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select status = 'enabled' from public.module_state where module_id = mid), false)
    or public.has_role('admin');
$$;

revoke all on function public.module_is_enabled(text) from public, anon;
grant execute on function public.module_is_enabled(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Audit log. Written only by the trigger below; read by admins.
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid,
  action text not null,
  entity text not null,
  entity_id text,
  old_row jsonb,
  new_row jsonb
);

alter table public.audit_log enable row level security;

create policy audit_log_admin_read on public.audit_log for select to authenticated
  using (public.has_role('admin'));
revoke insert, update, delete on public.audit_log from anon, authenticated;

create function public.module_state_stamp() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;

create trigger module_state_stamp before update on public.module_state
  for each row execute function public.module_state_stamp();

create function public.module_state_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.audit_log (actor, action, entity, entity_id, old_row, new_row)
  values ((select auth.uid()), 'module_state.update', 'module_state', new.module_id, to_jsonb(old), to_jsonb(new));
  return new;
end $$;

create trigger module_state_audit after update on public.module_state
  for each row execute function public.module_state_audit();

-- ---------------------------------------------------------------------------
-- System alerts (own rows only; only read_at can change)
-- ---------------------------------------------------------------------------
create table public.system_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  module_id text not null check (module_id ~ '^[a-z][a-z0-9-]{1,31}$'),
  severity text not null check (severity in ('info', 'warning', 'critical')),
  message_key text not null check (message_key ~ '^[a-z0-9_.:-]{3,100}$'),
  params jsonb not null default '{}'::jsonb check (pg_column_size(params) < 2000),
  dedupe_key text check (char_length(dedupe_key) <= 100),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (user_id, dedupe_key)
);

create index system_alerts_user_created_idx on public.system_alerts (user_id, created_at desc);

alter table public.system_alerts enable row level security;

create policy system_alerts_select_own on public.system_alerts for select to authenticated
  using (user_id = (select auth.uid()));
create policy system_alerts_insert_own on public.system_alerts for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy system_alerts_update_own on public.system_alerts for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy system_alerts_delete_own on public.system_alerts for delete to authenticated
  using (user_id = (select auth.uid()));

revoke update on public.system_alerts from authenticated;
grant update (read_at) on public.system_alerts to authenticated; -- only read_at can be edited
