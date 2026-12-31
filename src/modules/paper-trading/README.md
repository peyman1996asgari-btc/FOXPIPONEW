# paper-trading 0.2.0

Simulated trading at market prices: several open positions, floating result, stop and target that close while the app
is open and the price is live, history. Page `/app/paper-trading`, the open-trades board at the top of the dashboard (slot `home.priority`).

Emits `trade.closed` (the journal writes it down when it is open). Table `paper_trades`: see `db/SCHEMA.md`.
No real orders are sent; spread and slippage are not modelled.
