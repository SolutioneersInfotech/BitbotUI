// Versioned, browser-only UX preferences. Never stores credentials or grants.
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

const stepIds=["welcome","broker","markets","automation","risk"] as const;
type GuideStepId=typeof stepIds[number];

// A paused step is presentation state for this tab only, separate from
// explicit dismissal. It never changes authorization, session, or broker mode.
export function guideProgress(key:string,tab?:PreferenceStorage):GuideStepId|undefined{
  try{
    const raw=tab?.getItem(key+":step");
    return stepIds.find(id=>id===raw);
  }catch{return undefined;}
}
export function rememberGuideProgress(key:string,step:GuideStepId|undefined,tab?:PreferenceStorage){
  try{tab?.setItem(key+":step",step??"");}catch{/* optional preference */}
}

export type GuideSetup = "paper" | "delta-testnet";
export function parseGuideSetup(value:string|null):GuideSetup|undefined{
  return value==="paper"||value==="delta-testnet"?value:undefined;
}

export type GuideLink = { path: string; label: string; description?:string };
export type GuideStep = {
  id: GuideStepId;
  title: string;
  summary: string;
  bullets: string[];
  links: GuideLink[];
};

export function guideSteps(permissions: readonly string[]): GuideStep[] {
  const access = workspaceAccess(permissions);
  const accountRead=permissions.includes("account.read");
  const eligible=access.bots&&accountRead;
  const links = (...paths: (keyof typeof destinations)[]): GuideLink[] =>
    paths.filter(path=>standardRoute(path,permissions)===path).map(path => ({path,label:destinations[path]}));
  const profile={path:"/settings",label:"Profile & Workspace"};
  const marketLinks=[...(accountRead?[...links("/markets"),{path:"/analysis",label:"Technical Analysis"}]:[]),
    ...links("/strategies"),...(access.research&&permissions.includes("research.run")?[{path:"/alpha-lab",label:"Alpha Lab"}]:[]),
    ...(access.picks?[{path:"/expert-picks",label:"Expert Picks"}]:[])];
  const monitoring=links("/portfolio","/risk","/profit","/flight-recorder");
  return [
    {
      id: "welcome", title: "Welcome to TradeAstra",
      summary: "Review your workspace and explore the features that your account is authorized to use. No broker or security enrollment is required to continue.",
      bullets: ["Use the navigation to explore available trading, intelligence, management and operations views.",
        "Profile & Workspace lets you optionally add a private TradeAstra display name and review your membership, permissions and workspace access.",
        "You can skip this guide now or pause it while exploring any linked view."],
      links: [{...profile,description:"Review your current membership and workspace access."}],
    },
    {
      id: "broker", title: "Choose your starting workspace",
      summary: "You do not need to connect an exchange to explore TradeAstra. Pick the setup that suits your current access.",
      bullets: eligible?[
        "PAPER uses a simulated wallet without exchange credentials. Start here to practice without real orders.",
        "Delta TESTNET uses a separate demo account and verified TESTNET credentials.",
        "Broker setup never enables LIVE trading. Read-only access and execution access are different."
      ]:[
        "Your current permissions do not include the account, bot and audit grants needed for execution setup.",
        "Review available connections in Integrations or ask your workspace administrator to review access.",
        "You can continue without linking an account. LIVE trading remains disabled."
      ],
      links: [...(eligible?[
        {path:"/integrations?setup=paper",label:"Start with PAPER",description:"Recommended · virtual wallet, no broker credentials."},
        {path:"/integrations?setup=delta-testnet",label:"Set up Delta TESTNET",description:"Demo account and TESTNET credentials only."}
      ]:[]),{path:"/integrations",label:"Integrations",description:"Browse available broker setup guides."}],
    },
    {
      id: "markets", title: "Explore markets and intelligence",
      summary: marketLinks.length?"Use authorized market and research screens to understand instruments before making decisions.":"Market and research views depend on the current workspace grants.",
      bullets: [
        ...(accountRead?["Technical Analysis shows available price charts and instrument information."]:[]),
        ...(access.research?["Research views help you inspect supported strategy configurations; backtest runs require additional permission."]:[]),
        ...(access.picks?["Expert Picks provides research signals where available. Check the data mode and timestamps; signals do not guarantee returns."]:[]),
        "Missing or unavailable features require an authorized workspace, not a change to your sign-in."
      ],
      links: marketLinks,
    },
    {
      id: "automation", title: "Get familiar with automation",
      summary: access.bots?"Explore eligible strategy controls and bot status before running any automated workflow.":"Automation Studio requires bot management and audit permissions.",
      bullets: access.bots?[
        "Automation Studio shows eligible bot workflows for the selected broker and mode.",
        "Check the instrument, strategy parameters, account and risk limits before configuring a bot.",
        "PAPER uses simulated wallets; TESTNET depends on qualification. This guide never starts a bot or submits orders."
      ]:[
        "Explore your authorized read and research features instead.",
        "Review current permissions under Profile & Workspace before requesting bot access."
      ],
      links: access.bots ? links("/Automation-page") : [],
    },
    {
      id: "risk", title: "Monitor your workspace",
      summary: monitoring.length?"Review portfolio and operational health regularly, and keep risk controls visible.":"Your available account and risk views depend on workspace permissions.",
      bullets: [
        ...(monitoring.length?["Portfolio Intelligence, Risk Guardian and Profit Manager expose supported account and risk information.",
          "Flight Recorder provides available operational and execution history for review."]:["Ask an administrator if you need additional access."]),
        "You can reopen this guide at any time using the help button in the workspace header."
      ],
      links: monitoring,
    },
  ];
}
