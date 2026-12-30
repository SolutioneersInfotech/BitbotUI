import {test} from "node:test";
import assert from "node:assert/strict";
import {TradeAstraPickBoard,TradeAstraPickConfidence} from "../client/src/api/futures-validated.generated.js";
import {coherentConfidence,coherentIntelligence,currentIntelligence,intelligenceNow,intelligenceReadTime} from "../client/src/session/tradeastra-picks-model.ts";

// Test-only deterministic contract fixture, no live provider or user data.
const cut=1800000000000;
const conf={kind:"prospective_net_directional_frequency",samples:30,successes:20,missing:2,ratePct:67,confidencePct:48,intervalPct:[48,81],reason:null};
const unavailable={kind:conf.kind,samples:29,successes:20,missing:0,ratePct:null,confidencePct:null,intervalPct:null,reason:"insufficient_prospective_samples"};
const pick={id:"a".repeat(64),model:"tradeastra-consensus.1",provider:"delta-india",environment:"india-testnet",instrumentKey:"b".repeat(64),productRevision:"c".repeat(64),
 symbol:"BTCUSD",quoteCurrency:"USD",timeframe:"5m",cut,publishedAt:cut+2500,expiresAt:cut+300000,direction:"BUY",
 votes:["TA-001.futures@1","TA-002.futures@1","TA-003.futures@1","TA-004.futures@1"].map((strategy,i)=>({strategy,direction:i<2?"BUY":"NONE",reason:"entry"})),
 entryRange:{low:"99.000000000000000001",high:"101.000000000000000001"},stop:"95",targets:["105","110","115"],
 costPerUnit:"0.000000000000000001",confidence:conf,leverageSuggestion:null,leverageReason:"venue_margin_and_liquidation_model_required",llmValidation:"disabled",hypothetical:true,executionAuthority:"NONE"};
const board={source:"tradeastra",status:"ready",reason:null,sourceCount:1,healthyCount:1,asOf:cut,items:[pick]};
test("actual typed shared board supports qualified and explicit unavailable confidence without a synthetic fallback",()=>{
 assert.ok(TradeAstraPickBoard(board));assert.ok(coherentIntelligence(board));
 assert.ok(TradeAstraPickConfidence(conf)&&coherentConfidence(conf));
 assert.ok(coherentConfidence(unavailable));
 for(const reason of ["licensed_source_required","capacity_configuration_invalid","scanner_disabled"]){
  const b={source:"tradeastra",status:"unavailable",reason,sourceCount:reason==="scanner_disabled"?1:0,healthyCount:0,asOf:null,items:[]};
  assert.ok(TradeAstraPickBoard(b));assert.ok(coherentIntelligence(b));
 }
 for(const b of [{...board,items:[]},{...board,sourceCount:2,status:"degraded",reason:"source_degraded"},
   {...board,items:[],sourceCount:1,healthyCount:0,asOf:null,status:"warming",reason:"source_warming"},
   {...board,items:[{...pick,confidence:unavailable}]}]){
  assert.ok(TradeAstraPickBoard(b));assert.ok(coherentIntelligence(b));
 }
});
test("reject invalid model, conflicting votes, real-trade claim, malformed price/expiry and contradictory evidence",()=>{
 const changed=patch=>({...board,items:[{...pick,...patch}]});
 for(const patch of [{provider:"fixture"},{provider:"unregistered"},{environment:"simulation"},{model:"synthetic"},{executionAuthority:"LIVE"},
  {hypothetical:false},{leverageSuggestion:5},{llmValidation:"enabled"},{votes:[pick.votes[0],pick.votes[0],...pick.votes.slice(2)]},
  {votes:[{...pick.votes[0],direction:"SELL"},...pick.votes.slice(1)]},{stop:"100"},{targets:["101","110","115"]},
  {targets:["105","105","115"]},{entryRange:{low:"101.000000000000000002",high:"101.000000000000000001"}},
  {costPerUnit:"0.1e-3"},{expiresAt:cut+1},{publishedAt:cut-1},{confidence:{...conf,confidencePct:99}},
  {confidence:{...conf,samples:29}},{confidence:{...conf,missing:9}},{confidence:{...conf,successes:31}}]){
  assert.equal(coherentIntelligence(changed(patch)),false,JSON.stringify(patch));
 }
 for(const changedBoard of [{...board,sourceCount:0},{...board,healthyCount:0},{...board,items:[pick,pick],sourceCount:2,healthyCount:2},
  {...board,reason:"source_degraded"},{...board,asOf:cut-1},{...board,status:"warming"},{...board,asOf:null}]){
  assert.equal(coherentIntelligence(changedBoard),false);
 }
 assert.ok(coherentConfidence({...unavailable,samples:30,missing:8,reason:"insufficient_observation_coverage"}));
 assert.equal(coherentConfidence({...unavailable,ratePct:70}),false);
});
test("late server read + slow device clock cannot re-age expired evidence; freshness bound and missing Date fail closed",()=>{
 const firstRead=cut+295000;
 const serverAt=intelligenceReadTime(board,new Date(firstRead).toUTCString());
 assert.equal(serverAt,firstRead+1000);
 const now=intelligenceNow(serverAt,0,cut-600000);
 assert.equal(now,firstRead+1000);
 assert.equal(currentIntelligence(board,now).length,1);
 assert.equal(currentIntelligence(board,intelligenceNow(serverAt,4000,cut-999999)).length,0);
 assert.equal(currentIntelligence(board,pick.expiresAt).length,0);
 assert.equal(intelligenceNow(serverAt,60000,cut-600000),null);
 assert.equal(intelligenceReadTime(board,null),null);
 assert.equal(intelligenceReadTime(board,"invalid"),null);
 assert.equal(intelligenceReadTime(board,new Date(cut).toUTCString()),null);
 assert.deepEqual(currentIntelligence(board,intelligenceNow(null,0,cut-600000)),[]);
});
