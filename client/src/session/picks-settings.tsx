import {useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {Link} from "wouter";
import type {components} from "../api/futures.generated";
import {useSessionFoundation} from "./provider";
import {standardEnabled} from "./demo-gate";
import {DataState} from "@/components/terminal/states";
import {DemoRequestError} from "./workspace";
import {strategies} from "./market-picks-state";

type Scan=components["schemas"]["MarketPickScanSetting"];
type Action=components["schemas"]["MarketPickSettingsCommand"]["action"];
const labels:Record<Scan["reason"],string>={rights_revoked:"Data rights revoked",rights_not_yet_valid:"Data rights not yet valid",rights_expired:"Data rights expired",paused:"Paused",disabled:"Disabled",awaiting_scan:"Waiting for first scan",data_unavailable:"Provider data unavailable",stale_window:"Waiting for a finalized window",none:"Ready"};
const healthLabel={ready:"Ready",warming:"Warming",degraded:"Degraded"};
const when=(value:string|null)=>value&&Number.isFinite(Date.parse(value))?new Date(value).toLocaleString():"Not yet recorded";
export function actionableScan(s:Scan,now=Date.now()){
    return !["rights_revoked","rights_not_yet_valid","rights_expired"].includes(s.reason)&&Date.parse(s.validUntil)>now;
}
export function useMarketPickSettings({enabled=true,poll=true}:{enabled?:boolean;poll?:boolean}={}){
    const {workspace}=useSessionFoundation();
    return useQuery({queryKey:workspace.viewKey("market-pick-settings"),queryFn:()=>workspace.marketPickSettings(),
        enabled:q=>enabled&&standardEnabled&&!!workspace.snapshot().session?.permissions.includes("picks.read")&&(q.state.error as {status?:number}|null)?.status!==403,retry:false,refetchInterval:q=>poll&&(q.state.error as {status?:number}|null)?.status!==403?15000:false,refetchIntervalInBackground:false});
}
export function MarketScannerSettings(){
    const {workspace}=useSessionFoundation();
    const settings=useMarketPickSettings();
    const [pending,setPending]=useState(""),[notice,setNotice]=useState("");
    const scope=JSON.stringify(workspace.viewKey("market-pick-settings"));
    async function change(action:Action,s:Scan){
        if(pending||!settings.data||!actionableScan(s)||action==="enable"&&!settings.data.featureEnabled)return;
        setPending(s.scanId);setNotice("");
        try{
            const result=await workspace.marketPickSettings({action,scanIds:[s.scanId]});
            if(scope!==JSON.stringify(workspace.viewKey("market-pick-settings")))return;
            workspace.queries.setQueryData(workspace.viewKey("market-pick-settings"),result);
            await workspace.queries.invalidateQueries({queryKey:workspace.viewKey("market-picks")});
            setNotice(action==="enable"?"Scanner enabled. Waiting for verified data.":action==="pause"?"Scanner paused.":"Scanner disabled.");
        }catch(error){
            if(scope!==JSON.stringify(workspace.viewKey("market-pick-settings")))return;
            const code=error instanceof DemoRequestError?error.status:0;
            setNotice(code===403?"This scanner is no longer authorized.":code===409?"Scanner is not available for activation or the configuration changed.":"Scanner configuration could not be changed. Refresh and try again.");
            void settings.refetch();
        }finally{setPending("");}
    }
    return <section className="terminal-page expert-picks market-picks" aria-label="Expert Picks scanner settings">
        <header className="picks-heading"><div><h2>Scanner settings</h2><p>Manage only the verified Delta India TESTNET data rights issued to this workspace. A connected broker is not required.</p></div><button className="terminal-button" disabled={settings.isFetching} onClick={()=>void settings.refetch()}>Refresh scanner settings</button></header>
        <div className="terminal-panel scan-health"><strong>Data rights and activation are separate</strong><p>TradeAstra can calculate opportunities only from, and within, explicit strategy-use and retention/publication rights. This screen cannot issue or expand data rights. LIVE trading remains disabled.</p></div>
        {settings.isPending?<DataState state="loading">Checking approved scanner rights…</DataState>:settings.isError?<DataState state="error" retry={()=>void settings.refetch()}>Could not verify scanner settings for this workspace.</DataState>:<>
            {settings.data.reason==="no_approved_rights"&&<DataState state="unavailable">No approved data rights have been issued for this workspace. Return to <Link href="/expert-picks">TradeAstra Picks</Link> to check availability.</DataState>}
            {settings.data.reason==="scanner_disabled"&&<DataState state="unavailable">Market scanning is disabled by the operator. Existing qualified rights are shown below; activation remains unavailable.</DataState>}
            {notice&&<p role="status">{notice}</p>}
            {settings.data.scans.length>0&&<div className="picks-grid">{settings.data.scans.map(s=>{
                const allowed=actionableScan(s),busy=!!pending;
                return <article className="terminal-panel pick-card" key={s.scanId} aria-label={"Scanner "+s.scanId}>
                    <header><div><h2>{s.strategy&&Object.hasOwn(strategies,s.strategy)?strategies[s.strategy as keyof typeof strategies]:s.strategy??"Unknown strategy"} · {s.timeframe??"Unknown timeframe"}</h2><p className="pick-caption">{s.instrumentKey??"Unknown instrument"} · {s.revision??"Unknown revision"}</p></div></header>
                    <dl className="pick-levels"><div><dt>State</dt><dd>{s.state}</dd></div><div><dt>Health</dt><dd>{healthLabel[s.health]}</dd></div><div><dt>Reason</dt><dd>{labels[s.reason]}</dd></div><div><dt>Rights valid until</dt><dd>{when(s.validUntil)}</dd></div><div><dt>Last attempt</dt><dd>{when(s.lastAttempt)}</dd></div><div><dt>Last successful scan</dt><dd>{when(s.lastSuccess)}</dd></div></dl>
                    <div className="pick-actions">
                      <button className="terminal-button" disabled={busy||!allowed||!settings.data.featureEnabled||s.state==="enabled"} onClick={()=>void change("enable",s)}>{s.state==="paused"?"Resume":"Enable"} scanner</button>
                      <button className="terminal-button" disabled={busy||!allowed||s.state!=="enabled"} onClick={()=>void change("pause",s)}>Pause scanner</button>
                      <button className="terminal-button" disabled={busy||!allowed||s.state==="disabled"} onClick={()=>void change("disable",s)}>Disable scanner</button>
                    </div>
                </article>;
            })}</div>}
        </>}
    </section>;
}
