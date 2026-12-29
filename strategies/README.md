# Strategy Vault

This folder is the source of truth for remotely managed strategy definitions.

## Rules
- The app reads `registry.json` from the public GitHub raw URL at runtime.
- Strategy files are versioned JSON, not executable JavaScript. The app must never eval or dynamically execute remote code.
- Adding a strategy: add its JSON file, add one registry entry, and commit both. Existing app clients can discover it on their next registry refresh; no app rebuild/deploy is needed for a strategy already supported by the installed engine.
- Removing a strategy: remove its registry entry (and delete its JSON file if it should be permanently removed). The app stops offering it after the next refresh.
- Changing only parameters in a supported engine: update the strategy JSON and commit.
- A genuinely new engine or indicator requires a one-time app-engine update. After that, new strategy definitions using that engine can be added remotely.
- Status values: research, backtest-passed, paper-verified. Never label a strategy profitable based on a single run or in-sample backtest.
- The app must fail closed: invalid, stale, unsupported, or unavailable strategy definitions cannot open paper positions.

## Validation gate
Before a strategy is promoted, evaluate out-of-sample and walk-forward results with fees, spread/slippage assumptions, sample size, drawdown, profit factor, expectancy, and stability across symbols/timeframes. Continue paper trading before any real-money discussion.
