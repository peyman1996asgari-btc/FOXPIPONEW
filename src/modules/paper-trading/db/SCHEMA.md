# paper-trading: database

SQL: `supabase/migrations/20261224102000_paper-trading__init.sql`. Module row: `20261219120300_paper-trading__register.sql`.

## paper_trades

Simulated positions. A person writes symbol, direction, volume, entry, stop and target when opening; later only stop,
target, and the closing fields (status, exit_price, pnl, close_reason). `closed_at` is set by a trigger, and a closed
row cannot be changed again. RLS: own rows only; writing needs an open module; anonymous visitors have no access.

The result is computed by the browser. It is a practice record, not evidence of a real trade.
