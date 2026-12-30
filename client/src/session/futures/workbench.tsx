import {useEffect,useState} from "react";
import {DataState} from "@/components/terminal/states";
import type {Mode} from "../workspace";
import {Button,FuturesData,Header,PortfolioFacts,contractLabel,cutLabel,useFuturesAction,useFuturesQuery,type Models} from "./shared";
import {Selector} from "./selection";
import {Records} from "./records";
import {ResearchResult} from "./results";
import {useSessionFoundation} from "../provider";
import {advanceWindow} from "./advance";

function Preview({value,disabled,confirm,clear}:{value:Models["Preview"];disabled:boolean;confirm:()=>void;clear:()=>void}) {
    const [expired,setExpired]=useState(()=>Date.now()>=Date.parse(value.expiresAt));
    useEffect(()=>{
        const expires=Date.parse(value.expiresAt)-Date.now();
        if(expires<=0) {setExpired(true);return;}
        const timer=window.setTimeout(()=>setExpired(true),expires);
        return ()=>window.clearTimeout(timer);
    },[value.expiresAt]);
    const gone=expired||Date.now()>=Date.parse(value.expiresAt);
    return <section className="futures-panel" aria-label="PAPER deployment preview">
        <div className="futures-section-title"><h2>Deployment preview</h2>
            <span>Expires {new Date(value.expiresAt).toLocaleTimeString([],{timeZone:"UTC"})} UTC</span></div>
        <p>{value.selection.contractId} · {value.selection.strategy} · {value.selection.scenario}</p>
        {gone?<DataState state="stale">This preview expired. Select a fresh preview to continue.</DataState>:
            !value.eligible?<DataState state="unavailable">This workspace already has a futures PAPER wallet.</DataState>:
            <p className="futures-caption">Confirmation creates an isolated, stopped virtual wallet.</p>}
        <div className="futures-actions"><Button primary disabled={gone||!value.eligible||disabled} onClick={confirm}>Confirm stopped bot</Button>
            <Button disabled={disabled} onClick={clear}>Discard preview</Button></div>
    </section>;
}

