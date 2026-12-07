import {useState} from "react";
import {CartesianGrid,Line,LineChart,ResponsiveContainer,Tooltip,XAxis,YAxis} from "recharts";
import {DataState} from "@/components/terminal/states";
import {useSessionFoundation} from "../provider";
import type {DemoProfile,Models} from "../demo-api";
import {commandKey,Fills,identity,measured,money,QueryView,remember,stored,time,useAction,useDemoQuery} from "./common";

function Curves({points}:{points:Models["EquitySample"][]}){
  const currencies=new Set(points.flatMap(point=>[point.equity,point.drawdown].flatMap(value=>"value" in value?[value.value.currency]:[])));
  const currency=currencies.size===1?Array.from(currencies)[0]:null;
  const rows=points.map((row,index)=>({row,index,equity:currency&&"value" in row.equity?Number(row.equity.value.amount):null,
    drawdown:currency&&"value" in row.drawdown?Number(row.drawdown.value.amount):null}));
  return <section className="terminal-panel space-y-4">
    <h2>Equity and drawdown</h2>
    <p>{currency?"Simulated "+currency+" series. Gaps indicate unavailable valuations.":"No single series denomination is available."}</p>
    {currency&&(["equity","drawdown"] as const).map((field)=>(
      <figure key={field} className="min-w-0"><figcaption>{(field==="equity"?"Equity":"Drawdown")+" ("+currency+")"}</figcaption>
        <div aria-hidden="true" className="h-44 min-w-0"><ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{left:5,right:12,top:10,bottom:5}}>
            <CartesianGrid stroke="currentColor" strokeOpacity={0.15}/><XAxis dataKey="index" hide/>
            <YAxis domain={["auto","auto"]} width={58}/><Tooltip labelFormatter={index=>rows[Number(index)]?.row.at??""}/>
            <Line type="linear" dataKey={field} stroke={field==="equity"?"#40b6c8":"#bb7537"} dot={false} isAnimationActive={false}/>
          </LineChart>
        </ResponsiveContainer></div>
      </figure>
    ))}
    <details><summary>Read equity and drawdown data</summary><div className="max-h-64 overflow-auto" tabIndex={0} aria-label="Equity data">
      <table className="demo-table"><thead><tr><th scope="col">Time</th><th scope="col">Equity</th><th scope="col">Drawdown</th></tr></thead>
        <tbody>{rows.map(({row,index})=><tr key={index}><td>{time(row.at)}</td><td>{measured(row.equity)}</td><td>{measured(row.drawdown)}</td></tr>)}</tbody></table>
    </div></details>
  </section>;
}

