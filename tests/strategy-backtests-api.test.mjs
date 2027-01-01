import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {Workspace,WorkspaceAuthError,DemoRequestError} from "../client/src/session/workspace.ts";

const org=randomUUID(),other=randomUUID(),user=randomUUID();
const session=(tenantId,revision="1",permissions=["catalog.read"])=>({userId:user,tenantId,sessionRevision:revision,permissions,csrfToken:randomUUID(),expiresAt:new Date(Date.now()+60000).toISOString()});
const board={source:{kind:"synthetic-lab",label:"Synthetic LAB scenario",instrument:"LAB-USD",frame:"1d",version:"strategy-lab.1",feeBpsPerSide:8,positionUnits:3},status:"disabled",cut:null,lastSuccess:null,nextRefresh:null,modelHash:null,marketHistory:{available:false,reason:"historical_source_rights_required"},periods:[]};

test("daily catalogue requires only catalog.read, GET with no scope payload; resource denial preserves session",async t=>{
 let active=session(org),status=200,requests=0;
 const workspace=new Workspace("https://workspace.invalid",async request=>{
  const url=new URL(request.url);assert.equal(url.origin,"https://workspace.invalid");assert.equal(request.method,"GET");
  assert.equal(request.credentials,"same-origin");assert.equal(request.redirect,"error");assert.equal(request.headers.has("authorization"),false);
  assert.equal(url.search,"");
  if(url.pathname==="/api/v1/session")return Response.json(active);
  assert.equal(url.pathname,"/api/v1/strategy-backtests");requests++;
  return Response.json(status===200?board:{},{status});
 });
 t.after(()=>workspace.dispose());await workspace.refresh();
 assert.deepEqual(await workspace.strategyBacktests(new AbortController().signal),board);
 status=403;await assert.rejects(workspace.strategyBacktests(new AbortController().signal),e=>e instanceof DemoRequestError&&e.status===403);
 assert.equal(workspace.snapshot().phase,"ready");assert.equal(workspace.snapshot().session.tenantId,org);
 active=session(org,"2",["account.read"]);await workspace.refresh();
 assert.throws(()=>workspace.strategyBacktests(new AbortController().signal),e=>e instanceof WorkspaceAuthError&&e.status===403);
 assert.equal(requests,2);
});

test("daily catalogue rejects delayed result when workspace scope changes and aborts old fetch",async t=>{
 let active=session(org),release,started,oldSignal;
 const ready=new Promise(resolve=>started=resolve);
 const workspace=new Workspace("https://workspace.invalid",async request=>{
  switch(new URL(request.url).pathname){
   case "/api/v1/session":return Response.json(active);
   case "/api/v1/strategy-backtests":oldSignal=request.signal;started();return new Promise(resolve=>release=()=>resolve(Response.json(board)));
   case "/api/v1/session/tenant":active=session(other,"2");return Response.json(active);
   default:throw Error("Unexpected route");
  }
 });
 t.after(()=>workspace.dispose());await workspace.refresh();
 const oldKey=workspace.viewKey("strategy-backtests");
 const stale=assert.rejects(workspace.strategyBacktests(new AbortController().signal));await ready;
 await workspace.switchTenant(other);assert.ok(oldSignal.aborted);release();await stale;
 assert.notDeepEqual(workspace.viewKey("strategy-backtests"),oldKey);assert.equal(workspace.snapshot().session.tenantId,other);
});

test("historical windows require both grants and never reuse a revoked workspace",async t=>{
 let active=session(org),reads=0;
 const signal=new AbortController().signal;
 const body={id:"test",start:"2025-01-01",end:"2025-01-08",sha256:"a".repeat(64)};
 const workspace=new Workspace("https://workspace.invalid",async req=>{
  const path=new URL(req.url).pathname;
  if(path==="/api/v1/session")return Response.json(active);
  assert.equal(path,"/api/v1/strategy-backtests/history");
  reads++;
  if(req.method==="GET")return Response.json({datasets:[]});
  assert.equal(req.headers.get("X-CSRF-Token"),active.csrfToken);
  assert.deepEqual(await req.json(),body);
  return Response.json({status:"pending"});
 });
 t.after(()=>workspace.dispose());
 await workspace.refresh();
 assert.throws(()=>workspace.strategyHistory(signal),WorkspaceAuthError);
 active=session(org,"2",["catalog.read","research.read"]);await workspace.refresh();
 assert.deepEqual(await workspace.strategyHistory(signal),{datasets:[]});
 assert.throws(()=>workspace.replayHistory(body,signal),WorkspaceAuthError);
 assert.equal(reads,1);
 active=session(org,"3",["catalog.read","research.read","research.run"]);await workspace.refresh();
 assert.deepEqual(await workspace.replayHistory(body,signal),{status:"pending"});
 active=session(other,"4",["research.read"]);await workspace.refresh();
 assert.throws(()=>workspace.replayHistory(body,signal),WorkspaceAuthError);
 assert.equal(reads,2);
});
