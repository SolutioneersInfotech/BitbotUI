import {lazy,Suspense} from "react";

const Application = import.meta.env.VITE_B04_SESSION_API === "1"
  ? lazy(() => import("./session/provider"))
  : lazy(() => import("./LegacyApp"));

export default function App() {
  return <Suspense fallback={<p role="status">Loading workspace…</p>}><Application/></Suspense>;
}
