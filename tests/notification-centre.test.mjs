import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {resolve} from "node:path";
import {createServer} from "vite";
import {createElement as h} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {QueryClientProvider,QueryObserver} from "@tanstack/react-query";
import {Workspace} from "../client/src/session/workspace.ts";

const identity=()=>({tenantId:randomUUID(),userId:randomUUID(),sessionRevision:"1",csrfToken:randomUUID(),
    permissions:["account.read","audit.read","picks.read","notifications.manageOwn"],expiresAt:new Date(Date.now()+60000).toISOString()});
const pickId=randomUUID(),notice={pickId,id:pickId+":1",read:false,reasons:["PICK_NEW"]};
const page={items:[],notifications:[notice],notificationNextCursor:"opaque",count:0,origin:"SIMULATED",
    subscribed:true,capabilities:{preview:false,externalDelivery:false},nextCursor:null};

test("scoped read receipts refresh both inboxes and cursor pages, failed writes never mark read",async t=>{
    let session=identity(),read=false,fail=true;
    const workspace=new Workspace("https://workspace.invalid",async request=>{
        const {pathname,searchParams}=new URL(request.url);
        if(pathname==="/api/v1/session")return Response.json(session);
        if(pathname==="/api/v1/notifications"){
            if(request.method==="POST"){assert.deepEqual(await request.json(),{action:"read",id:inboxNotice.id});read=true;}
            return Response.json({...inboxPage,items:[{...inboxNotice,source:"synthetic",category:"picks",type:"PICK_NEW",hypothetical:true,read}],unreadCount:read?40:41});
        }
        assert.equal(pathname,"/api/v1/expert-picks");
        assert.equal(request.headers.get("X-CSRF-Token"),session.csrfToken);
        if(request.method==="POST"){
            assert.deepEqual(await request.json(),{action:"read",id:notice.id});
            assert.ok(request.headers.has("Idempotency-Key"));
            if(fail)return new Response(null,{status:503});
            read=true;
        }
        return Response.json({...page,notifications:[{...notice,read}],notificationNextCursor:searchParams.has("noticeCursor")?null:"opaque"});
    });
    t.after(()=>workspace.dispose());
    await workspace.refresh();
    const prefix=workspace.viewKey("expert-picks");
    const observers=[{},{noticeCursor:"opaque"},{id:pickId}].map(filters=>{
        const observer=new QueryObserver(workspace.queries,{queryKey:[...prefix,filters],queryFn:()=>workspace.expertPicks(filters)});
        const stop=observer.subscribe(()=>{});t.after(stop);
        return observer;
    });
    const operationalObserver=new QueryObserver(workspace.queries,{queryKey:[...workspace.viewKey("notifications"),{}],queryFn:()=>workspace.notifications()});
    const stopOperational=operationalObserver.subscribe(()=>{});t.after(stopOperational);
    await Promise.all([...observers,operationalObserver].map(o=>o.refetch({cancelRefetch:false,throwOnError:true})));
    assert.equal(observers[1].getCurrentResult().data.notificationNextCursor,null);
    const ack=()=>workspace.expertPicks({},{action:"read",id:notice.id});
    await assert.rejects(ack);
    assert.ok(observers.every(o=>!o.getCurrentResult().data.notifications[0].read));
    fail=false;
    await ack();
    assert.ok(observers.every(o=>o.getCurrentResult().data.notifications[0].read));
    assert.equal(operationalObserver.getCurrentResult().data.items[0].read,true);
    read=false;await Promise.all([...observers,operationalObserver].map(o=>o.refetch({cancelRefetch:false,throwOnError:true})));
    await workspace.notifications({},{action:"read",id:inboxNotice.id});
    assert.ok(observers.every(o=>o.getCurrentResult().data.notifications[0].read));
    session=identity();
    await workspace.refresh();
    assert.notDeepEqual(workspace.viewKey("expert-picks"),prefix);
    assert.equal(workspace.queries.getQueriesData({queryKey:prefix}).length,0);
    workspace.queries.setQueryData([...workspace.viewKey("expert-picks"),{}],page);
    workspace.dispose();
    assert.equal(workspace.queries.getQueryCache().getAll().length,0);
});

