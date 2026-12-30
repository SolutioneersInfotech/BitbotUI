import test from "node:test";
import assert from "node:assert/strict";
import {authorizedFrame} from "../client/src/session/pick-chart-state.ts";
import {ExpertPickBoard} from "../client/src/api/futures-validated.generated.js";
const frame={pickId:"pick",revision:"1",instrumentId:"synthetic",timeframe:"1d",source:"expert-picks.synthetic.1",
    asOf:"1973-01-02T00:00:00.000Z",featureVersion:"TA.std.1",dataHash:"a".repeat(64),
    series:[{closesAt:"1973-01-01T00:00:00.000Z",availableAt:"1973-01-01T00:00:00.000Z",high:"102",low:"99",close:"100.000000000000000001"}],
    levels:{entryRange:{low:"99",high:"101"},stop:"95",targets:[{id:"tp1",price:"110",rewardPerRisk:"2"}]}};
test("chart state rejects mismatched revisions, future bars, empty and invalid prices",()=>{
 assert.equal(authorizedFrame(frame,"pick","1"),frame);
 assert.equal(authorizedFrame(frame,"other","1"),undefined);
 assert.equal(authorizedFrame(frame,"pick","2"),undefined);
 assert.equal(authorizedFrame({...frame,series:[]},"pick","1"),undefined);
 assert.equal(authorizedFrame({...frame,asOf:"1972-01-01"},"pick","1"),undefined);
 assert.equal(authorizedFrame({...frame,series:[{...frame.series[0],close:"NaN"}]},"pick","1"),undefined);
 assert.equal(frame.series[0].close,"100.000000000000000001");
});
test("generated board accepts optional HLC frame and rejects invented fields",()=>{
 const board={items:[],notifications:[],subscribed:false,nextCursor:null,origin:"SIMULATED",capabilities:{preview:false,externalDelivery:false},count:0,chartFrame:frame};
 assert.equal(ExpertPickBoard(board),true);
 assert.equal(ExpertPickBoard({...board,chartFrame:{...frame,series:[{...frame.series[0],open:"100"}]}}),false);
});

test("chart validation rejects invalid timestamps and exact decimal inconsistencies",()=>{
 for(const change of [{asOf:"invalid"},{asOf:"1973-02-30T00:00:00.000Z"},
    {series:[{...frame.series[0],availableAt:"invalid"}]},
    {series:[{...frame.series[0],high:"100.000000000000000000"}]},
    {series:[{...frame.series[0],low:"103"}]},
    {levels:{...frame.levels,entryRange:{low:"102",high:"101"}}}])
    assert.equal(authorizedFrame({...frame,...change},"pick","1"),undefined);
});
test("renderer switching preserves shared immutable frame and viewport",async()=>{
 const {chooseRenderer,initialChartView}=await import("../client/src/session/pick-chart-state.ts");
 const frozen=Object.freeze(structuredClone(frame)),view=initialChartView(frozen);
 assert.equal(chooseRenderer(false,"astra"),"classic");
 assert.equal(chooseRenderer(true,"astra"),"astra");
 assert.equal(chooseRenderer(true,"astra",true),"classic");
 assert.equal(chooseRenderer(true,"classic"),"classic");
 assert.deepEqual(initialChartView(frozen),view);
 assert.equal(authorizedFrame(frozen,"pick","1"),frozen);
});

test("frame identity resets only for a new pick, revision or data hash",async()=>{
 const {frameIdentity}=await import("../client/src/session/pick-chart-state.ts");
 assert.equal(frameIdentity(frame),frameIdentity(structuredClone(frame)));
 for(const patch of [{pickId:"other"},{revision:"2"},{dataHash:"b".repeat(64)}])
    assert.notEqual(frameIdentity(frame),frameIdentity({...frame,...patch}));
});
test("invalid observation selection is repaired without losing the viewport",async()=>{
 const {safeChartView}=await import("../client/src/session/pick-chart-state.ts");
 for(const selected of [-1,1,99,NaN,0.5]){
    const view={from:100,to:200,selected};
    assert.deepEqual(safeChartView(frame,view),{from:100,to:200,selected:0});
 }
 assert.equal(safeChartView(frame,{from:100,to:200,selected:0}).selected,0);
});
