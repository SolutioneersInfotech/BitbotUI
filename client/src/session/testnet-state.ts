import type {components} from "../api/futures.generated.ts";

type Bot = components["schemas"]["TestnetBotReport"];
type BrokerStatus = components["schemas"]["TestnetBrokerStatus"];
type BrokerState = components["schemas"]["TestnetBotBoard"]["brokerState"];

type Command = components["schemas"]["TestnetBotCommand"];

export function testnetCommandIntent(command: Command): string {
    // Use the normalized request sent to the API, independent of property order.
    return JSON.stringify(Object.entries(command).sort(([left], [right]) => left.localeCompare(right)));
}

export const testnetBrokerFreshnessMs = 15_000;

export function testnetBrokerStaleTime(snapshot: BrokerStatus | undefined, receivedAt: number): number {
    const verifiedAt = Date.parse(snapshot?.lastVerifiedAt ?? "");
    if (verifiedAt > receivedAt) return 0;
    return Math.max(0, Math.min(testnetBrokerFreshnessMs, verifiedAt + testnetBrokerFreshnessMs - receivedAt) || 0);
}

export function verifiedSnapshot(status: BrokerStatus | undefined, now = Date.now()): boolean {
    return status?.state === "connected" && status.enrolled && status.lastError === null &&
        testnetBrokerStaleTime(status, now) > 0;
}

type BrokerQuery = {
    isSuccess: boolean;
    isFetchedAfterMount: boolean;
    isStale: boolean;
    fetchStatus: string;
    isPlaceholderData: boolean;
};

// A background read does not invalidate still-current display evidence.
export function displayableBrokerQuery(query: BrokerQuery): boolean {
    return query.isSuccess && query.isFetchedAfterMount && !query.isStale &&
        (query.fetchStatus === "idle" || query.fetchStatus === "fetching") && !query.isPlaceholderData;
}

// Query invalidation requests another read. Only presentation can retain the
// same-scope result during that read, and never past the venue deadline.
export function brokerPresentation(query: BrokerQuery & {data?:BrokerStatus;dataUpdatedAt:number}, now=Date.now()) {
    const visible=query.isSuccess&&query.isFetchedAfterMount&&!query.isPlaceholderData;
    const status=visible?query.data:undefined;
    const verified=verifiedSnapshot(status,now)&&testnetBrokerStaleTime(status,query.dataUpdatedAt)>0;
    return {
        status,
        displayCurrent:verified&&(displayableBrokerQuery(query)||query.fetchStatus==="fetching"),
        retirementCurrent:verified&&displayableBrokerQuery(query),
        actionCurrent:verified&&isCurrentTestnetBrokerQuery(query),
    };
}

export function isCurrentTestnetBrokerQuery(query: BrokerQuery): boolean {
    return query.fetchStatus === "idle" && displayableBrokerQuery(query);
}

type BrokerObservation = {
    snapshot?: BrokerStatus;
    current: boolean;
};

export type DerivedBotStatus =
    | "running"
    | "paused"
    | "disconnected"
    | "reconciliation_pending"
    | "risk_halted"
    | "emergency_stopped"
    | "stopped";

export interface TestnetBotDisplay {
    status: DerivedBotStatus;
    label: string;
    hasOpenPosition: boolean | null;
    positionNote: string;
    evidenceNote: string;
}

export function isTestnetStopReconciled(bot: Bot): boolean {
    const completion = "Bot orders reconciled. No residual account position observed for this instrument.";
    return bot.lastError === completion &&
        bot.activity.some(item => item.event === "emergency_reconciled" && item.detail === completion);
}

