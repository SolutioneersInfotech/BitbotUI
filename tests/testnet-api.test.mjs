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
