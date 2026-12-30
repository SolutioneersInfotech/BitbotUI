# Standard runtime acceptance

Set `TA_FRONTEND_ROOT`, `TA_BACKEND_ROOT` and a new temporary `TA_TEST_DIR`. Install locked dependencies in both repositories. Use Predator testing at exact merged SHA `193c319cb5de25f156037683c982b7186fcded3d`, containing both OIDC and independent HTTPS ingress configuration. Verify `git -C "$TA_BACKEND_ROOT" rev-parse HEAD` before running. No local composition is required.

Start a **fresh disposable PostgreSQL** using the provisioning prefix from backend `integration/run-b15a2a.sh` (through `provision-sandbox.mjs`), retaining its generated secrets only in that shell. Instead of historical test invocations run:

```sh
python3 "$TA_FRONTEND_ROOT/tests/browser/standard-runtime.py"
```

The script starts/stops the actual standard API and HTTPS Vite frontend, provisions its own non-fixture identities/anchors using explicit operator tooling, and exercises a mock OIDC issuer with real RSA-signed ID tokens and PKCE verification. Financial API responses are never intercepted or fabricated. The browser intercepts only the mock issuer and an explicit session-503 outage case. Synthetic expiration is applied only to test-owned sessions in the disposable DB. Do not point at an existing/operator database. No real issuer, broker credentials or external trades are used.

A one-day temporary TLS key/certificate is generated outside the checkout. Chromium trusts **only that certificate's SPKI** through a test-process flag, with no global ignore-HTTPS setting or machine trust-store modification. This does not qualify Windows OS trust; owner commands use a trusted local mkcert CA. Private test keys and flow nonce/code files must not be committed. Only synthetic UI screenshots and sanitized result summaries are evidence artifacts.

For HTTP fail-closed acceptance, build the standard profile to an isolated temporary directory and set `TA_STANDARD_DIST`:

```sh
npm run build:standard -- --outDir /dev/shm/astra-standard-build
TA_STANDARD_DIST=/dev/shm/astra-standard-build python3 tests/browser/https-denial.py
```

This starts/stops a local temporary static HTTP server and proves the normal build denies HTTP before private API access. No PostgreSQL or broker connection is involved. Existing chart/mode/workspace unit suites cover cached-response generation barriers; they are not a production load or issuer conformance benchmark.

## B15-A4 new-user acceptance

`standard-onboarding.py` uses the same fresh disposable PostgreSQL provisioning prefix and backend PR24 at `d0f534e`. The test runtime enables policy only for a synthetic issuer, provisions restricted enrollment roles, performs actual database-backed first-login onboarding (no TA_BINDINGS), starts the real continuous PAPER worker and checks standard routes, fills, lifecycle, restart and foreign-tenant denial. Real issuer token transports remain mocked; financial responses are never mocked. This test requires the feature backend, not testing3311733. Run after builds to avoid unnecessary CPU contention; cold development-module assertions are bounded at20 seconds.

The Windows workflow independently runs actual `npm run dev`, mkcert idempotency, OS-trusted HTTPS, private-key HTTP denial and API/WS proxy transport on windows-latest. Its CA is freshly generated and pre-trusted only in that ephemeral runner to avoid GUI trust prompts. It is not a claim of real OIDC, PostgreSQL or private financial WebSocket execution on Windows.

## Explicit sign-out regression

Build the standard profile and run the isolated HTTPS browser test with a local Chromium installation:

```sh
npm run build:standard
TA_STANDARD_DIST="$PWD/dist" python3 tests/browser/explicit-logout.py
```

Set TA_CHROMIUM_BIN if Chromium is installed at a different path. Requires Python Playwright;
no database, provider credentials, or production calls. The mock deliberately retains
identity-provider SSO, so accidental navigation to login would recreate a session. Tests verify
failed revoke retry, session revocation, open/new tabs, reload/deep-link suppression and
an explicit fresh-login prompt. The same test exercises the first-use welcome guide,
optional skip, persistent opt-out, replay, mobile layout and safe Integrations navigation.
PostgreSQL-backed journeys separately verify the same
sign-out acceptance against a real local backend paired with the v1.2.0 producer.

## TESTNET performance across workspaces

Build standard and run the compiled, fully isolated GET-only acceptance:

```sh
npm run build:standard -- --outDir /tmp/ta-profit-standard
TA_STANDARD_DIST=/tmp/ta-profit-standard python3 tests/browser/profit-performance.py
python3 tests/browser/terminal-shell.py /tmp/ta-profit-standard /tmp/ta-portfolio-check --portfolio
python3 tests/browser/terminal-shell.py /tmp/ta-profit-standard /tmp/ta-command-check --command-metrics
```

These tests simulate authorized TESTNET workspace reads and the exact scoped
`/testnet/performance` response at desktop and mobile widths. They cover exact
decimal display, distinct currencies, confirmed zero versus unavailable,
historical-account realized scope, confirmed bot commissions, stale and
revised evidence, account rotation, old API 404 and temporary failure,
permission and route isolation, and bounded automatic reads across Automation Studio, Portfolio Intelligence
and Profit Manager. All requests use fixtures without real broker credentials.
For live owner acceptance, use an already connected verified TESTNET
workspace; a flat account is valid. Do not place trades to generate a test
P&L. Historical account realized remains unavailable without the separate
complete historical account settlement evidence.
