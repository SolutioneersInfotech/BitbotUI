import test from "node:test";
import {evidenceClock,evidenceRemaining} from "../client/src/session/astra-evidence-clock.ts";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {createFuturesClient} from "../client/src/api/futures.generated.ts";
import {AstraQuestion,AstraAnswer} from "../client/src/api/futures-validated.generated.js";

const question={mode:"testnet",question:"Which bots need attention?",useAI:false};
const answer={mode:"testnet",source:"testnet",topic:"attention",routing:"local",summary:"Check the journal.",
    rows:[{label:"BTCUSD",value:"Order submission uncertain"}],destination:"automation",observedAt:new Date().toISOString()};
test("Astra contract excludes arbitrary account scopes, tools, raw messages and remote links",()=>{
    assert.ok(AstraQuestion(question));
    for(const fields of [{tenantId:randomUUID()},{mode:"live"},{question:"a".repeat(401)},{action:"start"},{previous:"cancel"}])
        assert.equal(AstraQuestion({...question,...fields}),false);
    assert.ok(AstraAnswer(answer));
    for(const fields of [{source:"live"},{rows:Array(13).fill(answer.rows[0])},{raw:"hidden"},
        {destination:"https://external.invalid"},{rows:[{...answer.rows[0],secret:"hidden"}]}])
        assert.equal(AstraAnswer({...answer,...fields}),false);
});
test("Astra uses the session API and keeps the question out of the URL",async()=>{
    const csrf=randomUUID();
    let calls=0;
    const client=createFuturesClient(async req=>{
        calls++;
        assert.equal(req.url,"https://workspace.invalid/api/v1/copilot/ask");
        assert.equal(req.method,"POST");
        assert.equal(req.headers.get("x-csrf-token"),csrf);
        assert.deepEqual(await req.json(),question);
        return Response.json(answer);
    });
    const result=await client.POST("/copilot/ask",{baseUrl:"https://workspace.invalid/api/v1",
        params:{header:{"X-CSRF-Token":csrf}},body:question});
    assert.deepEqual(result.data,answer);
    assert.equal(calls,1);
});

test("technical questions and results validate bounded timeframes and expiry",()=>{
    const scoped={...question,research:true,frames:["5m","1h","1d"],previous:"technical"};
    assert.equal(AstraQuestion(scoped),true);
    for(const frames of [["1m","1h","1d","5m"],["5m","5m"],["4h"],[]])
        assert.equal(AstraQuestion({...scoped,frames}),false);
    const result={...answer,topic:"technical",subject:"ETHUSD",frames:["1h"],validUntil:Date.now()+30000};
    assert.ok(AstraAnswer(result));
    assert.equal(AstraAnswer({...result,subject:"ETHUSD&symbol=BTCUSD"}),false);
    assert.equal(AstraAnswer({...result,validUntil:-1}),false);
});


test("read-only technical evidence cannot outlive server Date on a reversed or slow clock",()=>{
    const server=Date.parse("2030-01-07T12:00:00Z"), date=new Date(server).toUTCString();
    const until=server+5000, clock=evidenceClock(date,until,10,100,server-60000);
    assert.ok(clock);
    assert.equal(evidenceRemaining(clock,100,server-60000),3910);
    assert.equal(evidenceRemaining(clock,4010,server-60000),0);
    assert.equal(evidenceRemaining(clock,100,server+6000),0);
    assert.equal(evidenceRemaining(clock,9,server-60000),0);
    assert.equal(evidenceRemaining(clock,NaN,server-60000),0);
    assert.equal(evidenceClock(date,until,10,4010,server-60000),null);
    assert.equal(evidenceClock(date,server+1000,10,10,server-60000),null);
    assert.equal(evidenceClock(date,server+1000000,10,100,server-60000),null);
    for(const invalid of [null,"invalid",date.replace(/^Mon/,"Tue"),"2030-01-07T12:00:00Z"])
        assert.equal(evidenceClock(invalid,until,10,100,server-60000),null);
});
