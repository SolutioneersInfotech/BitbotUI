# B15-A4 — Standard frontend and developer experience

## Verified baseline and remote dependencies

Frontend baseline `4af21fd007f3b0cefa34ddb234f79e5de5a6c301`; branch `codex/build-b15a4-standard-experience`. Implementation through `f82cb00` (full SHAs in Git history). Predator testing remains `331173316e84d457db90f223b224dfc868a1212f`. Database onboarding is **unmerged** in Predator PR24 at `d0f534eb627989f5c60def7c570c80743fa2211d`; acceptance uses that exact feature source, not a claim that testing contains it. No backend branch was modified/merged here. Existing frozen canonical/futures contracts and pinned clients remain compatible; both producer checks and validator regeneration match.

Auth Service main was inspected at `b711bc6e9b13e7dbdca70e0aed7d3d173638154f`. `src/modules/portal/portal.routes.ts` contains GET/POST `/portal/forgot-password` and hosted reset forms; recovery REST routes remain service-owned. Actual public recovery GET returned its CSRF-protected form. No password/reset email was submitted. The centralized service is identity authority; product permissions remain Predator-owned.

## Implemented startup and security

- `npm run dev` and `dev:standard` run the standard HTTPS launcher at `https://127.0.0.1:3443`. Legacy startup is explicit `dev:legacy`; standard/legacy mode defines override inherited session/demo flags; no automatic HTTP/legacy fallback. Historical build variants remain preserved; normal assets use `build:standard`.
- `scripts/local-tls.mjs` provides repeatable mkcert setup and default managed paths outside Git under LOCALAPPDATA. Valid pairs are reused, IP SAN/expiry/key match are checked, restrictive permissions apply on reuse, broad Windows groups are removed from managed dir/key, and checkout-local TLS/CA paths are rejected. Missing mkcert gives installation instructions. Operator-supplied pairs remain supported without overwriting their files. No application TLS verification bypass is added.
- `scripts/dev-standard.mjs` probes normal API health with the expected public Host, then starts Vite with strict port and same-origin API/WS proxy. Wrong origin/listener config produces actionable diagnostics. Backend outage permits a frontend error/retry UI, not invented data or fixture fallback. Host/Origin/cookies/CSRF remain intact, with no forwarded-header injection.
- Recovery is navigation to the verified hosted portal only, no frontend password/token/email handling. Built-in OIDC begin/callback/restoration/logout remain server-owned. Unknown custom issuer recovery URLs are not invented.
- Standard navigation is restored across the full workspace. Dedicated route policy uses actual session permissions: bot-only onboarded users do not probe research or Expert Picks services. Existing full-grant users retain an explicit Futures/CR-01 selector rather than losing their prior PAPER workbench/wallets.

## Cross-page API audit and disposition

| Standard page | Authorized source / permission boundary | Result and explicit limit |
|---|---|---|
| Command Center | Typed `/api/v1/continuous?profile=broker-selection-v1`, bot.manage + audit.read | Existing wallet comparison reused; no invented aggregate account equity |
| Automation | Same scoped continuous discovery/commands, CSRF, idempotency and revision checks | Broker/account/market/instrument/strategy/frame/scenario/capital and start/pause/resume/stop preserved; worker independent of browser |
| Portfolio / Risk / Profit | Authoritative continuous BotReport metrics, contract state, protection/worker/feed facts | Same existing renderer reused; null/signed precision preserved, no fake P&L or risk calculations |
| Flight Recorder | Existing bot signals/orders/fills in expanded report | Latest bounded records, not a newly invented paginated audit service; full-grant users retain existing research audit view |
| Markets / Strategies | Same scoped continuous catalogue for bot users | Server-advertised compatible families/versions/frames/scenarios/capital; detailed equations/editable parameters/venue terms unavailable in that contract; account-specific restrictions rechecked by existing Automation form and backend |
| Full-grant Futures/CR-01 / Alpha Lab | Existing typed futures/canonical research clients | Existing components preserved through explicit authorized selector; execution controls require applicable permissions; bot-only onboarding does not imply research authority |
| Expert Picks / chart handoff | Existing typed pick API including id/revision/chart=true, picks.read + audit.read | Existing cards, alerts and authorized immutable Classic/Astra HLC chart integration preserved; no unauthorized feed probes |
| Technical Analysis | Authorized pick chart frames when explicitly selected | No qualified general OHLC/indicator API in standard runtime. Plain analysis shows accurate unavailable state and chart handoff link; no legacy exchange URL/CORS request or fabricated OHLC, volume or indicators |
| Integrations | Authorized virtual broker/account discovery through continuous API | Credential-backed `/integrations` is not mounted by normal backend; no unsupported connect control. Existing legacy integration page remains in explicit legacy mode |

Standard route composition imports existing scoped components; it does not mount old cross-origin analysis hooks or legacy account/API clients. Legacy Classic candlesticks, all indicators/header controls/timeframes, optional renderer, themes and routes are unchanged. They are not falsely presented as an authorized standard market-data feed. Main remaining analysis dependency is a qualified tenant-entitled OHLC/indicator contract plus grants; adding frontend URLs cannot solve that safely.

