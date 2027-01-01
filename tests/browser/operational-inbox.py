"""Compiled workspace inbox acceptance: mock API and socket, no external or broker writes."""
import os,uuid,json,datetime as dt
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright,expect

dist=Path(os.environ["TA_STANDARD_DIST"]);origin="https://terminal.invalid"
now=dt.datetime.now(dt.timezone.utc);expiry=(now+dt.timedelta(hours=1)).isoformat(timespec="milliseconds").replace("+00:00","Z")
def uid():return str(uuid.uuid4())
def stamp(i):return (now-dt.timedelta(seconds=i)).isoformat(timespec="milliseconds").replace("+00:00","Z")
def item(i,source="paper",category="risk",kind="RISK_WARNING",read=True):
    testnet=source in ("testnet","market")
    return dict(id=f"{i:064x}",source=source,category=category,severity="warning",type=kind,occurredAt=stamp(i),
        read=read,resourceId=uid(),revision=None,hypothetical=source in ("market","synthetic"),
        environment="india-testnet" if testnet else "PAPER",provider="delta-india" if testnet else "simulation")
grants=["catalog.read","account.read","bot.manage","audit.read","stream.read","notifications.manageOwn"]
cursor="1234:"+"f"*64
expect.set_options(timeout=15000)
widths=[int(w) for w in os.environ.get("TA_INBOX_WIDTHS","1920,1440,1280,390").split(",")]

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("TA_CHROMIUM_BIN","/usr/bin/chromium"),
        args=["--no-sandbox","--disable-background-networking"])
    for width in widths:
        page=browser.new_page(viewport=dict(width=width,height=1080 if width==1920 else 844 if width==390 else 900),service_workers="block")
        state=dict(tenant=uid(),member=uid(),account=uid(),csrf="x"*43,revision="1",grants=list(grants),
            items=[item(i) for i in range(20)]+[item(20,"testnet","execution","ORDER_UNCERTAIN",False),
                item(21,"testnet","execution","PARTIAL_FILL",False),item(22,"paper","risk","RISK_HALT",False)],
            muted=[],deny=False,fail=False)
        calls=[];mutations=[];external=[];errors=[];watches=[];held=[];held_root=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        def scope():return dict(tenantId=state["tenant"],accountId=state["account"],mode="PAPER")
        def inbox(q):
            allowed=[i for i in state["items"] if i["category"] not in state["muted"]]
            selected=[i for i in allowed if all(i[k]==q[k][0] for k in ("category","severity") if k in q)]
            if "cursor" in q:
                assert q["cursor"]==[cursor];selected=selected[20:]
            return dict(items=selected[:20],nextCursor=cursor if len(selected)>20 else None,
                unreadCount=sum(not i["read"] for i in allowed),muted=state["muted"])
        def route(r):
            req=r.request;u=urlsplit(req.url);q=parse_qs(u.query)
            if u.hostname!="terminal.invalid":external.append(u.hostname);return r.abort()
            if not u.path.startswith("/api/v1/"):
                f=dist/u.path.lstrip("/");return r.fulfill(path=f if f.is_file() else dist/"index.html")
            key=u.path[7:];calls.append((key,req.method,q))
            if key=="/session":return r.fulfill(json=dict(tenantId=state["tenant"],userId=state["member"],sessionRevision=state["revision"],
                csrfToken=state["csrf"],expiresAt=expiry,permissions=state["grants"]))
            if key=="/notifications":
                if state["deny"]:return r.fulfill(status=403,json={"code":"notifications_unavailable"})
                assert "account.read" in state["grants"] and ("picks.read" in state["grants"] or "bot.manage" in state["grants"] and "audit.read" in state["grants"])
                if req.method=="POST":
                    assert "notifications.manageOwn" in state["grants"] and req.headers.get("x-csrf-token")==state["csrf"]
                    cmd=req.post_data_json;mutations.append(cmd)
                    if state["fail"]:return r.fulfill(status=503,json={})
                    if cmd["action"]=="read":
                        match=next(i for i in state["items"] if i["id"]==cmd["id"]);match["read"]=True
                    elif cmd["action"]=="readAll":
                        for i in state["items"]:
                            if i["category"] not in state["muted"]:i["read"]=True
                    elif cmd["action"]=="preferences":state["muted"]=cmd["muted"]
                    else:raise AssertionError(cmd)
                    return r.fulfill(json=inbox({}))
                assert req.method=="GET" and set(q)<=set(["category","severity","cursor"])
                if state.get("hold_filtered") and "category" in q:held.append((r,q));return
                if state.get("hold_root") and not q:held_root.append((r,inbox(q)));return
                return r.fulfill(json=inbox(q))
            if key=="/ws-tickets":
                assert req.method=="POST";return r.fulfill(json=dict(ticket=uid(),expiresAt=expiry,path="/ws/v1"))
            if req.method!="GET":raise AssertionError("Unrequested mutation "+key)
            if key=="/tenants":return r.fulfill(json=dict(items=[dict(tenantId=state["tenant"],displayName="Fixture workspace",state="active")]))
            if key.startswith("/modes/") and key.endswith("/accounts"):
                return r.fulfill(json=dict(items=[dict(scope={**scope(),"mode":key.split("/")[2]},providerId="fixture",
                    label="Virtual wallet",baseCurrency="USD",positionMode="netted",state="ready",version="1",permissions=["account.read"])]))
            if key=="/broker-connections":return r.fulfill(json=dict(items=[]))
            if key=="/profile":return r.fulfill(json=dict(displayName=None))
            if key=="/workspace-access":return r.fulfill(json=dict(role="owner",members=[],invitations=[],saved=[],protectedStorage=True,invited=False,canRenameWorkspace=True))
            if key=="/expert-picks":raise AssertionError("Operational-only user must never fetch picks for bell")
            return r.fulfill(status=503,json={})
        def socket(ws):
            def receive(message):
                frame=json.loads(message)
                if frame["type"]=="authenticate":
                    ws.send(json.dumps(dict(type="authenticated",expiresAt=expiry)));return
                if frame["type"]=="watch.v1":
                    assert frame["scope"]==scope(),frame
                    t=frame["topic"];subscription=uid()
                    if t=="notifications.changed":
                        watch=dict(socket=ws,request=frame,id=subscription,sequence=1);watches.append(watch)
                        ws.send(json.dumps(dict(type="snapshot.v1",scope=frame["scope"],topic=t,requestId=frame["requestId"],
                            subscriptionId=subscription,sequence=1,eventId=subscription+":1",observedAt=stamp(0),data="a"*64)))
                    else:
                        # Other topics are independent. Do not invent actual market or broker data.
                        if t=="testnet.changed":data="a"*64
                        elif t=="paper.account":data=[]
                        elif t=="market.tickers":data=dict(connection="connected",displayOnly=True,source="DELTA_INDIA_TESTNET",
                            quotes=[dict(symbol=s,transport="websocket",price="1",at=int(now.timestamp()*1000),fresh=False) for s in frame["symbols"]])
                        else:raise AssertionError(t)
                        ws.send(json.dumps(dict(type="snapshot.v1",scope=frame["scope"],topic=t,requestId=frame["requestId"],
                            subscriptionId=subscription,sequence=1,eventId=subscription+":1",observedAt=stamp(0),data=data)))
                elif frame["type"]=="unsubscribe":ws.send(json.dumps(dict(type="unsubscribed",subscriptionId=frame["subscriptionId"])))
                elif frame["type"]!="pong":raise AssertionError(frame)
            ws.on_message(receive)
        def change_digest(digest):
            w=watches[-1];w["sequence"]+=1;s=w["sequence"];f=w["request"]
            w["socket"].send(json.dumps(dict(type="update.v1",scope=f["scope"],topic=f["topic"],requestId=f["requestId"],subscriptionId=w["id"],
                sequence=s,eventId=w["id"]+":"+str(s),observedAt=stamp(0),data=digest*64)))
        def refresh_session():
            page.evaluate("()=>{const channel=new BroadcastChannel('tradeastra-session');channel.postMessage('refresh');channel.close()}")
        page.route("**/*",route)
        page.route_web_socket("wss://terminal.invalid/ws/v1",socket)
        page.goto(origin+"/settings")
        guide=page.get_by_role("dialog",name="Welcome to TradeAstra")
        if guide.count():
            guide.get_by_role("checkbox",name="Don't show again").check();guide.get_by_role("button",name="Skip tour").click()
        bell=page.get_by_role("button",name="Notifications, 3 unread")
        expect(bell).to_be_visible()
        for _ in range(100):
            if watches:break
            page.wait_for_timeout(50)
        assert watches,"No notification digest watch on eligible shared PAPER stream"
        # Count includes unseen later page. A socket update re-reads REST, never uses digest as data.
        # Freeze an in-flight GET with the prior count; a newer digest must
        # schedule a trailing read rather than merely joining that old request.
        state["hold_root"]=True;change_digest("b")
        for _ in range(100):
            if held_root:break
            page.wait_for_timeout(50)
        assert held_root,"Expected held notification GET"
        state["items"].append(item(23,"testnet","reconciliation","RECONCILIATION_REQUIRED",False));change_digest("e")
        page.wait_for_timeout(150)
        state["hold_root"]=False
        for response,body in held_root:response.fulfill(json=body)
        held_root.clear()
        expect(page.get_by_role("button",name="Notifications, 4 unread")).to_be_visible()
        bell=page.get_by_role("button",name="Notifications, 4 unread");bell.click()
        drawer=page.get_by_role("dialog",name="Notifications");expect(drawer).to_be_visible()
        assert drawer.evaluate("e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&e.scrollWidth<=e.clientWidth+1}"),width
        expect(drawer.get_by_text("4 unread across unmuted categories")).to_be_visible()
        expect(drawer.get_by_role("button",name="Mark read",exact=True)).to_have_count(0)
        page.keyboard.press("Escape");expect(drawer).to_have_count(0);expect(bell).to_be_focused()
        bell.click();expect(drawer).to_be_visible()
        drawer.get_by_role("button",name="Next page").click()
        expect(drawer.get_by_text("Order outcome uncertain")).to_be_visible()
        expect(drawer.get_by_text("Delta India · TESTNET").first).to_be_visible()
        row=drawer.locator("li").filter(has_text="Order outcome uncertain")
        state["fail"]=True;row.get_by_role("button",name="Mark read").click()
        expect(drawer.get_by_role("alert")).to_contain_text("Could not confirm")
        expect(row.get_by_role("button",name="Mark read")).to_be_visible()
        state["fail"]=False;row.get_by_role("button",name="Mark read").click()
        expect(drawer.get_by_text("3 unread across unmuted categories")).to_be_visible()
        expect(row.get_by_role("button",name="Mark read")).to_have_count(0)
        drawer.get_by_role("button",name="Mark all read").click()
        expect(drawer.get_by_text("0 unread across unmuted categories")).to_be_visible()
        drawer.get_by_text("Notification preferences",exact=True).click()
        drawer.get_by_role("checkbox",name="Mute Risk").check()
        drawer.get_by_role("button",name="Save preferences").click()
        expect(drawer.get_by_text("Notification preferences · 1 muted")).to_be_visible()
        expect(drawer.get_by_text("Review bot protection after a worker warning")).to_have_count(0)
        drawer.get_by_role("checkbox",name="Mute Risk").uncheck();drawer.get_by_role("button",name="Save preferences").click()
        expect(drawer.get_by_text("Review bot protection after a worker warning").first).to_be_visible()
        drawer.get_by_label("Category",exact=True).select_option("execution")
        expect(drawer.get_by_text("Partial fill observed")).to_be_visible()
        expect(drawer.get_by_text("Review bot protection after a worker warning")).to_have_count(0)
        # Another tab changes authoritative muted categories. Hold the filtered
        # reply while the digest updates the base page; its cached rows must vanish.
        state["muted"]=["execution"];state["hold_filtered"]=True;change_digest("c")
        expect(drawer.get_by_text("Notification preferences · 1 muted")).to_be_visible()
        expect(drawer.get_by_text("Partial fill observed")).to_have_count(0)
        for _ in range(100):
            if held:break
            page.wait_for_timeout(50)
        assert held,"The filtered page refresh must still be pending"
        state["hold_filtered"]=False
        for response,query in held:response.fulfill(json=inbox(query))
        held.clear()
        expect(drawer.get_by_text("No notifications on this page.")).to_be_visible()
        state["muted"]=[];change_digest("d")
        expect(drawer.get_by_text("Partial fill observed")).to_be_visible()
        for _ in range(8):
            page.keyboard.press("Tab");assert drawer.evaluate("e=>e.contains(document.activeElement)"),width
        # Change authenticated tenant and permissions while drawer open; the old page must vanish.
        state.update(tenant=uid(),member=uid(),account=uid(),csrf="y"*43,revision="2",
            grants=[p for p in grants if p not in ("notifications.manageOwn","stream.read")],
            items=[item(30,"testnet","broker","BROKER_DEGRADED",False)],muted=[])
        refresh_session()
        expect(drawer).to_have_count(0)
        page.get_by_role("button",name="Notifications, 1 unread").click()
        expect(drawer.get_by_text("Broker connection degraded")).to_be_visible()
        expect(drawer.get_by_text("Order outcome uncertain")).to_have_count(0)
        expect(drawer.get_by_text("Read-only inbox",exact=False)).to_be_visible()
        expect(drawer.get_by_role("button",name="Mark read",exact=True)).to_have_count(0)
        expect(drawer.get_by_role("button",name="Mark all read",exact=True)).to_have_count(0)
        state["deny"]=True;drawer.get_by_role("button",name="Refresh").click()
        expect(drawer.get_by_text("Notifications unavailable.",exact=False)).to_be_visible()
        expect(drawer.get_by_text("Broker connection degraded")).to_have_count(0)
        state["deny"]=False;drawer.get_by_role("button",name="Retry").click()
        expect(drawer.get_by_text("Broker connection degraded")).to_be_visible()
        state["grants"]=["account.read"];refresh_session()
        expect(page.locator(".notice-bell")).to_have_count(0)
        assert not errors and not external,(errors,external)
        assert [m["action"] for m in mutations]==["read","read","readAll","preferences","preferences"],mutations
        print("PASS",width,"global counts, paging, socket digest, read-all/mute, scope denial and focus")
        page.close()
    browser.close()
