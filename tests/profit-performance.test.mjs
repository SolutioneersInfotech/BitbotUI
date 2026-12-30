import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {createFuturesClient} from "../client/src/api/futures.generated.ts";
import {TestnetPerformance} from "../client/src/api/futures-validated.generated.js";
import {futuresApi} from "../client/src/session/futures-api.ts";
import {currentPerformance,botPerformanceAt,performanceReason,openPositionCount,flatAccountPnl,positionSettlementCurrency,qualifiedPositionPnl,commandNeedsPerformance} from "../client/src/session/profit-performance-model.ts";
import {formatDecimal} from "../client/src/components/terminal/financial.ts";
const now=1700000000000,observedAt=new Date(now).toISOString(),id=randomUUID();
const verified={state:"connected",enrolled:true,lastError:null,lastVerifiedAt:observedAt,
    positions:[{productId:"84",symbol:"BTCUSD",size:"1"},{productId:"85",symbol:"ETHUSD",size:"-1"}],pnl:{unrealized:null,currency:null}};
const known=value=>({value,reason:"available"}),unknown=reason=>({value:null,reason});
const value={
    mode:"TESTNET",observedAt,account:{state:"open_positions",byCurrency:[
        {currency:"INR",realizedOpen:known("0"),unrealized:known("-0.000000000000000001")},
        {currency:"USD",realizedOpen:known("12345678901234567890.123456789012345678"),unrealized:unknown("missing_mark")},
    ]},historicalRealized:unknown("historical_account_evidence_unavailable"),
    bots:[{id,revision:"4",currency:"USD",realized:known("-0.05"),unrealized:known("0"),fees:known("0.05")}]
};
test("read-only client uses typed exact deployed contract and rejects contradictory value and reason",async()=>{
    assert.equal(TestnetPerformance(value),true);
    let payload=value,calls=[];
    const client=createFuturesClient(async req=>{calls.push([req.method,new URL(req.url).pathname,req.headers.get("X-CSRF-Token")]);return Response.json(payload);});
    const api=futuresApi({client,options:{baseUrl:"https://workspace.invalid/api/v1",signal:new AbortController().signal},headers:()=>{throw Error("Unexpected mutation");},
        checked:async(send,validate)=>{const result=await send();if(!result.response.ok||!validate(result.data))throw Error("Invalid response");return result.data;}});
    assert.deepEqual(await api.testnetPerformance(),value);
    assert.deepEqual(calls,[["GET","/api/v1/testnet/performance",null]]);
    payload={...value,bots:[{...value.bots[0],realized:{value:null,reason:"available"}}]};
    await assert.rejects(()=>api.testnetPerformance(),/Invalid response/);
    payload={...value,bots:[{...value.bots[0],fees:{value:"0",reason:"missing_evidence"}}]};
    await assert.rejects(()=>api.testnetPerformance(),/Invalid response/);
});
test("only matching current broker cut and noncontradictory currency/identity data are renderable",()=>{
    assert.equal(currentPerformance(verified,value,now),value);
    for(const [acct,data,t] of [
        [null,value,now],[verified,value,now+15000],[verified,value,now-1],
        [{...verified,lastVerifiedAt:new Date(now+100).toISOString()},value,now+101],
        [verified,{...value,observedAt:null},now],
        [verified,{...value,account:{...value.account,state:"unverified_currency"}},now],
        [verified,{...value,account:{...value.account,state:"flat"}},now],
        [verified,{...value,account:{...value.account,byCurrency:[value.account.byCurrency[0],value.account.byCurrency[0]]}},now],
        [verified,{...value,bots:[value.bots[0],value.bots[0]]},now],
    ])assert.equal(currentPerformance(acct,data,t),null);
    assert.equal(formatDecimal(value.account.byCurrency[1].realizedOpen.value," USD"),"12,345,678,901,234,567,890.123456789012345678 USD");
    assert.equal(formatDecimal(value.account.byCurrency[0].unrealized.value," INR"),"-0.000000000000000001 INR");
    assert.equal(formatDecimal("0"," USD"),"0 USD");
    assert.equal(formatDecimal(null),"Unavailable");
    assert.ok(performanceReason.missing_mark.includes("mark"));
});
test("bot values require exact board revision and current nonquarantined lifecycle evidence",()=>{
    const bot={id,revision:"4",instrumentId:"27"};
    const row={...bot,verifiedAt:observedAt,snapshotFresh:true,lifecycle:"stopped",quarantined:false,disposition:null};
    assert.equal(botPerformanceAt(value,bot,[row]),value.bots[0]);
    for(const rows of [[],[{...row,revision:"5"}],[{...row,verifiedAt:new Date(now+1).toISOString()}],[{...row,snapshotFresh:false}],
                       [{...row,quarantined:true}],[{...row,disposition:"manual_close"}],[{...row,lifecycle:"archived"}],[row,row]])
        assert.equal(botPerformanceAt(value,bot,rows),undefined);
    assert.equal(botPerformanceAt(value,{...bot,revision:"5"},[{...row,revision:"5"}]),undefined);
});

