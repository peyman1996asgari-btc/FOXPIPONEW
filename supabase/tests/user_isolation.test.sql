-- Section 17.3: user B cannot read, change or delete user A's rows, nor create rows with A's user_id.
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);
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

insert into public.system_alerts (id, user_id, module_id, severity, message_key) values
  ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'journal', 'info', 'journal.alert_a'),
  ('10000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'journal', 'info', 'journal.alert_b');
update public.profiles set display_name = 'Person A' where id = '00000000-0000-0000-0000-00000000000a';

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b"}';
insert into res values
  ('see_all_alerts', pg_temp.seen('select * from public.system_alerts')::text),
  ('see_a_alert', pg_temp.seen('select * from public.system_alerts where user_id = ''00000000-0000-0000-0000-00000000000a''')::text),
  ('update_a_alert', pg_temp.rows('update public.system_alerts set read_at = now() where id = ''10000000-0000-0000-0000-00000000000a''')::text),
  ('delete_a_alert', pg_temp.rows('delete from public.system_alerts where id = ''10000000-0000-0000-0000-00000000000a''')::text),
  ('insert_as_a', pg_temp.try('insert into public.system_alerts (user_id, module_id, severity, message_key) values (''00000000-0000-0000-0000-00000000000a'', ''journal'', ''info'', ''journal.forged'')')),
  ('insert_own', pg_temp.try('insert into public.system_alerts (module_id, severity, message_key) values (''journal'', ''info'', ''journal.mine'')')),
  ('see_profiles', pg_temp.seen('select * from public.profiles')::text),
  ('see_a_profile', pg_temp.seen('select * from public.profiles where id = ''00000000-0000-0000-0000-00000000000a''')::text),
  ('update_a_profile', pg_temp.rows('update public.profiles set display_name = ''hacked'' where id = ''00000000-0000-0000-0000-00000000000a''')::text),
  ('update_own_profile', pg_temp.rows('update public.profiles set display_name = ''Person B'' where id = ''00000000-0000-0000-0000-00000000000b''')::text),
  ('change_profile_id', pg_temp.try('update public.profiles set id = ''00000000-0000-0000-0000-00000000000a'' where id = ''00000000-0000-0000-0000-00000000000b'''));
reset role;

select is((select v from res where k = 'see_all_alerts'), '1', 'B sees only their own alert');
select is((select v from res where k = 'see_a_alert'), '0', 'B cannot read As alert');
select is((select v from res where k = 'update_a_alert'), '0', 'B cannot change As alert');
select is((select v from res where k = 'delete_a_alert'), '0', 'B cannot delete As alert');
select is((select v from res where k = 'insert_as_a'), '42501', 'B cannot create an alert with As user_id');
select is((select v from res where k = 'insert_own'), 'ok', 'B can create their own alert');
select is((select v from res where k = 'see_profiles'), '1', 'B sees only their own profile');
select is((select v from res where k = 'see_a_profile'), '0', 'B cannot read As profile');
select is((select v from res where k = 'update_a_profile'), '0', 'B cannot change As profile');
select is((select v from res where k = 'update_own_profile'), '1', 'B can change their own profile name');
select is((select v from res where k = 'change_profile_id'), '42501', 'nobody can change a profile id');
select is((select read_at from public.system_alerts where id = '10000000-0000-0000-0000-00000000000a'), null, 'As alert is untouched');
select is((select count(*) from public.system_alerts where id = '10000000-0000-0000-0000-00000000000a'), 1::bigint, 'As alert still exists');
select is((select display_name from public.profiles where id = '00000000-0000-0000-0000-00000000000a'), 'Person A', 'As profile is untouched');

select * from finish();
rollback;