export function deriveTestnetBotDisplay(
    bot: Bot,
    brokerState: BrokerState,
    broker?: BrokerObservation,
    now = Date.now(),
): TestnetBotDisplay {
    const err = (bot.lastError ?? "").toLowerCase();
    const recent = bot.activity.slice(-3);
    const recentEvents = recent.map((a) => a.event);
    const hasReconcile =
        err.includes("reconcil") ||
        err.includes("uncertain") ||
        recent.some(({event,detail},index) => {
            // Only a committed recovery supersedes the corresponding old warning.
            if (recentEvents.slice(index+1).includes("margin_rejection_verified") &&
                ((event==="order_uncertain" && detail.includes("(insufficient_margin)")) ||
                 event==="restart_reconcile_paused")) return false;
            return ["order_uncertain", "order_unknown", "intent_blocked", "reconcile_discrepancy", "fill_discrepancy", "restart_reconcile_paused"].includes(event);
        });
    const hasRiskHalt =
        err.includes("loss limit") ||
        err.includes("authorization revoked") ||
        recentEvents.some((e) => e === "risk_halt" || e === "authorization_revoked");

    let status: DerivedBotStatus;
    let label: string;
    if (brokerState === "disconnected") {
        status = "disconnected";
        label = "Disconnected";
    } else if (bot.state === "emergency_stopped") {
        status = "emergency_stopped";
        label = "Emergency stopped";
    } else if (hasReconcile) {
        status = "reconciliation_pending";
        label = "Reconciliation pending";
    } else if (bot.state === "paused" && hasRiskHalt) {
        status = "risk_halted";
        label = "Risk halted";
    } else if (bot.state === "running") {
        status = "running";
        label = "Running";
    } else if (bot.state === "paused") {
        status = "paused";
        label = "Paused";
    } else {
        status = "stopped";
        label = "Stopped";
    }

    const snapshot = broker?.snapshot;
    const observedAt = Date.parse(snapshot?.lastVerifiedAt ?? "");
    const fresh = brokerState === "connected" && broker?.current && snapshot?.state === "connected" && snapshot.enrolled &&
        snapshot.lastError === null && observedAt <= now && now - observedAt < testnetBrokerFreshnessMs;
    let hasOpenPosition: boolean | null = null;
    let positionNote = "Exchange position unverified. A fresh broker snapshot is required.";
    if (fresh && Array.isArray(snapshot.positions)) {
        const positions = snapshot.positions;
        const valid = positions.every(position => position && typeof position.productId === "string" &&
            position.productId.length > 0 && typeof position.size === "string" && /^-?\d+(?:\.\d+)?$/.test(position.size));
        const matching = valid ? positions.filter(position => position.productId === bot.instrumentId) : [];
        if (valid && matching.length <= 1) {
            const position = matching[0];
            hasOpenPosition = Boolean(position && !/^-?0+(?:\.0+)?$/.test(position.size));
            positionNote = hasOpenPosition
                ? `Open exchange position: ${position.size} contracts (${bot.symbol}). Emergency stop does not flatten account exposure.`
                : "Exchange position verified flat (0 open contracts).";
        }
    }

    if (bot.state === "emergency_stopped" && brokerState !== "disconnected") {
        if (!isTestnetStopReconciled(bot)) {
            label = "Emergency stop pending reconciliation";
            if (hasOpenPosition === false) positionNote = "Latest snapshot shows 0 contracts. Emergency stop reconciliation is pending.";
        } else if (hasOpenPosition === false && Array.isArray(snapshot?.orders) &&
            snapshot.orders.every(order => order && typeof order.productId === "string" && order.productId.length > 0 && order.productId !== bot.instrumentId)) {
            label = "Emergency stop reconciled · position flat";
        } else {
            label = "Emergency stop recorded · closure unverified";
        }
    }

    const evidenceNote =
        bot.fills.length > 0 || bot.orders.length > 0
            ? `Confirmed exchange evidence: ${bot.fills.length} fill(s), ${bot.orders.length} open order(s).`
            : "No confirmed exchange orders or fills recorded yet.";

    return { status, label, hasOpenPosition, positionNote, evidenceNote };
}

export function refreshDelay(snapshot: BrokerStatus | undefined, now: number) {
    if (!snapshot?.enrolled || snapshot.state !== "connected" || snapshot.lastError) return null;
    const verified = Date.parse(snapshot.lastVerifiedAt ?? "");
    if (!snapshot.instruments.length || !Number.isFinite(verified) || verified > now) return 0;
    return Math.max(0,verified + testnetBrokerFreshnessMs - now);
}
