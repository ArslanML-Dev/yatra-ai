"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useMemo, useState } from "react";
import type { Coordinates } from "@/types/place";
import type { EssentialPOI } from "@/types/essentials";
import { loadSnapshot, nearbyFromSnapshot } from "@/lib/providers/snapshot-essentials-provider";
import { overpassEssentialsProvider } from "@/lib/providers/overpass-essentials-provider";
import { firstOk } from "@/lib/providers/fallback-essentials-provider";
import { useGeolocation } from "@/lib/hooks/use-geolocation";
import { EssentialCard } from "@/features/essentials/components/EssentialCard";
import { Skeleton } from "@/components/ui/Skeleton";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";

/** Hazratganj, the city centre, until the visitor shares a location. */
const CITY_CENTRE: Coordinates = { lat: 26.8505, lng: 80.9462 };
const CITY_KM = 30;

/** Sections a parent scans for, in order, by OSM type. */
export const KID_GROUPS: { id: string; title: string; icon: IconName; kinds: string[] }[] = [
  { id: "water", title: "Water parks", icon: "waves", kinds: ["water_park"] },
  { id: "pools", title: "Swimming pools", icon: "waves", kinds: ["swimming_pool"] },
  { id: "amusement", title: "Amusement and theme parks", icon: "wheel", kinds: ["theme_park", "miniature_golf"] },
  { id: "play", title: "Play zones and arcades", icon: "game", kinds: ["amusement_arcade", "trampoline_park"] },
  { id: "animals", title: "Zoo, aquarium and planetarium", icon: "paw", kinds: ["zoo", "aquarium", "planetarium"] },
  { id: "playgrounds", title: "Playgrounds", icon: "swing", kinds: ["playground"] },
];

/** Puts each place in its section; unknown kinds go to play zones. */
export function groupKids(pois: EssentialPOI[]): Map<string, EssentialPOI[]> {
  const out = new Map<string, EssentialPOI[]>(KID_GROUPS.map((g) => [g.id, []]));
  for (const p of pois) {
    const g = KID_GROUPS.find((x) => x.kinds.includes(p.kind ?? "")) ?? KID_GROUPS[3];
    out.get(g.id)!.push(p);
  }
  return out;
}

/**
 * Every water park, pool, amusement park, play zone and playground
 * OpenStreetMap knows in Lucknow, nearest first, from the city snapshot
 * (instant). Each card has a photo or street-map thumbnail and opens
 * navigation on Yatra's own map.
 */
export function KidsNearby() {
  const geo = useGeolocation();
  const [pois, setPois] = useState<EssentialPOI[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const origin = geo.coordinates ?? CITY_CENTRE;

  useEffect(() => {
    let live = true;
    void (async () => {
      const snap = await loadSnapshot();
      let found = snap ? nearbyFromSnapshot(snap, origin, ["kids"], CITY_KM) : [];
      // An older snapshot without the kids list: ask live, capped at 3 s.
      if (found.length === 0) {
        const r = await firstOk([overpassEssentialsProvider.findNearby(origin, ["kids"], 10)], 3000);
        found = r.results;
      }
      if (live) setPois(found);
    })();
    return () => {
      live = false;
    };
  }, [origin]);

  const groups = useMemo(() => (pois ? groupKids(pois) : null), [pois]);

  return (
    <section aria-labelledby="kids-nearby" className="mt-14">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="kids-nearby" className="font-display text-h3 text-navy-900">Pools, water parks and play zones</h2>
          <p className="mt-1 text-ink-soft">
            {geo.coordinates ? "Nearest to you first." : "Nearest to Hazratganj first."} From OpenStreetMap; call ahead for timings and tickets.
          </p>
        </div>
        {!geo.coordinates && (
          <button type="button" onClick={geo.requestLocation} className="min-h-11 rounded-full bg-navy-900 px-5 text-sm font-semibold text-ivory">
            <Icon name="pin" className="h-4 w-4" /> {geo.status === "requesting" ? "Locating…" : "Nearest to me"}
          </button>
        )}
      </div>

      {!groups && (
        <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      )}

      {groups && pois?.length === 0 && (
        <p className="mt-6 rounded-xl border border-sandstone-200 bg-white p-5 text-ink-soft">
          We couldn&rsquo;t load the list right now. The family-friendly places above are a good start.
        </p>
      )}

      {groups &&
        KID_GROUPS.map((g) => {
          const items = groups.get(g.id) ?? [];
          if (!items.length) return null;
          const shown = open === g.id ? items : items.slice(0, 6);
          return (
            <div key={g.id} className="mt-8">
              <h3 className="flex items-center gap-2 font-display text-xl text-navy-900">
                <Icon name={g.icon} className="h-6 w-6 text-saffron-600" /> {g.title}
                <span className="text-sm font-normal text-ink-soft">({items.length})</span>
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                {shown.map((p) => (
                  <EssentialCard key={p.id} poi={p} origin={geo.coordinates ?? undefined} />
                ))}
              </div>
              {items.length > shown.length && (
                <button type="button" onClick={() => setOpen(g.id)} className="mt-3 text-sm font-semibold text-saffron-600 underline-offset-2 hover:underline">
                  Show all {items.length}
                </button>
              )}
            </div>
          );
        })}
    </section>
  );
}
