import {useState,type ReactNode} from "react";
import {Dialog,DialogContent,DialogDescription,DialogTitle} from "@/components/ui/dialog";
import {Table,useTableWindow,type Models} from "./futures/shared";
import {formatDecimal as amount} from "@/components/terminal/financial";
import {reasonText,type Life} from "./retirement-state";

export function Drawer({opener,title,close,children}:{opener:HTMLButtonElement|undefined;title:string;close:()=>void;children:ReactNode}){
 return <Dialog open onOpenChange={v=>{if(!v)close();}}>
  <DialogContent className="ws-drawer" onKeyDown={event=>{
    // If the document-level Radix Escape listener misses this focused modal,
    // dismiss locally without changing normal Radix handling or restoring focus early.
    if(event.key==="Escape"&&!event.defaultPrevented){
     event.preventDefault();event.stopPropagation();close();
    }
   }} onCloseAutoFocus={event=>{
    // Direct links and background updates can leave a drawer without a usable trigger.
    event.preventDefault();
    if(document.activeElement?.closest('[role="dialog"]'))return;
    if(opener?.isConnected&&!opener.matches(":disabled")&&!opener.closest('[hidden],[inert],[aria-disabled="true"]')){
     opener.focus();
     if(document.activeElement===opener)return;
    }
    document.getElementById("terminal-content")?.focus();
   }}><DialogTitle>{title}</DialogTitle>
   <DialogDescription>Authorized workspace evidence</DialogDescription>{children}
  </DialogContent>
 </Dialog>;
}

export type EventRow={at:string|null;symbol:string;bot:string;category:string;summary:string;detail:string};
function timestamp(raw:string|null){
 if(!raw)return null;
 const ms=/^\d{16}$/.test(raw)?Number(raw.slice(0,13)):/^\d{13}$/.test(raw)?Number(raw):/^\d{4}-\d\d-\d\dT/.test(raw)?Date.parse(raw):NaN;
 return Number.isFinite(ms)&&Math.abs(ms)<8640000000000000?new Date(ms).toISOString():null;
}
export function events(bots:Models["TestnetBotReport"][],account:Models["TestnetBrokerStatus"]|null,life:Life[]){
 const items:EventRow[]=[];
 const owners=new Map<string,string>();
 for(const b of bots){
  const bot=b.id,symbol=b.symbol;
  if(b.lastSignal)items.push({bot,symbol,at:timestamp(b.lastSignal.at),category:"Signal",summary:b.lastSignal.action,detail:b.lastSignal.reason});
  for(const a of b.activity)items.push({bot,symbol,at:timestamp(a.at),category:"Activity",summary:a.event.replaceAll("_"," "),detail:a.detail});
  for(const o of b.orders)owners.set("order:"+o.productId+":"+o.id,bot);
  for(const f of b.fills)owners.set("fill:"+f.productId+":"+f.id,bot);
 }
 // Merge only identical venue identities. Account-wide events have no inferred bot owner.
 const seen=new Set<string>();
 for(const source of [...bots,...(account?[account]:[])]){
  for(const o of account?source.orders:[]){
   const key="order:"+o.productId+":"+o.id;
   if(seen.has(key))continue;
   seen.add(key);
   items.push({at:null,symbol:o.symbol,bot:owners.get(key)??"",category:"Order",summary:(o.side??"Order")+" · "+o.state,
    detail:`Order ${o.id} · ${o.remaining} of ${o.size} remaining · Limit ${amount(o.limitPrice)}`});
  }
  for(const f of source.fills){
   const key="fill:"+f.productId+":"+f.id;
   if(seen.has(key))continue;
   seen.add(key);
   items.push({at:timestamp(f.createdAt),symbol:f.symbol,bot:owners.get(key)??"",category:"Fill",
    summary:`${f.side??"Fill"} ${f.size} @ ${amount(f.price)}`,detail:`Fill ${f.id} · Fee ${amount(f.fee)}`});
  }
 }
 for(const r of life){
  if(r.archivedAt)items.push({at:timestamp(r.archivedAt),bot:r.id,symbol:r.symbol,category:"Lifecycle",summary:"Archived",detail:"Retired from scheduling."});
  if(r.disposition||r.quarantined||r.actions.includes("preview"))items.push({at:null,bot:r.id,symbol:r.symbol,category:"Reconciliation",summary:r.disposition??r.lifecycle,detail:reasonText(r.reason)||r.reason});
 }
 return items;
}
export function paperEvents(bots:Models["BrokerBotReport"][]){
 const rows:EventRow[]=[];
 for(const b of bots){
  const base={bot:b.id,symbol:b.instrument};
  for(const s of b.signals)rows.push({...base,at:timestamp(String(s.cut)),category:"Signal",summary:s.reason,detail:"Decision cut "+s.cut+" · Target lots · "+(s.lots??"Unavailable")});
  for(const o of b.orders)rows.push({...base,at:null,category:"Order",summary:o.state+" · "+o.reason,detail:o.id+" · "+o.filled+" / "+o.lots+" lots filled"});
  for(const f of b.fills)rows.push({...base,at:timestamp(String(f.cut)),category:"Fill",summary:f.lots+" lots @ "+amount(f.price),detail:"Fill cut "+f.cut+" · "+f.orderId+" · Fee "+amount(f.fee)});
 }
 return rows;
}
type LedgerLayout={broker:string;actions:ReactNode;footer:ReactNode;emptyMessage?:string};
export function Activity({items,recent=false,fees=false,ledger}:{items:EventRow[];recent?:boolean;fees?:boolean;ledger?:LedgerLayout}){
 const [opener,setOpener]=useState<HTMLButtonElement>();
 const [selected,show]=useState<EventRow>();
 const [text,search]=useState(""),[date,day]=useState("");
 const [filter,set]=useState<Record<string,string>>({});
 const keys=["symbol","bot","category"] as const;
 const ordered=items.filter(r=>(!date||r.at?.startsWith(date))&&keys.every(k=>!filter[k]||r[k]===filter[k])&&
  Object.values(r).join(" ").toLowerCase().includes(text.trim().toLowerCase()))
  .sort((a,b)=>(b.at??"").localeCompare(a.at??""));
 return <section className={ledger?"ws-panel windowed-table flight-ledger":recent?"ws-panel":"ws-panel windowed-table"}>
 {ledger?<header className="flight-ledger-header"><div><h2>Event ledger</h2><small>{ledger.broker}</small></div>{ledger.actions}</header>:
  <h2>{recent?"Recent activity":fees?"Reported fills & fees":"Event ledger"}</h2>}
 {!recent&&<div className="ws-fields">
  <input type="search" aria-label="Search events" placeholder="Search evidence" value={text} onChange={e=>search(e.target.value)}/>
  {keys.map(k=><select key={k} value={filter[k]??""} aria-label={"Event "+k} onChange={e=>set({...filter,[k]:e.target.value})}>
   <option value="">All {k==="symbol"?"instruments":k==="bot"?"bots":"categories"}</option>
   {Array.from(new Set([...items.map(r=>r[k]),filter[k]].filter(Boolean))).map(x=><option key={x}>{x}</option>)}
  </select>)}
  <label>UTC <input type="date" value={date} onChange={e=>day(e.target.value)}/></label>
  <button className="terminal-button" onClick={()=>{set({});day("");search("");}}>Clear</button>
 </div>}
 {!ordered.length&&!ledger?<p>No matching observations in this window.</p>:
  <ActivityTable key={JSON.stringify([text,date,filter,fees])} ordered={ordered} fees={fees} recent={recent} emptyMessage={ledger?.emptyMessage} explicitPaging={!!ledger}
   open={(button,row)=>{setOpener(button);show(row);}}/>}
 <small>Available window only. Undated records appear last and are excluded by date filters.</small>
 {ledger?.footer}
 {selected&&<Drawer opener={opener} title={selected.category+" · "+selected.symbol} close={()=>show(undefined)}>
  <strong>{selected.summary}</strong><p>{selected.detail}</p><p>{selected.at??"Time not supplied"}</p><p>{selected.bot||"Account activity without bot attribution"}</p>
 </Drawer>}</section>;
}

