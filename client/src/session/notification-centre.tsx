import {useEffect,useRef,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {Bell} from "lucide-react";
import {Link} from "wouter";
import {Dialog,DialogContent,DialogDescription,DialogTitle,DialogTrigger} from "@/components/ui/dialog";
import {notificationAccess,workspaceAccess} from "./runtime-profile";
import type {components} from "../api/futures.generated";
import type {Delivery} from "./delivery";
import type {Workspace} from "./workspace";
import {useDeviceAlerts} from "./use-device-alerts";
import "./notification-centre.css";

type Models=components["schemas"];
type Notice=Models["WorkspaceNotice"];
type Filter=Models["NotificationFilter"];
type Command=Models["NotificationCommand"];
type Category=Notice["category"];
const categories:Record<Category,string>={broker:"Broker",automation:"Automation",risk:"Risk",execution:"Execution",
    reconciliation:"Reconciliation",feed:"Market feed",picks:"Picks"};
const labels:Record<Notice["type"],string>={
    PICK_NEW:"New opportunity",PICK_UPDATED:"Opportunity updated",CONFIDENCE_CHANGED:"Confidence changed",
    ENTRY_ZONE:"Entry zone observed",TARGET_OBSERVED:"Target observed",STOP_OBSERVED:"Stop observed",
    INVALIDATED:"Invalidated",EXPIRED:"Expired",AMBIGUOUS:"Ambiguous signal",RISK_WARNING:"Review bot protection after a worker warning",
    BOT_STARTED:"Bot started",BOT_STOPPED:"Bot stopped",BOT_RESUMED:"Bot resumed",BOT_PAUSED:"Bot paused",
    WORKER_FAILED:"Worker failure observed",WORKER_RECOVERED:"Worker recovered",EMERGENCY_STOP:"Emergency stop requested",
    REAUTHORIZATION_REQUIRED:"Broker reauthorization required",BROKER_DEGRADED:"Broker connection degraded",
    BROKER_RECOVERED:"Broker connection recovered",LIQUIDATION:"Liquidation observed",LIQUIDATION_RESOLVED:"Liquidation state resolved",
    RECONCILIATION_REQUIRED:"Reconciliation required",RECONCILIATION_FAILED:"Reconciliation failed",RECONCILED:"Reconciliation recorded",
    QUARANTINED:"Attribution quarantined",MANUAL_CLOSE_VERIFIED:"Manual close verified",EMERGENCY_RECONCILED:"Emergency reconciliation recorded",
    STALE_FEED:"Stale feed observed",FEED_FAILURE:"Market feed failure",FEED_RECOVERED:"Market feed recovered",
    EXECUTION_RESTRICTED:"Execution restricted",RISK_HALT:"Risk halt",RISK_CAP:"Risk cap reached",
    ORDER_REJECTED:"Order rejected",PROTECTION_REJECTED:"Protection rejected",ORDER_EXPIRED:"Order expired",
    ORDER_UNCERTAIN:"Order outcome uncertain",ORDER_CANCELED:"Order observed canceled",PARTIAL_FILL:"Partial fill observed"
};
const provenance:Record<Notice["source"],string>={synthetic:"Synthetic pick · hypothetical",market:"Market scanner · hypothetical TESTNET",
    paper:"PAPER simulation",legacy:"PAPER workspace",testnet:"Delta India · TESTNET"};

export function describeNotice(notice:Notice,bots:boolean,picks:boolean){
    const target=notice.source==="synthetic"&&picks?
        {href:"/expert-picks?view=archive&pickId="+encodeURIComponent(notice.resourceId),link:"View historical pick"}:
        notice.source==="market"&&picks?{href:"/expert-picks?view=workspace-scanner",link:"Workspace scanner"}:
        notice.category==="broker"&&bots?{href:"/integrations",link:"Broker settings"}:
        notice.category==="risk"&&bots?{href:"/risk",link:"Risk Guardian"}:
        ["automation","execution","reconciliation"].includes(notice.category)&&bots?{href:"/Automation-page",link:"Automation Studio"}:
        {href:null,link:""};
    return {category:categories[notice.category],provenance:provenance[notice.source],title:labels[notice.type],...target};
}
const signature=(muted:readonly Category[])=>[...muted].sort().join(",");
type Draft={base:string;muted:Category[]};

export function NotificationCentre({workspace,delivery}:{workspace:Workspace;delivery?:Delivery}){
    const permissions=workspace.snapshot().session?.permissions??[];
    const {bots,picks}=workspaceAccess(permissions);
    const eligible=notificationAccess(permissions),writable=eligible&&permissions.includes("notifications.manageOwn");
    const canStream=eligible&&permissions.includes("stream.read");
    const [open,setOpen]=useState(false);
    const inboxHandoff=useRef(false);
    const [filter,setFilter]=useState<Filter>({});
    const [pending,setPending]=useState<string>();
    const pendingRef=useRef(false);
    const [failed,setFailed]=useState(false);
    const [draft,setDraft]=useState<Draft>();
    const prefix=workspace.viewKey("notifications"),scopeKey=JSON.stringify(prefix);
    const device=useDeviceAlerts(workspace,scopeKey,()=>change(true));
    const base=useQuery({queryKey:[...prefix,{}],queryFn:()=>workspace.notifications(),enabled:eligible,
        staleTime:15000,refetchInterval:60000,refetchIntervalInBackground:device.active,retry:false});
    const filtered=!!(filter.category||filter.severity||filter.cursor);
    const filteredQuery=useQuery({queryKey:[...prefix,filter],queryFn:()=>workspace.notifications(filter),
        enabled:eligible&&open&&filtered,staleTime:15000,refetchInterval:60000,refetchIntervalInBackground:false,retry:false});
    const query=filtered?filteredQuery:base;
    // Never present cached data as current after a failed or denied read.
    const root=base.isSuccess?base.data:undefined;
    // A cross-tab or streamed preference update can arrive before the current
    // filtered page. Suppress its old rows until both views agree.
    const preferencesAgree=!!root&&!!query.data&&signature(root.muted)===signature(query.data.muted);
    const board=base.isSuccess&&query.isSuccess&&preferencesAgree?query.data:undefined;
    useEffect(()=>device.observe(root),[root,device.active,device.registration]);
    const unread=root?.unreadCount;
    const muted=root?.muted??[];
    const mutedKey=signature(muted);
    const draftCurrent=draft?.base===mutedKey?draft:undefined;
    const shownMuted=draftCurrent?.muted??muted;
    const changed=!!draftCurrent&&signature(shownMuted)!==mutedKey;
    const next=board?.nextCursor;
    useEffect(()=>{
        if(!eligible||!delivery)return;
        let previous=delivery.snapshot().notifications;
        let disposed=false;
        const queued=new Set<string>();
        const refresh=()=>{
            const hidden=typeof document!=="undefined"&&document.hidden;
            if(disposed||JSON.stringify(workspace.viewKey("notifications"))!==scopeKey||hidden&&!device.active)return;
            const active=workspace.queries.getQueryCache().findAll({queryKey:hidden?[...prefix,{}]:prefix,exact:hidden,type:"active"});
            for(const entry of active){
                const {queryKey,queryHash}=entry;
                if(queued.has(queryHash))continue;
                const read=()=>workspace.queries.refetchQueries({queryKey,exact:true,type:"active"},{cancelRefetch:false});
                if(entry.state.fetchStatus!=="fetching"){void read();continue;}
                // A read started before this digest can return an older count.
                // Coalesce overlapping changes into one trailing read per active page.
                queued.add(queryHash);
                void read().then(()=>{
                    queued.delete(queryHash);
                    if(disposed||JSON.stringify(workspace.viewKey("notifications"))!==scopeKey)return;
                    if(document.hidden&&(!device.active||Object.keys(queryKey[prefix.length] as object).length))return;
                    void read();
                });
            }
        };
        const release=delivery.listen(()=>{
            const current=delivery.snapshot().notifications;
            if(previous===current)return;
            previous=current;refresh();
        });
        if(canStream)delivery.requestNotifications(true);
        const visible=()=>{if(!document.hidden)refresh();};
        if(typeof document!=="undefined")document.addEventListener("visibilitychange",visible);
        return ()=>{
            disposed=true;release();if(canStream)delivery.requestNotifications(false);
            if(typeof document!=="undefined")document.removeEventListener("visibilitychange",visible);
        };
    },[workspace,delivery,eligible,canStream,scopeKey,device.active]);
    function change(show:boolean){
        setOpen(show);
        if(!show){setFilter({});setFailed(false);setDraft(undefined);}
        else if(base.isStale)void base.refetch({cancelRefetch:false});
    }
    async function apply(command:Command,key:string,opener?:HTMLButtonElement){
        if(!writable||pendingRef.current)return;
        pendingRef.current=true;setFailed(false);setPending(key);
        const row=opener?.closest("li");
        try{
            await workspace.notifications({},command);
            if(command.action==="preferences"){setFilter({});setDraft(undefined);}
            if(row?.isConnected&&(document.activeElement===opener||document.activeElement===document.body))row.focus();
        }catch{
            setFailed(true);
            // A denied or uncertain receipt must not preserve a stale inbox.
            void workspace.queries.invalidateQueries({queryKey:prefix},{cancelRefetch:false});
        }finally{pendingRef.current=false;setPending(undefined);}
    }
    if(!eligible)return null;
    return <Dialog open={open} onOpenChange={change}>
        <DialogTrigger asChild>
            <button type="button" className="notice-bell" aria-label={unread===undefined?(base.isError?"Notifications, count unavailable":"Notifications"):
                unread? `Notifications, ${unread} unread`:"Notifications"}>
                <Bell size={18} aria-hidden/>{!!unread&&<span aria-hidden>{unread>99?"99+":unread}</span>}
            </button>
        </DialogTrigger>
        <DialogContent className="ws-drawer notice-centre" onKeyDown={event=>{if(event.key==="Escape"&&!event.defaultPrevented){event.preventDefault();event.stopPropagation();change(false);}}}
            onCloseAutoFocus={event=>{if(inboxHandoff.current){event.preventDefault();inboxHandoff.current=false;}}}>
            <DialogTitle>Notifications</DialogTitle>
            <DialogDescription>Workspace inbox · PAPER, TESTNET and hypothetical pick updates</DialogDescription>
            <section className="notice-device" aria-label="Device notifications">
                <div><strong>Device notifications</strong>
                    {device.permission!=="unsupported"&&device.permission!=="denied"&&
                        <button type="button" className="terminal-button" disabled={device.busy||!root&&!device.active}
                            onClick={()=>void device.toggle()}>{device.busy?"Checking…":device.active?"Turn off":device.failed?"Retry alerts":"Enable alerts"}</button>}
                </div>
                <small role="status">{device.permission==="unsupported"?"Use a supported browser over HTTPS for system alerts.":
                    device.permission==="denied"?"Notifications blocked. Allow notifications in your browser’s site settings and check system permissions.":
                    device.failed?"Delivery unavailable. Check browser permissions and retry. Your inbox still works.":
                    device.active?"On for this browser. Keep a TradeAstra tab open. Check system notification settings if you missed the test alert.":
                    "Get a private system alert for new inbox activity while TradeAstra is open. Enabling sends a test alert."}</small>
            </section>
            <div className="notice-toolbar">
                <span role="status">{unread===undefined?"Unread count unavailable":`${unread} unread across unmuted categories`}</span>
                {writable&&<button type="button" className="terminal-button" aria-disabled={!unread||!!pending}
                    onClick={()=>{if(unread)void apply({action:"readAll"},"all");}}>{pending==="all"?"Saving…":"Mark all read"}</button>}
            </div>
            {picks&&<Link href="/expert-picks?view=archive&section=inbox" onClick={()=>{inboxHandoff.current=true;change(false);}}>Historical pick inbox &amp; alerts</Link>}
            {!writable&&<p>Read-only inbox. Notification management permission is required to change read state or mute categories.</p>}
            {root&&<details className="notice-preferences">
                <summary>Notification preferences{muted.length?` · ${muted.length} muted`:""}</summary>
                <p>Muted categories are hidden from the workspace inbox. Unmuting reveals prior history.</p>
                <div className="notice-category-grid">{(Object.keys(categories) as Category[]).map(category=>
                    <label key={category}><input type="checkbox" checked={shownMuted.includes(category)} disabled={!writable||!!pending}
                        onChange={event=>setDraft({base:mutedKey,muted:event.target.checked?[...shownMuted,category]:shownMuted.filter(c=>c!==category)})}/>
                        Mute {categories[category]}</label>)}</div>
                {writable&&<div className="notice-preference-actions">
                    <button type="button" className="terminal-button" disabled={!changed||!!pending}
                        onClick={()=>void apply({action:"preferences",muted:shownMuted},"preferences")}>{pending==="preferences"?"Saving…":"Save preferences"}</button>
                    {changed&&<button type="button" className="terminal-button" disabled={!!pending} onClick={()=>setDraft(undefined)}>Cancel</button>}
                </div>}
                {draft&&!draftCurrent&&pending!=="preferences"&&<p role="status">Preferences changed. Review the current categories before saving.</p>}
            </details>}
            <div className="notice-filters">
                <label>Category<select aria-label="Category" value={filter.category??""} onChange={event=>setFilter({...filter,category:event.target.value as Category||undefined,cursor:undefined})}>
                    <option value="">All categories</option>{(Object.keys(categories) as Category[]).map(c=><option key={c} value={c}>{categories[c]}</option>)}
                </select></label>
                <label>Severity<select aria-label="Severity" value={filter.severity??""} onChange={event=>setFilter({...filter,severity:event.target.value as Notice["severity"]||undefined,cursor:undefined})}>
                    <option value="">All severities</option><option value="info">Info</option><option value="warning">Warning</option><option value="critical">Critical</option>
                </select></label>
            </div>
            {failed&&<p role="alert">Could not confirm the inbox change. Refresh and try again.</p>}
            {(base.isPending||query.isPending||root&&query.isSuccess&&!preferencesAgree&&query.isFetching)?<p role="status">Loading notifications…</p>:!board?
                <p role="alert">Notifications unavailable. Refresh the inbox{filter.cursor?" or return to the first page":""}.</p>:
                !board.items.length?<p role="status">No notifications on this page.</p>:
                <ul>{board.items.map(n=>{
                    const {category,provenance,title,href,link}=describeNotice(n,bots,picks);
                    const at=Date.parse(n.occurredAt);
                    return <li key={n.id} data-unread={!n.read} tabIndex={-1}>
                        <div><strong>{category}</strong><span>{n.severity} · {n.read?"Read":"Unread"}</span></div>
                        <small>{provenance}</small><p>{title}</p>
                        {Number.isFinite(at)&&<time dateTime={new Date(at).toISOString()}>{new Date(at).toLocaleString()}</time>}
                        <div>{href&&<Link href={href} onClick={()=>{if(n.source==="synthetic")inboxHandoff.current=true;change(false);}}>{link}</Link>}
                            {writable&&!n.read&&<button type="button" className="terminal-button" aria-disabled={!!pending}
                                onClick={event=>void apply({action:"read",id:n.id},n.id,event.currentTarget)}>{pending===n.id?"Saving…":"Mark read"}</button>}</div>
                    </li>;
                })}</ul>}
            <footer>
                {filter.cursor&&<button className="terminal-button" disabled={!!pending} onClick={()=>setFilter({...filter,cursor:undefined})}>First page</button>}
                <button className="terminal-button" disabled={!!pending||query.isFetching||base.isFetching} onClick={()=>{void base.refetch();if(filtered)void query.refetch();}}>
                    {query.isError||base.isError?"Retry":"Refresh"}</button>
                {next&&next!==filter.cursor&&<button className="terminal-button" disabled={!!pending||query.isFetching} onClick={()=>setFilter({...filter,cursor:next})}>Next page</button>}
            </footer>
        </DialogContent>
    </Dialog>;
}
