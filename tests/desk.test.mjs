import test from "node:test";
import assert from "node:assert/strict";
import {createElement as h} from "react";
import {renderToStaticMarkup as render} from "react-dom/server";
import {createServer} from "vite";
import {resolve} from "node:path";
import {verifiedSnapshot} from "../client/src/session/testnet-state.ts";

test("account metrics reject future, stale, disconnected and failed snapshots",()=>{
    const now=Date.UTC(2026,0,1);
    const snapshot={state:"connected",enrolled:true,lastError:null,lastVerifiedAt:new Date(now).toISOString()};
    assert.ok(verifiedSnapshot(snapshot,now+14999));
    for(const time of [now-1,now+15000]) assert.equal(verifiedSnapshot(snapshot,time),false);
    for(const change of [{state:"disconnected"},{enrolled:false},{lastError:"failure"},{lastVerifiedAt:null}]){
        assert.equal(verifiedSnapshot({...snapshot,...change},now),false);
    }
});

test("desk counts emergency obligations, reconciled stops and missing permissions separately",async()=>{
    const server=await createServer({configFile:false,resolve:{alias:{"@":resolve("client/src")}},
        esbuild:{jsx:"automatic"},server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}});
    try{
        const {Counters,useDesk,Confirm}=await server.ssrLoadModule("/client/src/session/desk.tsx");
        const rows=["Reconciliation Required","Emergency stop pending reconciliation","Stopped · Reconciled"]
            .map((state,id)=>({id:String(id),state,issue:id===1,instrument:"BTCUSD",strategy:"Trend Rider",broker:"Delta India",frame:"5m"}));
        const counts=render(h(Counters,{rows}));
        assert.match(counts,/<b>2<\/b> reconciliation required/);
        assert.match(counts,/<b>1<\/b> stopped/);
        assert.match(render(h(Counters,{rows,complete:false})),/disabled=""[^>]*><b>—/);
        function Search(){
            const desk=useDesk(rows);
            assert.deepEqual(desk.select([...rows].reverse()),rows);
            return desk.filter;
        }
        const html=render(h(Search));
        for(const key of ["instrument","broker","strategy","state"])assert.ok(html.includes("Filter by "+key));
        assert.equal(html.match(/>BTCUSD</g).length,1);
        assert.match(render(h(Confirm,{name:"Stop",disabled:true})),/disabled=""/);
    }finally{await server.close();}
});

test("Automation layout defaults to Grid, persists List and tolerates blocked storage",async t=>{
    const {readList,saveList}=await import("../client/src/session/bot-view.ts");
    const original=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
    t.after(()=>{if(original)Object.defineProperty(globalThis,"localStorage",original);else delete globalThis.localStorage;});
    const values=new Map();
    Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
        getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)
    }});
    assert.equal(readList(),false);
    saveList(true);assert.equal(readList(),true);
    saveList(false);assert.equal(readList(),false);
    Object.defineProperty(globalThis,"localStorage",{configurable:true,get(){throw Error("blocked");}});
    assert.equal(readList(),false);assert.doesNotThrow(()=>saveList(true));
});
