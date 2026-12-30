import {useMemo,useState} from "react";
import {formatDecimal} from "../components/terminal/financial";
import {adapter,supports,type Profile,type Read} from "./broker-read";
import {Evidence,useObservation,type Models} from "./broker-observation";
import {useSessionFoundation} from "./provider";
import {assetNames} from "./screener";
import {defaults,frames,type Frame} from "./studies";
import {validBars} from "./market";
import Plot,{type Style} from "./market-plot";
import "./market-view.css";

type Item=Models["BrokerInstruments"]["items"][number]|Models["CryptoListing"];
type Minutes=NonNullable<Extract<Read,{resource:"history"}>["minutes"]>;
const id=(i:Item)=>"id" in i?i.id:i.symbol;
const segment=(i:Item)=>"segment" in i?i.segment:i.classification.contractType;
const exchange=(i:Item)=>i.classification.exchange??"Unknown";
const day=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
const columns={symbol:(i:Item)=>i.symbol,exchange,segment,asset:(i:Item)=>assetNames[i.classification.assetClass],
  type:(i:Item)=>i.classification.contractType};

function Instrument({profile,item,large}:{profile:Profile;item:Item;large:boolean}){
  const [minutes,setMinutes]=useState<Minutes>("5"),[date,setDate]=useState("");
  const [style,setStyle]=useState<Style>("Candles");
  const frame:Frame=minutes==="60"?"1h":`${minutes}m`;
  const [studies,study]=useState(()=>defaults(frame));
  const crypto=adapter(profile)!.crypto,classification=item.classification,instrumentId=id(item);
  const history=useObservation(profile,{resource:"history",instrumentId,minutes,...(crypto?{}:{date:date||day()})});
  const quote=useObservation(profile,{resource:"quote",instrumentId});
  const calendar=useObservation(profile,{resource:"calendar",instrumentId,date:date||day()});
  const data=history.value?.resource==="history"?history.value.data:undefined;
  const bars=useMemo(()=>!data?[]:(Array.isArray(data)?data:data.candles).map(c=>({
    time:("at" in c?c.at:c.opensAt)/1000,open:c.open,high:c.high,low:c.low,close:c.close,volume:c.volume
  })),[data]);
  const valid=useMemo(()=>validBars(bars),[bars]);
  const q=quote.value?.resource==="quote"?quote.value.data:undefined;
  const hours=calendar.value?.resource==="calendar"?calendar.value.data:undefined;
  return <div className="ta-inner">
    <div className="ta-row"><h2>{item.symbol}</h2><strong>{classification.quoteCurrency} {q?formatDecimal(q.price):"—"}</strong>
      {q&&"basis" in q&&<small>{q.basis}</small>}</div>
    {quote.enabled?<Evidence result={quote}/>:<small>Quotes unavailable for this profile.</small>}
    <div className="broker-tags">{[exchange(item),segment(item),columns.asset(item),columns.type(item)].map((v,i)=><span key={i}>{v}</span>)}</div>
    <p>{"name" in item&&item.name} · {classification.underlying??"Underlying unavailable"} · Lot {classification.lotSize??"—"} ·
      {"tickMinor" in item?" Tick (provider minor units) "+(item.tickMinor??"—"):" Tick "+item.tick}
      {classification.isin&&" · ISIN "+classification.isin}
      {"expiryDate" in item&&item.expiryDate&&" · Expiry "+item.expiryDate}
      {classification.optionType&&" · "+classification.optionType+" "+classification.strike}
      {classification.settlementCurrency&&" · Settles in "+classification.settlementCurrency}</p>
    {!crypto&&(history.enabled||calendar.enabled)&&<label>Session date (IST) <input type="date" max={day()} value={date||day()} onChange={e=>setDate(e.target.value)}/></label>}
    {hours&&<p>{hours.date} · {hours.state} · {hours.timezone} {hours.windows.map(w=>
      [w.start,w.end].map(t=>new Date(t).toLocaleTimeString("en-IN",{timeZone:"Asia/Kolkata"})).join(" – ")).join(", ")}</p>}
    {!calendar.enabled&&<small>Broker calendar unavailable.</small>}
    {calendar.enabled&&<Evidence result={calendar}/>}
    {history.enabled?<>
      <div className="ta-row ta-frames" role="group" aria-label="Timeframe">
        {(["1","5","15","30","60"] as const).map(m=><button key={m} aria-pressed={minutes===m}
          onClick={()=>{setMinutes(m);study(defaults(m==="60"?"1h":`${m}m`));}}>{m==="60"?"1h":m+"m"}</button>)}
        <select aria-label="Chart type" value={style} onChange={e=>setStyle(e.target.value as Style)}>
          {["Candles","Line","Area"].map(v=><option key={v}>{v}</option>)}</select>
      </div>
      <details><summary>Indicators</summary><div className="ta-row">{studies.map(s=><label key={s.name}>
        <input type="checkbox" checked={s.on} onChange={()=>study(list=>list.map(x=>x.name===s.name?{...x,on:!x.on}:x))}/>{s.name}
      </label>)}</div></details>
      <Evidence result={history}/>
      {!!bars.length&&valid&&<Plot key={JSON.stringify([instrumentId,minutes,date])} bars={bars} style={style} large={large} studies={studies} step={frames[frame]}/>}
      {!!bars.length&&!valid&&<p>Invalid candle sequence. Chart unavailable.</p>}
      {data&&!bars.length&&<p>No closed candles returned for this window.</p>}
      {data&&!Array.isArray(data)&&!!data.missing.length&&<small>{data.missing.length} missing intervals.</small>}
    </>:<p>Historical candles unavailable for this profile.</p>}
    <small>Technical sentiment and news are currently qualified only for eligible Delta India TESTNET instruments.</small>
  </div>;
}

