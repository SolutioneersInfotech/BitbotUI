import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import type { components } from "../api/futures.generated";

type Technical = NonNullable<components["schemas"]["MarketIntelligence"]["technical"]>;
type Vote = Technical["votes"][keyof Technical["votes"]];
const zones = ["Strong Bearish", "Bearish", "Neutral", "Bullish", "Strong Bullish"] as const;

function Dial({ name, position, label }: { name: string; position: number; label: string }) {
  return <div className="ta-dial">
    <svg viewBox="0 0 220 118" role="meter" aria-label={name} aria-valuemin={1}
      aria-valuemax={zones.length} aria-valuenow={position + 1} aria-valuetext={label}>
      <g transform="translate(110 108)">
        {zones.map((zone, index) => <path key={zone} data-selected={index === position}
          transform={`rotate(${(index - 2) * 36})`} d="M -26.46 -92.28 A 96 96 0 0 1 26.46 -92.28"
          fill="none" strokeWidth={index === position ? 16 : 12} />)}
        <g fill="var(--astra-ink)" transform={`rotate(${(position - 2) * 36})`}>
          <path d="M -4 0 L 0 -83 L 4 0 Z"/>
          <circle r="8"/><circle r="3" fill="var(--astra-panel)"/>
        </g>
      </g>
    </svg>
    <strong>{label}</strong>
  </div>;
}

function Signal({ name, vote }: { name: string; vote: Vote }) {
  const Icon = vote === 1 ? ArrowUp : vote === -1 ? ArrowDown : Minus;
  const direction = vote === 1 ? "Bullish" : vote === -1 ? "Bearish" : "Neutral";
  return <span>{name}<Icon size={14} data-vote={vote} role="img" aria-label={direction}/></span>;
}

type SignalPair = [string, Vote];
function Breakdown({ title, first, second }: { title: string; first: SignalPair; second: SignalPair }) {
  // The five positions indicate agreement between the two signs, not price magnitude.
  const position = first[1] + second[1] + 2;
  const middle = first[1] === 0 ? "Neutral" : "Mixed";
  const label = ["Bearish", "Bearish bias", middle, "Bullish bias", "Bullish"][position]!;
  return <div className="ta-breakdown">
    <h3>{title}</h3>
    <Dial name={title} position={position} label={label}/>
    <small>
      <Signal name={first[0]} vote={first[1]}/>
      <Signal name={second[0]} vote={second[1]}/>
    </small>
  </div>;
}

export function SentimentGauges({ technical, stale, observed }: {
  technical: Technical; stale: boolean; observed: string;
}) {
  const { classification, bearish, neutral, bullish, votes } = technical;
  return <div className="ta-sentiment-reading">
    <div className="ta-overall">
      <Dial name="Technical sentiment" position={zones.indexOf(classification)} label={classification}/>
      <div className="ta-votes">
        <span>{bearish} bearish</span><span>{neutral} neutral</span><span>{bullish} bullish</span>
      </div>
    </div>
    {votes && <div className="ta-breakdowns">
      <Breakdown title="Trend" first={["EMA 10 vs 40", votes.ema10vs40]} second={["Close vs EMA 40", votes.closeVsEma40]}/>
      <Breakdown title="Momentum" first={["1 bar", votes.change1]} second={["20 bars", votes.momentum20]}/>
    </div>}
    <small>{stale && <strong role="status">Stale · </strong>}Observed {observed}</small>
  </div>;
}
