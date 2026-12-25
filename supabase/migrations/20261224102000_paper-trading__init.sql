-- Paper trading (simulated positions, no real money). The module_state row already exists.
-- Run once, after every earlier migration.

create table public.paper_trades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  symbol text not null check (symbol in ('XAUUSD', 'BTCUSD', 'ETHUSD', 'EURUSD')),
  direction text not null check (direction in ('buy', 'sell')),
  volume numeric not null check (volume > 0 and volume <= 1000),
  entry_price numeric not null check (entry_price > 0 and entry_price <= 100000000),
  stop_loss numeric check (stop_loss > 0 and stop_loss <= 100000000),
  take_profit numeric check (take_profit > 0 and take_profit <= 100000000),
  status text not null default 'open' check (status in ('open', 'closed')),
  exit_price numeric check (exit_price > 0 and exit_price <= 100000000),
  pnl numeric check (pnl between -1000000000 and 1000000000),
  close_reason text check (close_reason in ('manual', 'stop_loss', 'take_profit')),
  opened_at timestamptz not null default now(),
  closed_at timestamptz,
  constraint paper_trades_closed_complete check (
    (status = 'open' and exit_price is null and pnl is null and close_reason is null)
    or (status = 'closed' and exit_price is not null and pnl is not null and close_reason is not null))
);

create index paper_trades_user_idx on public.paper_trades (user_id, status, opened_at desc);

alter table public.paper_trades enable row level security;

create policy paper_trades_select_own on public.paper_trades for select to authenticated
  using (user_id = (select auth.uid()));
create policy paper_trades_insert_own on public.paper_trades for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'open' and public.module_is_enabled('paper-trading'));
create policy paper_trades_update_own on public.paper_trades for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.module_is_enabled('paper-trading'));
create policy paper_trades_delete_own on public.paper_trades for delete to authenticated
  using (user_id = (select auth.uid()) and public.module_is_enabled('paper-trading'));

revoke all on public.paper_trades from anon;
revoke insert, update on public.paper_trades from authenticated;
grant insert (symbol, direction, volume, entry_price, stop_loss, take_profit) on public.paper_trades to authenticated;
grant update (stop_loss, take_profit, status, exit_price, pnl, close_reason) on public.paper_trades to authenticated;

-- A closed trade is history: it cannot be changed or reopened. The closing time is the database's.
create function public.paper_trades_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status = 'closed' then
    raise exception 'a closed trade cannot be changed' using errcode = '42501';
  end if;
  if new.status = 'closed' then new.closed_at := now(); end if;
  return new;
end $$;
revoke all on function public.paper_trades_guard() from public, anon, authenticated;

create trigger paper_trades_guard before update on public.paper_trades
  for each row execute function public.paper_trades_guard();
