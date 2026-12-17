# Standard TradeAstra frontend — Windows local HTTPS

This frontend has a separate standard profile. It does not use fixture sign-in or the reviewer launcher. Reviewer/legacy scripts and their routes remain unchanged.

## Dependencies and actual verification baseline

At implementation time remote Predator testing is `f6888279dcf273a1e58408df6e5873da767c3aca`, which **does not contain B15-A2a**. Normal default OIDC startup requires that separately reviewed feature (`beb3771b6fa16701226c08a5161ec470ed4b3231`). It also requires the separate unmerged backend branch `codex/build-b15a2b-standard-frontend` (HTTPS public-origin/listen-port opt-in). Do not merge either prerequisite implicitly. Until approved, use isolated worktrees for development/verification; do not claim the latest testing pair is an integrated ready runtime.

The browser test composition is B15-A2a plus the minimal backend public-origin adjustment. It preserves Host/Origin/CSRF/cookie checks. Never work around the old same-port restriction by rewriting Host/Origin, injecting fixture cookies or disabling authorization. Financial WebSocket producers are not currently enabled by the standard backend; routing exists but this does not create a qualified feed/subscription capability.

## Prerequisites

- Node 24, locked dependencies in both repositories; PostgreSQL 16 with existing migrations through 023 and restricted PAPER/BACKTEST roles. Preserve existing volumes. Follow Predator `docs/runtime/LOCAL.md`; no frontend command provisions/migrates existing data.
- An owner-registered Solutioneers OIDC client with exact callback `https://127.0.0.1:3443/api/v1/auth/callback`, S256 PKCE and supported client auth, verified issuer/sub bindings, approved non-fixture accounts and grants. Do not infer identity from email. Follow explicit backend dry-run/apply provisioning instructions; no fixture identities, default balances or live broker credentials.
- A trusted local development certificate for 127.0.0.1. Use an approved mkcert installation. The commands below modify only a new certificate directory; the operator must protect the local CA and key. No actual keys/certificates are shipped in Git.

## Certificate setup (owner-operated PowerShell)

```powershell
mkcert -install
$tlsDir = Join-Path $env:LOCALAPPDATA 'TradeAstra\tls'
New-Item -ItemType Directory -Force $tlsDir | Out-Null
$identity = [Security.Principal.WindowsIdentity]::GetCurrent().Name
icacls $tlsDir /inheritance:r /grant:r "${identity}:(OI)(CI)F"
mkcert -key-file "$tlsDir\localhost.key" -cert-file "$tlsDir\localhost.pem" localhost 127.0.0.1 ::1
```

Keys/certificates must be outside both checkouts. Vite refuses TLS files inside its checkout and denies serving private certificate/key file extensions. Never use `NODE_TLS_REJECT_UNAUTHORIZED=0`, global browser certificate bypasses or production certificates for local development. The automated synthetic browser test pins only its generated test certificate and does not install/qualify Windows trust.

## API terminal (Predator approved prerequisite composition)

Load the protected owner-created environment from backend LOCAL.md; never place private configuration in Git or chat:

```powershell
. "$env:USERPROFILE\.tradeastra\normal-env.ps1"
$env:TA_RUNTIME = 'postgres'
$env:PORT = '3000'
$env:TA_ORIGIN = 'https://127.0.0.1:3443'
$env:TA_LOCAL_HTTPS_PROXY = '1'
$env:TA_OIDC_ISSUER = 'https://auth.solutioneers.in'
Remove-Item Env:TA_ISSUER_MODULE -ErrorAction SilentlyContinue
$env:TA_BINDINGS = Get-Content "$env:USERPROFILE\.tradeastra\normal-bindings.json" -Raw
# TA_OIDC_CLIENT_ID / optional confidential secret and restricted DB secrets come from protected environment.
npm ci --ignore-scripts --no-audit
npm run build
npm start
```

