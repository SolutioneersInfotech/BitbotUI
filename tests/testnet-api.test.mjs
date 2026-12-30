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
    let identifier={apiKey:randomUUID()};
    const client = createFuturesClient(async (req) => {
        const u = new URL(req.url, "https://workspace.invalid");
        seen.push({ method: req.method, path: u.pathname, csrf: req.headers.get("X-CSRF-Token"), idemp: req.headers.get("Idempotency-Key"), query:u.search });
        if (u.pathname === "/api/v1/testnet/broker/reveal-key") return Response.json(identifier);
        if (u.pathname === "/api/v1/testnet/broker" || u.pathname === "/api/v1/testnet/broker/refresh") return Response.json(validStatus);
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
    assert.deepEqual(seen,[{method:"GET",path:"/api/v1/testnet/broker",csrf:null,idemp:null,query:"?positionPnlEvidence=v1"}]);
    // A rollback producer ignores the parameter and returns the legacy status.
    // No extra fetch, unsupported-version retry, or refresh replay follows.
    assert.deepEqual(await api.testnetRefresh(),status);
    assert.deepEqual(seen.at(-1),{method:"POST",path:"/api/v1/testnet/broker/refresh",csrf,idemp:null,query:"?positionPnlEvidence=v1"});
    assert.equal(seen.length,2);
    const position={productId:"27",symbol:"BTCUSD",size:"1",entryPrice:"95000",markPrice:"95100",margin:"10",liquidationPrice:null,unrealizedPnl:"0.1"};
    const evidence={revision:"verified-position-pnl.1",productId:"27",size:"1",amount:"0.1",currency:"USD",method:"linear_mark",observedAt:validStatus.lastVerifiedAt};
    validStatus={...validStatus,positions:[{...position,unrealizedPnlEvidence:evidence}]};
    assert.deepEqual((await api.testnetBrokerStatus()).positions[0].unrealizedPnlEvidence,evidence);
    assert.equal(seen.length,3);
    validStatus.positions[0].unrealizedPnlEvidence={...evidence,method:"approximation"};
    await assert.rejects(()=>api.testnetBrokerStatus(),/Invalid TESTNET response/);
    assert.equal(seen.length,4,"no fallback GET for rejected proof shape");
    validStatus.positions=[position];

    const enrolled = await api.testnetEnroll({ provider: "delta-india", environment: "india-testnet", apiKey: "key123456", apiSecret: "secret123456" });
    assert.equal(enrolled.accountHint, "****1234");
    assert.equal(seen.at(-1).query,"");
    assert.equal(seen.at(-1).csrf, csrf);

    assert.deepEqual(await api.testnetRevealKey(),identifier);
    assert.deepEqual(seen.at(-1),{method:"POST",path:"/api/v1/testnet/broker/reveal-key",csrf,idemp:null,query:""});
    identifier={...identifier,apiSecret:randomUUID()};
    await assert.rejects(()=>api.testnetRevealKey());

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
    const observation = snapshot => ({snapshot, current:true});
    const stoppedOpen = deriveTestnetBotDisplay(baseBot, "connected", observation(connected));
    assert.equal(stoppedOpen.status, "stopped");
    assert.equal(stoppedOpen.hasOpenPosition, true);
    assert.match(stoppedOpen.positionNote, /Open exchange position: 1 contracts/);

    const flat = { ...connected, positions: [] };
    assert.equal(deriveTestnetBotDisplay({ ...baseBot, state: "running" }, "connected", observation(flat)).status, "running");
    assert.equal(deriveTestnetBotDisplay({ ...baseBot, state: "paused" }, "connected", observation(flat)).status, "paused");
    assert.equal(deriveTestnetBotDisplay({ ...baseBot, state: "emergency_stopped" }, "connected", observation(flat)).status, "emergency_stopped");
    assert.equal(deriveTestnetBotDisplay({ ...baseBot, state: "paused", lastError: "Cumulative daily loss limit breached." }, "connected", observation(flat)).status, "risk_halted");
    assert.equal(deriveTestnetBotDisplay({ ...baseBot, state: "paused", lastError: "Order submission uncertain; reconciliation required." }, "connected", observation(flat)).status, "reconciliation_pending");
    assert.equal(deriveTestnetBotDisplay({ ...baseBot, state: "stopped" }, "connected", observation(flat)).hasOpenPosition, false);

    const { QueryClient, QueryObserver } = await import("@tanstack/react-query");
    const { isCurrentTestnetBrokerQuery, testnetBrokerStaleTime } = await import("../client/src/session/testnet-state.ts");
    const queryClient = new QueryClient();
    let fail = false;
    const queryKey = ["testnet-broker"];
    queryClient.setQueryData(queryKey, flat);
    const observer = new QueryObserver(queryClient,{
        queryKey,retry:false,refetchOnMount:"always",
        staleTime:query => testnetBrokerStaleTime(query.state.data,query.state.dataUpdatedAt),
        queryFn:async()=>{if(fail)throw Error("broker offline");return flat;},
    });
    assert.equal(isCurrentTestnetBrokerQuery(observer.getCurrentResult()),false,"cache on mount");
    const unsubscribe = observer.subscribe(()=>{});
    try {
        assert.equal(isCurrentTestnetBrokerQuery(await observer.refetch()),true);
        fail = true;
        const failed = await observer.refetch();
        assert.deepEqual(failed.data,flat,"React Query retains the previous flat snapshot");
        const display = deriveTestnetBotDisplay(baseBot,"connected",{
            snapshot:failed.data,current:isCurrentTestnetBrokerQuery(failed),
        });
        assert.equal(display.hasOpenPosition,null);
        assert.match(display.positionNote,/unverified/);
    } finally {
        unsubscribe();
        queryClient.clear();
    }

    // Refetch failure, pending refresh, and cache on remount all use current=false.
    for (const snapshot of [flat, connected]) {
        const display = deriveTestnetBotDisplay(baseBot,"connected",{snapshot,current:false});
        assert.equal(display.hasOpenPosition,null);
        assert.match(display.positionNote,/unverified/);
    }
    for (const lastVerifiedAt of [null,"invalid",new Date(Date.now()-16_000).toISOString(),new Date(Date.now()+60_000).toISOString()]) {
        assert.equal(deriveTestnetBotDisplay(baseBot,"connected",observation({...flat,lastVerifiedAt})).hasOpenPosition,null);
    }
    for (const positions of [null,[null],[{...connected.positions[0],size:""}],
        [{...connected.positions[0],size:"NaN"}],[connected.positions[0],connected.positions[0]]]) {
        assert.equal(deriveTestnetBotDisplay(baseBot,"connected",observation({...flat,positions})).hasOpenPosition,null);
    }

    const stopped = {...baseBot,state:"emergency_stopped"};
    assert.match(deriveTestnetBotDisplay(stopped,"connected",observation(flat)).label,/pending/);
    const note = "Bot orders reconciled. No residual account position observed for this instrument.";
    const reconciled = {...stopped,lastError:note,activity:[{event:"emergency_reconciled",detail:note,at:flat.lastVerifiedAt}]};
    assert.match(deriveTestnetBotDisplay(reconciled,"connected",observation(flat)).label,/reconciled · position flat/);
    assert.match(deriveTestnetBotDisplay(reconciled,"connected",{snapshot:flat,current:false}).label,/closure unverified/);
    assert.match(deriveTestnetBotDisplay(reconciled,"connected",observation({...flat,orders:[{productId:"27"}]})).label,/closure unverified/);

});

