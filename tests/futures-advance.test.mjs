import assert from "node:assert/strict";
import {test} from "node:test";
import {advanceWindow} from "../client/src/session/futures/advance.ts";

const seed={id:"wallet",mode:"PAPER",cursor:0,total:35,state:"paused"};

test("explicit advancement uses bounded batches and supports a resumed cursor",async()=>{
    const requests=[],seen=[];
    const step=async(cursor,count)=>{requests.push([cursor,count]);return {...seed,cursor:cursor+count};};
    await advanceWindow(seed,{limit:16,all:true,signal:new AbortController().signal,step,update:s=>seen.push(s.cursor)});
    assert.deepEqual(requests,[[0,16],[16,16],[32,3]]);
    assert.deepEqual(seen,[16,32,35]);
    await advanceWindow({...seed,cursor:16},{limit:4,all:false,signal:new AbortController().signal,step,update:()=>{}});
    assert.deepEqual(requests.at(-1),[16,4]);
});

test("scope or user abort discards an in-flight cursor and stops sending new requests",async()=>{
    const controller=new AbortController();
    let calls=0,updates=0;
    await assert.rejects(advanceWindow(seed,{limit:16,all:true,signal:controller.signal,
        step:async()=>{calls++;controller.abort();return {...seed,cursor:16};},update:()=>updates++}),{name:"AbortError"});
    assert.equal(calls,1);
    assert.equal(updates,0);
});

test("advancement rejects a foreign resource or unexpected cursor",async()=>{
    await assert.rejects(advanceWindow(seed,{limit:16,all:true,signal:new AbortController().signal,
        step:async()=>({...seed,id:"other",cursor:17}),update:()=>assert.fail()}),/Unexpected advancement/);
});
