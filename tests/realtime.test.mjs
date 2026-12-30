import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID as id} from "node:crypto";
import {Workspace} from "../client/src/session/workspace.ts";
import {RiskStream} from "../client/src/session/risk-stream.ts";
import {paperDisplay,needsMarketRead,needsBoardRead,prioritySymbols,overlayQuotes,paperCurrent} from "../client/src/session/delivery.ts";

const origin="https://terminal.invalid";
const scope={mode:"PAPER",tenantId:id(),accountId:id()};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function fixture(t){
 t.mock.timers.enable({apis:["setTimeout","setInterval","Date"],now:Date.now()});
 const expiresAt=new Date(Date.now()+120000).toISOString();
 const session={tenantId:scope.tenantId,userId:id(),sessionRevision:"1",csrfToken:id(),expiresAt,permissions:["account.read","stream.read","audit.read","bot.manage"]};
 const sockets=[],tickets=[];
 const workspace=new Workspace(origin,async request=>{
  if(request.url.endsWith("/session"))return Response.json(session);
  assert.equal(request.url,origin+"/api/v1/ws-tickets");
  assert.equal(request.method,"POST");
  assert.equal(request.headers.get("X-CSRF-Token"),session.csrfToken);
  assert.equal(request.credentials,"same-origin");
  const ticket=id();tickets.push(ticket);
  return Response.json({ticket,expiresAt,path:"/ws/v1"});
 });
 await workspace.refresh();
 const stream=new RiskStream(workspace,origin,(url,protocol)=>{
  assert.equal(url,"wss://terminal.invalid/ws/v1");assert.equal(protocol,"tradeastra.v1");
  const ws={readyState:1,frames:[],send(v){this.frames.push(JSON.parse(v));},
    emit(v){this.onmessage({data:JSON.stringify(v)});},close(){this.readyState=3;}};
  sockets.push(ws);return ws;
 });
 t.after(()=>{stream.dispose();workspace.dispose();});
 stream.delivery.catalogue(["BTCUSD","ETHUSD","XRPUSD"]);
 stream.delivery.requestPaper(true);
 stream.activate(scope);
 async function auth(watches=2){
  await flush();
  const ws=sockets.at(-1);assert.ok(ws);
  ws.onopen();
  assert.deepEqual(ws.frames,[{type:"authenticate",ticket:tickets.at(-1)}]);
  ws.emit({type:"authenticated",expiresAt});
  assert.equal(ws.frames.length,1+watches);
  return ws;
 }
 const ws=await auth();
 return {ws,auth,stream,workspace,sockets,tickets,view:stream.delivery.snapshot};
}
function frame(request,subscriptionId=id(),sequence=1){
 const {topic,requestId}=request;
 return {type:sequence===1?"snapshot.v1":"update.v1",scope,topic,requestId,subscriptionId,sequence,
  eventId:subscriptionId+":"+sequence,observedAt:new Date().toISOString(),
  data:topic==="paper.account"?[]:{connection:"connected",displayOnly:true,source:"DELTA_INDIA_TESTNET",
   quotes:request.symbols.map(symbol=>({symbol,transport:"websocket",price:String(sequence),at:Date.now(),fresh:true}))}};
}
test("single ticket socket, heartbeat, scoped replacements and reset fencing",async t=>{
 const {ws,workspace,view,sockets}=await fixture(t);
 const [,paper,market]=ws.frames;
 ws.emit({type:"ping",nonce:"abc"});assert.deepEqual(ws.frames.at(-1),{type:"pong",nonce:"abc"});
 const first=frame(market);ws.emit(first);ws.emit(frame(paper));
 assert.deepEqual(view().paper.items,[]);
 ws.emit(frame(market,first.subscriptionId,2));
 assert.equal(view().market.quotes[0].price,"2");
 const late=ws.onmessage;workspace.dispose();
 late({data:JSON.stringify(first)});t.mock.timers.tick(40000);
 assert.equal(ws.readyState,3);assert.deepEqual(view(),{});assert.equal(sockets.length,1);
});
test("sequence gap drops state, backs off, obtains fresh ticket and resnapshots",async t=>{
 const {ws,view,auth,tickets}=await fixture(t);
 const request=ws.frames[2],initial=frame(request);
 ws.emit(initial);ws.emit(frame(request,initial.subscriptionId,3));
 assert.deepEqual(view(),{});assert.equal(ws.readyState,3);
 t.mock.timers.tick(199);assert.equal(tickets.length,1);t.mock.timers.tick(1);
 const next=await auth();
 assert.notEqual(tickets[0],tickets[1]);
 assert.notEqual(next.frames[2].requestId,request.requestId);
 next.emit(frame(next.frames[2]));assert.ok(view().market);
 next.onclose({code:1006});assert.deepEqual(view(),{});
});
for(const [key,patch] of Object.entries({
 tenant:{scope:{...scope,tenantId:id()}},account:{scope:{...scope,accountId:id()}},requestId:{requestId:id()},
 subscription:{subscriptionId:id()},invalid:{data:[{state:"running"}]}
}))test("reject "+key+" mismatch",async t=>{
 const {ws,view}=await fixture(t);
 const first=frame(ws.frames[1]);ws.emit(first);
 ws.emit({...frame(ws.frames[1],first.subscriptionId,2),...patch});
 assert.deepEqual(view(),{});assert.equal(ws.readyState,3);
});
test("prioritize eight, debounce and wait for obsolete watch acknowledgement",async t=>{
 const all=Array.from({length:12},(_,i)=>"S"+i);
 assert.deepEqual(prioritySymbols(all,["S11","unknown","S10","S11"]),["S11","S10",...all.slice(0,6)]);
 const {ws,stream,view}=await fixture(t);
 const initial=frame(ws.frames[2]);ws.emit(initial);
 stream.delivery.prioritize(["ETHUSD"]);stream.delivery.prioritize(["XRPUSD"]);
 t.mock.timers.tick(199);assert.equal(ws.frames.length,3);t.mock.timers.tick(1);
 assert.deepEqual(ws.frames.at(-1),{type:"unsubscribe",subscriptionId:initial.subscriptionId});
 assert.equal(view().market,undefined);
 ws.emit({type:"unsubscribed",subscriptionId:initial.subscriptionId});
 assert.deepEqual(ws.frames.at(-1).symbols,["XRPUSD","BTCUSD","ETHUSD"]);
});
test("missing initial snapshot times out and restores fallback",async t=>{
 const {ws,view}=await fixture(t);ws.emit(frame(ws.frames[1]));
 t.mock.timers.tick(11000);assert.equal(ws.readyState,3);assert.deepEqual(view(),{});
});
test("fresh quote overlay preserves statistics and falls back on stale or disconnected feed",()=>{
 const rows=[{symbol:"BTCUSD",price:"12",at:100,volume:null,change:"-1"}];
 const market=frame({topic:"market.tickers",symbols:["BTCUSD"]}).data;
 const now=market.quotes[0].at;
 assert.deepEqual(overlayQuotes(rows,market,now)[0],{...rows[0],price:"1",at:now,transport:"websocket"});
 assert.deepEqual(overlayQuotes(rows,market,now+15000),rows);
 assert.deepEqual(overlayQuotes(rows,{...market,connection:"backoff"},now),rows);
 assert.equal(paperCurrent({at:now},now-1,now+1),true);
 assert.equal(paperCurrent({at:now},now+1,now+2),false);
 assert.equal(paperCurrent({at:now},0,now+10000),false);
 assert.equal(paperCurrent(undefined,0,now),false);
});

