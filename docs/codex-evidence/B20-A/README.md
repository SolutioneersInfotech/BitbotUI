# B20-A · Trading terminal

Base `54f5767664a5cf0f597142b62e0b78392e94fc22` includes PR #25. Implementation `bd179f900c87b676ffb087ed5bbd6bbe142820a6`. Codex worked locally with Git, Node 24, Vite and Chromium. Exact model, reasoning effort and session reference unavailable.

Shared filters, compact tables, numbered fieldsets, counts and confirmation dialogs keep management on the existing routes. Account directory visibility changes presentation only. PAPER wallets remain independent. TESTNET account activity can include manual orders. A stopped strategy alone never establishes exchange closure. Independent review identified future timestamps and missing pending stop counts. Both were corrected and covered in the focused tests.

## Verification

- 36 passed, 0 skipped via `node --test tests/{desk,retirement-component,testnet-retirement,testnet-api,multimarket-bots,auth-guard,session-workspace,futures-api,standard-profile,standard-routes,terminal-financial}.test.mjs` (Bash).
- Passed `node_modules/.bin/tsc --noEmit --incremental false`, `npm run build:standard -- --outDir /dev/shm/newcss`, `npm run build:prod -- --outDir /dev/shm/prod20`, `python3 scripts/scan-secrets.py /dev/shm/prod20 /dev/shm/newcss` and Git whitespace checks. Standard build warns about large chunks. Browserslist data update remains outstanding.
- Isolated Chromium mounted the shell, TESTNET dashboard and Integrations with read-only fixture responses and intercepted networking. The fixture banner replaces account-directory content. Auth, ticker and execution-mode selector were outside the visual harness. Verified search, reset, card/table switch, details, reconciliation dialog and Escape, archived action restrictions, issue filter, keyboard sidebar collapse and horizontal fit at 125% CSS zoom on desktop. Initial archive locator casing mismatch corrected in harness and rerun.
- No authenticated exchange, real orders, backend changes, deployment or full browser onboarding run. Updated the onboarding script for explicit Stop confirmation. No claims of venue or production acceptance.

| Screen | Before | After |
|---|---|---|
| Command Center · dark 1440 | [Original](old-center.png) | [Cards](new-center.png) · [Compact](new-compact.png) |
| Command Center · light 820 | [Original](old-tablet.png) | [Tablet](new-tablet.png) |
| Automation Studio · light 1280 | [Original](old-studio.png) | [Setup](new-studio.png) |
| Automation Studio · dark 390 | [Original](old-mobile.png) | [Mobile](new-mobile.png) |
| Automation Studio · light 390 | [Original](old-phoneLight.png) | [Mobile](new-phoneLight.png) |
| Portfolio · light 1260 | [Original](old-portfolio.png) | [Account activity](new-portfolio.png) |
| Integrations · dark 1140 | [Original](old-broker.png) | [Broker](new-broker.png) |

## Contract limits

TESTNET reports wallet balances and account unrealized P&L where supplied. No inferred total equity, performance curve, per-bot return or worker heartbeat. Archived lifecycle summaries persist but the last authorized detailed report is session-cache dependent. PAPER shows per-wallet curves and worker health. It exposes no editable risk overrides or retirement API. LIVE stays disabled.
