// Versioned, browser-only UX preference. Never stores credentials or grants.
import { workspaceAccess } from "./runtime-profile.ts";
import { standardRoute, destinations } from "./standard-routes.ts";

export const GUIDE_PREFIX = "ta.welcome-guide.v1:";
type PreferenceStorage = Pick<Storage, "getItem" | "setItem">;

export function guideKey(userId: string, tenantId: string) {
  return GUIDE_PREFIX + JSON.stringify([userId, tenantId]);
}

export function shouldShowGuide(key: string, persistent?: PreferenceStorage, tab?: PreferenceStorage) {
  try { if (persistent?.getItem(key) === "done") return false; } catch { /* browser storage may be unavailable */ }
  try { if (tab?.getItem(key) === "dismissed") return false; } catch { /* browser storage may be unavailable */ }
  return true;
}

export function rememberGuideDismissal(key: string, permanent: boolean, persistent?: PreferenceStorage, tab?: PreferenceStorage) {
  try { tab?.setItem(key, "dismissed"); } catch { /* optional preference */ }
  if (permanent) {
    try { persistent?.setItem(key, "done"); } catch { /* optional preference */ }
  }
}

export type GuideLink = { path: string; label: string };
export type GuideStep = {
  id: "welcome" | "broker" | "markets" | "automation" | "risk";
  title: string;
  summary: string;
  bullets: string[];
  links: GuideLink[];
};

export function guideSteps(permissions: readonly string[]): GuideStep[] {
  const access = workspaceAccess(permissions);
  const can = (path: keyof typeof destinations) => {
    const route = standardRoute(path, permissions);
    return route !== "unavailable";
  };
  const links = (...paths: (keyof typeof destinations)[]): GuideLink[] =>
    paths.filter(can).map(path => ({path,label:destinations[path]}));
  return [
    {
      id: "welcome", title: "Welcome to TradeAstra",
      summary: "Your workspace brings broker connectivity, market analysis and strategy tools together.",
      bullets: ["Command Center is your starting point for workspace activity and portfolio status.",
        "Use the left navigation to move between trading, intelligence, management and operations.",
        "Workspace settings lets you select your authorized organization and account."],
      links: [],
    },
    {
      id: "broker", title: "Connect your first broker",
      summary: "Broker setup takes place in Integrations. You can explore the platform without connecting a broker.",
      bullets: ["Choose a broker and an available environment from the integrations directory.",
        "Use the broker's authorized connection flow and follow its verification instructions.",
        "Start with PAPER or an eligible TESTNET connection. Read-only access and execution access are different; LIVE trading is disabled."],
      links: [{path:"/integrations",label:"Integrations"}],
    },
    {
      id: "markets", title: "Explore markets and intelligence",
      summary: "Use the market and research screens to understand instruments before making decisions.",
      bullets: ["Markets and Technical Analysis let you explore available instruments and price charts.",
        "Strategies and Alpha Lab help you inspect supported strategy configurations and replay historical scenarios where authorized.",
        "Expert Picks provides research signals where available. Check the data mode, timestamps and availability; signals do not guarantee returns."],
      links: [...(permissions.includes("account.read") ? [...links("/markets"),{path:"/analysis",label:"Technical Analysis"}] : []),
        ...links("/strategies"), ...(access.research && permissions.includes("research.run") ? [{path:"/alpha-lab",label:"Alpha Lab"}] : []),
        ...(access.picks ? [{path:"/expert-picks",label:"Expert Picks"}] : [])],
    },
    {
      id: "automation", title: "Get familiar with automation",
      summary: "Explore strategy controls and bot status before running any automated workflow.",
      bullets: ["Automation Studio shows eligible bot workflows for the selected broker and mode.",
        "Check the instrument, strategy parameters, account and risk limits before configuring a bot.",
        "PAPER uses simulated wallets; TESTNET depends on broker qualification. This guide never starts a bot or submits orders."],
      links: access.bots ? links("/Automation-page") : [],
    },
    {
      id: "risk", title: "Monitor your workspace",
      summary: "Review portfolio and operational health regularly, and keep risk controls visible.",
      bullets: ["Portfolio Intelligence displays available account and position information. Risk Guardian and Profit Manager show supported controls and status.",
        "Flight Recorder provides available operational and execution history for review.",
        "You can reopen this guide at any time using the help button in the workspace header."],
      links: links("/portfolio","/risk","/profit","/flight-recorder"),
    },
  ];
}
