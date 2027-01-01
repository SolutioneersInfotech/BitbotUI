import {needsMarketRead,overlayQuotes} from "./delivery";
import {useSyncExternalStore,useEffect,useLayoutEffect,useRef,useState} from "react";
import {Pause,Play} from "lucide-react";
import {InstrumentIcon} from "./instrument-icon";
import {Link} from "wouter";
import {useQuery} from "@tanstack/react-query";
import {useSessionFoundation} from "./provider";
import {isTransientWorkspaceError} from "./workspace";
import {quoteDelayed,signedChange,scheduleQuoteExpiry} from "./market";

export function useQuotes(poll=false){
  const {workspace,stream:{delivery}}=useSessionFoundation();
  const market=useSyncExternalStore(delivery.listen,()=>delivery.snapshot().market);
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
  // Both consumers rerender on useQuoteTime deadlines even when payloads are unchanged.
  const sampledAt=Date.now();
  const data=(!query.isError||isTransientWorkspaceError(query.error))&&query.data?{sampledAt,quotes:overlayQuotes(query.data.quotes,market,sampledAt)}:undefined;
  return {...query,data,market};
}

export function useQuoteTime(data:ReturnType<typeof useQuotes>["data"]){
  const [now,setNow]=useState(Date.now);
  const time=Math.max(now,Date.now());
  useEffect(()=>{
    if(!data)return;
    return scheduleQuoteExpiry(data.quotes,data.sampledAt,setNow);
  },[data,time]);
  return time;
}

export function Ticker(){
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
  const [copies,setCopies]=useState(2);
  useLayoutEffect(()=>{
    const viewport=windowRef.current;
    const track=viewport?.firstElementChild;
    const cycle=track?.firstElementChild;
    if(!viewport||!(track instanceof HTMLElement)||!cycle||reduced)return;
    // Repeat only enough groups to fill the header. One cycle always moves
    // by its actual width, at the same speed for short and long quotes.
    const measure=()=>{
      const width=cycle.getBoundingClientRect().width;
      if(!width)return;
      track.style.setProperty("--ticker-distance",-width+"px");
      track.style.animationDuration=width/33+"s";
      setCopies(1+Math.ceil(viewport.clientWidth/width));
    };
    measure();
    const observer=new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(cycle);
    return ()=>observer.disconnect();
  },[reduced,message]);
  return <div className="atlas-feed" role="region" aria-label="Delta India TESTNET · 24-hour change">
    <span className="atlas-health" data-warning={!!message||delayed}
      title={`Delta India public TESTNET prices · 24h change · ${transport}${!message&&delayed?" · Delayed":""}`}>
      TESTNET{transport==="WS"?" · WS":""}
    </span>
    {message?<span role="status">{message}</span>:<>
      <div className="atlas-window" ref={windowRef} data-static={reduced}
        onTouchStart={()=>setPaused(true)}
        onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.scrollLeft=0;}}>
        <div className="atlas-track" data-paused={paused}>
          {Array.from({length:reduced?1:copies},(_,copy)=><div key={copy} aria-hidden={copy>0}>
            {prices.map(x=>{
              const late=quoteDelayed(x.at,time);
              const stamp=new Date(x.at);
              const when=Number.isFinite(stamp.getTime())?stamp.toISOString():"Unknown time";
              const change=signedChange(x.change);
              return <Link key={x.symbol} href={"/analysis?symbol="+encodeURIComponent(x.symbol)} tabIndex={copy?-1:0}
                title={x.symbol+" · "+when+(late?" · Delayed":"")}
                aria-label={x.symbol+" "+x.price+" · 24h "+change+" · "+when+(late?" · Delayed":"")} data-late={late}>
                <InstrumentIcon quote={x} late={late}/><strong>{x.symbol}</strong><b>{x.price}</b>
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
