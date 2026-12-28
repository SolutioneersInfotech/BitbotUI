# B20-B · Standard terminal

Testing baseline `971638402ba3d45d74530f7521eab53c382f0127`. Implementation `cff5ac02fe7517bc5e133ae2e30b3f74842572bc`. Codex used local Git, Node 24, Vite, Python Playwright and Chromium. Model version, effort and session reference unavailable.

## Browser evidence

Each capture uses the compiled standard application from index.html through SessionFoundation, the account directory, the public quote query and the TESTNET board. The browser intercepts all requests against an invalid domain with synthetic read-only responses. No credential, issuer, broker, trading command or production session is involved. Prices, IDs, timestamps and account summaries in the screenshots are test fixtures.

| Theme · viewport | Before | After |
|---|---|---|
| Dark · 1440×900 | [Before](before/dark-1440.png) | [After](after/dark-1440.png) |
| Light · 1440×900 | [Before](before/light-1440.png) | [After](after/light-1440.png) |
| Dark · 1920×1080 | [Before](before/dark-1920.png) | [After](after/dark-1920.png) |
| Light · 1920×1080 | [Before](before/light-1920.png) | [After](after/light-1920.png) |
| Dark · 390×844 | [Before](before/dark-390.png) | [After](after/dark-390.png) |
| Light · 390×844 | [Before](before/light-390.png) | [After](after/light-390.png) |

[Directory](after/directory.png) · [Drawer](after/drawer.png) · [Reduced-motion session loader](after/loading.png)

## Checks

Passed locally with 40 tests and zero skips. Commands from repository root using Bash, Chromium at /usr/bin/chromium and Python Playwright. For comparison use the baseline standard output in place of /dev/shm/b20b and pass --before after the destination directory.

```sh
node --test tests/{terminal-feed,desk,retirement-component,testnet-retirement,testnet-api,multimarket-bots,auth-guard,session-workspace,standard-profile,standard-routes,terminal-financial,pick-chart}.test.mjs
node_modules/.bin/tsc --noEmit --incremental false
npm run build:standard -- --outDir /dev/shm/b20b
python3 tests/browser/terminal-shell.py /dev/shm/b20b /dev/shm/after
python3 scripts/scan-secrets.py /dev/shm/b20b
git diff --cached --check
```

- All six after captures rendered three fixture bots and a 46px header. Command Center heading top measured 108.2px desktop and 102px mobile. Drawer, Escape, keyboard collapse, ticker pause/resume, hover, focus, delayed marker, two chart selections, reduced motion, 15s loader timeout via browser clock and HTTP 503 retry passed. The hover test targets the still ticker viewport because Playwright waits indefinitely for a moving symbol to stabilize.
- Independent review identified scope-remount mode loss, inconsistent chart and watchlist freshness, ticker scroll recovery and a stale test selector. Corrections retain the view for the same user/tenant and restore the verified directory mode. Chromium selected a BACKTEST account and verified the execution selector stayed on TESTNET. The existing PostgreSQL onboarding scripts were updated for the drawer but were not run.
- Shared quote query retains one 15s polling owner. Chart history still uses the existing separate candle endpoint. No new execution authority, backend or OIDC changes. LIVE disabled.
- Pages documentation specifies npm run build:standard and dist. Verified standard compilation loads the session provider, includes Workspace settings and preserves /api/v1/* and /ws/v1 in _routes.json. build:prod is a distinct profile. A public index GET returned HTTP 403, leaving the actual hosted build setting unverified. No confirmed mismatch. Large-chunk and Browserslist warnings remain. No deployment or hosted CI results claimed.
