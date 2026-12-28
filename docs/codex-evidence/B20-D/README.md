# B20-D · Market terminal

BitbotUI testing baseline `9bdf48258908bde8c510d1eef49e7852f5c57e7e`. Implementation `3177f6999ab89711ebd6060c39aa756f66b43d42`. Codex used local Git, Node 24, TypeScript, Vite and Playwright Chromium. Exact model variant, reasoning setting and session reference unavailable.

## Legacy inventory

| Source under client/src | Recovery and boundaries |
|---|---|
| components/chart/IndicatorToggleBar.tsx, stratigy-chart.tsx and types/chart-types.ts | All seven toggle families plus volume. Independent EMA controls, editable settings and synchronized native Lightweight Charts 5.0.9 panes. Existing legacy and Expert Picks renderers remain intact. |
| hooks/useIndicatorSeries.ts and stratigy-chart.tsx | Legacy bearer token and commodities feeds excluded. The standard client reads scoped public TESTNET snapshots and closed candles through the existing authenticated market route. Local study results have fixture coverage, without a claim of numerical equivalence to the former service. |
| components/chart/TimeframeSelector.tsx | Existing presets for 1m, 15m, 1h and 1d. The standard 5m and 30m defaults use the 1h parameters. Predator permits these six resolutions and a window of up to 160 bars. No native 4h or weekly history. |
| components/trading/chart.tsx and technical-analysis.tsx | Excluded static commodity examples, default gold fallback and legacy cross-timeframe summary feeds. No extra validated indicator families found. Legacy divergence annotations, strategy commentary and multi-timeframe summary cards are outside this recovery. |
| session/market-view.tsx and testnet-bots.tsx | Shared price view now includes a screener, zoom and study controls, scoped local display preferences and journal markers. TESTNET buy/sell markers require a matching product, symbol and timestamp inside a returned candle. The report lacks confirmed entry/exit roles and working stop or target prices. Configured percentages cannot establish levels. Synthetic PAPER equity stays separate from venue candles. |

## Reading the chart

Bollinger uses population deviation and a 20-bar mean with two deviations by default. EMA and MACD seed with arithmetic means. Wilder RSI, ATR and ADX require adjacent observations. Flat RSI is 50 and zero directional movement gives ADX 0 after warm-up. Missing intervals restart calculations. The chart uses observation spacing, so visual line segments are not evidence of intermediate trades. Raw OHLCV labels retain provider text. Axis precision follows observed price decimals up to 12 places because the public candle contract lacks tick metadata.

The screener excludes delayed or missing changes from mover groups. Presentation preferences are local to the browser and workspace. Exchange credentials and execution records are never persisted as chart settings. The chart uses the installed open-source library with its attribution enabled.

## Verification

Both images use deterministic intercepted fixture requests. The mobile capture scrolls to the synchronized panes. No production traffic, venue orders or authenticated exchange acceptance.

[Desktop · dark](desktop.png) · [Mobile · light](mobile.png)

Local checks passed. Sixteen Node tests cover study calculations, gaps, missing volume, validation, marker attribution and existing route/chart behavior. The advanced browser journey exercised the screener, symbol races, frame changes, overlapping studies, modes, a changed refresh with a zoomed cursor, theme changes, preference restore and narrow layout. The standard shell journey also passed before the final marker extraction. The final build passed ten drawer dismissal and fallback cases. Vite emitted browser data and chunk size warnings.

```bash
node --test tests/{studies,terminal-feed,standard-routes,workspaces,pick-chart}.test.mjs
node_modules/.bin/tsc --noEmit --incremental false
npm run build:standard -- --outDir /dev/shm/dbuild
python3 tests/browser/terminal-shell.py /dev/shm/dbuild /dev/shm/dshots --advanced
python3 tests/browser/terminal-shell.py /dev/shm/dbuild /dev/shm/botcheck --drawer-focus
python3 scripts/scan-secrets.py /dev/shm/dbuild
```
