import type { Workspace } from "./workspace";
import type { Choice } from "./workspace-selection";

// Browser history survives reloads, unlike the query client's local generation.
// This is navigation intent only. Every read still requires workspace authorization.
export function marketNewsScope({session, scope}: ReturnType<Workspace["snapshot"]>, choice?: Choice) {
  if (!session?.permissions.includes("account.read") || choice?.mode !== "testnet" || choice.provider !== "delta-india") return;
  return JSON.stringify([session.userId, session.tenantId, session.sessionRevision, session.expiresAt,
    scope?.mode, scope?.accountId, choice.id, choice.accountId]);
}

// Consume once per history entry and document, including across temporary
// unmounts. Reloading the requested view gets a new time origin.
export function requestedNews(scope: string) {
  const state = window.history.state;
  return state?.marketNews === scope && state.newsOpened !== performance.timeOrigin;
}

export function markOpened(scope: string) {
  window.history.replaceState({...window.history.state, marketNews: scope, newsOpened: performance.timeOrigin}, "");
}
