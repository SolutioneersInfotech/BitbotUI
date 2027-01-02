import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {createFuturesClient} from "../client/src/api/futures.generated.ts";
import * as validate from "../client/src/api/futures-validated.generated.js";
import {futuresApi} from "../client/src/session/futures-api.ts";
import {label,badge,canActivate,permitted,lifecycleError,retirementBlock,commandProblemTarget,matchesCommandProblem} from "../client/src/session/retirement-state.ts";
import {deriveTestnetBotDisplay} from "../client/src/session/testnet-state.ts";

const id=randomUUID(),base={id,revision:"3",generation:"2"};
const row={...base,symbol:"BTCUSD",instrumentId:"84",lifecycle:"stopped",quarantined:false,archivedAt:null,
    disposition:null,confirmedLots:"0",reason:"flat",actions:["archive"],snapshotFresh:true,verifiedAt:new Date().toISOString()};
const bot={...row,state:"stopped",activity:[],orders:[],fills:[]};

test("activation requires a matching current lifecycle, independent from account-wide retirement",()=>{
    assert.ok(canActivate(row,bot,true));
    assert.ok(canActivate({...row,reason:"account_busy",actions:[]},bot,true));
    assert.ok(canActivate({...row,lifecycle:"paused",reason:"not_stopped"},{...bot,state:"paused"},true));
    for(const changes of [{quarantined:true},{lifecycle:"archived"},{revision:"4"},{generation:null},{disposition:"manual_close"},
        {reason:"inventory_mismatch"},{confirmedLots:null},{snapshotFresh:false},{verifiedAt:"invalid"}])
        assert.equal(canActivate({...row,...changes},bot,true),false);
    assert.equal(canActivate({...row,lifecycle:"paused",reason:"not_stopped",quarantined:true},{...bot,state:"paused"},true),false);
    assert.deepEqual(permitted(row,false),[]);
    assert.deepEqual(permitted({...row,quarantined:true,actions:["archive","delete","preview"]},true),[]);
    assert.deepEqual(permitted({...row,lifecycle:"archived"},true),[]);
    assert.equal(label({...row,reason:"inventory_mismatch"}),"Reconciliation Required");
    const emergency=deriveTestnetBotDisplay({...bot,state:"emergency_stopped"},"connected");
    assert.match(badge({...row,lifecycle:"emergency_stopped"},emergency),/pending reconciliation/);
});

test("generated lifecycle reads and rejected mutations preserve filters, CSRF, keys and safe diagnostics",async()=>{
    const csrf=randomUUID(),seen=[];
    const client=createFuturesClient(async req=>{
        const url=new URL(req.url);
        if(req.method==="GET"){
            assert.equal(url.search,"?filter=all");
            return Response.json({mode:"TESTNET",items:[row]});
        }
        assert.equal(req.headers.get("X-CSRF-Token"),csrf);
        seen.push([url.pathname,req.headers.get("Idempotency-Key"),await req.json()]);
        return Response.json({code:"manual_order_unverified",message:"sensitive raw text"},{status:409});
    });
    const api=futuresApi({client,headers:()=>({"X-CSRF-Token":csrf}),options:{baseUrl:"https://workspace.invalid/api/v1",signal:new AbortController().signal},
        checked:async(send,valid)=>{const result=await send();assert.ok(result.response.ok&&valid(result.data));return result.data;}});
    assert.deepEqual((await api.testnetLifecycle("all")).items,[row]);
    for(const [method,path,input] of [["Archive","archive",{confirmation:"archive"}],["Delete","delete",{confirmation:"delete"}],
        ["Preview","reconciliation/preview",{orderId:"123"}],["Confirm","reconciliation/confirm",{disposition:"quarantine",confirmation:"quarantine",expiresAt:Date.now()+60000,token:"a".repeat(64)}]]){
        const body={...base,...input},key=randomUUID();
        assert.ok(validate["Testnet"+method+"Request"](body));
        await assert.rejects(api["testnet"+method](body,key),/reduce-only/);
        assert.deepEqual(seen.at(-1),["/api/v1/testnet/bots/"+path,key,body]);
    }
    const discoveryKey=randomUUID();
    await assert.rejects(api.testnetDiscover(base,discoveryKey),/reduce-only/);
    assert.deepEqual(seen.at(-1),["/api/v1/testnet/bots/reconciliation/discover",discoveryKey,base]);
    assert.match(lifecycleError(403),/permissions/);
    assert.doesNotMatch(lifecycleError(409,"sensitive raw text"),/sensitive/);
    assert.equal(validate.TestnetLifecycle({mode:"TESTNET",items:[{...row,actions:["start"]}]}),false);
});

