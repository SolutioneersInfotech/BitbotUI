import assert from "node:assert/strict";
import {test} from "node:test";
import {randomUUID} from "node:crypto";
import {createFuturesClient} from "../client/src/api/futures.generated.ts";
import {futuresApi} from "../client/src/session/futures-api.ts";
import {Portfolio} from "../client/src/api/futures-validated.generated.js";

test("uninitialized futures portfolio is a valid empty state",()=>{
    assert.ok(Portfolio({state:"empty",projection:null,protection:null}));
    assert.equal(Portfolio({state:"empty",projection:{equityUSD:"0"},protection:null}),false);
});

test("futures client preserves CSRF, idempotency and expected mode and ID",async()=>{
    const id=randomUUID(),key=randomUUID();
    let mode="PAPER",responseId=id;
    const client=createFuturesClient(async request=>{
        assert.equal(new URL(request.url).pathname,"/api/v1/futures/paper/bots/"+id+"/lifecycle");
        assert.equal(request.headers.get("x-csrf-token"),"fixture-proof");
        assert.equal(request.headers.get("if-match"),'"2"');
        assert.equal(request.headers.get("idempotency-key"),key);
        assert.deepEqual(await request.json(),{action:"pause"});
        return Response.json({id:responseId,mode,state:"paused"});
    });
    const api=futuresApi({client,options:{baseUrl:"https://example.invalid/api/v1",signal:new AbortController().signal},
        headers:()=>({"X-CSRF-Token":"fixture-proof"}),
        checked:async(send,validate)=>{
            const {response,data}=await send();
            assert.ok(response.ok&&validate(data));
            return data;
        }});
    assert.equal((await api.lifecycle(id,"2","pause",key)).state,"paused");
    mode="BACKTEST";
    await assert.rejects(api.lifecycle(id,"2","pause",key),/scope mismatch/);
    mode="PAPER";
    responseId=randomUUID();
    await assert.rejects(api.lifecycle(id,"2","pause",key),/scope mismatch/);
});

test("broker commands use scoped same-origin paths, CSRF, and strict broker status",async()=>{
    let invalid=false;
    const client=createFuturesClient(async request=>{
        assert.equal(new URL(request.url).pathname,"/api/v1/integrations/delta-india/disconnect");
        assert.equal(request.method,"POST");
        assert.equal(request.headers.get("x-csrf-token"),"fixture-proof");
        assert.deepEqual(await request.json(),{environment:"india-testnet"});
        return Response.json({state:"disconnected",source:"fixture",projection:null,lastObservation:null,
            streamState:invalid?"unverified":"idle"});
    });
    const api=futuresApi({client,options:{baseUrl:"https://example.invalid/api/v1",signal:new AbortController().signal},
        headers:()=>({"X-CSRF-Token":"fixture-proof"}),checked:async(send,validate)=>{
            const {response,data}=await send();
            if(!response.ok||!validate(data))throw Error("invalid projection");
            return data;
        }});
    assert.equal((await api.brokerCommand("delta-india","india-testnet","disconnect")).projection,null);
    invalid=true;
    await assert.rejects(api.brokerCommand("delta-india","india-testnet","disconnect"),/invalid projection/);
});

test("PAPER bot command carries the expected revision and rejects untrusted dashboard responses",async()=>{
    const id=randomUUID(),key=randomUUID();
    const body={action:"pause",revision:"7",id};
    const client=createFuturesClient(async request=>{
        assert.equal(new URL(request.url).pathname,"/api/v1/continuous");
        if(request.method==="GET")return Response.json({mode:"LIVE",items:[]});
        assert.equal(request.headers.get("x-csrf-token"),"fixture-proof");
        assert.equal(request.headers.get("idempotency-key"),key);
        assert.deepEqual(await request.json(),body);
        return Response.json({id});
    });
    const api=futuresApi({client,options:{baseUrl:"https://example.invalid/api/v1",signal:new AbortController().signal},
        headers:()=>({"X-CSRF-Token":"fixture-proof"}),checked:async(send,validate)=>{
            const {response,data}=await send();
            if(!response.ok||!validate(data))throw Error("invalid projection");
            return data;
        }});
    assert.equal((await api.botCommand(body,key)).id,id);
    await assert.rejects(api.botBoard(),/invalid projection/);
});
