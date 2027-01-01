import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {createFuturesClient} from "../client/src/api/futures.generated.ts";
import {TestnetPerformance} from "../client/src/api/futures-validated.generated.js";
import {futuresApi} from "../client/src/session/futures-api.ts";
import {currentPerformance,qualifiedAccountPerformance,botPerformanceAt,performanceReason,openPositionCount,compatibleFlatAccount,flatAccountPnl,positionSettlementCurrency,qualifiedPositionPnl,commandNeedsPerformance} from "../client/src/session/profit-performance-model.ts";
import {formatDecimal} from "../client/src/components/terminal/financial.ts";
const now=1700000000000,observedAt=new Date(now).toISOString(),id=randomUUID();
const verified={provider:"delta-india",environment:"india-testnet",mode:"TESTNET",state:"connected",enrolled:true,lastError:null,lastVerifiedAt:observedAt,
    positions:[{productId:"84",symbol:"BTCUSD",size:"1"},{productId:"85",symbol:"ETHUSD",size:"-1"}],pnl:{unrealized:null,currency:null}};
const known=value=>({value,reason:"available"}),unknown=reason=>({value:null,reason});
const value={
    mode:"TESTNET",observedAt,accountPnlEvidence:{revision:"verified-account-pnl.1",observedAt},account:{state:"open_positions",byCurrency:[
        {currency:"INR",realizedOpen:known("0"),unrealized:known("-0.000000000000000001")},
        {currency:"USD",realizedOpen:known("12345678901234567890.123456789012345678"),unrealized:unknown("missing_mark")},
    ]},historicalRealized:unknown("historical_account_evidence_unavailable"),
    bots:[{id,revision:"4",currency:"USD",realized:known("-0.05"),unrealized:known("0"),fees:known("0.05"),pnlEvidence:{revision:"verified-bot-pnl.1",observedAt}}]
};
test("read-only client uses typed exact deployed contract and rejects contradictory value and reason",async()=>{
    assert.equal(TestnetPerformance(value),true);
    let payload=value,calls=[];
    const client=createFuturesClient(async req=>{assert.equal(req.headers.get("Accept"),"application/json; history=closed-positions-v1");calls.push([req.method,new URL(req.url).pathname,new URL(req.url).search,req.headers.get("X-CSRF-Token")]);return Response.json(payload);});
    const api=futuresApi({client,options:{baseUrl:"https://workspace.invalid/api/v1",signal:new AbortController().signal},headers:()=>{throw Error("Unexpected mutation");},
        checked:async(send,validate)=>{const result=await send();if(!result.response.ok||!validate(result.data))throw Error("Invalid response");return result.data;}});
    assert.deepEqual(await api.testnetPerformance(),value);
    assert.deepEqual(calls,[["GET","/api/v1/testnet/performance","?accountPnlEvidence=v1",null]]);
    payload={...value,closedPositions:{from:observedAt,observedAt,byCurrency:[{currency:"USD",value:"0",closes:1}]}};
    assert.deepEqual(await api.testnetPerformance(),payload);
    payload={...value,bots:[{...value.bots[0],realized:{value:null,reason:"available"}}]};
    await assert.rejects(()=>api.testnetPerformance(),/Invalid response/);
    payload={...value,bots:[{...value.bots[0],fees:{value:"0",reason:"missing_evidence"}}]};
    await assert.rejects(()=>api.testnetPerformance(),/Invalid response/);
});
test("only matching current broker cut and noncontradictory currency/identity data are renderable",()=>{
    assert.equal(currentPerformance(verified,value,now),value);
    assert.equal(qualifiedAccountPerformance(verified,value,now),value.account);
    for(const [acct,data,t] of [[null,value,now],[verified,value,now+15000],[verified,value,now-1],
        [{...verified,lastVerifiedAt:new Date(now+100).toISOString()},value,now+101],
        [verified,{...value,observedAt:null},now], [verified,{...value,bots:[value.bots[0],value.bots[0]]},now]])
        assert.equal(currentPerformance(acct,data,t),null);
    for(const data of [{...value,accountPnlEvidence:undefined},{...value,accountPnlEvidence:{revision:"unknown",observedAt}},
        {...value,accountPnlEvidence:{revision:"verified-account-pnl.1",observedAt:new Date(now-1).toISOString()}},
        {...value,account:{...value.account,state:"unverified_currency"}},{...value,account:{...value.account,state:"flat"}},
        {...value,account:{...value.account,byCurrency:[value.account.byCurrency[0],value.account.byCurrency[0]]}}]){
        assert.equal(qualifiedAccountPerformance(verified,data,now),null);
        // Independently marked bot journal evidence remains usable when only the account marker is absent.
        assert.equal(currentPerformance(verified,data,now),data);
    }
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
    for(const proof of [undefined,{revision:"verified-bot-pnl.1",observedAt:new Date(now-1).toISOString()},{revision:"unknown",observedAt}]){
        const old={...value,bots:[{...value.bots[0],pnlEvidence:proof}]};assert.equal(botPerformanceAt(old,bot,[row]),undefined);
    }
    assert.equal(botPerformanceAt({...value,accountPnlEvidence:undefined},bot,[row]),value.bots[0]);
});