The backend binds HTTP only on 127.0.0.1:3000, accepts the canonical HTTPS frontend Host/Origin, and rejects direct wrong-Host requests and forwarded-header spoofing. It never binds publicly through this opt-in. If startup rejects the separate origin, the backend prerequisite is missing: do not disable checks.

## Worker terminal (Predator)

Load the same protected environment, TA_BINDINGS, PORT, TA_ORIGIN and TA_LOCAL_HTTPS_PROXY, then:

```powershell
npm run start:worker
# Development alternative: npm run dev:worker
```

Worker state is durable; explicit lifecycle commands are still required. Pausing/stopping does not guarantee flattening. This frontend neither enables LIVE nor autonomous Delta execution.

## Frontend terminal (BitbotUI)

```powershell
$tlsDir = Join-Path $env:LOCALAPPDATA 'TradeAstra\tls'
$env:TA_DEV_TLS_KEY_FILE = "$tlsDir\localhost.key"
$env:TA_DEV_TLS_CERT_FILE = "$tlsDir\localhost.pem"
$env:TA_API_TARGET = 'http://127.0.0.1:3000'
$env:TA_DEV_PORT = '3443'
npm ci --ignore-scripts --no-audit
npm run dev:standard
```

Open **https://127.0.0.1:3443**. No reviewer launcher is involved. The mode sets session/normal flags and disables reviewer/demo flags; do not put secrets in any `VITE_*` variable. API `/api` and WS `/ws` proxy to a separate loopback target, with no Host/Origin/cookie rewriting and no forwarded headers. Only the server-side proxy config reads key paths. Standard mode refuses to serve without TLS files and refuses remote/privileged/same-port upstream destinations. A standard static build served over HTTP is explicitly blocked before private API access.

`npm run build:standard` produces the same normal profile without requiring private TLS files during build. Static hosting/reverse proxy for deployment is a separate reviewed operation; `vite preview` HTTP is not a secure deployment. Legacy `npm run dev`/build and reviewer flags remain available independently.

## Session, scope and capability behavior

Sign in navigates to same-origin `/api/v1/auth/login`, then the registered issuer. The callback is handled by the backend OIDC verifier and returns to `/`; the frontend restores its session using an opaque Secure/HttpOnly cookie. No ID/access/refresh token is stored in browser storage. Logout uses the existing CSRF-protected local session revoke operation; upstream SSO/provider logout propagation remains unqualified.

The account directory queries authenticated tenant and PAPER/BACKTEST accounts. Directory selection is not a promise to change the backend's configured financial anchors. Futures/Bots use their existing scoped catalogue and authorized broker/account selection. No browser tenant/account or financial fact bypasses server admission. Normal views reuse the existing terminal, Alpha Lab, automation, Expert Picks and authorized HLC Classic/Astra views. Full legacy technical-analysis code/indicators remain unchanged; no missing OHLC or indicator data is invented for normal mode.

Unsupported permissions are not probed with forbidden background requests. Existing generation barriers cancel old work and evict private caches on session/tenant/account changes. Expired/unauthorized sessions return to sign-in; service outages have retry/error states; stale bot discovery retains existing action restrictions. Unqualified integrations, real-data feeds, active financial WS streams and LIVE remain unavailable. Do not interpret polling as a live WebSocket feed.

## Verification versus activation

The automated browser run uses mock OIDC transport with real RSA token verification and **actual disposable PostgreSQL financial APIs**, not fake financial responses or fixture sign-in. It covers local HTTPS/cookies, non-fixture tenant/account discovery, backtest completion, PAPER enrollment, API restart, local logout, tenant isolation/foreign-wallet denial, actual test-session expiration, authorized pick chart renderers and session outage handling. See `tests/browser/README.md` for reproduction and evidence for exact backend composition.

Real Solutioneers browser acceptance, registered-client settings, Windows mkcert/operator trust and issuer-side logout are pending owner qualification. The separate backend branches remain unmerged pending review. No public deployment, paid infrastructure or production traffic is authorized by this guide.