function ActivityTable({ordered,fees,recent,open,emptyMessage,explicitPaging}:{
 ordered:EventRow[];fees:boolean;recent:boolean;emptyMessage?:string;explicitPaging:boolean;open:(button:HTMLButtonElement,row:EventRow)=>void;
}){
 const {shown,onScroll,loadMore}=useTableWindow(ordered.length);
 return <>
 <Table onScroll={recent?undefined:onScroll} label="Activity evidence" labels={["Time · UTC","Instrument","Source","Category",fees?"Fee evidence":"Outcome"]}>
 {ordered.slice(0,recent?5:shown).map((r,i)=><tr key={i}>
  <td>{r.at?.replace("T"," ").slice(0,19)??"Undated"}</td><td>{r.symbol}</td><td>{r.bot?r.bot.slice(-8):"Account"}</td>
  <td>{r.category}</td><td><button key={JSON.stringify(r)} className="ws-link" onClick={e=>open(e.currentTarget,r)}>{fees?r.detail:r.summary}</button></td>
 </tr>)}{!ordered.length&&<tr><td colSpan={5}>{emptyMessage??"No matching observations in this window."}</td></tr>}</Table>
 {!recent&&(explicitPaging?<div className="flight-ledger-paging">
  <small role="status">{shown} of {ordered.length} matching records</small>
  <button type="button" className="terminal-button" disabled={shown>=ordered.length} onClick={loadMore}>Load more events</button>
 </div>:<small role="status">{shown} of {ordered.length} matching records</small>)}
 </>;
}
