import {useEffect,useRef} from "react";
import {createChart,LineSeries,LineStyle,type IChartApi,type UTCTimestamp} from "lightweight-charts";
import {useTerminalTheme} from "@/components/terminal/theme";
import type {ChartView,ChartFrame} from "./pick-chart-state";

export default function PickChart({frame,view,onView}:{frame:ChartFrame;view:ChartView;onView:(view:ChartView)=>void}) {
    const {theme}=useTerminalTheme();
    const host=useRef<HTMLDivElement>(null);
    const api=useRef<IChartApi|null>(null),syncing=useRef(false);
    const latest=useRef({view,onView});
    latest.current={view,onView};
    useEffect(()=>{
        if(!host.current)return;
        const chart=createChart(host.current,{width:host.current.clientWidth,height:360,layout:{background:{color:theme==="dark"?"#101820":"#ffffff"},textColor:theme==="dark"?"#e2e8f0":"#0f172a"}});
        api.current=chart;
        const market=frame.source==="DELTA_INDIA_TESTNET";
        const precision=market?Math.min(15,Math.max(...[
            ...frame.series.flatMap(b=>[b.high,b.low,b.close]),frame.levels.stop,frame.levels.entryRange.low,
            frame.levels.entryRange.high,...frame.levels.targets.map(t=>t.price)
        ].map(value=>value.split(".")[1]?.length??0))):2;
        if(market)chart.timeScale().applyOptions({timeVisible:frame.timeframe!=="1d",secondsVisible:false});
        for(const [field,color] of [["high","#94a3b8"],["low","#94a3b8"],["close","#14b8a6"]] as const){
            const series=chart.addSeries(LineSeries,{color,lineWidth:field==="close"?2:1,title:field,
                ...(market?{priceFormat:{type:"price" as const,precision,minMove:10**-precision}}:{})});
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
        // Layout and programmatic ranges must not replace the shared user viewport.
        let gesturing=false,pointerHeld=false;
        let releaseTimer:ReturnType<typeof setTimeout>|undefined;
        const settle=()=>{
            clearTimeout(releaseTimer);
            if(!pointerHeld)releaseTimer=setTimeout(()=>{gesturing=false;},200);
        };
        const begin=()=>{clearTimeout(releaseTimer);pointerHeld=true;gesturing=true;};
        const end=()=>{pointerHeld=false;settle();};
        const wheel=()=>{gesturing=true;settle();};
        host.current.addEventListener("pointerdown",begin);
        host.current.addEventListener("wheel",wheel,{passive:true});
        window.addEventListener("pointerup",end);
        window.addEventListener("pointercancel",end);
        const changed=(range:{from:unknown;to:unknown}|null)=>{
            if(!gesturing||syncing.current||!range||typeof range.from!=="number"||typeof range.to!=="number")return;
            settle();
            const current=latest.current;
            if(range.from!==current.view.from||range.to!==current.view.to)
                current.onView({...current.view,from:range.from,to:range.to});
        };
        chart.timeScale().subscribeVisibleTimeRangeChange(changed);
        const observer=new ResizeObserver(()=>{
            const current=latest.current.view;
            syncing.current=true;
            try{
                if(host.current)chart.resize(host.current.clientWidth,360);
                if(current.from<current.to)chart.timeScale().setVisibleRange({from:current.from as UTCTimestamp,to:current.to as UTCTimestamp});
            }finally{syncing.current=false;}
        });
        const element=host.current;
        observer.observe(element);
        return ()=>{
            observer.disconnect();
            clearTimeout(releaseTimer);
            element.removeEventListener("pointerdown",begin);
            element.removeEventListener("wheel",wheel);
            window.removeEventListener("pointerup",end);
            window.removeEventListener("pointercancel",end);
            chart.timeScale().unsubscribeVisibleTimeRangeChange(changed);
            api.current=null;
            chart.remove();
        };
    },[frame,theme]);
    useEffect(()=>{
        const chart=api.current;
        if(!chart||view.from>=view.to)return;
        const current=chart.timeScale().getVisibleRange();
        if(current?.from===view.from&&current?.to===view.to)return;
        syncing.current=true;
        try{chart.timeScale().setVisibleRange({from:view.from as UTCTimestamp,to:view.to as UTCTimestamp});}
        finally{syncing.current=false;}
    },[view.from,view.to,frame,theme]);
    return <div ref={host} style={{height:360,width:"100%"}} aria-label="Authorized high, low and close chart"/>;
}
