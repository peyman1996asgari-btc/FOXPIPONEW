-- Section 17.3: an ordinary user cannot change module_state; an admin can, and an audit row is written.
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

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values
  ('user_update', pg_temp.rows('update public.module_state set status = ''enabled'' where module_id = ''journal''')::text),
  ('user_insert', pg_temp.try('insert into public.module_state (module_id, status) values (''evil'', ''enabled'')')),
  ('user_read', pg_temp.seen('select * from public.module_state')::text),
  ('user_audit', pg_temp.seen('select * from public.audit_log')::text),
  ('user_audit_write', pg_temp.try('insert into public.audit_log (action, entity) values (''x'', ''y'')'));
reset role;

select is((select status from public.module_state where module_id = 'journal'), 'disabled', 'a normal user could not enable a module');
select is((select v from res where k = 'user_update'), '0', 'the user update touched no row');
select is((select v from res where k = 'user_insert'), '42501', 'a user cannot register a module');
select ok((select v::bigint from res where k = 'user_read') >= 4, 'a user can read module_state');
select is((select v from res where k = 'user_audit'), '0', 'a user sees no audit rows');
select is((select v from res where k = 'user_audit_write'), '42501', 'a user cannot write the audit log');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
insert into res values
  ('admin_update', pg_temp.rows('update public.module_state set status = ''updating'', message = ''{"fa":"به‌زودی","en":"Soon"}'', eta = now() + interval ''1 day'' where module_id = ''journal''')::text),
  ('admin_bad_status', pg_temp.try('update public.module_state set status = ''broken'' where module_id = ''sessions''')),
  ('admin_change_id', pg_temp.try('update public.module_state set module_id = ''moved'' where module_id = ''sessions''')),
  ('admin_delete', pg_temp.try('delete from public.module_state where module_id = ''sessions''')),
  ('admin_audit', pg_temp.seen('select * from public.audit_log')::text);
reset role;

select is((select v from res where k = 'admin_update'), '1', 'an admin can change a module state');
select is((select status from public.module_state where module_id = 'journal'), 'updating', 'the new status is stored');
select is((select updated_by from public.module_state where module_id = 'journal'), '00000000-0000-0000-0000-00000000000c'::uuid, 'the change is stamped with the admin');
select is((select v from res where k = 'admin_bad_status'), '23514', 'an unknown status is rejected');
select is((select v from res where k = 'admin_change_id'), '42501', 'module_id can never be changed');
select is((select v from res where k = 'admin_delete'), '42501', 'an admin cannot delete a module row');
select is((select v from res where k = 'admin_audit'), '1', 'an admin reads exactly the one audit row');
select ok(exists (select 1 from public.audit_log where action = 'module_state.update' and entity_id = 'journal'
  and actor = '00000000-0000-0000-0000-00000000000c'::uuid
  and old_row ->> 'status' = 'disabled' and new_row ->> 'status' = 'updating'), 'the audit row records who, what and the old and new state');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000d"}';
insert into res values ('owner_update', pg_temp.rows('update public.module_state set status = ''enabled'' where module_id = ''journal'''));
reset role;
select is((select v from res where k = 'owner_update'), '1', 'the owner counts as an admin');

select * from finish();
rollback;
