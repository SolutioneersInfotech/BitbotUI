import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createFuturesClient } from "../client/src/api/futures.generated.ts";
import { futuresApi } from "../client/src/session/futures-api.ts";

const csrf = randomUUID();

test("TESTNET futuresApi methods validate contracts, send CSRF/Idempotency-Key, and reject fabricated payloads", async () => {
    let validStatus = {
        provider: "delta-india",
        environment: "india-testnet",
        mode: "TESTNET",
        state: "connected",
        enrolled: true,
        accountHint: "****1234",
        lastVerifiedAt: new Date().toISOString(),
        lastError: null,
        balances: [{ asset: "USD", balance: "1000", available: "950", blockedMargin: "50" }],
        positions: [],
        orders: [],
        fills: [],
        instruments: [{ id: "27", symbol: "BTCUSD", kind: "perpetual_futures", tick: "0.5", lot: "0.001", settlementCurrency: "USD", markPrice: "95000", maxLeverage: "10" }],
        pnl: { unrealized: null, realized: null, currency: "USD" },
    };
    const seen = [];
    const client = createFuturesClient(async (req) => {
        const u = new URL(req.url, "https://workspace.invalid");
        seen.push({ method: req.method, path: u.pathname, csrf: req.headers.get("X-CSRF-Token"), idemp: req.headers.get("Idempotency-Key") });
        if (u.pathname === "/api/v1/testnet/broker") return Response.json(validStatus);
        if (u.pathname === "/api/v1/testnet/broker/enroll") return Response.json(validStatus);
        if (u.pathname === "/api/v1/testnet/bots" && req.method === "GET") {
            return Response.json({
                mode: "TESTNET",
                brokerState: "connected",
                strategies: [{ id: "TA-001.futures@1", label: "Trend Rider" }],
                frames: ["5m"],
                instruments: validStatus.instruments,
                items: [],
            });
        }
        if (u.pathname === "/api/v1/testnet/bots" && req.method === "POST") {
            return Response.json({
                bot: null,
                board: {
                    mode: "TESTNET",
                    brokerState: "connected",
                    strategies: [{ id: "TA-001.futures@1", label: "Trend Rider" }],
                    frames: ["5m"],
                    instruments: validStatus.instruments,
                    items: [],
                },
            });
        }
        return Response.json({}, { status: 404 });
    });

    const api = futuresApi({
        client,
        options: { baseUrl: "https://workspace.invalid/api/v1", signal: new AbortController().signal },
        headers: () => ({ "X-CSRF-Token": csrf }),
        checked: async (send, check) => {
            const { response, data } = await send();
            if (!response.ok || !check(data)) throw Error("Invalid TESTNET response");
            return data;
        },
    });

    const status = await api.testnetBrokerStatus();
    assert.equal(status.mode, "TESTNET");
    assert.equal(status.state, "connected");

    const enrolled = await api.testnetEnroll({ provider: "delta-india", environment: "india-testnet", apiKey: "key123456", apiSecret: "secret123456" });
    assert.equal(enrolled.accountHint, "****1234");
    assert.equal(seen.at(-1).csrf, csrf);

    const board = await api.testnetBotBoard();
    assert.equal(board.mode, "TESTNET");

    const idemp = randomUUID();
    const reply = await api.testnetBotCommand({ action: "emergency_stop" }, idemp);
    assert.equal(reply.board.mode, "TESTNET");
    assert.equal(seen.at(-1).idemp, idemp);

    validStatus = { invalid: true };
    await assert.rejects(() => api.testnetBrokerStatus());
});

test("deriveTestnetBotDisplay distinguishes all states and communicates open vs flat positions", async () => {
    const { deriveTestnetBotDisplay } = await import("../client/src/session/testnet-state.ts");
    const baseBot = {
        id: randomUUID(),
        revision: "1",
        state: "stopped",
        instrumentId: "27",
        symbol: "BTCUSD",
        strategyId: "TA-001.futures@1",
        frame: "5m",
        positionSize: "1",
        maxPositionSize: "1",
        maxDailyLoss: "100",
        stopLossPct: "2",
        takeProfitPct: "4",
        leverage: "1",
        lastSignal: null,
        lastError: null,
        activity: [],
        orders: [],
        fills: [],
        pnl: { realized: "0", unrealized: null },
    };
    const connected = {
        provider: "delta-india",
        environment: "india-testnet",
        mode: "TESTNET",
        state: "connected",
        enrolled: true,
        accountHint: "****1234",
        lastVerifiedAt: new Date().toISOString(),
        lastError: null,
        balances: [],
        positions: [{ productId: "27", symbol: "BTCUSD", size: "1", entryPrice: "95000", markPrice: "95100", margin: "10", liquidationPrice: null, unrealizedPnl: "0.1" }],
        orders: [],
        fills: [],
        instruments: [],
        pnl: { unrealized: "0.1", realized: null, currency: "USD" },
    };

    assert.equal(deriveTestnetBotDisplay(baseBot, "disconnected").status, "disconnected");
    const stoppedOpen = deriveTestnetBotDisplay(baseBot, "connected", connected);
    assert.equal(stoppedOpen.status, "stopped");
    assert.equal(stoppedOpen.hasOpenPosition, true);
    assert.match(stoppedOpen.positionNote, /Open exchange position: 1 contracts/);

    const flat = { ...connected, positions: [] };
    assert.equal(deriveTestnetBotDisplay({ ...baseBot, state: "running" }, "connected", flat).status, "running");
    assert.equal(deriveTestnetBotDisplay({ ...baseBot, state: "paused" }, "connected", flat).status, "paused");
    assert.equal(deriveTestnetBotDisplay({ ...baseBot, state: "emergency_stopped" }, "connected", flat).status, "emergency_stopped");
    assert.equal(deriveTestnetBotDisplay({ ...baseBot, state: "paused", lastError: "Cumulative daily loss limit breached." }, "connected", flat).status, "risk_halted");
    assert.equal(deriveTestnetBotDisplay({ ...baseBot, state: "paused", lastError: "Order submission uncertain; reconciliation required." }, "connected", flat).status, "reconciliation_pending");
    assert.equal(deriveTestnetBotDisplay({ ...baseBot, state: "stopped" }, "connected", flat).hasOpenPosition, false);
});
