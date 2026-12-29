import test from "node:test";
import assert from "node:assert/strict";
import {preference,preferenceKey,resolveSelection,selectedBoard} from "../client/src/session/workspace-selection.ts";

const access={bots:true,research:true,testnet:true};
const board={
 brokers:["first","second"].map(provider=>({provider,label:provider,mode:"PAPER",environment:"PAPER",
  synthetic:true,execution:true,markets:["crypto"],instruments:[provider],accounts:[{id:"anchor",label:"Virtual",virtual:true}]})),
 instruments:["first","second"].map(id=>({id,market:"crypto"})),
 items:["first","second"].map(provider=>({brokerSelection:{provider,accountId:"anchor"}}))
};
const connected=()=>({mode:"TESTNET",environment:"india-testnet",provider:"delta-india",enrolled:true,state:"connected",lastError:null,lastVerifiedAt:new Date().toISOString()});
const choose=(previous,saved,status=connected(),rights=access)=>resolveSelection(previous,saved,board,status,rights);
test("authorized discovery prefers verified Delta and rejects unqualified defaults",()=>{
 assert.equal(choose().active.mode,"testnet");
 for(const changes of [{provider:"other"},{environment:"live"},{enrolled:false},{state:"error"},{lastVerifiedAt:new Date(0).toISOString()}])
    assert.equal(choose(undefined,null,{...connected(),...changes}).active.mode,"paper");
 assert.equal(choose(undefined,"india-testnet:delta-india",connected(),{...access,testnet:false}).active.mode,"paper");
});
test("explicit preferences persist per member and tenant and ignore URL mode hints",t=>{
 const store=new Map();
 Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}});
 t.after(()=>delete globalThis.localStorage);
 const key=preferenceKey("a","t");
 const paper=choose().options.find(o=>o.provider==="second");
 preference(key,paper.id);
 assert.deepEqual(choose(undefined,preference(key)).active,paper);
 for(const k of [preferenceKey("b","t"),preferenceKey("a","u")])assert.equal(preference(k),null);
 assert.equal(choose(undefined,"?mode=research").active.mode,"testnet");
 assert.equal(choose(paper,null).active.id,paper.id);
});
test("background failure and stale verification retain selection until confirmed disconnect",()=>{
 const active=choose().active;
 for(const status of [undefined,{...connected(),lastVerifiedAt:null},{...connected(),state:"error"}])
   assert.equal(resolveSelection(active,null,board,status,access).active.id,active.id);
 const next=choose(active,active.id,{...connected(),state:"disconnected",enrolled:false});
 assert.equal(next.active.mode,"paper");
 assert.equal(choose(next.active,active.id).active.id,next.active.id);
});
test("PAPER board isolates instruments, streamed rows and account permissions",()=>{
 const pick=choose().options.find(o=>o.provider==="second");
 const source={...board,items:[...board.items,{brokerSelection:{provider:"second",accountId:"other"}}]};
 const scoped=selectedBoard(source,pick);
 assert.deepEqual(scoped.items,[board.items[1]]);
 assert.deepEqual(scoped.instruments,[board.instruments[1]]);
 assert.equal(selectedBoard(source,{...pick,accountId:"other"}),undefined);
 assert.equal(selectedBoard(source,choose().active),undefined);
});
