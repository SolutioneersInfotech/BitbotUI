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
    await Promise.all(observers.map(o=>o.refetch({cancelRefetch:false,throwOnError:true})));
    assert.equal(observers[1].getCurrentResult().data.notificationNextCursor,null);
    const ack=()=>workspace.expertPicks({},{action:"read",id:notice.id});
    await assert.rejects(ack);
    assert.ok(observers.every(o=>!o.getCurrentResult().data.notifications[0].read));
    fail=false;
    await ack();
    assert.ok(observers.every(o=>o.getCurrentResult().data.notifications[0].read));
    session=identity();
    await workspace.refresh();
    assert.notDeepEqual(workspace.viewKey("expert-picks"),prefix);
    assert.equal(workspace.queries.getQueriesData({queryKey:prefix}).length,0);
    workspace.queries.setQueryData([...workspace.viewKey("expert-picks"),{}],page);
    workspace.dispose();
    assert.equal(workspace.queries.getQueryCache().getAll().length,0);
});

test("bell requires pick access and signals page-local unread without an invented total",async t=>{
    const server=await createServer({configFile:false,resolve:{alias:{"@":resolve("client/src")}},
        esbuild:{jsx:"automatic"},server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}});
    t.after(()=>server.close());
    const {NotificationCentre,describeNotice}=await server.ssrLoadModule("/client/src/session/notification-centre.tsx");
    const session=identity();
    const workspace=new Workspace("https://workspace.invalid",async()=>Response.json(session));
    t.after(()=>workspace.dispose());
    const render=()=>renderToStaticMarkup(h(QueryClientProvider,{client:workspace.queries},h(NotificationCentre,{workspace})));
    await workspace.refresh();
    const key=[...workspace.viewKey("expert-picks"),{}];
    workspace.queries.setQueryData(key,page);
    assert.match(render(),/aria-label="Notifications, unread on this page"/);
    workspace.queries.setQueryData(key,{...page,notifications:[]});
    assert.match(render(),/aria-label="Notifications"/);
    assert.equal(describeNotice(notice,false).href,"/expert-picks?pickId="+pickId);
    for(const [reason,link] of [["BOT_LIFECYCLE","/Automation-page?mode=paper"],["RISK_WARNING","/risk?mode=paper"]]){
        assert.equal(describeNotice({reasons:[reason]},true).href,link);
        assert.equal(describeNotice({reasons:[reason]},false).href,null);
    }
    session.permissions=["audit.read"];
    await workspace.refresh();
    assert.equal(render(),"");
});
