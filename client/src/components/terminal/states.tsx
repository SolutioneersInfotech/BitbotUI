import type { ReactNode } from "react";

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
  return (
    <div className="terminal-state" data-state={state} role={state === "error" ? "alert" : "status"}>
      <span className="terminal-state-label">{stateLabels[state]}</span>
      <span>{children}</span>
      {retry && <button className="terminal-button" type="button" onClick={retry}>Retry</button>}
    </div>
  );
}
