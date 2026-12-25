# B16 terminal acceptance

Predator PR #29, BitbotUI implementation 72af3c4. Standard HTTPS, Chromium 1440×1000, disposable PostgreSQL, local synthetic OIDC issuer. Screens show test identities. The market route used unsigned public Delta India TESTNET GETs. Observations labelled stale are unsuitable for execution.

| Area | Reused | Boundary or gap |
|---|---|---|
| Automation | Session workspace, scoped queries, bot activity, generation fences and PostgreSQL intent/fill journal | API arming flag describes the API process. Worker activity records skipped signals. Missing attribution leaves P&L unavailable. |
| Markets | Existing Delta REST origin, bounded lossless decoder, decimal functions, supported resolutions and Lightweight Charts | Legacy trading widgets depend on separate legacy transport. The standard chart consumes validated public candles through the authenticated runtime. No production feed, persistent watchlist or legacy indicator panel. |
| Picks | Synthetic futures registry, publish command, stored revisions and Classic/Astra frame viewer | Empty wallets need explicit publication. Strategy facets used to depend on published rows. Simulation timestamps reflect replay time. |
| Dashboards | Terminal theme, shell, forms, tables, existing wallet equity curves and Alpha Lab charts | Equity series require wallet history. Account directory selection leaves authorized server trading anchors in effect. |

Checks included 21 focused backend tests, 30 frontend tests, both typechecks, backend build, standard and production Vite builds, migration rehearsal and PostgreSQL Expert Picks API test. Independent review covered A–D. The browser ran a targeted adaptation of tests/browser/standard-runtime.py. It verified authenticated Automation Studio, one renewal after expiry with a preserved edited size using intercepted TESTNET status/board/refresh responses, public OHLCV rendering and watchlist selection, synthetic analysis and chart navigation. No authenticated exchange requests or order submissions. Private venue acceptance and Windows verification remain open.
