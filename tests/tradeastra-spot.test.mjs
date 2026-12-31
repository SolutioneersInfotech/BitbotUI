import {test} from "node:test";
import assert from "node:assert/strict";
import {TradeAstraSpotBoard} from "../client/src/api/futures-validated.generated.js";
import {coherentSpotBoard,spotReadNow,spotReadTime,spotCurrent} from "../client/src/session/tradeastra-spot-model.ts";
const H=3600000,cut=1800000000000,now=cut+1500;
const instrument={chainId:8453,pool:"0xd0b53d9277642d899df5c87a3966a349a798f224",identity:"917ffcbec0424fe891c81c0430dbf13d0b264bf6ce506256f205ebe6453102f0",base:"WETH",quote:"USDC",basis:"finalized_pool_swap_average",timeframe:"1h",evidence:"finalized-hour-range-sampled-hashes"};
const observation={model:"tradeastra-spot-consensus.1",cut,asOf:now,market:"on-chain-spot",base:"WETH",quote:"USDC",direction:"bullish",votes:{trend:1,momentum:1,channel:0},
 referencePrice:"1123.000000000000000001",confidencePct:null,confidenceReason:"prospective_calibration_required",takeProfit:null,stopLoss:null,levelsReason:"reviewed_spot_cost_and_liquidity_model_required",leverageSuggestion:null,executionAuthority:"NONE",hypothetical:true};
const ready={source:"tradeastra-spot",status:"ready",reason:null,sourceCount:1,instrument,observation,historyAvailable:false,validUntil:cut+H,
 coverage:{completeHours:192,missingHours:0,unscannedHours:0,qualifiedHours:192,requiredHours:192,lastSealedCut:cut,lastIngestionAt:now}};
const unconfigured={...ready,status:"unconfigured",reason:"source_unconfigured",sourceCount:0,instrument:null,observation:null,validUntil:null,
 coverage:{completeHours:0,missingHours:0,unscannedHours:192,qualifiedHours:null,requiredHours:192,lastSealedCut:null,lastIngestionAt:null}};
test("spot source accepts exact contract and truthful unconfigured, warming, degraded, neutral states",()=>{
 for(const b of [ready,{...ready,instrument:{...instrument,evidence:"finalized-hour-range-all-events"}},unconfigured,{...unconfigured,status:"disabled",reason:"feature_disabled"},
  {...ready,status:"warming",reason:"waiting_for_complete_hours",observation:null,validUntil:null,coverage:{...ready.coverage,completeHours:40,missingHours:2,unscannedHours:150,qualifiedHours:null}},
  {...ready,status:"warming",reason:"waiting_for_complete_hours",instrument:{...instrument,evidence:"finalized-hour-range-all-events"},observation:null,validUntil:null,coverage:{...ready.coverage,completeHours:40,missingHours:2,unscannedHours:150,qualifiedHours:null}},
  {...ready,status:"degraded",reason:"minimum_chunk_budget_insufficient",observation:null,validUntil:null},
  {...ready,status:"degraded",reason:"source_capacity_insufficient",instrument:{...instrument,evidence:"finalized-per-swap-block-headers"},observation:null,validUntil:null},
  {...ready,status:"healthy-empty",observation:{...observation,direction:"neutral",votes:{trend:1,momentum:-1,channel:0}}}]){
   assert.equal(TradeAstraSpotBoard(b),true);assert.equal(coherentSpotBoard(b),true);
 }
});
test("spot data rejects invalid units, source identity, status, evidence and impossible coverage",()=>{
 for(const b of [{...ready,instrument:{...instrument,evidence:"verified-every-trade"}},{...ready,instrument:{...instrument,evidence:undefined}},{...ready,instrument:{...instrument,chainId:1}},{...ready,instrument:{...instrument,identity:"a".repeat(64)}},
  {...ready,observation:{...observation,quote:"USD"}},{...ready,observation:{...observation,confidencePct:85}},
  {...ready,observation:{...observation,takeProfit:"1400"}},{...ready,observation:{...observation,leverageSuggestion:10}},
  {...ready,observation:{...observation,referencePrice:"0.00"}},{...ready,observation:{...observation,votes:{trend:1,momentum:-1,channel:0}}},
  {...ready,coverage:{...ready.coverage,unscannedHours:1}},{...ready,coverage:{...ready.coverage,lastSealedCut:null}},
  {...ready,coverage:{...ready.coverage,qualifiedHours:191}},{...ready,validUntil:cut+2*H},
  {...ready,observation:{...observation,asOf:cut-1000}},{...ready,status:"warming"},{...unconfigured,status:"warming"},
  {...ready,historyAvailable:true},{...unconfigured,coverage:{...unconfigured.coverage,lastIngestionAt:now}}])
  assert.equal(coherentSpotBoard(b),false,JSON.stringify(b));
});
test("server Date, full request monotonic age and observation validity fail closed",()=>{
 const date=new Date(now).toUTCString(),serverAt=spotReadTime(ready,date);
 assert.equal(serverAt,cut+2000);
 assert.equal(spotReadTime(ready,null),null);assert.equal(spotReadTime(ready,"invalid"),null);
 assert.equal(spotReadTime(ready,new Date(cut-2000).toUTCString()),null);
 assert.equal(spotReadNow(serverAt,5000,cut-100000),cut+7000);
 assert.equal(spotReadNow(serverAt,0.4,cut-100000),cut+2001);
 assert.equal(spotReadNow(serverAt,60000,now),null);
 assert.equal(spotCurrent(ready,null),null);
 assert.equal(spotCurrent(ready,cut+H),null);
 assert.equal(spotCurrent({...ready,validUntil:now+1},now+1),null);
 assert.equal(spotCurrent(ready,now),ready);
});
