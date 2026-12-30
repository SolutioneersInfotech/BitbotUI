import {useEffect,useState} from "react";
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
export function useTestnetSync(available:boolean){
    const {workspace,stream:{delivery}}=useSessionFoundation();
    const [streaming,setStreaming]=useState(false);
    useEffect(()=>{
        let previous=delivery.snapshot().testnet;
        setStreaming(available&&!!previous);
        const keys=["broker","bots","lifecycle"].map(name=>workspace.viewKey("futures:PAPER:testnet-"+name));
        const refresh=()=>{
            if(document.hidden)return;
            for(const queryKey of keys)void workspace.queries.refetchQueries({queryKey,type:"active"},{cancelRefetch:false});
        };
        const changed=()=>{
            const next=delivery.snapshot().testnet;
            if(next===previous)return;
            previous=next;
            setStreaming(!!next);
            refresh();
        };
        const release=delivery.listen(changed);
        if(available)delivery.requestTestnet(true);
        const timer=setInterval(()=>{
            if(!previous||Date.now()-previous.at>=11000){setStreaming(false);refresh();}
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

export function BrokerVerification({status,current,refreshing,failed,connected,compact=false}:{
    compact?:boolean;
    status?:Models["TestnetBrokerStatus"];current:boolean;refreshing:boolean;failed:boolean;connected:boolean;
}){
    const verifiedAt=Date.parse(status?.lastVerifiedAt??"");
    const label=failed?"Broker read failed":status?.state==="unauthorized"?"Unauthorized":!connected||status?.state==="disconnected"?"Disconnected":
        status?.state==="error"||status?.lastError?"Broker error":
        current&&verifiedSnapshot(status)?"Verified":
        Number.isFinite(verifiedAt)&&verifiedAt<=Date.now()?"Stale":refreshing&&!status?"Checking verification…":"Unverified";
    if(compact&&label==="Verified")return <span>Verified at <span className="verification-time">{verificationTime(verifiedAt)}</span></span>;
    return <span>{label} · Last verified <span className="verification-time">{Number.isFinite(verifiedAt)&&verifiedAt<=Date.now()?verificationTime(verifiedAt):"unavailable"}</span>{status?.lastError&&<> · {status.lastError}</>}</span>;
}

export function TestnetSync({status,current}:{status?:Models["TestnetBrokerStatus"];current:boolean}){
    const streaming=useTestnetSync(!!status);
    if(!status?.enrolled)return null;
    return <div className="desk-strip">
        <span>TESTNET · {streaming?"Streaming updates":"REST fallback · awaiting updates"}</span>
        <BrokerVerification status={status} current={current} connected={status.state!=="disconnected"} failed={false} refreshing={false}/>
    </div>;
}
