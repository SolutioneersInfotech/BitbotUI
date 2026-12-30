import type { Workspace } from "./workspace";
import type { Choice } from "./workspace-selection";

// Browser history survives reloads, unlike the query client's local generation.
// This is navigation intent only. Every read still requires workspace authorization.
export function marketNewsScope({session, scope}: ReturnType<Workspace["snapshot"]>, choice?: Choice) {
  if (!session?.permissions.includes("account.read") || choice?.mode !== "testnet" || choice.provider !== "delta-india") return;
  return JSON.stringify([session.userId, session.tenantId, session.sessionRevision, session.expiresAt,
    scope?.mode, scope?.accountId, choice.id, choice.accountId]);
}

// Only the preference survives a sign-in. No session identifiers, answers,
// or display markup are stored with it.
function marketPreferenceKey(setting: string, state: ReturnType<Workspace["snapshot"]>, choice: Choice) {
  const {session, scope} = state;
  if (!session || !marketNewsScope(state, choice)) return;
  return JSON.stringify([setting, session.userId, session.tenantId,
    scope?.mode, scope?.accountId, choice.provider, choice.mode, choice.id, choice.accountId]);
}

export function marketNewsPreferenceKey(state: ReturnType<Workspace["snapshot"]>, choice: Choice) {
  return marketPreferenceKey("ta.market-news.auto.v1", state, choice);
}

export function sentimentFrameKey(state: ReturnType<Workspace["snapshot"]>, choice: Choice) {
  return marketPreferenceKey("ta.sentiment.frame.v1", state, choice);
}

export type NewsPreference = "on" | "off" | "navigation";
export function newsPreference(key: string): NewsPreference {
  try {
    const value = localStorage.getItem(key);
    if (value === null || value === "navigation") return "navigation";
    return value === "on" ? "on" : "off";
  } catch {
    return "off";
  }
}

export type NewsOpening = { scope: string; preferenceKey: string; modeAtArrival: NewsPreference };

// Consume once per history entry and document, including across temporary
// unmounts. Reloading the requested view gets a new time origin.
export function requestedNews({scope, preferenceKey, modeAtArrival}: NewsOpening, enabledHere: boolean) {
  const state = window.history.state;
  const matching = state?.marketNews === scope;
  if (matching && state.newsOpened === performance.timeOrigin) return false;
  // Honor opt-outs immediately, but another tab can't initiate this tab's search.
  const preference = newsPreference(preferenceKey);
  if (preference === "off") return false;
  return (matching && modeAtArrival !== "off") ||
    (preference === "on" && (modeAtArrival === "on" || enabledHere));
}

export function markOpened(scope: string) {
  window.history.replaceState({...window.history.state, marketNews: scope, newsOpened: performance.timeOrigin}, "");
}
