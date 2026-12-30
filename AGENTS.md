# BitbotUI repository guidance

Read this file and the relevant Predator `AGENTS.md` before frontend work. Read applicable evidence in `../predator/docs/codex-evidence/README.md`, especially U01–U06 and current P01–P04 planning docs. If paths differ in a worktree, locate the shared evidence branch rather than assuming repository contents.

## Product and architecture

- TradeAstra is a production-grade, broker-agnostic quant platform targeting crypto, gold/silver, WTI/Brent, S&P 500, SENSEX and eligible equities. Current support is partial; do not present planned capabilities as implemented.
- Keep pages focused on composition and user workflows. Put reusable view components in component modules, API contracts/client in a centralized typed data layer, and state/query policy in dedicated hooks/providers.
- Discover brokers, accounts, instruments, strategies, timeframes, order types and capabilities from typed backend metadata. Never maintain hardcoded provider/instrument lists or assume data capability implies execution capability.
- Use existing UI primitives and query/state libraries where safe. Avoid duplicate clients, chart stacks or global state abstractions without a demonstrated need.
- Keep financial decisions, risk enforcement, auth and execution server-authoritative. Browser state and route guards are UX only.

## API and state

- Use one environment-aware typed API client. No production/localhost URL literals in feature components, no browser logging of auth responses/tokens and no credentials in local/session storage or telemetry.
- Normalize API errors and represent loading, error, empty, stale, unavailable and simulated data as distinct states. Missing financial values must not silently become zero.
- Query keys include tenant/user scope where appropriate; use explicit invalidation and avoid leaking cached data on account switch/logout.
- WebSocket URL, auth, owner-scoped subscriptions, event schema, reconnect, backoff, heartbeat and snapshot/replay behavior follow the backend event contract. Never subscribe to arbitrary bot IDs without server authorization.
- Display execution mode, data provenance/freshness and verified-vs-simulated capability in relevant screens.

## Trading UI safety

- Do not expose credential-backed trading until backend release gates explicitly approve it. PAPER/BACKTEST UI flows must be backed by server-side isolated modes.
- Do not fabricate chart, order, balance, position, P&L or fill data. Clearly label fixtures and simulations in development/demo screens.
- Do not silently replace an unsupported strategy, broker, instrument or order type. Show the backend's actionable unsupported reason.
- Show financial values with instrument/currency precision supplied by metadata. Avoid deriving exposure or P&L using UI assumptions.
- Bot create/edit flows expose only strategy parameters validated by the backend schema. Stops, targets and risk settings are displays/configuration until backend enforcement is confirmed.

## Accessibility, responsive design and performance

- Use semantic elements, visible labels, keyboard-operable controls, predictable focus management and accessible error/status announcements. Charts need accessible summaries or data alternatives.
- Verify core workflows at narrow and wide viewports, zoom and keyboard-only navigation. Preserve reduced-motion preferences.
- Lazy-load heavy charting/research views where appropriate; avoid unnecessary rerenders and unbounded subscriptions. Measure before adding memoization or caching complexity.

## Testing and workflow

- Read acceptance criteria and dependency/interface decisions before implementation. Use unique task IDs and bounded change scopes.
- Add/update unit, component and API contract tests for changed behavior. Test auth/cache isolation, mode labels, empty/error/stale states, accessibility-critical flows and responsive layouts.
- Use mocks and synthetic data. Never connect production accounts or execute trades. Do not claim tests/build/visual checks that were not run; report failures rather than skipping them.
- Run repository checks applicable to the change and inspect changed-file list and diff. Keep evidence docs, application changes and unrelated cleanup in separate commits.
- Use an isolated branch/worktree for each parallel task only after shared API/domain contracts are frozen. Agents may work on independent UI modules against mocks, but shared contracts have one owner. Require independent review for auth, financial display, risk/execution affordances and tenant isolation.
- Record actual model, reasoning effort, capability, session reference, rationale, tests and commit SHA when available. Do not infer missing metadata.
- Do not push directly to `main`. Do not commit secrets, credential fixtures, generated bundles unless required by repository policy, or unrelated files.

## Branding

Use TradeAstra for user-visible product branding. Auth/project identity changes are coordinated with backend and auth-provider configuration, not performed as a frontend-only string replacement. Keep migration compatibility explicit.

## Chart preservation and evolutionary modernization

- Treat the existing Technical Analysis chart as Classic and keep it available and selected by default. Preserve every existing chart implementation, candlesticks, offered timeframes, SMA/EMA/Bollinger overlays, MACD/RSI/ADX/ATR, visibility controls and supported zoom, pan, tooltip and range behavior. Retain required library attribution and review the installed version's license on upgrade.
- Add renderer alternatives behind a capability/feature flag. Lazy-load the selected renderer. Keep one chart state owner and one entitled upstream subscription per identical stream. Feed Classic and Astra the same immutable D04 frame and pinned D05 feature version in any presentation comparison. Preserve instrument, timeframe, indicator selection and viewport where supported. Dispose listeners, observers and canvases on unmount.
- Test renderer presentation, indicator algorithms and strategy performance as independent experiments. Require input hashes, functional and interaction parity, accessible alternatives, measured performance/resource cleanup and owner UX review before changing the default. Retiring any existing chart needs separate explicit owner approval after parity verification.
- Modernize one existing route or workflow per bounded change. Preserve deep links and safe behavior, use the generated client and shared shell, and separate visible rebranding from auth-provider identity. Keep design prototypes and synthetic fixtures outside application paths. Visual tokens, screens and alternate renderers in D06-B are proposals pending owner approval.
