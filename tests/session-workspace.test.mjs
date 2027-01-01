import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {Workspace} from "../client/src/session/workspace.ts";
import {RiskStream} from "../client/src/session/risk-stream.ts";

const org=randomUUID(), other=randomUUID(), user=randomUUID(),wallet=randomUUID();
function session(tenantId,revision="1"){
    return {userId:user,tenantId,expiresAt:new Date(Date.now()+60000).toISOString(),
        sessionRevision:revision,csrfToken:randomUUID(),permissions:["account.read","catalog.read"]};
}
test("scope fence aborts requests and drops late responses and old cache on tenant switch",async t=>{
    let active=session(org), release, started;
    const waiting=new Promise(resolve=>started=resolve);
    let oldSignal;
    const workspace=new Workspace("https://workspace.invalid",async request=>{
        assert.equal(new URL(request.url).origin,"https://workspace.invalid");
        assert.equal(request.credentials,"same-origin");assert.equal(request.redirect,"error");
        assert.equal(request.headers.has("Authorization"),false);
        switch(new URL(request.url).pathname){
            case "/api/v1/session": return Response.json(active);
            case "/api/v1/modes/PAPER/accounts":
                oldSignal=request.signal;started();
                return new Promise(resolve=>{release=()=>resolve(Response.json({items:[]}));});
            case "/api/v1/session/tenant":
                assert.equal(request.headers.get("X-CSRF-Token"),active.csrfToken);
                active=session(other,"2");return Response.json(active);
            default: throw Error("unexpected route");
        }
    });
    t.after(()=>workspace.dispose());
    await workspace.refresh();
    const key=workspace.viewKey("wallets");
    const pending=workspace.accounts("PAPER");
    const rejected=assert.rejects(pending);
    await waiting;
    const switched=workspace.switchTenant(other);
    assert.equal(workspace.snapshot().scope,undefined);
    assert.ok(oldSignal.aborted);
    await switched;release();await rejected;
    assert.equal(workspace.snapshot().session.tenantId,other);
    assert.notDeepEqual(key,workspace.viewKey("wallets"));
    assert.equal(workspace.queries.getQueryCache().getAll().length,0);
});

test("malformed session and expired scope clear private state",async t=>{
    let reply=session(org);
    const workspace=new Workspace("https://workspace.invalid",async()=>Response.json(reply));
    t.after(()=>workspace.dispose());await workspace.refresh();
    assert.equal(workspace.snapshot().phase,"ready");
    reply={...reply,expiresAt:"2000-01-01T00:00:00Z"};
    await workspace.refresh();assert.equal(workspace.snapshot().session,undefined);
    reply={arbitrary:"invalid"};await workspace.refresh();
    assert.equal(workspace.snapshot().session,undefined);
});

test("refresh distinguishes 401 anonymous, 403 forbidden, and 503 unavailable",async t=>{
    let status=401;
    const workspace=new Workspace("https://workspace.invalid",async()=>new Response("{}",{status,headers:{"content-type":"application/json"}}));
    t.after(()=>workspace.dispose());
    await workspace.refresh();
    assert.equal(workspace.snapshot().phase,"anonymous");
    status=403;
    await workspace.refresh();
    assert.equal(workspace.snapshot().phase,"forbidden");
    status=503;
    await workspace.refresh();
    assert.equal(workspace.snapshot().phase,"unavailable");
});

test("two consumers share one connection; reset fences delayed ticket and last unsubscribe closes socket",async()=>{
    const scope={tenantId:org,mode:"PAPER",accountId:wallet};
    let reset,release;
    const sockets=[];
    const workspace={snapshot:()=>({scope}),onReset(fn){reset=fn;return ()=>{};},
        bootstrap:async()=>({cursor:"fixture",rows:[]}),ticket:()=>new Promise(resolve=>release=resolve)};
    const stream=new RiskStream(workspace,"https://workspace.invalid",(url,protocol)=>{
        assert.equal(url,"wss://workspace.invalid/ws/v1");assert.equal(protocol,"tradeastra.v1");
        const socket={close(){this.closed=true;}};sockets.push(socket);return socket;
    });
    const flush=()=>new Promise(resolve=>setImmediate(resolve));
    stream.subscribe(()=>{});await flush();reset();release({ticket:"stale"});await flush();
    assert.equal(sockets.length,0);
    const first=stream.subscribe(()=>{}),second=stream.subscribe(()=>{});
    await flush();release({ticket:"current"});await flush();
    assert.equal(sockets.length,1);first();assert.ok(!sockets[0].closed);second();assert.ok(sockets[0].closed);stream.dispose();
});

test("an ambiguously lost revoke response broadcasts only after anonymous session verification", async t=>{
    const current=session(org);
    let active=true, notifications=0;
    const workspace=new Workspace("https://workspace.invalid",async request=>{
        const path=new URL(request.url).pathname;
        if(path==="/api/v1/session")return active?Response.json(current):new Response("{}",{status:401,headers:{"content-type":"application/json"}});
        if(path==="/api/v1/session/revoke"){
            active=false;throw Error("simulated committed revoke, lost response");
        }
        throw Error("unexpected route");
    });
    t.after(()=>workspace.dispose());
    workspace.notifySessionChanges(()=>notifications++);
    await workspace.refresh();
    assert.equal(await workspace.confirmRevoked(),false);
    assert.equal(notifications,0);
    await assert.rejects(workspace.revoke());
    assert.equal(notifications,0);
    assert.equal(await workspace.confirmRevoked(),true);
    assert.equal(workspace.snapshot().phase,"anonymous");
    assert.equal(notifications,1);
});

test("a cross-tab boundary queued during a session read requires a trailing authoritative result",async t=>{
    const before=session(org),after=session(other,"2");
    const reads=[];
    const workspace=new Workspace("https://workspace.invalid",()=>new Promise(resolve=>reads.push(resolve)));
    t.after(()=>workspace.dispose());
    const initial=workspace.refresh();
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(reads.length,1);
    const boundary=workspace.refresh(true);
    assert.equal(boundary,initial);
    reads[0](Response.json(before));
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(reads.length,2);
    assert.equal(workspace.snapshot().session,undefined);
    reads[1](Response.json(after));
    await initial;
    assert.equal(workspace.snapshot().phase,"ready");
    assert.equal(workspace.snapshot().session.tenantId,other);
});
