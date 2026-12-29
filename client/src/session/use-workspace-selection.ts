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
    const pending=enabled&&!previous&&((testnet&&!broker.isFetchedAfterMount)||(access.bots&&!paper.isFetchedAfterMount));
    const {active,options,disconnected}=resolveSelection(previous,saved,
        paper.isSuccess?paper.data:undefined,broker.isSuccess?broker.data:undefined,{...access,testnet});
    useEffect(()=>{
        if(!enabled||pending)return;
        if(previous?.id!==active.id)set(active);
        if(disconnected&&(previous?.id??saved)===delta.id)preference(key,active.id);
    },[enabled,pending,previous,active,key,disconnected,saved]);
    const instruments=active.mode==="testnet"&&broker.isSuccess&&broker.data.state==="connected"&&
        broker.data.provider===active.provider&&broker.data.environment==="india-testnet"?broker.data.instruments:undefined;
    return {active,options,pending,testnet,instruments,paperBoard:paper.isSuccess?paper.data:undefined,failed:broker.isError||paper.isError,
        retry:()=>{if(testnet)void broker.refetch();if(access.bots)void paper.refetch();},
        select:(id:string)=>{
            const next=options.find(o=>o.id===id);
            if(!next||pending)return;
            preference(key,id);set(next);
        }};
}
export type WorkspaceSelection=ReturnType<typeof useWorkspaceSelection>;
