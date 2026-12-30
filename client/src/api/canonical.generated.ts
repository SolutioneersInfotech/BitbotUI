// Generated from Predator. Edit the canonical specification and regenerate.
import createClient, {type ClientOptions} from "openapi-fetch";
export const contractVersion = "1.2.0" as const;
export const contractDigest = "2cc42c9e806197f70c3e7180437e44c16c49997c16abcd36664a08b26903b8f4" as const;

// Transport is supplied by the integration owner. Importing this module performs no I/O.
export function createCanonicalClient(transport: NonNullable<ClientOptions["fetch"]>) {
  if (typeof transport !== "function") throw new TypeError("Explicit transport required");
  return createClient<paths>({baseUrl: "/api/v1", fetch: transport});
}
export interface paths {
    "/auth/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Begin same-origin identity-provider sign-in */
        get: operations["beginLogin"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/callback": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Complete code exchange and redirect to the application */
        get: operations["finishLogin"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/session": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read active principal and anti-forgery token */
        get: operations["getSession"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/session/renew": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Rotate session and expiry */
        post: operations["renewSession"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/session/revoke": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** End current session and close subscriptions */
        post: operations["endSession"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/tenants": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List authorized organizations */
        get: operations["listTenants"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/session/tenant": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Activate membership and rotate session */
        post: operations["switchTenant"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/members": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List tenant members */
        get: operations["listMembers"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/roles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Discover tenant roles and permissions */
        get: operations["listRoles"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/role-changes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Audit and apply an authorized role assignment */
        post: operations["changeRole"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/operations/{operationId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Poll command outcome and affected resource */
        get: operations["getOperation"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/providers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Discover approved provider registrations */
        get: operations["listProviders"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/capabilities": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Filter eligible provider products and limitations */
        get: operations["listCapabilities"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Select a granted account in this mode */
        get: operations["listAccounts"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read canonical account and concurrency version */
        get: operations["getAccount"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/connections": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Show connection health and lifecycle */
        get: operations["listConnections"];
        put?: never;
        /** Bind verified sandbox enrollment to canonical account */
        post: operations["linkConnection"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/connections/{connectionId}/disconnect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Drain account and verify flat inventory or handoff */
        post: operations["disconnect"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/instruments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Search multi-asset instrument catalogue */
        get: operations["findInstruments"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/watchlists": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List member watchlists */
        get: operations["listWatchlists"];
        put?: never;
        /** Create a personal watchlist */
        post: operations["createWatchlist"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/watchlists/{watchlistId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read watchlist version */
        get: operations["getWatchlist"];
        /** Replace the selected instruments */
        put: operations["replaceWatchlist"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/bars": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read bounded chart history with quality and provenance */
        get: operations["readBars"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/indicators": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Discover supported indicator units and warm-up */
        get: operations["listIndicators"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/analysis": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Synchronize indicators, signals and chart annotations */
        get: operations["readAnalysis"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/strategies": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Browse strategy families and evidence */
        get: operations["listStrategies"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/strategies/{strategyVersionId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read immutable version and parameter descriptors */
        get: operations["getStrategy"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/strategies/{strategyVersionId}/eligibility": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Check exact instrument and strategy eligibility */
        get: operations["getEligibility"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/backtests": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Allocate isolated BACKTEST wallet and enqueue experiment */
        post: operations["submitBacktest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/backtests/{runId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read research progress and run scope */
        get: operations["getRun"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/backtests/{runId}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Request cancellation at a checkpoint */
        post: operations["cancelRun"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/backtests/{runId}/result": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Page aligned equity, benchmark and drawdown samples */
        get: operations["getRunResult"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/backtests/{runId}/fills": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Inspect simulated trade history */
        get: operations["getRunFills"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/bot-previews": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Validate configuration, policy and indicative risk */
        post: operations["previewBot"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/bots": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Page account bots */
        get: operations["listBots"];
        put?: never;
        /** Consume valid preview and create a stopped bot */
        post: operations["confirmBot"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/bots/{botId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read configuration and desired and runtime state */
        get: operations["getBot"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/bots/{botId}/configuration": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Apply scoped preview to a stopped bot */
        post: operations["replaceBotConfig"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/bots/{botId}/lifecycle": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Request start, pause or stop */
        post: operations["setBotState"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/overview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read one consistent command-center and shell snapshot */
        get: operations["getOverview"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/portfolio": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read scoped balances and valuation */
        get: operations["getPortfolio"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/positions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Inspect positions by instrument and net or hedge leg */
        get: operations["listPositions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/bots/{botId}/pnl": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read fill-attributed bot performance */
        get: operations["getAttributedPnl"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/orders": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Page order history */
        get: operations["listOrders"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/fills": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Page confirmed executions and child allocations */
        get: operations["listFills"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/order-intents": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Submit a manual intent to account risk and reservation */
        post: operations["submitIntent"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/risk/policy": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read effective account limits */
        get: operations["getRiskPolicy"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/risk/decisions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Inspect account policy decisions */
        get: operations["listRiskDecisions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/risk/reservations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Inspect monetary and exit-lot reservations */
        get: operations["listReservations"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/risk/protection": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read current coverage and source age */
        get: operations["getProtection"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/emergency-pause": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Fence new exposure and continue protection monitoring */
        post: operations["pauseAccount"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/orders/{orderId}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Request one scoped order cancellation */
        post: operations["cancelOrder"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/cancel-open-orders": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Cancel scoped working entries and preserve protective orders */
        post: operations["cancelOpenOrders"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/flatten": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Request explicitly authorized reduce-only position closure */
        post: operations["flattenPosition"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/audit": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Page sanitized decisions and operations */
        get: operations["getFlightRecorder"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/notifications": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read private delivery inbox */
        get: operations["listNotifications"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/advice": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Request optional advisory proposal */
        post: operations["getAdvice"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/ws-tickets": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Issue single-use short-lived socket ticket */
        post: operations["issueTicket"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/snapshots": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Pin authorized stream snapshot and resume cursor */
        post: operations["createSnapshot"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/snapshots/{snapshotId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read a bounded page of pinned initial state */
        get: operations["getSnapshotPage"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/chart-annotations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Overlay only scoped confirmed entry and exit facts */
        get: operations["getAnnotations"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/connections/{connectionId}/handoffs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Select an independently verified external supervision receipt */
        get: operations["listHandoffs"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/expert-picks": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listExpertPicks"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/modes/{mode}/accounts/{accountId}/pick-notices": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listPickNotices"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        /** Format: uuid */
        Id: string;
        Text: string;
        Token: string;
        /** Format: date-time */
        Utc: string;
        Hash: string;
        Decimal: string;
        Seq: string;
        Lots: string;
        SignedLots: string;
        Bool: boolean;
        Percent: number;
        /** @enum {string} */
        Mode: "BACKTEST" | "PAPER" | "SANDBOX";
        /** @enum {string} */
        Market: "crypto" | "metals" | "oil" | "sp500" | "sensex";
        /** @enum {string} */
        OrderState: "ready" | "submitting" | "unknown" | "open" | "partial" | "filled" | "cancel_pending" | "canceled" | "expired" | "rejected";
        Timeframe: string;
        Ccy: string;
        Money: {
            amount: components["schemas"]["Decimal"];
            currency: components["schemas"]["Ccy"];
        };
        MeasuredMoney: {
            /** @enum {string} */
            state: "known" | "stale";
            value: components["schemas"]["Money"];
            asOf: components["schemas"]["Utc"];
        } | {
            /** @enum {string} */
            state: "unavailable" | "undefined";
            reason: components["schemas"]["Text"];
        };
        Scope: {
            tenantId: components["schemas"]["Id"];
            mode: components["schemas"]["Mode"];
            accountId: components["schemas"]["Id"];
        };
        Provenance: {
            /** @enum {string} */
            origin: "verified" | "simulated" | "unverified";
            sourceId: components["schemas"]["Token"];
            revision: components["schemas"]["Token"];
            asOf: components["schemas"]["Utc"];
            /** @enum {string} */
            freshness: "fresh" | "stale" | "unavailable";
        };
        Issue: {
            pointer: string;
            code: components["schemas"]["Token"];
            message: components["schemas"]["Text"];
            action?: components["schemas"]["Text"];
        };
        Problem: {
            code: components["schemas"]["Token"];
            status: number;
            message: components["schemas"]["Text"];
            correlationId: components["schemas"]["Id"];
            retryable: components["schemas"]["Bool"];
            issues: components["schemas"]["Issue"][];
        };
        Member: {
            userId: components["schemas"]["Id"];
            displayName: components["schemas"]["Text"];
            /** @enum {string} */
            state: "active" | "revoked";
            roleIds: components["schemas"]["Id"][];
        };
        Tenant: {
            tenantId: components["schemas"]["Id"];
            displayName: components["schemas"]["Text"];
            /** @enum {string} */
            state: "active" | "suspended" | "closed";
        };
        Role: {
            roleId: components["schemas"]["Id"];
            name: components["schemas"]["Text"];
            permissions: components["schemas"]["Token"][];
        };
        /** @description Sensitive response. Cache-Control: no-store. Never log or persist in browser storage. */
        Session: {
            userId: components["schemas"]["Id"];
            tenantId: components["schemas"]["Id"];
            sessionRevision: components["schemas"]["Seq"];
            expiresAt: components["schemas"]["Utc"];
            csrfToken: components["schemas"]["Token"];
            permissions: components["schemas"]["Token"][];
        };
        TenantChoice: {
            tenantId: components["schemas"]["Id"];
        };
        RoleChange: {
            userId: components["schemas"]["Id"];
            roleId: components["schemas"]["Id"];
            /** @enum {string} */
            action: "grant" | "revoke";
        };
        Provider: {
            providerId: components["schemas"]["Token"];
            label: components["schemas"]["Text"];
            revision: components["schemas"]["Token"];
            services: ("data" | "execution" | "identity")[];
        };
        Capability: {
            capabilityId: components["schemas"]["Id"];
            providerId: components["schemas"]["Token"];
            instrumentId: components["schemas"]["Id"];
            specId: components["schemas"]["Id"];
            mode: components["schemas"]["Mode"];
            revision: components["schemas"]["Seq"];
            dataEligible: components["schemas"]["Bool"];
            executionEligible: components["schemas"]["Bool"];
            /** @enum {string} */
            evidence: "verified" | "simulated" | "unverified" | "withdrawn";
            orderTypes: ("market" | "limit")[];
            positionModes: ("netted" | "hedged")[];
            timeframes: components["schemas"]["Timeframe"][];
            reason?: components["schemas"]["Text"];
        };
        Account: {
            scope: components["schemas"]["Scope"];
            providerId: components["schemas"]["Token"];
            label: components["schemas"]["Text"];
            baseCurrency: components["schemas"]["Ccy"];
            /** @enum {string} */
            positionMode: "netted" | "hedged";
            /** @enum {string} */
            state: "pending" | "ready" | "paused" | "draining" | "blocked" | "disconnected";
            version: components["schemas"]["Seq"];
            permissions: components["schemas"]["Token"][];
        };
        Connection: {
            connectionId: components["schemas"]["Id"];
            scope: components["schemas"]["Scope"];
            providerId: components["schemas"]["Token"];
            /** @enum {string} */
            state: "pending" | "active" | "draining" | "revoked";
            /** @enum {string} */
            health: "healthy" | "degraded" | "unknown" | "offline";
            checkedAt: components["schemas"]["Utc"];
        };
        LinkRequest: {
            providerId: components["schemas"]["Token"];
            capabilityId: components["schemas"]["Id"];
            enrollmentHandle: components["schemas"]["Token"];
        };
        Instrument: {
            instrumentId: components["schemas"]["Id"];
            specId: components["schemas"]["Id"];
            label: components["schemas"]["Text"];
            market: components["schemas"]["Market"];
            /** @enum {string} */
            kind: "spot" | "equity" | "future" | "perpetual" | "index";
            quantityUnit: components["schemas"]["Token"];
            lotStep: components["schemas"]["Decimal"];
            tick: components["schemas"]["Decimal"];
            multiplier: components["schemas"]["Decimal"];
            settlementCurrency: components["schemas"]["Ccy"];
            calendarId: components["schemas"]["Id"];
            allowNegativePrice: components["schemas"]["Bool"];
        };
        Watchlist: {
            watchlistId: components["schemas"]["Id"];
            name: components["schemas"]["Text"];
            instrumentIds: components["schemas"]["Id"][];
            version: components["schemas"]["Seq"];
        };
        WatchInput: {
            name: components["schemas"]["Text"];
            instrumentIds: components["schemas"]["Id"][];
        };
        ChartContext: {
            instrumentId: components["schemas"]["Id"];
            specId: components["schemas"]["Id"];
            sourceId: components["schemas"]["Token"];
            timeframe: components["schemas"]["Timeframe"];
            quoteCurrency: components["schemas"]["Ccy"];
        };
        Bar: {
            opensAt: components["schemas"]["Utc"];
            closesAt: components["schemas"]["Utc"];
            open: components["schemas"]["Decimal"];
            high: components["schemas"]["Decimal"];
            low: components["schemas"]["Decimal"];
            close: components["schemas"]["Decimal"];
            closed: components["schemas"]["Bool"];
            volume?: components["schemas"]["Decimal"];
        };
        Bars: {
            context: components["schemas"]["ChartContext"];
            provenance: components["schemas"]["Provenance"];
            items: components["schemas"]["Bar"][];
            nextCursor?: components["schemas"]["Token"];
        };
        Indicator: {
            indicatorId: components["schemas"]["Token"];
            version: components["schemas"]["Token"];
            label: components["schemas"]["Text"];
            unit: components["schemas"]["Token"];
            warmupBars: components["schemas"]["Seq"];
        };
        Point: {
            at: components["schemas"]["Utc"];
            value: components["schemas"]["Decimal"];
        };
        Series: {
            indicator: components["schemas"]["Indicator"];
            points: components["schemas"]["Point"][];
        };
        Signal: {
            signalId: components["schemas"]["Id"];
            observedAt: components["schemas"]["Utc"];
            decisionAt: components["schemas"]["Utc"];
            /** @enum {string} */
            kind: "entry" | "exit" | "hold";
            reason: components["schemas"]["Text"];
            algorithmVersion: components["schemas"]["Token"];
            price?: components["schemas"]["Decimal"];
        };
        Analysis: {
            context: components["schemas"]["ChartContext"];
            provenance: components["schemas"]["Provenance"];
            series: components["schemas"]["Series"][];
            signals: components["schemas"]["Signal"][];
            warnings: components["schemas"]["Text"][];
        };
        Evidence: {
            evidenceId: components["schemas"]["Id"];
            /** @enum {string} */
            method: "backtest" | "paper" | "independent_review";
            manifestHash: components["schemas"]["Hash"];
            configHash: components["schemas"]["Hash"];
            specId: components["schemas"]["Id"];
            timeframe: components["schemas"]["Timeframe"];
            costModelId: components["schemas"]["Token"];
            asOf: components["schemas"]["Utc"];
            reviewed: components["schemas"]["Bool"];
            metrics: components["schemas"]["StudyMetric"][];
        };
        Param: {
            key: components["schemas"]["Token"];
            label: components["schemas"]["Text"];
            /** @enum {string} */
            kind: "decimal" | "integer" | "boolean" | "choice";
            required: components["schemas"]["Bool"];
            unit?: components["schemas"]["Token"];
            min?: components["schemas"]["Decimal"];
            max?: components["schemas"]["Decimal"];
            choices?: components["schemas"]["Token"][];
        };
        Values: {
            [key: string]: components["schemas"]["Text"] | components["schemas"]["Bool"];
        };
        Strategy: {
            familyId: components["schemas"]["Token"];
            label: components["schemas"]["Text"];
            strategyVersionId: components["schemas"]["Id"];
            version: components["schemas"]["Token"];
            schemaRevision: components["schemas"]["Token"];
            parameters: components["schemas"]["Param"][];
            /** @enum {string} */
            researchStatus: "specified" | "backtested" | "validated" | "paper_tested" | "approved" | "rejected" | "retired";
            evidence: components["schemas"]["Evidence"][];
        };
        Eligibility: {
            eligible: components["schemas"]["Bool"];
            issues: components["schemas"]["Issue"][];
            capabilityRevision: components["schemas"]["Seq"];
            checkedAt: components["schemas"]["Utc"];
        };
        RiskSettings: {
            policyId: components["schemas"]["Id"];
            maxAllocation: components["schemas"]["Money"];
            maxLoss: components["schemas"]["Money"];
        };
        BotDraft: {
            name: components["schemas"]["Text"];
            specId: components["schemas"]["Id"];
            strategyVersionId: components["schemas"]["Id"];
            schemaRevision: components["schemas"]["Token"];
            parameters: components["schemas"]["Values"];
            timeframe: components["schemas"]["Timeframe"];
            targetLots: components["schemas"]["Lots"];
            risk: components["schemas"]["RiskSettings"];
            capabilityId: components["schemas"]["Id"];
        };
        Preview: {
            scope: components["schemas"]["Scope"];
            eligible: components["schemas"]["Bool"];
            issues: components["schemas"]["Issue"][];
            estimate: components["schemas"]["MeasuredMoney"];
            accountVersion: components["schemas"]["Seq"];
            policyRevision: components["schemas"]["Seq"];
            capabilityRevision: components["schemas"]["Seq"];
            draftHash: components["schemas"]["Hash"];
            expiresAt: components["schemas"]["Utc"];
            previewId?: components["schemas"]["Id"];
        } & unknown;
        Confirm: {
            previewId: components["schemas"]["Id"];
            draftHash: components["schemas"]["Hash"];
        };
        Bot: {
            scope: components["schemas"]["Scope"];
            botId: components["schemas"]["Id"];
            revision: components["schemas"]["Seq"];
            draft: components["schemas"]["BotDraft"];
            /** @enum {string} */
            desired: "running" | "paused" | "stopped";
            /** @enum {string} */
            runtime: "stopped" | "starting" | "running" | "paused" | "draining" | "blocked";
            asOf: components["schemas"]["Utc"];
            reason?: components["schemas"]["Text"];
        };
        Lifecycle: {
            /** @enum {string} */
            desired: "running" | "paused" | "stopped";
        };
        Resource: {
            /** @enum {string} */
            kind: "bot" | "order" | "connection" | "backtest" | "watchlist" | "risk" | "account" | "member" | "notification" | "position";
            id: components["schemas"]["Id"];
        };
        Operation: {
            operationId: components["schemas"]["Id"];
            tenantId: components["schemas"]["Id"];
            scope?: components["schemas"]["Scope"];
            /** @enum {string} */
            state: "accepted" | "running" | "succeeded" | "failed" | "blocked" | "unknown";
            /** @description Stable canonical command name, independent of venue state. */
            command: components["schemas"]["Token"];
            submittedAt: components["schemas"]["Utc"];
            updatedAt: components["schemas"]["Utc"];
            resource?: components["schemas"]["Resource"];
            reason?: components["schemas"]["Text"];
            reconciliationId?: components["schemas"]["Id"];
        };
        Experiment: {
            datasetManifestId: components["schemas"]["Id"];
            specId: components["schemas"]["Id"];
            strategyVersionId: components["schemas"]["Id"];
            parameters: components["schemas"]["Values"];
            timeframe: components["schemas"]["Timeframe"];
            fromTime: components["schemas"]["Utc"];
            toTime: components["schemas"]["Utc"];
            seed: components["schemas"]["Seq"];
            simulatorVersion: components["schemas"]["Token"];
            costModelId: components["schemas"]["Token"];
            benchmarkId: components["schemas"]["Token"];
            initialCapital: components["schemas"]["Money"];
        };
        Run: {
            runId: components["schemas"]["Id"];
            scope: components["schemas"]["Scope"] & {
                /** @constant */
                mode?: "BACKTEST";
            };
            /** @enum {string} */
            state: "queued" | "running" | "canceled" | "failed" | "complete";
            /** @description Omitted when estimate unavailable. Zero means measured zero progress. */
            progressPct?: components["schemas"]["Percent"];
            experiment: components["schemas"]["Experiment"];
            runHash: components["schemas"]["Hash"];
            asOf: components["schemas"]["Utc"];
        };
        EquitySample: {
            at: components["schemas"]["Utc"];
            equity: components["schemas"]["MeasuredMoney"];
            benchmark: components["schemas"]["MeasuredMoney"];
            drawdown: components["schemas"]["MeasuredMoney"];
        };
        RunResult: {
            runId: components["schemas"]["Id"];
            scope: components["schemas"]["Scope"];
            resultHash: components["schemas"]["Hash"];
            manifestHash: components["schemas"]["Hash"];
            runHash: components["schemas"]["Hash"];
            /** @enum {string} */
            datasetOrigin: "verified" | "simulated";
            costs: components["schemas"]["MeasuredMoney"];
            netPnl: components["schemas"]["MeasuredMoney"];
            points: components["schemas"]["EquitySample"][];
            nextCursor?: components["schemas"]["Token"];
            limitations: components["schemas"]["Text"][];
        };
        Balance: {
            currency: components["schemas"]["Ccy"];
            available: components["schemas"]["MeasuredMoney"];
            reserved: components["schemas"]["MeasuredMoney"];
            collateral: components["schemas"]["MeasuredMoney"];
        };
        Pnl: {
            realized: components["schemas"]["MeasuredMoney"];
            unrealized: components["schemas"]["MeasuredMoney"];
            fees: components["schemas"]["MeasuredMoney"];
            funding: components["schemas"]["MeasuredMoney"];
            financing: components["schemas"]["MeasuredMoney"];
            net: components["schemas"]["MeasuredMoney"];
            asOf: components["schemas"]["Utc"];
        };
        Position: {
            specId: components["schemas"]["Id"];
            instrumentId: components["schemas"]["Id"];
            leg: components["schemas"]["Token"];
            signedLots: components["schemas"]["SignedLots"];
            pnl: components["schemas"]["Pnl"];
        };
        Order: {
            orderId: components["schemas"]["Id"];
            intentId: components["schemas"]["Id"];
            riskDecisionId: components["schemas"]["Id"];
            clientId: components["schemas"]["Token"];
            specId: components["schemas"]["Id"];
            leg: components["schemas"]["Token"];
            /** @enum {string} */
            side: "buy" | "sell";
            requestedLots: components["schemas"]["Lots"];
            filledLots: components["schemas"]["Seq"];
            remainingLots: components["schemas"]["Seq"];
            state: components["schemas"]["OrderState"];
            updatedAt: components["schemas"]["Utc"];
            reconciliationId?: components["schemas"]["Id"];
        };
        Allocation: {
            /** @enum {string} */
            bucket: "child" | "unattributed";
            childId?: components["schemas"]["Id"];
            botId?: components["schemas"]["Id"];
            lots: components["schemas"]["Lots"];
            fees: components["schemas"]["Money"][];
        } & unknown;
        Fill: {
            fillId: components["schemas"]["Id"];
            orderId?: components["schemas"]["Id"];
            specId: components["schemas"]["Id"];
            leg: components["schemas"]["Token"];
            /** @enum {string} */
            side: "buy" | "sell";
            lots: components["schemas"]["Lots"];
            price: components["schemas"]["Decimal"];
            occurredAt: components["schemas"]["Utc"];
            recordedAt: components["schemas"]["Utc"];
            allocations: components["schemas"]["Allocation"][];
            fees: components["schemas"]["Money"][];
            /** @enum {string} */
            feeStatus: "complete" | "incomplete";
            bustRef?: components["schemas"]["Id"];
        };
        RiskDecision: {
            riskDecisionId: components["schemas"]["Id"];
            allowed: components["schemas"]["Bool"];
            reason: components["schemas"]["Token"];
            policyId: components["schemas"]["Id"];
            policyRevision: components["schemas"]["Seq"];
            accountVersion: components["schemas"]["Seq"];
            snapshotHash: components["schemas"]["Hash"];
            at: components["schemas"]["Utc"];
        };
        Policy: {
            policyId: components["schemas"]["Id"];
            revision: components["schemas"]["Seq"];
            effectiveAt: components["schemas"]["Utc"];
            maxGross: components["schemas"]["Money"];
            maxLoss: components["schemas"]["Money"];
            maxLeverage: components["schemas"]["Decimal"];
        };
        Reservation: {
            reserveId: components["schemas"]["Id"];
            intentId: components["schemas"]["Id"];
            /** @enum {string} */
            kind: "cash" | "margin";
            remaining: components["schemas"]["Money"];
        } | {
            reserveId: components["schemas"]["Id"];
            intentId: components["schemas"]["Id"];
            /** @constant */
            kind: "exit_lots";
            remainingLots: components["schemas"]["Seq"];
            leg: components["schemas"]["Token"];
        };
        Protection: {
            /** @enum {string} */
            status: "protected" | "partial" | "degraded" | "unprotected" | "unknown";
            asOf: components["schemas"]["Utc"];
            /** @enum {string} */
            freshness: "fresh" | "stale" | "unavailable";
            reason: components["schemas"]["Text"];
        };
        Overview: {
            account: components["schemas"]["Account"];
            sequence: components["schemas"]["Seq"];
            /** @description Projection time at the returned account sequence. */
            asOf: components["schemas"]["Utc"];
            connections: components["schemas"]["Connection"][];
            data: components["schemas"]["Provenance"];
            equity: components["schemas"]["MeasuredMoney"];
            pnl: components["schemas"]["Pnl"];
            runningBots: components["schemas"]["Seq"];
            unknownOrders: components["schemas"]["Seq"];
            protection: components["schemas"]["Protection"];
        };
        Portfolio: {
            scope: components["schemas"]["Scope"];
            asOf: components["schemas"]["Utc"];
            sequence: components["schemas"]["Seq"];
            equity: components["schemas"]["MeasuredMoney"];
            pnl: components["schemas"]["Pnl"];
            balances: components["schemas"]["Balance"][];
        };
        Reason: {
            reason: components["schemas"]["Text"];
        };
        Flatten: {
            specId: components["schemas"]["Id"];
            leg: components["schemas"]["Token"];
            botId?: components["schemas"]["Id"];
            reason: components["schemas"]["Text"];
        };
        Disconnect: {
            /** @constant */
            disposition: "flat";
            reason: components["schemas"]["Text"];
        } | {
            /** @constant */
            disposition: "external_handoff";
            handoffReceiptId: components["schemas"]["Id"];
            reason: components["schemas"]["Text"];
        };
        OrderInput: {
            specId: components["schemas"]["Id"];
            leg: components["schemas"]["Token"];
            /** @enum {string} */
            side: "buy" | "sell";
            lots: components["schemas"]["Lots"];
            reduceOnly: components["schemas"]["Bool"];
            /** @constant */
            type: "limit";
            capabilityId: components["schemas"]["Id"];
            limitPrice: components["schemas"]["Decimal"];
        } | {
            specId: components["schemas"]["Id"];
            leg: components["schemas"]["Token"];
            /** @enum {string} */
            side: "buy" | "sell";
            lots: components["schemas"]["Lots"];
            reduceOnly: components["schemas"]["Bool"];
            /** @constant */
            type: "market";
            capabilityId: components["schemas"]["Id"];
        };
        TraceLink: {
            /** @enum {string} */
            kind: "strategy_decision" | "risk_decision" | "reservation" | "intent" | "order" | "fill" | "journal" | "operation";
            id: components["schemas"]["Id"];
        };
        Audit: {
            auditId: components["schemas"]["Id"];
            at: components["schemas"]["Utc"];
            actorRef: components["schemas"]["Token"];
            action: components["schemas"]["Token"];
            reason: components["schemas"]["Text"];
            correlationId: components["schemas"]["Id"];
            links: components["schemas"]["TraceLink"][];
        };
        Notification: {
            notificationId: components["schemas"]["Id"];
            createdAt: components["schemas"]["Utc"];
            message: components["schemas"]["Text"];
            read: components["schemas"]["Bool"];
        };
        AdviceRequest: {
            candidateIds: components["schemas"]["Token"][];
            contextHash: components["schemas"]["Hash"];
        };
        Advice: {
            suggestedCandidateIds: components["schemas"]["Token"][];
            reason: components["schemas"]["Text"];
            expiresAt: components["schemas"]["Utc"];
            modelRevision: components["schemas"]["Token"];
            /** @constant */
            advisoryOnly: true;
        };
        Correction: {
            originalFillId: components["schemas"]["Id"];
            correctionId: components["schemas"]["Id"];
            replacementFillId?: components["schemas"]["Id"];
            reasonCode: components["schemas"]["Token"];
            effectiveAt: components["schemas"]["Utc"];
        };
        Subscription: {
            /** @constant */
            topic: "market.bar";
            scope: components["schemas"]["Scope"];
            instrumentId: components["schemas"]["Id"];
            sourceId: components["schemas"]["Token"];
            timeframe: components["schemas"]["Timeframe"];
        } | {
            /** @constant */
            topic: "bot.lifecycle";
            scope: components["schemas"]["Scope"];
        } | {
            /** @constant */
            topic: "risk.decision";
            scope: components["schemas"]["Scope"];
        } | {
            /** @constant */
            topic: "risk.protection";
            scope: components["schemas"]["Scope"];
        } | {
            /** @constant */
            topic: "order.changed";
            scope: components["schemas"]["Scope"];
        } | {
            /** @constant */
            topic: "fill.confirmed";
            scope: components["schemas"]["Scope"];
        } | {
            /** @constant */
            topic: "fill.corrected";
            scope: components["schemas"]["Scope"];
        } | {
            /** @constant */
            topic: "portfolio.changed";
            scope: components["schemas"]["Scope"];
        } | {
            /** @constant */
            topic: "backtest.progress";
            scope: components["schemas"]["Scope"];
            runId: components["schemas"]["Id"];
        };
        SnapshotRequest: {
            subscription: components["schemas"]["Subscription"];
        };
        Snapshot: {
            subscription: components["schemas"]["Subscription"];
            cursor: components["schemas"]["Token"];
            highWater: components["schemas"]["Seq"];
            asOf: components["schemas"]["Utc"];
            snapshotId: components["schemas"]["Id"];
        };
        /** @description Sensitive response. Cache-Control: no-store. Never log or persist in browser storage. */
        WsTicket: {
            ticket: components["schemas"]["Token"];
            expiresAt: components["schemas"]["Utc"];
            /** @constant */
            path: "/ws/v1";
        };
        ClientFrame: {
            /** @constant */
            type: "authenticate";
            ticket: components["schemas"]["Token"];
        } | {
            /** @constant */
            type: "subscribe";
            requestId: components["schemas"]["Id"];
            subscription: components["schemas"]["Subscription"];
            afterCursor: components["schemas"]["Token"];
        } | {
            /** @constant */
            type: "unsubscribe";
            subscriptionId: components["schemas"]["Id"];
        } | {
            /** @constant */
            type: "pong";
            nonce: components["schemas"]["Token"];
        } | {
            /** @constant */
            type: "watch.v1";
            requestId: components["schemas"]["Id"];
            scope: components["schemas"]["WatchScope"];
            /** @constant */
            topic: "paper.account";
        } | {
            /** @constant */
            type: "watch.v1";
            requestId: components["schemas"]["Id"];
            scope: components["schemas"]["WatchScope"];
            /** @constant */
            topic: "market.tickers";
            symbols: string[];
        } | {
            /** @constant */
            type: "watch.v1";
            requestId: components["schemas"]["Id"];
            scope: components["schemas"]["WatchScope"];
            /** @enum {string} */
            topic: "testnet.changed" | "notifications.changed";
        };
        EventMarketBar: {
            /** @constant */
            type: "event";
            /** @constant */
            schemaVersion: "1.0";
            /** @constant */
            topic: "market.bar";
            subscriptionId: components["schemas"]["Id"];
            scope: components["schemas"]["Scope"];
            eventId: components["schemas"]["Id"];
            correlationId: components["schemas"]["Id"];
            sequence: components["schemas"]["Seq"];
            previousCursor: components["schemas"]["Token"];
            cursor: components["schemas"]["Token"];
            occurredAt: components["schemas"]["Utc"];
            recordedAt: components["schemas"]["Utc"];
            instrumentId: components["schemas"]["Id"];
            sourceId: components["schemas"]["Token"];
            timeframe: components["schemas"]["Timeframe"];
            provenance: components["schemas"]["Provenance"];
            payload: components["schemas"]["Bar"];
        };
        EventBotLifecycle: {
            /** @constant */
            type: "event";
            /** @constant */
            schemaVersion: "1.0";
            /** @constant */
            topic: "bot.lifecycle";
            subscriptionId: components["schemas"]["Id"];
            scope: components["schemas"]["Scope"];
            eventId: components["schemas"]["Id"];
            correlationId: components["schemas"]["Id"];
            sequence: components["schemas"]["Seq"];
            previousCursor: components["schemas"]["Token"];
            cursor: components["schemas"]["Token"];
            occurredAt: components["schemas"]["Utc"];
            recordedAt: components["schemas"]["Utc"];
            payload: components["schemas"]["Bot"];
        };
        EventRiskDecision: {
            /** @constant */
            type: "event";
            /** @constant */
            schemaVersion: "1.0";
            /** @constant */
            topic: "risk.decision";
            subscriptionId: components["schemas"]["Id"];
            scope: components["schemas"]["Scope"];
            eventId: components["schemas"]["Id"];
            correlationId: components["schemas"]["Id"];
            sequence: components["schemas"]["Seq"];
            previousCursor: components["schemas"]["Token"];
            cursor: components["schemas"]["Token"];
            occurredAt: components["schemas"]["Utc"];
            recordedAt: components["schemas"]["Utc"];
            payload: components["schemas"]["RiskDecision"];
        };
        EventRiskProtection: {
            /** @constant */
            type: "event";
            /** @constant */
            schemaVersion: "1.0";
            /** @constant */
            topic: "risk.protection";
            subscriptionId: components["schemas"]["Id"];
            scope: components["schemas"]["Scope"];
            eventId: components["schemas"]["Id"];
            correlationId: components["schemas"]["Id"];
            sequence: components["schemas"]["Seq"];
            previousCursor: components["schemas"]["Token"];
            cursor: components["schemas"]["Token"];
            occurredAt: components["schemas"]["Utc"];
            recordedAt: components["schemas"]["Utc"];
            payload: components["schemas"]["Protection"];
        };
        EventOrderChanged: {
            /** @constant */
            type: "event";
            /** @constant */
            schemaVersion: "1.0";
            /** @constant */
            topic: "order.changed";
            subscriptionId: components["schemas"]["Id"];
            scope: components["schemas"]["Scope"];
            eventId: components["schemas"]["Id"];
            correlationId: components["schemas"]["Id"];
            sequence: components["schemas"]["Seq"];
            previousCursor: components["schemas"]["Token"];
            cursor: components["schemas"]["Token"];
            occurredAt: components["schemas"]["Utc"];
            recordedAt: components["schemas"]["Utc"];
            payload: components["schemas"]["Order"];
        };
        EventFillConfirmed: {
            /** @constant */
            type: "event";
            /** @constant */
            schemaVersion: "1.0";
            /** @constant */
            topic: "fill.confirmed";
            subscriptionId: components["schemas"]["Id"];
            scope: components["schemas"]["Scope"];
            eventId: components["schemas"]["Id"];
            correlationId: components["schemas"]["Id"];
            sequence: components["schemas"]["Seq"];
            previousCursor: components["schemas"]["Token"];
            cursor: components["schemas"]["Token"];
            occurredAt: components["schemas"]["Utc"];
            recordedAt: components["schemas"]["Utc"];
            payload: components["schemas"]["Fill"];
        };
        EventFillCorrected: {
            /** @constant */
            type: "event";
            /** @constant */
            schemaVersion: "1.0";
            /** @constant */
            topic: "fill.corrected";
            subscriptionId: components["schemas"]["Id"];
            scope: components["schemas"]["Scope"];
            eventId: components["schemas"]["Id"];
            correlationId: components["schemas"]["Id"];
            sequence: components["schemas"]["Seq"];
            previousCursor: components["schemas"]["Token"];
            cursor: components["schemas"]["Token"];
            occurredAt: components["schemas"]["Utc"];
            recordedAt: components["schemas"]["Utc"];
            payload: components["schemas"]["Correction"];
        };
        EventPortfolioChanged: {
            /** @constant */
            type: "event";
            /** @constant */
            schemaVersion: "1.0";
            /** @constant */
            topic: "portfolio.changed";
            subscriptionId: components["schemas"]["Id"];
            scope: components["schemas"]["Scope"];
            eventId: components["schemas"]["Id"];
            correlationId: components["schemas"]["Id"];
            sequence: components["schemas"]["Seq"];
            previousCursor: components["schemas"]["Token"];
            cursor: components["schemas"]["Token"];
            occurredAt: components["schemas"]["Utc"];
            recordedAt: components["schemas"]["Utc"];
            payload: components["schemas"]["Portfolio"];
        };
        EventBacktestProgress: {
            /** @constant */
            type: "event";
            /** @constant */
            schemaVersion: "1.0";
            /** @constant */
            topic: "backtest.progress";
            subscriptionId: components["schemas"]["Id"];
            scope: components["schemas"]["Scope"];
            eventId: components["schemas"]["Id"];
            correlationId: components["schemas"]["Id"];
            sequence: components["schemas"]["Seq"];
            previousCursor: components["schemas"]["Token"];
            cursor: components["schemas"]["Token"];
            occurredAt: components["schemas"]["Utc"];
            recordedAt: components["schemas"]["Utc"];
            runId: components["schemas"]["Id"];
            payload: components["schemas"]["Run"];
        };
        Event: components["schemas"]["EventMarketBar"] | components["schemas"]["EventBotLifecycle"] | components["schemas"]["EventRiskDecision"] | components["schemas"]["EventRiskProtection"] | components["schemas"]["EventOrderChanged"] | components["schemas"]["EventFillConfirmed"] | components["schemas"]["EventFillCorrected"] | components["schemas"]["EventPortfolioChanged"] | components["schemas"]["EventBacktestProgress"];
        ServerFrame: components["schemas"]["Event"] | {
            /** @constant */
            type: "authenticated";
            expiresAt: components["schemas"]["Utc"];
        } | {
            /** @constant */
            type: "subscribed";
            requestId: components["schemas"]["Id"];
            subscriptionId: components["schemas"]["Id"];
            cursor: components["schemas"]["Token"];
        } | {
            /** @constant */
            type: "ping";
            nonce: components["schemas"]["Token"];
        } | {
            /** @constant */
            type: "unsubscribed";
            subscriptionId: components["schemas"]["Id"];
        } | {
            /** @constant */
            type: "resync_required";
            subscriptionId: components["schemas"]["Id"];
            /** @enum {string} */
            reason: "retention" | "gap" | "overflow" | "projection_changed";
        } | {
            /** @constant */
            type: "error";
            requestId?: components["schemas"]["Id"];
            problem: components["schemas"]["Problem"];
        } | {
            /** @enum {string} */
            type: "snapshot.v1" | "update.v1";
            requestId: components["schemas"]["Id"];
            scope: components["schemas"]["WatchScope"];
            subscriptionId: components["schemas"]["Id"];
            eventId: string;
            sequence: number;
            /** Format: date-time */
            observedAt: string;
            /** @constant */
            topic: "paper.account";
            data: components["schemas"]["BrokerBotReport"][];
        } | {
            /** @enum {string} */
            type: "snapshot.v1" | "update.v1";
            requestId: components["schemas"]["Id"];
            scope: components["schemas"]["WatchScope"];
            subscriptionId: components["schemas"]["Id"];
            eventId: string;
            sequence: number;
            /** Format: date-time */
            observedAt: string;
            /** @constant */
            topic: "market.tickers";
            data: components["schemas"]["DisplayTickers"];
        } | {
            /** @enum {string} */
            type: "snapshot.v1" | "update.v1";
            requestId: components["schemas"]["Id"];
            scope: components["schemas"]["WatchScope"];
            subscriptionId: components["schemas"]["Id"];
            eventId: string;
            sequence: number;
            /** Format: date-time */
            observedAt: string;
            /** @enum {string} */
            topic: "testnet.changed" | "notifications.changed";
            data: string;
        };
        SnapshotPage: {
            snapshotId: components["schemas"]["Id"];
            /** @constant */
            topic: "market.bar";
            items: components["schemas"]["Bar"][];
            nextCursor?: components["schemas"]["Token"];
        } | {
            snapshotId: components["schemas"]["Id"];
            /** @constant */
            topic: "bot.lifecycle";
            items: components["schemas"]["Bot"][];
            nextCursor?: components["schemas"]["Token"];
        } | {
            snapshotId: components["schemas"]["Id"];
            /** @constant */
            topic: "risk.decision";
            items: components["schemas"]["RiskDecision"][];
            nextCursor?: components["schemas"]["Token"];
        } | {
            snapshotId: components["schemas"]["Id"];
            /** @constant */
            topic: "risk.protection";
            items: components["schemas"]["Protection"][];
            nextCursor?: components["schemas"]["Token"];
        } | {
            snapshotId: components["schemas"]["Id"];
            /** @constant */
            topic: "order.changed";
            items: components["schemas"]["Order"][];
            nextCursor?: components["schemas"]["Token"];
        } | {
            snapshotId: components["schemas"]["Id"];
            /** @constant */
            topic: "fill.confirmed";
            items: components["schemas"]["Fill"][];
            nextCursor?: components["schemas"]["Token"];
        } | {
            snapshotId: components["schemas"]["Id"];
            /** @constant */
            topic: "fill.corrected";
            items: components["schemas"]["Correction"][];
            nextCursor?: components["schemas"]["Token"];
        } | {
            snapshotId: components["schemas"]["Id"];
            /** @constant */
            topic: "portfolio.changed";
            items: components["schemas"]["Portfolio"][];
            nextCursor?: components["schemas"]["Token"];
        } | {
            snapshotId: components["schemas"]["Id"];
            /** @constant */
            topic: "backtest.progress";
            items: components["schemas"]["Run"][];
            nextCursor?: components["schemas"]["Token"];
        };
        NoInput: Record<string, never>;
        TenantPage: {
            items: components["schemas"]["Tenant"][];
            nextCursor?: components["schemas"]["Token"];
        };
        MemberPage: {
            items: components["schemas"]["Member"][];
            nextCursor?: components["schemas"]["Token"];
        };
        RolePage: {
            items: components["schemas"]["Role"][];
            nextCursor?: components["schemas"]["Token"];
        };
        ProviderPage: {
            items: components["schemas"]["Provider"][];
            nextCursor?: components["schemas"]["Token"];
        };
        CapabilityPage: {
            items: components["schemas"]["Capability"][];
            nextCursor?: components["schemas"]["Token"];
        };
        AccountPage: {
            items: components["schemas"]["Account"][];
            nextCursor?: components["schemas"]["Token"];
        };
        ConnectionPage: {
            items: components["schemas"]["Connection"][];
            nextCursor?: components["schemas"]["Token"];
        };
        InstrumentPage: {
            items: components["schemas"]["Instrument"][];
            nextCursor?: components["schemas"]["Token"];
        };
        WatchlistPage: {
            items: components["schemas"]["Watchlist"][];
            nextCursor?: components["schemas"]["Token"];
        };
        IndicatorPage: {
            items: components["schemas"]["Indicator"][];
            nextCursor?: components["schemas"]["Token"];
        };
        StrategyPage: {
            items: components["schemas"]["Strategy"][];
            nextCursor?: components["schemas"]["Token"];
        };
        FillPage: {
            items: components["schemas"]["Fill"][];
            nextCursor?: components["schemas"]["Token"];
        };
        BotPage: {
            items: components["schemas"]["Bot"][];
            nextCursor?: components["schemas"]["Token"];
        };
        PositionPage: {
            items: components["schemas"]["Position"][];
            nextCursor?: components["schemas"]["Token"];
        };
        OrderPage: {
            items: components["schemas"]["Order"][];
            nextCursor?: components["schemas"]["Token"];
        };
        RiskDecisionPage: {
            items: components["schemas"]["RiskDecision"][];
            nextCursor?: components["schemas"]["Token"];
        };
        ReservationPage: {
            items: components["schemas"]["Reservation"][];
            nextCursor?: components["schemas"]["Token"];
        };
        AuditPage: {
            items: components["schemas"]["Audit"][];
            nextCursor?: components["schemas"]["Token"];
        };
        NotificationPage: {
            items: components["schemas"]["Notification"][];
            nextCursor?: components["schemas"]["Token"];
        };
        StudyMetric: {
            metricId: components["schemas"]["Token"];
            value: components["schemas"]["Decimal"];
            unit: components["schemas"]["Token"];
            periodStart: components["schemas"]["Utc"];
            periodEnd: components["schemas"]["Utc"];
        };
        Annotation: {
            /** @enum {string} */
            kind: "entry" | "exit";
            fillId: components["schemas"]["Id"];
            at: components["schemas"]["Utc"];
            price: components["schemas"]["Decimal"];
            /** @enum {string} */
            side: "buy" | "sell";
        };
        ChartAnnotations: {
            context: components["schemas"]["ChartContext"];
            asOf: components["schemas"]["Utc"];
            items: components["schemas"]["Annotation"][];
            nextCursor?: components["schemas"]["Token"];
        };
        VerifiedHandoff: {
            connectionId: components["schemas"]["Id"];
            scope: components["schemas"]["Scope"];
            receiptId: components["schemas"]["Id"];
            verifiedAt: components["schemas"]["Utc"];
            expiresAt: components["schemas"]["Utc"];
        };
        VerifiedHandoffPage: {
            items: components["schemas"]["VerifiedHandoff"][];
            nextCursor?: components["schemas"]["Token"];
        };
        FeatureCut: {
            scope: components["schemas"]["Scope"];
            specId: components["schemas"]["Id"];
            timeframe: components["schemas"]["Timeframe"];
            sourceId: components["schemas"]["Token"];
            /** @enum {string} */
            origin: "SIMULATED" | "VERIFIED";
            closedAt: components["schemas"]["Utc"];
            availableAt: components["schemas"]["Utc"];
            /** @constant */
            finalized: true;
            datasetHash: components["schemas"]["Hash"];
            featureVersion: components["schemas"]["Token"];
            strategyVersionId: components["schemas"]["Id"];
            regime: components["schemas"]["Token"];
        };
        PickProjection: {
            pickId: components["schemas"]["Id"];
            revision: components["schemas"]["Seq"];
            cut: components["schemas"]["FeatureCut"];
            expiresAt: components["schemas"]["Utc"];
            /** @enum {string} */
            direction: "BUY" | "SELL";
            heuristicScore: components["schemas"]["Percent"];
            expectedRoePct: null;
            entryLow: components["schemas"]["Decimal"];
            entryHigh: components["schemas"]["Decimal"];
            stop: components["schemas"]["Decimal"];
            targets: components["schemas"]["Decimal"][];
            suggestedLeverage: null;
            /** @constant */
            expectedRoeUnavailableReason: "unqualified_distribution";
        };
        PickNoticeProjection: {
            notificationId: components["schemas"]["Id"];
            memberId: components["schemas"]["Id"];
            scope: components["schemas"]["Scope"];
            pickId: components["schemas"]["Id"];
            revision: components["schemas"]["Seq"];
            read: components["schemas"]["Bool"];
            occurredAt: components["schemas"]["Utc"];
            reasons: ("PICK_NEW" | "ENTRY_ZONE" | "TARGET_OBSERVED" | "STOP_OBSERVED" | "PICK_UPDATED" | "CONFIDENCE_CHANGED" | "INVALIDATED" | "EXPIRED")[];
        };
        WatchScope: {
            tenantId: components["schemas"]["Id"];
            accountId: components["schemas"]["Id"];
            /** @constant */
            mode: "PAPER";
        };
        PaperBrokerSelection: {
            provider: string;
            /** @constant */
            environment: "PAPER";
            /** Format: uuid */
            accountId: string;
        };
        BrokerBotReport: {
            /** Format: uuid */
            id: string;
            revision: string;
            /** @enum {string} */
            state: "running" | "paused" | "stopped";
            capital: string | null;
            variant: string;
            frame: string;
            scenario: string;
            instrument: string;
            cursor: number;
            health: string;
            feed: string;
            stop: string | null;
            curve: (string | null)[];
            signals: {
                cut: number;
                reason: string;
                lots: number | null;
            }[];
            orders: {
                /** Format: uuid */
                id: string;
                side: number;
                lots: number;
                filled: number;
                state: string;
                reduce: boolean;
                reason: string;
            }[];
            fills: {
                cut: number;
                /** Format: uuid */
                orderId: string;
                lots: number;
                price: string | null;
                fee: string | null;
            }[];
            metrics: {
                netPnlUSD: string | null;
                feesUSD: string | null;
                fundingUSD: string | null;
                drawdown: string | null;
                closedOrderCount: number;
                winRate: string | null;
                profitFactor: string | null;
                averageAdverseSlippage: string | null;
            };
            equity: string | null;
            realized: string | null;
            unrealized: string | null;
            exposure: string | null;
            lots: number;
            margin: string | null;
            maintenance: string | null;
            headroom: string | null;
            liquidation: string;
            fundingState: string;
            valuation: string;
            fillCount: number;
            contract: {
                revision: string | null;
                kind: string | null;
                settlement: string | null;
                successor: string | null;
                rollover: string | null;
                expiryState: string | null;
                expiry: number | null;
            };
            brokerSelection: components["schemas"]["PaperBrokerSelection"];
        };
        DisplayTickers: {
            /** @constant */
            source: "DELTA_INDIA_TESTNET";
            /** @constant */
            displayOnly: true;
            /** @enum {string} */
            connection: "idle" | "connecting" | "connected" | "backoff";
            quotes: {
                symbol: string;
                price: components["schemas"]["Decimal"];
                at: number;
                /** @enum {string} */
                transport: "websocket" | "rest";
                fresh: boolean;
            }[];
        };
    };
    responses: {
        /** @description Structured domain or transport error. See D03-api-contracts for status mapping. Retry-After accompanies throttling. */
        Failure: {
            headers: {
                "Retry-After"?: number;
                [name: string]: unknown;
            };
            content: {
                "application/problem+json": components["schemas"]["Problem"];
            };
        };
    };
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    beginLogin: {
        parameters: {
            query?: {
                /** @description Explicit user-initiated sign-in requests fresh authentication at the identity provider. */
                prompt?: "login";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Begin same-origin identity-provider sign-in */
            303: {
                headers: {
                    Location: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            400: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    finishLogin: {
        parameters: {
            query: {
                code: components["schemas"]["Token"];
                state: components["schemas"]["Token"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Complete code exchange and redirect to the application */
            303: {
                headers: {
                    Location: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            400: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    getSession: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Read active principal and anti-forgery token */
            200: {
                headers: {
                    ETag: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Session"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    renewSession: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["schemas"]["Token"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NoInput"];
            };
        };
        responses: {
            /** @description Rotate session and expiry */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Session"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    endSession: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["schemas"]["Token"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NoInput"];
            };
        };
        responses: {
            /** @description End current session and close subscriptions */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    listTenants: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description List authorized organizations */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TenantPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    switchTenant: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["schemas"]["Token"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TenantChoice"];
            };
        };
        responses: {
            /** @description Activate membership and rotate session */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Session"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    listMembers: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description List tenant members */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MemberPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    listRoles: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Discover tenant roles and permissions */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RolePage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    changeRole: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["schemas"]["Token"];
                "Idempotency-Key": components["schemas"]["Id"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RoleChange"];
            };
        };
        responses: {
            /** @description Audit and apply an authorized role assignment */
            202: {
                headers: {
                    /** @description Tenant-scoped operation polling URL */
                    Location: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Operation"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    getOperation: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                operationId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Poll command outcome and affected resource */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Operation"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    listProviders: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Discover approved provider registrations */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProviderPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    listCapabilities: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
                providerId?: components["schemas"]["Token"];
                instrumentId?: components["schemas"]["Id"];
                accountId?: components["schemas"]["Id"];
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Filter eligible provider products and limitations */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CapabilityPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    listAccounts: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Select a granted account in this mode */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AccountPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    getAccount: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Read canonical account and concurrency version */
            200: {
                headers: {
                    ETag: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Account"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    listConnections: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Show connection health and lifecycle */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConnectionPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    linkConnection: {
        parameters: {
            query?: never;
            header: {
                "If-Match": string;
                "X-CSRF-Token": components["schemas"]["Token"];
                "Idempotency-Key": components["schemas"]["Id"];
            };
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LinkRequest"];
            };
        };
        responses: {
            /** @description Bind verified sandbox enrollment to canonical account */
            202: {
                headers: {
                    /** @description Tenant-scoped operation polling URL */
                    Location: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Operation"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            412: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            428: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    disconnect: {
        parameters: {
            query?: never;
            header: {
                "If-Match": string;
                "X-CSRF-Token": components["schemas"]["Token"];
                "Idempotency-Key": components["schemas"]["Id"];
            };
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
                connectionId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Disconnect"];
            };
        };
        responses: {
            /** @description Drain account and verify flat inventory or handoff */
            202: {
                headers: {
                    /** @description Tenant-scoped operation polling URL */
                    Location: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Operation"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            412: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            428: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    findInstruments: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
                q?: components["schemas"]["Text"];
                market?: components["schemas"]["Market"];
                providerId?: components["schemas"]["Token"];
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Search multi-asset instrument catalogue */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InstrumentPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    listWatchlists: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description List member watchlists */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WatchlistPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    createWatchlist: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["schemas"]["Token"];
                "Idempotency-Key": components["schemas"]["Id"];
            };
            path: {
                mode: components["schemas"]["Mode"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["WatchInput"];
            };
        };
        responses: {
            /** @description Create a personal watchlist */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Watchlist"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    getWatchlist: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                watchlistId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Read watchlist version */
            200: {
                headers: {
                    ETag: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Watchlist"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    replaceWatchlist: {
        parameters: {
            query?: never;
            header: {
                "If-Match": string;
                "X-CSRF-Token": components["schemas"]["Token"];
            };
            path: {
                mode: components["schemas"]["Mode"];
                watchlistId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["WatchInput"];
            };
        };
        responses: {
            /** @description Replace the selected instruments */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Watchlist"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            412: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            428: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    readBars: {
        parameters: {
            query: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
                specId: components["schemas"]["Id"];
                sourceId: components["schemas"]["Token"];
                timeframe: components["schemas"]["Timeframe"];
                from: components["schemas"]["Utc"];
                to: components["schemas"]["Utc"];
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Read bounded chart history with quality and provenance */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Bars"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    listIndicators: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Discover supported indicator units and warm-up */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["IndicatorPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    readAnalysis: {
        parameters: {
            query: {
                specId: components["schemas"]["Id"];
                sourceId: components["schemas"]["Token"];
                timeframe: components["schemas"]["Timeframe"];
                from: components["schemas"]["Utc"];
                to: components["schemas"]["Utc"];
                indicatorId?: components["schemas"]["Token"];
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Synchronize indicators, signals and chart annotations */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Analysis"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    listStrategies: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Browse strategy families and evidence */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StrategyPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    getStrategy: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                strategyVersionId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Read immutable version and parameter descriptors */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Strategy"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    getEligibility: {
        parameters: {
            query: {
                specId: components["schemas"]["Id"];
                timeframe: components["schemas"]["Timeframe"];
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
                strategyVersionId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Check exact instrument and strategy eligibility */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Eligibility"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    submitBacktest: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["schemas"]["Token"];
                "Idempotency-Key": components["schemas"]["Id"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Experiment"];
            };
        };
        responses: {
            /** @description Allocate isolated BACKTEST wallet and enqueue experiment */
            202: {
                headers: {
                    /** @description Tenant-scoped operation polling URL */
                    Location: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Operation"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    getRun: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                runId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Read research progress and run scope */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Run"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    cancelRun: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["schemas"]["Token"];
                "Idempotency-Key": components["schemas"]["Id"];
            };
            path: {
                runId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Reason"];
            };
        };
        responses: {
            /** @description Request cancellation at a checkpoint */
            202: {
                headers: {
                    /** @description Tenant-scoped operation polling URL */
                    Location: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Operation"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    getRunResult: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
            };
            header?: never;
            path: {
                runId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Page aligned equity, benchmark and drawdown samples */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RunResult"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    getRunFills: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
            };
            header?: never;
            path: {
                runId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Inspect simulated trade history */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FillPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    previewBot: {
        parameters: {
            query?: {
                botId?: components["schemas"]["Id"];
            };
            header: {
                "X-CSRF-Token": components["schemas"]["Token"];
            };
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BotDraft"];
            };
        };
        responses: {
            /** @description Validate configuration, policy and indicative risk */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Preview"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    listBots: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Page account bots */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BotPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    confirmBot: {
        parameters: {
            query?: never;
            header: {
                "If-Match": string;
                "X-CSRF-Token": components["schemas"]["Token"];
                "Idempotency-Key": components["schemas"]["Id"];
            };
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Confirm"];
            };
        };
        responses: {
            /** @description Consume valid preview and create a stopped bot */
            202: {
                headers: {
                    /** @description Tenant-scoped operation polling URL */
                    Location: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Operation"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            412: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            428: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    getBot: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
                botId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Read configuration and desired and runtime state */
            200: {
                headers: {
                    ETag: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Bot"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    replaceBotConfig: {
        parameters: {
            query?: never;
            header: {
                "If-Match": string;
                "X-CSRF-Token": components["schemas"]["Token"];
                "Idempotency-Key": components["schemas"]["Id"];
            };
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
                botId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Confirm"];
            };
        };
        responses: {
            /** @description Apply scoped preview to a stopped bot */
            202: {
                headers: {
                    /** @description Tenant-scoped operation polling URL */
                    Location: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Operation"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            412: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            428: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    setBotState: {
        parameters: {
            query?: never;
            header: {
                "If-Match": string;
                "X-CSRF-Token": components["schemas"]["Token"];
                "Idempotency-Key": components["schemas"]["Id"];
            };
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
                botId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Lifecycle"];
            };
        };
        responses: {
            /** @description Request start, pause or stop */
            202: {
                headers: {
                    /** @description Tenant-scoped operation polling URL */
                    Location: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Operation"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            412: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            428: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    getOverview: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Read one consistent command-center and shell snapshot */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Overview"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    getPortfolio: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Read scoped balances and valuation */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Portfolio"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    listPositions: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Inspect positions by instrument and net or hedge leg */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PositionPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    getAttributedPnl: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
                botId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Read fill-attributed bot performance */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Pnl"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    listOrders: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
                state?: components["schemas"]["OrderState"];
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Page order history */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OrderPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    listFills: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
                orderId?: components["schemas"]["Id"];
                botId?: components["schemas"]["Id"];
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Page confirmed executions and child allocations */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FillPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    submitIntent: {
        parameters: {
            query?: never;
            header: {
                "If-Match": string;
                "X-CSRF-Token": components["schemas"]["Token"];
                "Idempotency-Key": components["schemas"]["Id"];
            };
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["OrderInput"];
            };
        };
        responses: {
            /** @description Submit a manual intent to account risk and reservation */
            202: {
                headers: {
                    /** @description Tenant-scoped operation polling URL */
                    Location: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Operation"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            412: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            428: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    getRiskPolicy: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Read effective account limits */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Policy"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    listRiskDecisions: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Inspect account policy decisions */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RiskDecisionPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    listReservations: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Inspect monetary and exit-lot reservations */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReservationPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    getProtection: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Read current coverage and source age */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Protection"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    pauseAccount: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["schemas"]["Token"];
                "Idempotency-Key": components["schemas"]["Id"];
            };
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Reason"];
            };
        };
        responses: {
            /** @description Fence new exposure and continue protection monitoring */
            202: {
                headers: {
                    /** @description Tenant-scoped operation polling URL */
                    Location: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Operation"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    cancelOrder: {
        parameters: {
            query?: never;
            header: {
                "If-Match": string;
                "X-CSRF-Token": components["schemas"]["Token"];
                "Idempotency-Key": components["schemas"]["Id"];
            };
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
                orderId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Reason"];
            };
        };
        responses: {
            /** @description Request one scoped order cancellation */
            202: {
                headers: {
                    /** @description Tenant-scoped operation polling URL */
                    Location: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Operation"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            412: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            428: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    cancelOpenOrders: {
        parameters: {
            query?: never;
            header: {
                "If-Match": string;
                "X-CSRF-Token": components["schemas"]["Token"];
                "Idempotency-Key": components["schemas"]["Id"];
            };
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Reason"];
            };
        };
        responses: {
            /** @description Cancel scoped working entries and preserve protective orders */
            202: {
                headers: {
                    /** @description Tenant-scoped operation polling URL */
                    Location: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Operation"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            412: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            428: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    flattenPosition: {
        parameters: {
            query?: never;
            header: {
                "If-Match": string;
                "X-CSRF-Token": components["schemas"]["Token"];
                "Idempotency-Key": components["schemas"]["Id"];
            };
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Flatten"];
            };
        };
        responses: {
            /** @description Request explicitly authorized reduce-only position closure */
            202: {
                headers: {
                    /** @description Tenant-scoped operation polling URL */
                    Location: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Operation"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            412: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            428: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    getFlightRecorder: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
                correlationId?: components["schemas"]["Id"];
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Page sanitized decisions and operations */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AuditPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    listNotifications: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Read private delivery inbox */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NotificationPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    getAdvice: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["schemas"]["Token"];
            };
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AdviceRequest"];
            };
        };
        responses: {
            /** @description Request optional advisory proposal */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Advice"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    issueTicket: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["schemas"]["Token"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NoInput"];
            };
        };
        responses: {
            /** @description Issue single-use short-lived socket ticket */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WsTicket"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    createSnapshot: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["schemas"]["Token"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SnapshotRequest"];
            };
        };
        responses: {
            /** @description Pin authorized stream snapshot and resume cursor */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Snapshot"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            409: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            422: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    getSnapshotPage: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
            };
            header?: never;
            path: {
                snapshotId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Read a bounded page of pinned initial state */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SnapshotPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    getAnnotations: {
        parameters: {
            query: {
                specId: components["schemas"]["Id"];
                sourceId: components["schemas"]["Token"];
                timeframe: components["schemas"]["Timeframe"];
                from: components["schemas"]["Utc"];
                to: components["schemas"]["Utc"];
                cursor?: components["schemas"]["Token"];
                limit?: number;
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Overlay only scoped confirmed entry and exit facts */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ChartAnnotations"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    listHandoffs: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
                limit?: number;
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
                connectionId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Select an independently verified external supervision receipt */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["VerifiedHandoffPage"];
                };
            };
            400: components["responses"]["Failure"];
            401: components["responses"]["Failure"];
            403: components["responses"]["Failure"];
            404: components["responses"]["Failure"];
            410: components["responses"]["Failure"];
            429: components["responses"]["Failure"];
            503: components["responses"]["Failure"];
            default: components["responses"]["Failure"];
        };
    };
    listExpertPicks: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Entitled scoped read projection */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["PickProjection"][];
                        nextCursor?: string;
                        /** Format: date-time */
                        asOf: string;
                        counts: {
                            active: number;
                            buy: number;
                            sell: number;
                        };
                    };
                };
            };
            default: components["responses"]["Failure"];
        };
    };
    listPickNotices: {
        parameters: {
            query?: {
                cursor?: components["schemas"]["Token"];
            };
            header?: never;
            path: {
                mode: components["schemas"]["Mode"];
                accountId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Entitled scoped read projection */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["PickNoticeProjection"][];
                        nextCursor?: string;
                    };
                };
            };
            default: components["responses"]["Failure"];
        };
    };
}
