-- 0.18.0.4 sessions: who reads and writes the economic calendar; downloads never undo the admins' choices.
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
  ('00000000-0000-0000-0000-00000000000a', 'user@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'admin@example.test');
insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-00000000000c', 'admin');
update public.module_state set status = 'enabled' where module_id = 'sessions';
delete from public.econ_events;

-- One good row, one in a currency nobody asked for, one unreadable.
insert into res values ('ingested', public.econ_ingest('[
  {"eventId":"1","time":"2026-12-30T13:30:00Z","currency":"usd","countryCode":"US","name":"CPI m/m",
   "importance":"high","type":"indicator","unit":"percent","forecast":"0.3%","previous":"0.2"},
  {"eventId":"2","time":"2026-12-30T14:00:00Z","currency":"SEK","name":"Other","importance":"low"},
  {"eventId":"3","time":"not a date","currency":"USD","name":"Broken","importance":"low"}
]'::jsonb, 'biquote')::text);
select is((select v from res where k = 'ingested'), '1', 'only readable rows of chosen currencies are stored');
select is((select forecast from public.econ_events), 0.3::numeric, 'a percent sign does not lose the number');
select is(public.econ_number('n/a'), null, 'anything but a number is null');

-- The admin corrects the row; the next download keeps the correction and adds the result.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
insert into res values
  ('admin_override', pg_temp.rows('update public.econ_events set importance_override = 1, note_en = ''note''')::text),
  ('admin_name', pg_temp.try('update public.econ_events set name = ''x''')),
  ('admin_fake', pg_temp.try('insert into public.econ_events (id, source, at, currency, name, importance) values (''x'', ''biquote'', now(), ''USD'', ''x'', 1)')),
  ('admin_manual', pg_temp.try('insert into public.econ_events (id, source, at, currency, name, importance) values (''manual:1'', ''manual'', now(), ''USD'', ''Mine'', 3)')),
  ('admin_ingest', pg_temp.try('select public.econ_ingest(''[]''::jsonb, ''biquote'')'));
reset role;
select public.econ_ingest('[{"eventId":"1","time":"2026-12-30T13:30:00Z","currency":"USD","name":"CPI m/m",
  "importance":"high","actual":"0.5"}]'::jsonb, 'biquote');
select is((select v from res where k = 'admin_override'), '1', 'an admin can correct a release');
select is((select v from res where k = 'admin_name'), '42501', 'an admin cannot rename a downloaded release');
select is((select v from res where k = 'admin_fake'), '42501', 'only hand-made rows can be added');
select is((select v from res where k = 'admin_manual'), 'ok', 'an admin can add a release by hand');
select is((select v from res where k = 'admin_ingest'), '42501', 'the client cannot call the importer');
select results_eq(
  $$ select importance_override::int, actual, forecast from public.econ_events where id like 'bq:%' $$,
  $$ values (1, 0.5::numeric, 0.3::numeric) $$,
  'a new download keeps the correction and the earlier figures');

update public.econ_events set hidden = true where id = 'manual:1';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values
  ('user_seen', pg_temp.seen('select * from public.econ_events')::text),
  ('user_update', pg_temp.rows('update public.econ_events set hidden = true')::text),
  ('user_config', pg_temp.rows('update public.econ_config set enabled = false')::text),
  ('user_refresh', pg_temp.try('select public.econ_refresh_now()'));
set local role anon;
insert into res values
  ('anon_seen', pg_temp.seen('select * from public.econ_events')::text),
  ('anon_refresh', pg_temp.try('select public.econ_refresh_now()'));
reset role;
update public.module_state set status = 'disabled' where module_id = 'sessions';
set local role anon;
insert into res values ('anon_closed', pg_temp.seen('select * from public.econ_events')::text);
reset role;

select is((select v from res where k = 'user_seen'), '1', 'members do not see hidden rows');
select is((select v from res where k = 'user_update'), '0', 'members change no release');
select is((select v from res where k = 'user_config'), '0', 'members change no setting');
select is((select v from res where k = 'user_refresh'), '42501', 'members cannot force a download');
select is((select v from res where k = 'anon_seen'), '1', 'visitors read the public calendar');
select is((select v from res where k = 'anon_refresh'), '42501', 'visitors cannot force a download');
select is((select v from res where k = 'anon_closed'), '0', 'a closed module shows visitors nothing');

select * from finish();
rollback;
