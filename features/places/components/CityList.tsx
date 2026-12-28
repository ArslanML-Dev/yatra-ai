"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { buildDirectionsHref } from "@/lib/geo/directions-url";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { formatDistanceKm } from "@/lib/geo/format-distance";
import { useGeolocation } from "@/lib/hooks/use-geolocation";
import { CITY_GROUPS, KIND_LABEL, pickRows, type CityData, type CityListName, type CityRow } from "../lib/city-list";
import { MoreButton } from "./FoodMenu";

const PAGE = 12;

/**
 * Every small kitchen or craft shop on the open map, not only the ones we picked.
 * `rows` gives a short list that came with the page. Without it, the city's whole
 * list is fetched, with a search box and groups to choose from.
 */
export function CityList({ city, list, rows: given }: { city: string; list: CityListName; rows?: CityRow[] }) {
  const [fetched, setFetched] = useState<CityRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [group, setGroup] = useState<number | null>(null);
  const [words, setWords] = useState("");
  const [shown, setShown] = useState(PAGE);
  const { coordinates, status, requestLocation } = useGeolocation();

  useEffect(() => {
    if (given) return;
    let gone = false;
    fetch(`/data/${city}-places.json`)
      .then((r) => (r.ok ? (r.json() as Promise<CityData>) : Promise.reject(new Error(String(r.status)))))
      .then((d) => !gone && setFetched(d[list]))
      .catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
    };
  }, [city, list, given]);

  const all = given ?? fetched;
  const groups = CITY_GROUPS[list];
  const found = useMemo(() => pickRows(all ?? [], { kinds: group === null ? undefined : groups[group].kinds, words, from: coordinates }), [all, group, groups, words, coordinates]);
  const noun = list === "eat" ? "places to eat" : "shops";

  if (failed) return <p className="mt-8 text-center text-lg text-ink-soft">The list didn&rsquo;t load. Check your internet and open this page again.</p>;

  return (
    <div className="mt-6">
      {!given && (
        <>
          <div className="choices" role="group" aria-label={`Kind of ${list === "eat" ? "food" : "shop"}`}>
            {[{ label: "Everything" }, ...groups].map((g, i) => (
              <button key={g.label} type="button" aria-pressed={group === (i ? i - 1 : null)} onClick={() => { setGroup(i ? i - 1 : null); setShown(PAGE); }}>
                {g.label}
              </button>
            ))}
          </div>
          <label className="mx-auto mt-6 block max-w-xl">
            <span className="sr-only">Search {noun} by name or area</span>
            <input
              type="search"
              value={words}
              onChange={(e) => { setWords(e.target.value); setShown(PAGE); }}
              placeholder="Name or area, like Aminabad"
              className="min-h-12 w-full rounded-lg border border-sandstone-300 bg-white px-4 text-lg text-ink placeholder:text-ink-soft"
            />
          </label>
        </>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 text-ink-soft">
        <p role="status">{all ? `${found.length.toLocaleString("en-IN")} ${noun}${coordinates ? ", nearest first" : ""}` : "Loading the list…"}</p>
        {!coordinates && (
          <button type="button" onClick={requestLocation} disabled={status === "requesting"} className="min-h-11 font-semibold text-saffron-600 underline underline-offset-4">
            {status === "requesting" ? "Finding you…" : "Show the nearest first"}
          </button>
        )}
      </div>
      {(status === "denied" || status === "unsupported") && <p className="text-center text-ink-soft">We couldn&rsquo;t get your location. {given ? "Allow it in your browser to sort the list." : "Type an area instead."}</p>}
      <ul className="city-list mt-3">
        {found.slice(0, shown).map((r) => (
          <li key={`${r[0]}${r[1]}${r[2]}`}>
            <Link href={buildDirectionsHref({ lat: r[1], lng: r[2] }, undefined, "driving", r[0])} className="group flex min-h-[4.75rem] items-center gap-4 border-b border-sandstone-300 py-3">
              <span className="min-w-0 flex-1">
                <span className="block font-display text-xl leading-snug text-navy-900 underline-offset-4 group-hover:underline">{r[0]}</span>
                <span className="line-clamp-1 text-base text-ink-soft">{[KIND_LABEL[r[3]], r[4]].filter(Boolean).join(", ")}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2 text-saffron-600">
                {coordinates && formatDistanceKm(haversineDistanceKm(coordinates, { lat: r[1], lng: r[2] }))}
                <Icon name="compass" /> <span className="sr-only">Directions</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {all && found.length === 0 && <p className="mt-6 text-center text-lg text-ink-soft">Nothing by that name. Try fewer letters, or another area.</p>}
      {found.length > shown && <MoreButton onClick={() => setShown((n) => n + PAGE * 2)}>Show more</MoreButton>}
      <p className="mx-auto mt-6 max-w-2xl text-center text-base text-ink-soft">
        Names and locations come from <a href="https://overturemaps.org" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Overture Maps</a>, an open map. We haven&rsquo;t visited these, so check that a place is open before you go far for it.
      </p>
    </div>
  );
}
