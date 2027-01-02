import {LifecycleError} from "../retirement-state";
import {useEffect,useRef,useState,type ReactNode,type UIEventHandler} from "react";
import {useQuery,type UseQueryResult,type UseQueryOptions} from "@tanstack/react-query";
import type {components} from "@/api/futures.generated";
import {DataState} from "@/components/terminal/states";
import {formatDecimal,formatPaperPnl} from "@/components/terminal/financial";
import {useSessionFoundation} from "../provider";
import {DemoRequestError,isTransientWorkspaceError,type Mode} from "../workspace";
import type {futuresApi} from "../futures-api";

export type Models=components["schemas"];
type API=ReturnType<typeof futuresApi>;

export function useFuturesQuery<T>(mode:Mode,key:string,read:(api:API)=>Promise<T>,enabled=true,
    freshness?:Pick<UseQueryOptions<T>,"staleTime"|"refetchOnMount">) {
    const {workspace}=useSessionFoundation();
    return useQuery({...freshness,queryKey:workspace.viewKey("futures:"+mode+":"+key),enabled,
        queryFn:async({signal})=>read(await workspace.futures(signal))});
}

export function FuturesData<T>({query,children,readOnly=false}:{query:UseQueryResult<T>;children:(value:T)=>ReactNode;readOnly?:boolean}) {
    if(query.isPending) return <DataState state="loading">Reading the authorized futures workspace…</DataState>;
    const stale=readOnly&&query.isError&&isTransientWorkspaceError(query.error)&&query.data!==undefined;
    if(query.isError&&!stale) return <DataState state={query.error instanceof DemoRequestError&&query.error.status===404?"unavailable":"error"}
        retry={()=>void query.refetch()}>{query.error instanceof LifecycleError?query.error.message:"Futures data is unavailable for this resource."}</DataState>;
    if(query.data===undefined) return <DataState state="unavailable">No authorized projection.</DataState>;
    return <><div className="futures-read-status" role="status" hidden={!stale}>
        Refresh failed. Previous read-only snapshot; data may be delayed. <Button onClick={()=>void query.refetch()}>Retry</Button>
    </div><div style={{display:"contents"}}>{children(query.data)}</div></>;

}

export function useFuturesAction() {
    const {workspace}=useSessionFoundation();
    const active=useRef<AbortController|null>(null), keys=useRef(new Map<string,string>()), mounted=useRef(true);
    const [busy,setBusy]=useState(""),[problem,setProblem]=useState("");
    useEffect(()=>{
        mounted.current=true;
        const reset=workspace.onReset(()=>active.current?.abort());
        return ()=>{mounted.current=false;reset();active.current?.abort();};
    },[workspace]);
    const stop=()=>active.current?.abort();
    const invalidate=()=>workspace.queries.invalidateQueries({predicate:q=>q.queryKey.includes("paper-accounts")||
        q.queryKey.some(key=>typeof key==="string"&&key.startsWith("futures:"))});
    const run=(name:string,work:(api:API,signal:AbortSignal,commandKey:(intent:string)=>string)=>Promise<void>,onAccepted?:()=>void)=>{
        if(active.current) return;
        const controller=new AbortController();
        active.current=controller;
        onAccepted?.();
        setBusy(name);setProblem("");
        const commandKey=(intent:string)=>{
            const previous=keys.current.get(intent);
            if(previous) return previous;
            const key=crypto.randomUUID();
            keys.current.set(intent,key);
            return key;
        };
        void (async()=>{
            try {
                await work(await workspace.futures(controller.signal),controller.signal,commandKey);
                keys.current.clear();
            } catch(error) {
                if(!controller.signal.aborted&&mounted.current) setProblem(error instanceof LifecycleError?error.message:error instanceof DemoRequestError
                    ? ({409:"That operation is unavailable in the current state.",412:"State changed. Review the updated workspace before retrying.",
                        429:"The synthetic workspace limit was reached."}[error.status]??"The request could not be completed.")
                    :"The request did not finish. Refresh the authoritative state before continuing.");
            } finally {
                if(mounted.current) {
                    await invalidate();
                    setBusy("");
                }
                active.current=null;
            }
        })();
    };
    return {busy,problem,run,stop};
}

export function Header({title,description,children}:{title:string;description:ReactNode;children?:ReactNode}) {
    return <header className="futures-heading"><div><h1>{title}</h1><p>{description}</p></div>{children}</header>;
}

