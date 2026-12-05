import { lazy, Suspense } from "react";
import { Redirect, Route, Switch } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { CommodityProvider, useCommodity } from "./context/Commoditycontext";
import { TerminalShell } from "@/components/terminal/shell";
import { DataState } from "@/components/terminal/states";

const HomePage = lazy(() => import("@/pages/home-page"));
const NotFound = lazy(() => import("@/pages/not-found"));
const AuthPage = lazy(() => import("@/pages/auth-page"));
const StrategiesPage = lazy(() => import("@/pages/strategies-page"));
const AnalysisPage = lazy(() => import("@/pages/analysis-page"));
const PortfolioPage = lazy(() => import("@/pages/portfolio-page"));
const ExpertPicksPage = lazy(() => import("@/pages/expert-picks-page"));
const Automation = lazy(() => import("@/pages/Automation-page"));

function WorkspaceRoutes() {
  const { user, isLoading, logout } = useAuth();
  const { selectedCommodity } = useCommodity();
  const analysisHref = selectedCommodity
    ? `/analysis?commodity=${encodeURIComponent(selectedCommodity)}`
    : "/analysis";

  if (isLoading) return <div className="terminal-page"><DataState state="loading">Checking session…</DataState></div>;
  if (!user) return <Redirect to="/auth" />;

  return (
    <TerminalShell profile="legacy" analysisHref={analysisHref} actions={
      <button type="button" className="terminal-button" onClick={() => logout()}>Sign out</button>
    }>
      <Suspense fallback={<div className="terminal-page"><DataState state="loading">Opening page…</DataState></div>}>
        <Switch>
          <Route path="/" component={HomePage} />
          <Route path="/strategies" component={StrategiesPage} />
          <Route path="/analysis" component={AnalysisPage} />
          <Route path="/portfolio" component={PortfolioPage} />
          <Route path="/expert-picks" component={ExpertPicksPage} />
          <Route path="/Automation-page" component={Automation} />
          <Route component={NotFound} />
        </Switch>
      </Suspense>
    </TerminalShell>
  );
}

export default function LegacyApp() {
  return (
    <QueryClientProvider client={queryClient}>
      <CommodityProvider>
        <TooltipProvider>
          <AuthProvider>
            <Toaster />
            <Suspense fallback={<div className="terminal-page"><DataState state="loading">Opening workspace…</DataState></div>}>
              <Switch>
                <Route path="/auth" component={AuthPage} />
                <Route component={WorkspaceRoutes} />
              </Switch>
            </Suspense>
          </AuthProvider>
        </TooltipProvider>
      </CommodityProvider>
    </QueryClientProvider>
  );
}
