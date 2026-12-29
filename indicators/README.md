# Remote indicator registry

This registry is independent from the application bundle. The client reads it from the public GitHub `main` branch every 15 seconds while the app is open. Adding, editing, disabling, or removing a registry entry is reflected in the running page on the next successful poll; no page reload or app redeploy is needed for registry data changes.

Each entry declares a stable id, display name, category, supported calculation operation, source, default period, and display preference. The UI can safely render metadata from this file. Calculation operations must be implemented by the trusted local calculation engine; arbitrary JavaScript from this public repository is never evaluated.

Current operation catalogue: SMA, EMA, WMA, RSI, MACD, ATR, ADX, Bollinger Bands, Stochastic, CCI, ROC, OBV, VWAP, MFI, Williams %R.

To add a calculation operation that the engine does not yet support, extend and test the trusted calculation engine in a reviewed code release. Registry metadata alone cannot safely invent a new mathematical implementation.
