# F04-B — Broker selection UI

Branch `codex/build-f04b-broker-selection-ui`, from BitbotUI `origin/testing` (`76806ddb6f0ee3f6b2bcc7daa0ded065f7fbf67b`). Contract producer pinned to Predator `0e72b4104f3d8b63dbdd73114fbcfec40975e6a9`; lock, CI checkout, generated client and validators updated together.

The existing Bots workspace now uses authenticated `broker-selection-v1` GET/POST. It requires explicit synthetic broker and authorized virtual PAPER account selections. Instruments/markets intersect provider eligibility, and existing instrument strategy/frame/scenario/capital constraints remain authoritative. Changing broker/account clears dependent selections. Missing account/discovery fails closed; stale discovery blocks submission using the existing query boundary. Create requests include brokerSelection. Bot details display the persisted broker/account binding. No new dashboard, external execution, backend changes, chart changes or LIVE authority.

## Checks

- `node --import /workspace/predator/node_modules/tsx/dist/loader.mjs --test tests/multimarket-bots.test.mjs`: 5 passed (selection eligibility, missing/foreign accounts, opt-in transport and enrollment binding, lifecycle/idempotency keys, invalid responses, signed/null prices, capital syntax and bounds, crypto and contract-state regression).
- `npx tsc --noEmit`: passed. Selection helper accepts the common catalogue fields without confusing strict profile discriminants.
- `npm run build`, `npm run build:lab`: passed. Authenticated demo build: `VITE_B04_SESSION_API=1 VITE_B11_DEMO=1 npx vite build --outDir /dev/shm/f04ui-demo`, passed. Generated output was not committed. Existing chunk/Browserslist warnings remain.
- Producer `scripts/check-futures-generation.mjs` against the absolute generated-client path: passed. Repeated client generation compared byte-for-byte; repeated validator generation compared with `cmp`: passed.
- Producer `scripts/scan-secrets.py` over frontend sources, browser test and demo build; `git diff --check`: passed.
- Chromium acceptance: `tests/browser-broker-selection.py` uses actual loopback authenticated APIs and fresh disposable PostgreSQL. Checks both providers, nine versus four eligible instruments, blank incompatible selection until account/instrument is selected, two enrolled wallets, persisted binding details after reload, fixture-tenant switch isolation, desktop/mobile overflow and screenshots. Unauthorized-response injection tests session eviction, sign-in presentation and absence of create controls; financial responses are not mocked.

Reproduce browser setup using Predator `integration/run-f04a.sh` provisioning prefix (through `provision-sandbox.mjs`) with a fresh native disposable PostgreSQL cluster, then set `B11_OFFLINE_DEMO=1 B132B_OFFLINE_PAPER=1 B11_PORT=35795 B11_UI_DIST=/dev/shm/f04ui-demo B11_BROWSER_OUT=/dev/shm/f04ui-shots` and run the absolute browser-test path from Predator. Existing databases/volumes are untouched; all generated passwords remain process-local.

Screenshots: `F04-B/broker-desktop.jpg`, `F04-B/broker-mobile.jpg`. Initial browser harness issues (incorrect demo flag, label locator semantics, setup already open, and refresh racing an automatic unauthorized response) were corrected without weakening application authorization.

No hosted CI polling or merge was performed. Independent review remains pending. Scope is synthetic PAPER only; accounts are virtual anchor namespaces, not venue accounts. LIVE remains disabled. No credentials, broker calls or deployments. Exact served model/effort/session metadata unavailable; tools used: local shell, TypeScript, generated contracts, Chromium/Playwright and disposable PostgreSQL.
