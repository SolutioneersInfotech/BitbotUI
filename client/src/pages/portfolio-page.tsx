import { DataState } from "@/components/terminal/states";

export default function PortfolioPage() {
  return (
    <div className="terminal-page space-y-5">
      <h1>Portfolio</h1>
      <section className="terminal-panel">
        <DataState state="unavailable">Balances, positions and trade history require an authorized account feed.</DataState>
      </section>
    </div>
  );
}