test("retirement reasons preserve server denial, unused-only deletion and stale gates",async()=>{
    const {retirementBlock}=await import("../client/src/session/retirement-state.ts");
    const current={...row,verifiedAt:new Date().toISOString()};
    assert.match(retirementBlock(current,true,"delete"),/unused/);
    assert.equal(retirementBlock({...current,revision:"1",actions:["delete"]},true,"delete"),"");
    assert.match(retirementBlock({...current,reason:"administrative_grant_required",actions:[]},true,"preview"),/administrator/);
    assert.match(retirementBlock({...current,reason:"inventory_mismatch",actions:[]},true,"preview"),/not authorized/);
    assert.match(retirementBlock({...current,verifiedAt:"2000-01-01T00:00:00Z"},true,"archive"),/Refresh/);
    assert.match(retirementBlock(undefined,true,"archive"),/permissions/);
    assert.match(retirementBlock({...current,lifecycle:"running"},true,"archive"),/Stop/);
});

test("emergency stop remains terminal while verified retirement actions are available",()=>{
    const btc={...row,lifecycle:"emergency_stopped",verifiedAt:new Date().toISOString()};
    const nvda={...btc,symbol:"NVDAXUSD",instrumentId:"91",confirmedLots:"-20",reason:"inventory_mismatch",actions:["preview"]};
    for(const [r,action] of [[btc,"archive"],[nvda,"preview"]]){
        assert.deepEqual(permitted(r,true),[action]);
        assert.equal(retirementBlock(r,true,action),"");
        assert.equal(canActivate(r,{...r,state:r.lifecycle},true),false);
        for(const change of [{snapshotFresh:false},{confirmedLots:null},{actions:[]},{reason:"emergency_pending"},{reason:"not_stopped"}])
            assert.deepEqual(permitted({...r,...change},true),[]);
        assert.deepEqual(permitted(r,false),[]);
        assert.match(retirementBlock({...r,reason:"not_stopped"},true,action),/emergency reconciliation/);
    }
    assert.deepEqual(permitted({...nvda,actions:["archive","delete"]},true),[]);
    assert.match(retirementBlock(nvda,true,"archive"),/closure evidence/);
});

test("NVDAXUSD emergency retirement advances from preview to authorized archive after manual closure",()=>{
    const stopped={...bot,symbol:"NVDAXUSD",instrumentId:"91",state:"emergency_stopped"};
    const mismatch={...row,symbol:stopped.symbol,instrumentId:stopped.instrumentId,lifecycle:stopped.state,
        verifiedAt:new Date().toISOString(),confirmedLots:"-20",reason:"inventory_mismatch",actions:["preview"]};
    assert.deepEqual(permitted(mismatch,true),["preview"]);
    assert.deepEqual(permitted({...mismatch,actions:[]},true),[]);
    assert.equal(retirementBlock(mismatch,true,"preview"),"");
    assert.ok(retirementBlock(mismatch,true,"archive"));

    const closed={...mismatch,lifecycle:"reconciled",reason:"manual_close",disposition:"manual_close",actions:["archive"]};
    assert.deepEqual(permitted(closed,true),["archive"]);
    assert.equal(retirementBlock(closed,true,"archive"),"");
    for(const projection of [mismatch,closed]){
        assert.equal(canActivate(projection,stopped,true),false);
        assert.ok(retirementBlock(projection,true,"delete"));
    }
    assert.deepEqual(permitted(closed,false),[]);
    assert.ok(retirementBlock(closed,false,"archive"));
    for(const denied of [{...closed,snapshotFresh:false},{...closed,actions:[]}]){
        assert.deepEqual(permitted(denied,true),[]);
        assert.ok(retirementBlock(denied,true,"archive"));
    }
});

