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
