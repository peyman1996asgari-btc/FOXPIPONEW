-- M6 admin-team: only the Owner can list or restrict admins; a restricted admin loses every admin power.
begin;
create extension if not exists pgtap with schema extensions;
select plan(18);
create function pg_temp.try(q text) returns text language plpgsql as $$
begin execute q; return 'ok'; exception when others then return sqlstate; end $$;
create function pg_temp.rows(q text) returns bigint language plpgsql as $$
declare n bigint; begin execute q; get diagnostics n = row_count; return n; exception when others then return -1; end $$;
create function pg_temp.seen(q text) returns bigint language plpgsql as $$
declare n bigint; begin execute 'select count(*) from (' || q || ') s' into n; return n; exception when others then return -1; end $$;
create temp table res (k text primary key, v text);
grant all on res to public;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'user@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'adminone@example.test'),
  ('00000000-0000-0000-0000-00000000000d', 'owner@example.test'),
  ('00000000-0000-0000-0000-00000000000e', 'admintwo@example.test');
insert into public.user_roles (user_id, role) values
  ('00000000-0000-0000-0000-00000000000c', 'admin'),
  ('00000000-0000-0000-0000-00000000000d', 'owner'),
  ('00000000-0000-0000-0000-00000000000e', 'admin');

-- A normal user and an admin cannot use the Owner functions.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values
  ('user_list', pg_temp.try('select * from public.admin_team_list()')),
  ('user_set', pg_temp.try('select public.admin_team_set_restricted(''00000000-0000-0000-0000-00000000000c'', true, null)')),
  ('user_direct', pg_temp.try('insert into public.admin_team_restrictions (user_id) values (''00000000-0000-0000-0000-00000000000c'')'));
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
insert into res values
  ('admin_list', pg_temp.try('select * from public.admin_team_list()')),
  ('admin_set', pg_temp.try('select public.admin_team_set_restricted(''00000000-0000-0000-0000-00000000000e'', true, null)'));
reset role;
select is((select v from res where k = 'user_list'), '42501', 'a normal user cannot list admins');
select is((select v from res where k = 'user_set'), '42501', 'a normal user cannot restrict an admin');
select is((select v from res where k = 'user_direct'), '42501', 'a client cannot write the restrictions table directly');
select is((select v from res where k = 'admin_list'), '42501', 'an admin cannot list admins');
select is((select v from res where k = 'admin_set'), '42501', 'an admin cannot restrict another admin');
select is((select count(*) from public.admin_team_restrictions), 0::bigint, 'no restriction was created by those attempts');

-- The Owner lists both admins (not the owner) with a masked address.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000d"}';
insert into res values
  ('owner_list', pg_temp.seen('select * from public.admin_team_list()')::text),
  ('owner_owner', pg_temp.try('select public.admin_team_set_restricted(''00000000-0000-0000-0000-00000000000d'', true, null)')),
  ('owner_user', pg_temp.try('select public.admin_team_set_restricted(''00000000-0000-0000-0000-00000000000a'', true, null)')),
  ('owner_long_note', pg_temp.try('select public.admin_team_set_restricted(''00000000-0000-0000-0000-00000000000c'', true, ''' || repeat('x', 201) || ''')')),
  ('owner_restrict', pg_temp.try('select public.admin_team_set_restricted(''00000000-0000-0000-0000-00000000000c'', true, ''test reason'')'));
create temp table hints as select email_hint from public.admin_team_list();
reset role;
select is((select v from res where k = 'owner_list'), '2', 'the Owner sees exactly the two admins');
select ok(not exists (select 1 from hints where email_hint like '%adminone@%' or email_hint like '%admintwo@%'), 'addresses are masked');
select is((select v from res where k = 'owner_owner'), '42501', 'an owner cannot be restricted');
select is((select v from res where k = 'owner_user'), 'P0002', 'only an admin can be restricted');
select is((select v from res where k = 'owner_long_note'), '23514', 'a reason over 200 characters is rejected');
select is((select v from res where k = 'owner_restrict'), 'ok', 'the Owner can restrict an admin');
select ok(exists (select 1 from public.audit_log where action = 'admin_team_restrictions.insert'
  and entity_id = '00000000-0000-0000-0000-00000000000c' and actor = '00000000-0000-0000-0000-00000000000d'), 'the restriction is audited with the Owner as actor');

-- The restricted admin has no admin power left; the other admin keeps it; neither sees the other's row.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
insert into res values
  ('restricted_role', public.has_role('admin')::text),
  ('restricted_module', pg_temp.rows('update public.module_state set status = ''enabled'' where module_id = ''journal''')::text),
  ('restricted_audit', pg_temp.seen('select * from public.audit_log')::text),
  ('restricted_own_row', pg_temp.seen('select * from public.admin_team_restrictions')::text);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000e"}';
insert into res values
  ('free_role', public.has_role('admin')::text),
  ('free_rows', pg_temp.seen('select * from public.admin_team_restrictions')::text);
reset role;
select is((select v from res where k = 'restricted_role'), 'false', 'a restricted admin no longer has the admin role on the server');
select is((select v || '/' || (select v from res where k = 'restricted_audit') || '/' || (select v from res where k = 'restricted_own_row') from res where k = 'restricted_module'), '0/0/1', 'a restricted admin cannot change modules or read the audit log, and sees only their own restriction');
select is((select v || '/' || (select v from res where k = 'free_rows') from res where k = 'free_role'), 'true/0', 'an unrestricted admin keeps the role and sees no restriction rows');

-- Lifting the restriction returns the power; an owner is never affected even by a stray row.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000d"}';
select public.admin_team_set_restricted('00000000-0000-0000-0000-00000000000c', false, null);
reset role;
insert into public.admin_team_restrictions (user_id) values ('00000000-0000-0000-0000-00000000000d');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
insert into res values ('lifted_role', public.has_role('admin')::text);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000d"}';
insert into res values ('owner_role', public.has_role('admin')::text || '/' || public.has_role('owner')::text);
reset role;
select is((select v from res where k = 'lifted_role'), 'true', 'after the restriction is lifted the admin has the role again');
select is((select v from res where k = 'owner_role'), 'true/true', 'an owner keeps every role even with a restriction row');
select * from finish();
rollback;
