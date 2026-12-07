import {useEffect,useState} from "react";
import {DataState} from "@/components/terminal/states";
import {useSessionFoundation} from "../provider";
import type {DemoProfile,Models} from "../demo-api";
import {commandKey,Fills,identity,measured,money,QueryView,time,useAction,useDemoQuery} from "./common";

type Props={profile:DemoProfile;session:Models["Session"]};

export function AutomationStudio({profile,session}:Props){
  const {workspace}=useSessionFoundation(),api=workspace.demo();
  const bots=useDemoQuery("bots",api.bots);
  const [preview,setPreview]=useState<Models["Preview"]>();
  const [expired,setExpired]=useState(false);
  const [mark,setMark]=useState<{cursor:number;exhausted?:boolean}>();
  const [ack,setAck]=useState(false);
  const action=useAction();
  useEffect(()=>{
    if(!preview) return;
    const timer=setTimeout(()=>setExpired(true),Math.max(0,Date.parse(preview.expiresAt)-Date.now()));
    return ()=>clearTimeout(timer);
  },[preview]);
  const draft=profile.paperDraft,storage=identity(session)+"."+profile.paperAccountId;
  const refresh=async()=>{await workspace.queries.invalidateQueries();};
  return <div className="space-y-5">
    <header><h1>Automation Studio</h1><p>PAPER · Synthetic source · Simulated execution</p></header>
    {action.problem&&<DataState state="error">{action.problem}</DataState>}
    <QueryView query={bots}>{page=>{
      const bot=page.items[0];
      return bot?<section className="terminal-panel space-y-4">
        <h2>{bot.draft.name}</h2>
        <dl className="demo-facts"><dt>Desired state</dt><dd>{bot.desired}</dd><dt>Worker state</dt><dd>{bot.runtime}</dd>
          <dt>Revision</dt><dd>{bot.revision}</dd><dt>Simulated as of</dt><dd>{time(bot.asOf)}</dd></dl>
        <div className="flex flex-wrap gap-2" aria-label="Bot lifecycle">
          {([
            {label:bot.desired==="stopped"?"Start bot":"Resume entries",desired:"running",enabled:bot.desired!=="running"},
            {label:"Pause entries",desired:"paused",enabled:bot.desired==="running"},
            {label:"Stop bot",desired:"stopped",enabled:bot.desired!=="stopped"}
          ] as const).map(({label,desired,enabled})=><button key={desired} className="terminal-button" disabled={action.busy||!enabled}
            onClick={()=>action.execute(async()=>{
              await api.lifecycle(bot,desired,commandKey(storage+"."+bot.botId+"."+bot.revision+"."+desired));await refresh();
            })}>{label}</button>)}

        </div>
        <div className="space-y-2">
          <p>Pausing entries and stopping a bot leave existing exposure under supervision.</p>
          <label className="flex items-start gap-2"><input type="checkbox" checked={ack} disabled={action.busy||bot.desired!=="running"}
            onChange={event=>setAck(event.target.checked)}/>Acknowledge feed gaps for this batch</label>
          <button className="terminal-button" disabled={action.busy||mark?.exhausted} onClick={()=>{
            const acknowledged=ack&&bot.desired==="running";setAck(false);
            action.execute(async()=>{const value=await api.forward(acknowledged);setMark(value);await refresh();});
          }}>Advance synthetic feed</button>
          {mark&&<p role="status">{mark.exhausted?"Feed exhausted":"Forward cursor "+mark.cursor}</p>}
        </div>
      </section>:<section className="terminal-panel space-y-4">
        <h2>Review PAPER deployment</h2>
        <p>{draft.name} · {draft.timeframe} · Maximum {draft.targetLots} lots</p>
        <dl className="demo-facts"><dt>Allocation limit</dt><dd>{money(draft.risk.maxAllocation)}</dd>
          <dt>Loss limit</dt><dd>{money(draft.risk.maxLoss)}</dd></dl>
        <p>Preview holds no funds. Confirmation creates a stopped bot.</p>
        <div className="flex flex-wrap gap-2">
          <button className="terminal-button" disabled={action.busy} onClick={()=>action.execute(async()=>{const value=await api.preview(draft);setExpired(false);setPreview(value);})}>Preview bot</button>
          {preview?.eligible&&preview.previewId&&!expired&&<button className="terminal-button" disabled={action.busy}
            onClick={()=>action.execute(async()=>{
              await api.confirm(preview,commandKey(storage+".confirm."+preview.previewId));
              setPreview(undefined);await refresh();
            })}>Confirm stopped bot</button>}
        </div>
        {preview&&<div role="status"><p>{expired?"Preview expired":preview.eligible?"Eligible preview":"Preview unavailable"} · Expires {time(preview.expiresAt)}</p>
          <p>{measured(preview.estimate)}</p>
          {preview.issues.map(issue=><p key={issue.code+issue.pointer}>{issue.message}</p>)}
        </div>}
      </section>;
    }}</QueryView>
  </div>;
}

