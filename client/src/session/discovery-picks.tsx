import {Link} from "wouter";
import {experimentalStrategies,pickStrategies} from "./strategy-registry";

/** Compatible discovery entry point before the shared, isolated replay API is deployed.
 * Do not ask legacy/private APIs for another user's picks or invent an empty scan.
 */
export function DiscoveryPicks({workspacePicks}:{workspacePicks:boolean}){
    return <section className="terminal-page expert-picks discovery-picks" aria-label="Strategy discovery">
      <header className="picks-heading"><div><h2>Simulation discovery</h2>
        <p>Learn how the strategy engines identify hypothetical opportunities. No broker connection is needed to explore these rules.</p></div></header>
      <div className="terminal-panel pick-source-summary">
        <div><span className="pick-source-pill">SIMULATED · RESEARCH</span><strong>Shared discovery snapshot unavailable</strong>
          <p>The deployed source does not yet supply a shared synthetic replay. No current or historical opportunities have been verified in this view.</p>
          {workspacePicks&&<div className="pick-actions"><Link href="/expert-picks?view=simulation" className="terminal-button">Explore workspace simulation</Link>
            <Link href="/expert-picks?view=lab" className="terminal-button">Open LAB replay</Link></div>}</div>
        <p>Not investment recommendations, current market prices, calibrated probabilities or execution instructions.</p>
      </div>
      <section className="pick-discovery-strategies" aria-label="Strategy catalogue">
        <div className="picks-heading"><div><h2>How the strategies work</h2><p>Implemented engine rules. Availability of picks is separate from strategy support.</p></div></div>
        <div className="picks-grid">{Object.values(pickStrategies).map(info=><article className="terminal-panel pick-strategy-tile" key={info.name}>
          <span className="pick-source-pill">Synthetic scanner engine</span><h3>{info.name}</h3><p className="pick-caption">{info.family} · Synthetic replay 1d</p>
          <p>{info.rule}</p><small>Shared discovery data not yet available.</small>
        </article>)}</div>
        <details className="terminal-panel pick-strategy-directory"><summary>Additional Automation strategies · not supported by Picks</summary>
          <div className="pick-strategy-grid">{Object.values(experimentalStrategies).map(info=><div className="pick-strategy-summary" key={info.name}>
            <strong>{info.name}</strong><small>{info.family} · Experimental TESTNET Automation only</small><p>{info.rule}</p>
          </div>)}</div>
        </details>
      </section>
    </section>;
}
