import { NewsCards, type Story } from "./news-cards";
import type { components } from "../api/futures.generated";

type Answer = NonNullable<components["schemas"]["MarketIntelligence"]["news"]["grounding"]>;

export function canDisplaySearch() {
  if (typeof document === "undefined") return false;
  const frame = document.createElement("iframe");
  return "srcdoc" in frame && "sandbox" in frame && frame.sandbox.supports?.("allow-popups-to-escape-sandbox");
}

// Only the opaque-origin child document receives HTML. No script, same-origin,
// top navigation, forms, referrer, resource loading or application messaging.
const documentStart = `<!doctype html><html><head>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<base target="_blank"><style>:root{color-scheme:light dark}body{margin:0}</style></head><body>`;

function validSuggestions(html: string) {
  // Inspect inert template contents in a separate, browsing-context-free document.
  // Never attach or serialize these nodes into the page.
  const template = document.implementation.createHTMLDocument().createElement("template");
  template.innerHTML = html;
  let links = 0;
  for (const node of Array.from(template.content.querySelectorAll("*"))) {
    if (!["div", "span", "a", "style", "svg", "path", "g", "circle", "rect"].includes(node.localName)) return false;
    if (node.getAttributeNames().some(name => /^on|:href$|^(ping|download|src)$/i.test(name))) return false;
    if (node.localName !== "a") continue;
    if (node.namespaceURI !== "http://www.w3.org/1999/xhtml" ||
        (node.getAttribute("target") ?? "_blank") !== "_blank" || /\bopener\b/i.test(node.getAttribute("rel") ?? "")) return false;
    const href = node.getAttribute("href") ?? "";
    if (!/^https:\/\/(?:www\.google\.com\/search\?q=|vertexaisearch\.cloud\.google\.com\/grounding-api-redirect\/)[^\s\\]+$/.test(href)) return false;
    links++;
  }
  return links > 0;
}

function valid(answer: Answer) {
  // Do not repair, filter or selectively render incomplete attribution.
  const bytes = new TextEncoder().encode(answer.text);
  const used = new Set<number>();
  let covered = 0;
  const native = answer.mode === "native";
  for (const { start, end, indices } of answer.supports) {
    if (start >= end || end > bytes.length ||
        (bytes[start]! & 192) === 128 || (bytes[end]! & 192) === 128 ||
        (!native && new TextDecoder().decode(bytes.subarray(covered, start)).trim())) return false;
    covered = Math.max(covered, end);
    for (const index of indices) used.add(index);
  }
  if ((!native && new TextDecoder().decode(bytes.subarray(covered)).trim()) || used.size !== answer.citations.length) return false;
  return answer.citations.every(({ url, publisher, publishedAt }, index) => {
    try {
      const target = new URL(url);
      return used.has(index) && target.protocol === "https:" && !target.username && !target.password &&
        !target.port && target.hostname === publisher &&
        (native || publishedAt !== null) &&
        (!target.pathname.startsWith("/grounding-api-redirect/") ||
          (native && target.origin === "https://vertexaisearch.cloud.google.com" &&
            /^\/grounding-api-redirect\/[A-Za-z0-9_=%.-]+$/.test(target.pathname) && !target.search && !target.hash));
    } catch { return false; }
  });
}

// Attach an estimate only when the provider explicitly labels an event
// and its UTF-8 evidence span overlaps that event. Never infer from rank.
function searchStories(answer: Answer): Story[] {
  const stories: Story[] = [];
  const used = new Set<number>();
  const encoder = new TextEncoder();
  let start = 0;
  for (const line of answer.text.split("\n")) {
    const end = start + encoder.encode(line).length;
    const match = /^\s*(?:[-*] |\d+\. )?\[(Very High|High|Medium|Low|Unrated)\]\s+(.+?)\s*$/i.exec(line);
    if (match && !/https?:\/\//i.test(line)) {
      const title = match[2]!.split(" — ")[0]!;
      const impact = match[1]!.toLowerCase();
      const sources = new Set(answer.supports
        .filter(span => span.start >= start && span.end <= end)
        .flatMap(span => span.indices));
      const first = answer.citations[Array.from(sources)[0] ?? -1];
      if (first) {
        sources.forEach(index => used.add(index));
        stories.push({
          title, url: first.url, publishedAt: first.publishedAt,
          source: sources.size === 1 ? first.title : first.title + " +" + (sources.size - 1),
          impact: impact === "very high" || impact === "high" || impact === "medium" || impact === "low" ? impact : null
        });
      }
    }
    start = end + 1;
  }
  answer.citations.forEach((citation, index) => {
    if (!used.has(index)) stories.push({
      ...citation, impact: null,
      source: citation.publisher === "vertexaisearch.cloud.google.com" ? "Via Google Search" : citation.publisher
    });
  });
  return stories;
}

export function GroundedAnswer({ answer }: { answer: Answer }) {
  if (!canDisplaySearch() || !valid(answer) || !validSuggestions(answer.suggestionsHtml)) return <p role="status">Complete search attribution could not be verified.</p>;
  return <>
    <small>AI search overview · Open details for the complete answer and sources.</small>
    <NewsCards stories={searchStories(answer)}>
      <div className="ta-grounded">
        <h3>Google Search overview</h3>
        {answer.mode === "native" && <small>AI-generated search overview. Publication dates and individual claims are not independently verified; review the cited sources.</small>}
        <p>{answer.text}</p>
        <ol aria-label="Cited sources">
          {answer.citations.map(({ title, url, publisher, publishedAt }, i) =>
            <li key={i}>
              <a className="ws-link" href={url} target="_blank" rel="noopener noreferrer">{title}</a>
              <small>{publisher === "vertexaisearch.cloud.google.com" ? "Source via Google Search" : publisher} · {publishedAt === null ? "Publication date unavailable" : <time dateTime={publishedAt}>{publishedAt}</time>}</small>
            </li>)}
        </ol>
        <iframe title="Google Search Suggestions" referrerPolicy="no-referrer"
          sandbox="allow-popups allow-popups-to-escape-sandbox"
          srcDoc={documentStart + answer.suggestionsHtml + "</body></html>"} />
      </div>
    </NewsCards>
  </>;
}
