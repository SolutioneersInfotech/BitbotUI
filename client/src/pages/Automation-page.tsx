import { DataState } from "@/components/terminal/states";

export default function AutomationPage() {
  return (
    <div className="terminal-page space-y-5">
      <h1>Automation</h1>
      <section className="terminal-panel">
        <DataState state="unavailable">Bot management requires an authorized execution profile.</DataState>
      </section>
    </div>
  );
}
