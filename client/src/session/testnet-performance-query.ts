import {useEffect,useRef,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {useSessionFoundation} from "./provider";
import {DemoRequestError} from "./workspace";
import {currentPerformance,qualifiedAccountPerformance,qualifiedBotEvidence,type Account} from "./profit-performance-model";
import {verifiedSnapshot} from "./testnet-state";
// Scope and timing only; query values remain in the authorized workspace cache.
const latestRead=new WeakMap<object,{scope:string;cut:string;started:number;owner:object}>();
function waitForCadence(ms:number,signal:AbortSignal){
    return new Promise<void>((resolve,reject)=>{
        if(signal.aborted){reject(signal.reason);return;}
        const abort=()=>{clearTimeout(timer);reject(signal.reason);};
        const timer=setTimeout(()=>{signal.removeEventListener("abort",abort);resolve();},ms);
        signal.addEventListener("abort",abort,{once:true});
    });
}

export function useTestnetPerformance(account:Account|null,enabled:boolean){
    const {workspace}=useSessionFoundation();
    // One observer per displayed TESTNET performance consumer. Broker cuts
    // are the authority; automatic reads are coalesced across route remounts.
    const allowed=enabled&&(["bot.manage","account.read","audit.read"] as const).every(p=>workspace.snapshot().session?.permissions.includes(p));
    const key=workspace.viewKey("futures:PAPER:testnet-performance");
    const cut=JSON.stringify([account?.accountHint,account?.lastVerifiedAt]);
    const scope=JSON.stringify(key);
    const owner=useRef({});
    const manual=useRef<string>();
    const [,tick]=useState(0);
    const prior=latestRead.get(workspace);
    // Bursty invalidations can advance the broker cut faster than journal
    // reads should run. Coalesce automatic requests to the newest verified
    // cut at most once per five seconds; a superseded cut is never shown.
    const delay=prior&&(prior.scope!==scope||prior.cut!==cut||prior.owner!==owner.current)?
        Math.max(0,prior.started+5000-performance.now()):0;
    const ready=allowed&&!!account&&delay===0;
    useEffect(()=>{
        if(!allowed||!account||delay<=0)return;
        const timer=setTimeout(()=>tick(n=>n+1),delay+1);
        return ()=>clearTimeout(timer);
    },[allowed,cut,delay,!!account]);
    const query=useQuery({
        queryKey:enabled?[...key,account?.accountHint??null,account?.lastVerifiedAt??null]:[...key,"inactive"],
        queryFn:async({signal})=>{
            const deliberatelyRequested=manual.current===cut;
            manual.current=undefined;
            const api=await workspace.futures(signal);
            // React Query invalidation/remount can invoke a query independently
            // of the render-time gate. Serialize actual automatic GET starts,
            // not just render-time decisions. User-requested reads are explicit.
            while(!deliberatelyRequested){
                const previous=latestRead.get(workspace);
                const remaining=previous?previous.started+5000-performance.now():0;
                if(remaining<=0)break;
                await waitForCadence(remaining+1,signal);
            }
            signal.throwIfAborted();
            if(!account||!verifiedSnapshot(account))throw Error("Verified performance snapshot expired");
            latestRead.set(workspace,{scope,cut,started:performance.now(),owner:owner.current});
            return api.testnetPerformance();
        },
        enabled:ready,staleTime:Infinity,gcTime:0,refetchOnMount:"always",refetchOnWindowFocus:false,refetchOnReconnect:false,retry:false,
    });
    const evidence=allowed&&query.isSuccess&&query.isFetchedAfterMount&&!query.isPlaceholderData&&query.fetchStatus==="idle"?
        currentPerformance(account,query.data):null;
    const accountEvidence=qualifiedAccountPerformance(account,evidence);
    const markedBots=evidence?.bots.some(item=>qualifiedBotEvidence(evidence,item))??false;
    const oldApi=query.error instanceof DemoRequestError&&(query.error.status===404||query.error.status===422);
    const status=!allowed?"The current session lacks permission to read TESTNET performance.":!account?"Verify the TESTNET broker snapshot to read performance.":query.isError?
        oldApi?"The deployed API does not support qualified performance evidence yet.":"Performance could not be read. Retry the read-only request.":
        (query.isFetching||query.isPending&&delay>0)&&!evidence?"Reading the current verified snapshot…":!evidence?"Current performance evidence is unavailable or has changed.":
        !accountEvidence&&!markedBots?"Current qualified performance evidence is unavailable or has changed.":!accountEvidence?"Account evidence is unavailable; independently qualified bot journal values are separate.":"";
    const refresh=()=>{
        if(!ready||query.isFetching)return;
        manual.current=cut;
        void query.refetch().finally(()=>{manual.current=undefined;});
    };
    return {evidence,accountEvidence,allowed,ready,status,query,refresh};
}
