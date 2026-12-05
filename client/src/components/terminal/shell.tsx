import { Activity, Bot, ChartNoAxesCombined, Compass, Menu, Moon, Sparkles, Sun, Wallet } from "lucide-react";
import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

type Theme = "dark" | "light";
const ThemeContext = createContext<{ theme: Theme; setTheme: (theme: Theme) => void }>({
  theme: "dark",
  setTheme: () => {},
});

export function useTerminalTheme() {
  return useContext(ThemeContext);
}

export function TerminalThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return localStorage.getItem("tradeastra-theme") === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("tradeastra-theme", theme);
    } catch {
      // The theme still works when preference storage is unavailable.
    }
  }, [theme]);

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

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
  profile: "legacy" | "session";
  analysisHref?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const [path] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const title = profile === "session" ? "Workspace" : items.find(item => item.path === path)?.name;
  const navigation = (onSelect?: () => void) => (
    <nav aria-label="Workspace navigation" className="terminal-navigation">
      <span className="terminal-nav-label">Workspace</span>
      {profile === "session" ? <Link href="/" aria-current="page" onClick={onSelect}><ChartNoAxesCombined size={17} aria-hidden />Workspace</Link> :
        items.map(({ path: target, name, icon: Icon }) => (
          <Link key={target} href={target === "/analysis" ? analysisHref ?? target : target}
            aria-current={target === path ? "page" : undefined} onClick={onSelect}>
            <Icon size={17} aria-hidden />{name}
          </Link>
        ))}
    </nav>
  );

  return (
    <div className="terminal-shell">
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