test("polling skips only fresh covered projections and never indefinitely suppresses discovery",()=>{
 const now=Date.now(),paper={at:now};
 assert.equal(needsBoardRead(paper,now-4000,now),false);
 assert.equal(needsBoardRead(paper,now-8000,now),true);
 assert.equal(needsBoardRead(undefined,now-4000,now),true);
 const market=frame({topic:"market.tickers",symbols:["BTCUSD"]}).data;
 const rows=market.quotes;
 assert.equal(needsMarketRead(rows,market,now-15000,rows[0].at),false);
 assert.equal(needsMarketRead(rows,market,now-60000,rows[0].at),true);
 assert.equal(needsMarketRead(rows,market,now,rows[0].at+15000),true);
 assert.equal(needsMarketRead([...rows,{symbol:"ETHUSD"}],market,now,rows[0].at),true);
 assert.equal(needsMarketRead(rows,undefined,now,now),true);
});

test("fresh PAPER stream keeps rows visible without extending REST eligibility",()=>{
 const now=30000,restAt=20000,paper={items:[],at:28000};
 assert.deepEqual(paperDisplay(paper,restAt,now),{
  replacement:paper,stale:false,eligibilityStale:true,expiresAt:38000
 });
 assert.equal(needsBoardRead(paper,restAt,now),true);
 assert.equal(paperDisplay(paper,restAt,now-1).expiresAt,now);
});
test("expired PAPER stream falls back to current REST rows",()=>{
 assert.deepEqual(paperDisplay({items:[],at:20000},29000,30000),{
  replacement:undefined,stale:false,eligibilityStale:false,expiresAt:39000
 });
});
test("both PAPER sources stale at the last display deadline",()=>{
 assert.deepEqual(paperDisplay({items:[],at:28000},20000,38000),{
  replacement:undefined,stale:true,eligibilityStale:true,expiresAt:undefined
 });
});

