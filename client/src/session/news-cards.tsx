import { ExternalLink, Maximize2, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { components } from "../api/futures.generated";

type Article = components["schemas"]["MarketIntelligence"]["news"]["items"][number];
// Only independently sourced structured article records may be rendered as cards.
type Story = Article;

function Impact({ level }: { level: Story["impact"] }) {
  const label = level && { high: "High", medium: "Medium", low: "Low" }[level];
  return <span className="ta-impact" data-level={level} title="Estimated market impact">
    {label ? label + " impact" : "Impact unrated"}
  </span>;
}

function articleLink(url?: string) {
  if (!url) return;
  try {
    const target = new URL(url);
    if (target.protocol === "https:" && !target.username && !target.password) return url;
  } catch { return; }
}

function Details({ story, close }: { story: Story; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const link = articleLink(story.url);
  return <dialog className="ta-news-dialog" ref={ref} aria-labelledby={id} onClose={close}>
    <header>
      <Impact level={story.impact}/>
      <button type="button" aria-label="Close news details" onClick={() => ref.current?.close()}><X size={17}/></button>
    </header>
    <h2 id={id}>{story.title}</h2>
    <small>{story.source} · {story.publishedAt ? new Date(story.publishedAt).toLocaleString() : "Publication date unavailable"}</small>
    <p>{story.summary ?? "No summary available."}</p>
    <small>{[story.sentiment ?? "Unclassified", story.category, story.theme, story.analyzedBy].filter(Boolean).join(" · ")}</small>
    {link && <a className="ws-link" href={link} target="_blank" rel="noopener noreferrer">
      Read article <ExternalLink size={14}/>
    </a>}
  </dialog>;
}

export function NewsCards({ stories }: { stories: Story[] }) {
  const feed = useRef<HTMLDivElement>(null);
  const [limit, setLimit] = useState(3);
  // Fill the space shared with the gauges before waiting for a scroll event.
  useEffect(() => {
    const element = feed.current;
    if (!element || limit >= stories.length) return;
    const observer = new ResizeObserver(() => {
      if (element.clientHeight && element.scrollHeight <= element.clientHeight) {
        setLimit(n => Math.min(stories.length, n + 3));
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [limit, stories.length]);
  const [selected, select] = useState<string>();
  const key = (story: Story) => JSON.stringify([story.url, story.title]);
  const current = stories.find(story => key(story) === selected);
  const more = () => setLimit(n => Math.min(stories.length, n + 3));
  return <>
    <div ref={feed} className="ta-news-feed" role="region" aria-label="News stories" tabIndex={0}
      onScroll={({currentTarget: el}) => {
        if (limit < stories.length && el.scrollHeight - el.scrollTop - el.clientHeight < 60) more();
      }}>
      {stories.slice(0, limit).map(story => {
        const link = articleLink(story.url);
        return <article key={key(story)}>
          <div className="ta-news-meta">
            <Impact level={story.impact}/>
            <small>{story.source}{story.publishedAt && " · " + new Date(story.publishedAt).toLocaleString(undefined, {dateStyle:"short", timeStyle:"short"})}</small>
          </div>
          <h3>{link ? <a href={link} target="_blank" rel="noopener noreferrer">{story.title} <ExternalLink size={13}/></a> : story.title}</h3>
          <button type="button" title="Show news details" aria-label={"Show details for " + story.title}
            aria-haspopup="dialog" onClick={() => select(key(story))}><Maximize2 size={16}/></button>
        </article>;
      })}
      {limit < stories.length && <button type="button" onClick={more}>Show more news</button>}
    </div>
    {current && <Details story={current} close={() => select(undefined)}/>}
  </>;
}
