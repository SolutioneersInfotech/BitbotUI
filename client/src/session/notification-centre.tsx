import {useRef,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {Bell} from "lucide-react";
import {Link} from "wouter";
import {Dialog,DialogContent,DialogDescription,DialogTitle,DialogTrigger} from "@/components/ui/dialog";
import {workspaceAccess} from "./runtime-profile";
import type {PicksBoard} from "./picks-api";
import type {Workspace} from "./workspace";
import "./notification-centre.css";

type Notice=PicksBoard["notifications"][number];
const labels=new Map([
    ["PICK_NEW","New opportunity"],["PICK_UPDATED","Opportunity updated"],
    ["CONFIDENCE_CHANGED","Confidence changed"],["ENTRY_ZONE","Entry zone observed"],
    ["TARGET_OBSERVED","Target observed"],["STOP_OBSERVED","Stop observed"],
    ["INVALIDATED","Invalidated"],["EXPIRED","Expired"]
]);

export function describeNotice(notice:Notice,bots:boolean){
    const event=notice.reasons?.[0]??"";
    if(notice.pickId)return {
        category:"Synthetic pick",title:labels.get(event)??"Opportunity update",
        href:"/expert-picks?view=archive&pickId="+encodeURIComponent(notice.pickId),link:"View pick"
    };
    if(event==="RISK_WARNING")return {
        category:"PAPER risk",title:"Review bot protection after a worker warning",
        href:bots?"/risk":null,link:"Risk Guardian"
    };
    if(event==="BOT_LIFECYCLE")return {
        category:"PAPER automation",title:"Bot lifecycle changed",
        href:bots?"/Automation-page":null,link:"Automation Studio"
    };
    return {category:"Workspace",title:"Operational update",href:null,link:""};
}

export function NotificationCentre({workspace}:{workspace:Workspace}){
    const permissions=workspace.snapshot().session?.permissions??[];
    const {bots,picks}=workspaceAccess(permissions);
    const writable=permissions.includes("notifications.manageOwn");
    const [open,setOpen]=useState(false);
    const inboxHandoff=useRef(false);
    const [cursor,page]=useState<string>();
    const [pending,setPending]=useState<string>();
    const [failed,setFailed]=useState(false);
    const filters=cursor?{noticeCursor:cursor}:{};
    const query=useQuery({
        queryKey:[...workspace.viewKey("expert-picks"),filters],
        queryFn:()=>workspace.expertPicks(filters),enabled:picks,
        staleTime:15000,retry:false,refetchIntervalInBackground:false,
        // Updates from the shared Expert Picks query restart this interval.
        refetchInterval:60000
    });
    const board=query.isSuccess?query.data:undefined;
    const unread=board?.notifications.some(n=>!n.read);
    const next=board?.notificationNextCursor;
    function change(show:boolean){
        setOpen(show);
        if(!show){page(undefined);setFailed(false);}
        else if(query.isStale)void query.refetch({cancelRefetch:false});
    }
    async function read(id:string){
        if(!writable||pending)return;
        setFailed(false);setPending(id);
        try{await workspace.expertPicks({},{action:"read",id});}
        catch{setFailed(true);}
        finally{setPending(undefined);}
    }
    if(!picks)return null;
    return <Dialog open={open} onOpenChange={change}>
        <DialogTrigger asChild>
            <button type="button" className="notice-bell" aria-label={unread?"Notifications, unread on this page":"Notifications"}>
                <Bell size={18} aria-hidden/>{unread&&<span aria-hidden/>}
            </button>
        </DialogTrigger>
        <DialogContent className="ws-drawer notice-centre" onKeyDown={event=>{if(event.key==="Escape"&&!event.defaultPrevented){event.preventDefault();event.stopPropagation();change(false);}}}
            onCloseAutoFocus={event=>{if(inboxHandoff.current){event.preventDefault();inboxHandoff.current=false;}}}>
            <DialogTitle>Notifications</DialogTitle>
            <DialogDescription>In-app updates · Synthetic Expert Picks and PAPER activity</DialogDescription>
            <Link href="/expert-picks?view=archive&section=inbox" onClick={()=>{inboxHandoff.current=true;change(false);}}>Historical inbox &amp; preferences</Link>
            {!writable&&<p>Read-only access. Notification management permission is required to mark items read.</p>}
            {failed&&<p role="alert">Could not confirm the read receipt. Refresh the inbox and try again.</p>}
            {query.isPending?<p role="status">Loading notifications…</p>:!board?
                <p role="alert">{cursor?"This page may have changed. Return to the first page.":"Notifications unavailable. Check your connection and retry."}</p>:
                !board.notifications.length?<p role="status">No notifications on this page.</p>:
                <ul>{board.notifications.map(n=>{
                    const {category,title,href,link}=describeNotice(n,bots);
                    const at=typeof n.occurredAt==="string"?Date.parse(n.occurredAt):NaN;
                    return <li key={n.id} data-unread={!n.read}>
                        <div><strong>{category}</strong><span>{n.read?"Read":"Unread"}</span></div>
                        <p>{title}</p>
                        {Number.isFinite(at)&&<time dateTime={new Date(at).toISOString()}>{new Date(at).toLocaleString()}</time>}
                        <div>{href&&<Link href={href} onClick={()=>change(false)}>{link}</Link>}
                            {writable&&!n.read&&<button type="button" className="terminal-button" disabled={!!pending}
                                onClick={()=>void read(n.id)}>{pending===n.id?"Saving…":"Mark read"}</button>}</div>
                    </li>;
                })}</ul>}
            <footer>
                {cursor&&<button className="terminal-button" disabled={!!pending} onClick={()=>page(undefined)}>First page</button>}
                <button className="terminal-button" disabled={!!pending||query.isFetching} onClick={()=>void query.refetch()}>
                    {query.isError?"Retry":"Refresh"}</button>
                {next&&next!==cursor&&<button className="terminal-button" disabled={!!pending||query.isFetching} onClick={()=>page(next)}>Next page</button>}
            </footer>
        </DialogContent>
    </Dialog>;
}
