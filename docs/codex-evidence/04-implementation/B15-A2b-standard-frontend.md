# B15-A2b — Standard frontend and HTTPS routing

## Baselines, prerequisite discrepancy and disposition

Frontend starts from BitbotUI remote testing `78aaf3ea3cd972d421ab8c1e396083f911e99a5c` on `codex/build-b15a2b-standard-frontend`. Backend remote testing fetched during this task is `f6888279dcf273a1e58408df6e5873da767c3aca`: **it does not include B15-A2a**, contrary to the task's initial prerequisite assumption. No backend feature was silently merged. The owner explicitly approved a minimal adjustment on a separate unmerged backend branch and verification against that composition.

Dependencies requiring review/merge before the latest-testing pair is usable:

1. Predator B15-A2a OIDC adapter/provisioning `beb3771b6fa16701226c08a5161ec470ed4b3231` (separate unmerged branch `codex/build-b15a2a-oidc-auth`).
2. Predator `codex/build-b15a2b-standard-frontend`, based on `f688827`, minimal origin/listener-port prerequisite (implementation `15605a85fba2eb4892d595ea4cedbbd9a38c998c`; later evidence commit is in Git history). No auth/financial/role logic is copied into that branch.

Functional verification uses a **local-only composition** of B15-A2a plus that port adjustment, source commit `9d85eac053de2d56d4263f7820792e83a690e437`. It is not remote testing and is not a public deployment. The cherry-pick's documentation-only conflict retained the OIDC guide; runtime config/tests applied cleanly. Reproduce in a temporary backend worktree at `beb3771`, apply/cherry-pick the port prerequisite, resolve only LOCAL.md to retain OIDC instructions, and install locked dependencies. No integration branch is merged into testing by this task.

Frontend implementation commit: `5b4d2b7` (full SHA available in branch history). Independent security/tenant-isolation review remains a pre-merge gate.

## Implemented frontend

- `npm run dev:standard` / `build:standard` select the existing session foundation with an explicit normal profile. Standard requires HTTPS and excludes reviewer/demo flags; a standard build accidentally served over HTTP is denied before private API requests. Default legacy and reviewer modes remain separate.
- Reuses existing normal sign-in navigation to `/api/v1/auth/login`, backend callback and session restoration; no authorization code, verifier, ID/access/refresh token or issuer secret is handled/stored by the frontend. Secure/HttpOnly cookies and existing CSRF/local session revoke are reused.
- Normal authenticated mode reuses the actual terminal workspace, backtests, PAPER automation, Expert Picks, authorized HLC Classic/Astra views, marketplace and broker selection. Account/tenant discovery uses existing typed scoped clients; directory mode supports PAPER and BACKTEST. Directory selection is explicitly distinguished from the backend's configured trading anchors. No financial data, market eligibility or instrument list is hardcoded.
- Permission gating avoids forbidden background research/bot probes and does not use the presence of a reviewer fixture as authority. Existing generation barriers, cancellation, cache eviction, expiry and stale-bot restrictions are preserved. Backend/session outages have error/retry UI; expired/unbound access returns to sign-in. Shared Classic chart/indicator implementations, controls, themes and routes are not rewritten.
- Local HTTPS Vite config reads key/certificate files only server-side, requires them outside the checkout, denies serving private key/certificate extensions, binds only 127.0.0.1 with strict port, and restricts its target to a separate nonprivileged loopback HTTP listener. `/api` and `/ws` proxy without Host/Origin/cookie rewriting or forwarded-header injection. No TLS verification disablement is added to application commands.

## Minimal backend prerequisite

The prior standard config coupled canonical origin to listening port, making a separate TLS frontend proxy impossible without spoofing origin headers. New explicit `TA_LOCAL_HTTPS_PROXY=1` permits a separate **HTTPS 127.0.0.1 public port only**, retaining canonical-origin validation and all existing request guards. Default behavior is unchanged. Backend still binds HTTP on loopback and rejects wrong Host, foreign Origin and forwarded-header spoofing. No grants, migrations, issuer service, broker port, mode isolation or financial algorithms changed.

## Executed checks

