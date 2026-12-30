import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {Workspace} from "../client/src/session/workspace.ts";
import {publicPickParameters} from "../client/src/session/picks-api.ts";
import {ExpertPickBoard} from "../client/src/api/futures-validated.generated.js";

const board={items:[],notifications:[],subscribed:false,nextCursor:null,origin:"SIMULATED",
    capabilities:{preview:false,externalDelivery:false},count:0};
const session=()=>({userId:randomUUID(),tenantId:randomUUID(),expiresAt:new Date(Date.now()+60000).toISOString(),
    sessionRevision:"1",csrfToken:randomUUID(),permissions:["account.read","picks.read","notifications.manageOwn"]});
test("picks generated validation rejects missing origin and invalid hypothetical levels",()=>{
    assert.equal(ExpertPickBoard(board),true);
    assert.equal(ExpertPickBoard({...board,origin:"LIVE"}),false);
    assert.equal(ExpertPickBoard({...board,items:[{pickId:randomUUID()}]}),false);
});
test("picks use scoped generated transport, CSRF and drop delayed previous-session responses",async t=>{
    let active=session(),release,started;
    const waiting=new Promise(resolve=>started=resolve);
    let oldSignal;
    const workspace=new Workspace("https://workspace.invalid",async request=>{
        assert.equal(request.credentials,"same-origin");
        assert.equal(request.redirect,"error");
        if(new URL(request.url).pathname==="/api/v1/session")return Response.json(active);
        assert.equal(new URL(request.url).pathname,"/api/v1/expert-picks");
        assert.equal(request.headers.get("X-CSRF-Token"),active.csrfToken);
        oldSignal=request.signal;started();
        return new Promise(resolve=>{release=()=>resolve(Response.json(board));});
    });
    t.after(()=>workspace.dispose());
    await workspace.refresh();
    const promise=workspace.expertPicks();
    const rejected=assert.rejects(promise,/Scope changed/);
    await waiting;
    active=session();
    await workspace.refresh();
    assert.equal(oldSignal.aborted,true);
    release();await rejected;
});
test("copy parameters contains public plan fields and carries no execution authority",()=>{
    const pick={pickId:randomUUID(),revision:"2",instrumentId:"synthetic.gold.1",strategyId:"TA-002.futures@1",
        timeframe:"1d",direction:"BUY",entryRange:{low:"99",high:"101"},stop:"95",
        targets:[{id:"tp1",price:"110",rewardPerRisk:"2"}],expiresAt:"2026-01-01T00:00:00Z",origin:"SIMULATED",
        manifestHash:"a".repeat(64),privateCredential:"must-not-copy"};
    const copied=publicPickParameters(pick);
    assert.equal(copied.authority,"PARAMETERS_ONLY");
    assert.equal("privateCredential" in copied,false);
    assert.deepEqual(copied.entryRange,pick.entryRange);
});
test("explicit pick mutations carry one UUID command identity and current CSRF proof",async t=>{
    const active=session();
    const workspace=new Workspace("https://workspace.invalid",async request=>{
        if(new URL(request.url).pathname==="/api/v1/session")return Response.json(active);
        assert.equal(request.method,"POST");
        assert.match(request.headers.get("Idempotency-Key"),/^[a-f0-9-]{36}$/);
        assert.equal(request.headers.get("X-CSRF-Token"),active.csrfToken);
        assert.deepEqual(await request.json(),{action:"subscribe",enabled:true});
        return Response.json({...board,subscribed:true});
    });
    t.after(()=>workspace.dispose());
    await workspace.refresh();
    assert.equal((await workspace.expertPicks({},{action:"subscribe",enabled:true})).subscribed,true);
});
test("a card alert carries only that pick filter and global preferences explicitly clear it",async t=>{
    const {pickAlertCommand}=await import("../client/src/session/picks-api.ts");
    const active=session(),pickId=randomUUID();
    let commandIndex=0;
    const expected=[{action:"subscribe",enabled:true,filters:{pickId}},{action:"subscribe",enabled:true,filters:{}}];
    const workspace=new Workspace("https://workspace.invalid",async request=>{
        if(new URL(request.url).pathname==="/api/v1/session")return Response.json(active);
        assert.equal(request.headers.get("X-CSRF-Token"),active.csrfToken);
        assert.match(request.headers.get("Idempotency-Key"),/^[a-f0-9-]{36}$/);
        assert.deepEqual(await request.json(),expected[commandIndex++]);
        return Response.json({...board,subscribed:true});
    });
    t.after(()=>workspace.dispose());
    await workspace.refresh();
    await workspace.expertPicks({},pickAlertCommand(pickId));
    await workspace.expertPicks({},pickAlertCommand(null));
    assert.equal(commandIndex,2);
});

test("picks.read grants read without audit and never implies notification writes", async t=>{
    let active={...session(),permissions:["picks.read"]},calls=0;
    const w=new Workspace("https://workspace.invalid",async req=>{
      if(new URL(req.url).pathname==="/api/v1/session")return Response.json(active);
      calls++;assert.equal(req.method,"GET");return Response.json(board);
    });t.after(()=>w.dispose());await w.refresh();assert.equal((await w.expertPicks()).origin,"SIMULATED");
    await assert.rejects(w.expertPicks({},{action:"subscribe",enabled:true}));assert.equal(calls,1);
    active={...session(),permissions:["audit.read"]};await w.refresh();await assert.rejects(w.expertPicks());assert.equal(calls,1);
});
