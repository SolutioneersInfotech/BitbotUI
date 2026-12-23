import type {components} from "../api/futures.generated.ts";

type Bot = components["schemas"]["TestnetBotReport"];
type BrokerStatus = components["schemas"]["TestnetBrokerStatus"];
type BrokerState = components["schemas"]["TestnetBotBoard"]["brokerState"];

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

export function deriveTestnetBotDisplay(
    bot: Bot,
    brokerState: BrokerState,
    brokerStatus?: BrokerStatus,
): TestnetBotDisplay {
    const err = (bot.lastError ?? "").toLowerCase();
    const recentEvents = bot.activity.slice(-3).map((a) => a.event);
    const hasReconcile =
        err.includes("reconcil") ||
        err.includes("uncertain") ||
        recentEvents.some((e) =>
            ["order_uncertain", "order_unknown", "intent_blocked", "reconcile_discrepancy", "fill_discrepancy", "restart_reconcile_paused"].includes(e),
        );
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

    let hasOpenPosition: boolean | null = null;
    let positionNote = "Exchange position unverified (refresh broker snapshot before assuming flat).";
    if (brokerStatus && brokerStatus.state === "connected") {
        const pos = brokerStatus.positions.find((p) => p.productId === bot.instrumentId);
        const sizeNum = pos ? Number(pos.size) : 0;
        if (pos && Number.isFinite(sizeNum) && sizeNum !== 0) {
            hasOpenPosition = true;
            positionNote = `Open exchange position: ${pos.size} contracts (${bot.symbol}). Stopping a bot does not close open positions; use Emergency stop to flatten.`;
        } else {
            hasOpenPosition = false;
            positionNote = "Exchange position verified flat (0 open contracts).";
        }
    }

    const evidenceNote =
        bot.fills.length > 0 || bot.orders.length > 0
            ? `Confirmed exchange evidence: ${bot.fills.length} fill(s), ${bot.orders.length} open order(s).`
            : "No confirmed exchange orders or fills recorded yet.";

    return { status, label, hasOpenPosition, positionNote, evidenceNote };
}