export function Workbench({mode}:{mode:Mode}) {
    const paper=mode==="PAPER",{workspace}=useSessionFoundation();
    const permitted=workspace.snapshot().session?.permissions.includes(paper?"bot.manage":"research.run")===true;
    const resources=useFuturesQuery(mode,"resources",api=>api.resources(mode));
    const catalogue=useFuturesQuery(mode,"catalogue",api=>api.catalogue(mode));
    const action=useFuturesAction();
    const [count,setCount]=useState(""),[selected,setSelected]=useState(""),[preview,setPreview]=useState<Models["Preview"]|null>(null);
    const list=resources.data?.items??[];
    const id=list.some(x=>x.id===selected)?selected:list[0]?.id??"";
    const status=useFuturesQuery(mode,"status:"+id,api=>api.status(mode,id),Boolean(id));
    const portfolio=useFuturesQuery("PAPER","paper-portfolio",api=>api.paperPortfolio(),paper);
    const choose=(choice:Models["Selection"])=>{
        setPreview(null);
        action.run(paper?"Previewing deployment":"Submitting backtest",async(api,signal,key)=>{
            if(paper) {const p=await api.preview(choice,key("preview:"+JSON.stringify(choice)));if(!signal.aborted)setPreview(p);}
            else {const run=await api.submit(choice,key("submit:"+JSON.stringify(choice)));if(!signal.aborted)setSelected(run.id);}
        });
    };
    const {busy,problem}=action;
    const maximum=catalogue.data?.advanceLimit;
    const batch=count===""?maximum:Number(count);
    const validBatch=batch!==undefined&&maximum!==undefined&&Number.isSafeInteger(batch)&&batch>0&&batch<=maximum;
    const process=(s:Models["Status"],all:boolean)=>{
        const limit=all?maximum:batch;
        if(!limit||!maximum||(all?false:!validBatch)) return;
        const statusKey=workspace.viewKey("futures:"+mode+":status:"+s.id);
        action.run("Advancing",async(api,signal,key)=>{
            await advanceWindow(s,{limit,all,signal,step:(cursor,count)=>api.advance(mode,s.id,{fromCursor:cursor,count},key("advance:"+s.id+":"+cursor+":"+count)),
                update:value=>{
                    if(JSON.stringify(workspace.viewKey("futures:"+mode+":status:"+s.id))!==JSON.stringify(statusKey))
                        throw Error("Futures scope changed");
                    workspace.queries.setQueryData(statusKey,value);
                }});
        });
    };
    const transition=(s:Models["Status"],command:Models["Lifecycle"]["action"])=>action.run("Updating "+command,async(api,_signal,key)=>{
        await api.lifecycle(s.id,s.revision,command,key("lifecycle:"+s.id+":"+s.revision+":"+command));
    });
    const controls=(s:Models["Status"])=>{
        const terminal=s.state==="complete"||s.state==="canceled";
        const finished=s.cursor>=s.total;
        const canAdvance=permitted&&!terminal&&!finished&&s.state!=="canceling"&&(!paper||s.state!=="stopped"||s.cursor>0);
        return <section className="futures-panel" aria-label={paper?"PAPER bot control":"Backtest control"}>
            <div className="futures-section-title"><h2>{paper?"Deployment control":"Replay control"}</h2>
                <span className="terminal-mode">{s.state}</span></div>
            <p>{contractLabel(s.contractId,catalogue.data?.contracts??[])} · {s.selection.strategy} · {s.selection.scenario}</p>
            <div className="futures-progress"><label htmlFor="futures-progress">{s.cursor} of {s.total} events</label>
                <progress id="futures-progress" max={s.total} value={Math.min(s.cursor,s.total)}/></div>
            {paper&&permitted&&<div className="futures-actions">
                {s.state==="stopped"&&<Button disabled={Boolean(busy)||finished} onClick={()=>transition(s,"start")}>Start entries</Button>}
                {s.state==="running"&&<Button disabled={Boolean(busy)} onClick={()=>transition(s,"pause")}>Pause entries</Button>}
                {s.state==="paused"&&<Button disabled={Boolean(busy)||finished} onClick={()=>transition(s,"resume")}>Resume entries</Button>}
                {(s.state==="paused"||s.state==="running")&&<Button disabled={Boolean(busy)} onClick={()=>transition(s,"stop")}>Stop entries</Button>}
            </div>}
            <div className="futures-actions">
                {canAdvance&&maximum&&<label className="futures-batch">Events per batch<input aria-label="Events per batch" type="number" min={1} max={maximum}
                    value={count===""?String(maximum):count} disabled={Boolean(busy)} onChange={e=>setCount(e.target.value)}/></label>}
                {canAdvance&&<><Button disabled={Boolean(busy)||!validBatch} onClick={()=>process(s,false)}>Advance one batch</Button>
                    <Button primary disabled={Boolean(busy)||!catalogue.data} onClick={()=>process(s,true)}>Run remaining events</Button></>}
                {busy==="Advancing"&&<Button onClick={action.stop}>Stop advancing</Button>}
                {!paper&&permitted&&!terminal&&<Button disabled={Boolean(busy)} onClick={()=>action.run("Canceling backtest",async(api,_signal,key)=>{
                    await api.cancel(s.id,key("cancel:"+s.id));
                })}>{s.state==="canceling"?"Finish cancellation":"Cancel backtest"}</Button>}
            </div>
            <p className="futures-caption">{paper&&s.state==="paused"?"Entries paused. Protective exits still process on advance. ":
                paper&&s.state==="stopped"?"Entries stopped. Protective supervision requires eligible events to advance. ":""}
                {finished?"The synthetic event stream is exhausted. ":""}Each request processes at most {catalogue.data?.advanceLimit??"the server limit of"} events. Stopping advancement may let the current batch finish.</p>
            <p className="futures-caption">Latest processed cut {s.cursor?cutLabel(s.cut):"awaiting the first event"}</p>
        </section>;
    };
    return <div className="futures-stack">
        <Header title={paper?"Automation Studio":"Alpha Lab"} description={paper?
            "Deploy and supervise strategies on an isolated virtual wallet.":"Replay strategy decisions against a pinned synthetic futures dataset."}>
            <span className="terminal-mode">{mode} · Synthetic</span></Header>
        {!permitted&&<DataState state="unavailable">This session has read-only futures access.</DataState>}
        {problem&&<DataState state="error">{problem}</DataState>}
        {busy&&<p className="futures-caption" role="status">{busy}…</p>}
        <FuturesData query={resources}>{value=><>
            <div className="futures-workbench">
                {permitted&&(!paper||!value.items.length)&&<Selector mode={mode} onChoose={choose} disabled={Boolean(busy)||Boolean(preview)}
                    action={paper?"Preview deployment":"Submit backtest"}/>}
                <div className="futures-stack">
                    {value.items.length>0&&<section className="futures-panel">
                        <label className="futures-resource"> {paper?"PAPER resource":"Backtest run"}
                            <select value={id} disabled={Boolean(busy)} onChange={e=>setSelected(e.target.value)}>
                                {value.items.map((x,i)=><option key={x.id} value={x.id}>
                                    {contractLabel(x.selection.contractId,catalogue.data?.contracts??[])} · {x.selection.scenario} · {i+1}
                                </option>)}</select></label>
                    </section>}
                    {id?<FuturesData query={status}>{controls}</FuturesData>:<section className="futures-panel">
                        <DataState state="empty">{paper?"No futures deployment.":"No futures backtest has been submitted."}</DataState>
                    </section>}
                    {preview&&paper&&!value.items.length&&<Preview key={preview.previewId} value={preview} disabled={Boolean(busy)}
                        clear={()=>setPreview(null)} confirm={()=>action.run("Confirming deployment",async(api,signal,key)=>{
                            const receipt=await api.confirm(preview,key("confirm:"+preview.previewId));
                            if(!signal.aborted){setSelected(receipt.id);setPreview(null);}
                        })}/>}
                </div>
            </div>
            {id&&(!paper&&["complete","canceled"].includes(status.data?.state??"")?<ResearchResult key={id} id={id}/>:
                paper?<><section className="futures-panel"><h2>PAPER portfolio</h2>
                    <FuturesData query={portfolio}>{p=><PortfolioFacts portfolio={p} detail/>}</FuturesData>
                </section><Records key={id} id={id} mode="PAPER" kind="fills"/></>:null)}
        </>}</FuturesData>
    </div>;
}