export function PortfolioView({heading="Portfolio Intelligence",showFills=true}:{heading?:string;showFills?:boolean}){
  const {workspace}=useSessionFoundation(),api=workspace.demo();
  const [cursor,setCursor]=useState<string>();
  const book=useDemoQuery("portfolio",api.portfolio);
  const metadata=useDemoQuery("instruments:PAPER",()=>api.instruments("PAPER"),showFills);
  const fills=useDemoQuery("paper-fills:"+(cursor??""),()=>api.fills(cursor),showFills);
  return <div className="space-y-5">
    <header><h1>{heading}</h1><p>PAPER · Confirmed simulated accounting</p></header>
    <section className="terminal-panel space-y-3">
      <h2>Portfolio ledger</h2>
      <QueryView query={book}>{data=><>
        <dl className="demo-facts">
          <dt>Equity</dt><dd>{measured(data.equity)}</dd><dt>Realized P&amp;L</dt><dd>{measured(data.pnl.realized)}</dd>
          <dt>Unrealized P&amp;L</dt><dd>{measured(data.pnl.unrealized)}</dd><dt>Net P&amp;L</dt><dd>{measured(data.pnl.net)}</dd>
          <dt>Fees</dt><dd>{measured(data.pnl.fees)}</dd>
          {data.balances.map(balance=><div className="contents" key={balance.currency}>
            <dt>Available {balance.currency}</dt><dd>{measured(balance.available)}</dd>
            <dt>Reserved {balance.currency}</dt><dd>{measured(balance.reserved)}</dd>
          </div>)}
        </dl>
        <p>Ledger sequence {data.sequence} · Simulated as of {time(data.asOf)}</p>
      </>}</QueryView>
    </section>
    {showFills&&<section className="terminal-panel space-y-3"><QueryView query={fills}>{page=><>
      <Fills rows={page.items} instrument={metadata.isSuccess?metadata.data.items[0]:undefined}/>
      {cursor&&<button className="terminal-button" onClick={()=>setCursor(undefined)}>First page</button>}
      {page.nextCursor&&<button className="terminal-button" onClick={()=>setCursor(page.nextCursor)}>Next fills</button>}
    </>}</QueryView></section>}
  </div>;
}
export function RiskView({profit=false}:{profit?:boolean}){
  const {workspace}=useSessionFoundation(),api=workspace.demo();
  const [cursor,setCursor]=useState<string>();
  const protection=useDemoQuery("protection",api.protection);
  const reserves=useDemoQuery("reserves:"+(cursor??""),()=>api.reservations(cursor),!profit);
  return <div className="space-y-5">
    <header><h1>{profit?"Profit Manager":"Risk Guardian"}</h1><p>PAPER · Synthetic protection monitoring</p></header>
    <section className="terminal-panel space-y-3"><h2>Protective coverage</h2>
      <QueryView query={protection}>{value=><>
        <p role="status"><strong>{value.status}</strong> · {value.freshness}</p>
        <p>{value.reason}</p><p>Observation as of {time(value.asOf)}</p>
      </>}</QueryView>
    </section>
    {!profit&&<section className="terminal-panel space-y-3"><h2>Reservations</h2>
      <QueryView query={reserves}>{page=><>
        {page.items.length?<ul className="space-y-2">{page.items.map(item=><li key={item.reserveId}>
          {item.kind.replace("_"," ")} · {"remaining" in item?money(item.remaining):item.remainingLots+" lots"}
        </li>)}</ul>:<DataState state="empty">No recorded reservations.</DataState>}
        {cursor&&<button className="terminal-button" onClick={()=>setCursor(undefined)}>First page</button>}
        {page.nextCursor&&<button className="terminal-button" onClick={()=>setCursor(page.nextCursor)}>Next reservations</button>}
      </>}</QueryView>
    </section>}
  </div>;
}
export function FlightRecorder(){
  const {workspace}=useSessionFoundation(),api=workspace.demo();
  const [cursor,setCursor]=useState<string>();
  const audit=useDemoQuery("audit:"+(cursor??""),()=>api.audit(cursor));
  return <div className="space-y-5">
    <header><h1>Flight Recorder</h1><p>PAPER · Scoped operational and ledger events</p></header>
    <section className="terminal-panel space-y-3"><h2>Audit history</h2>
      <QueryView query={audit}>{page=><>
        {page.items.length?<ol className="divide-y">{page.items.map(item=><li key={item.auditId} className="py-3">
          <p className="break-words"><strong>{item.action}</strong> · {time(item.at)}</p><p>{item.reason}</p>
          {!!item.links.length&&<details><summary>Trace references</summary><ul>{item.links.map(link=><li key={link.kind+link.id} className="break-all">{link.kind} · {link.id}</li>)}</ul></details>}
        </li>)}</ol>:<DataState state="empty">No audit events recorded.</DataState>}
        {cursor&&<button className="terminal-button" onClick={()=>setCursor(undefined)}>First page</button>}
        {page.nextCursor&&<button className="terminal-button" onClick={()=>setCursor(page.nextCursor)}>Next audit events</button>}
      </>}</QueryView>
    </section>
  </div>;
}
