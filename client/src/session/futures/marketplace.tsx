import {useState} from "react";
import {DataState} from "@/components/terminal/states";
import {FuturesData,Header,useFuturesQuery,formatTerms} from "./shared";
import "./terminal.css";

export default function Marketplace({route}:{route:string}) {
    const query=useFuturesQuery("PAPER","catalogue",api=>api.catalogue("PAPER"));
    const [category,setCategory]=useState(""),[search,setSearch]=useState("");
    return <div className="terminal-page futures-terminal futures-stack">
        <Header title={route==="/markets"?"Markets":"Strategies"} description="Explore synthetic PAPER capabilities."/>
        <FuturesData readOnly query={query}>{data=><>
            <p className="terminal-mode">PAPER · {data.origin} · Simulated execution</p>
            <section className="futures-panel futures-form-grid" aria-label="Catalogue filters">
                <label>Category<select value={category} onChange={e=>setCategory(e.target.value)}>
                    <option value="">All categories</option>{Array.from(new Set(data.contracts.map(c=>c.market))).map(m=><option key={m}>{m}</option>)}
                </select></label>
                <label>Instrument search<input type="search" value={search} onChange={e=>setSearch(e.target.value)}/></label>
            </section>
            <p>Only listed contract and strategy combinations are supported for simulation. Deployment requires server authorization and risk approval.</p>
            {!data.contracts.some(c=>(!category||c.market===category)&&(c.label+" "+c.contractId).toLowerCase().includes(search.trim().toLowerCase()))&&<DataState state="empty">No matching instruments.</DataState>}
            {data.contracts.filter(c=>(!category||c.market===category)&&(c.label+" "+c.contractId).toLowerCase().includes(search.trim().toLowerCase())).map(c=><section className="futures-panel" key={c.contractId}>
                <h2>{c.label}</h2><p>{c.contractId} · {c.market} · {c.kind}</p>
                {route==="/markets"&&<dl className="futures-terms">{Object.entries({Settlement:c.settlementCurrency,Tick:c.tick,Lot:c.lot,Multiplier:c.multiplier,"Price domain":c.priceDomain,Leverage:c.leverage.join("×, ")+"×","Expiry simulation cut":c.expiry===null?"Perpetual":String(c.expiry)}).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
                <p>Provenance · Synthetic catalogue fixtures</p>
                {!c.strategies.length&&<DataState state="unavailable">No eligible strategies.</DataState>}
                {c.strategies.map(s=><details key={s.version}><summary>{s.label} · {s.version}</summary>
                    <p>Compatible instrument · {c.label}</p><p>Directions · {s.directions.join(", ")}</p>
                    <dl className="futures-terms">{s.parameters.map(p=><div key={p.key}><dt>{formatTerms(p.key)}</dt><dd>{p.value} · {p.editable?"Configurable":"Fixed"}</dd></div>)}</dl>
                </details>)}
            </section>)}
            <section className="futures-panel"><h2>Reference only</h2>{data.references.map(r=><p key={r}>{r} · Execution unavailable</p>)}</section>
        </>}</FuturesData>
    </div>;
}
