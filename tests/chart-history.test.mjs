import test from "node:test";
import assert from "node:assert/strict";
import {anchoredRange,chartLimit,mergeBars,nearHistoryEdge,validPage} from "../client/src/session/market.ts";

const rows=(start,count)=>Array.from({length:count},(_,i)=>({time:(start+i)*300}));
test("zoom and left pan request history, initial fit and the memory limit do not",()=>{
 assert.equal(nearHistoryEdge(0,159,160),false);
 assert.equal(nearHistoryEdge(-33.75,159,160),true);
 assert.equal(nearHistoryEdge(8,100,160),true);
 assert.equal(nearHistoryEdge(75,159,160),false);
 assert.equal(nearHistoryEdge(-40,chartLimit,chartLimit),false);
});
test("exclusive pages reject ignored cursors, misaligned and out-of-window candles",()=>{
 const before=301*300;
 assert.ok(validPage(rows(141,160),before,300));
 for(const page of [rows(142,160),rows(140,1),[{time:before-2}]]){
  assert.equal(validPage(page,before,300),false);
 }
});
test("prepend keeps the visible candle anchored, including fractional empty margins and gaps",()=>{
 const head=rows(201,160),past=rows(41,159);
 const merged=mergeBars(past,head);
 assert.equal(merged.length,319);
 assert.deepEqual(anchoredRange(head,merged,{from:-55.5,to:158.75}),{from:103.5,to:317.75});
 assert.equal(merged[159].time-merged[158].time,600);
 assert.equal(mergeBars(merged,head),merged);
});
test("polling replaces overlapping head, respects corrections and omissions, and bounds history",()=>{
 const prior=rows(1,chartLimit);
 const recent=rows(chartLimit-155,160);
 recent.splice(5,1);
 const merged=mergeBars(prior,recent);
 assert.equal(merged.length,chartLimit);
 assert.equal(merged.at(-1),recent.at(-1));
 assert.equal(merged.includes(prior[chartLimit-151]),false);
 assert.equal(merged.find(b=>b.time===recent[0].time),recent[0]);
});
