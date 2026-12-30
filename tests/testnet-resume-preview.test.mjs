import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {createFuturesClient} from "../client/src/api/futures.generated.ts";
import * as validate from "../client/src/api/futures-validated.generated.js";
import {futuresApi} from "../client/src/session/futures-api.ts";
import {pristineStart,resumeCandidate,selectionStillMatches,previewMatches,resumeProofUsable,resumeClock,advanceResumeCut,verifyResumeGuard} from "../client/src/session/resume-model.ts";
const id=randomUUID(),now=Date.now(),observedAt=new Date(now-1000).toISOString();
const bot={id,revision:"4",instrumentId:"85",symbol:"ETHUSD",state:"stopped",lastSignal:null,lastError:null,orders:[],fills:[],activity:[]};
const row={id,revision:"4",instrumentId:"85",symbol:"ETHUSD",generation:"1",lifecycle:"stopped",confirmedLots:"2",reason:"account_not_flat",quarantined:false,archivedAt:null,disposition:null,snapshotFresh:true,verifiedAt:observedAt};
const selected=resumeCandidate(bot,row,true,now);
const preview={mode:"TESTNET",...selected,previouslyRun:true,observedAt,snapshotFresh:true,positionLots:"2",recordedLots:"2",workingOrders:0,eligibility:"attributed_open",action:"resume",blockers:[],proof:"a".repeat(64)};
test("only pristine never-run starts directly; stopped and paused history requires known matching lifecycle review",()=>{
 assert.ok(pristineStart({...bot,revision:"1"}));assert.ok(!pristineStart(bot));assert.ok(selected);
 assert.ok(resumeCandidate({...bot,state:"paused"},{...row,lifecycle:"paused",reason:"not_stopped"},true,now));
 for(const changes of [{quarantined:true},{generation:null},{confirmedLots:null},{reason:"pending_execution"},{snapshotFresh:false},{disposition:"manual_close"},{revision:"5"}])assert.equal(resumeCandidate(bot,{...row,...changes},true,now),undefined);
 for(const changes of [{state:"emergency_stopped"},{lastError:"daily loss limit reached"},{activity:[{event:"authorization_revoked"}]}])assert.equal(resumeCandidate({...bot,...changes},row,true,now),undefined);
 assert.ok(!resumeCandidate(bot,row,false,now));assert.ok(selectionStillMatches(selected,bot,row,true));
 assert.ok(!selectionStillMatches(selected,{...bot,revision:"5"},row,true));
});
test("reviewed proof requires exact scope, fresh snapshot, signed matching lots and all risk checks",()=>{
 assert.ok(validate.TestnetResumePreview(preview));assert.ok(previewMatches(preview,selected));assert.ok(resumeProofUsable(preview,selected,now,observedAt,"2"));
 assert.ok(resumeProofUsable({...preview,positionLots:"-2",recordedLots:"-2"},selected,now));
 assert.ok(resumeProofUsable({...preview,eligibility:"flat",positionLots:"0",recordedLots:"0"},selected,now));
 for(const changes of [{generation:"2"},{id:randomUUID()},{revision:"5"},{instrumentId:"84"},{symbol:"BTCUSD"},{state:"paused"},{snapshotFresh:false},{previouslyRun:false},{blockers:["unknown_intent"]},{proof:null},{proof:"bad"},{workingOrders:1},{positionLots:"1"},{positionLots:null},{eligibility:"flat"},{action:null},{observedAt:new Date(now-15000).toISOString()},{observedAt:new Date(now+1).toISOString()}])assert.ok(!resumeProofUsable({...preview,...changes},selected,now));
 assert.ok(!resumeProofUsable(preview,selected,now,new Date(now).toISOString(),"2"));assert.ok(!resumeProofUsable(preview,selected,now,observedAt,"1"));
});
test("read-only preview uses scoped GET with CSRF; rejects mismatched ID and typed errors",async()=>{
 const csrf=randomUUID();let response=preview,status=200,date=new Date(now).toUTCString();
 const client=createFuturesClient(async req=>{
   assert.equal(req.method,"GET");assert.equal(new URL(req.url).pathname,"/api/v1/testnet/bots/resume-preview");
   assert.equal(new URL(req.url).searchParams.get("id"),id);assert.equal(req.headers.get("X-CSRF-Token"),csrf);
   assert.equal(req.headers.get("Idempotency-Key"),null);return Response.json(response,{status,headers:date?{Date:date}:{}});
 });
 const api=futuresApi({client,headers:()=>({"X-CSRF-Token":csrf}),options:{baseUrl:"https://workspace.invalid/api/v1",signal:new AbortController().signal},checked:async(send,valid)=>{const result=await send();assert.ok(result.response.ok&&valid(result.data));return result.data;}});
 const valid=await api.testnetResumePreview(id);assert.deepEqual(valid.preview,preview);assert.ok(valid.clock);
 date=null;assert.equal((await api.testnetResumePreview(id)).clock,null);date=new Date(now).toUTCString();
 response={...preview,id:randomUUID()};await assert.rejects(api.testnetResumePreview(id),/differs/);
 status=409;response={code:"testnet_resume_preview_changed",message:"raw fixture"};await assert.rejects(api.testnetResumePreview(id),/reviewed position/);
});

test("resume TTL uses exact server clock upper bound and counts request transit",()=>{
 const date=new Date(now).toUTCString();
 assert.ok(resumeClock(preview,date,100,200,now));
 for(const invalid of [null,"invalid",new Date(now-60000).toUTCString(),new Date(now+60000).toUTCString()])assert.equal(resumeClock(preview,invalid,100,200,now),null);
 assert.equal(resumeClock(preview,date,100,15101,now-5000),null);
 assert.equal(resumeClock(preview,date,100,99,now),null);
});

test("once-invalid proof cannot be restored by device rewind or regressing broker cuts",()=>{
 const clock=resumeClock(preview,new Date(now).toUTCString(),100,200,now);
 const guard=()=>({preview,clock,wallMax:now,invalid:false});
 let g=guard(),cut=Date.parse(observedAt);
 assert.ok(verifyResumeGuard(g,preview,selected,true,cut,"2",now,200));
 assert.ok(!verifyResumeGuard(g,preview,selected,true,cut,"2",now-1,201));
 assert.ok(!verifyResumeGuard(g,preview,selected,true,cut,"2",now,202));
 g=guard();assert.ok(verifyResumeGuard(g,preview,selected,true,cut,"2",now,200));
 cut=advanceResumeCut(cut,new Date(now).toISOString());assert.ok(!verifyResumeGuard(g,preview,selected,true,cut,"2",now,201));
 cut=advanceResumeCut(cut,observedAt);assert.equal(cut,now);assert.ok(!verifyResumeGuard(g,preview,selected,true,cut,"2",now,202));
 g=guard();assert.ok(!verifyResumeGuard(g,preview,selected,true,Date.parse(observedAt),"2",now,15101));
 assert.ok(!verifyResumeGuard(g,preview,selected,true,Date.parse(observedAt),"2",now,201));
});