export default function AlphaLab({profile,session}:{profile:DemoProfile;session:Models["Session"]}){
  const {workspace}=useSessionFoundation(), api=workspace.demo();
  const storage=identity(session)+".last-run";
  const [runId,setRun]=useState(()=>stored(storage));
  const [input,setInput]=useState("");
  const [newExperiment,setNewExperiment]=useState(()=>stored(storage+".attempt"));
  const [fillCursor,setFillCursor]=useState<string>();
  const action=useAction();
  const strategies=useDemoQuery("strategies:BACKTEST",()=>api.strategies("BACKTEST"));
  const instruments=useDemoQuery("instruments:BACKTEST",()=>api.instruments("BACKTEST"));
  const run=useDemoQuery("run:"+runId,()=>api.run(runId),!!runId);
  const completed=run.data?.state==="complete"&&!run.isError;
  const result=useDemoQuery("result:"+runId,()=>api.result(runId),completed);
  const fills=useDemoQuery("replay-fills:"+runId+":"+(fillCursor??""),()=>api.backtestFills(runId,fillCursor),completed);
  const submitted=!!runId;
  const open=(id:string)=>{setRun(id);remember(storage,id);setFillCursor(undefined);};
  const strategy=strategies.isSuccess?strategies.data.items.find(item=>item.strategyVersionId===profile.experiment.strategyVersionId):undefined;
  const instrument=instruments.isSuccess?instruments.data.items.find(item=>item.specId===profile.experiment.specId):undefined;

  return <div className="space-y-5">
    <header><h1>Alpha Lab</h1><p>BACKTEST · Synthetic market observations · Isolated replay wallet</p></header>
    <div className="demo-grid">
      <section className="terminal-panel space-y-4">
        <h2>Replay experiment</h2>
        <QueryView query={strategies}>{()=>strategy?<p>{strategy.label} · {strategy.version}</p>:<DataState state="unavailable">Strategy unavailable.</DataState>}</QueryView>
        <QueryView query={instruments}>{()=>instrument?<p>{instrument.label} · {profile.experiment.timeframe}</p>:<DataState state="unavailable">Instrument unavailable.</DataState>}</QueryView>
        <dl className="demo-facts">
          <dt>Window</dt><dd>{time(profile.experiment.fromTime)} – {time(profile.experiment.toTime)}</dd>
          <dt>Opening capital</dt><dd>{money(profile.experiment.initialCapital)}</dd>
          <dt>Simulator</dt><dd>{profile.experiment.simulatorVersion}</dd>
          <dt>Cost model</dt><dd>{profile.experiment.costModelId}</dd>
        </dl>
        <button className="terminal-button" disabled={action.busy||!strategy||!instrument} onClick={()=>action.execute(async()=>{
          const key=commandKey(storage+".submit."+newExperiment);
          const operation=await api.submit(profile.experiment,key);
          if(operation.resource)open(operation.resource.id);
        })}>{submitted?"Reopen submitted experiment":"Submit backtest"}</button>
        {completed&&<button className="terminal-button ms-2" disabled={action.busy} onClick={()=>{
          const attempt=crypto.randomUUID();remember(storage+".attempt",attempt);setNewExperiment(attempt);open("");
        }}>New experiment</button>}
        <form className="flex flex-wrap gap-2 items-end" onSubmit={event=>{event.preventDefault();open(input.trim().toLowerCase());}}>
          <label className="grid gap-1">Existing run ID
            <input className="terminal-button text-left" value={input} onChange={event=>setInput(event.target.value)}
              pattern="[a-fA-F0-9-]{36}" required />
          </label><button className="terminal-button" disabled={action.busy}>Open run</button>
        </form>
      </section>
      <section className="terminal-panel space-y-3">
        <h2>Run status</h2>
        {submitted?<QueryView query={run}>{value=><>
          <p role="status">{value.state}{value.progressPct===undefined?"":" · "+value.progressPct+"%"}</p>
          {value.progressPct!==undefined&&<progress aria-label="Replay progress" value={value.progressPct} max={100} className="w-full"/>}
          <p className="break-all">{value.runId}</p><p>{time(value.asOf)}</p>
          <button className="terminal-button" disabled={action.busy||!["queued","running"].includes(value.state)} onClick={()=>action.execute(async()=>{
            await api.replay(value.runId);await run.refetch();
          })}>Advance replay</button>
          <button className="terminal-button ms-2" disabled={action.busy} onClick={()=>{void run.refetch();}}>Check status</button>
        </>}</QueryView>:<DataState state="empty">Submit or open a granted run.</DataState>}
      </section>
    </div>
    {action.problem&&<DataState state="error">{action.problem}</DataState>}
    {completed&&<QueryView query={result}>{value=><>
      <section className="terminal-panel space-y-3"><h2>Completed simulation</h2>
        <dl className="demo-facts"><dt>Net P&amp;L</dt><dd>{measured(value.netPnl)}</dd><dt>Fees</dt><dd>{measured(value.costs)}</dd>
          <dt>Provenance</dt><dd>{value.datasetOrigin}</dd><dt>Result digest</dt><dd className="break-all">{value.resultHash}</dd></dl>
        <ul>{value.limitations.map(label=><li key={label}>{label}</li>)}</ul>
      </section>
      <Curves points={value.points}/>
    </>}</QueryView>}
    {completed&&<section className="terminal-panel"><QueryView query={fills}>{page=><>
      <Fills rows={page.items} instrument={instrument}/>
      {fillCursor&&<button className="terminal-button" onClick={()=>setFillCursor(undefined)}>First page</button>}
      {page.nextCursor&&<button className="terminal-button" onClick={()=>setFillCursor(page.nextCursor)}>Next fills</button>}
    </>}</QueryView></section>}
  </div>;
}
