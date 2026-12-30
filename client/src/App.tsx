import {Launch,LaunchBoundary} from "./components/terminal/launch";
import {lazy,Suspense} from "react";

import { TerminalThemeProvider } from "@/components/terminal/theme";

const Application = import.meta.env.VITE_B04_SESSION_API === "1"
  ? lazy(() => import("./session/provider"))
  : lazy(() => import("./LegacyApp"));

export default function App() {
  return <TerminalThemeProvider><LaunchBoundary><Suspense fallback={<Launch message="Opening workspace…"/>}><Application/></Suspense></LaunchBoundary></TerminalThemeProvider>;
}
