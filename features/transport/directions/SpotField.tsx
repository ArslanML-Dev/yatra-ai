"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useId, useMemo, useState } from "react";
import type { Coordinates } from "@/types/place";
import type { CityResult } from "@/lib/providers/city-search";
import { scoreText } from "@/features/search/fuzzy-match";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { topK } from "@/lib/algo/top-k";
import { sanitizeSearchQuery } from "@/lib/security/input";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";
import { sortFound } from "./suggest";

/** A start or a destination. */
export interface Spot {
  name: string;
  coordinates: Coordinates;
  /** The traveller's own position, which stays out of the page's link. */
  mine?: boolean;
  /** Which city it is in, or how far away: the second line of a suggestion. */
  detail?: string;
}

/** Wait for a pause in typing before asking the server. */
const CITY_SEARCH_DELAY_MS = 450;
/** Outside Lucknow, results this close come before the Lucknow places we know. */
const LOCAL_KM = 100;

interface Option {
  key: string;
  icon: IconName;
  title: string;
  detail?: string;
  run: () => void;
}

/** One end of the journey: type a place, use your location, or point at the map. */
export function SpotField({
  label,
  placeholder,
  value,
  first,
  spots,
  near,
  onPick,
  onLocate,
  onPoint,
}: {
  label: string;
  placeholder: string;
  value: Spot | null;
  /** Shown before anything is typed. */
  first: Spot[];
  /** Places we know, matched while typing. */
  spots: Spot[];
  /** Set for a traveller outside Lucknow: places near here come first. */
  near: Coordinates | null;
  onPick: (spot: Spot) => void;
  /** Missing when the other end is already the traveller's own position. */
  onLocate?: () => void;
  /** Missing where there is no map to point at. */
  onPoint?: () => void;
}) {
  const id = useId();
  /** What is being typed; null while the field isn't in use. */
  const [text, setText] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const [city, setCity] = useState<{ query: string; results: CityResult[] } | null>(null);
  const query = (text ?? "").trim();

  const known = useMemo(() => (query ? topK(spots.filter((s) => scoreText(query, s.name) > 0), 5, (s) => scoreText(query, s.name)) : first), [query, spots, first]);

  useEffect(() => {
    if (query.length < 3) return;
    const cancel = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?in=india&q=${encodeURIComponent(query)}`, { signal: cancel.signal });
        const body = res.ok ? ((await res.json()) as { results: CityResult[] }) : { results: [] };
        if (!cancel.signal.aborted) setCity({ query, results: body.results });
      } catch {
        if (!cancel.signal.aborted) setCity({ query, results: [] });
      }
    }, CITY_SEARCH_DELAY_MS);
    return () => {
      clearTimeout(timer);
      cancel.abort();
    };
  }, [query]);

  const cityReady = city?.query === query;
  const names = new Set(known.map((s) => s.name.toLowerCase()));
  const more = cityReady ? sortFound(city.results.filter((c) => !names.has(c.name.toLowerCase())), near).slice(0, 5) : [];
  const local = near ? more.filter((c) => haversineDistanceKm(near, c) <= LOCAL_KM) : [];
  const fromMap = (c: CityResult): Option => ({ key: `${c.lat},${c.lng}`, icon: "flag", title: c.name, detail: c.detail, run: () => onPick({ name: c.name, coordinates: { lat: c.lat, lng: c.lng } }) });
  const options: Option[] = [
    ...(query
      ? []
      : [
          ...(onLocate ? [{ key: "me", icon: "compass" as const, title: "Use my location", run: onLocate }] : []),
          ...(onPoint ? [{ key: "map", icon: "pin" as const, title: "Choose on the map", run: onPoint }] : []),
        ]),
    ...local.map(fromMap),
    ...known.map((s) => ({ key: s.name, icon: "flag" as const, title: s.name, detail: s.detail, run: () => onPick(s) })),
    ...more.filter((c) => !local.includes(c)).map(fromMap),
  ];
  const open = text !== null;

  function choose(option: Option) {
    option.run();
    setText(null);
    (document.activeElement as HTMLElement | null)?.blur();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, Math.min(options.length - 1, i + (e.key === "ArrowDown" ? 1 : -1))));
    } else if (e.key === "Enter" && options[active]) {
      e.preventDefault();
      choose(options[active]);
    } else if (e.key === "Escape") {
      setText(null);
      e.currentTarget.blur();
    }
  }

  return (
    <div className="relative">
      <div className="flex items-center gap-3 rounded-lg border border-sandstone-300 bg-white px-3 focus-within:border-saffron-600">
        <label htmlFor={id} className="w-10 shrink-0 text-sm font-semibold text-ink-soft">
          {label}
        </label>
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-activedescendant={open && options[active] ? `${id}-${active}` : undefined}
          autoComplete="off"
          enterKeyHint="search"
          maxLength={80}
          placeholder={placeholder}
          value={text ?? value?.name ?? ""}
          onFocus={() => {
            setText("");
            setActive(0);
          }}
          onBlur={() => setText(null)}
          onChange={(e) => {
            setText(sanitizeSearchQuery(e.target.value));
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          className="min-h-12 w-full min-w-0 scroll-mt-24 truncate bg-transparent text-base font-semibold text-navy-900 outline-none placeholder:font-normal placeholder:text-ink-soft"
        />
      </div>
      {open && (
        <div className="absolute inset-x-0 top-full z-30 mt-1 max-h-80 overflow-y-auto rounded-lg border border-sandstone-300 bg-white p-1 shadow-lift">
          {!query && <p className="px-3 py-2 text-sm text-ink-soft">Or type any place in India.</p>}
          <ul id={`${id}-list`} role="listbox" aria-label={label}>
            {options.map((o, i) => (
              <li
                key={o.key}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                // Keeps the field focused until the tap is done.
                onPointerDown={(e) => e.preventDefault()}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(o)}
                className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-md px-3 py-2 ${i === active ? "bg-sandstone-100" : ""}`}
              >
                <Icon name={o.icon} className="h-5 w-5 text-saffron-600" />
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-navy-900">{o.title}</span>
                  {o.detail && <span className="block truncate text-sm text-ink-soft">{o.detail}</span>}
                </span>
              </li>
            ))}
          </ul>
          <p role="status" className={options.length ? "sr-only" : "px-3 py-3 text-ink-soft"}>
            {options.length ? `${options.length} suggestions` : query.length >= 3 && !cityReady ? "Searching the map…" : "No place by that name. Try another spelling."}
          </p>
        </div>
      )}
    </div>
  );
}