test("Command Center uses one opt-in read even for a legacy explicit total, and never for stale or missing snapshot",()=>{
    const account={...verified,positions:[{size:"1"},{size:"-0.00"}],pnl:{currency:null,unrealized:null}};
    assert.equal(openPositionCount(account),1);
    assert.equal(commandNeedsPerformance(account,now),true);
    assert.equal(commandNeedsPerformance({...account,pnl:{currency:"USD",unrealized:"0"}},now),true);
    assert.equal(commandNeedsPerformance({...account,positions:[{size:"0"}]},now),true);
    assert.equal(commandNeedsPerformance({...account,positions:[],pnl:{currency:"USD",unrealized:"0"}},now),true);
    assert.equal(commandNeedsPerformance(account,now+15000),false);
    assert.equal(commandNeedsPerformance(null),false);
});

test("flat P&L rejects contradictory broker totals and position-state evidence",()=>{
    const flat={...verified,positions:[],pnl:{unrealized:null,currency:null}};
    const empty={...value,account:{state:"flat",byCurrency:[]}};
    assert.equal(compatibleFlatAccount(flat),true); // compatible, not proven
    assert.equal(flatAccountPnl(flat,0,now),false);
    const explicit={...flat,pnl:{unrealized:"-0.00",currency:"USD"}};
    assert.equal(flatAccountPnl(explicit,0,now),true);
    assert.equal(flatAccountPnl(explicit,0,now+15000),false);
    assert.equal(flatAccountPnl({...flat,pnl:{unrealized:"0",currency:null}},0,now),false);
    assert.equal(flatAccountPnl({...flat,pnl:{unrealized:"0",currency:"UNKNOWN USD"}},0,now),false);
    const usd={currency:"USD",realizedOpen:known("0"),unrealized:known("0")};
    const single={...empty,account:{state:"flat",byCurrency:[usd]}};
    assert.equal(qualifiedAccountPerformance(explicit,single,now),single.account);
    assert.equal(qualifiedAccountPerformance(flat,single,now),null);
    assert.equal(qualifiedAccountPerformance({...flat,pnl:{unrealized:null,currency:"USD"}},single,now),null);
    assert.equal(qualifiedAccountPerformance({...flat,pnl:{unrealized:null,currency:"USD"}},empty,now),null);
    assert.equal(qualifiedAccountPerformance(explicit,empty,now),null);
    assert.equal(qualifiedAccountPerformance(explicit,{...single,account:{...single.account,byCurrency:[{...usd,currency:"INR"}]}},now),null);
    for(const rows of [[{...usd,realizedOpen:unknown("missing_evidence")}],[{...usd,unrealized:known("1")}],[usd,{...usd,currency:"INR"}]])
        assert.equal(qualifiedAccountPerformance(flat,{...single,account:{...single.account,byCurrency:rows}},now),null);
    assert.equal(qualifiedAccountPerformance(flat,empty,now),empty.account);
    assert.equal(qualifiedAccountPerformance(flat,{...empty,accountPnlEvidence:undefined},now),null);
    assert.equal(qualifiedAccountPerformance(explicit,{...single,accountPnlEvidence:undefined},now),null);
    assert.equal(qualifiedAccountPerformance(verified,empty,now),null);
    assert.equal(qualifiedAccountPerformance(flat,value,now),null);
    const contradictory={...flat,pnl:{unrealized:"0.01",currency:"USD"}};
    assert.equal(flatAccountPnl(contradictory,0,now),false);
    assert.equal(qualifiedAccountPerformance(contradictory,empty,now),null);
    assert.equal(qualifiedAccountPerformance({...flat,positions:[{size:"invalid"}]},empty,now),null);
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


test("verified opt-in position evidence is exact per-row, independent of aggregate and other positions",()=>{
    const raw={productId:"84",symbol:"BTCUSD",size:"-1",unrealizedPnl:"-12345678901234567890.123456789012345678"};
    const proof={revision:"verified-position-pnl.1",productId:raw.productId,size:raw.size,amount:raw.unrealizedPnl,currency:"USD",method:"linear_mark",observedAt};
    const position={...raw,unrealizedPnlEvidence:proof},second={productId:"85",symbol:"ETHINR",size:"2",unrealizedPnl:"0",
      unrealizedPnlEvidence:{revision:proof.revision,productId:"85",size:"2",amount:"0",currency:"INR",method:"venue_reported",observedAt}};
    const instrument={id:"84",symbol:"BTCUSD",settlementCurrency:"USD"},other={id:"85",symbol:"ETHINR",settlementCurrency:"INR"};
    const base={...verified,provider:"delta-india",environment:"india-testnet",mode:"TESTNET",positions:[position,second],
        instruments:[instrument,other],pnl:{currency:null,unrealized:null}};
    const display=(account)=>qualifiedPositionPnl(account,account.positions[0],now);
    const expected={currency:"USD",value:raw.unrealizedPnl,method:"linear_mark"};
    assert.deepEqual(display(base),expected);
    assert.deepEqual(qualifiedPositionPnl(base,second,now),{currency:"INR",value:"0",method:"venue_reported"});
    assert.equal(formatDecimal(display(base).value," USD"),"-12,345,678,901,234,567,890.123456789012345678 USD");
    // Old producers ignore the opt-in, and new producers omit contradictory or unsupported proofs.
    // A matching account total must never promote those raw rows, including a sole open position.
    assert.equal(display({...base,positions:[raw],pnl:{currency:"USD",unrealized:raw.unrealizedPnl}}),null);
    assert.equal(display({...base,positions:[{...raw,unrealizedPnl:null}],pnl:{currency:"USD",unrealized:raw.unrealizedPnl}}),null);
    const withProof=fields=>({...base,positions:[{...position,unrealizedPnlEvidence:{...proof,...fields}},second]});
    for(const fields of [{revision:"legacy"},{productId:"85"},{size:"1"},{amount:"0"},{amount:"-01.000"},{amount:"NaN"},{currency:"INR"},
        {currency:"usd"},{method:"unknown"},{observedAt:new Date(now-1).toISOString()},{observedAt:new Date(now+1).toISOString()}])
        assert.equal(display(withProof(fields)),null,JSON.stringify(fields));
    for(const candidate of [
        {...base,positions:[{...position,unrealizedPnl:null},second]},
        {...base,positions:[{...position,size:"0"},second]}, {...base,positions:[{...position,size:"invalid"},second]},
        {...base,positions:[position,{...position,size:"0",unrealizedPnl:null}]},
        {...base,instruments:[{...instrument,symbol:"ETHUSD"},other]}, {...base,instruments:[instrument,instrument,other]},
        {...base,instruments:[{...instrument,settlementCurrency:"INR"},other]},
        {...base,state:"error"},{...base,lastError:"error"},{...base,enrolled:false},
        {...base,provider:"other"},{...base,environment:"india-production"},{...base,mode:"PAPER"},
        {...base,lastVerifiedAt:new Date(now-15000).toISOString()},{...base,lastVerifiedAt:new Date(now+1).toISOString()},
    ])assert.equal(display(candidate),null);
    // An identical-shaped row from another snapshot is not a reference in this account cut.
    assert.equal(qualifiedPositionPnl(base,{...position},now),null);
    const partial={...base,positions:[raw,second]};
    assert.deepEqual(qualifiedPositionPnl(partial,second,now),{currency:"INR",value:"0",method:"venue_reported"});
    assert.equal(qualifiedPositionPnl(base,second,now+15000),null);
});
