import {useState} from "react";
import {formatDecimal as amount} from "../components/terminal/financial";
import {adapter,supports,type Profile} from "./broker-read";
import {Evidence,useObservation,type Models} from "./broker-observation";

function utc(time:string){
  const at=new Date(Number(time));
  return Number.isFinite(at.getTime())&&at.getTime()>0?at.toISOString():"Unavailable";
}

function Table({title,columns,rows}:{title:string;columns:string[];rows:string[][]}){
  return <section className="ws-panel"><h2>{title}</h2>
    {rows.length?<div className="broker-grid"><table aria-label={title}>
      <thead><tr>{columns.map(c=><th key={c}>{c}</th>)}</tr></thead>
      <tbody>{rows.map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody>
    </table></div>:<p>No records returned in this observation.</p>}
  </section>;
}

export function Inventory({data,profile}:{data:Models["BrokerInventory"]|Models["CryptoEvidence"];profile:Profile}){
  const has=(op:Profile["enabled"][number])=>profile.enabled.includes(op);
  if("currency" in data)return <>
    <div className="ws-panel">Available · INR {amount(data.available)}</div>
    {(["holdings","positions"] as const).map(key=>has(key)&&<Table key={key} title={key==="holdings"?"Holdings":"Positions"}
      columns={["Instrument","Product","Quantity","Average (INR)","P&L (INR)"]}
      rows={data[key].map(r=>[r.instrumentId,r.product,amount(r.quantity),amount(r.average),r.pnl==null?"Not reported by broker":amount(r.pnl)])}/>)}
    {has("orders")&&<Table title="Broker orders" columns={["Order","Instrument","Product","Side","State","Quantity","Filled"]}
      rows={data.orders.map(r=>[r.orderId,r.instrumentId,r.product,r.side,r.state,amount(r.quantity),amount(r.filled)])}/>}
    {has("fills")&&<Table title="Trades" columns={["Trade","Order","Instrument","Product","Side","Quantity","Price (INR)"]}
      rows={data.fills.map(r=>[r.tradeId,r.orderId,r.instrumentId,r.product,r.side,amount(r.quantity),amount(r.price)])}/>}
  </>;
  return <>
    <Table title="Account balances" columns={["Asset","Balance","Available","Locked"]}
      rows={data.balances.map(b=>[b.asset,amount(b.balance),amount(b.available),amount(b.locked)])}/>
    <p>{data.symbol} · Native units · Recent orders and fills only (up to 50 each). {data.truncated?"Window truncated. ":""}
      Missing records cannot confirm closure or a flat position.</p>
    {has("positions")&&<Table title="Positions" columns={["Side","Quantity","Entry"]}
      rows={data.positions.map(r=>[r.side??"Unavailable",amount(r.quantity),amount(r.entry)])}/>}
    {has("orders")&&<Table title="Recent orders" columns={["Order","Side","State","Quantity","Filled"]}
      rows={data.orders.map(r=>[r.id,r.side,r.status,amount(r.quantity),amount(r.filled)])}/>}
    {has("fills")&&<Table title="Recent fills" columns={["Fill","Order","Side","Quantity","Price","Fee","Fee asset","Time (UTC)"]}
      rows={data.fills.map(r=>[r.id,r.orderId,r.side,amount(r.quantity),amount(r.price),amount(r.fee),r.feeAsset??"Unavailable",utc(r.time)])}/>}
  </>;
}

export function BrokerPortfolio({profile}:{profile:Profile}){
  const crypto=adapter(profile)?.crypto;
  const [symbol,set]=useState("");
  const result=useObservation(profile,crypto?symbol?{resource:"account",instrumentId:symbol}:undefined:{resource:"account"});
  if(!supports(profile,"account"))return <p>Account reads are unavailable for this profile.</p>;
  return <>
    <p>External broker evidence · Separate from bot wallets. Coverage depends on the broker’s reporting window.</p>
    {crypto&&<form className="broker-tools" onSubmit={e=>{e.preventDefault();set(String(new FormData(e.currentTarget).get("symbol")).toUpperCase());}}>
      <label>Exact market symbol <input required pattern="[A-Za-z0-9]{2,32}" name="symbol" placeholder="e.g. BTCUSDT"/></label>
      <button>Read account</button>
    </form>}
    <Evidence result={result}/>
    {result.value?.resource==="account"&&<Inventory profile={profile} data={result.value.data}/>}
  </>;
}
