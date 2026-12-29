import {useEffect,useState} from "react";
import {useSessionFoundation} from "./provider";
import {verifiedSnapshot} from "./testnet-state";
import type {Models} from "./futures/shared";

// The authenticated socket only invalidates local reads. Neither its clock nor
// a successful HTTP read extends the exchange verification timestamp.
export function TestnetSync({status,current}:{status?:Models["TestnetBrokerStatus"];current:boolean}){
    const {workspace,stream:{delivery}}=useSessionFoundation();
    const [streaming,setStreaming]=useState(false);
    const available=!!status;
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
    if(!status?.enrolled)return null;
    return <div className="desk-strip">
        <span>TESTNET · {streaming?"Streaming updates":"REST fallback · awaiting updates"}</span>
        <span>{current&&verifiedSnapshot(status)?"Verified":"Degraded · awaiting verification"} · Last verified {status.lastVerifiedAt?new Date(status.lastVerifiedAt).toLocaleString():"unavailable"}</span>
    </div>;
}
