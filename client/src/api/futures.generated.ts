// Generated from Predator futures-v1 OpenAPI. Edit the specification and regenerate.
import createClient, {type ClientOptions} from "openapi-fetch";
export const futuresContractVersion = "1.0.0" as const;
export const futuresContractDigest = "f1c457161ce36de5c19639537463c636f6aaa3a6070051f074cd11f9fd6f229f" as const;
export function createFuturesClient(transport: NonNullable<ClientOptions["fetch"]>) {
    if (typeof transport !== "function") throw new TypeError("Explicit transport required");
    return createClient<paths>({baseUrl:"/api/v1",fetch:transport});
}
export interface paths {
    "/futures/{mode}/catalogue": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getFuturesCatalogue"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/futures/{mode}/market-data": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getFuturesMarketMetadata"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/futures/{mode}/resources": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listFuturesResources"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/futures/backtests": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["submitFuturesBacktest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/futures/backtests/{id}/result": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getFuturesResult"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/futures/backtests/{id}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["cancelFuturesBacktest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/futures/paper/previews": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["previewFuturesPaper"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/futures/paper/bots": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["confirmFuturesPaper"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/futures/paper/bots/{id}/lifecycle": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["setFuturesLifecycle"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/futures/paper/portfolio": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getDefaultFuturesPortfolio"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/futures/{mode}/resources/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getFuturesStatus"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/futures/{mode}/resources/{id}/advance": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["advanceFuturesEvents"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/futures/{mode}/resources/{id}/portfolio": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getFuturesPortfolio"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/futures/{mode}/resources/{id}/fills": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getFuturesFills"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/futures/{mode}/resources/{id}/audit": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getFuturesAudit"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/futures/{mode}/scenarios": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listFuturesScenarios"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/integrations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listBrokerIntegrations"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/integrations/{provider}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getBrokerConnection"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/integrations/{provider}/connect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["connectBrokerConnection"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/integrations/{provider}/refresh": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["refreshBrokerConnection"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/integrations/{provider}/disconnect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["disconnectBrokerConnection"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/continuous": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["continuousSnapshot"];
        put?: never;
        post: operations["continuousCommand"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/expert-picks": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["expertPickBoard"];
        put?: never;
        post: operations["expertPickAction"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/testnet/broker": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getTestnetBrokerStatus"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/testnet/broker/enroll": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["enrollTestnetBroker"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/testnet/broker/reveal-key": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Explicit owner-only read of the Delta India TESTNET API key identifier. No signing secret. Never cache, log or persist the response. */
        post: operations["revealTestnetKeyIdentifier"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/testnet/broker/refresh": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["refreshTestnetBroker"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/testnet/broker/disconnect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["disconnectTestnetBroker"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/testnet/bots": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getTestnetBotBoard"];
        put?: never;
        post: operations["postTestnetBotCommand"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/testnet/bots/lifecycle": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listTestnetLifecycle"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/testnet/bots/archive": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["archiveTestnetBot"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/testnet/bots/delete": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["deleteUnusedTestnetBot"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/testnet/bots/reconciliation/preview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["previewTestnetReconciliation"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/testnet/bots/reconciliation/confirm": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["confirmTestnetReconciliation"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/testnet/bots/reconciliation/discover": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["discoverTestnetClosures"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/expert-picks/market-data": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["marketPickBoard"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/market/intelligence": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Authorized display only. Times are epoch milliseconds except ISO publishedAt. News classifications are model estimates, null when unassessed. News and technical evidence cached up to 900 seconds, bounded by rights expiry and the technical candle cut. asOf is response time. observedAt preserves source timing. Search requires publisher corroboration. source identifies discovery and analyzedBy identifies assessment provider/model. score is an impact-first ranking heuristic, not a probability. Optional news.grounding is an uncached display-only answer. Display unchanged with every citation and the supplied Search Suggestions. Never use in article lists, summaries or analytics. */
        get: operations["getMarketIntelligence"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/market/intelligence/cache-health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Process-local aggregate cache diagnostics. Requires operation.read and audit.read. */
        get: operations["getIntelligenceCacheHealth"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/market": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Authenticated account.read screener without symbol or frame. Existing historical bar requests are unchanged. */
        get: operations["getMarketScreener"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listBrokerConnections"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/upstox/connect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["beginUpstoxAuthorization"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/upstox/disconnect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["disconnectUpstox"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/upstox/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["readUpstox"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/kite/connect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["connectKite"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/kite/disconnect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["disconnectKite"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/kite/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["readKite"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/dhan/connect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["connectDhan"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/dhan/disconnect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["disconnectDhan"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/dhan/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["readDhan"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/dhan/renew": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["renewDhan"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/dhan-sandbox/connect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["connectDhanSandbox"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/dhan-sandbox/disconnect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["disconnectDhanSandbox"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/dhan-sandbox/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["readDhanSandbox"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/angel/connect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["connectAngel"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/angel/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["readAngel"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/angel/disconnect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["disconnectAngel"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/fyers/connect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["connectFyers"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/fyers/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["readFyers"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/fyers/disconnect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["disconnectFyers"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/bybit-testnet/connect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["connectBybitTestnet"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/bybit-testnet/disconnect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["disconnectBybitTestnet"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/bybit-testnet/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Exact symbol query for search, instrumentId (venue symbol) for account, quote and history. History covers the last 100 completed intervals. Private stream hints invalidate REST evidence only. */
        get: operations["readBybitTestnet"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/binance-spot-testnet/connect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["connectBinanceSpotTestnet"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/binance-spot-testnet/disconnect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["disconnectBinanceSpotTestnet"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/binance-spot-testnet/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Exact symbol query for search, instrumentId (venue symbol) for account, quote and history. History covers the last 100 completed intervals. Private stream hints invalidate REST evidence only. */
        get: operations["readBinanceSpotTestnet"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/binance-usdm-demo/connect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["connectBinanceUsdmDemo"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/binance-usdm-demo/disconnect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["disconnectBinanceUsdmDemo"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/binance-usdm-demo/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Exact symbol query for search, instrumentId (venue symbol) for account, quote and history. History covers the last 100 completed intervals. Private stream hints invalidate REST evidence only. */
        get: operations["readBinanceUsdmDemo"];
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
        /** @description Newest first. Re-fetch on notifications.changed snapshot, update or sequence gap. */
        get: operations["getNotifications"];
        put?: never;
        /** @description Manage own read state or muted categories. Existing pick subscriptions remain independent. */
        post: operations["updateNotifications"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/expert-picks/settings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["marketPickSettings"];
        put?: never;
        post: operations["updateMarketPickSettings"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/expert-picks/permissions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["workspaceProfileSettings"];
        put?: never;
        post: operations["manageWorkspaceProfile"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/expert-picks/lab": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read the current finite hypothetical LAB replay or its history; never real market data */
        get: operations["labReplayPicks"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/expert-picks/discovery": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Discover immutable shared synthetic replay picks for active authenticated memberships; not a live feed or private workspace data */
        get: operations["discoverExpertPicks"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/testnet/performance": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getTestnetPerformance"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/strategy-backtests": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Synthetic LAB catalogue screen only. No real historical market prices, instrument eligibility, broker or execution authority. */
        get: operations["getStrategyBacktests"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/delta-india/connect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["connectDeltaIndia"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/delta-india/disconnect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["disconnectDeltaIndia"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/delta-india/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Production read-only. Current account balances and margined positions only. No trading. */
        get: operations["readDeltaIndia"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/groww/connect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["connectGroww"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/groww/disconnect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["disconnectGroww"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/groww/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Read-only demat holdings and INR clear cash. No trading. */
        get: operations["readGroww"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/breeze/connect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["connectBreeze"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/breeze/disconnect": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["disconnectBreeze"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/broker-connections/breeze/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Read-only demat holdings and INR unallocated balance. No trading. */
        get: operations["readBreeze"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/copilot/ask": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Read-only workspace questions. No trading commands or conversation persistence. Optional AI can classify approved vocabulary only. */
        post: operations["askAstra"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/expert-picks/intelligence": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Read shared licensed real-source TradeAstra research picks for active authenticated memberships
         * @description Shared read-only, licensed real-source TradeAstra research board. No private broker account, synthetic fallback, or execution authority.
         */
        get: operations["getTradeAstraPicks"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/testnet/bots/resume-preview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getTestnetResumePreview"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/expert-picks/intelligence/history": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Read shared licensed bounded prospective directional-outcome history
         * @description 7/30/90 UTC calendar-day windows, max 30 days per page, page 0 starts new snapshot; later pages require asOf and scopeToken from page 0 within five minutes. Optional exact source selector requires all five fields together. Active grant rights checked at read time. Aggregates only; no historical prices, returns, TP/SL hit counts, archived votes or execution evidence.
         */
        get: operations["getTradeAstraIntelligenceHistory"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/expert-picks/intelligence/spot": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Read current independently sourced finalized spot observations
         * @description Stored research only for active authenticated memberships. No provider request, broker connection, private data, synthetic fallback, outcome history or execution authority.
         */
        get: operations["getTradeAstraSpotBoard"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/strategy-backtests/history": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getHistoryCatalogue"];
        put?: never;
        /** @description Idempotent cached UTC replay request. End exclusive. Requires catalog.read, research.read and research.run. */
        post: operations["requestHistoryReplay"];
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
        Selection: {
            /** @enum {string} */
            contractId: "synthetic.crypto.1" | "synthetic.gold.1" | "synthetic.silver.1" | "synthetic.wti.1" | "synthetic.brent.1" | "synthetic.sp500.1" | "synthetic.sensex.1" | "synthetic.stock.1";
            /** @enum {string} */
            strategy: "TA-001.futures@1" | "TA-002.futures@1" | "TA-003.futures@1" | "TA-004.futures@1";
            /** @enum {string} */
            scenario: "up" | "down";
        };
        Parameter: {
            key: string;
            value: string;
            /** @constant */
            editable: false;
        };
        Strategy: {
            version: string;
            label: string;
            directions: ("long" | "short" | "flat")[];
            parameters: components["schemas"]["Parameter"][];
        };
        Contract: {
            contractId: string;
            /** @enum {string} */
            market: "crypto" | "metals" | "oil" | "equity-index" | "equity";
            label: string;
            /** @enum {string} */
            kind: "future" | "perpetual";
            /** @constant */
            settlementCurrency: "USD";
            tick: string;
            lot: string;
            multiplier: string;
            /** @enum {string} */
            priceDomain: "positive" | "signed";
            leverage: number[];
            expiry: number | null;
            strategies: components["schemas"]["Strategy"][];
            classification?: components["schemas"]["InstrumentClassification"];
        };
        Catalogue: {
            /** @constant */
            origin: "synthetic";
            /** @enum {string} */
            mode: "PAPER" | "BACKTEST";
            /** @constant */
            autoAdvance: false;
            /** @constant */
            advanceLimit: 16;
            contracts: components["schemas"]["Contract"][];
            references: string[];
        };
        Metadata: {
            items: {
                /** @constant */
                provider: "delta-india";
                environments: ("production-public" | "testnet-public")[];
                /** @constant */
                state: "metadata_only";
                /** @constant */
                redistribution: false;
                /** @constant */
                strategyEnrollment: false;
            }[];
        };
        Preview: {
            /** Format: uuid */
            previewId: string;
            revision: string;
            /** Format: date-time */
            expiresAt: string;
            selection: components["schemas"]["Selection"];
            eligible: boolean;
        };
        Confirm: {
            /** Format: uuid */
            previewId: string;
        };
        Lifecycle: {
            /** @enum {string} */
            action: "start" | "pause" | "resume" | "stop";
        };
        Advance: {
            fromCursor: number;
            count: number;
        };
        Empty: Record<string, never>;
        Receipt: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            mode: "PAPER" | "BACKTEST";
            /** @enum {string} */
            state: "queued" | "running" | "paused" | "stopped" | "canceling" | "canceled" | "complete";
        };
        Status: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            mode: "PAPER" | "BACKTEST";
            /** @enum {string} */
            state: "queued" | "running" | "paused" | "stopped" | "canceling" | "canceled" | "complete";
            revision: string;
            cursor: number;
            total: number;
            progressPct: number;
            selection: components["schemas"]["Selection"];
            cut: number;
            contractId: string;
        };
        Resources: {
            items: {
                /** Format: uuid */
                id: string;
                selection: components["schemas"]["Selection"];
            }[];
        };
        Point: {
            cut: number;
            equityUSD: string | null;
            drawdown: string | null;
        };
        Result: {
            status: components["schemas"]["Status"];
            portfolio: components["schemas"]["Portfolio"];
            points: components["schemas"]["Point"][];
            nextCursor: string | null;
        };
        Fill: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            orderId: string;
            cut: number;
            contractId: string;
            /** @enum {string} */
            side: "buy" | "sell";
            lots: number;
            price: string;
            feeUSD: string;
        };
        FillPage: {
            items: components["schemas"]["Fill"][];
            nextCursor: string | null;
        };
        AuditPage: {
            items: {
                /** Format: uuid */
                id: string;
                sequence: string;
                type: string;
                /** Format: date-time */
                recordedAt: string;
            }[];
            nextCursor: string | null;
        };
        Protection: {
            /** @enum {string} */
            side: "long" | "short";
            atr: string;
            stop: string;
            extreme: string;
            triggered: boolean;
        };
        PortfolioData: {
            /** Format: uuid */
            resourceId: string;
            contractId: string;
            cut: number;
            /** @enum {string} */
            valuation: "fresh" | "stale" | "missing";
            signedLots: number;
            availableUSD: string;
            reservedUSD: string;
            collateralUSD: string;
            initialMarginUSD: string | null;
            maintenanceUSD: string | null;
            stressExposureUSD: string;
            markedGrossUSD: string | null;
            mark: string | null;
            index: string | null;
            equityUSD: string | null;
            realizedUSD: string;
            unrealizedUSD: string | null;
            feeUSD: string;
            fundingUSD: string;
            liquidationEstimateUSD: string | null;
            liquidationEstimateMethod: "linear-pre-quantization-synthetic" | null;
            liquidationState: ("clear" | "cancel_opening" | "reduce" | "reconcile" | "resolved" | "deficit") | null;
            flatDeficitUSD: string | null;
            stressedHeadroomUSD: string | null;
            effectiveLeverage: string | null;
            marginUtilization: string | null;
            fundingStatus: ("scheduled" | "unsettled" | "missing_rate") | null;
            nextFundingCut: number | null;
        };
        Portfolio: {
            /** @constant */
            state: "empty";
            projection: null;
            protection: null;
        } | {
            /** @constant */
            state: "ready";
            projection: components["schemas"]["PortfolioData"];
            protection: components["schemas"]["Protection"] | null;
        };
        Problem: {
            code: string;
            status: number;
            message: string;
            retryable: boolean;
            correlationId: string;
            issues: Record<string, never>[];
        };
        ScenarioPage: {
            items: {
                /** @enum {string} */
                id: "up" | "down";
                label: string;
            }[];
        };
        BrokerCatalogue: {
            /** @constant */
            source: "fixture";
            items: {
                /** @enum {string} */
                provider: "delta-india";
                label: string;
                /** @enum {string} */
                environment: "india-testnet";
                /** @constant */
                privateRead: true;
                /** @constant */
                publicDiscovery: true;
                /** @constant */
                privateStream: true;
                /** @constant */
                execution: false;
                /** @constant */
                leverageChanges: false;
            }[];
        };
        BrokerCommand: {
            /** @enum {string} */
            environment: "india-testnet";
        };
        BrokerSnapshot: {
            asOf: number;
            /** @enum {string} */
            state: "ready" | "unknown";
            balances: {
                asset: string;
                balance: string | null;
                available: string | null;
                blockedMargin: string | null;
            }[];
            positions: {
                productId: string;
                size: string;
                entryPrice: string | null;
                margin: string | null;
                liquidationPrice: string | null;
            }[];
            orders: {
                id: string;
                productId: string;
                side: ("buy" | "sell") | null;
                size: string | null;
                remaining: string | null;
                /** @enum {string} */
                state: "open" | "pending" | "filled" | "canceled" | "rejected" | "unknown";
                limit: string | null;
            }[];
            fills: {
                id: string;
                orderId: string | null;
                productId: string;
                side: ("buy" | "sell") | null;
                size: string;
                price: string;
                fee: string | null;
            }[];
            terms: {
                productId: string;
                symbol: string;
                kind: string;
                payoff: string | null;
                tick: string | null;
                contractValue: string | null;
                contractUnit: string | null;
                lot: string | null;
                settlementCurrency: string | null;
                initialMargin: string | null;
                maintenanceMargin: string | null;
                fundingMethod: string | null;
                fundingInterval: string | null;
                defaultLeverage: string | null;
                observedLeverage: string | null;
                evidence: string;
                /** @constant */
                executionEligible: false;
            }[];
            preferences: {
                marginMode: string | null;
                autoTopup: boolean | null;
            };
            unknownOrderIds: string[];
            /** @constant */
            boundedHistory: true;
            /** @constant */
            qualification: "read-only-evidence";
        };
        BrokerStatus: {
            /** @enum {string} */
            state: "disconnected" | "ready" | "stale" | "unknown";
            /** @constant */
            source: "fixture";
            projection: components["schemas"]["BrokerSnapshot"] | null;
            lastObservation: number | null;
            /** @enum {string} */
            streamState: "idle" | "connecting" | "connected" | "gap";
        };
        BotCommand: {
            /** @enum {string} */
            action: "create";
            instrument: string;
            variant: string;
            frame: string;
            scenario: string;
            capital: string;
        } | {
            /** @enum {string} */
            action: "start" | "pause" | "resume" | "stop";
            /** Format: uuid */
            id: string;
            revision: string;
        };
        BotReply: {
            /** Format: uuid */
            id: string;
        };
        BotReport: {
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
        };
        BotBoard: {
            /** @enum {string} */
            mode: "PAPER";
            instruments: {
                id: string;
                label: string;
                scenarios: string[];
                source: string;
            }[];
            strategies: {
                id: string;
                label: string;
            }[];
            frames: string[];
            blocked: {
                mode: string;
                reason: string;
            }[];
            items: components["schemas"]["BotReport"][];
        };
        ExpertPick: {
            /** Format: uuid */
            pickId: string;
            revision: string;
            /** @enum {unknown} */
            status: "ACTIVE" | "EXPIRED" | "INVALIDATED" | "COMPLETED";
            /** @constant */
            origin: "SIMULATED";
            instrumentId: string;
            strategyId: string;
            /** @enum {unknown} */
            direction: "BUY" | "SELL";
            entryRange: {
                low: string;
                high: string;
            } & {
                [key: string]: unknown;
            };
            stop: string;
            targets: ({
                id: string;
                price: string;
                rewardPerRisk: string;
            } & {
                [key: string]: unknown;
            })[];
            /** Format: date-time */
            effectiveAt: string;
            /** Format: date-time */
            expiresAt: string;
            score: {
                /** @constant */
                kind: "HEURISTIC";
                points: number;
                policyVersion: string;
            } & {
                [key: string]: unknown;
            };
            symbol?: string;
            category?: string;
            timeframe?: string;
            reason?: string;
            manifestHash?: string;
            featureVersion?: string;
            historicalOutcomes?: ({
                kind: string;
                basis: string;
                quality: string;
                /** Format: date-time */
                observedAt: string;
            } & {
                [key: string]: unknown;
            })[];
            revisions?: {
                [key: string]: unknown;
            }[];
        } & {
            [key: string]: unknown;
        };
        ExpertPickBoard: {
            items: components["schemas"]["ExpertPick"][];
            notifications: ({
                id: string;
                read: boolean;
                pickId?: string;
                revision?: string;
                reasons?: string[];
            } & {
                [key: string]: unknown;
            })[];
            subscribed: boolean;
            nextCursor: string | null;
            /** @constant */
            origin: "SIMULATED";
            capabilities: {
                preview: boolean;
                externalDelivery: boolean;
            } & {
                [key: string]: unknown;
            };
            count: number;
            notificationNextCursor?: string | null;
            facets?: {
                categories: string[];
                strategies: string[];
            };
            /** Format: date-time */
            asOf?: string | null;
            subscription?: {
                enabled: boolean;
                filters: {
                    category?: string;
                    strategyId?: string;
                    direction?: string;
                    timeframe?: string;
                    /** Format: uuid */
                    pickId?: string;
                };
                events: string[];
            };
            chartFrame?: components["schemas"]["ExpertPickChartFrame"];
        } & {
            [key: string]: unknown;
        };
        ExpertPickCommand: {
            /** @enum {unknown} */
            action: "publish" | "subscribe" | "read" | "preview";
            id?: string;
            revision?: string;
            enabled?: boolean;
            events?: string[];
            filters?: {
                category?: string;
                strategyId?: string;
                direction?: string;
                timeframe?: string;
                /** Format: uuid */
                pickId?: string;
            };
        };
        ExpertPickChartFrame: {
            pickId: string;
            revision: string;
            instrumentId: string;
            timeframe: string;
            source: string;
            asOf: string;
            featureVersion: string;
            dataHash: string;
            series: {
                closesAt: string;
                availableAt: string;
                high: string;
                low: string;
                close: string;
            }[];
            levels: {
                entryRange: {
                    low: string;
                    high: string;
                } & {
                    [key: string]: unknown;
                };
                stop: string;
                targets: ({
                    id: string;
                    price: string;
                    rewardPerRisk: string;
                } & {
                    [key: string]: unknown;
                })[];
            };
        };
        MultiMarketBotReport: {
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
        };
        MultiMarketBotBoard: {
            /** @enum {string} */
            mode: "PAPER";
            instruments: {
                id: string;
                label: string;
                scenarios: string[];
                source: string;
                market: string;
                /** @enum {unknown} */
                kind: "future" | "perpetual";
                eligibleStrategies: string[];
                frames: string[];
                capital: {
                    min: string;
                    max: string;
                    currency: string;
                };
                lifecycle: ("start" | "pause" | "resume" | "stop")[];
            }[];
            strategies: {
                id: string;
                label: string;
            }[];
            frames: string[];
            blocked: {
                mode: string;
                reason: string;
            }[];
            items: components["schemas"]["MultiMarketBotReport"][];
            /** @constant */
            profile: "multimarket-v1";
        };
        PaperBrokerSelection: {
            provider: string;
            /** @constant */
            environment: "PAPER";
            /** Format: uuid */
            accountId: string;
        };
        BrokerBotCommand: {
            /** @enum {string} */
            action: "create";
            instrument: string;
            variant: string;
            frame: string;
            scenario: string;
            capital: string;
            brokerSelection?: components["schemas"]["PaperBrokerSelection"];
        } | {
            /** @enum {string} */
            action: "start" | "pause" | "resume" | "stop";
            /** Format: uuid */
            id: string;
            revision: string;
        };
        PaperBrokerProfile: {
            provider: string;
            label: string;
            /** @constant */
            environment: "PAPER";
            /** @constant */
            mode: "PAPER";
            /** @constant */
            synthetic: true;
            /** @constant */
            execution: true;
            markets: string[];
            instruments: string[];
            accounts: {
                /** Format: uuid */
                id: string;
                label: string;
                /** @constant */
                virtual: true;
            }[];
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
        BrokerBotBoard: {
            /** @enum {string} */
            mode: "PAPER";
            instruments: {
                id: string;
                label: string;
                scenarios: string[];
                source: string;
                market: string;
                /** @enum {unknown} */
                kind: "future" | "perpetual";
                eligibleStrategies: string[];
                frames: string[];
                capital: {
                    min: string;
                    max: string;
                    currency: string;
                };
                lifecycle: ("start" | "pause" | "resume" | "stop")[];
            }[];
            strategies: {
                id: string;
                label: string;
            }[];
            frames: string[];
            blocked: {
                mode: string;
                reason: string;
            }[];
            items: components["schemas"]["BrokerBotReport"][];
            /** @constant */
            profile: "broker-selection-v1";
            brokers: components["schemas"]["PaperBrokerProfile"][];
        };
        TestnetKeyIdentifier: {
            apiKey: string;
        };
        TestnetEnrollRequest: {
            /** @enum {string} */
            provider: "delta-india";
            /** @enum {string} */
            environment: "india-testnet";
            apiKey: string;
            apiSecret: string;
            accountId?: string;
        };
        TestnetPositionPnlEvidence: {
            /** @enum {string} */
            revision: "verified-position-pnl.1";
            productId: string;
            size: string;
            amount: string;
            currency: string;
            /** @enum {string} */
            method: "venue_reported" | "linear_mark";
            /** Format: date-time */
            observedAt: string;
        };
        TestnetBrokerStatus: {
            /** @enum {string} */
            provider: "delta-india";
            /** @enum {string} */
            environment: "india-testnet";
            /** @enum {string} */
            mode: "TESTNET";
            /** @enum {string} */
            state: "disconnected" | "connected" | "error" | "unauthorized";
            enrolled: boolean;
            accountHint: string | null;
            lastVerifiedAt: string | null;
            lastError: string | null;
            balances: {
                asset: string;
                balance: string;
                available: string;
                blockedMargin: string;
            }[];
            positions: {
                productId: string;
                symbol: string;
                size: string;
                entryPrice: string | null;
                markPrice: string | null;
                margin: string | null;
                liquidationPrice: string | null;
                unrealizedPnl: string | null;
                /** @description Optional proof for this position only, from the same fresh owner-bound snapshot; absent for legacy, unknown or unsupported evidence. */
                unrealizedPnlEvidence?: components["schemas"]["TestnetPositionPnlEvidence"];
            }[];
            orders: {
                id: string;
                productId: string;
                symbol: string;
                /** @enum {string|null} */
                side: "buy" | "sell" | null;
                size: string;
                remaining: string;
                limitPrice: string | null;
                state: string;
                reduceOnly: boolean;
            }[];
            fills: {
                id: string;
                productId: string;
                symbol: string;
                /** @enum {string|null} */
                side: "buy" | "sell" | null;
                size: string;
                price: string;
                fee: string | null;
                createdAt: string | null;
            }[];
            instruments: {
                id: string;
                symbol: string;
                kind: string;
                tick: string;
                lot: string;
                settlementCurrency: string | null;
                markPrice: string | null;
                maxLeverage: string | null;
            }[];
            pnl: {
                unrealized: string | null;
                realized: string | null;
                currency: string | null;
            };
        };
        TestnetBotReport: {
            /** Format: uuid */
            id: string;
            revision: string;
            /** @enum {string} */
            state: "stopped" | "running" | "paused" | "emergency_stopped";
            instrumentId: string;
            symbol: string;
            strategyId: string;
            frame: string;
            positionSize: string;
            maxPositionSize: string;
            maxDailyLoss: string;
            stopLossPct: string;
            takeProfitPct: string;
            leverage: string;
            lastSignal: {
                action: string;
                reason: string;
                at: string;
            } | null;
            lastError: string | null;
            activity: {
                at: string;
                event: string;
                detail: string;
            }[];
            orders: {
                id: string;
                productId: string;
                symbol: string;
                /** @enum {string|null} */
                side: "buy" | "sell" | null;
                size: string;
                remaining: string;
                limitPrice: string | null;
                state: string;
                reduceOnly: boolean;
            }[];
            fills: {
                id: string;
                productId: string;
                symbol: string;
                /** @enum {string|null} */
                side: "buy" | "sell" | null;
                size: string;
                price: string;
                fee: string | null;
                createdAt: string | null;
            }[];
            pnl: {
                realized: string | null;
                unrealized: string | null;
            };
        };
        TestnetBotBoard: {
            /** @enum {string} */
            mode: "TESTNET";
            /** @enum {string} */
            brokerState: "disconnected" | "connected" | "error" | "unauthorized";
            strategies: {
                id: string;
                label: string;
            }[];
            frames: string[];
            instruments: {
                id: string;
                symbol: string;
                kind: string;
                tick: string;
                lot: string;
                settlementCurrency: string | null;
                markPrice: string | null;
                maxLeverage: string | null;
            }[];
            items: components["schemas"]["TestnetBotReport"][];
        };
        TestnetBotCommand: {
            /** @enum {string} */
            action: "create";
            instrumentId: string;
            strategyId: string;
            frame: string;
            positionSize: string;
            maxPositionSize: string;
            maxDailyLoss: string;
            stopLossPct: string;
            takeProfitPct: string;
            leverage?: string;
        } | {
            /** @enum {string} */
            action: "start" | "pause" | "stop";
            /** Format: uuid */
            id: string;
            revision: string;
        } | {
            /** @enum {string} */
            action: "resume";
            /** Format: uuid */
            id: string;
            revision: string;
            reconciliationProof?: string;
        } | {
            /** @enum {string} */
            action: "emergency_stop";
            /** Format: uuid */
            id?: string;
            revision?: string;
        };
        TestnetBotReply: {
            bot: components["schemas"]["TestnetBotReport"] | null;
            board: components["schemas"]["TestnetBotBoard"];
        };
        TestnetLifecycle: {
            /** @enum {string} */
            mode: "TESTNET";
            items: {
                /** Format: uuid */
                id: string;
                revision: string;
                generation: string | null;
                symbol: string;
                instrumentId: string;
                /** @enum {string} */
                lifecycle: "running" | "paused" | "stopped" | "emergency_stopped" | "archived" | "quarantined" | "reconciled";
                quarantined: boolean;
                archivedAt: string | null;
                disposition: string | null;
                confirmedLots: string | null;
                reason: string;
                actions: ("archive" | "delete" | "preview")[];
                snapshotFresh: boolean;
                verifiedAt: string | null;
            }[];
        };
        TestnetArchiveRequest: {
            /** Format: uuid */
            id: string;
            revision: string;
            generation: string;
            /** @enum {string} */
            confirmation: "archive";
        };
        TestnetDeleteRequest: {
            /** Format: uuid */
            id: string;
            revision: string;
            generation: string;
            /** @enum {string} */
            confirmation: "delete";
        };
        TestnetPreviewRequest: {
            /** Format: uuid */
            id: string;
            revision: string;
            generation: string;
            orderId?: string;
        };
        TestnetConfirmRequest: {
            /** Format: uuid */
            id: string;
            revision: string;
            generation: string;
            orderId?: string;
            token: string;
            expiresAt: number;
            /** @enum {string} */
            disposition: "manual_close" | "quarantine";
            /** @enum {string} */
            confirmation: "manual_close" | "quarantine";
        };
        TestnetReconciliationPreview: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            disposition: "manual_close" | "quarantine";
            token: string;
            expiresAt: number;
            confirmedLots: string;
        };
        TestnetRetirementReceipt: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            disposition: "archive" | "delete" | "manual_close" | "quarantine";
        };
        TestnetDiscoveryRequest: {
            /** Format: uuid */
            id: string;
            revision: string;
            generation: string;
        };
        TestnetDiscovery: {
            /** Format: uuid */
            id: string;
            candidates: string[];
            truncated: boolean;
            /** @constant */
            disposition?: "manual_close";
            token?: string;
            expiresAt?: number;
            confirmedLots?: string;
        };
        MarketPick: {
            /** Format: uuid */
            scanId: string;
            instrumentKey: string;
            /** @enum {unknown} */
            strategy: "TA-001.futures@1" | "TA-002.futures@1" | "TA-003.futures@1" | "TA-004.futures@1";
            /** @enum {unknown} */
            timeframe: "1m" | "5m" | "15m" | "30m" | "1h" | "1d";
            pickId: string;
            revision: number;
            /** @constant */
            origin: "DELTA_INDIA_TESTNET";
            /** @constant */
            hypothetical: true;
            symbol: string;
            productRevision: string;
            /** @constant */
            featureVersion: "TA.std.1";
            manifestHash: string;
            cut: number;
            publishedAt: number;
            at: number;
            expiresAt: number;
            /** @enum {unknown} */
            direction: "BUY" | "SELL";
            entryRange: {
                low: string;
                high: string;
            };
            stop: string;
            targets: string[];
            score: {
                /** @constant */
                kind: "HEURISTIC";
                points: number;
                eligible: boolean;
                normalVolatility: boolean;
            };
            /** @enum {unknown} */
            event: "PICK_NEW" | "INVALIDATED" | "EXPIRED" | "ENTRY_ZONE" | "TARGET_OBSERVED" | "STOP_OBSERVED" | "AMBIGUOUS";
            /** @enum {unknown} */
            status: "ACTIVE" | "INVALIDATED" | "COMPLETED" | "EXPIRED" | "AMBIGUOUS";
            reason: string;
            entered: boolean;
            targetsSeen: number;
            observationHash: string | null;
        };
        MarketPickChart: {
            /** Format: uuid */
            scanId: string;
            instrumentKey: string;
            /** @enum {unknown} */
            strategy: "TA-001.futures@1" | "TA-002.futures@1" | "TA-003.futures@1" | "TA-004.futures@1";
            /** @enum {unknown} */
            timeframe: "1m" | "5m" | "15m" | "30m" | "1h" | "1d";
            pickId: string;
            revision: number;
            /** @constant */
            origin: "DELTA_INDIA_TESTNET";
            /** @constant */
            hypothetical: true;
            symbol: string;
            productRevision: string;
            /** @constant */
            featureVersion: "TA.std.1";
            manifestHash: string;
            cut: number;
            publishedAt: number;
            at: number;
            expiresAt: number;
            /** @enum {unknown} */
            direction: "BUY" | "SELL";
            entryRange: {
                low: string;
                high: string;
            };
            stop: string;
            targets: string[];
            score: {
                /** @constant */
                kind: "HEURISTIC";
                points: number;
                eligible: boolean;
                normalVolatility: boolean;
            };
            /** @enum {unknown} */
            event: "PICK_NEW" | "INVALIDATED" | "EXPIRED" | "ENTRY_ZONE" | "TARGET_OBSERVED" | "STOP_OBSERVED" | "AMBIGUOUS";
            /** @enum {unknown} */
            status: "ACTIVE" | "INVALIDATED" | "COMPLETED" | "EXPIRED" | "AMBIGUOUS";
            reason: string;
            entered: boolean;
            targetsSeen: number;
            observationHash: string | null;
            bars: {
                opensAt: number;
                closesAt: number;
                availableAt: number;
                high: string;
                low: string;
                close: string;
            }[];
        };
        MarketPickBoard: {
            nextCursor: string | null;
            available: boolean;
            asOf: number;
            scans: {
                /** Format: uuid */
                scanId: string;
                instrumentKey: string;
                /** @enum {unknown} */
                strategy: "TA-001.futures@1" | "TA-002.futures@1" | "TA-003.futures@1" | "TA-004.futures@1";
                /** @enum {unknown} */
                timeframe: "1m" | "5m" | "15m" | "30m" | "1h" | "1d";
                /** @enum {unknown} */
                health: "ready" | "degraded" | "warming";
                fresh: boolean;
                cut: number | null;
                until: string;
            }[];
            items: components["schemas"]["MarketPick"][];
            chart: components["schemas"]["MarketPickChart"] | null;
        };
        MarketIntelligence: {
            /** @enum {string} */
            provider: "delta-india";
            /** @enum {string} */
            environment: "india-testnet";
            symbol: string;
            /** @enum {string} */
            frame: "1m" | "5m" | "15m" | "30m" | "1h" | "1d";
            underlying: string;
            revision: string;
            asOf: number;
            /** @enum {string} */
            algorithm: "TA.std.1";
            technical: {
                observedAt: number;
                votes: {
                    /** @enum {integer} */
                    ema10vs40: -1 | 0 | 1;
                    /** @enum {integer} */
                    closeVsEma40: -1 | 0 | 1;
                    /** @enum {integer} */
                    momentum20: -1 | 0 | 1;
                    /** @enum {integer} */
                    change1: -1 | 0 | 1;
                    /** @enum {integer} */
                    channel20: -1 | 0 | 1;
                };
                bullish: number;
                bearish: number;
                neutral: number;
                /** @enum {string} */
                classification: "Strong Bearish" | "Bearish" | "Neutral" | "Bullish" | "Strong Bullish";
            } | null;
            /** @enum {string} */
            technicalState: "fresh" | "stale" | "unavailable";
            news: {
                /** @enum {string} */
                state: "available" | "empty" | "unavailable";
                /** @enum {string} */
                source: "NewsAPI" | "openai" | "gemini" | "anthropic" | "perplexity" | "unavailable";
                observedAt: number | null;
                analysis: string | null;
                items: {
                    title: string;
                    source: string;
                    /** Format: date-time */
                    publishedAt: string;
                    /** Format: uri */
                    url: string;
                    summary: string | null;
                    sentiment: ("positive" | "negative" | "neutral") | null;
                    impact: ("high" | "medium" | "low") | null;
                    theme: string | null;
                    category: ("earnings" | "regulation" | "macro" | "supply" | "security" | "product" | "market" | "other") | null;
                    analyzedBy: string | null;
                    score: number;
                }[];
                overallSentiment: ("positive" | "negative" | "neutral") | null;
                keyThemes: string[];
                grounding?: {
                    text: string;
                    /** @description Untrusted Google Search Suggestions. Render unchanged in a security-isolated document only. */
                    suggestionsHtml: string;
                    citations: {
                        title: string;
                        url: string;
                        publisher: string;
                        /**
                         * Format: date-time
                         * @description Null only for explicitly negotiated native Google Search display; publication time not independently verified.
                         */
                        publishedAt: string | null;
                    }[];
                    /** @description UTF-8 byte ranges [start,end) in the original answer and zero-based indices into citations. */
                    supports: {
                        start: number;
                        end: number;
                        indices: number[];
                    }[];
                    /**
                     * @description Native Google Search overview, not independently verified article records. Only returned for google-search-v2.
                     * @enum {string}
                     */
                    mode?: "native";
                };
            };
            availability?: {
                /** @enum {unknown} */
                technical: null | "permission_denied" | "missing_configuration" | "unsupported_instrument" | "budget_exhausted" | "insufficient_candles" | "upstream_failure" | "no_evidence";
                /** @enum {unknown} */
                news: null | "permission_denied" | "missing_configuration" | "unsupported_instrument" | "budget_exhausted" | "insufficient_candles" | "upstream_failure" | "no_evidence" | "grounding_display_required" | "grounding_evidence_missing";
                /** @enum {unknown} */
                ai: null | "permission_denied" | "missing_configuration" | "unsupported_instrument" | "budget_exhausted" | "insufficient_candles" | "upstream_failure" | "no_evidence";
            };
        };
        IntelligenceCacheHealth: {
            /** @enum {string} */
            provider: "memory" | "redis";
            healthy: boolean;
            hits: number;
            misses: number;
            coalesced: number;
            errors: number;
            denied: number;
        };
        /** @description Display only. assetClass describes the underlying, exposureClass its economic reference. Spot includes cash shares and ETF units. Never grants data or execution rights. */
        InstrumentClassification: {
            provider: string;
            environment: string;
            exchange: string | null;
            /** @enum {string} */
            contractType: "spot" | "perpetual" | "future" | "option" | "index" | "unknown";
            /** @enum {string} */
            assetClass: "crypto" | "equity" | "index" | "etf" | "metal" | "energy" | "forex" | "other" | "unknown";
            /** @enum {string} */
            exposureClass: "crypto" | "equity" | "index" | "etf" | "metal" | "energy" | "forex" | "other" | "unknown";
            underlying: string | null;
            underlyingAssetId: string | null;
            referenceAsset: string | null;
            isin: string | null;
            quoteCurrency: string | null;
            settlementCurrency: string | null;
            calendar: string;
            /** Format: date-time */
            expiry: string | null;
            lotSize: string | null;
            strike: string | null;
            /** @enum {unknown} */
            optionType: "call" | "put" | null;
        };
        MarketScreener: {
            /** @constant */
            source: "DELTA_INDIA_TESTNET";
            quotes: {
                symbol: string;
                at: number;
                price: string;
                change: string | null;
                volume: string | null;
                /** @enum {unknown} */
                transport?: "websocket" | "rest";
                statisticsAt?: number;
                classification?: components["schemas"]["InstrumentClassification"];
            }[];
            stream?: {
                connection?: string;
                subscriptions?: number;
                fresh?: number;
            };
        };
        BrokerDirectory: {
            items: {
                provider: string;
                label: string;
                environment: string;
                /** @enum {string} */
                mode: "READ_ONLY" | "SANDBOX" | "PAPER" | "BACKTEST" | "LIVE";
                /** @enum {string} */
                access: "synthetic-paper" | "market-paper" | "sandbox" | "uat" | "testnet" | "production-read" | "production-execution";
                /** @enum {string} */
                authentication: "oauth-code" | "sandbox-token" | "request-token" | "access-token";
                markets: string[];
                instruments: string[];
                /** @constant */
                execution: false;
                synthetic: boolean;
                documented: ("search" | "calendar" | "quotes" | "history" | "balances" | "holdings" | "positions" | "orders" | "fills" | "marketStream" | "portfolioStream" | "place" | "modify" | "cancel")[];
                enabled: ("search" | "calendar" | "quotes" | "history" | "balances" | "holdings" | "positions" | "orders" | "fills" | "marketStream" | "portfolioStream" | "place" | "modify" | "cancel")[];
                restriction: string;
                /** @enum {string} */
                connection: "connected" | "disconnected" | "unavailable";
                expiresAt: number | null;
            }[];
        };
        BrokerConnect: {
            /** @constant */
            environment: "upstox-read";
        };
        BrokerRead: {
            /** @constant */
            resource: "search";
            query: string;
            page?: string;
        } | {
            /** @constant */
            resource: "calendar";
            instrumentId: string;
            /** Format: date */
            date?: string;
        } | {
            /** @constant */
            resource: "history";
            instrumentId: string;
            /** Format: date */
            date?: string;
            /** @enum {string} */
            minutes?: "1" | "5" | "15" | "30" | "60";
        } | {
            /** @constant */
            resource: "quote";
            instrumentId: string;
        } | {
            /** @constant */
            resource: "account";
        };
        BrokerInventory: {
            /** @constant */
            currency: "INR";
            observedAt: number;
            available: string;
            holdings: {
                instrumentId: string;
                product: string;
                quantity: string;
                pnl: string | null;
                average: string | null;
            }[];
            positions: {
                instrumentId: string;
                product: string;
                quantity: string;
                pnl: string | null;
                average: string | null;
            }[];
            orders: {
                instrumentId: string;
                product: string;
                quantity: string;
                orderId: string;
                side: string;
                state: string;
                filled: string;
            }[];
            fills: {
                instrumentId: string;
                product: string;
                quantity: string;
                orderId: string;
                side: string;
                tradeId: string;
                price: string;
            }[];
        };
        BrokerInstruments: {
            items: {
                id: string;
                symbol: string;
                name: string;
                segment: string;
                classification: components["schemas"]["InstrumentClassification"];
                expiryDate: string | null;
                tickMinor: string | null;
                freezeQuantity: string | null;
                /** @constant */
                executionEligible: false;
            }[];
            page: number;
            totalPages: number;
        };
        BrokerCalendar: {
            timezone: string;
            date: string;
            segment: string;
            windows: {
                start: number;
                end: number;
            }[];
            /** @enum {string} */
            state: "open" | "closed" | "unknown";
        };
        BrokerQuote: {
            id: string;
            at: number;
            price: string;
            bid: string | null;
            ask: string | null;
            volume: string | null;
            openInterest: string | null;
        };
        BrokerHistory: {
            at: number;
            open: string;
            high: string;
            low: string;
            close: string;
            volume: string;
            openInterest: string | null;
        }[];
        BrokerObservation: {
            provider: string;
            environment: string;
            /** @constant */
            resource: "account";
            observedAt: number;
            /** @enum {string} */
            freshness: "fresh" | "stale" | "historical";
            stream: boolean;
            data: components["schemas"]["BrokerInventory"];
        } | {
            provider: string;
            environment: string;
            /** @constant */
            resource: "search";
            observedAt: number;
            /** @enum {string} */
            freshness: "fresh" | "stale" | "historical";
            stream: boolean;
            data: components["schemas"]["BrokerInstruments"];
        } | {
            provider: string;
            environment: string;
            /** @constant */
            resource: "calendar";
            observedAt: number;
            /** @enum {string} */
            freshness: "fresh" | "stale" | "historical";
            stream: boolean;
            data: components["schemas"]["BrokerCalendar"];
        } | {
            provider: string;
            environment: string;
            /** @constant */
            resource: "quote";
            observedAt: number;
            /** @enum {string} */
            freshness: "fresh" | "stale" | "historical";
            stream: boolean;
            data: components["schemas"]["BrokerQuote"];
        } | {
            provider: string;
            environment: string;
            /** @constant */
            resource: "history";
            observedAt: number;
            /** @enum {string} */
            freshness: "fresh" | "stale" | "historical";
            stream: boolean;
            data: components["schemas"]["BrokerHistory"];
        };
        KiteConnect: {
            /** @constant */
            environment: "kite-read";
        };
        KiteRead: {
            /** @constant */
            resource: "search";
            query: string;
            page?: string;
        } | {
            /** @constant */
            resource: "calendar";
            instrumentId: string;
            /** Format: date */
            date?: string;
        } | {
            /** @constant */
            resource: "history";
            instrumentId: string;
            /** Format: date */
            date?: string;
            /** @enum {string} */
            minutes?: "1" | "5" | "15" | "30" | "60";
        } | {
            /** @constant */
            resource: "quote";
            instrumentId: string;
        } | {
            /** @constant */
            resource: "account";
        };
        DhanConnect: {
            /** @constant */
            environment: "dhan-read";
        };
        DhanRead: {
            /** @constant */
            resource: "search";
            query: string;
            page?: string;
        } | {
            /** @constant */
            resource: "calendar";
            instrumentId: string;
            /** Format: date */
            date?: string;
        } | {
            /** @constant */
            resource: "history";
            instrumentId: string;
            /** Format: date */
            date?: string;
            /** @enum {string} */
            minutes?: "1" | "5" | "15" | "30" | "60";
        } | {
            /** @constant */
            resource: "quote";
            instrumentId: string;
        } | {
            /** @constant */
            resource: "account";
        };
        DhanSandboxConnect: {
            /** @constant */
            environment: "dhan-sandbox";
        };
        DhanSandboxRead: {
            /** @constant */
            resource: "search";
            query: string;
            page?: string;
        } | {
            /** @constant */
            resource: "calendar";
            instrumentId: string;
            /** Format: date */
            date?: string;
        } | {
            /** @constant */
            resource: "history";
            instrumentId: string;
            /** Format: date */
            date?: string;
            /** @enum {string} */
            minutes?: "1" | "5" | "15" | "30" | "60";
        } | {
            /** @constant */
            resource: "account";
        };
        AngelConnect: {
            /** @constant */
            environment: "angel-read";
        };
        AngelRead: {
            /** @constant */
            resource: "search";
            query: string;
            page?: string;
        } | {
            /** @constant */
            resource: "calendar";
            instrumentId: string;
            /** Format: date */
            date?: string;
        } | {
            /** @constant */
            resource: "history";
            instrumentId: string;
            /** Format: date */
            date?: string;
            /** @enum {string} */
            minutes?: "1" | "5" | "15" | "30" | "60";
        } | {
            /** @constant */
            resource: "quote";
            instrumentId: string;
        } | {
            /** @constant */
            resource: "account";
        };
        FyersConnect: {
            /** @constant */
            environment: "fyers-read";
        };
        FyersRead: {
            /** @constant */
            resource: "search";
            query: string;
            page?: string;
        } | {
            /** @constant */
            resource: "calendar";
            instrumentId: string;
            /** Format: date */
            date?: string;
        } | {
            /** @constant */
            resource: "history";
            instrumentId: string;
            /** Format: date */
            date?: string;
            /** @enum {string} */
            minutes?: "1" | "5" | "15" | "30" | "60";
        } | {
            /** @constant */
            resource: "quote";
            instrumentId: string;
        } | {
            /** @constant */
            resource: "account";
        };
        CryptoListing: {
            symbol: string;
            key: string;
            revision: string;
            classification: components["schemas"]["InstrumentClassification"];
            tick: string;
            /** @constant */
            executionEligible: false;
        };
        CryptoHistory: {
            symbol: string;
            resolution: string;
            missing: number[];
            candles: {
                opensAt: number;
                open: string;
                high: string;
                low: string;
                close: string;
                volume: string;
            }[];
        };
        /** @description Account balances and selected symbol positions, up to 50 recent orders and 50 recent executions. No inference of closure or absence from this bounded, non-atomic history. */
        CryptoEvidence: {
            symbol: string;
            balances: {
                asset: string;
                balance: string | null;
                available: string | null;
                locked: string | null;
            }[];
            positions: {
                side: string | null;
                quantity: string;
                entry: string | null;
            }[];
            orders: {
                id: string;
                side: string;
                status: string;
                quantity: string;
                filled: string;
            }[];
            fills: {
                id: string;
                orderId: string;
                quantity: string;
                price: string;
                side: string;
                fee: string;
                feeAsset: string | null;
                time: string;
            }[];
            truncated: boolean;
            /** @constant */
            history: "recent-only";
            /** @constant */
            executionEligible: false;
        };
        CryptoObservation: {
            /** @constant */
            resource: "account";
            /** @enum {string} */
            environment: "bybit-testnet" | "binance-spot-testnet" | "binance-usdm-demo";
            /** @enum {string} */
            provider: "bybit" | "binance";
            observedAt: number;
            stream: boolean;
            /** @enum {string} */
            freshness: "fresh" | "stale" | "historical";
            data: components["schemas"]["CryptoEvidence"];
        } | {
            /** @constant */
            resource: "quote";
            /** @enum {string} */
            environment: "bybit-testnet" | "binance-spot-testnet" | "binance-usdm-demo";
            /** @enum {string} */
            provider: "bybit" | "binance";
            observedAt: number;
            stream: boolean;
            /** @enum {string} */
            freshness: "fresh" | "stale" | "historical";
            data: {
                symbol: string;
                price: string;
                /** @enum {string} */
                basis: "snapshot" | "window-close";
            };
        } | {
            /** @constant */
            resource: "history";
            /** @enum {string} */
            environment: "bybit-testnet" | "binance-spot-testnet" | "binance-usdm-demo";
            /** @enum {string} */
            provider: "bybit" | "binance";
            observedAt: number;
            stream: boolean;
            /** @enum {string} */
            freshness: "fresh" | "stale" | "historical";
            data: components["schemas"]["CryptoHistory"];
        } | {
            /** @constant */
            resource: "search";
            /** @enum {string} */
            environment: "bybit-testnet" | "binance-spot-testnet" | "binance-usdm-demo";
            /** @enum {string} */
            provider: "bybit" | "binance";
            observedAt: number;
            stream: boolean;
            /** @enum {string} */
            freshness: "fresh" | "stale" | "historical";
            data: components["schemas"]["CryptoListing"][];
        };
        CryptoRead: {
            /** @constant */
            resource: "account";
            instrumentId: string;
        } | {
            /** @constant */
            resource: "quote";
            instrumentId: string;
        } | {
            /** @constant */
            resource: "history";
            instrumentId: string;
            /** @enum {string} */
            minutes?: "1" | "5" | "15" | "30" | "60";
        } | {
            /** @constant */
            resource: "search";
            query: string;
        };
        BybitTestnetConnect: {
            /** @constant */
            environment: "bybit-testnet";
        };
        BinanceSpotTestnetConnect: {
            /** @constant */
            environment: "binance-spot-testnet";
        };
        BinanceUsdmDemoConnect: {
            /** @constant */
            environment: "binance-usdm-demo";
        };
        NotificationFilter: {
            /** @enum {string} */
            category?: "broker" | "automation" | "risk" | "execution" | "reconciliation" | "feed" | "picks";
            /** @enum {string} */
            severity?: "info" | "warning" | "critical";
            cursor?: string;
        };
        NotificationCommand: {
            /** @constant */
            action: "read";
            id: string;
        } | {
            /** @constant */
            action: "readAll";
        } | {
            /** @constant */
            action: "preferences";
            muted: ("broker" | "automation" | "risk" | "execution" | "reconciliation" | "feed" | "picks")[];
        };
        WorkspaceNotice: {
            id: string;
            /** @enum {string} */
            source: "synthetic" | "legacy" | "paper" | "market" | "testnet";
            /** @enum {string} */
            category: "broker" | "automation" | "risk" | "execution" | "reconciliation" | "feed" | "picks";
            /** @enum {string} */
            severity: "info" | "warning" | "critical";
            /** @enum {string} */
            type: "PICK_NEW" | "PICK_UPDATED" | "CONFIDENCE_CHANGED" | "ENTRY_ZONE" | "TARGET_OBSERVED" | "STOP_OBSERVED" | "INVALIDATED" | "EXPIRED" | "AMBIGUOUS" | "RISK_WARNING" | "BOT_STARTED" | "BOT_STOPPED" | "BOT_RESUMED" | "BOT_PAUSED" | "WORKER_FAILED" | "WORKER_RECOVERED" | "EMERGENCY_STOP" | "REAUTHORIZATION_REQUIRED" | "BROKER_DEGRADED" | "BROKER_RECOVERED" | "LIQUIDATION" | "LIQUIDATION_RESOLVED" | "RECONCILIATION_REQUIRED" | "RECONCILIATION_FAILED" | "RECONCILED" | "QUARANTINED" | "MANUAL_CLOSE_VERIFIED" | "EMERGENCY_RECONCILED" | "STALE_FEED" | "FEED_FAILURE" | "FEED_RECOVERED" | "EXECUTION_RESTRICTED" | "RISK_HALT" | "RISK_CAP" | "ORDER_REJECTED" | "PROTECTION_REJECTED" | "ORDER_EXPIRED" | "ORDER_UNCERTAIN" | "ORDER_CANCELED" | "PARTIAL_FILL";
            /** Format: date-time */
            occurredAt: string;
            read: boolean;
            resourceId: string;
            revision: number | null;
            hypothetical: boolean;
            /** @enum {string} */
            environment: "PAPER" | "india-testnet";
            /** @enum {string} */
            provider: "delta-india" | "simulation";
        };
        NotificationPage: {
            items: components["schemas"]["WorkspaceNotice"][];
            nextCursor: string | null;
            unreadCount: number;
            muted: ("broker" | "automation" | "risk" | "execution" | "reconciliation" | "feed" | "picks")[];
        };
        MarketPickScanSetting: {
            /** Format: uuid */
            scanId: string;
            instrumentKey: string | null;
            revision: string | null;
            strategy: string | null;
            timeframe: string | null;
            validUntil: string;
            /** @enum {unknown} */
            state: "enabled" | "paused" | "disabled";
            /** @enum {unknown} */
            health: "ready" | "degraded" | "warming";
            lastAttempt: string | null;
            lastSuccess: string | null;
            /** @enum {unknown} */
            reason: "rights_revoked" | "rights_not_yet_valid" | "rights_expired" | "paused" | "disabled" | "awaiting_scan" | "data_unavailable" | "stale_window" | "none";
        };
        MarketPickSettings: {
            featureEnabled: boolean;
            reason: ("scanner_disabled" | "no_approved_rights") | null;
            scans: components["schemas"]["MarketPickScanSetting"][];
        };
        MarketPickSettingsCommand: {
            /** @enum {unknown} */
            action: "enable" | "pause" | "disable";
            scanIds: string[];
        };
        WorkspaceProfileSettings: {
            profiles: {
                id: string;
                permissions: ("picks.read" | "research.read" | "research.run" | "strategy.read" | "notifications.manageOwn")[];
                enabled: boolean;
            }[];
        };
        WorkspaceProfileCommand: {
            /** @enum {unknown} */
            action: "preview" | "assign" | "revoke";
            /** Format: uuid */
            memberId: string;
            profileId: string;
        };
        WorkspaceProfileResult: {
            /** Format: uuid */
            tenantId: string;
            /** Format: uuid */
            memberId: string;
            profileId: string;
            permissions: ("picks.read" | "research.read" | "research.run" | "strategy.read" | "notifications.manageOwn")[];
            assigned: boolean;
            changed: boolean;
            dryRun: boolean;
        };
        LabReplayBoard: {
            featureEnabled: boolean;
            /** @constant */
            source: "synthetic-fixture.1";
            /** @constant */
            origin: "SIMULATED";
            /** @constant */
            environment: "LAB";
            /** @enum {unknown} */
            health: "disabled" | "warming" | "running" | "ready" | "degraded" | "complete";
            cut: number | null;
            /** Format: date-time */
            dataAsOf: string | null;
            /** Format: date-time */
            lastAttempt: string | null;
            /** Format: date-time */
            lastSuccess: string | null;
            /** Format: date-time */
            checkedAt: string;
            count: number;
            items: components["schemas"]["ExpertPick"][];
            nextCursor: string | null;
        };
        DiscoveryPickBoard: {
            /** @constant */
            source: "synthetic-fixture.1";
            /** @constant */
            origin: "SIMULATED";
            /** @constant */
            environment: "LAB";
            /** @constant */
            replayCut: 230;
            /** Format: date-time */
            dataAsOf: string;
            /** @constant */
            evaluation: "COMPLETE";
            strategies: {
                /** @enum {string} */
                id: "TA-001.futures@1" | "TA-002.futures@1" | "TA-003.futures@1" | "TA-004.futures@1";
                label: string;
            }[];
            categories: ("crypto" | "metals" | "oil" | "equity-index" | "equity")[];
            count: number;
            items: components["schemas"]["ExpertPick"][];
            nextCursor: string | null;
        };
        TestnetPerformanceValue: {
            value: string;
            /** @constant */
            reason: "available";
        } | {
            value: null;
            /** @enum {string} */
            reason: "snapshot_unavailable" | "missing_evidence" | "unverified_currency" | "missing_mark" | "inventory_mismatch" | "incomplete_journal";
        };
        TestnetPerformance: {
            /** @constant */
            mode: "TESTNET";
            /** Format: date-time */
            observedAt: string | null;
            account: {
                /** @enum {string} */
                state: "unavailable" | "unverified_currency" | "flat" | "open_positions";
                byCurrency: {
                    currency: string;
                    realizedOpen: components["schemas"]["TestnetPerformanceValue"];
                    unrealized: components["schemas"]["TestnetPerformanceValue"];
                }[];
            };
            /** @description Accept application/json; history=closed-positions-v1 with accountPnlEvidence=v1. Exchange-reported final position P&L across all account fills in the verified window, grouped by settlement currency. */
            closedPositions?: {
                /** Format: date-time */
                from: string;
                /** Format: date-time */
                observedAt: string;
                byCurrency: {
                    currency: string;
                    value: string;
                    closes: number;
                }[];
            };
            historicalRealized: {
                value: null;
                /** @constant */
                reason: "historical_account_evidence_unavailable";
            };
            bots: {
                /** Format: uuid */
                id: string;
                revision: string;
                currency: string | null;
                realized: components["schemas"]["TestnetPerformanceValue"];
                unrealized: components["schemas"]["TestnetPerformanceValue"];
                fees: components["schemas"]["TestnetPerformanceValue"];
                /** @description Current per-bot revision and independently qualified available values only; unavailable members remain unavailable. Same cut as observedAt. */
                pnlEvidence?: {
                    /** @constant */
                    revision: "verified-bot-pnl.1";
                    /** Format: date-time */
                    observedAt: string;
                };
            }[];
            /** @description Current account snapshot scope and display proof; unavailable denominated amounts remain unavailable. Same cut as observedAt. */
            accountPnlEvidence?: {
                /** @constant */
                revision: "verified-account-pnl.1";
                /** Format: date-time */
                observedAt: string;
            };
        };
        StrategyBacktestResult: {
            /** @enum {string} */
            mode: "TESTNET" | "PAPER";
            /** @enum {string} */
            strategyId: "TA-001.futures@1" | "TA-002.futures@1" | "TA-003.futures@1" | "TA-004.futures@1" | "grid.futures@1" | "donchian.futures@1" | "bands.futures@1";
            /** @enum {string} */
            status: "ready" | "unavailable";
            netPct: string | null;
            drawdownPct: string | null;
            fills: number | null;
            /** @enum {unknown} */
            reason: "insufficient_history" | "invalid_simulation" | "unsupported_strategy_mode" | null;
        };
        StrategyBacktestPeriod: {
            /** @enum {string} */
            id: "15d" | "1m" | "3m" | "6m" | "1y" | "3y" | "5y";
            /** Format: date-time */
            start: string;
            /** Format: date-time */
            end: string;
            bars: number;
            /** @constant */
            warmupBars: 22;
            dataHash: string | null;
            results: components["schemas"]["StrategyBacktestResult"][];
        };
        StrategyBacktestBoard: {
            source: {
                /** @constant */
                kind: "synthetic-lab";
                /** @constant */
                label: "Synthetic LAB scenario";
                /** @constant */
                instrument: "LAB-USD";
                /** @constant */
                frame: "1d";
                /** @constant */
                version: "strategy-lab.1";
                /** @constant */
                feeBpsPerSide: 8;
                /** @constant */
                positionUnits: 3;
            };
            /** @enum {string} */
            status: "warming" | "ready" | "stale" | "degraded" | "disabled";
            /** Format: date-time */
            cut: string | null;
            modelHash: string | null;
            /** Format: date-time */
            lastSuccess: string | null;
            /** Format: date-time */
            nextRefresh: string | null;
            marketHistory: {
                /** @constant */
                available: false;
                /** @constant */
                reason: "historical_source_rights_required";
            };
            periods: components["schemas"]["StrategyBacktestPeriod"][];
        };
        DeltaIndiaConnect: {
            /** @constant */
            environment: "india-production";
        };
        DeltaIndiaRead: {
            /** @constant */
            resource: "account";
        };
        DeltaIndiaObservation: {
            /** @constant */
            provider: "delta-india";
            /** @constant */
            environment: "india-production";
            /** @constant */
            resource: "account";
            observedAt: number;
            /** @enum {string} */
            freshness: "fresh" | "stale";
            /** @constant */
            stream: false;
            data: {
                balances: {
                    asset: string;
                    balance: string | null;
                    available: string | null;
                    blockedMargin: string | null;
                }[];
                positions: {
                    productId: string;
                    symbol: string;
                    size: string;
                    entryPrice: string | null;
                }[];
            };
        };
        DematAccount: {
            /** @constant */
            currency: "INR";
            balance: string;
            holdings: {
                isin: string;
                symbol: string;
                quantity: string;
            }[];
        };
        GrowwConnect: {
            /** @constant */
            environment: "groww-read";
        };
        GrowwRead: {
            /** @constant */
            resource: "account";
        };
        GrowwObservation: {
            /** @constant */
            provider: "groww";
            /** @constant */
            environment: "groww-read";
            /** @constant */
            resource: "account";
            observedAt: number;
            /** @enum {string} */
            freshness: "fresh" | "stale";
            /** @constant */
            stream: false;
            data: components["schemas"]["DematAccount"];
        };
        BreezeConnect: {
            /** @constant */
            environment: "breeze-read";
        };
        BreezeRead: {
            /** @constant */
            resource: "account";
        };
        BreezeObservation: {
            /** @constant */
            provider: "breeze";
            /** @constant */
            environment: "breeze-read";
            /** @constant */
            resource: "account";
            observedAt: number;
            /** @enum {string} */
            freshness: "fresh" | "stale";
            /** @constant */
            stream: false;
            data: components["schemas"]["DematAccount"];
        };
        /** @enum {string} */
        AstraTopic: "help" | "connect" | "portfolio" | "margin" | "exposure" | "bots" | "running" | "attention" | "reconcile" | "archive" | "orders" | "activity" | "blocked" | "technical";
        /** @enum {string} */
        AstraScope: "paper" | "testnet" | "guide";
        AstraQuestion: {
            mode: components["schemas"]["AstraScope"];
            question: string;
            provider?: string;
            /** Format: uuid */
            accountId?: string;
            previous?: components["schemas"]["AstraTopic"];
            symbol?: string;
            useAI?: boolean;
            /** @description Allow explicit technical questions using licensed candle evidence only. */
            research?: boolean;
            frames?: ("1m" | "5m" | "15m" | "30m" | "1h" | "1d")[];
        };
        AstraAnswer: {
            topic: components["schemas"]["AstraTopic"];
            mode: components["schemas"]["AstraScope"];
            /** @enum {string} */
            source: "guide" | "paper" | "testnet";
            /** @enum {string} */
            routing: "local" | "gemini" | "unavailable";
            summary: string;
            /** Format: date-time */
            observedAt: string | null;
            /** @enum {string} */
            destination: "automation" | "integrations" | "risk" | "portfolio" | "none";
            rows: {
                label: string;
                value: string;
            }[];
            subject?: string;
            frames?: ("1m" | "5m" | "15m" | "30m" | "1h" | "1d")[];
            /** @description Technical display cutoff in epoch milliseconds. */
            validUntil?: number;
        };
        TradeAstraPickBoard: {
            /** @enum {string} */
            source: "tradeastra";
            /** @enum {string} */
            status: "unavailable" | "warming" | "ready" | "degraded";
            reason: ("licensed_source_required" | "scanner_disabled" | "source_degraded" | "source_warming" | "capacity_configuration_invalid") | null;
            sourceCount: number;
            healthyCount: number;
            asOf: number | null;
            items: components["schemas"]["TradeAstraPick"][];
        };
        TradeAstraPick: {
            id: string;
            /** @enum {string} */
            model: "tradeastra-consensus.1";
            provider: string;
            environment: string;
            instrumentKey: string;
            productRevision: string;
            symbol: string;
            /** @enum {string} */
            quoteCurrency: "USD";
            /** @enum {string} */
            timeframe: "5m" | "15m" | "30m" | "1h" | "1d";
            cut: number;
            publishedAt: number;
            expiresAt: number;
            /** @enum {string} */
            direction: "BUY" | "SELL";
            votes: {
                /** @enum {string} */
                strategy: "TA-001.futures@1" | "TA-002.futures@1" | "TA-003.futures@1" | "TA-004.futures@1";
                /** @enum {string} */
                direction: "BUY" | "SELL" | "NONE";
                reason: string;
            }[];
            entryRange: {
                low: string;
                high: string;
            };
            stop: string;
            targets: string[];
            costPerUnit: string;
            confidence: components["schemas"]["TradeAstraPickConfidence"];
            leverageSuggestion: null;
            /** @enum {string} */
            leverageReason: "venue_margin_and_liquidation_model_required";
            /** @enum {string} */
            llmValidation: "disabled";
            /** @constant */
            hypothetical: true;
            /** @enum {string} */
            executionAuthority: "NONE";
        };
        TradeAstraPickConfidence: {
            /** @enum {string} */
            kind: "prospective_net_directional_frequency";
            samples: number;
            successes: number;
            missing: number;
            ratePct: number | null;
            confidencePct: number | null;
            intervalPct: number[] | null;
            reason: ("insufficient_prospective_samples" | "insufficient_observation_coverage") | null;
        };
        TestnetResumePreview: {
            /** @enum {string} */
            mode: "TESTNET";
            /** Format: uuid */
            id: string;
            revision: string;
            generation: string | null;
            instrumentId: string;
            symbol: string;
            /** @enum {string} */
            state: "stopped" | "running" | "paused" | "emergency_stopped";
            previouslyRun: boolean;
            observedAt: string | null;
            snapshotFresh: boolean;
            positionLots: string | null;
            recordedLots: string | null;
            workingOrders: number | null;
            /** @enum {string} */
            eligibility: "new_flat" | "flat" | "attributed_open" | "reconciliation_required" | "unavailable" | "ineligible";
            action: ("start" | "resume") | null;
            blockers: ("broker_refresh_required" | "position_unverified" | "working_orders" | "unknown_intent" | "pending_stop" | "peer_active" | "peer_inventory_unverified" | "retirement_or_quarantine" | "daily_risk_halted" | "risk_evidence_unavailable" | "position_mismatch" | "protective_threshold" | "not_stopped" | "deployment_hold" | "account_changed" | "execution_disarmed" | "identity_unverified")[];
            proof: string | null;
        };
        TradeAstraIntelligenceHistoryCounts: {
            success: number;
            failure: number;
            missing: number;
        };
        TradeAstraIntelligenceHistoryDay: {
            /** Format: date */
            dateUtc: string;
            partial: boolean;
            buy: components["schemas"]["TradeAstraIntelligenceHistoryCounts"];
            sell: components["schemas"]["TradeAstraIntelligenceHistoryCounts"];
        };
        TradeAstraIntelligenceHistorySeries: {
            provider: string;
            environment: string;
            instrumentKey: string;
            productRevision: string;
            /** @enum {string} */
            timeframe: "5m" | "15m" | "30m" | "1h" | "1d";
            /** @enum {string} */
            model: "tradeastra-consensus.1";
            /** @enum {integer} */
            horizonBars: 5;
            days: components["schemas"]["TradeAstraIntelligenceHistoryDay"][];
        };
        TradeAstraIntelligenceHistory: {
            /** @enum {string} */
            source: "tradeastra";
            /** @enum {string} */
            status: "ready" | "unavailable";
            reason: ("licensed_source_required" | "scanner_disabled" | "history_scope_changed" | "history_capacity_exceeded" | "capacity_configuration_invalid") | null;
            /** @enum {string} */
            period: "7d" | "30d" | "90d";
            page: number;
            asOf: number;
            windowStart: number;
            windowEnd: number;
            nextPage: number | null;
            scopeToken: string | null;
            sourceCount: number;
            series: components["schemas"]["TradeAstraIntelligenceHistorySeries"][];
        };
        TradeAstraSpotCoverage: {
            completeHours: number;
            missingHours: number;
            unscannedHours: number;
            qualifiedHours: number | null;
            /** @enum {integer} */
            requiredHours: 192;
            lastSealedCut: number | null;
            lastIngestionAt: number | null;
        };
        TradeAstraSpotInstrument: {
            /** @enum {integer} */
            chainId: 8453;
            /** @enum {string} */
            pool: "0xd0b53d9277642d899df5c87a3966a349a798f224";
            identity: string;
            /** @enum {string} */
            base: "WETH";
            /** @enum {string} */
            quote: "USDC";
            /** @enum {string} */
            basis: "finalized_pool_swap_average";
            /** @enum {string} */
            timeframe: "1h";
            /**
             * @description Actual source verification mode; sampled hour-range evidence has no per-swap timestamps and does not independently verify every log.
             * @enum {string}
             */
            evidence: "finalized-hour-range-sampled-hashes" | "finalized-hour-range-all-events" | "finalized-per-swap-block-headers";
        };
        TradeAstraSpotObservation: {
            /** @enum {string} */
            model: "tradeastra-spot-consensus.1";
            cut: number;
            asOf: number;
            /** @enum {string} */
            market: "on-chain-spot";
            /** @enum {string} */
            base: "WETH";
            /** @enum {string} */
            quote: "USDC";
            /** @enum {string} */
            direction: "bullish" | "bearish" | "neutral";
            votes: {
                trend: number;
                momentum: number;
                channel: number;
            };
            referencePrice: string;
            confidencePct: null;
            /** @enum {string} */
            confidenceReason: "prospective_calibration_required";
            takeProfit: null;
            stopLoss: null;
            /** @enum {string} */
            levelsReason: "reviewed_spot_cost_and_liquidity_model_required";
            leverageSuggestion: null;
            /** @enum {string} */
            executionAuthority: "NONE";
            /** @enum {boolean} */
            hypothetical: true;
        };
        TradeAstraSpotBoard: {
            /** @enum {string} */
            source: "tradeastra-spot";
            /** @enum {string} */
            status: "disabled" | "unconfigured" | "warming" | "ready" | "healthy-empty" | "degraded" | "stale";
            reason: ("feature_disabled" | "source_unconfigured" | "source_degraded" | "minimum_chunk_budget_insufficient" | "source_capacity_insufficient" | "waiting_for_complete_hours" | "quality_policy_required" | "insufficient_quality" | "awaiting_evaluation" | "finalized_data_stale" | "evaluation_failed") | null;
            sourceCount: number;
            coverage: components["schemas"]["TradeAstraSpotCoverage"];
            instrument: components["schemas"]["TradeAstraSpotInstrument"] | null;
            observation: components["schemas"]["TradeAstraSpotObservation"] | null;
            /** @enum {boolean} */
            historyAvailable: false;
            validUntil: number | null;
        };
        HistoryWindow: {
            id: string;
            /** Format: date */
            start: string;
            /** Format: date */
            end: string;
            sha256: string;
        };
        HistoryCatalogue: {
            datasets: {
                id: string;
                /** Format: date */
                start: string;
                /** Format: date */
                end: string;
                sha256: string;
                provider: string;
                instrument: string;
                quote: string;
                /** @enum {string} */
                frame: "1h" | "4h" | "1d";
                feeBps: number;
                slippageBps: number;
                /** Format: date-time */
                expiresAt: string;
            }[];
        };
        HistoryMetrics: {
            strategyId: string;
            netPct: string;
            drawdownPct: string;
            trades: number;
            winRate: string | null;
            profitFactor: string | null;
            sharpe: string | null;
            sortino: string | null;
            holdout: string | null;
            curve: {
                time: number;
                netPct: string;
            }[];
            regimes: {
                /** @enum {string} */
                name: "bull" | "bear" | "sideways";
                bars: number;
                contribution: string | null;
            }[];
        };
        HistoryReport: {
            id: string;
            /** Format: date */
            start: string;
            /** Format: date */
            end: string;
            sha256: string;
            /** @enum {string} */
            model: "close-replay.2";
            /** Format: date-time */
            generatedAt: string;
            bars: number;
            benchmark: string;
            results: {
                strategyId: string;
                metrics: components["schemas"]["HistoryMetrics"] | null;
            }[];
            provenance: {
                /** @enum {string} */
                model: "close-replay.2";
                /** @enum {string} */
                artifactKind: "typescript-source" | "compiled-js";
                nodeVersion: string;
                simulatorHash: string;
                codeHash: string;
                files: {
                    path: string;
                    sha256: string;
                }[];
                datasetId: string;
                provider: string;
                instrument: string;
                quote: string;
                /** @enum {string} */
                frame: "1d" | "4h" | "1h";
                tick: string;
                feeBps: number;
                slippageBps: number;
                archive: {
                    /** Format: date */
                    first: string;
                    /** Format: date */
                    end: string;
                    sha256: string;
                };
                /** @enum {integer} */
                warmupBars: 22;
                /** @enum {integer} */
                initialUnits: 3;
                /** @enum {integer} */
                positionUnits: 3;
            };
        };
        HistoryResponse: {
            /** @enum {string} */
            status: "failed" | "busy" | "pending";
        } | {
            /** @enum {string} */
            status: "ready";
            report: components["schemas"]["HistoryReport"];
        };
    };
    responses: never;
    parameters: {
        BrokerXCSRFToken: string;
        Brokerresource: "search" | "calendar" | "history" | "quote" | "account";
        Brokerquery: string;
        Brokerpage: string;
        KiteinstrumentId: string;
        Brokerdate: string;
        Brokerminutes: "1" | "5" | "15" | "30" | "60";
        DhaninstrumentId: string;
        Sandboxresource: "search" | "calendar" | "history" | "account";
        AngelinstrumentId: string;
        FyersinstrumentId: string;
        Cryptoresource: "account" | "quote" | "history" | "search";
        CryptoinstrumentId: string;
        Cryptoquery: string;
        Cryptominutes: "1" | "5" | "15" | "30" | "60";
    };
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    getFuturesCatalogue: {
        parameters: {
            query?: {
                /** @description Opt in to underlying classification without changing legacy responses. */
                classification?: "v1";
            };
            header?: never;
            path: {
                mode: "PAPER" | "BACKTEST";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Catalogue"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getFuturesMarketMetadata: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                mode: "PAPER" | "BACKTEST";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Metadata"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    listFuturesResources: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                mode: "PAPER" | "BACKTEST";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Resources"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    submitFuturesBacktest: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Selection"];
            };
        };
        responses: {
            /** @description Authorized synthetic response */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Receipt"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getFuturesResult: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Result"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    cancelFuturesBacktest: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Empty"];
            };
        };
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Status"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    previewFuturesPaper: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Selection"];
            };
        };
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Preview"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    confirmFuturesPaper: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
                "Idempotency-Key": string;
                "If-Match": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Confirm"];
            };
        };
        responses: {
            /** @description Authorized synthetic response */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Receipt"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    setFuturesLifecycle: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
                "Idempotency-Key": string;
                "If-Match": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Lifecycle"];
            };
        };
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Receipt"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getDefaultFuturesPortfolio: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Portfolio"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getFuturesStatus: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                mode: "PAPER" | "BACKTEST";
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Status"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    advanceFuturesEvents: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
                "Idempotency-Key": string;
            };
            path: {
                mode: "PAPER" | "BACKTEST";
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Advance"];
            };
        };
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Status"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getFuturesPortfolio: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                mode: "PAPER" | "BACKTEST";
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Portfolio"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getFuturesFills: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
            };
            header?: never;
            path: {
                mode: "PAPER" | "BACKTEST";
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FillPage"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getFuturesAudit: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
            };
            header?: never;
            path: {
                mode: "PAPER" | "BACKTEST";
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AuditPage"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    listFuturesScenarios: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                mode: "PAPER" | "BACKTEST";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ScenarioPage"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    listBrokerIntegrations: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BrokerCatalogue"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getBrokerConnection: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                provider: "delta-india";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BrokerStatus"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    connectBrokerConnection: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
            };
            path: {
                provider: "delta-india";
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BrokerCommand"];
            };
        };
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BrokerStatus"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    refreshBrokerConnection: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
            };
            path: {
                provider: "delta-india";
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BrokerCommand"];
            };
        };
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BrokerStatus"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    disconnectBrokerConnection: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
            };
            path: {
                provider: "delta-india";
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BrokerCommand"];
            };
        };
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BrokerStatus"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    continuousSnapshot: {
        parameters: {
            query?: {
                /** @description Opt in to multi-market discovery and commands. Omit for strict legacy crypto-only behavior. */
                profile?: "multimarket-v1" | "broker-selection-v1";
            };
            header: {
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BotBoard"] | components["schemas"]["MultiMarketBotBoard"] | components["schemas"]["BrokerBotBoard"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    continuousCommand: {
        parameters: {
            query?: {
                /** @description Opt in to multi-market discovery and commands. Omit for strict legacy crypto-only behavior. */
                profile?: "multimarket-v1" | "broker-selection-v1";
            };
            header: {
                "X-CSRF-Token": string;
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BrokerBotCommand"];
            };
        };
        responses: {
            /** @description Authorized synthetic response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BotReply"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    expertPickBoard: {
        parameters: {
            query?: {
                cursor?: string;
                id?: string;
                category?: string;
                strategyId?: string;
                direction?: string;
                noticeCursor?: string;
                revision?: string;
                status?: string;
                instrumentId?: string;
                timeframe?: string;
                /** @description Requires authorized id and revision. Finalized synthetic HLC only through revision as-of. */
                chart?: "true";
            };
            header: {
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped simulated expert picks */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ExpertPickBoard"];
                };
            };
        };
    };
    expertPickAction: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ExpertPickCommand"];
            };
        };
        responses: {
            /** @description Scoped simulated expert picks */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ExpertPickBoard"];
                };
            };
        };
    };
    getTestnetBrokerStatus: {
        parameters: {
            query?: {
                /** @description Opt in to verified per-position unrealized P&L evidence revision 1. Omit for the strict legacy response shape. */
                positionPnlEvidence?: "v1";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Authorized TESTNET response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestnetBrokerStatus"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    enrollTestnetBroker: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TestnetEnrollRequest"];
            };
        };
        responses: {
            /** @description Authorized TESTNET response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestnetBrokerStatus"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    revealTestnetKeyIdentifier: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Empty"];
            };
        };
        responses: {
            /** @description Authorized TESTNET response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestnetKeyIdentifier"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    refreshTestnetBroker: {
        parameters: {
            query?: {
                /** @description Opt in to verified per-position unrealized P&L evidence revision 1. Omit for the strict legacy response shape. */
                positionPnlEvidence?: "v1";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Empty"];
            };
        };
        responses: {
            /** @description Authorized TESTNET response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestnetBrokerStatus"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    disconnectTestnetBroker: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Empty"];
            };
        };
        responses: {
            /** @description Authorized TESTNET response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestnetBrokerStatus"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getTestnetBotBoard: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Authorized TESTNET response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestnetBotBoard"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postTestnetBotCommand: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TestnetBotCommand"];
            };
        };
        responses: {
            /** @description Authorized TESTNET response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestnetBotReply"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    listTestnetLifecycle: {
        parameters: {
            query?: {
                filter?: "active" | "archived" | "all";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped TESTNET lifecycle */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestnetLifecycle"];
                };
            };
            /** @description Sanitized rejection */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    archiveTestnetBot: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TestnetArchiveRequest"];
            };
        };
        responses: {
            /** @description Scoped TESTNET lifecycle */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestnetRetirementReceipt"];
                };
            };
            /** @description Sanitized rejection */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    deleteUnusedTestnetBot: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TestnetDeleteRequest"];
            };
        };
        responses: {
            /** @description Scoped TESTNET lifecycle */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestnetRetirementReceipt"];
                };
            };
            /** @description Sanitized rejection */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    previewTestnetReconciliation: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TestnetPreviewRequest"];
            };
        };
        responses: {
            /** @description Scoped TESTNET lifecycle */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestnetReconciliationPreview"];
                };
            };
            /** @description Sanitized rejection */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    confirmTestnetReconciliation: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TestnetConfirmRequest"];
            };
        };
        responses: {
            /** @description Scoped TESTNET lifecycle */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestnetRetirementReceipt"];
                };
            };
            /** @description Sanitized rejection */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    discoverTestnetClosures: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TestnetDiscoveryRequest"];
            };
        };
        responses: {
            /** @description Scoped TESTNET lifecycle */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestnetDiscovery"];
                };
            };
            /** @description Sanitized rejection */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    marketPickBoard: {
        parameters: {
            query?: {
                cursor?: string;
                view?: "current" | "history";
                id?: string;
                revision?: number;
            };
            header: {
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Qualified hypothetical Delta India TESTNET observations. Supply id and revision together for entitled publication bars. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MarketPickBoard"];
                };
            };
        };
    };
    getMarketIntelligence: {
        parameters: {
            query: {
                provider: "delta-india";
                environment: "india-testnet";
                symbol: string;
                frame: "1m" | "5m" | "15m" | "30m" | "1h" | "1d";
                /** @description Request independent technical, discovery and analysis reasons. */
                availability?: "v1" | "v2";
            };
            header?: {
                /** @description Only for a user-initiated search with availability=v2 and complete attribution support. Never poll or cache this response. v2 permits native Google citations with unverified publication dates (null); v1 retains strict dated publisher evidence. */
                "X-News-Display"?: "google-search-v1" | "google-search-v2";
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped selected-instrument evidence */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MarketIntelligence"];
                };
            };
            /** @description Missing permission or data rights */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Unsupported selection */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request budget exhausted */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Discovery or evidence unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getIntelligenceCacheHealth: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Cache status and counters */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["IntelligenceCacheHealth"];
                };
            };
            /** @description Missing operations or audit permission */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getMarketScreener: {
        parameters: {
            query?: {
                /** @description Opt in to underlying classification without changing legacy responses. */
                classification?: "v1";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Public TESTNET display quotes */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MarketScreener"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    listBrokerConnections: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped broker response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BrokerDirectory"];
                };
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    beginUpstoxAuthorization: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BrokerConnect"];
            };
        };
        responses: {
            /** @description Scoped broker response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        authorizationUrl: string;
                    };
                };
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    disconnectUpstox: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BrokerConnect"];
            };
        };
        responses: {
            /** @description Local session link removed */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readUpstox: {
        parameters: {
            query: {
                resource: "search" | "calendar" | "history" | "quote" | "account";
                query?: string;
                page?: string;
                instrumentId?: string;
                date?: string;
                minutes?: "1" | "5" | "15" | "30" | "60";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped broker response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BrokerObservation"];
                };
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    connectKite: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["KiteConnect"];
            };
        };
        responses: {
            /** @description Scoped broker response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        authorizationUrl: string;
                    };
                };
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    disconnectKite: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["KiteConnect"];
            };
        };
        responses: {
            /** @description Local session link removed */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readKite: {
        parameters: {
            query: {
                resource: components["parameters"]["Brokerresource"];
                query?: components["parameters"]["Brokerquery"];
                page?: components["parameters"]["Brokerpage"];
                instrumentId?: components["parameters"]["KiteinstrumentId"];
                date?: components["parameters"]["Brokerdate"];
                minutes?: components["parameters"]["Brokerminutes"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped broker response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BrokerObservation"];
                };
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    connectDhan: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DhanConnect"];
            };
        };
        responses: {
            /** @description Verified server-side token linked to this session */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    disconnectDhan: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DhanConnect"];
            };
        };
        responses: {
            /** @description Local session link removed */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readDhan: {
        parameters: {
            query: {
                resource: components["parameters"]["Brokerresource"];
                query?: components["parameters"]["Brokerquery"];
                page?: components["parameters"]["Brokerpage"];
                instrumentId?: components["parameters"]["DhaninstrumentId"];
                date?: components["parameters"]["Brokerdate"];
                minutes?: components["parameters"]["Brokerminutes"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped broker response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BrokerObservation"];
                };
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    renewDhan: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DhanConnect"];
            };
        };
        responses: {
            /** @description Verified server-side token linked to this session */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    connectDhanSandbox: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DhanSandboxConnect"];
            };
        };
        responses: {
            /** @description Verified server-side token linked to this session */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    disconnectDhanSandbox: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DhanSandboxConnect"];
            };
        };
        responses: {
            /** @description Local session link removed */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readDhanSandbox: {
        parameters: {
            query: {
                resource: components["parameters"]["Sandboxresource"];
                query?: components["parameters"]["Brokerquery"];
                page?: components["parameters"]["Brokerpage"];
                instrumentId?: components["parameters"]["DhaninstrumentId"];
                date?: components["parameters"]["Brokerdate"];
                minutes?: components["parameters"]["Brokerminutes"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped broker response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BrokerObservation"];
                };
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    connectAngel: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AngelConnect"];
            };
        };
        responses: {
            /** @description Verified server-side token linked to this session */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readAngel: {
        parameters: {
            query: {
                resource: components["parameters"]["Brokerresource"];
                query?: components["parameters"]["Brokerquery"];
                page?: components["parameters"]["Brokerpage"];
                instrumentId?: components["parameters"]["AngelinstrumentId"];
                date?: components["parameters"]["Brokerdate"];
                minutes?: components["parameters"]["Brokerminutes"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped broker response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BrokerObservation"];
                };
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    disconnectAngel: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AngelConnect"];
            };
        };
        responses: {
            /** @description Local session link removed */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    connectFyers: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["FyersConnect"];
            };
        };
        responses: {
            /** @description Scoped broker response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        authorizationUrl: string;
                    };
                };
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readFyers: {
        parameters: {
            query: {
                resource: components["parameters"]["Brokerresource"];
                query?: components["parameters"]["Brokerquery"];
                page?: components["parameters"]["Brokerpage"];
                instrumentId?: components["parameters"]["FyersinstrumentId"];
                date?: components["parameters"]["Brokerdate"];
                minutes?: components["parameters"]["Brokerminutes"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped broker response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BrokerObservation"];
                };
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    disconnectFyers: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["FyersConnect"];
            };
        };
        responses: {
            /** @description Local session link removed */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    connectBybitTestnet: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BybitTestnetConnect"];
            };
        };
        responses: {
            /** @description Verified server-side token linked to this session */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    disconnectBybitTestnet: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BybitTestnetConnect"];
            };
        };
        responses: {
            /** @description Local session link removed */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readBybitTestnet: {
        parameters: {
            query: {
                resource: components["parameters"]["Cryptoresource"];
                query?: components["parameters"]["Cryptoquery"];
                instrumentId?: components["parameters"]["CryptoinstrumentId"];
                minutes?: components["parameters"]["Cryptominutes"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped broker response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CryptoObservation"];
                };
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    connectBinanceSpotTestnet: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BinanceSpotTestnetConnect"];
            };
        };
        responses: {
            /** @description Verified server-side token linked to this session */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    disconnectBinanceSpotTestnet: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BinanceSpotTestnetConnect"];
            };
        };
        responses: {
            /** @description Local session link removed */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readBinanceSpotTestnet: {
        parameters: {
            query: {
                resource: components["parameters"]["Cryptoresource"];
                query?: components["parameters"]["Cryptoquery"];
                instrumentId?: components["parameters"]["CryptoinstrumentId"];
                minutes?: components["parameters"]["Cryptominutes"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped broker response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CryptoObservation"];
                };
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    connectBinanceUsdmDemo: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BinanceUsdmDemoConnect"];
            };
        };
        responses: {
            /** @description Verified server-side token linked to this session */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    disconnectBinanceUsdmDemo: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BinanceUsdmDemoConnect"];
            };
        };
        responses: {
            /** @description Local session link removed */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readBinanceUsdmDemo: {
        parameters: {
            query: {
                resource: components["parameters"]["Cryptoresource"];
                query?: components["parameters"]["Cryptoquery"];
                instrumentId?: components["parameters"]["CryptoinstrumentId"];
                minutes?: components["parameters"]["Cryptominutes"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped broker response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CryptoObservation"];
                };
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getNotifications: {
        parameters: {
            query?: {
                category?: "broker" | "automation" | "risk" | "execution" | "reconciliation" | "feed" | "picks";
                severity?: "info" | "warning" | "critical";
                cursor?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Current authorized page and unfiltered unread count */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NotificationPage"];
                };
            };
            /** @description Unavailable or denied */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    updateNotifications: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NotificationCommand"];
            };
        };
        responses: {
            /** @description Current authorized page and unfiltered unread count */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NotificationPage"];
                };
            };
            /** @description Unavailable or denied */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    marketPickSettings: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped approved configuration */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MarketPickSettings"];
                };
            };
        };
    };
    updateMarketPickSettings: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MarketPickSettingsCommand"];
            };
        };
        responses: {
            /** @description Scoped approved configuration */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MarketPickSettings"];
                };
            };
        };
    };
    workspaceProfileSettings: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped approved configuration */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WorkspaceProfileSettings"];
                };
            };
        };
    };
    manageWorkspaceProfile: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["WorkspaceProfileCommand"];
            };
        };
        responses: {
            /** @description Scoped approved configuration */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WorkspaceProfileResult"];
                };
            };
        };
    };
    labReplayPicks: {
        parameters: {
            query?: {
                view?: "current" | "history";
                cursor?: string;
            };
            header: {
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped synthetic replay checkpoint */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LabReplayBoard"];
                };
            };
            /** @description Unavailable, denied or replay cursor changed */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    discoverExpertPicks: {
        parameters: {
            query?: {
                view?: "current" | "history";
                strategyId?: "TA-001.futures@1" | "TA-002.futures@1" | "TA-003.futures@1" | "TA-004.futures@1";
                category?: "crypto" | "metals" | "oil" | "equity-index" | "equity";
                direction?: "BUY" | "SELL";
                cursor?: string;
            };
            header: {
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Shared finite synthetic replay projection, independent of broker or wallet */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DiscoveryPickBoard"];
                };
            };
            /** @description Unavailable, denied, invalid filter or changed cursor */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getTestnetPerformance: {
        parameters: {
            query?: {
                /** @description Opt in to current scoped account and independent bot P&L evidence revision 1. Omit for strict legacy response shape. */
                accountPnlEvidence?: "v1";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped TESTNET performance derived from verified snapshot and confirmed fills */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestnetPerformance"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getStrategyBacktests: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description One global synthetic daily snapshot */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StrategyBacktestBoard"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    connectDeltaIndia: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DeltaIndiaConnect"];
            };
        };
        responses: {
            /** @description Verified server-side token linked to this session */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    disconnectDeltaIndia: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DeltaIndiaConnect"];
            };
        };
        responses: {
            /** @description Local session link removed */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readDeltaIndia: {
        parameters: {
            query: {
                resource: "account";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped broker response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DeltaIndiaObservation"];
                };
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    connectGroww: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GrowwConnect"];
            };
        };
        responses: {
            /** @description Verified server-side token linked to this session */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    disconnectGroww: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GrowwConnect"];
            };
        };
        responses: {
            /** @description Local session link removed */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readGroww: {
        parameters: {
            query: {
                resource: "account";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped broker response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GrowwObservation"];
                };
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    connectBreeze: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BreezeConnect"];
            };
        };
        responses: {
            /** @description Verified server-side token linked to this session */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    disconnectBreeze: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BreezeConnect"];
            };
        };
        responses: {
            /** @description Local session link removed */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    readBreeze: {
        parameters: {
            query: {
                resource: "account";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scoped broker response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BreezeObservation"];
                };
            };
            /** @description Permission, validation, rate or broker failure */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    askAstra: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": components["parameters"]["BrokerXCSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AstraQuestion"];
            };
        };
        responses: {
            /** @description Scoped evidence or guidance */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AstraAnswer"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getTradeAstraPicks: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Licensed research board or explicit unavailable state */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TradeAstraPickBoard"];
                };
            };
            /** @description Unavailable, denied or invalid request */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getTestnetResumePreview: {
        parameters: {
            query: {
                id: string;
            };
            header: {
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Authorized TESTNET response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestnetResumePreview"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getTradeAstraIntelligenceHistory: {
        parameters: {
            query: {
                period: "7d" | "30d" | "90d";
                page?: number;
                asOf?: number;
                scopeToken?: string;
                provider?: string;
                environment?: string;
                instrumentKey?: string;
                productRevision?: string;
                timeframe?: "5m" | "15m" | "30m" | "1h" | "1d";
            };
            header: {
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Bounded licensed directional-outcome history or explicit unavailable */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TradeAstraIntelligenceHistory"];
                };
            };
            /** @description Temporarily unavailable or bounded history admission busy. Busy responses include Retry-After and code intelligence_history_busy; retry only after delay. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Invalid, denied or unavailable request */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getTradeAstraSpotBoard: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Explicit source/coverage state and current qualified descriptive observation */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TradeAstraSpotBoard"];
                };
            };
            /** @description Unavailable, denied or invalid request */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getHistoryCatalogue: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Authorized historical research only */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HistoryCatalogue"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
    requestHistoryReplay: {
        parameters: {
            query?: never;
            header: {
                "X-CSRF-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["HistoryWindow"];
            };
        };
        responses: {
            /** @description Authorized historical research only */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HistoryResponse"];
                };
            };
            /** @description Sanitized problem */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Problem"];
                };
            };
        };
    };
}
