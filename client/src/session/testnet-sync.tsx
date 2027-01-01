import {RefreshCw,Settings2} from "lucide-react";
import {Link} from "wouter";
import {useEffect,useState,type ReactNode} from "react";
import {useSessionFoundation} from "./provider";
import {useFuturesQuery} from "./futures/shared";
import {brokerPresentation,testnetBrokerStaleTime,testnetBrokerFreshnessMs,verifiedSnapshot} from "./testnet-state";
import type {Models} from "./futures/shared";

export function useTestnetBroker(){
    const query=useFuturesQuery("PAPER","testnet-broker",api=>api.testnetBrokerStatus(),true,{
        staleTime:q=>testnetBrokerStaleTime(q.state.data,q.state.dataUpdatedAt),refetchOnMount:"always",
    });
    const presentation=brokerPresentation(query);
    // An already-invalidated query need not emit another stale transition.
    const [,expire]=useState(0);
    const deadline=Date.parse(presentation.status?.lastVerifiedAt??"")+testnetBrokerFreshnessMs;
    useEffect(()=>{
        if(!presentation.displayCurrent)return;
        const timer=setTimeout(()=>expire(n=>n+1),Math.max(0,deadline-Date.now())+1);
        return ()=>clearTimeout(timer);
    },[deadline,presentation.displayCurrent]);
    return {query,...presentation};
}

// The authenticated socket only invalidates local reads. Neither its clock nor
// a successful HTTP read extends the exchange verification timestamp.
export function testnetReadDue(lastReadStarted:number,now:number){return now-lastReadStarted>=11000;}
export function useTestnetSync(available:boolean){
    const {workspace,stream:{delivery}}=useSessionFoundation();
    const [streaming,setStreaming]=useState(false);
    useEffect(()=>{
        let previous=delivery.snapshot().testnet;
        let lastReadStarted=performance.now();
        setStreaming(available&&!!previous);
        const keys=["broker","bots","lifecycle"].map(name=>workspace.viewKey("futures:PAPER:testnet-"+name));
        const refresh=()=>{
            if(document.hidden)return;
            lastReadStarted=performance.now();
            for(const queryKey of keys)void workspace.queries.refetchQueries({queryKey,type:"active"},{cancelRefetch:false});
        };
        const changed=()=>{
            const next=delivery.snapshot().testnet;
            if(next===previous)return;
            const evidenceChanged=next?.digest!==previous?.digest||!previous||!next||testnetReadDue(lastReadStarted,performance.now());
            previous=next;
            setStreaming(!!next);
            if(evidenceChanged)refresh();
        };
        const release=delivery.listen(changed);
        if(available)delivery.requestTestnet(true);
        const timer=setInterval(()=>{
            if(!previous||Date.now()-previous.at>=11000){setStreaming(false);refresh();}
            else if(testnetReadDue(lastReadStarted,performance.now()))refresh();
        },3000);
        document.addEventListener("visibilitychange",refresh);
        return ()=>{
            clearInterval(timer);document.removeEventListener("visibilitychange",refresh);
            release();if(available)delivery.requestTestnet(false);
        };
    },[workspace,delivery,available]);
    return streaming;
}

export const verificationTime=(ms:number)=>new Date(ms).toTimeString().slice(0,8);

export function TestnetHeader({title,refresh,busy,notice,children,streaming}:{
    title:string;refresh:()=>void;busy?:boolean;notice?:ReactNode;children?:ReactNode;streaming:boolean;
}){
    return <header className="futures-heading">
        <div className="broker-context">
            <h1>{title}</h1>
            <span className="broker-name" title={streaming?"Streaming updates":"Polling for updates"}>Delta Exchange India · TESTNET</span>
            {notice}
        </div>
        <div className="broker-tools-actions">
            <Link className="terminal-button" href="/integrations"><Settings2 size={15} aria-hidden/>Broker settings</Link>
            <button type="button" className="terminal-button" onClick={refresh} disabled={busy}><RefreshCw size={15} aria-hidden/>Refresh broker</button>
            {children}
        </div>
    </header>;
}

export function BrokerVerification({status,current,refreshing,failed,connected,showVerificationTime=false}:{
    showVerificationTime?:boolean;
    status?:Models["TestnetBrokerStatus"];current:boolean;refreshing:boolean;failed:boolean;connected:boolean;
}){
    const verifiedAt=Date.parse(status?.lastVerifiedAt??"");
    const label=failed?"Broker read failed":status?.state==="unauthorized"?"Unauthorized":!connected||status?.state==="disconnected"?"Disconnected":
        status?.state==="error"||status?.lastError?"Broker error":
        current&&verifiedSnapshot(status)?"Verified":
        Number.isFinite(verifiedAt)&&verifiedAt<=Date.now()?"Stale":refreshing&&!status?"Checking verification…":"Unverified";
    const validTime=Number.isFinite(verifiedAt)&&verifiedAt<=Date.now();
    return <span className={label==="Verified"?"broker-verified":"broker-unverified"}>{label}
        {showVerificationTime&&<> · Last verified {validTime?<time dateTime={status!.lastVerifiedAt!}>{new Date(verifiedAt).toISOString().slice(0,19).replace("T"," ")} UTC</time>:"unavailable"}</>}
        {status?.lastError&&<> · {status.lastError}</>}</span>;
}

export function TestnetSync({status,current}:{status?:Models["TestnetBrokerStatus"];current:boolean}){
    const streaming=useTestnetSync(!!status);
    if(!status?.enrolled)return null;
    return <div className="desk-strip">
        <span>TESTNET · {streaming?"Streaming updates":"REST fallback · awaiting updates"}</span>
        <BrokerVerification status={status} current={current} connected={status.state!=="disconnected"} failed={false} refreshing={false}/>
    </div>;
}
