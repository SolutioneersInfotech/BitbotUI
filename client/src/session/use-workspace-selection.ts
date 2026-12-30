import {useEffect,useState} from "react";
import type {components} from "../api/futures.generated";
import {useQuery} from "@tanstack/react-query";
import type {Workspace} from "./workspace";
import {workspaceAccess} from "./runtime-profile";
import {delta,preference,preferenceKey,resolveSelection,type Choice} from "./workspace-selection";
import {testnetBrokerStaleTime} from "./testnet-state";

// Mounted once per Workspace.viewKey generation by the standard session provider.
export function useWorkspaceSelection(workspace:Workspace,enabled:boolean){
    const session=workspace.snapshot().session;
    const permissions=session?.permissions??[];
    const access=workspaceAccess(permissions);
    const testnet=access.bots&&permissions.includes("account.read");
    const key=preferenceKey(session?.userId??"",session?.tenantId??"");
    const [saved]=useState(()=>enabled?preference(key):null);
    const [previous,set]=useState<Choice>();
    const broker=useQuery<components["schemas"]["TestnetBrokerStatus"]>({queryKey:workspace.viewKey("futures:PAPER:testnet-broker"),
        enabled:enabled&&testnet,refetchOnMount:"always",
        staleTime:q=>testnetBrokerStaleTime(q.state.data,q.state.dataUpdatedAt),
        queryFn:async({signal})=>(await workspace.futures(signal)).testnetBrokerStatus()});
    const paper=useQuery({queryKey:workspace.viewKey("futures:PAPER:bots"),
        enabled:enabled&&access.bots,refetchOnMount:"always",
        queryFn:async({signal})=>(await workspace.futures(signal)).botBoard()});
    const discover=!!enabled&&permissions.includes("catalog.read");
    const directory=useQuery({queryKey:workspace.viewKey("broker-directory"),enabled:discover,
        queryFn:({signal})=>workspace.brokerDirectory(signal),refetchOnMount:"always",
        refetchInterval:q=>q.state.error?false:30000,retry:false});
    const [,tick]=useState(0);
    const profiles=directory.isSuccess?directory.data.items:undefined;
    const deadline=Math.min(...(profiles??[]).map(p=>p.expiresAt??Infinity).filter(t=>t>Date.now()));
    useEffect(()=>{
        if(!Number.isFinite(deadline))return;
        const timer=setTimeout(()=>tick(n=>n+1),Math.min(2147483647,Math.max(1,deadline-Date.now()+1)));
        return ()=>clearTimeout(timer);
    },[deadline]);
    const pending=enabled&&!previous&&((discover&&!directory.isFetchedAfterMount)||(testnet&&!broker.isFetchedAfterMount)||(access.bots&&!paper.isFetchedAfterMount));
    const {active,options,disconnected}=resolveSelection(previous,saved,
        paper.isSuccess?paper.data:undefined,broker.isSuccess?broker.data:undefined,{...access,testnet},profiles);
    useEffect(()=>{
        if(!enabled||pending)return;
        if(previous?.id!==active.id)set(active);
        if(disconnected&&(previous?.id??saved)===delta.id)preference(key,active.id);
    },[enabled,pending,previous,active,key,disconnected,saved]);
    useEffect(()=>{
        if(!active.profile)return;
        const queryKey=[...workspace.viewKey("broker-observation"),active.profile.environment,active.profile.expiresAt];
        return ()=>{workspace.queries.removeQueries({queryKey});};
    },[workspace,active.id,active.profile?.expiresAt]);
    const instruments=active.mode==="testnet"&&broker.isSuccess&&broker.data.state==="connected"&&
        broker.data.provider===active.provider&&broker.data.environment==="india-testnet"?broker.data.instruments:undefined;
    return {active,options,pending,testnet,instruments,profiles,directory,discover,paperBoard:paper.isSuccess?paper.data:undefined,failed:broker.isError||paper.isError||directory.isError,
        retry:()=>{if(discover)void directory.refetch();if(testnet)void broker.refetch();if(access.bots)void paper.refetch();},
        select:(id:string)=>{
            const next=options.find(o=>o.id===id);
            if(!next||pending)return;
            preference(key,id);set(next);
        }};
}
export type WorkspaceSelection=ReturnType<typeof useWorkspaceSelection>;
