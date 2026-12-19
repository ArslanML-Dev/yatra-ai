"use client";

import { useId, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils/cn";
import { sanitizeSearchQuery } from "@/lib/security/input";
import { useSpeechRecognition } from "@/lib/hooks/use-speech-recognition";
import { LANGUAGES } from "@/lib/i18n/languages";
import { searchSite, type SearchEntry, type SearchResultKind } from "../search-index";
import { clearRecentSearches, recentSearchesStore, saveRecentSearch } from "../recent-searches";

const QUICK_CHIPS = [
  { label: "Hospital", query: "hospital" },
  { label: "Medical store", query: "pharmacy" },
  { label: "Food", query: "food" },
  { label: "ATM", query: "atm" },
  { label: "Metro", query: "metro" },
  { label: "SOS", query: "sos" },
];

const KIND_LABEL: Record<SearchResultKind, string> = {
  feature: "Feature",
  place: "Place",
  nearby: "Near me",
  metro: "Metro",
};

interface SearchPanelProps {
  autoFocus?: boolean;
  /** Called after a result is opened, e.g. to close the dialog. */
  onNavigate?: () => void;
  initialQuery?: string;
}

export function SearchPanel({ autoFocus = false, onNavigate, initialQuery = "" }: SearchPanelProps) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState(initialQuery);
  const [activeIndex, setActiveIndex] = useState(0);
  const recent = useSyncExternalStore(
    recentSearchesStore.subscribe,
    recentSearchesStore.get,
    recentSearchesStore.getServer,
  );
  const [voiceLang, setVoiceLang] = useState("en-IN");
  const voice = useSpeechRecognition(voiceLang);
  const [appliedTranscript, setAppliedTranscript] = useState("");

  // Adopt a finished voice capture as the query (render-time state update,
  // React's recommended alternative to syncing state in an effect).
  if (voice.status === "received" && voice.transcript && voice.transcript !== appliedTranscript) {
    setAppliedTranscript(voice.transcript);
    setQuery(sanitizeSearchQuery(voice.transcript));
    setActiveIndex(0);
  }

  const results = useMemo(() => searchSite(query), [query]);

  function open(entry: SearchEntry) {
    saveRecentSearch(query || entry.title);
    onNavigate?.();
    router.push(entry.href);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (event.key === "Enter" && results[activeIndex]) {
      event.preventDefault();
      open(results[activeIndex]);
    }
  }

  function applyQuery(value: string) {
    setQuery(sanitizeSearchQuery(value));
    setActiveIndex(0);
  }

  const listening = voice.status === "listening";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 rounded-2xl border-2 border-sandstone-200 bg-white px-4 focus-within:border-saffron-500">
        <SearchIcon className="h-5 w-5 shrink-0 text-ink-soft" />
        <label htmlFor={`${listId}-input`} className="sr-only">
          Search Yatra AI
        </label>
        <input
          id={`${listId}-input`}
          type="search"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls={listId}
          aria-activedescendant={results[activeIndex] ? `${listId}-${activeIndex}` : undefined}
          autoComplete="off"
          enterKeyHint="search"
          autoFocus={autoFocus}
          maxLength={80}
          value={query}
          onChange={(e) => applyQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={listening ? "Listening… speak now" : voice.status === "transcribing" ? "Working out what you said…" : "Places, food, hospital, metro…"}
          className="min-h-14 w-full bg-transparent text-lg text-ink outline-none placeholder:text-ink-soft/70"
        />
        {voice.status !== "unsupported" && (
          <>
            <label className="sr-only" htmlFor={`${listId}-lang`}>
              Voice search language
            </label>
            <select
              id={`${listId}-lang`}
              value={voiceLang}
              onChange={(e) => setVoiceLang(e.target.value)}
              className="min-h-11 max-w-24 shrink-0 rounded-full bg-transparent px-1 text-xs font-semibold text-ink-soft outline-none hover:text-navy-900"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.native}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={listening ? voice.stop : voice.start}
              aria-pressed={listening}
              aria-label={listening ? "Stop voice search" : "Search by voice"}
              className={cn(
                "flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors",
                listening ? "animate-pulse bg-saffron-500 text-white" : "text-navy-900 hover:bg-sandstone-100",
              )}
            >
              <MicIcon className="h-5 w-5" />
            </button>
          </>
        )}
      </div>
      {voice.errorMessage && voice.status !== "listening" && (
        <p role="status" className="text-sm text-saffron-600">
          {voice.errorMessage}
        </p>
      )}

      {query.trim() ? (
        results.length > 0 ? (
          <ul id={listId} role="listbox" aria-label="Search results" className="flex flex-col gap-1">
            {results.map((entry, i) => (
              <li
                key={entry.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === activeIndex}
                onMouseEnter={() => setActiveIndex(i)}
                onClick={() => open(entry)}
                className={cn(
                  "flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-xl px-4 py-2.5",
                  i === activeIndex ? "bg-sandstone-100" : "hover:bg-sandstone-100/60",
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-navy-900">{entry.title}</span>
                  <span className="block truncate text-sm text-ink-soft">{entry.subtitle}</span>
                </span>
                <span className="shrink-0 rounded-full border border-sandstone-300 px-2 py-0.5 text-xs text-ink-soft">
                  {KIND_LABEL[entry.kind]}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-1 text-ink-soft">
            Nothing matches &ldquo;{query.trim()}&rdquo; yet. Try a place name, &ldquo;food&rdquo; or &ldquo;hospital&rdquo;.
          </p>
        )
      ) : (
        <div className="flex flex-col gap-5">
          <div>
            <p className="text-caption font-semibold uppercase text-ink-soft">Quick search</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip.query}
                  type="button"
                  onClick={() => applyQuery(chip.query)}
                  className="min-h-11 rounded-full border border-sandstone-300 bg-white px-4 text-sm font-medium text-navy-900 hover:border-saffron-500"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
          {recent.length > 0 && (
            <div>
              <div className="flex items-center justify-between">
                <p className="text-caption font-semibold uppercase text-ink-soft">Recent</p>
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="min-h-11 px-2 text-sm text-ink-soft underline-offset-2 hover:underline"
                >
                  Clear
                </button>
              </div>
              <ul className="mt-1 flex flex-col">
                {recent.map((q) => (
                  <li key={q}>
                    <button
                      type="button"
                      onClick={() => applyQuery(q)}
                      className="min-h-11 w-full rounded-lg px-2 text-left text-ink hover:bg-sandstone-100"
                    >
                      {q}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function SearchIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className} aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

function MicIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className} aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}
