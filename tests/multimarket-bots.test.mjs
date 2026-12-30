import test from "node:test";
import assert from "node:assert/strict";
import {brokerInstruments,instrumentSelection,validBotSelection,contractState} from "../client/src/session/bot-selection.ts";
import {formatDecimal} from "../client/src/components/terminal/financial.ts";
import {createFuturesClient} from "../client/src/api/futures.generated.ts";
import {futuresApi} from "../client/src/session/futures-api.ts";
import {randomUUID} from "node:crypto";
const spec={id:"crypto",market:"crypto",kind:"perpetual",label:"Synthetic crypto",source:"Synthetic PAPER",
 eligibleStrategies:["trend","breaker"],frames:["1m","1d"],scenarios:["synthetic"],capital:{min:"3200",max:"100000",currency:"USD"},
 lifecycle:["start","pause","resume","stop"]};
const board={mode:"PAPER",profile:"broker-selection-v1",instruments:[spec,{...spec,id:"oil",market:"oil",kind:"future",eligibleStrategies:["breaker"]}],
 strategies:[{id:"trend",label:"Trend Rider"},{id:"breaker",label:"Channel Breaker"}],frames:["1m","1d"],blocked:[],items:[],brokers:[]};
test("instrument switches reset incompatible strategy and parameters; stale and empty discovery fails closed",()=>{
 const crypto=instrumentSelection(board,"crypto");
 assert.equal(crypto.variant,"trend");assert.equal(validBotSelection(board,crypto),true);
 const oil=instrumentSelection(board,"oil");
 assert.equal(oil.variant,"breaker");assert.equal(validBotSelection(board,oil),true);
 assert.equal(validBotSelection(board,{...oil,variant:"trend"}),false);
 assert.equal(validBotSelection({...board,instruments:[]},crypto),false);
 assert.equal(validBotSelection(board,{...crypto,scenario:"unknown"}),false);
 assert.equal(validBotSelection(board,{...crypto,frame:"unsupported"}),false);
 for(const capital of ["-1","3199","100001","3200.001","NaN"])assert.equal(validBotSelection(board,{...crypto,capital}),false);
 assert.equal(validBotSelection(board,{...crypto,capital:"100000"}),true);
 assert.equal(instrumentSelection({...board,instruments:[]},"").instrument,"");
});
test("signed and missing prices retain their meaning and exact precision",()=>{
 assert.equal(formatDecimal("-0.000000000000000001"),"-0.000000000000000001");
 assert.notEqual(formatDecimal(null),formatDecimal("0"));
 for(const [contract,label] of [[{expiryState:"awaiting_successor"},"Awaiting qualified successor"],
  [{expiryState:"terminal_flat"},"Terminal expiry"],[{expiryState:"reconciliation_required"},"Reconciliation required"],
  [{rollover:"rolled"},"Rollover completed"],[{kind:"perpetual"},"Perpetual"]])
  assert.equal(contractState(contract),label);
});
test("GET and all bot commands opt in with current CSRF and stable caller keys; invalid discovery is rejected",async()=>{
 let invalid=false;
 const client=createFuturesClient(async request=>{
  assert.equal(new URL(request.url).searchParams.get("profile"),"broker-selection-v1");
  assert.equal(request.headers.get("x-csrf-token"),"proof");
  if(request.method==="GET")return Response.json(invalid?{mode:"LIVE"}:board);
  assert.equal(request.headers.get("idempotency-key"),"same-command");
  const command=await request.json();
  if(command.action==="create")assert.equal(command.brokerSelection.provider,"synthetic-secondary");
  assert.ok(["create","start","pause","resume","stop"].includes(command.action));
  return Response.json({id:randomUUID()});
 });
 const api=futuresApi({client,options:{baseUrl:"https://example.invalid/api/v1"},headers:()=>({"X-CSRF-Token":"proof"}),
 checked:async(send,validate)=>{const {data,response}=await send();if(!response.ok||!validate(data))throw Error("invalid projection");return data;}});
 assert.deepEqual(await api.botBoard(),board);
 await api.botCommand({action:"create",...instrumentSelection(board,"oil"),brokerSelection:{provider:"synthetic-secondary",environment:"PAPER",accountId:randomUUID()}},"same-command");
 for(const action of ["start","pause","resume","stop"])await api.botCommand({action,id:randomUUID(),revision:"2"},"same-command");
 invalid=true;await assert.rejects(api.botBoard(),/invalid projection/);
});

test("capital follows BotCommand syntax and rejects leading zeros before numeric bounds",()=>{
 const selection=instrumentSelection(board,"crypto");
 for(const capital of ["03200","003200.00","0100000","00003200","3200.","3200.000","+3200"," 3200","3200 ","3.2e3"])
  assert.equal(validBotSelection(board,{...selection,capital}),false,capital);
 for(const capital of ["3200","3200.0","3200.00","99999.99","100000","100000.00"])
  assert.equal(validBotSelection(board,{...selection,capital}),true,capital);
});

test("broker and authorized virtual accounts filter instruments without falling back",()=>{
 const broker={provider:"mock",environment:"PAPER",synthetic:true,execution:true,markets:["crypto"],instruments:["crypto"],accounts:[{id:"owned",virtual:true}]};
 const discovery={...board,brokers:[broker]};
 assert.deepEqual(brokerInstruments(discovery,"mock","owned"),[spec]);
 for(const [p,a] of [["missing","owned"],["mock","foreign"],["mock",""]])assert.deepEqual(brokerInstruments(discovery,p,a),[]);
 assert.deepEqual(brokerInstruments({...discovery,brokers:[]},"mock","owned"),[]);
});
