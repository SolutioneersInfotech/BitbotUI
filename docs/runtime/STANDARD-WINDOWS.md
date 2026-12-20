# Standard TradeAstra development on Windows

`npm run dev` and `npm run dev:standard` now run the normal **HTTPS** workspace at **https://127.0.0.1:3443**. `npm run dev:legacy` explicitly selects the preserved legacy workspace at port 5173. There is no automatic legacy/HTTP fallback. Use Node 24 and the lockfile.

## Frontend: first run and repeatable startup

```powershell
npm ci --ignore-scripts --no-audit
winget install --exact --id FiloSottile.mkcert
# Reopen the terminal after installing mkcert so PATH is refreshed.
npm run tls:setup
npm run dev
```

Approve the mkcert Windows trust prompt **for your own generated development CA** if shown. Corporate restrictions may require your administrator. Do not bypass certificate verification or import someone else's CA private key. Subsequent startup reuses the valid pair. `tls:setup` can be repeated to repair OS trust without rotating a valid key. Managed key/certificate location: `%LOCALAPPDATA%\TradeAstra\tls\127.0.0.1-key.pem` and `127.0.0.1.pem`, outside the repository. The CA remains in mkcert's OS-local root (or an explicitly configured external `CAROOT`). Never commit/share the key or `rootCA-key.pem`.

The launcher checks validity, IP SAN, public/private-key match and expiry, restricts managed Windows ACLs (including on reuse), and refuses checkout-local TLS/CA locations. Missing mkcert yields installation instructions, not a cryptic TLS error or insecure fallback. Existing operator-managed pairs remain supported by setting **both** `TA_DEV_TLS_KEY_FILE` and `TA_DEV_TLS_CERT_FILE` to absolute external paths. Owner-managed key permissions and trust are the owner's responsibility. Unset both to use automatic managed setup.

Only public development configuration belongs in frontend `.env.standard.local`: optionally `TA_API_TARGET=http://127.0.0.1:3000`, `TA_DEV_PORT=3443`, and `VITE_OIDC_ISSUER=https://auth.solutioneers.in`. Do not put OIDC secrets, service database passwords, broker credentials or user bindings in frontend files or `VITE_*` values. An explicitly different OIDC issuer has no guessed recovery URL.

The launcher probes Predator health and prints the precise public-origin settings if Host is rejected. If the API is down, the frontend still starts and shows unavailable/retry states; it does not fabricate a session or financial values. Port 3443 is strict: stop your own duplicate frontend rather than silently opening another port.

## Predator API and worker

Backend **testing `3311733` does not include database onboarding**. New-user acceptance was verified against unmerged PR24 at `d0f534eb627989f5c60def7c570c80743fa2211d`. Review/merge that prerequisite and apply its forward migration024 through authorized administration before relying on self-service onboarding. See Predator `docs/runtime/ONBOARDING.md` for restricted role provisioning, exact-issuer admission policy, quotas/expiry and optional preservation-only import. Do not silently merge or run disposable setup scripts against an existing database.

API terminal (operator has prepared protected environment outside Git):

```powershell
. "$env:USERPROFILE\.tradeastra\normal-env.ps1"
$env:TA_RUNTIME = 'postgres'
$env:PORT = '3000'
$env:TA_ORIGIN = 'https://127.0.0.1:3443'
$env:TA_LOCAL_HTTPS_PROXY = '1'
$env:TA_IDENTITY_STORE = 'database'
# Requires reviewed onboarding backend, migration024, restricted enrollment
# role secrets and explicitly enabled policy. Existing manual mode remains supported.
# Remove TA_BINDINGS only for new installation or after verified existing-binding adoption.
npm ci --ignore-scripts --no-audit
npm run build
npm start
```

The protected environment must contain the owner-registered `TA_OIDC_CLIENT_ID`, optional server-only confidential client secret, PostgreSQL host/port, existing restricted identity/financial service secrets and API-only onboarding secrets. Register exact callback **https://127.0.0.1:3443/api/v1/auth/callback**. No owner-written issuer adapter or per-new-user `TA_BINDINGS` edit is needed with approved database onboarding. Login and account provisioning remain server-authoritative. Manual bindings remain compatible until safely adopted; no existing accounts are rewritten by the frontend.

