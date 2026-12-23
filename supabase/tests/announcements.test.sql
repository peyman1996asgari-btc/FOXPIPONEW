-- M6 alerts: announcements are read by every signed-in person (only live ones), written only by admins, and audited.
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);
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

-- Fixture written as the database owner: one live, one archived, one scheduled, one expired.
insert into public.alerts_announcements (id, severity, title, body, starts_at, expires_at, archived_at) values
  ('11111111-1111-1111-1111-111111111111', 'info', '{"fa":"زنده","en":"Live"}', '{"fa":"متن","en":"Body"}', now() - interval '1 hour', null, null),
  ('22222222-2222-2222-2222-222222222222', 'info', '{"fa":"بایگانی","en":"Archived"}', '{"fa":"متن","en":"Body"}', now() - interval '1 hour', null, now()),
  ('33333333-3333-3333-3333-333333333333', 'warning', '{"fa":"آینده","en":"Soon"}', '{"fa":"متن","en":"Body"}', now() + interval '1 day', null, null),
  ('44444444-4444-4444-4444-444444444444', 'critical', '{"fa":"گذشته","en":"Expired"}', '{"fa":"متن","en":"Body"}', now() - interval '2 days', now() - interval '1 day', null);

-- Anonymous: nothing.
set local role anon;
insert into res values ('anon_read', pg_temp.seen('select * from public.alerts_announcements')::text);
reset role;

-- A normal user: sees only the live one, cannot write, can mark only what they see.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values
  ('user_read', pg_temp.seen('select * from public.alerts_announcements')::text),
  ('user_insert', pg_temp.try('insert into public.alerts_announcements (severity, title, body) values (''info'', ''{"fa":"x","en":"x"}'', ''{"fa":"x","en":"x"}'')')),
  ('user_update', pg_temp.rows('update public.alerts_announcements set archived_at = now() where id = ''11111111-1111-1111-1111-111111111111''')::text),
  ('user_delete', pg_temp.try('delete from public.alerts_announcements')),
  ('read_live', pg_temp.try('insert into public.alerts_announcement_reads (announcement_id) values (''11111111-1111-1111-1111-111111111111'')')),
  ('read_hidden', pg_temp.try('insert into public.alerts_announcement_reads (announcement_id) values (''33333333-3333-3333-3333-333333333333'')')),
  ('read_as_other', pg_temp.try('insert into public.alerts_announcement_reads (user_id, announcement_id) values (''00000000-0000-0000-0000-00000000000b'', ''11111111-1111-1111-1111-111111111111'')')),
  ('read_audit', pg_temp.seen('select * from public.audit_log')::text);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b"}';
insert into res values ('b_reads', pg_temp.seen('select * from public.alerts_announcement_reads')::text);
reset role;
select is((select v from res where k = 'anon_read'), '0', 'anon sees no announcements');
select is((select v from res where k = 'user_read'), '1', 'a user sees only the live announcement (not archived, scheduled or expired)');
select is((select v from res where k = 'user_insert'), '42501', 'a user cannot create an announcement');
select is((select v from res where k = 'user_update'), '0', 'a user cannot archive an announcement');
select is((select v from res where k = 'user_delete'), '42501', 'nobody can delete announcements from the client');
select is((select v from res where k = 'read_live'), 'ok', 'a user can mark a live announcement as read');
select is((select v from res where k = 'read_hidden'), '42501', 'a user cannot mark an announcement they cannot see');
select is((select v from res where k = 'read_as_other'), '42501', 'a user cannot mark read on behalf of someone else');
select is((select v from res where k = 'b_reads'), '0', 'B does not see A''s read marks');
select is((select v from res where k = 'read_audit'), '0', 'a user does not see the audit log');

-- Admin: sees all four, can create and archive; bad text is rejected; audit rows are written.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
insert into res values
  ('admin_read', pg_temp.seen('select * from public.alerts_announcements')::text),
  ('admin_insert', pg_temp.try('insert into public.alerts_announcements (severity, title, body) values (''warning'', ''{"fa":"سلام","en":"Hello"}'', ''{"fa":"متن","en":"Text"}'')')),
  ('admin_no_en', pg_temp.try('insert into public.alerts_announcements (severity, title, body) values (''info'', ''{"fa":"فقط فارسی"}'', ''{"fa":"متن","en":"Text"}'')')),
  ('admin_long_title', pg_temp.try('insert into public.alerts_announcements (severity, title, body) values (''info'', jsonb_build_object(''fa'', repeat(''x'', 121), ''en'', ''ok''), ''{"fa":"متن","en":"Text"}'')')),
  ('admin_long_body', pg_temp.try('insert into public.alerts_announcements (severity, title, body) values (''info'', ''{"fa":"a","en":"a"}'', jsonb_build_object(''fa'', repeat(''x'', 501), ''en'', ''ok''))')),
  ('admin_bad_severity', pg_temp.try('insert into public.alerts_announcements (severity, title, body) values (''urgent'', ''{"fa":"a","en":"a"}'', ''{"fa":"a","en":"a"}'')')),
  ('admin_bad_period', pg_temp.try('insert into public.alerts_announcements (severity, title, body, starts_at, expires_at) values (''info'', ''{"fa":"a","en":"a"}'', ''{"fa":"a","en":"a"}'', now(), now() - interval ''1 hour'')')),
  ('admin_archive', pg_temp.rows('update public.alerts_announcements set archived_at = now() where id = ''11111111-1111-1111-1111-111111111111''')::text),
  ('admin_change_creator', pg_temp.try('update public.alerts_announcements set created_by = null where id = ''11111111-1111-1111-1111-111111111111''')),
  ('admin_delete', pg_temp.try('delete from public.alerts_announcements'));
reset role;
select is((select v from res where k = 'admin_read'), '4', 'an admin sees live, archived, scheduled and expired announcements');
select is((select v from res where k = 'admin_insert'), 'ok', 'an admin can create an announcement');
select is((select v from res where k = 'admin_no_en') || '/' || (select v from res where k = 'admin_long_title') || '/' || (select v from res where k = 'admin_long_body') || '/' || (select v from res where k = 'admin_bad_severity') || '/' || (select v from res where k = 'admin_bad_period'), '23514/23514/23514/23514/23514', 'missing language, long text, bad severity and a reversed period are rejected');
select is((select v from res where k = 'admin_archive') || '/' || (select v from res where k = 'admin_change_creator') || '/' || (select v from res where k = 'admin_delete'), '1/42501/42501', 'an admin can archive but cannot change the creator or delete');
select ok(exists (select 1 from public.audit_log where action = 'alerts_announcements.insert'
  and actor = '00000000-0000-0000-0000-00000000000c'::uuid) and exists (select 1 from public.audit_log
  where action = 'alerts_announcements.update' and entity_id = '11111111-1111-1111-1111-111111111111'
  and old_row ->> 'archived_at' is null and new_row ->> 'archived_at' is not null), 'create and archive are audited with who, old and new');

-- A restricted admin is only a user again.
insert into public.admin_team_restrictions (user_id) values ('00000000-0000-0000-0000-00000000000c');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
insert into res values
  ('restricted_read', pg_temp.seen('select * from public.alerts_announcements')::text),
  ('restricted_insert', pg_temp.try('insert into public.alerts_announcements (severity, title, body) values (''info'', ''{"fa":"x","en":"x"}'', ''{"fa":"x","en":"x"}'')'));
reset role;
select is((select v from res where k = 'restricted_read') || '/' || (select v from res where k = 'restricted_insert'), '1/42501', 'a restricted admin sees only the live announcement and cannot write');
select * from finish();
rollback;
