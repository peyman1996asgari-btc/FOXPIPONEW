-- Section 17.3: an anonymous visitor sees no personal rows, but can read module_state.
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);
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

insert into public.system_alerts (user_id, module_id, severity, message_key)
  values ('00000000-0000-0000-0000-00000000000a', 'journal', 'info', 'journal.test');

set local role anon;
insert into res values
  ('profiles', pg_temp.seen('select * from public.profiles')::text),
  ('user_roles', pg_temp.seen('select * from public.user_roles')::text),
  ('audit_log', pg_temp.seen('select * from public.audit_log')::text),
  ('alerts', pg_temp.seen('select * from public.system_alerts')::text),
  ('state', pg_temp.seen('select * from public.module_state')::text),
  ('write', pg_temp.try('update public.module_state set status = ''enabled'''));
reset role;

select ok((select v::bigint from res where k = 'profiles') <= 0, 'anon sees no profiles');
select ok((select v::bigint from res where k = 'user_roles') <= 0, 'anon sees no user_roles');
select ok((select v::bigint from res where k = 'audit_log') <= 0, 'anon sees no audit_log');
select ok((select v::bigint from res where k = 'alerts') <= 0, 'anon sees no system_alerts');
select ok((select v::bigint from res where k = 'state') >= 4, 'anon can read module_state');
select is((select v from res where k = 'write'), '42501', 'anon cannot change module_state');

select * from finish();
rollback;
