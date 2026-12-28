"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { Coordinates } from "@/types/place";
import { useGeolocation } from "@/lib/hooks/use-geolocation";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";

const PinMap = dynamic(() => import("./PinMap"), { ssr: false, loading: () => <Skeleton className="h-64 w-full rounded-xl" /> });

interface Found extends Coordinates {
  name: string;
  detail: string;
}

/** Three ways to say where: standing there now, a search, or moving the map. */
export function SpotPicker({ spot, onChange, wrong }: { spot: Coordinates | null; onChange: (at: Coordinates) => void; wrong?: string }) {
  const { coordinates, status, error, requestLocation } = useGeolocation();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Found[] | "none" | null>(null);
  const report = useRef(onChange);
  useEffect(() => {
    report.current = onChange;
  });
  useEffect(() => {
    if (coordinates) report.current(coordinates);
  }, [coordinates]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) return;
    const stop = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: stop.signal })
        .then((r) => (r.ok ? (r.json() as Promise<{ results: Found[] }>) : { results: [] }))
        .then(({ results }) => setFound(results.length ? results.slice(0, 5) : "none"))
        .catch(() => {});
    }, 400);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [query]);

  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={requestLocation} disabled={status === "requesting"} className="flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-navy-900 px-4 font-semibold text-navy-900 disabled:opacity-60">
        <Icon name="compass" /> {status === "requesting" ? "Finding you…" : "I'm there now"}
      </button>
      {(status === "denied" || status === "unsupported") && <p role="status" className="text-sm text-ink-soft">{error ?? "This browser can't share its location."} You can search or move the map instead.</p>}
      <div className="relative">
        <label htmlFor="pick-find" className="sr-only">Search for a street or landmark near it</label>
        <input
          id="pick-find"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setFound(null);
          }}
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
          placeholder="Or search a street or landmark"
          autoComplete="off"
          className="min-h-12 w-full rounded-xl border border-sandstone-300 bg-white px-4 text-ink"
        />
        {found && query.trim().length >= 3 && (
          <ul className="mt-1 divide-y divide-sandstone-200 rounded-xl border border-sandstone-300 bg-white">
            {found === "none" ? (
              <li className="px-4 py-3 text-ink-soft">Nothing found. Move the map to the place instead.</li>
            ) : (
              found.map((f) => (
                <li key={`${f.lat},${f.lng}`}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange({ lat: f.lat, lng: f.lng });
                      setQuery("");
                      setFound(null);
                    }}
                    className="min-h-12 w-full px-4 py-2 text-left text-ink"
                  >
                    <span className="font-semibold">{f.name}</span> <span className="text-ink-soft">{f.detail}</span>
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </div>
      <PinMap spot={spot} onMove={onChange} />
      <p role="status" className={`text-sm ${wrong ? "font-semibold text-red-700" : "text-ink-soft"}`}>
        {wrong ?? (spot ? "Got it. Move the map if the pin isn't exactly on the place." : "Move the map until the pin is on the place.")}
      </p>
    </div>
  );
}
