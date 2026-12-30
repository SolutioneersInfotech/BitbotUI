import {useState} from "react";
import type {Mode} from "../workspace";
import {DataState} from "@/components/terminal/states";
import {FuturesData,useFuturesQuery,formatTerms,type Models} from "./shared";

const names:Record<Models["Contract"]["market"],string>={crypto:"Cryptocurrency",metals:"Metals",oil:"Oil",
    "equity-index":"Equity indices",equity:"Individual equities"};

export function Selector({mode,disabled,onChoose,action}:{mode:Mode;disabled:boolean;action:string;
    onChoose:(s:Models["Selection"])=>void}) {
    const [market,setMarket]=useState(""),[id,setId]=useState(""),[variant,setVariant]=useState(""),[direction,setDirection]=useState<""|"up"|"down">("");
    const catalogue=useFuturesQuery(mode,"catalogue",api=>api.catalogue(mode));
    const scenarios=useFuturesQuery(mode,"scenarios",api=>api.scenarios(mode));
    return <FuturesData query={catalogue}>{data=><FuturesData query={scenarios}>{list=>{
        if(!data.contracts.length||!list.items.length) return <DataState state="empty">No qualified synthetic contracts or scenario choices.</DataState>;
        const markets=Array.from(new Set(data.contracts.map(c=>c.market)));
        const contract=data.contracts.find(c=>c.contractId===id&&c.market===market);
        const strategy=contract?.strategies.find(s=>s.version===variant);
        const choice=list.items.find(s=>s.id===direction);
        return <form className="futures-panel futures-select" aria-label={mode==="PAPER"?"PAPER strategy configuration":"BACKTEST experiment configuration"}
            onSubmit={event=>{event.preventDefault();if(contract&&strategy&&choice)onChoose({
                contractId:contract.contractId as Models["Selection"]["contractId"],strategy:strategy.version as Models["Selection"]["strategy"],scenario:choice.id,
            });}}>
            <h2>{mode==="PAPER"?"Configure deployment":"Configure experiment"}</h2>
            <div className="futures-form-grid">
                <label>Market<select aria-label="Market" disabled={disabled} value={market} onChange={e=>{setMarket(e.target.value);setId("");setVariant("");}}>
                    <option value="">Select market</option>{markets.map(m=><option key={m} value={m}>{names[m]}</option>)}
                </select></label>
                <label>Contract<select aria-label="Contract" disabled={disabled||!market} value={id} onChange={e=>{setId(e.target.value);setVariant("");}}>
                    <option value="">Select contract</option>{data.contracts.filter(c=>c.market===market).map(c=><option key={c.contractId} value={c.contractId}>{c.label}</option>)}
                </select></label>
                <label>Strategy<select aria-label="Strategy" disabled={disabled||!contract} value={variant} onChange={e=>setVariant(e.target.value)}>
                    <option value="">Select strategy</option>{contract?.strategies.map(s=><option key={s.version} value={s.version}>{s.label}</option>)}
                </select></label>
                <label>Scenario<select aria-label="Scenario" disabled={disabled} value={direction} onChange={e=>setDirection(e.target.value as ""|"up"|"down")}>
                    <option value="">Select scenario</option>{list.items.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}
                </select></label>
            </div>
            {contract&&<dl className="futures-terms"><div><dt>Settlement</dt><dd>Synthetic {contract.settlementCurrency}</dd></div>
                <div><dt>Leverage</dt><dd>{contract.leverage.map(n=>n+"×").join(", ")} fixed</dd></div>
                <div><dt>Price domain</dt><dd>{contract.priceDomain==="signed"?"Signed prices":"Positive prices"}</dd></div>
                <div><dt>Tick / lot / multiplier</dt><dd>{contract.tick} / {contract.lot} / {contract.multiplier}</dd></div>
                {strategy&&<div><dt>Strategy directions</dt><dd>{strategy.directions.join(" · ")}</dd></div>}</dl>}
            {strategy&&<details><summary>Fixed strategy parameters</summary><dl className="futures-terms">
                {strategy.parameters.map(p=><div key={p.key}><dt>{formatTerms(p.key)}</dt><dd>{p.value}</dd></div>)}
            </dl></details>}
            <p className="futures-caption">Simulated execution only. Reference indices are discovery-only. Contract terms are fixtures, including SENSEX and stock futures.</p>
            <div><button type="submit" className="terminal-button futures-primary" disabled={disabled||!contract||!strategy||!choice}>{action}</button></div>
        </form>;
    }}</FuturesData>}</FuturesData>;
}