const inboxNotice={id:"a".repeat(64),source:"paper",category:"risk",severity:"warning",type:"RISK_WARNING",
    occurredAt:new Date().toISOString(),read:false,resourceId:pickId,revision:null,hypothetical:false,environment:"PAPER",provider:"simulation"};
const cursor="1234:"+"b".repeat(64);
const inboxPage={items:[inboxNotice],nextCursor:cursor,unreadCount:41,muted:[]};
const operational=()=>({...identity(),permissions:["account.read","bot.manage","audit.read","notifications.manageOwn"]});

test("operational member need not have picks; authoritative unread and opaque filters, write permission and scope fencing",async t=>{
    let session=operational(),muted=[],seen=false,all=false,fail=false,hold,release,requests=[];
    const workspace=new Workspace("https://workspace.invalid",async request=>{
        const {pathname,searchParams}=new URL(request.url);
        if(pathname==="/api/v1/session")return Response.json(session);
        assert.equal(pathname,"/api/v1/notifications");
        requests.push([request.method,searchParams.toString()]);
        if(request.method==="POST"){
            assert.equal(request.headers.get("X-CSRF-Token"),session.csrfToken);
            const cmd=await request.json();
            if(fail)return new Response(null,{status:403});
            if(cmd.action==="read"){assert.equal(cmd.id,inboxNotice.id);seen=true;}
            else if(cmd.action==="readAll"){seen=true;all=true;}
            else if(cmd.action==="preferences")muted=cmd.muted;
            else assert.fail("unexpected command");
        }
        if(hold)await hold;
        return Response.json({...inboxPage,muted,nextCursor:searchParams.has("cursor")?null:cursor,
            unreadCount:all?0:seen?40:41,items:muted.includes("risk")||searchParams.has("cursor")?[]:[{...inboxNotice,read:seen}]});
    });
    t.after(()=>workspace.dispose());await workspace.refresh();
    assert.equal((await workspace.notifications()).unreadCount,41);
    const older=await workspace.notifications({cursor,category:"risk",severity:"warning"});
    assert.equal(older.nextCursor,null);assert.equal(older.unreadCount,41);assert.deepEqual(older.items,[]);
    assert.deepEqual(Object.fromEntries(new URLSearchParams(requests.at(-1)[1])),{category:"risk",severity:"warning",cursor});
    fail=true;await assert.rejects(workspace.notifications({},{action:"read",id:inboxNotice.id}));assert.equal(seen,false);
    fail=false;assert.equal((await workspace.notifications({},{action:"read",id:inboxNotice.id})).unreadCount,40);
    assert.equal((await workspace.notifications({},{action:"readAll"})).unreadCount,0);
    assert.deepEqual((await workspace.notifications({},{action:"preferences",muted:["risk"]})).items,[]);
    assert.deepEqual((await workspace.notifications({},{action:"preferences",muted:[]})).muted,[]);
    await assert.rejects(workspace.notifications({cursor:"invalid"}));
    session={...session,permissions:session.permissions.filter(p=>p!=="notifications.manageOwn")};await workspace.refresh();
    assert.equal((await workspace.notifications()).unreadCount,0);
    const count=requests.length;await assert.rejects(workspace.notifications({},{action:"readAll"}));assert.equal(requests.length,count);
    const old=workspace.viewKey("notifications");
    hold=new Promise(r=>{release=r;});const stale=workspace.notifications();
    session=operational();await workspace.refresh();release();await assert.rejects(stale,/Scope changed/);
    assert.equal(workspace.queries.getQueriesData({queryKey:old}).length,0);
    session={...session,permissions:["account.read"]};await workspace.refresh();
    const last=requests.length;await assert.rejects(workspace.notifications());assert.equal(requests.length,last);
});

