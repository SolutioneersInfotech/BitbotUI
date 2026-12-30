import {Ellipsis} from "lucide-react";
import {BotIdentity} from "./bot-identity";
import {useEffect,useState,useRef} from "react";
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from "@/components/ui/dialog";
import {Button,useFuturesAction} from "./futures/shared";
import {discoveredPreview,LifecycleError,fresh,retirementBlock,reasonText,permitted,label,type Filter,type Life,type Operation,type Preview} from "./retirement-state";

export function LifecycleFilters({value,change}:{value:Filter;change:(f:Filter)=>void}){
    return <div className="bot-switch" role="group" aria-label="TESTNET bot visibility">
        {(["active","archived","all"] as const).map(f=><button key={f} type="button" aria-pressed={value===f}
            className={"terminal-button capitalize "+(value===f?"futures-primary":"")} onClick={()=>change(f)}>{f}</button>)}
    </div>;
}
export function ArchiveCard({row,children}:{row:Life;children?:React.ReactNode}){
    return <article className="futures-panel bot-card space-y-2">
        <BotIdentity id={row.id} instrument={row.symbol} description="TESTNET" state="archived"
            label={row.quarantined?"Archived · Quarantined":"Archived"}/>
        <p className="futures-caption break-all">{row.id} · Revision {row.revision}</p>
        <p>Archived {row.archivedAt??"date unavailable"} · Historical inventory {row.confirmedLots===null?"unavailable":row.confirmedLots+" lots"}</p>
        {row.disposition&&<p>{row.disposition.replaceAll("_"," ")}</p>}
        {children??<p className="futures-caption">Trades, fills, P&amp;L and audit details are unavailable in the archived API. Records are retained.</p>}
    </article>;
}
const names={archive:"Archive",delete:"Delete",preview:"Reconcile"};
export function RetirementActions({row,exposure,current,displayCurrent=current,choose,refresh,refreshBusy}:{
    row?:Life;exposure?:string;current:boolean;displayCurrent?:boolean;choose:(op:Operation)=>void;refresh:()=>void;refreshBusy?:boolean;
}){
    const disclosure=useRef<HTMLDetailsElement>(null);
    const menu=useRef<HTMLDivElement>(null);
    const [open,setOpen]=useState(false);
    useEffect(()=>{
        if(!open)return;
        const details=disclosure.current,panel=menu.current;
        if(!details||!panel){setOpen(false);return;}
        const place=()=>{
            if(!details.open)return;
            const anchor=details.getBoundingClientRect();
            const viewport=window.visualViewport;
            const viewportLeft=viewport?.offsetLeft??0,viewportTop=viewport?.offsetTop??0;
            const viewportRight=viewportLeft+(viewport?.width??window.innerWidth);
            const viewportBottom=viewportTop+(viewport?.height??window.innerHeight);
            // This disclosure is not portaled. Clamp to the intersection of
            // the visual viewport and its clipping workspace scrollport,
            // including the inner border/scrollbar boundaries.
            const scrollport=details.closest<HTMLElement>("#terminal-content");
            const clip=scrollport?.getBoundingClientRect();
            const left=Math.max(viewportLeft,clip&&scrollport?clip.left+scrollport.clientLeft:viewportLeft);
            const top=Math.max(viewportTop,clip&&scrollport?clip.top+scrollport.clientTop:viewportTop);
            const right=Math.min(viewportRight,clip&&scrollport?clip.left+scrollport.clientLeft+scrollport.clientWidth:viewportRight);
            const bottom=Math.min(viewportBottom,clip&&scrollport?clip.top+scrollport.clientTop+scrollport.clientHeight:viewportBottom);
            const width=right-left,height=bottom-top;
            const gap=8,padding=12;
            // Dismiss when the anchor leaves the visible scrollport rather
            // than floating an orphaned action panel over a different card.
            if(width<=padding*2||height<=padding*2||anchor.bottom<=top||anchor.top>=bottom||anchor.right<=left||anchor.left>=right){details.open=false;return;}
            const menuWidth=Math.min(384,width-padding*2);
            const above=Math.max(0,anchor.top-top-gap-padding);
            const below=Math.max(0,top+height-anchor.bottom-gap-padding);
            const up=below<Math.min(panel.scrollHeight,280)&&above>below;
            const x=Math.max(left+padding,Math.min(anchor.right-menuWidth,left+width-menuWidth-padding));
            panel.style.width=menuWidth+"px";
            panel.style.left=x-anchor.left+"px";
            panel.style.maxHeight=Math.max(0,up?above:below)+"px";
            panel.dataset.side=up?"top":"bottom";
        };
        place();
        const dismiss=(event:PointerEvent)=>{
            if(!details.contains(event.target as Node))details.open=false;
        };
        document.addEventListener("pointerdown",dismiss,true);
        window.addEventListener("resize",place);
        window.addEventListener("scroll",place,true);
        window.visualViewport?.addEventListener("resize",place);
        window.visualViewport?.addEventListener("scroll",place);
        return ()=>{
            document.removeEventListener("pointerdown",dismiss,true);
            window.removeEventListener("resize",place);
            window.removeEventListener("scroll",place,true);
            window.visualViewport?.removeEventListener("resize",place);
            window.visualViewport?.removeEventListener("scroll",place);
        };
    },[open,row?.lifecycle,row?.archivedAt]);
    if(row?.archivedAt||row?.lifecycle==="archived")return null;
    if(row?.lifecycle==="quarantined"){
        const block=exposure||retirementBlock(row,displayCurrent,"archive");
        return <div className="grid gap-1 min-w-0">
            {block?<><small>{block}</small><Button disabled={refreshBusy} onClick={refresh}>Refresh broker</Button></>:
                <Button primary disabled={!current} onClick={()=>{if(!retirementBlock(row,current,"archive"))choose("archive");}}>Archive bot</Button>}
        </div>;
    }
    return <details ref={disclosure} className="bot-secondary" onToggle={e=>setOpen(e.currentTarget.open)} onBlur={e=>{
        if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false;
    }} onKeyDown={e=>{
        if(e.key==="Escape"){e.currentTarget.open=false;e.currentTarget.querySelector("summary")?.focus();}
    }}>
        <summary className="terminal-button" title="More actions"><Ellipsis size={16} aria-hidden="true"/>More actions ▾</summary>
        <div ref={menu} className="bot-secondary-menu">
            {exposure&&<small>{exposure}</small>}
            {(!displayCurrent||!row||!fresh(row)||!row.generation)&&<Button disabled={refreshBusy} onClick={refresh}>
                {refreshBusy?"Refreshing…":"Refresh broker"}
            </Button>}
            {(["archive","delete","preview"] as const).map(op=>{
                const block=retirementBlock(row,displayCurrent,op);
                return <div key={op}>
                    <Button disabled={!current||!!block||!!exposure} onClick={()=>{if(!exposure&&!retirementBlock(row,current,op)){if(disclosure.current){disclosure.current.open=false;disclosure.current.querySelector("summary")?.focus();}choose(op);}}}>{names[op]}</Button>
                    {block&&(!exposure||!exposure.startsWith(block))&&<small>{block}</small>}
                </div>;
            })}
        </div>
    </details>;
}
export function RetirementDialog({row,op,close,current,onArchive,exposure}:{exposure?:string;onArchive:()=>void;row:Life;op:Operation;close:()=>void;current:boolean}){
    const action=useFuturesAction();
    // This controlled dialog has no Radix trigger element. Remember the
    // actual initiating control so Cancel/Escape restores keyboard context.
    const returnFocus=useRef<HTMLElement|null>(typeof document!=="undefined"&&document.activeElement instanceof HTMLElement?document.activeElement:null);
    const [order,setOrder]=useState("");
    const [quarantine,setQuarantine]=useState(false);
    const [approved,setApproved]=useState(false);
    const [preview,setPreview]=useState<Preview>();
    const [now,setNow]=useState(Date.now);
    useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),1000);return ()=>clearInterval(t);},[]);
    const expired=!!preview&&now>=preview.expiresAt;
    const reconcile=op==="preview";
    const allowed=!exposure&&permitted(row,current).includes(op);
    const searched=useRef(false);
    const [candidates,setCandidates]=useState<string[]>();
    useEffect(()=>{
        if(!reconcile||!allowed||!row.generation||searched.current||order||quarantine)return;
        const input={id:row.id,generation:row.generation,revision:row.revision};
        const timer=setTimeout(()=>{
            searched.current=true;
            action.run("discover",async(api,signal,key)=>{
                const result=await api.testnetDiscover(input,key(JSON.stringify(["discover",input])));
                signal.throwIfAborted();
                const signed=discoveredPreview(result,row);
                setCandidates(result.candidates);
                if(signed){setOrder(result.candidates[0]);setPreview(signed);}
            });
        },100);
        return ()=>clearTimeout(timer);
    },[reconcile,allowed,row.id,row.generation,row.revision,order,quarantine]);
    const blocked=(!!preview&&preview.confirmedLots!==row.confirmedLots)||!!action.busy||!allowed||expired||(reconcile&&!quarantine&&!/^[1-9]\d{0,14}$/.test(order))||
        (reconcile&&!!preview&&!approved);
    function submit(){
        if(blocked||!row.generation||!fresh(row)||(preview&&preview.expiresAt<=Date.now()))return;
        const base={id:row.id,generation:row.generation,revision:row.revision};
        const input=quarantine?base:{...base,orderId:order};
        action.run(op,async(api,signal,key)=>{
            const request=key(JSON.stringify([op,input,preview?.expiresAt]));
            if(op==="archive")await api.testnetArchive({...base,confirmation:"archive"},request);
            else if(op==="delete")await api.testnetDelete({...base,confirmation:"delete"},request);
            else if(!preview){
                const verified=await api.testnetPreview(input,request);
                signal.throwIfAborted();
                if(verified.confirmedLots!==row.confirmedLots)throw new LifecycleError("Inventory changed. Close and review the updated quantities.");
                setPreview(verified);
                return;
            }else{
                const {token,expiresAt,disposition}=preview;
                await api.testnetConfirm({...input,token,expiresAt,disposition,confirmation:disposition},request);
            }
            signal.throwIfAborted();
            if(op==="archive")onArchive();
            close();
        });
    }
    return <Dialog open onOpenChange={v=>{if(!v&&!action.busy)close();}}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto w-[94vw]" onCloseAutoFocus={event=>{
            if(returnFocus.current?.isConnected){event.preventDefault();returnFocus.current.focus();}
        }}>
            <DialogHeader><DialogTitle>{names[op]} {row.symbol} · TESTNET</DialogTitle>
                <DialogDescription className="break-all">{label(row)} · {row.id} · Revision {row.revision}</DialogDescription>
            </DialogHeader>
            {op==="archive"&&row.quarantined?<>
                <p>Historical fill attribution remains unresolved. Archiving keeps the instrument permanently quarantined and restart blocked. Fills, P&amp;L and audit records stay unchanged.</p>
                {allowed&&<p>TESTNET account verified flat with no open orders · {row.verifiedAt}</p>}
            </>:op==="archive"?<p>This permanently prevents restart and moves the bot to Archived. Execution history and any quarantine restrictions remain intact.</p>:
             op==="delete"?<p>Remove this unused bot from every list permanently. Only unused configurations qualify. The audit record is retained.</p>:
             <>
                <p>{reasonText(row.reason)}</p>
                <div className="rounded-md border p-3 space-y-1">
                    <p>Confirmed bot inventory · {preview?.confirmedLots??row.confirmedLots??"Unavailable"} lots</p>
                    <p>Exchange position · {fresh(row)&&row.reason==="inventory_mismatch"?"Flat at verification":"Unverified"}</p>
                    <p>Snapshot · {fresh(row)?"Fresh":"Stale"} · {row.verifiedAt??"Unavailable"}</p>
                    <p>Evidence · {!preview?"Awaiting review":preview.disposition==="manual_close"?"Closing order and fills verified":"Closure unattributed"}</p>
                </div>
                {!preview?<fieldset disabled={!!action.busy} className="space-y-3">
                    {action.busy==="discover"&&<p>Checking authenticated closing orders and fills…</p>}
                    {candidates&&<p>{candidates.length?"Possible matches only. Review the order ID and request verification. Up to ten shown.":"No exact match in available history. Check the external order ID."}</p>}
                    {candidates?.map(id=><Button key={id} disabled={quarantine} onClick={()=>setOrder(id)}>Review {id}</Button>)}
                    <label className="block">External reduce-only closing order ID
                        <input className="mt-1 block w-full rounded border bg-transparent p-2" inputMode="numeric" maxLength={15}
                            disabled={quarantine} value={order} onChange={e=>setOrder(e.target.value)}/></label>
                    <label><input type="checkbox" checked={quarantine} onChange={e=>setQuarantine(e.target.checked)}/> Request permanent quarantine instead (administrative authorization required)</label>
                </fieldset>:<>
                    <p>{quarantine?"Permanent quarantine blocks this instrument even after archival or re-enrollment. Attribution remains unresolved.":"Attribute order "+order+" to this bot’s external closure. The bot cannot restart. No fill or P&L will be created."}</p>
                    <label><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/> I confirm this {quarantine?"permanent quarantine":"manual closure"} as the owner.</label>
                    <p>{expired?"Preview expired. Close and preview again.":"Preview expires in "+Math.ceil((preview.expiresAt-now)/1000)+"s"}</p>
                </>}
             </>}
            {!allowed&&!action.busy&&<p role="status">{exposure||retirementBlock(row,current,op)||"Waiting for current account verification and retirement eligibility."}</p>}
            {action.problem&&<p role="alert">{action.problem}</p>}
            <div className="flex flex-wrap justify-end gap-2">
                <Button disabled={!!action.busy} onClick={close}>Cancel</Button>
                <Button primary disabled={blocked} onClick={submit}>{action.busy?"Checking…":reconcile?!preview?"Preview":quarantine?"Confirm permanent quarantine":"Confirm manual closure":"Confirm "+op}</Button>
            </div>
        </DialogContent>
    </Dialog>;
}
