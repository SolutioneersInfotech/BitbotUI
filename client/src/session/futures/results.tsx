import {useState} from "react";
import {CartesianGrid,Line,LineChart,ResponsiveContainer,Tooltip,XAxis,YAxis} from "recharts";
import {DataState} from "@/components/terminal/states";
import {FuturesData,PortfolioFacts,Table,cutLabel,money,percent,useFuturesQuery,type Models} from "./shared";
import {Records} from "./records";

function EquityChart({points,drawdown}:{points:Models["Point"][];drawdown:boolean}) {
    const name=drawdown?"Drawdown":"Equity";
    const plot=points.map(p=>({cut:p.cut,amount:drawdown?(p.drawdown===null?null:Number(p.drawdown)*100):
        p.equityUSD===null?null:Number(p.equityUSD)}));
    if(!plot.some(p=>p.amount!==null)) return <DataState state="unavailable">No eligible {name.toLowerCase()} values.</DataState>;
    return <figure className="futures-chart" aria-label={name+" chart"}>
        <figcaption>{name} <small>{drawdown?"% from peak":"USD"}</small></figcaption>
        <div className="futures-plot">
        <ResponsiveContainer height="100%" width="100%">
            <LineChart data={plot} margin={{left:2,right:10,top:12,bottom:4}} accessibilityLayer>
                <CartesianGrid vertical={false} stroke="var(--astra-line)" strokeDasharray="3 3"/>
                <XAxis dataKey="cut" tickFormatter={value=>new Date(value).toISOString().slice(5,10)} tick={{fontSize:11}}
                    minTickGap={24} stroke="var(--astra-muted)" />
                <YAxis tick={{fontSize:11}} tickFormatter={value=>String(value)+(drawdown?"%":"")}
                    width={54} domain={drawdown?[0,"auto"]:["dataMin - 5","dataMax + 5"]} stroke="var(--astra-muted)" />
                <Tooltip labelFormatter={label=>cutLabel(Number(label))}
                    formatter={(_value,_key,item)=>{
                        const point=points.find(p=>p.cut===item.payload.cut);
                        return [drawdown?percent(point?.drawdown):money(point?.equityUSD),name];
                    }} contentStyle={{background:"var(--astra-panel)",borderColor:"var(--astra-line)",color:"var(--astra-ink)"}}/>
                <Line type="linear" dataKey="amount" stroke={drawdown?"var(--futures-amber)":"var(--astra-accent)"}
                    strokeWidth={2} dot={false} connectNulls={false} isAnimationActive={false}/>
            </LineChart>
        </ResponsiveContainer></div>
    </figure>;
}

export function ResearchResult({id}:{id:string}) {
    const [samples,setSamples]=useState(false);
    const result=useFuturesQuery("BACKTEST","result:"+id,async api=>{
        const first=await api.result(id,{limit:50});
        const points=[...first.points];
        let cursor=first.nextCursor;
        const seen=new Set<string>();
        while(cursor) {
            if(seen.size>=8||seen.has(cursor)) throw Error("Equity page limit");
            seen.add(cursor);
            const page=await api.result(id,{limit:50,cursor});
            points.push(...page.points);
            cursor=page.nextCursor;
        }
        return {...first,points};
    });
    return <><FuturesData readOnly query={result}>{data=><>
        <section className="futures-panel" aria-label="Backtest result">
            <div className="futures-section-title"><h2>Backtest result</h2><span>Synthetic USD · cursor {data.status.cursor}</span></div>
            <PortfolioFacts portfolio={data.portfolio} detail/>
        </section>
        <section className="futures-panel" aria-label="Equity and drawdown">
            <div className="futures-section-title"><h2>Equity &amp; drawdown</h2><span>Confirmed simulated ledger</span></div>
            {data.points.length?<><div className="futures-charts"><EquityChart points={data.points} drawdown={false}/>
                <EquityChart points={data.points} drawdown/></div>
                <button type="button" className="terminal-button" aria-expanded={samples} onClick={()=>setSamples(v=>!v)}>
                    {samples?"Hide equity samples":"Show equity samples"}
                </button>
                {samples&&<div className="futures-samples"><Table labels={["Synthetic cut","Equity","Drawdown"]} label="Equity sample values">
                    {data.points.map(p=><tr key={p.cut}><td>{cutLabel(p.cut)}</td><td>{money(p.equityUSD)}</td><td>{percent(p.drawdown)}</td></tr>)}
                </Table></div>}</>:<DataState state="empty">No equity observations.</DataState>}
        </section>
    </>}</FuturesData><Records key={id} id={id} mode="BACKTEST" kind="fills"/></>;
}
