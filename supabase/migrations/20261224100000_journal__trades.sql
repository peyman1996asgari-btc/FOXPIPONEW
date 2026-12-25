-- Journal 0.3: an entry may also describe a trade. Additive only: existing rows keep working.
-- Run this file once, after 20261223100000_journal__init.sql and BEFORE deploying the app that reads these columns.

alter table public.journal_entries
  add column symbol text check (symbol ~ '^[A-Z0-9./]{2,12}$'),
  add column direction text check (direction in ('buy', 'sell')),
  add column volume numeric check (volume > 0 and volume <= 1000000),
  add column entry_price numeric check (entry_price > 0 and entry_price <= 100000000),
  add column exit_price numeric check (exit_price > 0 and exit_price <= 100000000),
  add column stop_loss numeric check (stop_loss > 0 and stop_loss <= 100000000),
  add column take_profit numeric check (take_profit > 0 and take_profit <= 100000000),
  add column pnl numeric check (pnl between -1000000000 and 1000000000),
  add column commission numeric check (commission between 0 and 1000000000),
  add column swap numeric check (swap between -1000000000 and 1000000000),
  add column traded_at timestamptz,
  add column followed_plan boolean,
  add column emotion text check (emotion in ('calm', 'confident', 'fear', 'greed', 'revenge', 'tired'));

grant insert (symbol, direction, volume, entry_price, exit_price, stop_loss, take_profit, pnl, commission, swap,
  traded_at, followed_plan, emotion) on public.journal_entries to authenticated;
grant update (symbol, direction, volume, entry_price, exit_price, stop_loss, take_profit, pnl, commission, swap,
  traded_at, followed_plan, emotion) on public.journal_entries to authenticated;
