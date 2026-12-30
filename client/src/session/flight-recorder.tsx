import {Link} from "wouter";
import {RefreshCw} from "lucide-react";
import type {UseQueryResult} from "@tanstack/react-query";
import {Activity,events} from "./activity";
import {Button,useFuturesQuery,type Models} from "./futures/shared";
import {LifecycleError} from "./retirement-state";
import {BrokerVerification} from "./testnet-sync";
import {verifiedSnapshot} from "./testnet-state";
import "./flight-recorder.css";

type Board=Models["TestnetBotBoard"];
type Status=Models["TestnetBrokerStatus"];

// Read-only ledger. Keep its frame and filters mounted before either broker or
// bot evidence settles; only qualified account data enters the event projection.
export function FlightRecorder({query,status,displayCurrent,streaming,refreshing,failed,refresh,refreshProblem}:{
 query:UseQueryResult<Board>;status?:Status;displayCurrent:boolean;streaming:boolean;
 refreshing:boolean;failed:boolean;refresh:()=>void;refreshProblem?:string;
}){
 const lifecycle=useFuturesQuery("PAPER","testnet-lifecycle",api=>api.testnetLifecycle("all"),true,{refetchOnMount:"always"});
 const board=query.isSuccess?query.data:undefined;
 const connected=board?.brokerState==="connected";
 const rows=board&&lifecycle.isSuccess&&lifecycle.isFetchedAfterMount?lifecycle.data.items:[];
 const bots=board?.items.filter(bot=>!rows.some(row=>row.id===bot.id&&row.lifecycle==="archived"))??[];
 const account=connected&&displayCurrent&&verifiedSnapshot(status)&&status?.enrolled&&status.state==="connected"&&!status.lastError?status:null;
 const items=events(bots,account,rows);
 const reading=query.isPending||lifecycle.isPending;
 const boardError=query.isError?(query.error instanceof LifecycleError?query.error.message:"Unable to read TESTNET bots. Check your session and broker connection, then retry."):null;
 const lifecycleError=lifecycle.isError?(lifecycle.error instanceof LifecycleError?lifecycle.error.message:"Check the deployed TESTNET lifecycle API and retry."):null;
 return <section className="flight-recorder">
  <h1>Flight Recorder</h1>
  <Activity items={items} ledger={{
   broker:"Delta Exchange India · TESTNET",
   actions:<div className="flight-ledger-actions"><button type="button" className="terminal-button" onClick={refresh} disabled={refreshing}><RefreshCw size={15}/>Refresh broker</button>
    <Link className="terminal-button" href="/integrations">Broker settings</Link></div>,
   emptyMessage:reading?"Reading authorized ledger evidence…":boardError?"Ledger data unavailable. Retry below.":undefined,
   footer:<footer className="flight-ledger-footer">
    <div role="status" className="flight-ledger-verification">
     <span>{streaming?"Streaming":"REST fallback"}</span>
     {!board&&!status&&!failed?<span>Checking verification… · Last verified unavailable</span>:
      <BrokerVerification status={status} connected={board?connected:status?.state==="connected"} current={displayCurrent&&(board?connected:status?.state==="connected")} refreshing={refreshing} failed={failed}/>}
    </div>
    <p role="status">{account?"Verified account and journal evidence.":reading||refreshing?"Checking broker evidence. Showing available journal evidence only.":"Open orders unavailable until verified. Showing journal evidence only."}</p>
    {boardError&&<p role="alert">{boardError} <Button onClick={()=>void query.refetch()}>Retry ledger</Button></p>}
    {lifecycleError&&<p role="alert">{lifecycleError} <Button onClick={()=>void lifecycle.refetch()}>Retry lifecycle</Button></p>}
    {refreshProblem&&<p role="alert">{refreshProblem}</p>}
   </footer>
  }}/>
 </section>;
}
