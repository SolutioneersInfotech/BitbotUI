import {useEffect,useRef} from "react";
import {createChart,LineSeries,LineStyle,type UTCTimestamp} from "lightweight-charts";
import {useTerminalTheme} from "@/components/terminal/theme";
import type {ChartView,ChartFrame} from "./pick-chart-state";

export default function PickChart({frame,view,onView}:{frame:ChartFrame;view:ChartView;onView:(view:ChartView)=>void}) {
    const {theme}=useTerminalTheme();
    const host=useRef<HTMLDivElement>(null);
    useEffect(()=>{
        if(!host.current)return;
        const chart=createChart(host.current,{autoSize:true,height:360,layout:{background:{color:theme==="dark"?"#101820":"#ffffff"},textColor:theme==="dark"?"#e2e8f0":"#0f172a"}});
        for(const [field,color] of [["high","#94a3b8"],["low","#94a3b8"],["close","#14b8a6"]] as const){
            const series=chart.addSeries(LineSeries,{color,lineWidth:field==="close"?2:1,title:field});
            series.setData(frame.series.map(bar=>({time:Date.parse(bar.closesAt)/1000 as UTCTimestamp,value:Number(bar[field])})));
            if(field==="close"){
                const levels=[["Entry low",frame.levels.entryRange.low],["Entry high",frame.levels.entryRange.high],
                    ["Stop",frame.levels.stop],...frame.levels.targets.map(t=>[t.id,t.price])];
                for(const [title,price] of levels)series.createPriceLine({price:Number(price),title: title+" "+price,
                    color:title==="Stop"?"#ef4444":"#6366f1",lineWidth:1,lineStyle:LineStyle.Dashed,axisLabelVisible:false});
            }
        }
        if(view.from<view.to)chart.timeScale().setVisibleRange({from:view.from as UTCTimestamp,to:view.to as UTCTimestamp});
        else chart.timeScale().fitContent();
        chart.timeScale().subscribeVisibleTimeRangeChange(range=>{
            if(range&&typeof range.from==="number"&&typeof range.to==="number"&&(range.from!==view.from||range.to!==view.to))onView({...view,from:range.from,to:range.to});
        });
        return ()=>chart.remove();
    },[frame,theme]);
    return <><div ref={host} style={{height:360,width:"100%"}} aria-label="Synthetic high, low and close chart"/>
        <details><summary>Exact chart prices and entry zone</summary>
            <p>Entry {frame.levels.entryRange.low} – {frame.levels.entryRange.high} · Stop {frame.levels.stop}</p>
            {frame.levels.targets.map(t=><p key={t.id}>{t.id} · {t.price}</p>)}
            <table><caption>Authorized HLC series</caption><thead><tr><th>Close time</th><th>High</th><th>Low</th><th>Close</th></tr></thead>
                <tbody>{frame.series.map(b=><tr key={b.closesAt}><td>{b.closesAt}</td><td>{b.high}</td><td>{b.low}</td><td>{b.close}</td></tr>)}</tbody></table>
        </details></>;
}