test("malformed JSON renews the ticket and snapshots without reviving old scope",async t=>{
 const {ws,view,auth,tickets,workspace}=await fixture(t);
 const old=frame(ws.frames[2]);
 ws.emit(old);
 const late=ws.onmessage;
 late({data:"{"});
 assert.equal(ws.readyState,3);
 assert.deepEqual(view(),{});
 t.mock.timers.tick(199);assert.equal(tickets.length,1);
 t.mock.timers.tick(1);
 const next=await auth();
 assert.notEqual(tickets[0],tickets[1]);
 assert.deepEqual(next.frames[2].symbols,ws.frames[2].symbols);
 assert.notEqual(next.frames[2].requestId,old.requestId);
 late({data:JSON.stringify(old)});assert.deepEqual(view(),{});
 next.emit(frame(next.frames[1]));next.emit(frame(next.frames[2]));
 assert.ok(view().paper&&view().market);
 next.onmessage({data:"{"});workspace.dispose();
 t.mock.timers.tick(40000);await flush();
 assert.equal(tickets.length,2);assert.deepEqual(view(),{});
});

test("quote clock restores REST at 15 seconds with unchanged payloads and cancels on cleanup",async t=>{
 const {scheduleQuoteExpiry}=await import("../client/src/session/market.ts");
 t.mock.timers.enable({apis:["Date","setTimeout"],now:100000});
 const rows=[{symbol:"BTCUSD",price:"10",at:99000,volume:"42",change:"-1"}];
 const market=frame({topic:"market.tickers",symbols:["BTCUSD"]}).data;
 const render=now=>overlayQuotes(rows,market,now);
 let displayed=render(Date.now());
 const refresh=now=>{displayed=render(now);};
 const cancel=scheduleQuoteExpiry(displayed,Date.now(),()=>assert.fail("obsolete timer"));
 cancel();
 scheduleQuoteExpiry(displayed,Date.now(),refresh);
 t.mock.timers.tick(14999);
 assert.deepEqual(displayed[0],{...rows[0],at:100000,price:"1",transport:"websocket"});
 t.mock.timers.tick(1);
 assert.deepEqual(displayed,rows);
 assert.equal(scheduleQuoteExpiry(displayed,Date.now(),refresh),undefined);
});

test("TESTNET change watches use the current scope and invalidate on gaps",async t=>{
 const {stream,ws,view,workspace}=await fixture(t);
 stream.delivery.requestTestnet(true);
 const request=ws.frames.at(-1);
 assert.equal(request.topic,"testnet.changed");
 const sub=id();
 const event=sequence=>({...frame({...request,topic:"paper.account"},sub,sequence),topic:request.topic,data:"a".repeat(64)});
 ws.emit(event(1));
 assert.equal(view().testnet.digest,"a".repeat(64));
 assert.equal(view().paper,undefined);
 ws.emit(event(3));
 assert.equal(view().testnet,undefined);
 workspace.dispose();
});

test("TESTNET watch rejects cross-account updates",async t=>{
 const {stream,ws,view,workspace}=await fixture(t);
 stream.delivery.requestTestnet(true);
 const request=ws.frames.at(-1);
 ws.emit({...frame({...request,topic:"paper.account"}),topic:request.topic,data:"b".repeat(64),scope:{...scope,accountId:id()}});
 assert.equal(view().testnet,undefined);
 assert.equal(ws.readyState,3);
 workspace.dispose();
});


test("notification digest watches share socket, fence scope/sequence and resubscribe on reconnect",async t=>{
 const {stream,ws,view,workspace,auth,tickets}=await fixture(t);
 stream.delivery.requestNotifications(true);
 const request=ws.frames.at(-1);assert.equal(request.topic,"notifications.changed");
 const sub=id();
 const emit=(target,req,sequence,subscriptionId=sub,digest="a")=>target.emit({...frame({...req,topic:"paper.account"},subscriptionId,sequence),topic:req.topic,data:digest.repeat(64)});
 emit(ws,request,1);assert.equal(view().notifications.digest,"a".repeat(64));assert.equal(view().paper,undefined);
 emit(ws,request,2,sub,"b");assert.equal(view().notifications.digest,"b".repeat(64));
 emit(ws,request,4,sub,"c");assert.equal(view().notifications,undefined);assert.equal(ws.readyState,3);
 t.mock.timers.tick(200);const next=await auth(3);
 assert.notEqual(tickets[0],tickets[1]);
 const replacement=next.frames.find(f=>f.topic==="notifications.changed");
 assert.notEqual(replacement.requestId,request.requestId);
 emit(next,replacement,1,id(),"b");assert.equal(view().notifications.digest,"b".repeat(64));
 const wrong={...frame({...replacement,topic:"paper.account"},id()),topic:replacement.topic,data:"a".repeat(64),scope:{...scope,accountId:id()}};
 next.emit(wrong);assert.equal(view().notifications,undefined);assert.equal(next.readyState,3);
 workspace.dispose();
});
