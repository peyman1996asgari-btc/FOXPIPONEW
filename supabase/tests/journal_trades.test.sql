-- Journal 0.3: the trade columns are writable by their owner only and keep their limits.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);
create function pg_temp.try(q text) returns text language plpgsql as $$
begin execute q; return 'ok'; exception when others then return sqlstate; end $$;
create temp table res (k text primary key, v text);
grant all on res to public;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a', 'a@example.test');
update public.module_state set status = 'enabled' where module_id = 'journal';

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values
  ('trade', pg_temp.try('insert into public.journal_entries (title, symbol, direction, volume, entry_price, pnl, emotion) values (''t'', ''XAUUSD'', ''buy'', 0.1, 2000, -5, ''calm'')')),
  ('symbol', pg_temp.try('insert into public.journal_entries (title, symbol) values (''t'', ''<x>'')')),
  ('direction', pg_temp.try('insert into public.journal_entries (title, direction) values (''t'', ''hold'')')),
  ('volume', pg_temp.try('insert into public.journal_entries (title, volume) values (''t'', -1)')),
  ('nan', pg_temp.try('insert into public.journal_entries (title, pnl) values (''t'', ''NaN'')'));
reset role;

select is((select v from res where k = 'trade'), 'ok', 'the owner can record a trade');
select is((select v from res where k = 'symbol'), '23514', 'an odd symbol is refused');
select is((select v from res where k = 'direction'), '23514', 'an unknown direction is refused');
select is((select v from res where k = 'volume'), '23514', 'a negative volume is refused');
select is((select v from res where k = 'nan'), '23514', 'NaN is refused');
select * from finish();
rollback;
