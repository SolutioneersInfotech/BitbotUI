import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {Workspace} from "../client/src/session/workspace.ts";
import {MarketPickBoard} from "../client/src/api/futures-validated.generated.js";
import {evidenceTime,health,opportunities,marketFrame,outcome} from "../client/src/session/market-picks-state.ts";

const cut=1800000000000,asOf=cut+3000,step=60000;
const common={scanId:randomUUID(),instrumentKey:"a".repeat(64),strategy:"TA-002.futures@1",timeframe:"1m"};
const scan={...common,cut,health:"ready",fresh:true,until:new Date(cut+10*step).toISOString()};
const pick={...common,pickId:"b".repeat(64),revision:1,origin:"DELTA_INDIA_TESTNET",hypothetical:true,
 symbol:"BTCUSD",productRevision:"c".repeat(64),featureVersion:"TA.std.1",manifestHash:"d".repeat(64),
 cut,publishedAt:asOf,at:asOf,expiresAt:cut+5*step,direction:"BUY",entryRange:{low:"99",high:"101"},
 stop:"95",targets:["105","110","115"],score:{kind:"HEURISTIC",points:75,eligible:true,normalVolatility:false},
 event:"PICK_NEW",status:"ACTIVE",reason:"entry",entered:false,targetsSeen:0,observationHash:null};
const bars=Array.from({length:192},(_,i)=>({opensAt:cut-(192-i)*step,closesAt:cut-(191-i)*step,
 availableAt:asOf,high:"101",low:"99",close:"100.000000000000000001"}));
const board={nextCursor:null,available:true,asOf,scans:[scan],items:[pick],chart:null};
const history={...pick,revision:2,status:"AMBIGUOUS",event:"AMBIGUOUS",reason:"crossed_unconfirmed"};
const session=()=>({tenantId:randomUUID(),userId:randomUUID(),sessionRevision:"1",csrfToken:randomUUID(),
 expiresAt:new Date(Date.now()+60000).toISOString(),permissions:["picks.read","audit.read"]});

test("qualified opportunities age locally, respect expiry and distinguish scanner states",()=>{
 assert.ok(MarketPickBoard(board));
 assert.equal(health(scan,evidenceTime(asOf,asOf-120000,asOf-60000)),"Stale");
 assert.equal(health(scan,cut+step+1999),"Fresh");
 assert.equal(health(scan,cut+step+2000),"Stale");
 for(const [patch,state] of [[{health:"warming",cut:null},"Warming"],[{health:"degraded"},"Degraded"],
  [{fresh:false},"Stale"],[{until:new Date(asOf).toISOString()},"Unavailable"]]){
  const s={...scan,...patch};
  assert.equal(health(s,asOf),state);
  assert.deepEqual(opportunities({...board,scans:[s]},false,asOf),[]);
 }
 assert.deepEqual(opportunities({...board,available:false},false,asOf),[]);
 assert.deepEqual(opportunities({...board,items:[{...pick,expiresAt:asOf}]},false,asOf),[]);
 const higher={...pick,pickId:"e".repeat(64),score:{...pick.score,points:100}};
 assert.deepEqual(opportunities({...board,items:[pick,higher]},false,asOf),[higher,pick]);
 assert.deepEqual(opportunities({...board,items:[history],scans:[{...scan,fresh:false}]},true,asOf),[history]);
 assert.match(outcome(history),/Crossed unconfirmed/);
 assert.match(outcome({...history,reason:"AMBIGUOUS"}),/Ambiguous/);
});

test("chart requires authorized matching identity, cut, HLC and levels",()=>{
 const chart={...pick,bars},data={...board,chart};
 assert.ok(MarketPickBoard(data));
 const frame=marketFrame(data,pick,asOf);
 assert.equal(frame.series[0].close,bars[0].close);
 assert.deepEqual(frame.levels.targets.map(t=>t.price),pick.targets);
 assert.equal(frame.levels.stop,pick.stop);
 assert.equal("open" in frame.series[0],false);
 assert.equal(marketFrame(board,pick,asOf),undefined);
 assert.equal(marketFrame({...data,available:false},pick,asOf),undefined);
 assert.equal(marketFrame(data,pick,Date.parse(scan.until)),undefined);
 for(const patch of [{revision:2},{pickId:"e".repeat(64)},{scanId:randomUUID()},{symbol:"ETHUSD"},
  {manifestHash:"f".repeat(64)},{stop:"94"},{bars:bars.slice(0,-1)},
  {bars:[{...bars[0],availableAt:asOf+1},...bars.slice(1)]},{bars:[{...bars[0],low:"102"},...bars.slice(1)]}])
  assert.equal(marketFrame({...data,chart:{...chart,...patch}},pick,asOf),undefined);
 assert.equal(MarketPickBoard({...data,chart:{...chart,bars:[{...bars[0],open:"100"},...bars.slice(1)]}}),false);
});

test("authenticated history follows the returned cursor and blocks late cross-tenant chart evidence",async t=>{
 let active=session(),release,start,requests=0;
 const waiting=new Promise(resolve=>start=resolve);
 const cursor=asOf+":"+pick.pickId;
 const workspace=new Workspace("https://workspace.invalid",async request=>{
  const url=new URL(request.url);
  if(url.pathname==="/api/v1/session")return Response.json(active);
  requests++;
  assert.equal(url.pathname,"/api/v1/expert-picks/market-data");
  assert.equal(request.headers.get("X-CSRF-Token"),active.csrfToken);
  assert.equal(request.method,"GET");
  if(url.searchParams.has("id")){
   assert.equal(url.searchParams.get("id"),pick.pickId);
   assert.equal(url.searchParams.get("revision"),"1");
   start();
   return new Promise(resolve=>release=()=>resolve(Response.json({...board,chart:{...pick,bars}})));
  }
  if(url.searchParams.get("view")==="current")return Response.json({...board,items:[{...pick,origin:"SIMULATED"}]});
  assert.equal(url.searchParams.get("view"),"history");
  if(requests===1)return Response.json({...board,items:[history],nextCursor:cursor});
  assert.equal(url.searchParams.get("cursor"),cursor);
  return Response.json({...board,items:[]});
 });
 t.after(()=>workspace.dispose());
 await workspace.refresh();
 const first=await workspace.marketPicks({view:"history"});
 assert.equal((await workspace.marketPicks({view:"history",cursor:first.nextCursor})).nextCursor,null);
 await assert.rejects(workspace.marketPicks({view:"current"}),/Invalid workspace response/);
 const key=workspace.viewKey("market-picks");
 workspace.queries.setQueryData([...key,{view:"history"}],first);
 const rejection=assert.rejects(workspace.marketPicks({id:pick.pickId,revision:1}),/Scope changed/);
 await waiting;
 active={...session(),permissions:["audit.read"]};
 await workspace.refresh();
 release();await rejection;
 assert.equal(workspace.queries.getQueriesData({queryKey:key}).length,0);
 await assert.rejects(workspace.marketPicks({view:"current"}),/unavailable/);
 assert.equal(requests,4);
});
