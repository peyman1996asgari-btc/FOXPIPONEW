-- Paper trading: owner isolation, column grants, immutable history and writes closed with the module.
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);
create function pg_temp.try(q text) returns text language plpgsql as $$
begin execute q; return 'ok'; exception when others then return sqlstate; end $$;
create function pg_temp.rows(q text) returns bigint language plpgsql as $$
declare n bigint; begin execute q; get diagnostics n = row_count; return n; exception when others then return -1; end $$;
create temp table res (k text primary key, v text);
grant all on res to public;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test');
update public.module_state set status = 'enabled' where module_id = 'paper-trading';

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values
  ('open', pg_temp.try('insert into public.paper_trades (symbol, direction, volume, entry_price) values (''XAUUSD'', ''buy'', 0.1, 2000)')),
  ('closed_insert', pg_temp.try('insert into public.paper_trades (symbol, direction, volume, entry_price, status) values (''XAUUSD'', ''buy'', 0.1, 2000, ''closed'')')),
  ('half_close', pg_temp.try('update public.paper_trades set status = ''closed''')),
  ('entry', pg_temp.try('update public.paper_trades set entry_price = 1'));
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b"}';
insert into res values ('b_update', pg_temp.rows('update public.paper_trades set stop_loss = 1')::text);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values
  ('close', pg_temp.rows('update public.paper_trades set status = ''closed'', exit_price = 2010, pnl = 100, close_reason = ''manual''')::text),
  ('reopen', pg_temp.try('update public.paper_trades set stop_loss = 5'));
set local role anon;
insert into res values ('anon', pg_temp.try('select * from public.paper_trades'));
reset role;
update public.module_state set status = 'updating' where module_id = 'paper-trading';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
insert into res values
  ('c_insert', pg_temp.try('insert into public.paper_trades (symbol, direction, volume, entry_price) values (''XAUUSD'', ''buy'', 0.1, 2000)'));
reset role;

select is((select v from res where k = 'open'), 'ok', 'a person can open a trade');
select is((select v from res where k = 'closed_insert'), '42501', 'status cannot be set on opening');
select is((select v from res where k = 'half_close'), '23514', 'closing needs price, result and reason');
select is((select v from res where k = 'entry'), '42501', 'the entry price cannot be rewritten');
select is((select v from res where k = 'b_update'), '0', 'B cannot touch As trade');
select is((select v from res where k = 'close'), '1', 'the owner can close');
select is((select v from res where k = 'reopen'), '42501', 'a closed trade cannot be changed');
select is((select v from res where k = 'anon'), '42501', 'anonymous visitors have no access');
select is((select v from res where k = 'c_insert'), '42501', 'a closed module takes no new trades');
select * from finish();
rollback;
