import {Component,lazy,Suspense,useState,type ReactNode} from "react";
import Classic from "./pick-chart";
import {chooseRenderer,initialChartView,frameIdentity,safeChartView,type ChartFrame} from "./pick-chart-state";
const Astra=lazy(()=>import("./pick-chart-astra"));
class RendererBoundary extends Component<{children:ReactNode;fallback:ReactNode},{failed:boolean}> {
    state={failed:false};
    static getDerivedStateFromError(){return {failed:true};}
    render(){return this.state.failed?this.props.fallback:this.props.children;}
}
export default function Comparison({frame}:{frame:ChartFrame}) {
    return <ComparisonState key={frameIdentity(frame)} frame={frame}/>;
}
function ComparisonState({frame}:{frame:ChartFrame}) {
    const enabled=import.meta.env.VITE_F02_CHART_COMPARISON==="1";
    const [requested,setRequested]=useState("classic"),[stored,setView]=useState(()=>initialChartView(frame));
    const view=safeChartView(frame,stored);
    const renderer=chooseRenderer(enabled,requested);
    const classic=<Classic frame={frame} view={view} onView={setView}/>;
    return <>
        {enabled&&<label>Chart renderer<select value={renderer} onChange={e=>setRequested(e.target.value)}>
            <option value="classic">Classic</option><option value="astra">Astra</option></select></label>}
        <div className="flex flex-wrap gap-3">
            <label>Visible from<select value={view.from} onChange={e=>setView({...view,from:Number(e.target.value)})}>
                {frame.series.filter(b=>Date.parse(b.closesAt)/1000<=view.to).map(b=><option key={b.closesAt} value={Date.parse(b.closesAt)/1000}>{b.closesAt}</option>)}
            </select></label>
            <label>Visible to<select value={view.to} onChange={e=>setView({...view,to:Number(e.target.value)})}>
                {frame.series.filter(b=>Date.parse(b.closesAt)/1000>=view.from).map(b=><option key={b.closesAt} value={Date.parse(b.closesAt)/1000}>{b.closesAt}</option>)}
            </select></label>
            <label>Selected observation<select value={view.selected} onChange={e=>setView({...view,selected:Number(e.target.value)})}>
                {frame.series.map((b,i)=><option key={b.closesAt} value={i}>{b.closesAt}</option>)}
            </select></label>
        </div>
        <p>Selected close · {frame.series[view.selected].close} · Data hash {frame.dataHash}</p>
        <div>
            {renderer==="astra"?<RendererBoundary fallback={<><p role="status">Astra unavailable. Showing Classic.</p>{classic}</>}>
                <Suspense fallback={<p role="status">Loading Astra chart…</p>}><Astra frame={frame} view={view}/></Suspense>
            </RendererBoundary>:classic}
        </div>
        <details><summary>Exact chart prices and entry zone</summary>
            <p>Entry {frame.levels.entryRange.low} – {frame.levels.entryRange.high} · Stop {frame.levels.stop}</p>
            {frame.levels.targets.map(t=><p key={t.id}>{t.id} · {t.price}</p>)}
            <table><caption>Authorized HLC series</caption><thead><tr><th>Close time</th><th>High</th><th>Low</th><th>Close</th></tr></thead>
                <tbody>{frame.series.map(b=><tr key={b.closesAt}><td>{b.closesAt}</td><td>{b.high}</td><td>{b.low}</td><td>{b.close}</td></tr>)}</tbody></table>
        </details>
    </>;
}
