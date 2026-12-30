import test from "node:test";
import assert from "node:assert/strict";
import {TradeAstraIntelligenceHistory} from "../client/src/api/futures-validated.generated.js";
import {coherentHistory,historyServerTime,historyFresh,joinHistory,historySeries,historyTotals} from "../client/src/session/tradeastra-history-model.ts";
const day=86400000, now=Date.UTC(2026,11,30,12), stamp=new Date(now).toUTCString(),token="c".repeat(64);
const zero={success:0,failure:0,missing:0};const source={provider:"delta-india",environment:"india-testnet",timeframe:"5m",instrumentKey:"a".repeat(64),productRevision:"b".repeat(64),model:"tradeastra-consensus.1",horizonBars:5};
function make(period="90d",page=0,pin=now){const n=Number(period.slice(0,-1)),anchor=Math.floor(pin/day)*day,start=anchor-(Math.min(n,(page+1)*30)-1)*day,end=page===0?pin+1:anchor-(page*30-1)*day;return {source:"tradeastra",status:"ready",reason:null,period,page,asOf:pin,windowStart:start,windowEnd:end,nextPage:(page+1)*30<n?page+1:null,scopeToken:token,sourceCount:1,series:[{...source,days:Array.from({length:Math.ceil((end-start)/day)},(_,i)=>({dateUtc:new Date(start+i*day).toISOString().slice(0,10),partial:start+(i+1)*day>end,buy:{...zero},sell:{...zero}}))}]};}
function request(period,page){return {period,page,...(page?{asOf:now,scopeToken:token}:{})};}
const read=board=>({board,serverAt:now+1000,monotonicAt:0});
test("exact UTC windows, licensed scope, counts and page metadata",()=>{
 for(const [period,page] of [["7d",0],["30d",0],["90d",0],["90d",1],["90d",2]]){const b=make(period,page);assert.ok(TradeAstraIntelligenceHistory(b));assert.ok(coherentHistory(b,request(period,page)));assert.equal(b.series[0].days.at(-1).partial,page===0);}
 const mutations=[b=>b.sourceCount++,b=>b.windowEnd++,b=>b.scopeToken=null,b=>b.series[0].days.pop(),b=>b.series[0].days[0].partial=true,b=>b.series[0].days[0].dateUtc="2026-10-01",b=>b.series[0].days[0].buy={success:2000,failure:1,missing:0},b=>b.series[0].environment="simulation",b=>b.nextPage=2,b=>b.series.push(b.series[0])];
 for(const mutate of mutations){const b=make();mutate(b);assert.equal(coherentHistory(b,request("90d",0)),false);}
 const denied={...make(),status:"unavailable",reason:"licensed_source_required",sourceCount:0,series:[],scopeToken:null,nextPage:null};assert.ok(coherentHistory(denied,request("90d",0)));assert.equal(coherentHistory({...denied,scopeToken:token},request("90d",0)),false);
 const raw={...make(),rawPrices:[1]};assert.equal(TradeAstraIntelligenceHistory(raw),false);
});
test("three pinned slices combine only stable exact source sets with no overlaps, preserving counts",()=>{
 let first=make(),second=make("90d",1),third=make("90d",2);
 first.series[0].days[0].buy.success=2;second.series[0].days[0].sell.failure=3;third.series[0].days[0].sell.missing=4;
 const a=joinHistory(undefined,read(first));assert.ok(a);assert.equal(joinHistory(a,read({...second,scopeToken:"d".repeat(64)})),null);
 assert.equal(joinHistory(a,read({...second,windowEnd:second.windowEnd+1})),null);assert.equal(joinHistory(a,read(third)),null);
 assert.equal(joinHistory(a,read({...second,series:[{...second.series[0],productRevision:"e".repeat(64)}]})),null);
 const b=joinHistory(a,read(second)),c=joinHistory(b,read(third));assert.ok(c);const full=historySeries(c);
 assert.equal(full[0].days.length,90);assert.equal(new Set(full[0].days.map(d=>d.dateUtc)).size,90);assert.equal(full[0].days[0].partial,false);
 assert.deepEqual(historyTotals(full,"both"),{success:2,failure:3,missing:4});assert.deepEqual(historyTotals(full,"buy"),{success:2,failure:0,missing:0});
 assert.deepEqual(historyTotals(full,"sell"),{success:0,failure:3,missing:4});
});
test("server Date and monotonic elapsed prevent stale rights or five-minute token resurrection",()=>{
 const b=make(),verified=historyServerTime(b,stamp);assert.equal(verified,now+1000);
 for(const bad of [null,"invalid",stamp.replace(/^Wed/,"Thu"),new Date(now-2000).toUTCString()])assert.equal(historyServerTime(b,bad),null);
 const r=read(b);assert.ok(historyFresh(r,59000,now-600000));assert.equal(historyFresh(r,60000,now-600000),false);assert.equal(historyFresh(r,-1,now),false);
 assert.equal(historyFresh(r,1000,now+70000),false);assert.equal(historyFresh({...r,serverAt:now+299000},1000,now-600000),false);
 assert.equal(historyServerTime({...b,asOf:now-302000},stamp),null);
});