test("automatic closure discovery never promotes suggestions, stale tokens or another bot",async()=>{
 const {discoveredPreview}=await import("../client/src/session/retirement-state.ts");
 const current={...row,confirmedLots:"-20"};
 const result={id,confirmedLots:"-20",disposition:"manual_close",candidates:["123"],truncated:false,
    expiresAt:Date.now()+60000,token:"a".repeat(64)};
 assert.ok(validate.TestnetDiscovery(result));
 assert.equal(discoveredPreview(result,current).token,result.token);
 for(const change of [{id:randomUUID()},{confirmedLots:"-10"},{truncated:true},{token:undefined},
      {candidates:[]},{candidates:["123","234"]},{expiresAt:Date.now()-100},{disposition:"quarantine"}])
    assert.equal(discoveredPreview({...result,...change},current),undefined);
});

test("testnetDiscover accepts signed manual closure and unsigned suggestions only for the requested bot",async()=>{
    const suggestions={id,candidates:["123"],truncated:false};
    const signed={...suggestions,confirmedLots:"-20",disposition:"manual_close",expiresAt:Date.now()+60000,token:"a".repeat(64)};
    let response=signed;
    const client=createFuturesClient(async()=>Response.json(response));
    const api=futuresApi({client,headers:()=>({"X-CSRF-Token":randomUUID()}),
        options:{baseUrl:"https://workspace.invalid/api/v1",signal:new AbortController().signal},
        checked:async(send,valid)=>{
            const result=await send();
            assert.ok(result.response.ok&&valid(result.data));
            return result.data;
        }});
    assert.deepEqual(await api.testnetDiscover(base,randomUUID()),signed);
    response=suggestions;
    assert.deepEqual(await api.testnetDiscover(base,randomUUID()),suggestions);
    response={...signed,id:randomUUID()};
    await assert.rejects(api.testnetDiscover(base,randomUUID()),/Response differs/);
    response={id,disposition:"delete"};
    await assert.rejects(api.testnetArchive({...base,confirmation:"archive"},randomUUID()),/Response differs/);
});

test("retirement during background reads preserves scoped grants and both evidence deadlines",async()=>{
    const {displayableBrokerQuery,isCurrentTestnetBrokerQuery,verifiedSnapshot}=await import("../client/src/session/testnet-state.ts");
    const verifiedAt=new Date().toISOString();
    const broker={state:"connected",enrolled:true,lastError:null,lastVerifiedAt:verifiedAt};
    const btc={...row,verifiedAt,lifecycle:"emergency_stopped"};
    const nvda={...btc,symbol:"NVDAXUSD",reason:"inventory_mismatch",confirmedLots:"-20",actions:["preview"]};
    const doge={...row,verifiedAt,symbol:"DOGEUSD",quarantined:true,lifecycle:"quarantined",
        disposition:"owner_flat_attribution_unknown",reason:"administrative_grant_required",actions:[]};
    for(const fetchStatus of ["idle","fetching","idle","fetching"]){
        const query={fetchStatus,isSuccess:true,isFetchedAfterMount:true,isPlaceholderData:false,isStale:false};
        const current=displayableBrokerQuery(query)&&verifiedSnapshot(broker);
        assert.equal(isCurrentTestnetBrokerQuery(query),fetchStatus==="idle");
        assert.equal(retirementBlock(btc,current,"archive"),"");
        assert.equal(retirementBlock(nvda,current,"preview"),"");
        assert.ok(retirementBlock(nvda,current,"archive"));
        assert.match(retirementBlock(doge,current,"archive"),/administrator.*tenant.*member/);
        assert.match(retirementBlock(doge,current,"preview"),/quarantine/);
        assert.equal(retirementBlock({...doge,reason:"quarantined",actions:["archive"]},current,"archive"),"");
        for(const item of [btc,nvda,doge]){
            assert.ok(retirementBlock(item,current,"delete"));
            assert.deepEqual(permitted({...item,verifiedAt:new Date(Date.now()-15001).toISOString()},current),[]);
            assert.deepEqual(permitted(item,displayableBrokerQuery({...query,isStale:true})),[]);
        }
    }
});