- 21 focused frontend tests passed: `standard-profile`, `session-workspace`, `multimarket-bots`, `futures-api`, `pick-chart`. Covers profile/HTTPS exclusion, proxy policy, scope generation/late-response fences, session expiry/invalid state, shared WS cleanup, capital/lifecycle transport, signed/null values and chart-state regressions.
- Frontend `npx tsc --noEmit`, legacy `npm run build`, `npm run build:lab`, `npm run build:standard` passed. Existing bundle-size/Browserslist warnings remain; not a new capacity result. Generated bundles are not committed.
- Both producer generators matched existing frontend canonical/futures generated clients. Futures digest remains `ac65b52bea8293adbef89f2647c48df0583a28ca41403560c4435c645b0612bf`; existing pin remains valid because API schemas are unchanged.
- Backend prerequisite: nine focused runtime/B01 tests, typecheck, build, both generators and secret scan passed. Actual HTTP guard behavior was also checked in the composed browser run (direct wrong Host and foreign Origin both 403). This is not a full backend regression/CI or independent review claim.
- Chromium `tests/browser/standard-runtime.py` passed against actual composed standard API and fresh disposable PostgreSQL: HTTPS OIDC authorization redirect/callback with PKCE and RSA ID-token validation, no fixture sign-in, Secure/HttpOnly/SameSite cookie, no token/session storage, non-fixture account discovery, complete synthetic gold BACKTEST, stopped PAPER enrollment, API restart restoring cookie/session/wallet, actual published Expert Picks and authorized Classic/Astra charts, logout, different-tenant wallet isolation and foreign-wallet command 404, expiration of test-owned DB sessions and sign-in recovery, controlled session-503 outage hiding private workflows. Financial responses are real scoped PostgreSQL facts; only the issuer transport and explicit outage are mocked.
- Chromium `tests/browser/https-denial.py` passed using a normal static build served over HTTP: no private API requests and no fixture fallback.
- Existing native PostgreSQL setup/repeated migrations/recovery rehearsal passed in the browser harness. Test sessions/identities are newly provisioned non-fixture records in disposable databases only; existing records/volumes are not adopted or deleted.
- Secret-safe scan of changed sources and actual standard build output, shell/source syntax, evidence links and `git diff --check` passed.

## TLS and browser evidence qualification

The automated test generates a one-day synthetic local certificate outside Git. Chromium trusts **only that key's SPKI for the test process**, not a global ignore-HTTPS mode or machine trust-store change. This does not prove Windows mkcert trust or real issuer registration. [Desktop](B15-A2b/normal-desktop.jpg) and [mobile](B15-A2b/normal-mobile.jpg) screenshots show synthetic test data, not real issuer accounts or live-market returns.

The mock identity provider uses the real B15-A2a verifier with PKCE-bound one-use codes and RSA-signed ID tokens. It is not an assertion that a real Solutioneers user signed in. The test asserts actual DB-backed tenant/account denial and session expiry, not fake financial projections. Initial harness issues (test file location, already-open setup, missing explicit synthetic analysis publication before chart handoff) were corrected; application security assertions were not bypassed.

## Reproduction and unresolved gates

[Windows commands and environment prerequisites](../../runtime/STANDARD-WINDOWS.md) · [portable browser harness instructions](../../../tests/browser/README.md).

Actual executed setup in this environment used native PostgreSQL 16.11 at `/dev/shm/b15-pg/package/native`, the provisioning prefix of backend `integration/run-b15a2a.sh`, `TA_FRONTEND_ROOT=/workspace/scratch/b11b-ui`, `TA_BACKEND_ROOT=/workspace/scratch/b15b-composition`, and a new temporary `TA_TEST_DIR`. Then `python3 tests/browser/standard-runtime.py` from the frontend path. The loopback-only API target was 35650 and HTTPS frontend 3443 for test isolation. Node 24 and locked dependencies were installed. The HTTP-denial build used `--outDir /dev/shm/b15b-standard-build`. Native clusters and spawned processes were stopped; no Docker volume was deleted.

**Activation blockers:** prerequisite backend branches remain unmerged pending review; owner client registration/approved HTTPS callback, verified real subject bindings and operator certificate trust must be qualified. Real Solutioneers browser sign-in and issuer-side logout propagation remain unverified. Local logout is tested. Normal backend has no enabled financial WS producer: same-origin WS routing is configured, but active authenticated financial event delivery/reconnect under load is not claimed. No new distributed research scheduler or capacity qualification is included. PAPER browser verification covers enrollment/scoped controls; full normal continuous-worker fill/protection acceptance remains the backend B15 evidence, not a new real-market claim.

No LIVE, autonomous Delta, real-market enrollment, private broker credentials, production traffic, paid infrastructure or deployment. No independent review or hosted CI run is claimed. Exact model/effort/session metadata unavailable. Tools: local shell/Git, TypeScript, pinned contracts, synthetic TLS/OIDC and Chromium with disposable PostgreSQL. Both feature branches remain unmerged.
