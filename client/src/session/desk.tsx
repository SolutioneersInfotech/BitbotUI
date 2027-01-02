import {readList,saveList,type LayoutScope} from "./bot-view";
import {BotIdentity} from "./bot-identity";
import {Children,useCallback,useState,type ComponentProps,type ReactNode} from "react";
import * as Popover from "@radix-ui/react-popover";
import {LayoutGrid,Rows3,Search,Plus,X} from "lucide-react";
import {Dialog,DialogTitle,DialogContent,DialogDescription,DialogFooter} from "@/components/ui/dialog";
import {DataState} from "@/components/terminal/states";
import {Button} from "./futures/shared";

export type Row={id:string;instrument:string;strategy:string;broker:string;state:string;frame:string;issue?:boolean;fault?:boolean};
const needsReview=(row:Row)=>row.issue || row.state==="Reconciliation Required";
export function priority(row:Row){
    if(row.issue||row.state==="Risk halted")return 1;
    if(needsReview(row))return 2;
    if(row.state==="Quarantined")return 3;
    return row.fault?4:0;
}
const fields=["instrument","strategy","broker","state"] as const;
export function useLayoutSwitch(scope:LayoutScope){
    const [list,select]=useState(()=>readList(scope));
    const control=<div className="bot-switch" role="group" aria-label={scope==="automation"?"Bot layout":scope==="brokers"?"Broker layout":"Strategy layout"}>
        {[false,true].map(value=><button type="button" key={String(value)} className="terminal-button" aria-pressed={value===list}
            onClick={()=>{select(value);saveList(value,scope);}}>{value?<><Rows3 size={15}/>List</>:<><LayoutGrid size={15}/>Grid</>}</button>)}
    </div>;
    return {list,control};
}
export function useDesk(rows:Row[]){
    const [search,find]=useState("");
    const [sort,order]=useState("");
    const {list:compact,control}=useLayoutSwitch("automation");
    const [choices,set]=useState<Record<string,string>>({});
    const results=rows.filter(r=>fields.every(k=>!choices[k]||choices[k]===r[k]||(k==="state"&&choices[k]==="Attention required"&&priority(r)>0)||(k==="state"&&choices[k]==="Reconciliation Required"&&needsReview(r)))&&
        [r.id,r.instrument,r.strategy,r.frame,r.broker,r.state].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
    if(sort) results.sort((a,b)=>a[sort as typeof fields[number]|"frame"].localeCompare(b[sort as typeof fields[number]|"frame"]));
    const ids=new Map(results.map((r,i)=>[r.id,i]));
    const filter=<>
        <div className="desk-filter" role="group" aria-label="Find trading bots">
            <label><Search size={15}/><input aria-label="Search bots" placeholder="Search bots or ID" type="search" value={search} onChange={e=>find(e.target.value)}/></label>
            {fields.map(k=><select key={k} aria-label={"Filter by "+k} value={choices[k]||""} onChange={e=>set({...choices,[k]:e.target.value})}>
                <option value="">All {k==="strategy"?"strategies":k==="state"?"states":k+"s"}</option>
                {Array.from(new Set([...rows.map(r=>r[k]),k==="state"&&rows.some(priority)?"Attention required":"",k==="state"&&rows.some(needsReview)?"Reconciliation Required":"",choices[k]].filter(Boolean))).sort().map(x=><option key={x}>{x}</option>)}
            </select>)}
            <select aria-label="Sort bots" value={sort} onChange={e=>order(e.target.value)}>
                <option value="">Default order</option>
                {[...fields,"frame"].map(k=><option key={k} value={k}>Sort by {k}</option>)}
            </select>
            {control}
            {(search||sort||Object.values(choices).some(Boolean))&&<button type="button" className="terminal-button" onClick={()=>{find("");set({});order("");}}>Clear</button>}
        </div>
        {!results.length&&rows.length>0&&<DataState state="empty">No bots match these filters.</DataState>}
    </>;
    function select<T extends {id:string}>(items:T[]){
        return items.filter(x=>ids.has(x.id)).sort((a,b)=>ids.get(a.id)!-ids.get(b.id)!);
    }
    return {filter,select,compact,clearFilters:()=>{find("");set({});},issues:()=>{find("");set({state:"Reconciliation Required"});}};
}
export function Counters({rows,issues,complete=true,quarantined}:{rows:Row[];quarantined?:number;issues:()=>void;complete?:boolean}){
    const count=(state:string)=>rows.filter(r=>r.state.toLowerCase().split(" · ")[0]===state).length;
    const pending=rows.filter(needsReview).length;
    return <div className="desk-counts" title={!complete?"Lifecycle counts are unverified until all current bot revisions have fresh evidence.":undefined}>
        {["running","paused","stopped"].map(x=><span key={x}><b>{complete?count(x):"—"}</b> {x}</span>)}
        {quarantined!==undefined&&<span><b>{complete?quarantined:"—"}</b> quarantined</span>}
        <button type="button" disabled={!complete||!pending} onClick={issues}>
            <b>{complete?pending:"—"}</b> reconciliation required</button>
    </div>;
}
export function Step({n,title,children}:{n:number;title:string;children:ReactNode}){
    return <fieldset className="desk-step"><legend><span>{n}</span>{title}</legend>{children}</fieldset>;
}
export function Confirm({name,icon,description,disabled,run}:{name:string;icon?:ReactNode;description:string;disabled:boolean;run:()=>void}){
    const [open,set]=useState(false);
    return <Dialog open={open} onOpenChange={set}>
        <Button title={icon?name:undefined} disabled={disabled} onClick={()=>set(true)}>{icon}{name}</Button>
        <DialogContent><DialogTitle>{name}?</DialogTitle><DialogDescription>{description}</DialogDescription>
            <DialogFooter><Button onClick={()=>set(false)}>Cancel</Button>
                <Button primary disabled={disabled} onClick={()=>{set(false);run();}}>Confirm {name.toLowerCase()}</Button></DialogFooter>
        </DialogContent>
    </Dialog>;
}

export function BotSetup({open,onOpenChange,children}:{open:boolean;onOpenChange:(open:boolean)=>void;children:ReactNode}) {
    const [boundary,setBoundary]=useState<Element|null>(null);
    const identifyBoundary=useCallback((trigger:HTMLButtonElement|null)=>{
        if(trigger)setBoundary(trigger.closest("#terminal-content"));
    },[]);
    return <Popover.Root open={open} onOpenChange={onOpenChange}>
        <Popover.Trigger asChild>
            <button ref={identifyBoundary} type="button" className="terminal-button futures-primary"><Plus size={15}/>New Bot</button>
        </Popover.Trigger>
        {/* Header controls can wrap left beside the navigation rail. Keep the
            popover in the active workspace rather than under that rail. */}
        <Popover.Content className="bot-setup-popover futures-panel" aria-label="New Bot" align="start" sideOffset={8} collisionPadding={12} collisionBoundary={boundary??undefined}>
            <div className="futures-section-title">
                <h2>New Bot</h2>
                <Popover.Close className="terminal-icon" aria-label="Close bot setup"><X size={16}/></Popover.Close>
            </div>
            {children}
        </Popover.Content>
    </Popover.Root>;
}

export function Wizard({children,allowed,step,move}:{children:ReactNode;allowed:boolean[];step:number;move:(step:number)=>void}){
    const pages=Children.toArray(children);
    return <div className="ws-wizard">
        <div className="futures-section-title"><strong>Step {step+1} of {pages.length}</strong>
            <progress aria-label="Setup progress" value={step+1} max={pages.length}/></div>
        {pages[step]}
        <div className="ws-fields">
            {step>0&&<Button onClick={()=>move(step-1)}>Back</Button>}
            {step<pages.length-1&&<Button primary disabled={!allowed[step]} onClick={()=>move(step+1)}>Continue</Button>}
        </div>
    </div>;
}

export function Problem({message}:{message:string}){
    return <details className="ws-problem"><summary>Check bot status and review the failure before retrying</summary>{message}</details>;
}

export function BotSummary({inventory,fills,realized,unrealized,note,...identity}:ComponentProps<typeof BotIdentity> & {
    inventory:string|number;fills:number;realized:ReactNode;unrealized:ReactNode;note:string;
}){
    return <>
        <BotIdentity {...identity}/>
        <dl className="bot-stats">
            <div><dt>Inventory · lots</dt><dd>{inventory}</dd></div>
            <div><dt>Fills</dt><dd>{fills}</dd></div>
            <div><dt>Realized P&amp;L</dt><dd>{realized}</dd></div>
            <div><dt>Unrealized P&amp;L</dt><dd>{unrealized}</dd></div>
        </dl>
        <small className="bot-evidence">{note}</small>
    </>;
}
