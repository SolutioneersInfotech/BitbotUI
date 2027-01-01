import test from "node:test";
import assert from "node:assert/strict";
import {announceOnce,newUnread} from "../client/src/session/device-alerts.ts";

const row={id:"first",read:false,category:"risk"};
const old={items:[row],muted:[]};
test("initial load, reauthorization, read receipts and unmuted history are silent",()=>{
    assert.deepEqual(newUnread(undefined,old),[]);
    assert.deepEqual(newUnread({items:[],muted:["risk"]},old),[]);
    assert.deepEqual(newUnread(old,{items:[{...row,read:true}],muted:[]}),[]);
    assert.deepEqual(newUnread(old,{items:[row,{...row,id:"second"}],muted:[]}),["second"]);
});

test("coalesce batches, fence expired scopes, deduplicate reconnects and isolate tenants",async t=>{
    const values=new Map();
    const descriptor=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
    Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
        getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)
    }});
    t.after(()=>{if(descriptor)Object.defineProperty(globalThis,"localStorage",descriptor);else delete globalThis.localStorage;});
    let calls=0;
    const send=async()=>{calls++};
    await announceOnce("alice",["first","second"],()=>false,send);
    assert.equal(calls,0);
    await announceOnce("alice",["first","second"],()=>true,send);
    await announceOnce("alice",["second"],()=>true,send);
    assert.equal(calls,1);
    await announceOnce("bob",["first"],()=>true,send);
    assert.equal(calls,2);
    assert.doesNotMatch(JSON.stringify([...values]),/alice|bob|first|second/);
});
