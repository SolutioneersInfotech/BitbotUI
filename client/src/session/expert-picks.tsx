import {LabPicks} from "./lab-picks";
import {DiscoveryPicks} from "./discovery-picks";
import {categoryName,PickRefresh,PickStrategyGuide,PickStrategySelect,pickReason} from "./pick-presentation";
import {strategyName} from "./strategy-registry";
import {MarketScannerSettings} from "./picks-settings";
import {MarketPicks} from "./market-picks";
import {standardEnabled} from "./demo-gate";
import PickChart from "./pick-chart-comparison";
import {authorizedFrame} from "./pick-chart-state";
import {useEffect,useRef,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {Link,useLocation,useSearch} from "wouter";
import {Dialog,DialogContent,DialogDescription,DialogTitle} from "@/components/ui/dialog";
import {DataState} from "@/components/terminal/states";
import {formatDecimal} from "@/components/terminal/financial";
import {useSessionFoundation} from "./provider";
import {pickAlertCommand,publicPickParameters,type ExpertPick,type PickFilters,type PickCommand} from "./picks-api";
import "./expert-picks.css";

function when(value:string|number){return new Date(value).toLocaleString(undefined,{timeZoneName:"short"});}
const text=(value:unknown)=>typeof value==="string"?value:"Unavailable";
function Outcome({value}:{value:unknown}){
    if(!value||typeof value!=="object")return null;
    const row=value as Record<string,unknown>;
    return <li>{text(row.kind)} · {text(row.quality)} · {text(row.basis)}{typeof row.observedAt==="string"?" · "+when(row.observedAt):""}</li>;
}
function Opportunity({pick,busy,onAlert,onPreview}:{pick:ExpertPick;busy:boolean;onAlert:(opener:HTMLButtonElement)=>void;onPreview:(opener:HTMLButtonElement)=>void}){
    const [copied,setCopied]=useState(false),[showCopy,setShowCopy]=useState(false);
    const copyField=useRef<HTMLTextAreaElement>(null);
    useEffect(()=>{if(showCopy){copyField.current?.focus();copyField.current?.select();}},[showCopy]);
    const parameters=JSON.stringify(publicPickParameters(pick),null,2);
    async function copy(){
        try{await navigator.clipboard.writeText(parameters);setCopied(true);}
        catch{setShowCopy(true);copyField.current?.focus();copyField.current?.select();}
    }
    return <article className="terminal-panel pick-card" aria-label={(pick.symbol??pick.instrumentId)+" "+strategyName(pick.strategyId)}>
        <header><div><p className="pick-eyebrow"><span className="pick-source-pill">SIMULATED</span> {categoryName(pick.category)} · {pick.timeframe??"Timeframe unavailable"}</p>
            <h3>{pick.symbol??pick.instrumentId} <span className={pick.direction==="BUY"?"pick-buy":"pick-sell"}>{pick.direction}</span></h3>
            <p>Signal {when(pick.effectiveAt)} · {strategyName(pick.strategyId)} · Revision {pick.revision} · <span className="pick-status-pill">{pick.status}</span></p></div>
            <div className="pick-score"><strong>{pick.score.points}/100</strong><span>Heuristic, not probability</span></div></header>
        <dl className="pick-levels">
            <div className="pick-entry"><dt>Hypothetical entry range · USD</dt><dd>{formatDecimal(pick.entryRange.low)} – {formatDecimal(pick.entryRange.high)}</dd></div>
            <div><dt>Hypothetical stop · USD</dt><dd>{formatDecimal(pick.stop)}</dd></div>
            {pick.targets.map((target,i)=><div key={target.id}><dt>Target {i+1} · USD</dt>
                <dd>{formatDecimal(target.price)} <small>{formatDecimal(target.rewardPerRisk)} R</small></dd></div>)}
        </dl>
        <p className="pick-caption">Unavailable: suggested leverage, expected ROE and calibrated probability.</p>
        <p className="pick-reason">{pickReason(pick.reason)}</p>
        <p className="pick-caption">Valid until {when(pick.expiresAt)} · Published cut {when(pick.effectiveAt)}</p>
        <div className="pick-actions">
            <Link className="terminal-button" href={"/analysis?pickId="+encodeURIComponent(pick.pickId)+"&revision="+encodeURIComponent(pick.revision)}>View chart</Link>
            <button className="terminal-button" type="button" onClick={()=>void copy()}>{copied?"Parameters copied":"Copy Parameters"}</button>
            <button className="terminal-button" type="button" disabled={busy} onClick={e=>onAlert(e.currentTarget)}>Set Alert</button>
            <button className="terminal-button" type="button" disabled={busy} onClick={e=>onPreview(e.currentTarget)}>PAPER preview</button>
        </div>
        {copied&&<span className="sr-only" role="status">Parameters copied.</span>}
        {showCopy&&<label>Copy these parameters<textarea ref={copyField} readOnly value={parameters} rows={8} onFocus={e=>e.currentTarget.select()}/></label>}
        <details><summary>Provenance and hypothetical history</summary>
            <dl className="pick-provenance"><dt>Strategy version</dt><dd>{pick.strategyId}</dd><dt>Instrument revision</dt><dd>{pick.instrumentId}</dd><dt>Features</dt><dd>{text(pick.featureVersion)}</dd>
                <dt>Observation basis</dt><dd>{text(pick.basis)}</dd><dt>Score policy</dt><dd>{pick.score.policyVersion}</dd>
                <dt>Manifest</dt><dd>{text(pick.manifestHash)}</dd></dl>
            {pick.revisions?.length?<ol>{pick.revisions.map((revision,i)=><li key={i}>
                Revision {text(revision.revision)} · {text(revision.event)} · {text(revision.reason)}
            </li>)}</ol>:null}
            <p>Observed levels describe a hypothetical plan. Actual fills are recorded separately in the portfolio.</p>
            {pick.historicalOutcomes?.length?<ul>{pick.historicalOutcomes?.map((o,i)=><Outcome key={i} value={o}/>)}</ul>:<p>No hypothetical observations recorded.</p>}
        </details>
    </article>;
}

function LockedSource({kind}:{kind:"market"|"lab"|"private"|"settings"|"discovery"}){
    const description={
        market:"Market-driven picks require Expert Picks read permission and explicitly approved market data rights. A broker connection is not required.",
        lab:"Private LAB replay requires Expert Picks read permission and an authorized primary PAPER workspace.",
        private:"Workspace-specific picks, charts and notifications require Expert Picks read permission.",
        settings:"Scanner settings require Expert Picks read permission and separately approved scanner rights.",
        discovery:"Synthetic discovery requires catalogue read permission.",
    }[kind];
    return <section className="terminal-page expert-picks"><div className="terminal-panel pick-source-summary">
        <div><h2>{kind==="market"?"Market-driven coverage":kind==="lab"?"LAB replay":kind==="settings"?"Scanner settings":"Source unavailable"}</h2>
        <p>{description}</p><p>No unauthorized opportunities or trading actions are shown. You can review your workspace access with your administrator.</p>
        <div className="pick-actions"><Link href="/expert-picks" className="terminal-button">Explore simulation discovery</Link><Link href="/settings" className="terminal-button">Workspace settings</Link></div></div>
    </div></section>;
}

export default function ExpertPicks(){
    const {workspace}=useSessionFoundation();
    const permissions=workspace.snapshot().session?.permissions??[];
    const picks=permissions.includes("picks.read"),alerts=permissions.includes("notifications.manageOwn");
    const params=new URLSearchParams(useSearch());
    const hasPick=params.has("pickId"),settings=params.get("view")==="settings"&&!hasPick;
    const manual=hasPick||params.get("view")==="simulation"&&picks;
    const market=params.get("view")==="market"&&!hasPick;
    const lab=params.get("view")==="lab"&&!hasPick;
    const discovery=!settings&&!manual&&!market&&!lab;
    if(!standardEnabled)return <Simulation standalone/>;
    return <>
      <header className="terminal-page picks-discovery-header">
        <div><h1>Expert Picks</h1><p>Explore strategy-generated ideas with evidence. Hypothetical observations, not investment recommendations or execution instructions.</p></div>
        <nav className="pick-source-nav" aria-label="Expert Picks source">
          <Link className="pick-source-tab" href="/expert-picks" aria-label="Simulation discovery" aria-current={discovery?"page":undefined}><strong>Simulation discovery</strong><small>Fixed synthetic dataset</small></Link>
          <Link className="pick-source-tab" href="/expert-picks?view=market" aria-label="Delta TESTNET" aria-current={market?"page":undefined}><strong>Market-driven</strong><small>Delta TESTNET · approved rights</small></Link>
          <Link className="pick-source-tab" href="/expert-picks?view=lab" aria-label="LAB replay · automatic" aria-current={lab?"page":undefined}><strong>LAB replay</strong><small>Private synthetic checkpoints</small></Link>
        </nav>
        {picks&&<nav className="pick-secondary-nav" aria-label="Workspace picks tools">
          <Link href="/expert-picks?view=simulation" aria-current={manual?"page":undefined}>Workspace simulation</Link>
          {alerts&&<Link href="/expert-picks?view=simulation&section=inbox">Inbox &amp; preferences</Link>}
          <Link href="/expert-picks?view=settings" aria-current={settings?"page":undefined}>Scanner settings</Link>
        </nav>}
      </header>
      {settings?(picks?<MarketScannerSettings/>:<LockedSource kind="settings"/>):
        hasPick&&!picks?<LockedSource kind="private"/>:
        manual?(picks?<Simulation/>:<LockedSource kind="private"/>):
        market?(picks?<MarketPicks/>:<LockedSource kind="market"/>):
        lab?(picks?<LabPicks/>:<LockedSource kind="lab"/>):
        <DiscoveryPicks workspacePicks={picks}/>}
    </>;
}

function Simulation({standalone=false}:{standalone?:boolean}){
    const {workspace}=useSessionFoundation();
    const canWrite=workspace.snapshot().session?.permissions.includes("notifications.manageOwn");
    const search=useSearch(),[,navigate]=useLocation();
    const inbox=useRef<HTMLElement>(null),alertOpener=useRef<HTMLButtonElement|null>(null),previewOpener=useRef<HTMLButtonElement|null>(null);
    const deferredFocus=useRef<{opener:HTMLButtonElement;fallback:HTMLElement}>();
    const [filters,setFilters]=useState<PickFilters>({}),[busy,setBusy]=useState(false),[problem,setProblem]=useState("");
    const [alert,setAlert]=useState(false),[alertPick,setAlertPick]=useState<ExpertPick|null>(null),[consent,setConsent]=useState(false),[preview,setPreview]=useState<unknown>(),[previewOpen,setPreviewOpen]=useState(false);
    const query=useQuery({queryKey:[...workspace.viewKey("expert-picks"),filters],queryFn:()=>workspace.expertPicks(filters),retry:false,
        enabled:q=>(q.state.error as {status?:number}|null)?.status!==403,
        refetchInterval:q=>(q.state.error as {status?:number}|null)?.status===403?false:10000,refetchIntervalInBackground:false});
    const {data}=query;
    useEffect(()=>{
        const selected=new URLSearchParams(search).get("pickId");
        setFilters(selected?{id:selected}:{});
    },[search]);
    useEffect(()=>workspace.onReset(()=>{
        deferredFocus.current=undefined;
        setFilters({});setPreview(undefined);setPreviewOpen(false);setAlert(false);setAlertPick(null);setConsent(false);setProblem("");
    }),[workspace]);
    // The notification centre explicitly links to the inbox, not the default
    // LAB route. Wait for the authorized board, then focus the actual section.
    useEffect(()=>{
        const params=new URLSearchParams(search);
        if(params.get("section")!=="inbox"||Object.keys(filters).length||!data||!query.isSuccess)return;
        const frame=requestAnimationFrame(()=>{
            inbox.current?.focus({preventScroll:true});
            inbox.current?.scrollIntoView({block:"start"});
            params.delete("section");
            navigate("/expert-picks?"+params.toString(),{replace:true});
        });
        return ()=>cancelAnimationFrame(frame);
    },[search,data,filters,query.isSuccess,navigate]);
    // A preview can become visible before its background board refresh ends.
    // Close immediately, but don't strand keyboard focus or enable the opener
    // early. Restore it only when the same control is valid and the user has
    // not left the safe fallback. Another dialog or workspace cancels it.
    useEffect(()=>{
        function cancel(event:FocusEvent){
            if(deferredFocus.current&&event.target!==deferredFocus.current.fallback)deferredFocus.current=undefined;
        }
        document.addEventListener("focusin",cancel);
        return ()=>document.removeEventListener("focusin",cancel);
    },[]);
    useEffect(()=>{
        const pending=deferredFocus.current;
        if(!pending)return;
        if(alert||previewOpen||!canWrite){deferredFocus.current=undefined;return;}
        if(busy)return;
        deferredFocus.current=undefined;
        if(document.activeElement===pending.fallback&&pending.opener.isConnected&&!pending.opener.disabled)pending.opener.focus();
    },[busy,alert,previewOpen,canWrite]);
    function openAlert(opener:HTMLButtonElement,pick:ExpertPick|null){
        deferredFocus.current=undefined;
        alertOpener.current=opener;setProblem("");setConsent(false);setAlertPick(pick);setAlert(true);
    }
    function restoreFocus(event:Event,opener:HTMLButtonElement|null){
        event.preventDefault();deferredFocus.current=undefined;
        if(opener?.isConnected&&!opener.disabled){opener.focus();return;}
        const fallback=document.getElementById("terminal-content");
        fallback?.focus();
        if(opener?.isConnected&&opener.disabled&&busy&&canWrite&&fallback&&document.activeElement===fallback)
            deferredFocus.current={opener,fallback};
    }
    function resetFilters(){
        setFilters({});
        const params=new URLSearchParams(search);
        if(params.has("pickId")){
            params.delete("pickId");params.set("view","simulation");
            navigate("/expert-picks?"+params.toString(),{replace:true});
        }
    }
    async function command(value:PickCommand):Promise<boolean>{
        if(busy||!canWrite)return false;
        setBusy(true);setProblem("");
        try{const result=await workspace.expertPicks({},value);if(value.action==="publish"){workspace.queries.setQueryData([...workspace.viewKey("expert-picks"),{}],result);setFilters({});return true;}if(value.action==="preview"){if(result.preview==null){setProblem("No authorized preview was returned. Refresh the pick and try again.");return false;}setPreview(result.preview);}await query.refetch();return true;}
        catch{setProblem("The operation is unavailable. Refresh the pick and check your current scope.");return false;}
        finally{setBusy(false);}
    }
    const facets=data?.facets;
    const catalog=facets&&typeof facets==="object"?facets as Record<string,unknown>:undefined;
    const categories=Array.isArray(catalog?.categories)?catalog.categories.filter((x):x is string=>typeof x==="string"):
        Array.from(new Set(data?.items.map(p=>p.category).filter((x):x is string=>typeof x==="string")??[]));
    const advertised=Array.isArray(catalog?.strategies)?catalog.strategies.filter((x):x is string=>typeof x==="string"):
        Array.from(new Set(data?.items.map(p=>p.strategyId)??[]));
    if(filters.category&&!categories.includes(filters.category))categories.unshift(filters.category);
    function filter(key:"category"|"strategyId"|"direction",value:string){
        setFilters(previous=>{const next={...previous,[key]:value};delete next.cursor;if(!value)delete next[key];return next;});
    }
    return <section className="expert-picks terminal-page">
        <header className="picks-heading"><div>{standalone?<h1>Expert Picks</h1>:<h2>Workspace simulation</h2>}<p>Strategy-generated synthetic opportunities · PAPER observation plans</p></div>
            <div className="pick-actions"><button type="button" className="terminal-button" disabled={!canWrite||busy||query.isPending} onClick={()=>void command({action:"publish"})}>{busy?"Working…":"Run synthetic analysis"}</button>
            <PickRefresh pending={query.isFetching} refresh={()=>void query.refetch({cancelRefetch:false})}/></div></header>
        {!canWrite&&<p>Read-only access. Ask your administrator for notification management permission to publish, preview or manage alerts.</p>}
        <div className="terminal-panel picks-filters">
            <label>Market category<select value={filters.category??""} onChange={e=>filter("category",e.target.value)}>
                <option value="">All categories</option>{categories.map(x=><option key={x} value={x}>{categoryName(x)}</option>)}</select></label>
            <PickStrategySelect selected={filters.strategyId??""} advertised={advertised} change={value=>filter("strategyId",value)}/>
            <label>Direction<select value={filters.direction??""} onChange={e=>filter("direction",e.target.value)}>
                <option value="">Both directions</option><option value="BUY">BUY</option><option value="SELL">SELL</option></select></label>
            <button type="button" className="terminal-button" onClick={resetFilters}>Reset filters</button>
        </div>
        {filters.strategyId&&<PickStrategyGuide selected={filters.strategyId} advertised={advertised} source="synthetic"/>}
        {problem&&!alert&&!previewOpen&&<DataState state="error">{problem}</DataState>}
        {query.isPending?<DataState state="loading">Loading authorized picks…</DataState>:query.isError?
            <DataState state="error" retry={()=>void query.refetch()}>Expert Picks are unavailable in the current workspace.</DataState>:
            data&&<>
                <p className="pick-caption">{data.count} matching opportunities · Simulation · No qualified probability or expected-return model{typeof data.asOf==="string"?" · As of "+when(data.asOf):""}</p>
                {!data.items.length?<DataState state="empty">{canWrite?"No picks match this authorized view. Run synthetic analysis or change the filters.":"No synthetic picks match this authorized view. Change filters or wait for an authorized publication."}</DataState>:
                    <div className="picks-grid">{data.items.map(pick=><Opportunity key={pick.pickId+pick.revision} pick={pick} busy={busy||!canWrite}
                        onAlert={opener=>openAlert(opener,pick)} onPreview={opener=>{deferredFocus.current=undefined;previewOpener.current=opener;setPreview(undefined);setProblem("");setPreviewOpen(true);void command({action:"preview",id:pick.pickId,revision:pick.revision});}}/>)}</div>}
                <div className="pick-actions"><button className="terminal-button" type="button" disabled={!filters.cursor} onClick={()=>setFilters(({cursor:_,...rest})=>rest)}>First page</button>
                    <button className="terminal-button" type="button" disabled={!data.nextCursor} onClick={()=>setFilters(previous=>({...previous,cursor:data.nextCursor!}))}>Next page</button></div>
                {!filters.strategyId&&<PickStrategyGuide selected="" advertised={advertised} source="synthetic"/>}
                <section ref={inbox} tabIndex={-1} id="in-app-inbox" className="terminal-panel pick-inbox" aria-label="In-app notifications"><header><h2>In-app inbox</h2>
                    <button className="terminal-button" disabled={!canWrite||busy} onClick={e=>openAlert(e.currentTarget,null)}>Notification preferences</button></header>
                    <p>{data.subscribed?"In-app alerts enabled for the saved subscription":"Pick notifications are off"}. External channels are unavailable.</p>
                    {!data.notifications.length?<p>No notifications in this scope.</p>:<ul>{data.notifications.map(n=><li key={n.id}>
                        {typeof n.pickId==="string"?<Link href={"/expert-picks?pickId="+encodeURIComponent(n.pickId)}>Synthetic pick update</Link>:<span>Workspace event</span>}
                        {Array.isArray(n.reasons)&&<span>{n.reasons.filter((r):r is string=>typeof r==="string").join(", ")}</span>}
                        <span>{n.read?"Read":"Unread"}</span><button className="terminal-button" disabled={!canWrite||busy||n.read} onClick={()=>void command({action:"read",id:n.id})}>Mark read</button>
                    </li>)}</ul>}
                    <div className="pick-actions"><button type="button" className="terminal-button" disabled={!filters.noticeCursor} onClick={()=>setFilters(({noticeCursor:_,...rest})=>rest)}>First inbox page</button>
                        <button type="button" className="terminal-button" disabled={typeof data.notificationNextCursor!=="string"} onClick={()=>setFilters(previous=>({...previous,noticeCursor:String(data.notificationNextCursor)}))}>Next inbox page</button></div>
                </section>
            </>}
        <Dialog open={alert} onOpenChange={setAlert}>
          <DialogContent className="ws-drawer pick-dialog" onKeyDown={event=>{if(event.key==="Escape"&&!event.defaultPrevented){event.preventDefault();event.stopPropagation();setAlert(false);}}} onCloseAutoFocus={event=>restoreFocus(event,alertOpener.current)}>
            <DialogTitle>Alert subscription</DialogTitle>
            <DialogDescription>{alertPick?"Receive future in-app updates for this pick.":"Receive future simulated pick events across this workspace."} Existing publications are excluded.</DialogDescription>
            <section className="pick-preferences" aria-label="Alert subscription">
              {alertPick&&<p><strong>{alertPick.symbol??alertPick.instrumentId}</strong> · {alertPick.strategyId} · {alertPick.timeframe}<br/>Pick {alertPick.pickId}</p>}
              <p>Saving replaces the current in-app subscription preference.</p>
              <label><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> I consent to in-app opportunity notifications.</label>
              {problem&&<DataState state="error">{problem}</DataState>}
              <div className="pick-actions"><button className="terminal-button" disabled={!canWrite||!consent||busy} onClick={()=>void command(pickAlertCommand(alertPick?.pickId??null)).then(saved=>{if(saved)setAlert(false);})}>Enable in-app alerts</button>
                  <button className="terminal-button" disabled={!canWrite||busy} onClick={()=>void command({action:"subscribe",enabled:false}).then(saved=>{if(saved)setAlert(false);})}>Unsubscribe</button>
                  <button className="terminal-button" onClick={()=>setAlert(false)}>Close preferences</button></div>
            </section>
          </DialogContent>
        </Dialog>
        <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
          <DialogContent className="ws-drawer pick-dialog" onKeyDown={event=>{if(event.key==="Escape"&&!event.defaultPrevented){event.preventDefault();event.stopPropagation();setPreviewOpen(false);}}} onCloseAutoFocus={event=>restoreFocus(event,previewOpener.current)}>
            <DialogTitle>PAPER parameter preview</DialogTitle>
            <DialogDescription>This preview carries no execution authority. Review the server’s eligibility and risk reasons.</DialogDescription>
            <section aria-label="PAPER parameter preview">
              {problem?<DataState state="error">{problem}</DataState>:preview===undefined?
                <DataState state="loading">Reading the authorized preview…</DataState>:<pre className="pick-json">{JSON.stringify(preview,null,2)}</pre>}
              <button className="terminal-button" onClick={()=>setPreviewOpen(false)}>Close preview</button>
            </section>
          </DialogContent>
        </Dialog>
    </section>;
}

export function PickChartHandoff(){
    const search=useSearch(),params=new URLSearchParams(search);
    const id=params.get("pickId")??"",revision=params.get("revision")??"";
    const {workspace}=useSessionFoundation();
    const valid=/^[a-f0-9-]{36}$/.test(id)&&/^[1-9][0-9]*$/.test(revision);
    const query=useQuery({queryKey:workspace.viewKey("pick-chart:"+id+":"+revision),enabled:valid,
        queryFn:()=>workspace.expertPicks({id,revision,chart:"true"})});
    const frame=authorizedFrame(query.data?.chartFrame,id,revision);
    return <section className="terminal-page pick-chart-page"><h1>Technical Analysis</h1>
        {!valid?<DataState state="unavailable">Select a pick and revision.</DataState>:
        query.isPending?<DataState state="loading">Loading authorized chart…</DataState>:
        query.isError?<DataState state="error" retry={()=>void query.refetch()}>Chart request failed.</DataState>:
        !frame?<DataState state="unavailable">Chart frame unavailable.</DataState>:
        <><p>SIMULATED · {frame.instrumentId} · {frame.timeframe} · Revision {frame.revision}</p>
            <p>As of {frame.asOf} · {frame.source} · {frame.featureVersion}</p><p>Data hash {frame.dataHash}</p>
            <PickChart key={workspace.viewKey("chart-render").join(":")} frame={frame}/></>}
        <Link className="terminal-button" href="/expert-picks?view=simulation">Return to Expert Picks</Link></section>;
}
