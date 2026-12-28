import test from "node:test";
import assert from "node:assert/strict";
import {quoteDelayed,signedChange} from "../client/src/session/market.ts";

test("quote age is bounded by observation time, including future and invalid clocks",()=>{
    const now=Date.now();
    assert.equal(quoteDelayed(now-59999,now),false);
    for(const at of [now-60000,0,NaN,now+1])assert.ok(quoteDelayed(at,now));
});
test("signed percentage preserves decimal text and missing values",()=>{
    assert.equal(signedChange("0.0000000010"),"+0.0000000010%");
    assert.equal(signedChange("-2.550"),"-2.550%");
    assert.equal(signedChange("0.00"),"0.00%");
    assert.equal(signedChange(null),"—");
});
