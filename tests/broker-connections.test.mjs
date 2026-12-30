import assert from "node:assert/strict";
import test from "node:test";
import {randomUUID} from "node:crypto";
import {Workspace} from "../client/src/session/workspace.ts";
import {connected,adapter,supports,oauthDestination,matchesRead,dormantSavedCredentials,readError} from "../client/src/session/broker-read.ts";
import {resolveSelection} from "../client/src/session/workspace-selection.ts";

const origin="https://terminal.invalid";
const session={userId:randomUUID(),tenantId:randomUUID(),sessionRevision:"1",csrfToken:randomUUID(),
 permissions:["catalog.read","account.read"],expiresAt:new Date(Date.now()+180000).toISOString()};
const profile=(provider,environment=provider+"-read")=>{
 const production=environment.endsWith("-read"),sandbox=environment==="dhan-sandbox";
 return {provider,environment,mode:production?"READ_ONLY":"SANDBOX",access:production?"production-read":sandbox?"sandbox":"testnet",
   label:provider,markets:["NSE"],instruments:[],restriction:"read",synthetic:false,execution:false,
   connection:"connected",expiresAt:Date.now()+100000,authentication:production?"access-token":"sandbox-token",
   enabled:["balances","search","history",...sandbox?[]:["quotes"]],documented:["balances"]};
};
const upstox=profile("upstox"),sandbox=profile("dhan","dhan-sandbox"),spot=profile("binance","binance-spot-testnet");
const demo=profile("binance","binance-usdm-demo");
const q={resource:"quote",instrumentId:"BTCUSDT"};
const ticker={resource:"quote",provider:"binance",environment:spot.environment,stream:false,freshness:"fresh",observedAt:Date.now(),
 data:{price:"123456789.00000000001",symbol:"BTCUSDT",basis:"window-close"}};
const signal=()=>new AbortController().signal;
async function workspace(t,handle){
 const w=new Workspace(origin,async req=>{
  const url=new URL(req.url);
  if(url.pathname==="/api/v1/session")return Response.json(session);
  assert.equal(url.origin,origin);assert.equal(req.redirect,"error");assert.equal(req.credentials,"same-origin");
  return handle(req,url);
 });
 t.after(()=>w.dispose());await w.refresh();return w;
}
test("directory adapters reject unknown or execution profiles and preserve separate Binance environments",()=>{
 const items=[upstox,sandbox,spot,demo,profile("angel"),profile("fyers"),profile("dhan"),profile("kite"),profile("bybit","bybit-testnet")];
 assert.equal(new Set(items.map(p=>adapter(p).route)).size,9);
 for(const item of [{...upstox,execution:true},{...spot,provider:"other"},{...spot,environment:"LIVE"},{...spot,access:"production-read"}])
  assert.equal(adapter(item),undefined);
 assert.equal(supports(sandbox,"quote"),false);
 assert.ok(!connected({...spot,expiresAt:Date.now()}));
 assert.ok(!connected({...spot,connection:"disconnected"}));
});
test("read selection waits for eligible connections and never takes over an existing workspace",()=>{
 const choose=(prior,items,saved)=>resolveSelection(prior,saved,undefined,{state:"disconnected",enrolled:false,mode:"TESTNET",environment:"india-testnet",provider:"delta-india"},
   {bots:true,research:false,testnet:true},items).active;
 const paper=choose(undefined,[]);
 assert.equal(choose(paper,[spot]).mode,"paper");
 const selected=choose(undefined,[spot,demo],"read:"+demo.environment);
 assert.equal(selected.profile,demo);
 assert.equal(choose(undefined,[spot]).profile,spot);
 assert.equal(choose(selected,undefined).profile,undefined);
 assert.equal(choose(selected,[spot]).mode,"paper");
});
test("scoped directory, CSRF, redirect restrictions and disconnect use published routes",async t=>{
 const target="https://api.upstox.com/v2/login/authorization/dialog?state=one&redirect_uri="+encodeURIComponent(origin+"/api/v1/broker-connections/upstox/callback");
 let destination=target;
 const w=await workspace(t,async(req,url)=>{
  if(url.pathname==="/api/v1/broker-connections")return Response.json({items:[upstox,spot]});
  assert.equal(req.method,"POST");assert.equal(req.headers.get("X-CSRF-Token"),session.csrfToken);
  assert.deepEqual(await req.json(),{environment:upstox.environment});
  if(url.pathname.endsWith("/upstox/disconnect"))return new Response(null,{status:204});
  assert.ok(url.pathname.endsWith("/upstox/connect"));return Response.json({authorizationUrl:destination});
 });
 assert.equal((await w.brokerDirectory(signal())).items.length,2);
 assert.equal(await w.brokerCommand(upstox,"connect"),target);
 assert.equal(await w.brokerCommand(upstox,"disconnect"),undefined);
 for(destination of [target.replace("api.upstox.com","api.upstox.com.evil.invalid"),target.replace("terminal","unknown"),target.replace("https:","http:")])
  await assert.rejects(w.brokerCommand(upstox,"connect"));
 assert.equal(oauthDestination(spot,{authorizationUrl:target},origin),undefined);
});
test("permission, expiry, unsupported operations and mixed account evidence fail closed",async t=>{
 let calls=0;
 const w=await workspace(t,async(req,url)=>{
  calls++;assert.equal(url.pathname,"/api/v1/broker-connections/binance-spot-testnet/read");
  return calls===1?Response.json(ticker):Response.json({},{status:403});
 });
 await assert.rejects(w.brokerRead(sandbox,q,signal()),{status:422});
 await assert.rejects(w.brokerRead(spot,{resource:"submit"},signal()),{status:422});
 await assert.rejects(w.brokerRead({...spot,expiresAt:1},q,signal()),{status:403});
 assert.equal(calls,0);
 assert.deepEqual(await w.brokerRead(spot,q,signal()),ticker);
 assert.equal(matchesRead(demo,q,ticker),false);
 assert.equal(matchesRead(spot,{...q,instrumentId:"OTHER"},ticker),false);
 await assert.rejects(w.brokerRead(spot,q,signal()),{status:403});
 assert.equal(w.snapshot().phase,"ready");
});
test("discard pending reads after navigation abort or session reset",async t=>{
 let release;
 const w=await workspace(t,()=>new Promise(r=>release=()=>r(Response.json(ticker))));
 for(const reset of [false,true]){
  const c=new AbortController();release=undefined;
  const work=w.brokerRead(spot,q,c.signal);await new Promise(r=>setImmediate(r));
  if(reset)w.dispose();else c.abort();
  release();await assert.rejects(work,/scope changed|Scope changed/);
 }
});

