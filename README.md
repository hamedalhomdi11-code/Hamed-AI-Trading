# Hamed AI Trading

A mobile-first PWA for public-market analysis and **paper trading only**.

## Current MVP
- Permanent BTCUSDT 5-minute candlestick chart plus a second chart selected from the strongest qualifying signal.
- Public Binance Spot klines; no account, API key, or exchange credentials required.
- Scans BTCUSDT, ETHUSDT and SOLUSDT across 1m, 5m, 15m, 1h, 4h and 1d.
- Experimental EMA(9/21) + RSI filter; entries use the last fully closed candle.
- Virtual positions, stop/target checks, virtual balance, and closed-trade history.
- Responsive installable PWA shell.

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## Important limitations
- Experimental rules-based baseline, **not a validated AI strategy or investment advice**.
- No real orders and no broker connection.
- Current live market adapter is Binance Spot crypto only. Gold, FX and indices are not presented as live until a suitable free, reliable source is integrated.
- Scanning runs while the app is open; browser background throttling and device sleep can pause refreshes. No always-on backend yet.
- Binance public API availability, geographic access, rate limits and CORS behavior may vary.
- Paper positions and balance currently live in browser memory and reset on reload; durable storage is a follow-up.
