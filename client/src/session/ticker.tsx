import {needsMarketRead,overlayQuotes} from "./delivery";
import {useSyncExternalStore,useMemo,useEffect,useRef,useState} from "react";
import {Pause,Play,Clock3} from "lucide-react";
import {Link,useSearchParams} from "wouter";
import {useQuery} from "@tanstack/react-query";
import {useSessionFoundation} from "./provider";
import {quoteDelayed,signedChange} from "./market";

export function useQuotes(poll=false){
  const {workspace,stream:{delivery}}=useSessionFoundation();
  const {market}=useSyncExternalStore(delivery.listen,delivery.snapshot);
  // A partial watch cannot replace screener discovery or 24-hour statistics.
  const query=useQuery({queryKey:workspace.viewKey("delta-public"),queryFn:()=>workspace.marketQuotes(),staleTime:10000,
    retry:1});
  const {refetch}=query;
  useEffect(()=>{
    if(!poll)return;
    const timer=setInterval(()=>{
      if(!document.hidden&&needsMarketRead(query.data?.quotes??[],delivery.snapshot().market,query.dataUpdatedAt,Date.now()))
        void refetch({cancelRefetch:false});
    },15000);
    return ()=>clearInterval(timer);
  },[poll,delivery,refetch,query.data,query.dataUpdatedAt]);
  useEffect(()=>{
    if(!poll)return;
    delivery.catalogue(query.data?.quotes.map(q=>q.symbol)??[]);
    return ()=>delivery.catalogue([]);
  },[delivery,poll,query.data]);
  const data=useMemo(()=>query.data&&{quotes:overlayQuotes(query.data.quotes,market,Date.now())},[query.data,market]);
  return {...query,data,market};
}

export function useQuoteTime(data:ReturnType<typeof useQuotes>["data"]){
  const [now,setNow]=useState(Date.now);
  const time=Math.max(now,Date.now());
  useEffect(()=>{
    if(!data)return;
    const next=Math.min(...data.quotes.map(x=>x.at+15000).filter(t=>t>time));
    if(!Number.isFinite(next))return;
    const timer=setTimeout(()=>setNow(Date.now()),Math.min(15000,next-time+1));
    return ()=>clearTimeout(timer);
  },[data,time]);
  return time;
}

export function Ticker(){
  const [params]=useSearchParams();
  const mode=params.get("mode");
  const q=useQuotes(true);
  const [paused,setPaused]=useState(false);

  const [reduced,reduce]=useState(()=>matchMedia("(prefers-reduced-motion: reduce)").matches);
  const windowRef=useRef<HTMLDivElement>(null);
  const prices=q.data?.quotes??[];
  const time=useQuoteTime(q.data);
  const transport=q.market?.connection==="connected"&&q.market.quotes.some(x=>x.transport==="websocket"&&x.fresh&&!quoteDelayed(x.at,time))?"WS":"REST";
  const delayed=prices.some(x=>quoteDelayed(x.at,time));
  useEffect(()=>{
    const media=matchMedia("(prefers-reduced-motion: reduce)");
    const update=()=>reduce(media.matches);
    media.addEventListener("change",update);
    return ()=>media.removeEventListener("change",update);
  },[]);
  const message=q.isPending?"Loading quotes…":q.isError?"Feed unavailable":!prices.length?"No quotes":"";
  // Keep constant cell widths and a stable track across price-only refreshes.
  const count=Math.max(1,Math.ceil(14/Math.max(1,prices.length)));
  return <div className="atlas-feed" role="region" aria-label="Delta India TESTNET · 24-hour change">
    <span className="atlas-health" data-warning={!!message||delayed} title="Delta India public TESTNET prices · 24h change">
      TESTNET · {transport}{!message&&delayed?" · Delayed":""}
    </span>
    {message?<span role="status">{message}</span>:<>
      <div className="atlas-window" ref={windowRef} data-static={reduced}
        onTouchStart={()=>setPaused(true)}
        onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.scrollLeft=0;}}>
        <div className="atlas-track" data-paused={paused} style={{animationDuration:prices.length*count*7+"s"}}>
          {Array.from({length:reduced?1:count*2},(_,copy)=><div key={copy} aria-hidden={copy>0}>
            {prices.map(x=>{
              const late=quoteDelayed(x.at,time);
              const stamp=new Date(x.at);
              const when=Number.isFinite(stamp.getTime())?stamp.toISOString():"Unknown time";
              const change=signedChange(x.change);
              return <Link key={x.symbol} href={"/analysis?symbol="+encodeURIComponent(x.symbol)+(mode==="testnet"||mode==="research"?"&mode="+mode:"")} tabIndex={copy?-1:0}
                title={x.symbol+" · "+when+(late?" · Delayed":"")}
                aria-label={x.symbol+" "+x.price+" · 24h "+change+" · "+when+(late?" · Delayed":"")} data-late={late}>
                {late&&<Clock3 size={12}/>}<strong>{x.symbol}</strong><b>{x.price}</b>
                <span data-sign={change[0]}>{change}</span>
              </Link>;
            })}
          </div>)}
        </div>
      </div>
      {!reduced&&<button aria-label={paused?"Resume ticker":"Pause ticker"} onClick={()=>{
        if(windowRef.current)windowRef.current.scrollLeft=0;
        setPaused(!paused);
      }}>
        {paused?<Play size={14}/>:<Pause size={14}/>}
      </button>}
    </>}
  </div>;
}
