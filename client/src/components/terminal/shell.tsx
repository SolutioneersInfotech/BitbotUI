import { Fragment } from "react";
import "./desk.css";
import { ShieldCheck,ScrollText,Target,PanelLeft,FlaskConical, Activity, Bot, ChartNoAxesCombined, Compass, Menu, Moon, Plug, Sparkles, Sun, Wallet } from "lucide-react";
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
  return <span className="terminal-brand"><span className="terminal-brand-icon"><Compass size={20} aria-hidden /></span>TradeAstra</span>;
}

const items = [
  { path: "/", name: "Command Center", icon: ChartNoAxesCombined },
  { path: "/analysis", name: "Technical Analysis", icon: Activity },
  { path: "/strategies", name: "Strategies", icon: Compass },
  { path: "/expert-picks", name: "Expert Picks", icon: Sparkles },
  { path: "/portfolio", name: "Portfolio", icon: Wallet },
  { path: "/Automation-page", name: "Automation", icon: Bot },
];

export function TerminalShell({ profile, analysisHref, actions, children }: {
  profile: "legacy" | "session" | "demo" | "standard";
  analysisHref?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const [path] = useLocation();
  const [narrow,collapse]=useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const routes=profile==="demo"||profile==="standard"?[
    items[0],{path:"/alpha-lab",name:"Alpha Lab",icon:FlaskConical},
    {path:"/Automation-page",name:"Automation Studio",icon:Bot},
    {path:"/portfolio",name:"Portfolio Intelligence",icon:Wallet},
    {path:"/risk",name:"Risk Guardian",icon:ShieldCheck},
    {path:"/profit",name:"Profit Manager",icon:Target},
    {path:"/flight-recorder",name:"Flight Recorder",icon:ScrollText},
    {path:"/integrations",name:"Integrations",icon:Plug},{path:"/markets",name:"Markets",icon:Activity},items[2],items[1],items[3],
  ].filter(item=>item!==undefined):items;
  const title = profile === "session" ? "Workspace" : routes.find(item => item.path === path)?.name;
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
