"use client";

import { getJson } from "@/lib/net/get-json";
import { useEffect, useId, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { MicButton } from "@/components/ui/MicButton";
import { openTour } from "@/features/tour/Tour";
import { cn } from "@/lib/utils/cn";
import { sanitizeSearchQuery } from "@/lib/security/input";
import { postAi } from "@/lib/ai/client";
import { count } from "@/lib/usage/browser";
import { searchLabel } from "@/lib/usage/events";
import { buildDirectionsHref } from "@/lib/geo/directions-url";
import type { CityResult } from "@/lib/providers/city-search";
import { didYouMean, loadLocalPlaces, searchSite, type SearchEntry, type SearchResultKind } from "../search-index";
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
  dish: "Dish",
  local: "On the map",
  action: "Do it",
};

/** The kinds worth narrowing to, with the word on the button. */
const FILTERS: [SearchResultKind, string][] = [["place", "Places"], ["dish", "Food"], ["nearby", "Near me"], ["metro", "Metro"], ["local", "On the map"], ["feature", "Pages"]];
const FILTERED_LIMIT = 40;
const SHORT_LIMIT = 8;

/** Wait for a pause in typing before asking the server. */
const CITY_SEARCH_DELAY_MS = 450;

interface CitySearch {
  query: string;
  topic: string | null;
  results: CityResult[];
}

