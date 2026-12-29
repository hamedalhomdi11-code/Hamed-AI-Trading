# Remote strategy registry

The strategy registry is independent from the application bundle and is polled every 15 seconds while the app is open. A change to the registry (add, edit, disable, or delete) appears in the running UI on the next successful poll without a page reload or app redeploy.

Strategies are separate JSON files referenced by the registry. Every strategy must identify an engine supported by the trusted application runtime and declare markets, timeframes, status, and validation gates. Unknown engines are displayed as unsupported and must not open paper positions.

No remote JavaScript is downloaded or executed. Strategy rule definitions are data only. Adding new parameters/rules supported by an existing declarative engine can be done in JSON; a genuinely new algorithmic primitive requires a reviewed engine update.

Research status is not a performance certification. Backtest, out-of-sample, walk-forward and paper-trading evidence must be recorded before promotion. No strategy is assumed to be profitable, and no win-rate target is promised.
