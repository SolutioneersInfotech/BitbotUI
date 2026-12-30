import {Link} from "wouter";
import type {Choice} from "./workspace-selection";
import {connected} from "./broker-read";
import {BrokerMarkets} from "./broker-markets";
import {BrokerPortfolio} from "./broker-portfolio";
import "./brokers.css";

export default function BrokerWorkspace({active,route}:{active:Choice;route:string}){
  const profile=active.profile;
  if(!profile||!connected(profile))return <p>Broker access unavailable. <Link href="/integrations">Check Integrations</Link></p>;
  return <div className="terminal-page"><section className="broker-hub">
    <div className="broker-tools"><h1>{active.label}</h1><Link href="/integrations">Manage connections</Link></div>
    {route==="/markets"||route==="analysis"?<BrokerMarkets profile={profile} large={route==="analysis"}/>:
      route==="/"||route==="/portfolio"?<BrokerPortfolio profile={profile}/>:
      <section className="ws-panel"><h2>Read-only workspace</h2><p>Bot creation, trading and automated order management are unavailable for this profile.
        Existing bots stay with their original broker. For Delta TESTNET emergency controls, select that workspace in Integrations.</p></section>}
  </section></div>;
}
