-- Section 17.3: nobody can write user_roles or audit_log from the client, and only read_at can change in system_alerts.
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
insert into public.system_alerts (id, user_id, module_id, severity, message_key, dedupe_key) values
  ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'journal', 'info', 'journal.alert_a', 'k1');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values
  ('grant_self', pg_temp.try('insert into public.user_roles (user_id, role) values (''00000000-0000-0000-0000-00000000000a'', ''admin'')')),
  ('update_role', pg_temp.try('update public.user_roles set role = ''owner''')),
  ('delete_role', pg_temp.try('delete from public.user_roles')),
  ('see_roles', pg_temp.seen('select * from public.user_roles')::text),
  ('has_admin', (select public.has_role('admin'))::text),
  ('mark_read', pg_temp.rows('update public.system_alerts set read_at = now() where id = ''10000000-0000-0000-0000-00000000000a''')::text),
  ('edit_key', pg_temp.try('update public.system_alerts set message_key = ''journal.changed'' where id = ''10000000-0000-0000-0000-00000000000a''')),
  ('dup_dedupe', pg_temp.try('insert into public.system_alerts (module_id, severity, message_key, dedupe_key) values (''journal'', ''info'', ''journal.again'', ''k1'')')),
  ('bad_severity', pg_temp.try('insert into public.system_alerts (module_id, severity, message_key) values (''journal'', ''loud'', ''journal.bad'')')),
  ('delete_own', pg_temp.rows('delete from public.system_alerts where id = ''10000000-0000-0000-0000-00000000000a''')::text);
reset role;

select is((select v from res where k = 'grant_self'), '42501', 'a user cannot give themselves a role');
select is((select v from res where k = 'update_role'), '42501', 'a user cannot change roles');
select is((select v from res where k = 'delete_role'), '42501', 'a user cannot delete roles');
select is((select v from res where k = 'see_roles'), '0', 'an ordinary user has no role rows to see');
select is((select v from res where k = 'has_admin'), 'false', 'has_role(admin) is false for an ordinary user');
select is((select v from res where k = 'mark_read'), '1', 'a user can mark their own alert read');
select is((select v from res where k = 'edit_key'), '42501', 'only read_at is editable in an alert');
select is((select v from res where k = 'dup_dedupe'), '23505', 'the same dedupe_key cannot create a second alert');
select is((select v from res where k = 'bad_severity'), '23514', 'an unknown severity is rejected');
select is((select v from res where k = 'delete_own'), '1', 'a user can delete their own alert');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
insert into res values
  ('adm_admin', (select public.has_role('admin'))::text),
  ('adm_owner', (select public.has_role('owner'))::text),
  ('adm_roles', pg_temp.seen('select * from public.user_roles')::text);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000d"}';
insert into res values
  ('own_admin', (select public.has_role('admin'))::text),
  ('own_owner', (select public.has_role('owner'))::text);
reset role;
set local role anon;
insert into res values ('anon_has_role', pg_temp.try('select public.has_role(''admin'')'));
reset role;

select is((select v from res where k = 'adm_admin'), 'true', 'an admin has the admin role');
select is((select v from res where k = 'adm_owner'), 'false', 'an admin is not an owner');
select is((select v from res where k = 'adm_roles'), '1', 'an admin sees only their own role row');
select is((select v from res where k = 'own_admin') || (select v from res where k = 'own_owner'), 'truetrue', 'an owner has both roles');
select is((select v from res where k = 'anon_has_role'), '42501', 'anonymous visitors cannot call has_role');

select * from finish();
rollback;
