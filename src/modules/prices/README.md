# prices 0.3.0

Live price board (XAU/USD, BTC/USD, ETH/USD, EUR/USD). Page `/app/prices`, home widget `prices.board`.

The polling, sources and freshness rules live in `src/shared/market`, shared with the calculator and paper trading.
No table, no events. Registered closed by `20261224101000_prices__register.sql`.

- 0.3.0 (انتشار 0.18.0.4): فیلتر بازار (فارکس/کریپتو) و تابلوی اختیاری قیمت در صفحهٔ اصلی عمومی.
