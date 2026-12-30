import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {DiscoveryPickBoard} from "../client/src/api/futures-validated.generated.js";
import {coherentDiscovery,discoveryPageLabel,DISCOVERY_STRATEGIES,DISCOVERY_CATEGORIES} from "../client/src/session/discovery-picks-model.ts";
import {strategyName} from "../client/src/session/strategy-registry.ts";

const fixture=JSON.parse(readFileSync(new URL("./fixtures/discovery-replay.json",import.meta.url),"utf8"));
const digest=createHash("sha256").update(JSON.stringify(fixture)).digest("hex");
const cutoff=(1000+230)*86400000;
const boardFor=(filters={})=>{
 const rows=fixture.filter(p=>(filters.view==="history"?p.status!=="ACTIVE":p.status==="ACTIVE"&&Date.parse(p.expiresAt)>cutoff)&&
  (!filters.strategyId||p.strategyId===filters.strategyId)&&(!filters.category||p.category===filters.category)&&(!filters.direction||p.direction===filters.direction));
 const offset=filters.cursor?Number(filters.cursor.split(":")[1]):0;
 const version=createHash("sha256").update(JSON.stringify([digest,filters.view??"current",filters.strategyId,filters.category,filters.direction])).digest("hex");
 return {source:"synthetic-fixture.1",origin:"SIMULATED",environment:"LAB",replayCut:230,evaluation:"COMPLETE",dataAsOf:new Date(cutoff).toISOString(),
   strategies:DISCOVERY_STRATEGIES.map(id=>({id,label:strategyName(id)})),categories:[...DISCOVERY_CATEGORIES],count:rows.length,
   items:rows.slice(offset,offset+20),nextCursor:offset+20<rows.length?version+":"+(offset+20):null};
};
test("exact pinned producer fixture has eight current and forty historical plans, complete pagination and filters",()=>{
 assert.equal(digest,"5579a4514ae530ad924648d12d6ee618691099b0b0c8183cf3fb2072a900f723");
 const current=boardFor(), h={view:"history"},history=boardFor(h),page2=boardFor({...h,cursor:history.nextCursor});
 assert.deepEqual([current.count,history.count,page2.items.length],[8,40,20]);
 assert.equal(discoveryPageLabel(current),"1–8 of 8 hypothetical plans");
 assert.equal(discoveryPageLabel(page2,history.nextCursor),"21–40 of 40 hypothetical plans");
 for(const [board,filters] of [[current,{}],[history,h],[page2,{...h,cursor:history.nextCursor}]]){
   assert.ok(DiscoveryPickBoard(board));assert.ok(coherentDiscovery(board,filters));
 }
 assert.equal(new Set([...history.items,...page2.items].map(x=>x.pickId)).size,40);
 for(const strategyId of DISCOVERY_STRATEGIES)for(const category of DISCOVERY_CATEGORIES)for(const direction of ["BUY","SELL"]){
  const f={strategyId,category,direction};const b=boardFor(f);
  assert.ok(DiscoveryPickBoard(b));assert.ok(coherentDiscovery(b,f));
 }
});
test("mixed origin, misleading probability or authority, future evidence, wrong filters, invalid pagination fail closed",()=>{
 const board=boardFor(),p=board.items[0];
 for(const patch of [{origin:"DELTA_INDIA_TESTNET"},{previewAuthority:"EXECUTE"},{probability:90},{expectedRoePct:"100"},{leverageSuggestion:10},
  {basis:"real"},{instrumentId:"BTCUSD"},{availableAt:"2026-01-01T00:00:00.000Z"},{status:"EXPIRED"},{expiresAt:board.dataAsOf},
  {effectiveAt:"1973-05-15T23:00:00.000Z"},{strategyId:"grid.futures@1"},{timeframe:"5m"},{targets:[{id:"tp1",price:"bogus",rewardPerRisk:"1"}]},
  {historicalOutcomes:[{kind:"TARGET",quality:"EXECUTED",basis:"fill",observedAt:board.dataAsOf}]},
  {revisions:[{at:"2026-01-01T00:00:00.000Z"}]}])assert.equal(coherentDiscovery({...board,items:[{...p,...patch},...board.items.slice(1)]},{}),false,JSON.stringify(patch));
 for(const patch of [{count:9},{dataAsOf:"2026-01-01T00:00:00.000Z"},{nextCursor:"a".repeat(64)+":20"},{items:[p,p,...board.items.slice(2)]},
  {strategies:[...board.strategies.slice(0,3),{...board.strategies[0],label:"Other"}]}])assert.equal(coherentDiscovery({...board,...patch},{}),false);
 assert.equal(coherentDiscovery(board,{view:"history"}),false);
 assert.equal(coherentDiscovery(board,{strategyId:"TA-001.futures@1"}),false);
 const h={view:"history"},history=boardFor(h),page2=boardFor({...h,cursor:history.nextCursor});
 assert.equal(coherentDiscovery(page2,{...h,cursor:"b".repeat(64)+":21"}),false);
});
