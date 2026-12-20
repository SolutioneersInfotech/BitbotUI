import {lazy,Suspense,useSyncExternalStore,useState} from 'react';import {useLocation,Link} from 'wouter';
import {useSessionFoundation} from './provider';import {standardRoute} from './standard-routes';
import {DataState} from '@/components/terminal/states';import {useFuturesQuery,FuturesData} from './futures/shared';
const Bots=lazy(()=>import('./bots'));const Picks=lazy(()=>import('./expert-picks'));
const PickChart=lazy(()=>import('./expert-picks').then(m=>({default:m.PickChartHandoff})));
const Research=lazy(()=>import('./demo/workspace').then(m=>({default:m.DemoWorkspace})));
const titles:Record<string,string>={'/':'Command Center','/portfolio':'Portfolio Intelligence','/risk':'Risk Guardian','/profit':'Profit Manager','/flight-recorder':'Flight Recorder','/Automation-page':'Automation Studio'};
function Catalogue({route}:{route:string}){
 const query=useFuturesQuery('PAPER','bots',api=>api.botBoard());const [market,setMarket]=useState(''),[search,setSearch]=useState('');
 return <section className="terminal-page futures-terminal"><h1>{route==='/strategies'?'Strategies':'Markets'}</h1><p>Synthetic PAPER · server-authorized broker/instrument compatibility · LIVE disabled</p>
 <FuturesData query={query}>{board=><>
 <label>Market category<select className="terminal-button" value={market} onChange={e=>setMarket(e.target.value)}><option value="">All categories</option>{Array.from(new Set(board.instruments.map(i=>i.market))).map(m=><option key={m}>{m}</option>)}</select></label>
 <label>Instrument search<input className="terminal-button" value={search} onChange={e=>setSearch(e.target.value)}/></label>
 {board.instruments.filter(i=>(!market||market===i.market)&&(i.label+' '+i.id).toLowerCase().includes(search.toLowerCase())).map(i=><article className="terminal-panel" key={i.id}><h2>{i.label}</h2><p>{i.market} · {i.kind} · {i.source}</p><p>Frames: {i.frames.join(', ')} · Scenarios: {i.scenarios.join(', ')}</p>
 <p>Virtual capital: {i.capital.min}–{i.capital.max} {i.capital.currency}</p>
 <p>Eligible strategies: {board.strategies.filter(s=>i.eligibleStrategies.includes(s.id)).map(s=>s.label+' · '+s.id).join(', ')||'Unavailable'}</p>
 <p>Detailed strategy equations, editable parameters and complete venue terms are unavailable in this bot discovery contract.</p></article>)}
 {!board.instruments.length&&<DataState state="empty">No eligible PAPER instruments.</DataState>}
 <Link className="terminal-button" href="/Automation-page">Configure authorized PAPER automation</Link></>}</FuturesData></section>;
}
function Analysis(){return <section className="terminal-page"><h1>Technical Analysis</h1>
 <DataState state="unavailable">The standard API has no authorized general OHLC/indicator feed. No legacy exchange request or fabricated candle is substituted.</DataState>
 <p>Authorized Expert Picks provide immutable high/low/close chart frames with Classic/Astra comparison. Their source, timeframe and revision remain visible.</p>
 <Link className="terminal-button" href="/expert-picks">Browse authorized chart frames</Link>
 <p>Classic candlestick charts, header indicators and timeframe controls remain preserved in explicit legacy mode; they require a qualified standard feed before activation here.</p></section>;}
export default function StandardWorkspace(){
 const [route]=useLocation(),{workspace}=useSessionFoundation();const state=useSyncExternalStore(workspace.subscribe,workspace.snapshot);
 const [researchView,setResearchView]=useState(false);
 const surface=standardRoute(route,state.session?.permissions??[],new URLSearchParams(location.search).has('pickId'));
 const choice=['bots','catalogue'].includes(surface)&&state.session?.permissions.includes('research.read');
 return <>{choice&&<div className="terminal-page flex gap-2" aria-label="Workspace profile"><button className="terminal-button" aria-pressed={!researchView} onClick={()=>setResearchView(false)}>Continuous PAPER workspace</button><button className="terminal-button" aria-pressed={researchView} onClick={()=>setResearchView(true)}>Futures and CR-01 workspace</button></div>}<Suspense fallback={<DataState state="loading">Loading authorized workspace…</DataState>}>
 {choice&&researchView?<Research/>:surface==='bots'?<div className="terminal-page"><Bots title={titles[route]} manage={route==='/Automation-page'}/></div>:
 surface==='catalogue'?<Catalogue route={route}/>:
 surface==='research'?<Research/>:surface==='picks'?<Picks/>:surface==='pick-chart'?<PickChart/>:
 surface==='analysis'?<Analysis/>:
 <section className="terminal-page"><h1>{surface==='integrations'?'Integrations':surface==='picks-denied'?'Expert Picks':'Workspace capability'}</h1><DataState state="unavailable">
 {surface==='picks-denied'?'This account has no Expert Picks grant. No private feed was requested.':surface==='research-denied'?'Historical research requires an approved research grant. PAPER automation is available separately.':surface==='integrations'?'Authorized synthetic broker/account selection is available in Automation. Credential-backed broker connection is not mounted in the standard runtime.':'This route has no implemented authorized service in the standard runtime.'}</DataState><Link className="terminal-button" href="/Automation-page">Open PAPER automation</Link></section>}
 </Suspense></>;
}