interface Answer {
  query: string;
  text: string | null;
  places: { id: string; name: string; href: string }[];
}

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
  const [localPlaces, setLocalPlaces] = useState(false);
  useEffect(() => {
    let open = true;
    void loadLocalPlaces().then((added) => added && open && setLocalPlaces(true));
    return () => {
      open = false;
    };
  }, []);
  // Searched again once the map's shops, cafes and hospitals have loaded.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const wide = useMemo(() => searchSite(query, FILTERED_LIMIT), [query, localPlaces]);
  const [kind, setKind] = useState<SearchResultKind | null>(null);
  const kinds = FILTERS.filter(([k]) => wide.some((e) => e.kind === k));
  const only = kind && kinds.some(([k]) => k === kind) ? kind : null;
  const results = only ? wide.filter((e) => e.kind === only) : wide.slice(0, SHORT_LIMIT);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const suggestion = useMemo(() => didYouMean(query), [query, localPlaces]);
  const asked = (suggestion ?? query).trim();

  const [city, setCity] = useState<CitySearch | null>(null);
  useEffect(() => {
    if (asked.length < 3) return;
    const cancel = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const body = await getJson<Omit<CitySearch, "query">>(`/api/search?q=${encodeURIComponent(asked)}`, { tries: 2 });
        if (!cancel.signal.aborted) setCity({ ...body, query: asked });
      } catch {
        if (!cancel.signal.aborted) setCity({ query: asked, topic: null, results: [] });
      }
    }, CITY_SEARCH_DELAY_MS);
    return () => {
      clearTimeout(timer);
      cancel.abort();
    };
  }, [asked]);
  const cityReady = city?.query === asked;
  const shown = new Set(results.map((e) => e.title.toLowerCase()));
  const cityResults = cityReady ? city.results.filter((c) => !shown.has(c.name.toLowerCase())) : [];

  const [answer, setAnswer] = useState<Answer | null>(null);
  const [asking, setAsking] = useState(false);
  async function ask() {
    if (results.length + cityResults.length === 0) count("search", "nothing found");
    setAsking(true);
    const reply = await postAi<{ answer: string; places: Answer["places"] }>("/api/ai/search", { query: query.trim() }, 18_000);
    setAnswer({ query, text: reply?.answer ?? null, places: reply?.places ?? [] });
    setAsking(false);
  }

  function leaveTo(href: string, remember: string) {
    count("search", searchLabel({ id: href.replace("/place/", "place-"), kind: href.startsWith("/place/") ? "place" : href.startsWith("/explore/food/") ? "dish" : "city" }));
    saveRecentSearch(remember);
    onNavigate?.();
    router.push(href);
  }

  function open(entry: SearchEntry) {
    count("search", searchLabel(entry));
    saveRecentSearch(query || entry.title);
    onNavigate?.();
    if (entry.href === "action:theme") document.querySelector<HTMLButtonElement>("[data-theme-toggle]")?.click();
    else if (entry.href === "action:tour") openTour();
    else if (entry.href === "action:call") window.location.href = "tel:112";
    else router.push(entry.href);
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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 rounded-2xl border border-sandstone-200 bg-white pl-4 pr-1 focus-within:border-saffron-500">
        <SearchIcon className="h-5 w-5 shrink-0 text-ink-soft" />
        <label htmlFor={`${listId}-input`} className="sr-only">
          Search Yatranama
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
          placeholder="Search places or food"
          className="min-h-14 w-full bg-transparent text-lg text-ink outline-none placeholder:text-ink-soft"
        />
        <MicButton label="Search by voice" onText={applyQuery} />
      </div>

      {suggestion && query.trim() && (
        <p className="px-1 text-lg text-ink">
          Did you mean{" "}
          <button type="button" onClick={() => applyQuery(suggestion)} className="min-h-11 font-bold text-saffron-700 underline underline-offset-4">
            {suggestion}
          </button>
          ?
        </p>
      )}

      {query.trim() ? (
        <>
        {kinds.length > 1 && (
          <div role="group" aria-label="Show only" className="flex gap-2 overflow-x-auto">
            {([[null, "All"], ...kinds] as [SearchResultKind | null, string][]).map(([k, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={k === only}
                onClick={() => {
                  setKind(k);
                  setActiveIndex(0);
                }}
                className={cn("min-h-11 shrink-0 rounded-lg border px-4 text-sm font-semibold", k === only ? "border-navy-900 bg-navy-900 text-ivory" : "border-sandstone-300 bg-white text-navy-900")}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {results.length > 0 && (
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
                <span className="shrink-0 rounded-lg border border-sandstone-300 px-2 py-0.5 text-xs text-ink-soft">
                  {KIND_LABEL[entry.kind]}
                </span>
              </li>
            ))}
          </ul>
        )}

        {cityResults.length > 0 && (
          <section aria-label="More places in Lucknow">
            <h2 className="px-1 text-sm font-semibold text-ink-soft">{city?.topic ? `${city.topic} in Lucknow` : "More places in Lucknow"}</h2>
            <ul className="mt-1 flex flex-col">
              {cityResults.map((c) => (
                <li key={`${c.lat},${c.lng}`}>
                  <button
                    type="button"
                    onClick={() => leaveTo(buildDirectionsHref(c, undefined, "driving", c.name), asked)}
                    className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-left hover:bg-sandstone-100"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-navy-900">{c.name}</span>
                      <span className="block truncate text-sm text-ink-soft">{c.detail}</span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold text-saffron-700">Directions</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-1 px-1 text-xs text-ink-soft">Map data © OpenStreetMap contributors</p>
          </section>
        )}

        <p role="status" className={results.length || cityResults.length ? "sr-only" : "px-1 text-ink-soft"}>
          {results.length + cityResults.length > 0
            ? `Results: ${results.length + cityResults.length}`
            : !cityReady && asked.length >= 3
              ? "Looking across the city…"
              : "No place by that name. Ask Yatranama below, it understands whole questions."}
        </p>

        {answer?.query === query ? (
          <div className="rounded-xl border border-sandstone-200 bg-white p-4" aria-live="polite">
            <p className="text-ink">{answer.text ?? "Yatranama couldn't answer just now. Try the map link below."}</p>
            {answer.places.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {answer.places.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => leaveTo(p.href, query)} className="min-h-11 rounded-lg bg-board px-4 font-semibold text-board-ink hover:bg-saffron-400">
                      {p.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {answer.text && <p className="mt-3 text-xs text-ink-soft">Written by AI. Check timings before you go.</p>}
          </div>
        ) : (
          <button
            type="button"
            onClick={ask}
            disabled={asking}
            className="min-h-12 rounded-lg bg-navy-900 px-4 py-2.5 text-left font-semibold text-ivory disabled:opacity-70"
          >
            {asking ? "Thinking…" : <>Ask Yatranama: &ldquo;{query.trim()}&rdquo;</>}
          </button>
        )}
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${asked} Lucknow`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-11 items-center px-1 text-saffron-700 underline underline-offset-4"
        >
          Look for &ldquo;{asked}&rdquo; on Google Maps
        </a>
        </>
      ) : (
        <div className="flex flex-col gap-5">
          <div>
            <p className="text-sm font-semibold text-ink-soft">Quick search</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip.query}
                  type="button"
                  onClick={() => applyQuery(chip.query)}
                  className="min-h-11 rounded-lg border border-sandstone-300 bg-white px-4 text-sm font-medium text-navy-900 hover:border-saffron-500"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
          {recent.length > 0 && (
            <div>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-ink-soft">Recent</p>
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