test("malformed/cross-filter inbox projections never become successful state",async t=>{
 let output=inboxPage;
 let session=operational();
 const workspace=new Workspace("https://workspace.invalid",async req=>new URL(req.url).pathname.endsWith("/session")?Response.json(session):Response.json(output));
 t.after(()=>workspace.dispose());await workspace.refresh();
 for(const bad of [{...inboxPage,unreadCount:0},{...inboxPage,muted:["risk"]},{...inboxPage,items:[inboxNotice,inboxNotice]},
     {...inboxPage,items:[{...inboxNotice,environment:"india-testnet"}]},{...inboxPage,items:[{...inboxNotice,hypothetical:true}]},
     {...inboxPage,items:[{...inboxNotice,arbitrary:"private"}]}]){
     output=bad;await assert.rejects(workspace.notifications());
 }
 output=inboxPage;await assert.rejects(workspace.notifications({category:"broker"}));await assert.rejects(workspace.notifications({cursor}));
 const synthetic={...inboxNotice,source:"synthetic",category:"picks",type:"PICK_NEW",hypothetical:true};
 output={...inboxPage,items:[synthetic]};await assert.rejects(workspace.notifications());
 const legacy={...inboxNotice,source:"legacy"};output={...inboxPage,items:[legacy]};assert.equal((await workspace.notifications()).items[0].source,"legacy");
 session={...session,permissions:["account.read","picks.read"]};await workspace.refresh();
 await assert.rejects(workspace.notifications());output={...inboxPage,items:[synthetic]};assert.equal((await workspace.notifications()).items[0].source,"synthetic");
});

test("bell uses global unread even when current page contains no unread, and grants/provenance are scoped",async t=>{
    const server=await createServer({configFile:false,resolve:{alias:{"@":resolve("client/src")}},
        esbuild:{jsx:"automatic"},server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}});
    t.after(()=>server.close());
    const {NotificationCentre,describeNotice}=await server.ssrLoadModule("/client/src/session/notification-centre.tsx");
    let session=operational();
    const workspace=new Workspace("https://workspace.invalid",async()=>Response.json(session));
    t.after(()=>workspace.dispose());
    const render=()=>renderToStaticMarkup(h(QueryClientProvider,{client:workspace.queries},h(NotificationCentre,{workspace})));
    await workspace.refresh();
    const key=[...workspace.viewKey("notifications"),{}];
    workspace.queries.setQueryData(key,{...inboxPage,items:[],unreadCount:41});
    assert.match(render(),/aria-label="Notifications, 41 unread"/);
    workspace.queries.setQueryData(key,{...inboxPage,items:[],unreadCount:0});
    assert.match(render(),/aria-label="Notifications"/);
    const synthetic={...inboxNotice,source:"synthetic",category:"picks",type:"PICK_NEW",hypothetical:true};
    assert.equal(describeNotice(synthetic,false,true).href,"/expert-picks?view=archive&pickId="+pickId);
    assert.equal(describeNotice(synthetic,false,false).href,null);
    assert.equal(describeNotice(inboxNotice,true,false).href,"/risk");
    assert.equal(describeNotice(inboxNotice,false,false).href,null);
    const testnet=describeNotice({...inboxNotice,source:"testnet",category:"execution",type:"ORDER_CANCELED",environment:"india-testnet",provider:"delta-india"},true,false);
    assert.equal(testnet.provenance,"Delta India · TESTNET");assert.equal(testnet.title,"Order observed canceled");
    session={...session,permissions:["account.read","picks.read"]};await workspace.refresh();assert.match(render(),/aria-label="Notifications"/);
    session={...session,permissions:["audit.read"]};await workspace.refresh();assert.equal(render(),"");
});
