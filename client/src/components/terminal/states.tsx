import { useEffect, useState, type ReactNode } from "react";

const stateLabels = {
  loading: "Loading",
  empty: "Empty",
  stale: "Stale",
  error: "Error",
  unavailable: "Unavailable",
};

export function DataState({ state, children, retry }: {
  state: keyof typeof stateLabels;
  children: ReactNode;
  retry?: () => void;
}) {
  const [showLoading,setShowLoading]=useState(false);
  useEffect(()=>{
    if(state!=="loading"){setShowLoading(false);return;}
    const timer=window.setTimeout(()=>setShowLoading(true),160);
    return ()=>{window.clearTimeout(timer);setShowLoading(false);};
  },[state]);
  const quiet=state==="loading"&&!showLoading;
  return (
    <div className="terminal-state" data-state={state} role={state === "error" ? "alert" : "status"} aria-busy={state==="loading"}>
      <span className="terminal-state-label" style={quiet?{visibility:"hidden"}:undefined}>{stateLabels[state]}</span>
      <span style={quiet?{visibility:"hidden"}:undefined}>{children}</span>
      {retry && <button className="terminal-button" type="button" onClick={retry}>Retry</button>}
    </div>
  );
}