export function Button({children,onClick,disabled=false,primary=false,title}:{title?:string;children:ReactNode;onClick:()=>void;disabled?:boolean;primary?:boolean}) {
    return <button type="button" title={title} className={"terminal-button"+(primary?" futures-primary":"")} onClick={onClick} disabled={disabled}>{children}</button>;
}

export const money=(v:string|null|undefined)=>formatDecimal(v,v==null?"":" USD");
export const percent=(v:string|null|undefined)=>{
    if(v==null) return "Unavailable";
    const match=/^(-?)(\d+)(?:\.(\d+))?$/.exec(v);
    if(!match) return "Unavailable";
    const [,sign,whole,fraction=""]=match;
    const cents=(whole+fraction.padEnd(2,"0").slice(0,2)).replace(/^0+(?=\d)/,"");
    const rest=fraction.slice(2).replace(/0+$/,"");
    return formatDecimal(sign+cents+(rest?"."+rest:""),"%");
};
export const cutLabel=(value:number)=>new Date(value).toISOString().replace("T"," ").replace(/(?:\.000)?Z$/," UTC");
export const contractLabel=(id:string,items:Models["Contract"][])=>items.find(x=>x.contractId===id)?.label??id;
export const sideLabel=(lots:number)=>lots>0?"Long":lots<0?"Short":"Flat";

export function Metrics({items}:{items:{label:string;value:ReactNode}[]}) {
    return <dl className="futures-metrics">{items.map(item=><div key={item.label}>
        <dt>{item.label}</dt><dd>{item.value}</dd>
    </div>)}</dl>;
}

export function PortfolioFacts({portfolio,detail=false}:{portfolio:Models["Portfolio"];detail?:boolean}) {
    if(portfolio.state==="empty") return <DataState state="empty">No futures PAPER wallet has been initialized.</DataState>;
    const p=portfolio.projection;
    return <>
        {p.valuation==="stale"&&<DataState state="stale">The mark is stale at the latest synthetic event. Mark-dependent values may be unavailable.</DataState>}
        {p.valuation==="missing"&&<DataState state="unavailable">No eligible mark has been observed.</DataState>}
        <Metrics items={[
            {label:"Equity",value:money(p.equityUSD)},{label:"Available margin",value:money(p.availableUSD)},
            {label:"Collateral",value:money(p.collateralUSD)},{label:"Reserved",value:money(p.reservedUSD)},
            {label:"Realized P&L",value:money(p.realizedUSD)},{label:"Unrealized P&L",value:formatPaperPnl(p.unrealizedUSD,p.valuation," USD")},
            {label:"Funding",value:money(p.fundingUSD)},{label:"Fees",value:money(p.feeUSD)},
            ...(detail?[{label:"Marked gross exposure",value:money(p.markedGrossUSD)},{label:"Stressed exposure",value:money(p.stressExposureUSD)},
                {label:"Mark",value:money(p.mark)},{label:"Index",value:money(p.index)}]:[]),
        ]}/>
    </>;
}

const rowBatch=25;

// Page through an already authorized snapshot. The parent keys the window by its filters.
export function useTableWindow(total:number) {
    const [limit,setLimit]=useState(rowBatch);
    const shown=Math.min(limit,total);
    const loadMore=()=>{if(shown<total)setLimit(shown+rowBatch);};
    const onScroll:UIEventHandler<HTMLDivElement>=({currentTarget:table})=>{
        if(table.scrollHeight-table.clientHeight-table.scrollTop<=100)loadMore();
    };
    const scrollRef=useRef<HTMLDivElement>(null);
    useEffect(()=>{
        const table=scrollRef.current;
        if(!table||shown>=total)return;
        // Tall ledgers may fit an entire batch without ever firing a scroll event.
        const observer=new ResizeObserver(()=>{
            if(table.clientHeight && table.scrollHeight<=table.clientHeight)setLimit(shown+rowBatch);
        });
        observer.observe(table);
        return ()=>observer.disconnect();
    },[shown,total]);
    return {shown,onScroll,scrollRef};
}

export function Table({labels,children,label,onScroll,scrollRef}:{scrollRef?:React.Ref<HTMLDivElement>;labels:string[];children:ReactNode;label:string;onScroll?:UIEventHandler<HTMLDivElement>}) {
    return <div ref={scrollRef} className="futures-table-scroll" onScroll={onScroll} tabIndex={0} role="region" aria-label={label}>
        <table className="futures-table"><thead><tr>{labels.map(title=><th scope="col" key={title}>{title}</th>)}</tr></thead>
        <tbody>{children}</tbody></table>
    </div>;
}

export const formatTerms=(key:string)=>key.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
