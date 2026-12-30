const categoryLabels:Record<string,string>={crypto:"Crypto",metals:"Metals",oil:"Oil & energy","equity-index":"Equity indices",equity:"Equities"};
export const categoryName=(key:string|undefined)=>(key&&Object.hasOwn(categoryLabels,key)?categoryLabels[key]:key||"Category unavailable");


export function pickReason(reason:unknown){
    if(typeof reason!=="string")return "No strategy explanation supplied.";
    const known:Record<string,string>={
      entry:"The strategy identified an eligible hypothetical entry at the observed cutoff.",
      rebalance:"The strategy requested a hypothetical exposure adjustment.",
      validity_window_elapsed:"The hypothetical plan’s observation window elapsed.",
      observed_close_only_no_execution:"A qualifying close was observed; no execution occurred.",
      EP1_freshness_at_closed_cut:"The heuristic freshness score changed at a finalized cutoff.",
      all_targets_observed:"All hypothetical target levels were observed.",
      trend_exit:"Trend conditions no longer qualified.",
      exit_channel:"The opposite exit channel was crossed.",
      range_invalidated:"The eligible range regime was invalidated.",
      convergence:"The strategy observed convergence toward its range mean.",
      holding_limit:"The strategy’s maximum observation age was reached.",
    };
    return Object.hasOwn(known,reason)?known[reason]:"Engine reason: "+reason;
}
