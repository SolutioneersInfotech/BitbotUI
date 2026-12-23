import {lazy,Suspense,useSyncExternalStore,useState} from 'react';import {useLocation,Link} from 'wouter';
import {useSessionFoundation} from './provider';import {standardRoute} from './standard-routes';
import {DataState} from '@/components/terminal/states';import {useFuturesQuery,FuturesData} from './futures/shared';
const Bots=lazy(()=>import('./bots'));const TestnetBots=lazy(()=>import('./testnet-bots'));const Integrations=lazy(()=>import('./integrations'));const Picks=lazy(()=>import('./expert-picks'));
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
 const [profileView,setProfileView]=useState<'paper'|'testnet'|'research'>('paper');
 const surface=standardRoute(route,state.session?.permissions??[],new URLSearchParams(location.search).has('pickId'));
 const hasResearch=Boolean(state.session?.permissions.includes('research.read'));
 const hasTestnetAccess=Boolean(state.session?.permissions.includes('bot.manage')&&state.session?.permissions.includes('account.read')&&state.session?.permissions.includes('audit.read'));
 const choice=['bots','catalogue'].includes(surface);
 return <>{choice&&<div className="terminal-page flex flex-wrap items-center gap-2" aria-label="Execution mode">
  <button className="terminal-button" aria-pressed={profileView==='paper'} onClick={()=>setProfileView('paper')}>PAPER (Synthetic)</button>
  {hasTestnetAccess&&<button className="terminal-button" aria-pressed={profileView==='testnet'} onClick={()=>setProfileView('testnet')}>TESTNET (Delta India)</button>}
  {hasResearch&&<button className="terminal-button" aria-pressed={profileView==='research'} onClick={()=>setProfileView('research')}>Futures and CR-01 (Research)</button>}
  <span className="terminal-mode" aria-label="LIVE execution status">LIVE: Disabled</span>
 </div>}<Suspense fallback={<DataState state="loading">Loading authorized workspace…</DataState>}>
 {choice&&profileView==='research'&&hasResearch?<Research/>:
 choice&&profileView==='testnet'&&hasTestnetAccess?<div className="terminal-page"><TestnetBots title={titles[route]??'Delta TESTNET'} manage={route==='/Automation-page'||route==='/'}/></div>:
 surface==='bots'?<div className="terminal-page"><Bots title={titles[route]} manage={route==='/Automation-page'}/></div>:
 surface==='catalogue'?<Catalogue route={route}/>:
 surface==='integrations'?(hasTestnetAccess?<div className="terminal-page"><Integrations/></div>:<section className="terminal-page"><h1>Integrations</h1><DataState state="error">Unauthorized: TESTNET broker integrations require bot, account, and audit permissions.</DataState></section>):
 surface==='research'?<Research/>:surface==='picks'?<Picks/>:surface==='pick-chart'?<PickChart/>:
 surface==='analysis'?<Analysis/>:
 <section className="terminal-page"><h1>{surface==='picks-denied'?'Expert Picks':'Workspace capability'}</h1><DataState state="unavailable">
 {surface==='picks-denied'?'This account has no Expert Picks grant. No private feed was requested.':surface==='research-denied'?'Historical research requires an approved research grant. PAPER automation is available separately.':'This route has no implemented authorized service in the standard runtime.'}</DataState><Link className="terminal-button" href="/Automation-page">Open PAPER automation</Link></section>}
 </Suspense></>;
}
