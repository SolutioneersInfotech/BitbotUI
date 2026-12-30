import "./standard.css";
import {AstraGlyph} from "./launch";
import {Fragment,useEffect} from "react";
import "./desk.css";
import { PanelsTopLeft,CandlestickChart,PanelLeftClose,PanelLeftOpen,ChevronsUpDown,UserRound,LockKeyhole,ShieldCheck,ScrollText,Target,PanelLeft,FlaskConical, Activity, Bot, ChartNoAxesCombined, Compass, Menu, Moon, Plug, Sparkles, Sun, Wallet } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

import { useTerminalTheme } from "./theme";

export function ThemeButton() {
  const { theme, setTheme } = useTerminalTheme();
  const next = theme === "dark" ? "light" : "dark";
  const Icon = next === "light" ? Sun : Moon;
  return <button type="button" className="terminal-icon" aria-label={`Switch to ${next} theme`} title={`Switch to ${next} theme`} onClick={() => setTheme(next)}><Icon size={18} aria-hidden /></button>;
}

export function TradeAstraMark() {
  return <span className="terminal-brand"><AstraGlyph/>TradeAstra</span>;
}

const items = [
  { path: "/", name: "Command Center", icon: ChartNoAxesCombined },
  { path: "/analysis", name: "Technical Analysis", icon: Activity },
  { path: "/strategies", name: "Strategies", icon: Compass },
  { path: "/expert-picks", name: "Expert Picks", icon: Sparkles },
  { path: "/portfolio", name: "Portfolio", icon: Wallet },
  { path: "/Automation-page", name: "Automation", icon: Bot },
];

