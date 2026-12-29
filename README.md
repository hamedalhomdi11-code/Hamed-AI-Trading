# Hamed AI Trading

A mobile-first PWA for public-market analysis and **paper trading only**.

## Live-streaming iteration
- Trade-by-trade Binance WebSocket streams for BTCUSDT, ETHUSDT and SOLUSDT.
- Live mark-to-market P&L for every open virtual position; the displayed P&L and portfolio equity move with incoming trades.
- Available virtual balance reserves the configured position notional; realized P&L is added to cash when a virtual stop or target is reached.
- Continuous multi-market/multi-timeframe rescan every 15 seconds while the session is running. The adaptive chart can switch to the strongest currently qualifying signal.
- The fixed BTCUSDT 5-minute chart remains in place; its current candle is adjusted by the live BTC trade stream.
- Live prices, stream connection status, last scan, open positions, and closed-trade history are shown in the interface.

## Current MVP
- Fixed BTCUSDT 5-minute chart plus an adaptive chart selected from qualifying signals.
- Binance public REST klines for analysis and Binance public WebSocket trade streams for live price updates; no account, API key, or exchange credentials required.
- Scans BTCUSDT, ETHUSDT and SOLUSDT across 1m, 5m, 15m, 1h, 4h and 1d.
- Experimental EMA(9/21) + RSI filter; entries use the last fully closed candle.
- Virtual positions, stop/target checks, floating and realized P&L, virtual available balance, and closed-trade history.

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
- Live tick streaming currently covers Binance Spot crypto only. Gold, FX and indices are not presented as live until a suitable free, reliable source is integrated.
- The adaptive opportunity scan runs every 15 seconds while the app is open and running. It is not a continuous scan of every exchange tick; the WebSocket independently updates prices and floating P&L on incoming trades.
- Browser background throttling, device sleep, network interruptions and Binance availability may pause updates.
- Paper positions and balance remain in browser memory and reset on reload; durable server-side persistence is a follow-up.
- The live stream is trade-by-trade, but network delivery is not guaranteed to be zero-latency.
