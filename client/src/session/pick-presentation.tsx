import * as Tooltip from "@radix-ui/react-tooltip";
import {History,LayoutGrid,RefreshCw} from "lucide-react";
import type {ReactNode} from "react";
import {experimentalStrategies,isPickStrategy,pickStrategies,pickStrategySupported,strategyInfo,strategyName} from "./strategy-registry";

export {categoryName,pickReason} from "./pick-labels";

function IconControl({label,tip,disabled,click,children}:{label:string;tip:string;disabled?:boolean;click:()=>void;children:ReactNode}){
    return <Tooltip.Root>
      <Tooltip.Trigger asChild><button type="button" className="terminal-button pick-icon-control"
        aria-label={label} title={tip} disabled={disabled} onClick={click}>{children}</button></Tooltip.Trigger>
      <Tooltip.Portal><Tooltip.Content className="pick-tooltip" side="bottom" sideOffset={6}>{tip}</Tooltip.Content></Tooltip.Portal>
    </Tooltip.Root>;
}
export function PickViewControls({history,toggle,refresh,pending,historyLabel="History",currentLabel="Current picks",refreshLabel="Refresh"}:{
    history:boolean;toggle:()=>void;refresh:()=>void;pending?:boolean;historyLabel?:string;currentLabel?:string;refreshLabel?:string;
}){
    const label=history?currentLabel:historyLabel;
    return <div className="pick-view-controls" aria-label="Opportunity view controls">
      <span className="pick-view-label" role="status">{history?"History":"Current"}</span>
      <Tooltip.Provider delayDuration={200}>
        <IconControl label={label} tip={history?"Show current picks":"Show historical outcomes"} click={toggle}>
          {history?<LayoutGrid size={18} aria-hidden="true"/>:<History size={18} aria-hidden="true"/>}
        </IconControl>
        <IconControl label={refreshLabel} tip={refreshLabel} disabled={pending} click={refresh}>
          <RefreshCw size={18} aria-hidden="true"/>
        </IconControl>
      </Tooltip.Provider>
    </div>;
}
export function PickRefresh({refresh,pending,label="Refresh"}:{refresh:()=>void;pending?:boolean;label?:string}){
    return <Tooltip.Provider delayDuration={200}><IconControl label={label} tip={label} disabled={pending} click={refresh}>
      <RefreshCw size={18} aria-hidden="true"/>
    </IconControl></Tooltip.Provider>;
}

/** An enabled filter is an exact known scanner version the source advertised. */
export function PickStrategySelect({selected,advertised,change}:{selected:string;advertised:readonly string[];change:(value:string)=>void}){
    const supported=Object.keys(pickStrategies).filter(id=>pickStrategySupported(id,advertised));
    const unavailable=Object.keys(pickStrategies).filter(id=>!pickStrategySupported(id,advertised));
    const unknown=Array.from(new Set([...advertised,selected].filter(id=>id&&!strategyInfo(id))));
    return <label>Strategy<select value={selected} onChange={e=>{
        const value=e.target.value;if(!value||pickStrategySupported(value,advertised))change(value);
    }}>
        <option value="">All strategies</option>
        {supported.length>0&&<optgroup label="Available in this source">{supported.map(id=><option key={id} value={id}>{strategyName(id)}</option>)}</optgroup>}
        {(unavailable.length>0||unknown.length>0)&&<optgroup label="Not available in this source">
          {unavailable.map(id=><option key={id} value={id} disabled>{strategyName(id)} · unavailable</option>)}
          {unknown.map(id=><option key={id} value={id} disabled>Unrecognized strategy · {id}</option>)}
        </optgroup>}
        <optgroup label="Automation only · not supported by Expert Picks">
          {Object.entries(experimentalStrategies).map(([id,info])=><option key={id} value={id} disabled>{info.name} · not supported</option>)}
        </optgroup>
    </select></label>;
}
type Source="synthetic"|"market";
function supportText(id:string,advertised:readonly string[],source:Source){
    if(!isPickStrategy(id))return "Experimental TESTNET Automation strategy; not implemented by Expert Picks.";
    if(!advertised.includes(id))return "No supported scanner reported by this source.";
    return source==="synthetic"?"Synthetic picks · 1d replay":"Delta India TESTNET · approved scanner timeframes only";
}
export function PickStrategyGuide({selected,advertised,source}:{selected:string;advertised:readonly string[];source:Source}){
    const info=strategyInfo(selected);
    const description=(id:string)=>{const row=strategyInfo(id)!;return <div key={id} className="pick-strategy-summary">
      <strong>{row.name}</strong><small>{row.family} · {supportText(id,advertised,source)}</small><p>{row.rule}</p>
    </div>};
    return <>
      {info&&<section className="terminal-panel pick-strategy-detail" aria-label="Selected strategy details">{description(selected)}</section>}
      {selected&&!info&&<p className="pick-caption">No verified description for this strategy version.</p>}
      <details className="terminal-panel pick-strategy-directory"><summary>Strategy rules and coverage</summary>
        <p>Rules are the strategy engine’s design, not promised performance. Only available versions filter this source.</p>
        <div className="pick-strategy-grid">{Object.keys(pickStrategies).map(description)}{Object.keys(experimentalStrategies).map(description)}</div>
      </details>
    </>;
}