test("read-only views preserve native units, unavailable amounts and the execution boundary",async t=>{
 const {createServer}=await import("vite");
 const {resolve}=await import("node:path");
 const {createElement:h}=await import("react");
 const {renderToStaticMarkup:render}=await import("react-dom/server");
 const server=await createServer({configFile:false,resolve:{alias:{"@":resolve("client/src")}},
  esbuild:{jsx:"automatic"},server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}});
 t.after(()=>server.close());
 const {Inventory}=await server.ssrLoadModule("/client/src/session/broker-portfolio.tsx");
 const {default:BrokerWorkspace}=await server.ssrLoadModule("/client/src/session/broker-workspace.tsx");
 const coin=render(h(Inventory,{profile:spot,data:{symbol:"BTCUSDT",balances:[
   {asset:"USD",balance:"1.00",available:null,locked:"0"},{asset:"USDT",balance:"3.000000000000000001",available:"3",locked:null}]}}));
 assert.match(coin,/USD<.*1\.00<.*Unavailable.*USDT<.*3\.000000000000000001</);
 assert.doesNotMatch(coin,/INR|Positions|Total/);
 const delta=enabled=>render(h(Inventory,{profile:{...profile("delta-india"),environment:"india-production",enabled},
   data:{balances:[{asset:"USD",balance:"42",available:"0",blockedMargin:"42"}],
    positions:[{productId:"84",symbol:"BTCUSD",size:"-2",entryPrice:"40125.75"}]}}));
 assert.match(delta(["balances","positions"]),/Delta India balances.*USD.*BTCUSD.*-2.*40,125.75/);
 assert.doesNotMatch(delta(["balances"]),/BTCUSD|reported positions/);
 for(const [name,label] of [["groww","Clear cash"],["breeze","Unallocated balance"]]){
   const holdings=render(h(Inventory,{profile:{...profile(name),enabled:["balances","holdings"]},
      data:{currency:"INR",balance:"123.001",holdings:[{symbol:"EXAMPLE",isin:"INE000A01010",quantity:"4"}]}}));
   assert.match(holdings,new RegExp(label+" · INR 123.001.*Demat holdings.*EXAMPLE.*INE000A01010"));
   assert.doesNotMatch(holdings,/Available|Orders|Positions|P&L/);
 }
 const india=render(h(Inventory,{profile:upstox,data:{currency:"INR",available:"123456789.001"}}));
 assert.match(india,/INR 123,456,789\.001/);
 const {Router}=await import("wouter");
 const automation=render(h(Router,{ssrPath:"/Automation-page"},h(BrokerWorkspace,{active:{profile:spot,label:"Spot"},route:"/Automation-page"})));
 assert.match(automation,/Read-only workspace/);
 assert.doesNotMatch(automation,/<button|<form/);
});

