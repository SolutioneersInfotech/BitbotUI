import {Router} from "wouter";
import test from "node:test";
import assert from "node:assert/strict";
import {createElement as h} from "react";
import {renderToStaticMarkup as render} from "react-dom/server";
import {createServer} from "vite";
import {resolve} from "node:path";

test("TESTNET refresh cycles keep one broker header and retain a stable verified label alongside actionable warnings",async()=>{
 const server=await createServer({configFile:false,ssr:{noExternal:["@tanstack/react-query"]},resolve:{alias:{"@":resolve("client/src")}},
  esbuild:{jsx:"automatic"},server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true},
  plugins:[{name:"testnet-query-fixtures",enforce:"pre",
   resolveId(id){
    if(id==="@tanstack/react-query")return "\0queries";
    if(id==="./provider"||id==="../provider")return "\0session";
   },
   load(id){
    if(id==="\0session")return "export const useSessionFoundation=()=>({workspace:{viewKey:k=>[k]},stream:{delivery:{}}})";
    if(id==="\0queries")return "export const queries={}; export const useQuery=({queryKey})=>queries[queryKey[0]]??{isSuccess:false,isFetching:false,isError:false}";
   }
  }]});
 try{
  const {default:Bots}=await server.ssrLoadModule("/client/src/session/testnet-bots.tsx");
  const {queries}=await server.ssrLoadModule("\0queries");
  const {BrokerVerification,testnetReadDue}=await server.ssrLoadModule("/client/src/session/testnet-sync.tsx");
  let lastRead=0,reads=0;
  // Repeated equal digest frames cannot reset the independent refresh clock.
  for(let at=1000;at<=66000;at+=1000){if(testnetReadDue(lastRead,at)){reads++;lastRead=at;}}
  assert.equal(reads,6);
  assert.equal(testnetReadDue(0,10999),false);
  const status={state:"connected",enrolled:true,lastError:null,lastVerifiedAt:new Date().toISOString()};
  const base={status,current:true,connected:true,refreshing:false,failed:false};
  const detailed=render(h(BrokerVerification,{...base,showVerificationTime:true}));
  assert.match(detailed,/Verified · Last verified <time datetime=/i);
  assert.match(detailed,/ UTC<\/time>/);
  for(const [change,label] of [
    [{current:false},"Stale"], [{failed:true},"Broker read failed"],
    [{status:{...status,state:"unauthorized"}},"Unauthorized"],
    [{connected:false,status:{...status,state:"disconnected"}},"Disconnected"],
    [{status:{...status,state:"error",lastError:"Fixture error"}},"Broker error · Fixture error"],
  ]){
    const output=render(h(BrokerVerification,{...base,...change}));
    assert.ok(output.includes(label),output);
    assert.doesNotMatch(output,/broker-verified|Last verified/);
  }
  const success={dataUpdatedAt:Date.now(),isSuccess:true,isFetchedAfterMount:true,fetchStatus:"idle"};
  queries["testnet-execution"]={...success,data:{armed:true}};
  queries["futures:PAPER:testnet-bots"]={...success,data:{items:[],brokerState:"connected",instruments:[],strategies:[],frames:[]}};
  queries["futures:PAPER:testnet-lifecycle"]={...success,data:{items:[]}};
  let baseline;
  for(const state of ["Verified","Refreshing","Verified","Refreshing","Stale","Broker read failed","Verified"]){
   const fetching=state==="Refreshing",failed=state==="Broker read failed";
   queries["futures:PAPER:testnet-broker"]={...success,isSuccess:!failed,isError:failed,isFetching:fetching,
    fetchStatus:fetching?"fetching":"idle",data:{enrolled:true,state:"connected",lastError:null,instruments:[],
     lastVerifiedAt:new Date(success.dataUpdatedAt-(state==="Stale"?16000:0)).toISOString()}};
   const html=render(h(Router,{ssrPath:"/Automation-page?mode=testnet"},h(Bots)));
   const search=html.indexOf('aria-label="Find trading bots"');
   assert.ok(search>0);
   const prefix=html.slice(0,search);
   assert.equal(prefix.match(/class="broker-context"/g)?.length,1);
   assert.match(prefix,/Delta Exchange India · TESTNET/);
   assert.match(prefix,/Broker settings/);
   assert.doesNotMatch(prefix,/broker-sync-strip|API armed|Last verified|Verified at/);
   if(state==="Stale"||failed)assert.ok(prefix.includes(state));
   else {
    assert.match(prefix,/class="broker-verified">Verified/);
    const structure=prefix.match(/<\/?[a-z0-9-]+/gi);
    baseline??=structure;
    assert.deepEqual(structure,baseline);
   }
  }
 }finally{await server.close();}
});

test("invalidation retains scoped display only until exchange expiry, never command authority",async()=>{
 const {brokerPresentation}=await import("../client/src/session/testnet-state.ts");
 const now=Date.now();
 const data={state:"connected",enrolled:true,lastError:null,lastVerifiedAt:new Date(now-14000).toISOString()};
 const query={data,dataUpdatedAt:now,isSuccess:true,isFetchedAfterMount:true,isStale:true,fetchStatus:"fetching"};
 const pending=brokerPresentation(query,now);
 assert.equal(pending.displayCurrent,true);
 assert.equal(pending.actionCurrent,false);
 assert.equal(pending.retirementCurrent,false);
 assert.equal(brokerPresentation(query,now+1000).displayCurrent,false);
 for(const change of [{isSuccess:false},{isFetchedAfterMount:false},{isPlaceholderData:true}]){
    const result=brokerPresentation({...query,...change},now);
    assert.equal(result.status,undefined);
    assert.equal(result.displayCurrent,false);
 }
 for(const state of ["unauthorized","error","disconnected"])
    assert.equal(brokerPresentation({...query,data:{...data,state}},now).displayCurrent,false);
});