test("create intent covers every submitted bot field and reuses an identical retry key", async () => {
    const {testnetCommandIntent} = await import("../client/src/session/testnet-state.ts");
    const payload = {action:"create",instrumentId:"27",strategyId:"TA-001.futures@1",frame:"5m",
        positionSize:"1",maxPositionSize:"2",maxDailyLoss:"100",stopLossPct:"2",takeProfitPct:"4",leverage:"1"};
    const intent = testnetCommandIntent(payload);
    const retryKey = randomUUID();
    const keys = new Map([[intent,retryKey]]);
    assert.equal(keys.get(testnetCommandIntent(Object.fromEntries(Object.entries(payload).reverse()))),retryKey);
    for (const [field, value] of Object.entries(payload)) {
        if (field !== "action") assert.notEqual(testnetCommandIntent({...payload,[field]:value+"x"}),intent,field);
    }
    const {leverage,...withoutLeverage} = payload;
    assert.notEqual(testnetCommandIntent(withoutLeverage),intent);
});

test("renewal follows venue verification time even without bots and stops on failure",async()=>{
 const {refreshDelay}=await import("../client/src/session/testnet-state.ts");
 const s={enrolled:true,state:"connected",lastVerifiedAt:new Date(10000).toISOString(),instruments:[{id:"84"}]};
 assert.equal(refreshDelay(s,23000),2000);
 assert.equal(refreshDelay(s,25000),0);
 assert.equal(refreshDelay({...s,instruments:[]},11000),0);
 assert.equal(refreshDelay({...s,state:"error"},30000),null);
 assert.equal(refreshDelay({...s,enrolled:false},30000),null);
});

test("BTCUSD margin rejection recovery supersedes only the historical warning, preserving open exposure",async()=>{
    const {deriveTestnetBotDisplay}=await import("../client/src/session/testnet-state.ts");
    const warning={event:"order_uncertain",detail:"Order submission uncertain/rejected (insufficient_margin); reconciliation required."};
    const recovered={event:"margin_rejection_verified",detail:"Entry rejected by Delta TESTNET (insufficient_margin)."};
    const display=(activity,lastError=recovered.detail)=>deriveTestnetBotDisplay({
        instrumentId:"84",symbol:"BTCUSD",state:"running",activity,lastError,orders:[],fills:[{size:"10",side:"sell"}]},
        "connected",{current:true,snapshot:{state:"connected",enrolled:true,lastVerifiedAt:new Date().toISOString(),
        lastError:null,orders:[],positions:[{productId:"84",size:"-10",symbol:"BTCUSD"}]}});
    assert.equal(display([warning],warning.detail).status,"reconciliation_pending");
    const result=display([warning,recovered]);
    assert.equal(result.status,"running");
    assert.match(result.positionNote,/-10 contracts/);
    assert.equal(display([recovered,warning]).status,"reconciliation_pending");
    assert.equal(display([{event:"order_unknown"},recovered]).status,"reconciliation_pending");
    assert.equal(display([warning,recovered],warning.detail).status,"reconciliation_pending");
});
