# F03-B2 multi-market continuous PAPER workspace

Frontend baseline cb92eceeaf28dc48817ce1c04653d230d8f4f74f with blocker evidence f0dad6ea79fd242e9962974077f4b508f4a41787. Branch codex/build-f03b2-multimarket-ui. Application commit 3845be454a2a3a7bff81465107ddfee9d64d23a2.

The previous backend prerequisite is resolved at Predator producer 718cbbbf6059e214ac12f2cdffd1b62c4b95423a. Contract digest 8cea6a3c0477391d94fb288ca302b99d17bab82874c367688a88cdecfd0187d1. The lock, pinned CI producer checkout, generated TypeScript client and standalone runtime validators are updated. The validator generator explicitly includes MultiMarketBotBoard.

## Implementation

The existing botBoard and botCommand client methods explicitly send profile=multimarket-v1 on GET and POST /continuous. Existing scope-aware queries, current CSRF headers, revision checks, command idempotency keys and cancellation/generation barriers are reused.

The existing Automation Studio bot dashboard discovers market, instrument, compatible strategy, timeframe, scenario and decimal capital bounds from the board. Instrument changes reset selections from that instrument's metadata. Missing or incompatible discovery disables creation. Capital checks use exact integer cents. No provider lists or strategy compatibility maps are introduced. Existing mock BTCUSD and synthetic crypto choices remain advertised by the backend.

The same dashboard continues to show multiple wallets, equity curves, P&L, fees, funding, drawdown, win rate, profit factor, signals, orders, fills, worker/feed health and protection. Dated exposure is labelled Stress exposure and perpetual exposure Gross exposure. Exact signed price formatting and missing-value states are preserved. Contract cards show current revision, kind, simulated expiry, settlement model and qualified successor. Awaiting rollover, completed rollover, terminal expiry and reconciliation-required states have explicit labels. Start/resume are disabled during blocked expiry/reconciliation states. Supported lifecycle commands come from instrument metadata.

The workspace displays synthetic PAPER limitations, eight wallets per anchor, restricted successors and LIVE disablement. Loading, empty, unauthorized, error and stale discovery states are explicit. The existing polling timer updates stale age even if a request hangs, and commands are blocked when discovery is stale. The timer and request cleanup remain in place.

## Actual checks

- npm exec -- tsc --noEmit passed.
- Twelve focused tests passed across multimarket-bots, futures-api, session-workspace and terminal-financial suites. Coverage includes instrument switching, signed strategy eligibility, empty/stale discovery, frame/scenario/capital rejection, exact signed/null formatting, rollover and terminal/reconciliation labels, opt-in GET/POST, lifecycle command headers/keys, invalid response rejection, crypto client behavior and existing tenant cache/late-response isolation.
- Demo build with VITE_B04_SESSION_API=1 and VITE_B11_DEMO=1 passed.
- Legacy build passed. Existing Vite chunk-size warnings remain.
- Client generation matched the pinned producer. Repeated validator generation produced identical artifacts.
- Source and both built-output secret scans and git diff checks passed.
- Independent targeted review found no blocking security/financial issue. Its stale-clock observation was corrected using the existing polling timer.

Browser walkthrough, visual layout verification, end-to-end PostgreSQL UI journeys and hosted CI were not run in this bounded frontend task. Tests use synthetic fixtures and mocked transports. Backend API/PostgreSQL lifecycle evidence remains in Predator F03-B1-A.

## Limitations and safety

Synthetic sessions, initial-revision qualification, one gold successor and eight wallets per anchor remain backend limits. No real-market PAPER, SANDBOX or LIVE execution is enabled. Chart renderers, Expert Picks, other routes, backend code and financial calculations are unchanged. The previous blocker document is retained as historical evidence and marked resolved.

Actual model gpt-6.1-sol. Reasoning effort and session reference unavailable. No credentials, real notifications, broker calls or trades were used. The feature branch is pushed without merging into testing.

## Capital syntax correction and testing integration

Correction commit 28e6dd973ccca56696e9a3a2ea1d9b9682f56236 applies the exact BotCommand capital pattern: a nonzero first digit, four through six integer digits and an optional one or two decimal digits. Advertised numeric bounds continue to apply using exact cents. Regression cases reject leading zeros, whitespace, signs, scientific notation and unsupported decimal forms, while retaining valid minimum/maximum inputs.

All 13 focused tests passed across multimarket-bots, futures-api, session-workspace and terminal-financial. Typecheck, demo build, generated-client compatibility, source secret scans and diff checks passed. No backend or contract changes were needed. Comprehensive browser acceptance is deferred to F03-B3. The validated branch is authorized for fast-forward integration into testing.