test("Command Center shares the scoped read only for verified open inventory missing a usable venue total",()=>{
    const account={positions:[{size:"1"},{size:"-0.00"}],pnl:{currency:null,unrealized:null}};
    assert.equal(openPositionCount(account),1);
    assert.equal(commandNeedsPerformance(account),true);
    assert.equal(commandNeedsPerformance({...account,pnl:{currency:"USD",unrealized:"0"}}),false);
    assert.equal(commandNeedsPerformance({...account,positions:[{size:"0"}]}),false);
    assert.equal(commandNeedsPerformance({...account,positions:[{size:"invalid"}]}),false);
    assert.equal(commandNeedsPerformance(null),false);
});


test("flat P&L rejects contradictory broker totals and position-state evidence",()=>{
    const flat={...verified,positions:[],pnl:{unrealized:null,currency:null}};
    const empty={...value,account:{state:"flat",byCurrency:[]}};
    assert.equal(flatAccountPnl(flat),true);
    assert.equal(flatAccountPnl({...flat,pnl:{unrealized:"-0.00",currency:"USD"}}),true);
    assert.equal(currentPerformance(flat,empty,now),empty);
    assert.equal(currentPerformance(verified,empty,now),null);
    assert.equal(currentPerformance(flat,value,now),null);
    const contradictory={...flat,pnl:{unrealized:"0.01",currency:"USD"}};
    assert.equal(flatAccountPnl(contradictory),false);
    assert.equal(currentPerformance(contradictory,empty,now),null);
    assert.equal(currentPerformance({...flat,positions:[{size:"invalid"}]},empty,now),null);
});

test("qualified position P&L requires unique matching currency and row identities",()=>{
    const position={productId:"84",symbol:"BTCUSD",size:"1",unrealizedPnl:"0.09"};
    const instrument={id:"84",symbol:"BTCUSD",settlementCurrency:"USD"};
    const account={positions:[position],instruments:[instrument]};
    assert.equal(positionSettlementCurrency(account,position),"USD");
    for(const candidate of [
        {...account,instruments:[]}, {...account,instruments:[{...instrument,symbol:"ETHUSD"}]},
        {...account,instruments:[{...instrument,settlementCurrency:"UNVERIFIED USD"}]},
        {...account,instruments:[instrument,instrument]}, {...account,positions:[position,position]},
    ]) assert.equal(positionSettlementCurrency(candidate,position),null);
});


test("legacy and current position rows need independent single-position aggregate proof",()=>{
    const raw={productId:"84",symbol:"BTCUSD",size:"-1",unrealizedPnl:"-12345678901234567890.123456789012345678"};
    const instrument={id:"84",symbol:"BTCUSD",settlementCurrency:"USD"};
    const base={...verified,positions:[raw],instruments:[instrument],pnl:{currency:"USD",unrealized:raw.unrealizedPnl}};
    const display=(account)=>qualifiedPositionPnl(account,account.positions[0],now);
    assert.deepEqual(display(base),{currency:"USD",value:raw.unrealizedPnl});
    assert.equal(formatDecimal(display(base).value," USD"),"-12,345,678,901,234,567,890.123456789012345678 USD");
    const current={...base,positions:[{...raw,unrealizedPnl:null}]};
    assert.deepEqual(display(current),display(base),"one verified aggregate suffices even if the legacy row has no amount");
    const zero={...base,positions:[{...raw,unrealizedPnl:"0.00"}],pnl:{currency:"USD",unrealized:"-0.000"}};
    assert.deepEqual(display(zero),{currency:"USD",value:"-0.000"});
    const normalized={...base,positions:[{...raw,unrealizedPnl:"01.0100"}],pnl:{currency:"USD",unrealized:"1.01"}};
    assert.deepEqual(display(normalized),{currency:"USD",value:"1.01"});
    for(const candidate of [
        {...base,pnl:{currency:null,unrealized:null}}, {...base,pnl:{currency:"INR",unrealized:raw.unrealizedPnl}},
        {...base,pnl:{currency:"USD",unrealized:"0"}}, {...base,pnl:{currency:"USD",unrealized:"NaN"}},
        {...base,positions:[{...raw,size:"0"}]}, {...base,positions:[{...raw,size:"invalid"}]},
        {...base,positions:[raw,{...raw,productId:"85",size:"1"}]}, // filtering cannot hide another open row
        {...base,positions:[raw,{...raw,size:"0",unrealizedPnl:null}]},
        {...base,positions:[raw,{...raw,productId:"85",size:"0",unrealizedPnl:"0.01"}]},
        {...base,instruments:[{...instrument,symbol:"ETHUSD"}]}, {...base,instruments:[instrument,instrument]},
        {...base,state:"error"}, {...base,lastVerifiedAt:new Date(now-15000).toISOString()},
    ])assert.equal(display(candidate),null);
});
