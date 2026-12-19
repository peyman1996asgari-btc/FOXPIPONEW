-- Section 17.3 and decision D17: every feature module is registered "disabled"; closed modules block writes for ordinary users only.
begin;
create extension if not exists pgtap with schema extensions;
select plan(15);
-- Helpers (temporary, gone at rollback). try() runs a statement as the current role and returns "ok" or the SQLSTATE;
-- rows() returns how many rows a statement changed (-1 on error); seen() returns how many rows a select shows (-1 on error).
create function pg_temp.try(q text) returns text language plpgsql as $$
begin execute q; return 'ok'; exception when others then return sqlstate; end $$;
create function pg_temp.rows(q text) returns bigint language plpgsql as $$
declare n bigint; begin execute q; get diagnostics n = row_count; return n; exception when others then return -1; end $$;
create function pg_temp.seen(q text) returns bigint language plpgsql as $$
declare n bigint; begin execute 'select count(*) from (' || q || ') s' into n; return n; exception when others then return -1; end $$;
create temp table res (k text primary key, v text);
grant all on res to public;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'admin@example.test'),
  ('00000000-0000-0000-0000-00000000000d', 'owner@example.test');
insert into public.user_roles (user_id, role) values
  ('00000000-0000-0000-0000-00000000000c', 'admin'),
  ('00000000-0000-0000-0000-00000000000d', 'owner');

-- D17: one closed row per feature module that exists today.
select is((select count(*) from public.module_state where module_id in ('journal', 'sessions', 'calculator', 'paper-trading') and status = 'disabled'), 4::bigint, 'every feature module is registered and disabled');
select is((select column_default from information_schema.columns where table_schema = 'public' and table_name = 'module_state' and column_name = 'status'), '''disabled''::text', 'the status column defaults to disabled');
select is((select count(*) from public.module_state where status <> 'disabled'), 0::bigint, 'no module starts open');

-- module_is_enabled under every state (fail closed).
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values
  ('closed', (select public.module_is_enabled('journal'))::text),
  ('missing', (select public.module_is_enabled('no-such-module'))::text);
reset role;
update public.module_state set status = 'updating' where module_id = 'journal';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values ('updating', (select public.module_is_enabled('journal'))::text);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
insert into res values ('admin_closed', (select public.module_is_enabled('journal'))::text), ('admin_missing', (select public.module_is_enabled('no-such-module'))::text);
reset role;
update public.module_state set status = 'enabled' where module_id = 'journal';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values ('enabled', (select public.module_is_enabled('journal'))::text);
reset role;

select is((select v from res where k = 'closed'), 'false', 'a disabled module is not enabled for a user');
select is((select v from res where k = 'updating'), 'false', 'an updating module is not enabled for a user');
select is((select v from res where k = 'enabled'), 'true', 'an enabled module is enabled for a user');
select is((select v from res where k = 'missing'), 'false', 'a module without a row is closed (fail closed)');
select is((select v from res where k = 'admin_closed'), 'true', 'an admin can always write');
select is((select v from res where k = 'admin_missing'), 'true', 'an admin can write even without a row');

-- The table pattern of the standard (section 14.3), tried on a throw-away table: it is what every module table will copy.
create table public.zz_template_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200)
);
alter table public.zz_template_entries enable row level security;
create policy zz_select_own on public.zz_template_entries for select to authenticated using (user_id = (select auth.uid()));
create policy zz_insert_own on public.zz_template_entries for insert to authenticated
  with check (user_id = (select auth.uid()) and public.module_is_enabled('journal'));
create policy zz_update_own on public.zz_template_entries for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and public.module_is_enabled('journal'));
create policy zz_delete_own on public.zz_template_entries for delete to authenticated
  using (user_id = (select auth.uid()) and public.module_is_enabled('journal'));
insert into public.zz_template_entries (id, user_id, title) values
  ('20000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'old entry');

update public.module_state set status = 'disabled' where module_id = 'journal';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values
  ('t_read', pg_temp.seen('select * from public.zz_template_entries')::text),
  ('t_insert', pg_temp.try('insert into public.zz_template_entries (title) values (''new'')')),
  ('t_update', pg_temp.try('update public.zz_template_entries set title = ''changed''')),
  ('t_delete', pg_temp.rows('delete from public.zz_template_entries')::text);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
insert into res values ('t_admin_insert', pg_temp.try('insert into public.zz_template_entries (title) values (''admin note'')'));
reset role;

select is((select v from res where k = 't_read'), '1', 'while the module is closed a user can still read their data');
select is((select v from res where k = 't_insert'), '42501', 'while the module is closed a user cannot write');
select is((select v from res where k = 't_update'), '42501', 'while the module is closed a user cannot edit');
select is((select v from res where k = 't_delete'), '0', 'while the module is closed a user cannot delete');
select is((select v from res where k = 't_admin_insert'), 'ok', 'an admin can write to a closed module');

update public.module_state set status = 'enabled' where module_id = 'journal';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values ('t_open_insert', pg_temp.try('insert into public.zz_template_entries (title) values (''new'')'));
reset role;
select is((select v from res where k = 't_open_insert'), 'ok', 'once the module is enabled the user can write again');

select * from finish();
rollback;