Separate worker terminal:

```powershell
. "$env:USERPROFILE\.tradeastra\normal-env.ps1"
$env:TA_IDENTITY_STORE = 'database'
Remove-Item Env:B15_PAPER_ONBOARDING_PASSWORD, Env:B15_BACKTEST_ONBOARDING_PASSWORD -ErrorAction SilentlyContinue
npm run start:worker
```

Workers require existing identity/read/financial service credentials, not enrollment credentials. API startup does not start a worker or create real funds. Bots are created stopped and start/pause/resume/stop are explicit authenticated actions. Stop does not flatten an obligation. PAPER/BACKTEST wallets remain isolated; LIVE and autonomous Delta are disabled.

## Authentication and recovery

Sign in navigates to same-origin `/api/v1/auth/login`; Predator owns authorization code, PKCE, nonce/state, JWKS validation, callback and opaque Secure/HttpOnly session cookie. Browser JavaScript never receives/stores issuer tokens or passwords. Password recovery navigates to the verified Auth Service `/portal/forgot-password`; its hosted CSRF/email/reset/revocation logic remains service-owned. The frontend sends no reset email itself. Return to TradeAstra and begin a fresh login after recovery.

Auth Service main `b711bc6e9b13e7dbdca70e0aed7d3d173638154f` contains that portal contract, and the live public GET was verified. Real registered-client login and recovery email delivery are owner acceptance prerequisites; public metadata or mock-issuer tests do not qualify them.

## Routes and permissions

- Command Center/Portfolio/Risk/Profit/Flight Recorder reuse authoritative scoped PAPER bot projections for bot-management/audit users. No legacy MongoDB/account calls or fabricated aggregate P&L.
- Automation uses `/api/v1/continuous?profile=broker-selection-v1`, with server-driven broker/account/instrument/strategy/frame/scenario/capital restrictions. Full research users can select the preserved Futures/CR-01 workspace. Bot-only users do not probe research APIs.
- Markets/Strategies use the same authorized continuous catalogue. Detailed research/parameter/venue capabilities absent from that contract remain unavailable; no invented controls.
- Expert Picks/chart handoff requires `picks.read` and `audit.read`. Lack of grant is shown before any private request; frontend does not grant it.
- Technical Analysis can open authorized Expert Picks HLC frames with Classic/Astra. **General OHLC/indicator data has no qualified standard API contract yet.** It is explicitly unavailable, without legacy cross-origin requests or invented open/volume/indicators. All original Classic candlesticks/header indicators/timeframes remain unchanged in explicit legacy mode.
- Credential-backed `/integrations` is not mounted by normal Predator. Authorized virtual broker/account selection is in Automation. Financial WebSocket tickets/producers remain backend-unavailable; same-origin `/ws` proxying is transport support only.

## Troubleshooting

| Symptom | Action |
|---|---|
| mkcert missing | Install the official tool, reopen terminal, run `npm run tls:setup` |
| Trust warning | Approve only your CA; rerun setup or consult OS policy administrator; never disable verification |
| TLS pair rejected | Unset both stale TLS path variables to use managed setup, or supply a valid trusted external pair |
| API down / proxy503 | Start normal Predator API at loopback3000; check sanitized backend startup diagnostics |
| Host/origin403 | Set exact HTTPS `TA_ORIGIN` plus opt-in flag; preserve Host/Origin/cookies; no forwarded-header rewriting |
| New user denied | Verify reviewed onboarding backend/migration/policy/role credentials and registered issuer/client; never seed fixture identity |
| Empty stopped bot | Start explicitly; ensure separate worker is healthy. Missing valuation is unavailable, not zero |
| Analysis/research/Picks unavailable | Check actual endpoint/grant qualification above; do not enable quarantined legacy routes |

Use `npm run build:standard` for normal assets. Historical build/lab/production scripts remain compatible; do not deploy them as an implicitly authenticated normal runtime. No public deployment is part of this change.
