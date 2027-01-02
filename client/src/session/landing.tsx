import {useState} from "react";
import {ArrowRight,ArrowUpRight,Bot,ChartCandlestick,ShieldCheck,Layers,ChevronDown} from "lucide-react";
import {AstraGlyph} from "@/components/terminal/launch";
import {allowExplicitSignIn,INTERACTIVE_LOGIN_PATH} from "./auth-guard";
import "./landing.css";

const features=[
  [ChartCandlestick,"Technical Analysis","Compare moving averages, momentum and volatility on closed candles. Inspect the evidence behind each setup."],
  [Bot,"Automation Studio","Choose a strategy, configure exposure limits and follow your bot’s decisions in PAPER or an eligible test environment."],
  [ShieldCheck,"Risk Guardian","Review blocked margin, open positions and reconciliation alerts. Stop automation when you need to intervene."],
] as const;

const questions=[
  ["Do I need a broker account?","You can explore synthetic PAPER trading with an eligible virtual wallet. Broker features require a supported connection and workspace permissions."],
  ["What’s the difference between PAPER and TESTNET?","PAPER simulates trades locally in TradeAstra. TESTNET uses a broker’s test environment, where prices, liquidity and fills can differ from real markets."],
  ["Does TradeAstra trade real funds?","LIVE execution is disabled. Practice results and hypothetical setups do not predict future returns."],
  ["What happens when I stop a bot?","Stopping automation does not close existing exchange positions. Check outstanding orders and exposure in Risk Guardian and with your broker."],
];

function Demo(){
  const [step,setStep]=useState(1);
  const [average,show]=useState(true);
  // Fixed illustration only. Independent of market services, analysis and trading state.
  const samples=Array.from({length:240},(_,i)=>100+0.14*i+6*Math.sin(i/15)+2*Math.cos(i/4)+1.6*Math.sin(i*1.8)+Math.cos(i*3.7));
  const bars=Array.from({length:240/step},(_,i)=>{
    const group=samples.slice(i*step,(i+1)*step);
    const open=samples[Math.max(0,i*step-1)],close=group[group.length-1];
    return {open,close,high:Math.max(open,...group)+1+Math.sin(i),low:Math.min(open,...group)-1-Math.cos(i)};
  }).slice(-60);
  const high=Math.max(...bars.map(b=>b.high)),low=Math.min(...bars.map(b=>b.low));
  const y=(price:number)=>20+(high-price)*196/(high-low);
  return <section className="ta-preview" aria-label="Illustrative chart">
    <div className="ta-tools">
      <strong><ChartCandlestick size={19}/> Sample market</strong>
      <div role="group" aria-label="Sample chart interval">
        {[1,2,4].map(n=><button key={n} aria-pressed={step===n} onClick={()=>setStep(n)}>{n===4?"1h":n*15+"m"}</button>)}
      </div>
      <button aria-pressed={average} onClick={()=>show(!average)} title="Toggle 10-bar simple moving average">SMA 10</button>
    </div>
    <svg viewBox="0 0 600 295" role="img" aria-label="Illustrative candlesticks and volume">
      {Array.from({length:6},(_,i)=><path key={i} d={`M0 ${i*48+10}h600 M${i*100+50} 0v295`} stroke="#242b40"/>)}
      {bars.map(({open,high,low,close},i)=><g key={i} fill={close>=open?"#37ddba":"#ff7085"}>
        <rect x={i*10+4.25} y={y(high)} width="1.5" height={y(low)-y(high)}/>
        <rect x={i*10+2} y={y(Math.max(open,close))} width="6" height={Math.max(1,Math.abs(y(open)-y(close)))}/>
        <rect x={i*10+2} y={295-(high-low)*3} width="6" height={(high-low)*3} opacity=".45"/>
      </g>)}
      {average&&<polyline points={bars.slice(9).map((_,i)=>
        (95+i*10)+","+y(bars.slice(i,i+10).reduce((sum,b)=>sum+b.close,0)/10)).join(" ")}
        fill="none" stroke="#b9a7ff" strokeWidth="2.4"/>}
    </svg>
    <small>Interactive illustration · Simulated prices and volume</small>
  </section>;
}

function SignIn({label}:{label:string}){
  return <a className="ta-enter" href={INTERACTIVE_LOGIN_PATH} onClick={()=>allowExplicitSignIn()}>{label}<ArrowUpRight size={17}/></a>;
}

export default function Landing(){
  return <div className="ta-public">
    <header><div className="ta-bound">
      <strong><AstraGlyph/>TradeAstra</strong>
      <nav aria-label="Explore TradeAstra"><a href="#platform">Platform</a><a href="#questions">FAQ</a></nav>
      <SignIn label="Sign in"/>
    </div></header>
    <main>
      <div className="ta-horizon"><div className="ta-bound ta-intro">
        <div>
          <span className="ta-caption"><Layers size={16}/>Trading research &amp; automation</span>
          <h1>Test your edge.<br/><em>Own your risk.</em></h1>
          <p>Analyze markets, build trading bots and practice with virtual funds. See what each strategy does and why.</p>
          <div className="ta-actions"><SignIn label="Open workspace"/><a href="#platform">Explore tools <ArrowRight size={17}/></a></div>
          <small><ShieldCheck size={16}/>PAPER &amp; TESTNET · LIVE execution disabled</small>
        </div>
        <Demo/>
      </div></div>
      <div className="ta-bound">
        <section id="platform" aria-label="Platform tools">
          {features.map(([Icon,title,text])=><article key={title}><Icon size={26}/><h2>{title}</h2><p>{text}</p></article>)}
        </section>
        <section id="questions">
          <h2>Before you start</h2>
          <div>{questions.map(([question,answer])=><details key={question}><summary>{question}<ChevronDown size={19}/></summary><p>{answer}</p></details>)}</div>
        </section>
      </div>
    </main>
    <footer className="ta-bound"><strong><AstraGlyph/>TradeAstra</strong><small>For research and practice only. Trading involves risk.</small></footer>
  </div>;
}
