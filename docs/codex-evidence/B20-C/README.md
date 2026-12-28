# B20-C · Authenticated trading workspaces

Base `95738dcf24099c8b7114925a373a58415b2c9230` on testing. Implementation `7c6a7efc1603f02046ed41a9505c73d4816baafa`.

## Routing and authority

Previously, standardRoute collapsed destinations into shared bot and catalogue results. StandardWorkspace selected a broker view and reused management markup with different titles. The standard session now keys the workspace by scope, the URL carries execution mode, and standardRoute preserves destination identity. TESTNET and synthetic PAPER share their respective scoped query roots across screens. Only Automation Studio renders full management. Research retains the existing research workspace. Restricted Alpha Lab and Expert Picks explain permission requirements before fetching protected data.

Dashboard and risk emergency actions still require confirmation. Strategy links prefill the wizard and carry no order authority. New bots require separate creation and activation. The UI preserves lifecycle checks, quarantine, and backend command authority. LIVE remains disabled.

## Backend dependency report

| Surface | Available now | Remaining dependency |
|---|---|---|
| Command Center and Portfolio | Verified USD wallet summary, per-asset balances, blocked margin ratios, signed positions and separately attributed inventory | Historical equity/valuation series, exchange multipliers and currency conversions for a combined allocation or notional. No inferred returns or combined account and bot totals. |
| Automation and Risk | Confirmed lots on matching lifecycle records, risk settings, emergency status, reconciliation and quarantine | Protective order linkage, acknowledged coverage and authoritative breach events. Configured percentages cannot establish coverage. |
| Profit | Nullable account and bot realized/unrealized values, individual fees, synthetic PAPER wallet performance | Complete TESTNET settlement, fee currency and attributed realized ledger. Missing P&L remains unavailable. Filtering the visible fills does not recalculate returns. |
| Flight Recorder | Recent bot activity, last signal, journal and exchange fills, open orders, archive times and reconciliation status | Complete paginated event history with timestamps and causal identifiers. Verification time cannot date an order or disposition. Undated rows are excluded from date matches. |
| Strategies and markets | Authorized definitions, instruments, frames and configurable limits. Synthetic compatibility uses eligible strategies and broker/account discovery. | Per-strategy TESTNET qualification matrix, parameter definitions and independent performance evidence. No performance claims. |

## Verification

Codex used Git, Node 24, Vite, TypeScript and Playwright Chromium. Exact model variant, reasoning effort and session reference unavailable. Independent review identified Compact controls hidden by the detail dialog, stale order counts, missing lifecycle invalidation and mode loss on navigation. Separate management selection, verified snapshot gates, lifecycle revalidation and mode propagation address these findings.

Run from the frontend root with Chromium at /usr/bin/chromium and Python Playwright installed.

```bash
node --test tests/{workspaces,standard-routes,standard-profile,session-workspace,terminal-feed,desk,retirement-component,testnet-retirement,testnet-api,multimarket-bots,expert-picks,pick-chart,terminal-financial,futures-api}.test.mjs
node_modules/.bin/tsc --noEmit --incremental false
npm run build:standard -- --outDir /dev/shm/cbuild
python3 tests/browser/terminal-shell.py /dev/shm/cbuild /dev/shm/cshots --routes
python3 tests/browser/terminal-shell.py /dev/shm/cbuild /dev/shm/cbase
python3 scripts/scan-secrets.py /dev/shm/cbuild
```

46 focused tests passed. Typecheck, standard build, secret scan and both browser runs passed. Vite reported chunk size and browser data warnings. The compiled standard app used intercepted fixture GETs. The browser rejected mutations and external traffic. Coverage included connected, empty, stale, restricted, reconciliation and quarantine states, strategy prefill, validation and back navigation, Compact controls, drawer focus, filtered fees, mode isolation, themes, ticker, public/pick chart handoff and history. No hosted authentication, database-backed onboarding, actual broker sessions, command submissions or production verification were run.

## Fixture screenshots

All figures, candles and identities below are test fixtures. These are viewport captures from the compiled standard application.

| Destination | Desktop | Mobile |
|---|---|---|
| Command Center | [1440 × 900](center-1440.png) | [390 × 844](center-390.png) |
| Automation Studio | [1440 × 900](Automation-page-1440.png) | [390 × 844](Automation-page-390.png) |
| Portfolio Intelligence | [1440 × 900](portfolio-1440.png) | [390 × 844](portfolio-390.png) |
| Risk Guardian | [1440 × 900](risk-1440.png) | [390 × 844](risk-390.png) |
| Profit Manager | [1440 × 900](profit-1440.png) | [390 × 844](profit-390.png) |
| Flight Recorder | [1440 × 900](flight-recorder-1440.png) | [390 × 844](flight-recorder-390.png) |
| Strategies | [1440 × 900](strategies-1440.png) | [390 × 844](strategies-390.png) |
| Markets | [1440 × 900](markets-1440.png) | [390 × 844](markets-390.png) |
| Integrations | [1440 × 900](integrations-1440.png) | [390 × 844](integrations-390.png) |
| Technical Analysis | [1440 × 900](analysis-1440.png) | [390 × 844](analysis-390.png) |
| Expert Picks | [1440 × 900](expert-picks-1440.png) | [390 × 844](expert-picks-390.png) |
| Alpha Lab | [1440 × 900](alpha-lab-1440.png) | [390 × 844](alpha-lab-390.png) |
