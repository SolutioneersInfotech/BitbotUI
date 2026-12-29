// Generated from Predator futures-v1 OpenAPI. Edit the specification and regenerate.
import createClient, {type ClientOptions} from "openapi-fetch";
export const futuresContractVersion = "1.0.0" as const;
export const futuresContractDigest = "e6c8f1c1c35c59bdb49937cfb66726544bb72a1bee0abaad91331522c05f3a3f" as const;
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
        /** @description Authorized display only. Times are epoch milliseconds except ISO publishedAt. News classifications are model estimates, null when unassessed. News and technical evidence cached up to 900 seconds, bounded by rights expiry and the technical candle cut. asOf is response time. observedAt preserves source timing. Search requires publisher corroboration. source identifies discovery and analyzedBy identifies assessment provider/model. score is an impact-first ranking heuristic, not a probability. */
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
        TestnetEnrollRequest: {
            /** @enum {string} */
            provider: "delta-india";
            /** @enum {string} */
            environment: "india-testnet";
            apiKey: string;
            apiSecret: string;
            accountId?: string;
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
            action: "start" | "pause" | "resume" | "stop";
            /** Format: uuid */
            id: string;
            revision: string;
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
            };
            availability?: {
                /** @enum {unknown} */
                technical: null | "permission_denied" | "missing_configuration" | "unsupported_instrument" | "budget_exhausted" | "insufficient_candles" | "upstream_failure" | "no_evidence";
                /** @enum {unknown} */
                news: null | "permission_denied" | "missing_configuration" | "unsupported_instrument" | "budget_exhausted" | "insufficient_candles" | "upstream_failure" | "no_evidence";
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
    };
    responses: never;
    parameters: never;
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
    refreshTestnetBroker: {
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
                availability?: "v1";
            };
            header?: never;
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
}
