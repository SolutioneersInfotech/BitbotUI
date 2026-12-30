import {useEffect,useRef,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {useSessionFoundation} from "./provider";
import {DemoRequestError} from "./workspace";
import {currentPerformance,type Account} from "./profit-performance-model";
// Scope and timing only; query values remain in the authorized workspace cache.
const latestRead=new WeakMap<object,{scope:string;cut:string;started:number;owner:object}>();

export function useTestnetPerformance(account:Account|null,enabled:boolean){
    const {workspace}=useSessionFoundation();
    // One observer per displayed TESTNET Automation/Profit route. Broker cuts
    // are the authority; automatic reads are coalesced across route remounts.
    const allowed=enabled&&(["bot.manage","account.read","audit.read"] as const).every(p=>workspace.snapshot().session?.permissions.includes(p));
    const key=workspace.viewKey("futures:PAPER:testnet-performance");
    const cut=JSON.stringify([account?.accountHint,account?.lastVerifiedAt]);
    const scope=JSON.stringify(key);
    const owner=useRef({});
    const [,tick]=useState(0);
    const prior=latestRead.get(workspace);
    // Bursty invalidations can advance the broker cut faster than journal
    // reads should run. Coalesce automatic requests to the newest verified
    // cut at most once per five seconds; a superseded cut is never shown.
    const delay=prior?.scope===scope&&(prior.cut!==cut||prior.owner!==owner.current)?
        Math.max(0,prior.started+5000-Date.now()):0;
    const ready=allowed&&!!account&&delay===0;
    useEffect(()=>{
        if(!allowed||!account||delay<=0)return;
        const timer=setTimeout(()=>tick(n=>n+1),delay+1);
        return ()=>clearTimeout(timer);
    },[allowed,cut,delay,!!account]);
    const query=useQuery({
        queryKey:enabled?[...key,account?.accountHint??null,account?.lastVerifiedAt??null]:[...key,"inactive"],
        queryFn:async({signal})=>{
            latestRead.set(workspace,{scope,cut,started:Date.now(),owner:owner.current});
            return (await workspace.futures(signal)).testnetPerformance();
        },
        enabled:ready,staleTime:Infinity,gcTime:0,refetchOnMount:"always",refetchOnWindowFocus:false,refetchOnReconnect:false,retry:false,
    });
    const evidence=allowed&&query.isSuccess&&query.isFetchedAfterMount&&!query.isPlaceholderData&&query.fetchStatus!=="paused"?
        currentPerformance(account,query.data):null;
    const oldApi=query.error instanceof DemoRequestError&&query.error.status===404;
    const status=!allowed?"The current session lacks permission to read TESTNET performance.":!account?"Verify the TESTNET broker snapshot to read performance.":query.isError?
        oldApi?"The deployed API does not support scoped performance yet.":"Performance could not be read. Retry the read-only request.":
        query.isFetching&&!evidence?"Reading the current verified snapshot…":!evidence?"Current performance evidence is unavailable or has changed.":"";
    return {evidence,allowed,ready,status,query};
}
