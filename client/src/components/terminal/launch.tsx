import {Component,type ReactNode,useEffect,useState} from "react";
import "./launch.css";

export function AstraGlyph(){
  return <svg className="astra-glyph" viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <path d="M5 38 21.6 7a2.7 2.7 0 0 1 4.8 0L43 38h-8L24 17 13 38Z" fill="currentColor"/>
    <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      {[34,29,32].map((y,i)=><g key={y} className="astra-candle">
        <path d={`M${19+i*5} ${y}v10`}/><path strokeWidth="4" d={`M${19+i*5} ${y+3}v4`}/>
      </g>)}
    </g>
  </svg>;
}

export function Launch({message}:{message:string}){
  const [slow,setSlow]=useState(false);
  useEffect(()=>{
    const timer=setTimeout(()=>setSlow(true),15000);
    return ()=>clearTimeout(timer);
  },[]);
  return <div className="astra-launch" role="status">
    <AstraGlyph/><strong>TradeAstra</strong>
    {slow?<><p>Taking longer than expected. Check your connection.</p>
      <button className="terminal-button" onClick={()=>location.reload()}>Reload workspace</button></>:<p>{message}</p>}
  </div>;
}

// A rejected lazy import bypasses Suspense. Never show raw exception text.
export class LaunchBoundary extends Component<{children:ReactNode}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){
    if(!this.state.failed)return this.props.children;
    return <main className="astra-launch" role="alert"><AstraGlyph/><strong>TradeAstra</strong>
      <p>Workspace unavailable. Reload to reconnect and verify current account state.</p>
      <button className="terminal-button" onClick={()=>location.reload()}>Reload workspace</button>
    </main>;
  }
}