export function TerminalShell({ profile, analysisHref, actions, children, account, ticker, notifications, modeLabel, marketNewsScope }: {
  profile: "legacy" | "session" | "demo" | "standard";
  account?:{name:string;directory:ReactNode};
  ticker?:ReactNode;
  notifications?:ReactNode;
  modeLabel?:string;
  marketNewsScope?:string;
  analysisHref?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const [path] = useLocation();
  const [narrow,collapse]=useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(()=>setMenuOpen(false),[path]);
  const routes=profile==="demo"||profile==="standard"?[
    items[0],{path:"/alpha-lab",name:"Alpha Lab",icon:FlaskConical},
    {path:"/Automation-page",name:"Automation Studio",icon:Bot},
    {path:"/portfolio",name:"Portfolio Intelligence",icon:Wallet},
    {path:"/risk",name:"Risk Guardian",icon:ShieldCheck},
    {path:"/profit",name:"Profit Manager",icon:Target},
    {path:"/flight-recorder",name:"Flight Recorder",icon:ScrollText},
    {path:"/integrations",name:"Integrations",icon:Plug},...(profile==="standard"?[{path:"/settings",name:"Profile & Workspace",icon:UserRound}]:[]),{path:"/markets",name:"Markets",icon:Activity},items[2],items[1],items[3],
  ].filter(item=>item!==undefined):items;
  const title = profile === "session" ? "Workspace" : routes.find(item => item.path === path)?.name;
  const [settings,showSettings]=useState<"desktop"|"mobile">();
  useEffect(()=>showSettings(undefined),[path]);
  useEffect(()=>{if(!menuOpen)showSettings(current=>current==="mobile"?undefined:current);},[menuOpen]);
  useEffect(()=>{
    if(profile==="standard") document.title=(title??"Workspace")+" · TradeAstra";
  },[profile,title]);
  if(profile==="standard"&&account){
    const sidebar=(mobile:boolean)=>{
      const compact=narrow&&!mobile;
      return <>
        <div className="atlas-brand">
          {!compact&&<TradeAstraMark/>}
          {!mobile&&<button title={compact?"Expand navigation":"Collapse navigation"} onClick={()=>collapse(!narrow)}
            aria-expanded={!compact}>{compact?<PanelLeftOpen size={18}/>:<PanelLeftClose size={18}/>}</button>}
        </div>
        <nav aria-label="Workspace navigation" className="atlas-nav">
          {groups.map(([label,paths])=><section key={label} aria-label={label}>
            {!compact&&<h2>{label}</h2>}
            {paths.map(key=>{
              const route=routes.find(r=>r.path===key)!;
              const Icon=key==="/"?PanelsTopLeft:key==="/analysis"?CandlestickChart:route.icon;
              const withNews=key==="/markets" && marketNewsScope;
              const label=key==="/markets"?"Market":route.name;
              return <Link key={key} title={label} aria-label={label} href={key}
                state={withNews?{marketNews:marketNewsScope}:undefined}
                aria-current={key===path?"page":undefined} onClick={()=>setMenuOpen(false)}>
                <Icon size={17} aria-hidden/>{!compact&&label}
              </Link>;
            })}
          </section>)}
        </nav>
        <footer className="atlas-footer">
          <Dialog open={settings===(mobile?"mobile":"desktop")} onOpenChange={open=>showSettings(current=>open?(mobile?"mobile":"desktop"):current===(mobile?"mobile":"desktop")?undefined:current)}>
            <DialogTrigger asChild>
              <button type="button" title="Workspace settings" aria-label="Workspace settings">
                <UserRound size={17} aria-hidden="true"/>{!compact&&<><span><small>Workspace</small>{account.name}</span><ChevronsUpDown size={15} aria-hidden="true"/></>}
              </button>
            </DialogTrigger>
            <DialogContent className="atlas-workspace-dialog">
              <DialogTitle>Workspace settings</DialogTitle>
              <DialogDescription>Choose an organization or inspect the authorized account directory.</DialogDescription>
              <div className="atlas-settings">{account.directory}</div>
            </DialogContent>
          </Dialog>
          {!compact&&<div className="atlas-tools"><ThemeButton/>{actions}</div>}
        </footer>
      </>;
    };
    return <div className="terminal-shell atlas" data-collapsed={narrow}>
      <a className="terminal-skip" href="#terminal-content">Skip to content</a>
      <aside className="atlas-rail">{sidebar(false)}</aside>
      <header className="atlas-header">
        <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
          <DialogTrigger asChild><button className="terminal-mobile" aria-label="Open navigation"><Menu size={19}/></button></DialogTrigger>
          <DialogContent className="atlas-drawer"><DialogTitle className="sr-only">TradeAstra</DialogTitle>
            <DialogDescription className="sr-only">Workspace navigation and account settings</DialogDescription>
            {sidebar(true)}
          </DialogContent>
        </Dialog>
        {ticker}
        <span className="atlas-mode" title={modeLabel}>{modeLabel}</span>
        {notifications}
        <span className="atlas-locked"><LockKeyhole size={12}/> LIVE disabled</span>
      </header>
      <main id="terminal-content" className="terminal-content" tabIndex={-1}>{children}</main>
    </div>;
  }
  const navigation = (onSelect?: () => void) => (
    <nav aria-label="Workspace navigation" className="terminal-navigation">
      <span className="terminal-nav-label">Workspace</span>
      {profile === "session" ? <Link href="/" aria-current="page" onClick={onSelect}><ChartNoAxesCombined size={17} aria-hidden />Workspace</Link> :
        routes.map(({ path: target, name, icon: Icon }) => (
          <Fragment key={target}>
          {profile!=="legacy"&&target==="/portfolio"&&<span className="terminal-nav-label">Account & risk</span>}
          {profile!=="legacy"&&target==="/markets"&&<span className="terminal-nav-label">Research</span>}
          <Link title={name} aria-label={name} href={target === "/analysis" ? analysisHref ?? target : target}
            aria-current={target === path ? "page" : undefined} onClick={onSelect}>
            <Icon size={17} aria-hidden /><span>{name}</span>
          </Link></Fragment>
        ))}
    </nav>
  );

  return (
    <div className="terminal-shell" data-narrow={narrow}>
      <a className="terminal-skip" href="#terminal-content">Skip to content</a>
      <header className="terminal-header">
        <div className="terminal-header-start">
          <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
            <DialogTrigger asChild>
              <button type="button" aria-label="Open navigation" className="terminal-icon terminal-mobile"><Menu size={20} aria-hidden /></button>
            </DialogTrigger>
            <DialogContent className="terminal-menu">
              <DialogTitle><TradeAstraMark /></DialogTitle>
              <DialogDescription className="sr-only">Navigate your workspace</DialogDescription>
              {navigation(() => setMenuOpen(false))}
            </DialogContent>
          </Dialog>
          <button type="button" className="terminal-icon desk-collapse" aria-label="Collapse navigation" aria-pressed={narrow} onClick={()=>collapse(!narrow)}><PanelLeft size={17}/></button>
          <TradeAstraMark />
          {title && <span className="terminal-location">{title}</span>}
        </div>
        <div className="terminal-actions">
          <span className="terminal-mode">LIVE disabled</span>
          <ThemeButton />
          {actions}
        </div>
      </header>
      <aside className="terminal-rail">{navigation()}</aside>
      <main id="terminal-content" tabIndex={-1} className="terminal-content">{children}</main>
    </div>
  );
}

const groups=[
  ["Overview",["/"]],
  ["Trading",["/markets","/Automation-page","/portfolio"]],
  ["Intelligence",["/analysis","/strategies","/alpha-lab","/expert-picks"]],
  ["Management",["/risk","/profit"]],
  ["Operations",["/integrations","/settings","/flight-recorder"]]
] as const;
