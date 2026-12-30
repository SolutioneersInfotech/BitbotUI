import { useId } from "react";
import { Activity, Archive, CircleCheck, CirclePause, CircleStop, LockKeyhole, OctagonAlert, ShieldAlert, TriangleAlert, Unplug } from "lucide-react";
import type { DerivedBotStatus } from "./testnet-state";

type State = DerivedBotStatus | "quarantined" | "reconciled" | "archived";

const icons = {
    running: Activity, paused: CirclePause, stopped: CircleStop, disconnected: Unplug,
    emergency_stopped: OctagonAlert, risk_halted: ShieldAlert, reconciliation_pending: TriangleAlert,
    quarantined: LockKeyhole, reconciled: CircleCheck, archived: Archive,
} satisfies Record<State, typeof Activity>;

// The visor mirrors the status badge. The text remains the accessible source of state.
function BotAvatar({state}: {state: State}) {
    const shell = useId();
    const offline = state === "archived" || state === "stopped" || state === "reconciled" || state === "disconnected";
    return <svg className="bot-avatar" viewBox="0 0 64 64" aria-hidden="true">
        <defs>
            <linearGradient id={shell} x2="0" y2="1">
                <stop stopColor="#f5f7ff"/>
                <stop offset="1" stopColor="#98a4c4"/>
            </linearGradient>
        </defs>
        <path d="M32 8v9" stroke="#8792b4" strokeWidth="3"/>
        <circle cx="32" cy="7" r="4" fill="currentColor"/>
        <path d="M18 59v-4q0-7 14-7t14 7v4" fill={`url(#${shell})`}/>
        <rect x="25" y="54" width="14" height="5" rx="2.5" fill="#222b45"/>
        <path d="M29 56.5h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
        <rect x="3" y="26" width="58" height="15" rx="5" fill="currentColor"/>
        <rect x="8" y="15" width="48" height="35" rx="13" fill={`url(#${shell})`} stroke="#7783a4"/>
        <rect x="12" y="21" width="40" height="23" rx="10" fill="#11182d" stroke="#616d95"/>
        <path d="M17 30q1-5 7-5h16" stroke="#364260" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
        <g stroke="var(--visor)" strokeWidth="4" strokeLinecap="round">
            {offline ? <path d="M21 34h5m12 0h5"/> : state === "paused" ? <path d="M28 30v7m8-7v7"/> :
                state === "running" ? <path d="M24 31v5m16-5v5"/> : <path d="M23 33h4m10 0h4M32 28v5m0 5v.1"/>}
        </g>
    </svg>;
}

export function BotIdentity({id, instrument, description, state, label}: {
    id: string; instrument: string; description: string; state: State; label: string;
}) {
    const Icon = icons[state];
    return <header className="bot-identity" data-mode={state}>
        <BotAvatar state={state}/>
        <div className="bot-identity-text">
            <div className="bot-identity-line">
                <span className="bot-id" title={id}>Bot #{id.slice(0,6)}</span>
                <span className="bot-state" data-state={state} data-alert={state==="reconciliation_pending"}>
                    <Icon size={13} aria-hidden="true"/>{label}
                </span>
            </div>
            <h3>{instrument}</h3>
            <small>{description}</small>
        </div>
    </header>;
}
