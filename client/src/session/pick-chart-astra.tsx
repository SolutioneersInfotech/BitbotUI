import {useEffect,useRef} from "react";
import {Chart,LineController,LineElement,PointElement,LinearScale,Tooltip,Legend} from "chart.js";
import {useTerminalTheme} from "@/components/terminal/theme";
import type {ChartFrame,ChartView} from "./pick-chart-state";
Chart.register(LineController,LineElement,PointElement,LinearScale,Tooltip,Legend);
export default function Astra({frame,view}:{frame:ChartFrame;view:ChartView}) {
    const canvas=useRef<HTMLCanvasElement>(null);
    const api=useRef<Chart<"line">|null>(null);
    const {theme}=useTerminalTheme();
    useEffect(()=>{
        if(!canvas.current)return;
        const color=theme==="dark"?"#e2e8f0":"#0f172a";
        const datasets=(["high","low","close"] as const).map(field=>({label:String(field),borderColor:field==="close"?"#14b8a6":"#94a3b8",
            data:frame.series.map(b=>({x:Date.parse(b.closesAt)/1000,y:Number(b[field])})),pointRadius:0}));
        for(const [label,value] of [["Entry low",frame.levels.entryRange.low],["Entry high",frame.levels.entryRange.high],["Stop",frame.levels.stop],...frame.levels.targets.map(t=>[t.id,t.price])])
            datasets.push({label:label+" "+value,borderColor:label==="Stop"?"#ef4444":"#6366f1",
                data:frame.series.map(b=>({x:Date.parse(b.closesAt)/1000,y:Number(value)})),pointRadius:0});
        const chart=new Chart(canvas.current,{type:"line",data:{datasets},options:{responsive:true,maintainAspectRatio:false,animation:false,
            scales:{x:{type:"linear",min:view.from,max:view.to,ticks:{color,callback:v=>new Date(Number(v)*1000).toISOString().slice(0,frame.timeframe==="1d"?10:16)}},y:{ticks:{color}}},
            plugins:{legend:{labels:{color}}}}});
        api.current=chart;
        return ()=>{api.current=null;chart.destroy();};
    },[frame,theme]);
    useEffect(()=>{
        const chart=api.current,x=chart?.options.scales?.x;
        if(!chart||!x)return;
        x.min=view.from;x.max=view.to;
        chart.update("none");
    },[view.from,view.to,frame,theme]);
    return <div style={{height:360}}><canvas ref={canvas} aria-label="Astra authorized HLC chart"/></div>;
}