test("DOGEUSD archival needs a fresh matching server decision, never a closing order or restart",async()=>{
 const {verifiedArchive}=await import("../client/src/session/retirement-state.ts");
 const doge={...row,symbol:"DOGEUSD",instrumentId:"92",lifecycle:"quarantined",reason:"quarantined",
   quarantined:true,disposition:"owner_flat_attribution_unknown",confirmedLots:null,verifiedAt:new Date().toISOString()};
 assert.deepEqual(permitted({...doge,actions:["archive","delete","preview"]},true),["archive"]);
 for(const change of [{lifecycle:"stopped"},{lifecycle:"reconciled"},{quarantined:false},{disposition:null}]){
   assert.deepEqual(permitted({...doge,...change},true),[]);
 }
 assert.equal(canActivate(doge,{...bot,instrumentId:"92"},true),false);
 assert.doesNotThrow(()=>verifiedArchive(doge,{...doge}));
 for(const change of [{actions:[]},{id:"other"},{instrumentId:"other"},{revision:"9"},{generation:"9"},{snapshotFresh:false},
  {disposition:null},{quarantined:false},{lifecycle:"archived"},{reason:"invalid_disposition"},
  {reason:"pending_execution"},{reason:"outstanding_orders"},{reason:"account_not_flat"},{reason:"administrative_grant_required"}]){
  assert.throws(()=>verifiedArchive(doge,{...doge,...change}));
 }
 assert.match(retirementBlock({...doge,reason:"outstanding_orders"},true,"archive"),/open orders/);
 assert.match(retirementBlock({...doge,reason:"invalid_disposition"},true,"archive"),/administrator/);
});


test("known peer-inventory refusal is readable and scoped to the submitted card or creation form", async()=>{
    const reason="Reconciliation required: peer_inventory_unverified";
    const code="testnet_reconciliation_required";
    assert.match(lifecycleError(409,code,reason),/Another bot’s inventory/);
    assert.doesNotMatch(lifecycleError(409,code,reason+" private data"),/private data|Another bot/);
    assert.doesNotMatch(lifecycleError(403,code,reason),/Another bot/);
    const target=commandProblemTarget({action:"start",id,revision:"3"});
    assert.equal(matchesCommandProblem(target,{id,revision:"3"}),true);
    assert.equal(matchesCommandProblem(target,{id,revision:"4"}),false);
    assert.equal(matchesCommandProblem(target,{id:randomUUID(),revision:"3"}),false);
    const creation=commandProblemTarget({action:"create"},"BTCUSD");
    assert.deepEqual(creation,{kind:"create",symbol:"BTCUSD"});
    assert.equal(matchesCommandProblem(creation,{id,revision:"3"}),false);
    assert.equal(commandProblemTarget({action:"emergency_stop"}),undefined);
    let posts=0;
    const client=createFuturesClient(async req=>{
        assert.equal(req.method,"POST");posts++;
        return Response.json({code,message:reason},{status:409});
    });
    const api=futuresApi({client,headers:()=>({"X-CSRF-Token":"test-token"}),options:{baseUrl:"https://workspace.invalid/api/v1",signal:new AbortController().signal},checked:async(send,valid)=>{const result=await send();assert.ok(result.response.ok&&valid(result.data));return result.data;}});
    await assert.rejects(api.testnetBotCommand({action:"start",id,revision:"3"},randomUUID()),/Another bot’s inventory/);
    assert.equal(posts,1);
});
