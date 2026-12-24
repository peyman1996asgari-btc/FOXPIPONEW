-- M7 journal: owner isolation (user B never reaches user A's rows), column grants, and writes closed with the module (17.3).
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);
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
  ('00000000-0000-0000-0000-00000000000c', 'admin@example.test');
insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-00000000000c', 'admin');
insert into public.journal_entries (id, user_id, title, updated_at) values
  ('30000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'entry of A', '2000-01-01');
update public.module_state set status = 'enabled' where module_id = 'journal';

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b"}';
insert into res values
  ('b_see', pg_temp.seen('select * from public.journal_entries')::text),
  ('b_update_a', pg_temp.rows('update public.journal_entries set title = ''hacked''')::text),
  ('b_delete_a', pg_temp.rows('delete from public.journal_entries')::text),
  ('b_as_a', pg_temp.try('insert into public.journal_entries (user_id, title) values (''00000000-0000-0000-0000-00000000000a'', ''forged'')')),
  ('b_insert', pg_temp.try('insert into public.journal_entries (title) values (''mine'')')),
  ('b_empty', pg_temp.try('insert into public.journal_entries (title) values ('''')')),
  ('b_long', pg_temp.try('insert into public.journal_entries (title, body) values (''x'', repeat(''y'', 20001))')),
  ('b_move', pg_temp.try('update public.journal_entries set user_id = ''00000000-0000-0000-0000-00000000000a''')),
  ('b_time', pg_temp.try('update public.journal_entries set created_at = now()'));
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values ('a_update', pg_temp.rows('update public.journal_entries set title = ''edited''')::text);
set local role anon;
insert into res values ('anon_see', pg_temp.try('select * from public.journal_entries'));
reset role;

select is((select v from res where k = 'b_see'), '0', 'B cannot read As entry');
select is((select v from res where k = 'b_update_a'), '0', 'B cannot change As entry');
select is((select v from res where k = 'b_delete_a'), '0', 'B cannot delete As entry');
select is((select v from res where k = 'b_as_a'), '42501', 'B cannot create an entry as A');
select is((select v from res where k = 'b_insert'), 'ok', 'B can write their own entry');
select is((select v from res where k = 'b_empty'), '23514', 'an empty title is refused');
select is((select v from res where k = 'b_long'), '23514', 'a body over 20000 characters is refused');
select is((select v from res where k = 'b_move'), '42501', 'the owner of an entry cannot be changed');
select is((select v from res where k = 'b_time'), '42501', 'the creation time cannot be changed');
select is((select v from res where k = 'a_update'), '1', 'A can edit their own entry');
select ok((select updated_at > '2001-01-01' from public.journal_entries where id = '30000000-0000-0000-0000-00000000000a'), 'editing stamps updated_at');
select is((select v from res where k = 'anon_see'), '42501', 'anonymous visitors have no access');

-- Closed module: reading stays, writing stops for people, continues for admins.
update public.module_state set status = 'updating' where module_id = 'journal';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values
  ('c_read', pg_temp.seen('select * from public.journal_entries')::text),
  ('c_insert', pg_temp.try('insert into public.journal_entries (title) values (''new'')')),
  ('c_update', pg_temp.try('update public.journal_entries set title = ''no''')),
  ('c_delete', pg_temp.rows('delete from public.journal_entries')::text);
reset role;
update public.module_state set status = 'disabled' where module_id = 'journal';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values ('d_insert', pg_temp.try('insert into public.journal_entries (title) values (''new'')'));
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
insert into res values
  ('admin_insert', pg_temp.try('insert into public.journal_entries (title) values (''admin note'')')),
  ('admin_see', pg_temp.seen('select * from public.journal_entries')::text);
reset role;

select is((select v from res where k = 'c_read'), '1', 'while updating, A still reads');
select is((select v from res where k = 'c_insert'), '42501', 'while updating, A cannot create');
select is((select v from res where k = 'c_update'), '42501', 'while updating, A cannot edit');
select is((select v from res where k = 'c_delete'), '0', 'while updating, A cannot delete');
select is((select v from res where k = 'd_insert'), '42501', 'while disabled, A cannot create');
select is((select v from res where k = 'admin_insert'), 'ok', 'an admin can write while closed');
select is((select v from res where k = 'admin_see'), '1', 'an admin sees only their own entries');
select is((select title from public.journal_entries where id = '30000000-0000-0000-0000-00000000000a'), 'edited', 'As entry holds only As own change');

select * from finish();
rollback;