export function BrokerMarkets({profile,large}:{profile:Profile;large:boolean}){
  const {workspace}=useSessionFoundation();
  const crypto=adapter(profile)!.crypto;
  const key=JSON.stringify([...workspace.viewKey("broker-favorites"),profile.environment]);
  const [stars,star]=useState<string[]>(()=>{
    try{const v=JSON.parse(localStorage.getItem(key)??"[]");if(Array.isArray(v)&&v.every(x=>typeof x==="string"))return v;}catch{}
    return [];
  });
  const [query,search]=useState(""),[page,setPage]=useState(1),[selected,select]=useState("");
  const [only,favorite]=useState(false),[filters,filter]=useState<Record<string,string>>({});
  const [sort,order]=useState<keyof typeof columns>("symbol"),[dir,reverse]=useState(1);
  const result=useObservation(profile,query?{resource:"search",query,...(crypto?{}:{page:String(page)})}:undefined);
  const data=result.value?.resource==="search"?result.value.data:undefined;
  const items:Item[]=!data?[]:Array.isArray(data)?data:data.items;
  const pages=data&&!Array.isArray(data)?Math.min(20,data.totalPages):1;
  const options=["exchange","segment","asset","type"] as const;
  const rows=items.filter(i=>(!only||stars.includes(id(i)))&&options.every(k=>!filters[k]||columns[k](i)===filters[k]))
    .sort((a,b)=>dir*columns[sort](a).localeCompare(columns[sort](b)));
  const item=items.find(i=>id(i)===selected);
  if(!supports(profile,"search"))return <p>Instrument discovery unavailable. Check catalogue approval in Integrations.</p>;
  return <section className="terminal-panel b16-market ta-market ta-split">
    <div className="ta-screen">
      <form className="broker-tools" onSubmit={e=>{
        e.preventDefault();
        const q=String(new FormData(e.currentTarget).get("search")).trim();
        if(!q)return;
        search(crypto?q.toUpperCase():q);setPage(1);select("");filter({});favorite(false);
      }}>
        <input name="search" required maxLength={crypto?32:50} pattern={crypto?"[A-Za-z0-9]{2,32}":undefined} aria-label="Search instruments"
          placeholder={crypto?"Exact symbol":"Name or symbol"}/>
        <button>Search</button><button type="button" aria-pressed={only} onClick={()=>favorite(!only)}>Favorites</button>
      </form>
      <div className="broker-tools">{options.map(k=><select key={k} aria-label={"Filter "+k} value={filters[k]??""}
        onChange={e=>filter({...filters,[k]:e.target.value})}>
        <option value="">All · {k}</option>{Array.from(new Set(items.map(columns[k]))).map(v=><option key={v}>{v}</option>)}
      </select>)}</div>
      <div className="broker-tools">
        <small>{rows.length} matches on page {page}</small>
        {!crypto&&<><button disabled={page<=1} onClick={()=>{setPage(page-1);select("");}}>Previous</button>
          <button disabled={page>=pages} onClick={()=>{setPage(page+1);select("");}}>Next</button></>}
        {result.error&&<Evidence result={result}/>}
      </div>
      <div className="ta-scroll"><table><thead><tr><th>★</th>
        {(["symbol","exchange","type","asset"] as const).map(k=><th key={k}><button onClick={()=>{order(k);reverse(sort===k?-dir:1);}}>
          {k} {sort===k?dir>0?"↑":"↓":""}</button></th>)}</tr></thead>
        <tbody>{rows.map(i=><tr key={id(i)} data-active={selected===id(i)}>
          <td><button aria-label={"Favorite "+i.symbol} aria-pressed={stars.includes(id(i))} onClick={()=>{
            const next=stars.includes(id(i))?stars.filter(k=>k!==id(i)):[...stars,id(i)];
            star(next);try{localStorage.setItem(key,JSON.stringify(next));}catch{}
          }}>★</button></td>
          <td><button onClick={()=>select(id(i))} title={i.symbol}>{i.symbol}</button><small>{segment(i)}</small></td>
          <td>{exchange(i)}</td><td>{columns.type(i)}</td><td>{columns.asset(i)}</td>
        </tr>)}</tbody></table>
        {!query?<p>Search the authorized catalogue. Favorites and filters apply to this page.</p>:!data&&!result.error?<p>Searching…</p>:
          data&&!rows.length?<p>No matching listings.</p>:null}
      </div>
    </div>
    {item?<Instrument key={"revision" in item?JSON.stringify([item.key,item.revision]):item.id} profile={profile} item={item} large={large}/>:<div className="ta-inner"><p>Select a listing to inspect terms and available market evidence.</p></div>}
  </section>;
}
