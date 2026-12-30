import assert from "node:assert/strict";
import {test} from "node:test";
import {lookbacks,periodStart,validDailyBoard,selectedEvidence,strategyEvidence,decimalSign,boardRefreshInterval} from "../client/src/session/strategy-backtests-model.ts";

const cut="2026-12-30T00:00:00.000Z", strategyId="TA-001.futures@1", hash="a".repeat(64);
const otherIds=["TA-002.futures@1","TA-003.futures@1","TA-004.futures@1","grid.futures@1","donchian.futures@1","bands.futures@1"];
const paperMissing=strategyId=>({mode:"PAPER",strategyId,status:"unavailable",netPct:null,drawdownPct:null,fills:null,reason:"unsupported_strategy_mode"});
const testnetReady=strategyId=>({mode:"TESTNET",strategyId,status:"ready",netPct:"0.00",drawdownPct:"0.00",fills:0,reason:null});
const fixture=()=>({
 source:{kind:"synthetic-lab",label:"Synthetic LAB scenario",instrument:"LAB-USD",frame:"1d",version:"strategy-lab.1",feeBpsPerSide:8,positionUnits:3},
 status:"ready",cut,lastSuccess:"2026-12-30T00:01:00.000Z",nextRefresh:"2026-12-31T00:00:00.000Z",modelHash:hash,
 marketHistory:{available:false,reason:"historical_source_rights_required"},
 periods:lookbacks.map(({id})=>{
  const start=new Date(periodStart(id,cut)).toISOString();
  return {id,start,end:cut,bars:(Date.parse(cut)-Date.parse(start))/86400000,warmupBars:22,dataHash:hash,results:[
   testnetReady(strategyId),paperMissing(strategyId),...otherIds.map(testnetReady),...otherIds.slice(0,3).map(paperMissing),
  ]};
 }),
});
test("seven calendar lookbacks clamp month-end and leap-day boundaries",()=>{
 assert.deepEqual(lookbacks.map(x=>x.label),["15 days","1 month","3 months","6 months","1 year","3 years","5 years"]);
 const feb="2024-02-29T00:00:00.000Z",march="2024-03-31T00:00:00.000Z";
 assert.equal(new Date(periodStart("1m",march)).toISOString(),feb);
 assert.equal(new Date(periodStart("1y",feb)).toISOString(),"2023-02-28T00:00:00.000Z");
 assert.equal(new Date(periodStart("15d",march)).toISOString(),"2024-03-16T00:00:00.000Z");
 assert.equal(new Date(periodStart("5y",feb)).toISOString(),"2019-02-28T00:00:00.000Z");
});
test("scope by selected lookback, mode AND exact strategy revision; zero is real",()=>{
 const board=fixture();
 assert.equal(validDailyBoard(board),true);
 const period=selectedEvidence({kind:"board",board,refreshing:false},"5y");
 assert.equal(period.id,"5y");
 assert.equal(strategyEvidence(period,"TESTNET",strategyId).netPct,"0.00");
 assert.equal(strategyEvidence(period,"PAPER",strategyId).reason,"unsupported_strategy_mode");
 assert.equal(strategyEvidence(period,"TESTNET","TA-001.futures@2"),undefined);
 assert.equal(selectedEvidence({kind:"denied"},"5y"),undefined);
 assert.equal(decimalSign("-0.00"),0);
 assert.equal(decimalSign("0.00"),0);
 assert.equal(decimalSign("0.0000000000001"),1);
 assert.equal(decimalSign("-0.0000000000001"),-1);
 assert.equal(decimalSign("0/0"),undefined);
});
test("reject mismatched cut, window, duration, duplicate periods/results, malformed financial claims",()=>{
 const mutations=[
  b=>b.periods[0].end=b.periods[1].start,
  b=>b.periods[0].start=b.periods[1].start,
  b=>b.periods[0].bars-=1,
  b=>b.periods[0].dataHash=null,
  b=>b.periods[0].results.push(b.periods[0].results[0]),
  b=>b.periods[0].results.pop(),
  b=>b.periods[0].results[2]=paperMissing("grid.futures@1"),
  b=>b.periods[0].id=b.periods[1].id,
  b=>b.periods[0].results[0].netPct=null,
  b=>b.periods[0].results[0].drawdownPct="-1",
  b=>b.periods[0].results[0].drawdownPct="100.01",
  b=>b.periods[0].results[0].netPct="-100.01",
  b=>b.periods[0].results[0].fills=17,
  b=>Object.assign(b.periods[0].results[0],{status:"unavailable",netPct:null,drawdownPct:null,fills:null,reason:"unsupported_strategy_mode"}),
  b=>b.periods[0].results[0].fills=-1,
  b=>b.periods[0].results[1].netPct="0.00",
  b=>b.modelHash=null,
  b=>b.periods=[],
 ];
 for(const mutate of mutations){const board=fixture();mutate(board);assert.equal(validDailyBoard(board),false);}
 const missing=fixture();Object.assign(missing.periods[0],{dataHash:null,bars:3});
 missing.periods[0].results=missing.periods[0].results.map(r=>r.mode==="TESTNET"?{...r,status:"unavailable",netPct:null,drawdownPct:null,fills:null,reason:"insufficient_history"}:r);
 assert.equal(validDailyBoard(missing),true);
});
test("warming, disabled and prior stale cuts are distinct; refresh cadence bounded",()=>{
 const board=fixture(),now=Date.parse(cut);
 assert.equal(boardRefreshInterval(board,now),86_400_000);
 assert.equal(boardRefreshInterval({...board,nextRefresh:cut},now),60_000);
 assert.equal(boardRefreshInterval({...board,status:"stale"},now),300_000);
 assert.equal(validDailyBoard({...board,status:"stale"}),true);
 for(const status of ["warming","disabled"]){
  const empty={...board,status,cut:null,lastSuccess:null,modelHash:null,periods:[]};
  assert.equal(validDailyBoard(empty),true);
  assert.equal(selectedEvidence({kind:"board",board:empty,refreshing:false},"1m"),undefined);
 }
 assert.equal(boardRefreshInterval({...board,status:"disabled"},now),false);
});
