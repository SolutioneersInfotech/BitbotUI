import * as Dialog from "@radix-ui/react-dialog";
import { Settings2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { newsPreference, type NewsPreference } from "./market-news-navigation";

const choices = [
  ["on", "Every visit and reload", "Include direct links and future sign-ins on this browser."],
  ["navigation", "Markets & news navigation", "Search when you open Markets & news, select an instrument or reload a requested view."],
  ["off", "Manual only", "Only search when you choose Search news."],
] as const;

export function MarketSettings({ preferenceKey, open, setOpen, onEnable }: {
  preferenceKey: string;
  open: boolean;
  setOpen: (open: boolean) => void;
  onEnable: (enabled: boolean) => void;
}) {
  const [original, setOriginal] = useState<NewsPreference>();
  const [conflict, setConflict] = useState(false);
  const [draft, setDraft] = useState<NewsPreference>(() => newsPreference(preferenceKey));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== preferenceKey && event.key !== null) return;
      if (open) setConflict(true);
      onEnable(false); // A change in another tab is never a local search request.
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [preferenceKey, open, onEnable]);

  function save() {
    if (newsPreference(preferenceKey) !== original) {
      setConflict(true);
      return;
    }
    try {
      localStorage.setItem(preferenceKey, draft);
    } catch {
      setFailed(true);
      return;
    }
    setOpen(false);
    onEnable(draft === "on");
  }

  return <Dialog.Root open={open} onOpenChange={next => {
    if (next) {
      const current = newsPreference(preferenceKey);
      setOriginal(current);
      setDraft(current);
      setConflict(false);
      setFailed(false);
    }
    setOpen(next);
  }}>
    <Dialog.Trigger className="ta-settings-trigger" aria-label="Market settings" title="Market settings">
      <Settings2 size={16} aria-hidden/> Settings
    </Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="ta-market-settings-backdrop"/>
      <Dialog.Content className="ta-market-settings" onKeyDown={event => {
        // Radix normally dismisses from the document capture listener. If a reopened
        // layer has not registered yet, handle Escape from this modal's focused content.
        if (event.key === "Escape" && !event.defaultPrevented) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
        }
      }}>
        <header>
          <Dialog.Title>Market settings</Dialog.Title>
          <Dialog.Close aria-label="Close market settings"><X size={18} aria-hidden/></Dialog.Close>
        </header>
        <Dialog.Description>Saved for your current workspace and account on this browser.</Dialog.Description>
        <fieldset>
          <legend>Automatically load market news</legend>
          {choices.map(([value, label, hint]) => <label key={value}>
            <input type="radio" name="news-loading" value={value} checked={draft === value}
              onChange={() => setDraft(value)} aria-label={label} aria-describedby={"news-hint-" + value}/>
            <span>{label}<small id={"news-hint-" + value}>{hint}</small></span>
          </label>)}
        </fieldset>
        <p>Google Search uses the workspace AI budget.</p>
        {conflict && <p role="alert">News settings changed in another tab. Reopen settings to review the new choice.</p>}
        {failed && <p role="alert">Couldn’t save this preference. Check browser storage settings.</p>}
        <footer>
          <Dialog.Close>Cancel</Dialog.Close>
          <button type="button" onClick={save} disabled={conflict || original === draft}>Save settings</button>
        </footer>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
