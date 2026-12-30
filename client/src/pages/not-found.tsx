import { Link } from "wouter";

export default function NotFound() {
  return <div className="terminal-page space-y-4">
    <h1>Page unavailable</h1>
    <Link className="terminal-button" href="/">Return to Command Center</Link>
  </div>;
}
