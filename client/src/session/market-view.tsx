import {useEffect,useState,useRef} from "react";
import {useSearchParams} from "wouter";
import {useQuery} from "@tanstack/react-query";
import {createChart,CandlestickSeries,HistogramSeries,type UTCTimestamp} from "lightweight-charts";
import {useTerminalTheme} from "@/components/terminal/theme";
import {useQuotes,useQuoteTime} from "./ticker";
import {useSessionFoundation} from "./provider";
import {quoteDelayed,signedChange,type Bar} from "./market";

const steps={"1m":60,"5m":300,"15m":900,"30m":1800,"1h":3600,"1d":86400};
function Plot({bars}:{bars:Bar[]}){
 const ref=useRef<HTMLDivElement>(null),{theme}=useTerminalTheme();
 const api=useRef<((data:Bar[])=>void)|null>(null);
 useEffect(()=>{
  const chart=createChart(ref.current!,{autoSize:true,layout:{background:{color:theme==="dark"?"#101925":"#fff"},textColor:theme==="dark"?"#acbcd2":"#394960"},grid:{vertLines:{color:"#8090aa18"},horzLines:{color:"#8090aa18"}},timeScale:{timeVisible:true}});
  const price=chart.addSeries(CandlestickSeries);
  const vol=chart.addSeries(HistogramSeries,{priceScaleId:"vol",priceFormat:{type:"volume"}});
  price.priceScale().applyOptions({scaleMargins:{top:.06,bottom:.26}});
  vol.priceScale().applyOptions({scaleMargins:{top:.81,bottom:0}});
  let initial=true;
  api.current=data=>{
   const precision=Math.min(12,Math.max(...data.flatMap(b=>[b.open,b.high,b.low,b.close].map(v=>v.split(".")[1]?.length??0))));
   price.applyOptions({priceFormat:{type:"price",precision,minMove:10**-precision}});
   price.setData(data.map(b=>({time:b.time as UTCTimestamp,open:+b.open,high:+b.high,low:+b.low,close:+b.close})));
   vol.setData(data.flatMap(b=>b.volume===null?[]:[{time:b.time as UTCTimestamp,value:+b.volume,color:+b.close>=+b.open?"#14b8a67a":"#ef61797a"}]));
   if(initial){chart.timeScale().fitContent();initial=false;}
  };
  return ()=>{api.current=null;chart.remove()};
 },[theme]);
 useEffect(()=>api.current?.(bars),[bars,theme]);
 return <div ref={ref} style={{height:340,minWidth:0}}/>;
}
export default function MarketView({fixed}:{fixed?:string}){
 const {workspace}=useSessionFoundation(),q=useQuotes();
 const now=useQuoteTime(q.data);
 const [params,setParams]=useSearchParams();
 const selected=params.get("symbol");
 function select(next:string){
  if(fixed||next===selected)return;
  const updated=new URLSearchParams(params);
  updated.set("symbol",next);
  setParams(updated);
 }
 const [frame,setFrame]=useState<keyof typeof steps>("5m");
 const [stars,star]=useState<string[]>([]);
 const rows=q.data?.quotes??[],symbol=fixed||selected||rows[0]?.symbol||"";
 // Pin the initial quote without adding an extra browser history entry.
 useEffect(()=>{
  if(fixed||selected||!symbol||!q.isSuccess)return;
  const updated=new URLSearchParams(params);
  updated.set("symbol",symbol);
  setParams(updated,{replace:true});
 },[fixed,selected,symbol,q.isSuccess,params,setParams]);
 const current=rows.find(x=>x.symbol===symbol);
 const history=useQuery({queryKey:workspace.viewKey("bars:"+symbol+":"+frame),queryFn:()=>workspace.marketBars(symbol,frame),enabled:!!current,retry:1,refetchInterval:30000});
 const bars=history.data?.bars??[],last=bars.at(-1);
 if(q.isPending)return <p>Loading TESTNET market…</p>;
 if(q.isError||!current)return <p role="alert">Public TESTNET quote unavailable. <button onClick={()=>void q.refetch()}>Retry</button></p>;
 return <section className="terminal-panel b16-market">
 <div className="b16-tools"><strong>Delta India · Public TESTNET</strong>
 {!fixed&&<select aria-label="Chart instrument" value={symbol} onChange={e=>select(e.target.value)}>{rows.map(x=><option key={x.symbol}>{x.symbol}</option>)}</select>}
 {Object.keys(steps).map(f=><button key={f} aria-pressed={f===frame} onClick={()=>setFrame(f as keyof typeof steps)}>{f}</button>)}</div>
 <h2>{symbol}　{current.price}</h2>
 <p>24h change {signedChange(current.change)} · Volume {current.volume??"—"} · {new Date(current.at).toLocaleString()} {quoteDelayed(current.at,now)?" · Stale quote":""}</p>
 {history.isPending?<p>Loading candles…</p>:history.isError?<p role="alert">History unavailable. Retrying automatically.</p>:!last?<p>No closed candles</p>:<>
 <Plot bars={bars} key={symbol+frame}/>
 <small>Last closed · O {last.open}　H {last.high}　L {last.low}　C {last.close}　V {last.volume??"—"} {Date.now()/1000-last.time>steps[frame]*2?" · Stale history":""} {bars.some((b,i)=>i&&b.time-bars[i-1].time!==steps[frame])?" · Gaps in history":""}</small></>}
 {!fixed&&<div className="b16-tools"><button onClick={()=>star(stars.includes(symbol)?stars.filter(s=>s!==symbol):[...stars,symbol])}>{stars.includes(symbol)?"Remove from":"Add to"} watchlist</button>{stars.map(s=>{
   const quote=rows.find(x=>x.symbol===s);
   return <button key={s} onClick={()=>select(s)}>{s}　{quote?.price??"—"}{quote&&quoteDelayed(quote.at,now)?" · Delayed":""}</button>;
 })}</div>}
 </section>;
}
