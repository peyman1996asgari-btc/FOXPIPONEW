-- M6 admin-modules: status message shape and length (architecture 9.2), written only by admins.
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);
create function pg_temp.try(q text) returns text language plpgsql as $$
begin execute q; return 'ok'; exception when others then return sqlstate; end $$;
create temp table res (k text primary key, v text);
grant all on res to public;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000c', 'admin@example.test');
insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-00000000000c', 'admin');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
insert into res values
  ('ok_both', pg_temp.try('update public.module_state set message = ''{"fa":"به‌زودی","en":"Soon"}'', status = ''updating'' where module_id = ''journal''')),
  ('long_fa', pg_temp.try('update public.module_state set message = jsonb_build_object(''fa'', repeat(''x'', 281), ''en'', ''ok'') where module_id = ''journal''')),
  ('long_en', pg_temp.try('update public.module_state set message = jsonb_build_object(''fa'', ''ok'', ''en'', repeat(''x'', 281)) where module_id = ''journal''')),
  ('exactly_280', pg_temp.try('update public.module_state set message = jsonb_build_object(''fa'', repeat(''x'', 280), ''en'', repeat(''y'', 280)) where module_id = ''journal''')),
  ('not_object', pg_temp.try('update public.module_state set message = ''"just text"''::jsonb where module_id = ''journal''')),
  ('clear', pg_temp.try('update public.module_state set message = null, eta = null, status = ''disabled'' where module_id = ''journal'''));
reset role;
select is((select v from res where k = 'ok_both'), 'ok', 'a two-language message is accepted');
select is((select v from res where k = 'long_fa'), '23514', 'a Persian message over 280 characters is rejected');
select is((select v from res where k = 'long_en'), '23514', 'an English message over 280 characters is rejected');
select is((select v from res where k = 'exactly_280'), 'ok', 'exactly 280 characters is accepted');
select is((select v from res where k = 'not_object'), '23514', 'a message that is not an object is rejected');
select is((select v from res where k = 'clear'), 'ok', 'the message can be cleared');
select ok(exists (select 1 from public.audit_log where action = 'module_state.update' and entity_id = 'journal'
  and actor = '00000000-0000-0000-0000-00000000000c'::uuid), 'the status changes were audited');
select * from finish();
rollback;