test("Delta production is account-only, scope checked and distinct from TESTNET",async t=>{
 const p={...profile("delta-india"),environment:"india-production",markets:["crypto"],enabled:["balances","positions"]};
 const data={balances:[{asset:"USD",balance:"10.0001",available:"8",blockedMargin:"2"}],positions:[
    {productId:"84",symbol:"BTCUSD",size:"-1",entryPrice:"45000.15"}]};
 const snapshot={provider:p.provider,environment:p.environment,observedAt:Date.now(),resource:"account",freshness:"fresh",stream:false,data};
 let calls=0;
 const w=await workspace(t,async(req,url)=>{
   calls++;
   assert.ok(url.pathname.startsWith("/api/v1/broker-connections/delta-india/"));
   if(req.method==="POST"){
     assert.equal(req.headers.get("X-CSRF-Token"),session.csrfToken);
     assert.deepEqual(await req.json(),{environment:"india-production"});
     return new Response(null,{status:204});
   }
   assert.equal(url.search,"?resource=account");
   return Response.json(snapshot);
 });
 for(const change of [{mode:"LIVE"},{execution:true},{environment:"india-testnet"},{access:"testnet"}])
  assert.equal(adapter({...p,...change}),undefined);
 await assert.rejects(w.brokerRead(p,q,signal()),{status:422});
 await assert.rejects(w.brokerRead(p,{resource:"account",instrumentId:"BTCUSD"},signal()),{status:422});
 assert.equal(calls,0);
 await w.brokerCommand(p,"connect");
 assert.deepEqual(await w.brokerRead(p,{resource:"account"},signal()),snapshot);
 snapshot.environment="india-testnet";
 await assert.rejects(w.brokerRead(p,{resource:"account"},signal()));
 await w.brokerCommand(p,"disconnect");
});

for(const provider of ["groww","breeze"])test(provider+" only accepts its own read-only balance and demat contract",async t=>{
 const p={...profile(provider),enabled:["balances","holdings"]};
 const snapshot={provider,environment:p.environment,observedAt:Date.now(),resource:"account",freshness:"fresh",
  stream:false,data:{balance:"90.01",currency:"INR",holdings:[{symbol:"EXAMPLE",isin:"INE000A01010",quantity:"4"}]}};
 const w=await workspace(t,async(req,url)=>{
   assert.ok(url.pathname.startsWith("/api/v1/broker-connections/"+provider+"/"));
   if(req.method==="POST"){
     assert.equal(req.headers.get("X-CSRF-Token"),session.csrfToken);
     assert.deepEqual(await req.json(),{environment:p.environment});
     return new Response(null,{status:204});
   }
   assert.equal(url.search,"?resource=account");
   return Response.json(snapshot);
 });
 assert.equal(adapter({...p,execution:true}),undefined);
 assert.equal(adapter({...p,access:"sandbox"}),undefined);
 await w.brokerCommand(p,"connect");
 await assert.rejects(w.brokerRead(p,q,signal()),{status:422});
 const read=()=>w.brokerRead(p,{resource:"account"},signal());
 assert.deepEqual(await read(),snapshot);
 snapshot.data.currency="USD";
 await assert.rejects(read());
 snapshot.data.currency="INR";
 snapshot.environment=provider==="breeze"?"groww-read":"breeze-read";
 await assert.rejects(read());
 await w.brokerCommand(p,"disconnect");
});


test("default-off profiles expose only unique prior saved metadata, never infer availability",()=>{
 const saved=[...["india-production","groww-read","breeze-read","unknown-read"].map(environment=>({environment,revision:randomUUID()}))];
 assert.deepEqual(dormantSavedCredentials([],saved).map(r=>r.environment),["india-production","groww-read","breeze-read"]);
 assert.deepEqual(dormantSavedCredentials([{environment:"groww-read"}],saved).map(r=>r.environment),["india-production","breeze-read"]);
 assert.deepEqual(dormantSavedCredentials([],[]),[]);
 assert.deepEqual(dormantSavedCredentials([],[saved[0],{...saved[0],revision:randomUUID()}]),[]);
});
test("guarded production profiles accept account-only capability and preserve specific denial",async t=>{
 let calls=0;
 const w=await workspace(t,async(req,url)=>{
   calls++;
   assert.match(url.pathname,/\/broker-connections\/(groww|breeze|delta-india)\/(read|connect|disconnect)$/);
   return Response.json({code:"broker_profile_unavailable",details:"not for display"},{status:403});
 });
 for(const [provider,environment,enabled] of [
   ["delta-india","india-production",["balances","positions"]],
   ["groww","groww-read",["balances","holdings"]],
   ["breeze","breeze-read",["balances","holdings"]],
 ]){
   const p={...profile(provider),environment,enabled};
   assert.ok(adapter(p));
   assert.equal(supports(p,"account"),true);
   assert.equal(supports(p,"quote"),false);
   assert.equal(supports({...p,enabled:[...enabled,"quotes"]},"account"),false);
   assert.equal(adapter({...p,enabled:[...enabled,"submit"]}),undefined);
   await assert.rejects(w.brokerRead({...p,enabled:[...enabled,"quotes"]},{resource:"account"},signal()),{status:403});
   await assert.rejects(w.brokerRead(p,{resource:"account"},signal()),e=>{
     assert.equal(e.code,"broker_profile_unavailable");assert.match(readError(e),/currently unavailable/);return true;
   });
   for(const action of ["connect","disconnect"])await assert.rejects(w.brokerCommand(p,action),{status:403,code:"broker_profile_unavailable"});
 }
 assert.equal(calls,9);
 assert.equal(w.snapshot().phase,"ready");
});
