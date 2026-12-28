import {useState,type ReactNode} from "react";
import {LayoutGrid,Rows3,Search} from "lucide-react";
import {Dialog,DialogTitle,DialogContent,DialogDescription,DialogFooter} from "@/components/ui/dialog";
import {DataState} from "@/components/terminal/states";
import {Button} from "./futures/shared";

export type Row={id:string;instrument:string;strategy:string;broker:string;state:string;frame:string;issue?:boolean};
const needsReview=(row:Row)=>row.issue || row.state==="Reconciliation Required";
const fields=["instrument","strategy","broker","state"] as const;
export function useDesk(rows:Row[]){
    const [search,find]=useState("");
    const [sort,order]=useState("");
    const [compact,toggle]=useState(false);
    const [choices,set]=useState<Record<string,string>>({});
    const results=rows.filter(r=>fields.every(k=>!choices[k]||choices[k]===r[k]||(k==="state"&&choices[k]==="Reconciliation Required"&&needsReview(r)))&&
        [r.id,r.instrument,r.strategy,r.frame,r.broker,r.state].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
    if(sort) results.sort((a,b)=>a[sort as keyof Omit<Row,"issue">].localeCompare(b[sort as keyof Omit<Row,"issue">]));
    const ids=new Map(results.map((r,i)=>[r.id,i]));
    const filter=<>
        <div className="desk-filter" role="group" aria-label="Find trading bots">
            <label><Search size={15}/><input aria-label="Search bots" placeholder="Search bots or ID" type="search" value={search} onChange={e=>find(e.target.value)}/></label>
            {fields.map(k=><select key={k} aria-label={"Filter by "+k} value={choices[k]||""} onChange={e=>set({...choices,[k]:e.target.value})}>
                <option value="">All {k==="strategy"?"strategies":k==="state"?"states":k+"s"}</option>
                {Array.from(new Set([...rows.map(r=>r[k]),k==="state"&&rows.some(needsReview)?"Reconciliation Required":"",choices[k]].filter(Boolean))).sort().map(x=><option key={x}>{x}</option>)}
            </select>)}
            <select aria-label="Sort bots" value={sort} onChange={e=>order(e.target.value)}>
                <option value="">Default order</option>
                {[...fields,"frame"].map(k=><option key={k} value={k}>Sort by {k}</option>)}
            </select>
            <button type="button" className="terminal-button" aria-pressed={compact} onClick={()=>toggle(!compact)}>{compact?<LayoutGrid size={15}/>:<Rows3 size={15}/>}{compact?"Cards":"Compact"}</button>
            {(search||sort||Object.values(choices).some(Boolean))&&<button type="button" className="terminal-button" onClick={()=>{find("");set({});order("");}}>Clear</button>}
        </div>
        {!results.length&&rows.length>0&&<DataState state="empty">No bots match these filters.</DataState>}
    </>;
    function select<T extends {id:string}>(items:T[]){
        return items.filter(x=>ids.has(x.id)).sort((a,b)=>ids.get(a.id)!-ids.get(b.id)!);
    }
    return {filter,select,compact,issues:()=>{find("");set({state:"Reconciliation Required"});}};
}
export function Counters({rows,issues,complete=true}:{rows:Row[];issues:()=>void;complete?:boolean}){
    const count=(state:string)=>rows.filter(r=>r.state.toLowerCase().split(" · ")[0]===state).length;
    const pending=rows.filter(needsReview).length;
    return <div className="desk-counts">
        {["running","paused","stopped"].map(x=><span key={x}><b>{count(x)}</b> {x}</span>)}
        <button type="button" disabled={!complete||!pending} onClick={issues}>
            <b>{complete?pending:"—"}</b> reconciliation required</button>
    </div>;
}
export function Step({n,title,children}:{n:number;title:string;children:ReactNode}){
    return <fieldset className="desk-step"><legend><span>{n}</span>{title}</legend>{children}</fieldset>;
}
export function Confirm({name,description,disabled,run}:{name:string;description:string;disabled:boolean;run:()=>void}){
    const [open,set]=useState(false);
    return <Dialog open={open} onOpenChange={set}>
        <Button disabled={disabled} onClick={()=>set(true)}>{name}</Button>
        <DialogContent><DialogTitle>{name}?</DialogTitle><DialogDescription>{description}</DialogDescription>
            <DialogFooter><Button onClick={()=>set(false)}>Cancel</Button>
                <Button primary disabled={disabled} onClick={()=>{set(false);run();}}>Confirm {name.toLowerCase()}</Button></DialogFooter>
        </DialogContent>
    </Dialog>;
}