## Executed checks

- Full native `node --test tests/*.test.mjs`: **40 passed, zero failed/skipped**; `npx tsc --noEmit` passed.
- Final default, lab, production and standard build commands passed using distinct temporary output directories. Historical bundle-size/Browserslist warnings remain; no capacity result is claimed. Generated bundles are not committed.
- Both canonical/futures producer generation checks and both runtime validator regeneration checks passed against Predator feature source; existing digests/pins unchanged. Secret-safe scans cover source and all four built outputs. HTTP-only standard-build denial check passed (no private API requests, no fixture fallback).
- Existing-user Chromium journey against actual disposable PostgreSQL/standard API passed: mock-issuer PKCE/RSA login and secure cookies, gold backtest completion, preserved futures PAPER preview surface, separate continuous PAPER enrollment, API restart/session restoration, Expert Picks publication and both Classic/Astra HLC renderers, different-tenant denial, test-session expiry/relogin and backend-outage isolation.
- New-user Chromium journey passed with actual PR24 database onboarding, **no TA_BINDINGS**, active synthetic-issuer policy and the real continuous worker: all requested standard page headings without unexpected403, bot enrollment, actual strategy-generated simulated fills, start/pause/resume/stop, restart recovery, second newly provisioned tenant unable to see/control first tenant's wallet, expiry and outage denial. Financial responses were never mocked; only issuer transport/outage injection are synthetic.
- Actual **Windows** workflow passed at implementation commits including private-key denial: `npm run dev`, OS-trusted TLS at127.0.0.1:3443, repeated mkcert setup preserving key, API Host/Origin/CSRF proxy preservation and WSS transport handshake. Windows run `50624654213` plus earlier `50624325381` passed; Contract Foundation `50624654236` and private image `50624654287` passed. These are real Windows startup/transport checks, not Windows PostgreSQL or real issuer-login claims.
- Windows CI trusts only its newly generated ephemeral runner CA before mkcert setup to avoid a GUI trust prompt. HTTPS/WSS verification remains enabled. Transport fixture contains no identity/financial simulation. First Windows attempt was cancelled after its CurrentUser trust prompt stalled; corrected runner setup passed, not skipped. No developer machine's trust store was changed by these tools.
- Independent read-only security/session/regression review identified reused-key ACL and feature-preservation issues; both resolved. Reviewer independently passed11 focused tests, then final TLS test1/1 after CAROOT guard; no remaining reviewed blocker.

Reproduction: fresh native PostgreSQL16.11 via the backend provisioning prefix, `F03_PG_NATIVE=/dev/shm/b15-pg/package/native timeout 300 bash /workspace/work/b15a4/standard-onboarding.sh` and `timeout 360 .../standard-runtime.sh`. Both use `TA_BACKEND_ROOT=/workspace/predator` at d0f534e and isolated RAM clusters, not existing databases/volumes. Tests under `tests/browser` and `tests/windows` are committed. Cold Vite module assertions use bounded20-second waits; initial five-second render timeouts were corrected without removing auth/lifecycle assertions. An initial test diagnostic attempted a screenshot after Playwright shutdown; it was corrected so it no longer masks the original failure. Final runs passed.

Screenshots: [new-user desktop](B15-A4/onboarding-desktop.jpg), [mobile](B15-A4/onboarding-mobile.jpg), [Expert Picks](B15-A4/expert-picks.jpg). Synthetic data only; not live-market performance or real issuer accounts.

## Remaining backend/owner prerequisites

1. Review/merge Predator PR24 and separately apply migration024, restricted enrollment roles, exact-issuer policy/quota/expiry and optional preservation-only existing-binding import. Testing3311733 alone cannot onboard new users. No implicit merge or migration occurred here.
2. No registered `TA_OIDC_CLIENT_ID` is configured here. Real centralized existing/new-user login and password-reset delivery remain owner-operated acceptance. Register exact HTTPS callback, approve application membership and protect server credentials. Mock signed tokens/public recovery GET do not qualify this.
3. Auth Service password reset revokes service sessions; Predator issuer-side/back-channel logout propagation to already-issued opaque application sessions remains unimplemented/unqualified. Frontend navigation cannot supply that backend revocation guarantee.
4. General entitled OHLC/indicator frames, additional research/Picks grants and active financial WebSocket tickets/producers remain backend qualification work. No unauthorized capability was enabled to hide missing routes.
5. Windows CI proves clean-runner startup with trusted temporary CA; the owner's workstation still needs mkcert/PATH/OS trust approval and protected API/worker configuration. See [current Windows guide](../../runtime/STANDARD-WINDOWS.md).

Branch is pushed for review, not merged. No public deployment, real broker connection, external order, fabricated data rights or LIVE/autonomous Delta activation. Existing databases and Docker volumes preserved. Actual model/effort/session metadata unavailable; used local shell/Git, typed clients, real PostgreSQL/Chromium, public read-only Auth Service source/GET, Windows Actions and independent review.
