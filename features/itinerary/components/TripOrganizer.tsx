"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { Coordinates } from "@/types/place";
import type { EssentialCategory, EssentialPOI } from "@/types/essentials";
import { stayStore } from "@/features/hotels/lib/stay";
import { contactsStore } from "@/features/emergency/lib/emergency-storage";
import { getEssentialsProvider } from "@/lib/providers/provider-registry";
import { buildDirectionsHref } from "@/lib/geo/directions-url";

const NEAR: { category: EssentialCategory; icon: string; label: string }[] = [
  { category: "hospital", icon: "🏥", label: "Hospital" },
  { category: "pharmacy", icon: "💊", label: "Pharmacy" },
  { category: "atm", icon: "🏧", label: "ATM" },
  { category: "police", icon: "🚓", label: "Police" },
];

export const TRIP_SECTIONS = [
  { id: "trip-overview", label: "Overview" },
  { id: "trip-days", label: "Day plan" },
  { id: "trip-checks", label: "Weather & checks" },
  { id: "trip-budget", label: "Budget" },
  { id: "trip-share", label: "Save & share" },
];

/** Jump links that stay at the top while the traveller scrolls the plan. */
export function TripSectionNav() {
  return (
    <nav aria-label="Trip sections" className="sticky top-16 z-20 -mx-6 mt-6 overflow-x-auto border-y border-sandstone-200 bg-white/90 px-6 backdrop-blur">
      <ul className="flex gap-5 whitespace-nowrap py-3 text-sm font-semibold">
        {TRIP_SECTIONS.map((s) => (
          <li key={s.id}>
            <a href={`#${s.id}`} className="text-navy-900 hover:text-saffron-600">
              {s.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Tile({ done, title, children }: { done: boolean; title: string; children: React.ReactNode }) {
  return (
    <li className={`rounded-2xl border p-4 ${done ? "border-leaf-500/40 bg-leaf-500/10" : "border-saffron-400/50 bg-saffron-400/10"}`}>
      <p className="text-sm font-bold text-navy-900">
        <span aria-hidden="true">{done ? "✅ " : "👉 "}</span>
        {title}
      </p>
      <div className="mt-1 text-sm text-ink">{children}</div>
    </li>
  );
}

/**
 * The whole trip on one board: dates, where you stay, how you arrive, who
 * gets your SOS, and the nearest hospital, pharmacy, ATM and police to
 * your base, each with the next step if it isn't done yet.
 */
export function TripOrganizer({ startDate, firstStop }: { startDate: string | null | undefined; firstStop?: Coordinates }) {
  const stay = useSyncExternalStore(stayStore.subscribe, stayStore.get, stayStore.getServer);
  const contacts = useSyncExternalStore(contactsStore.subscribe, contactsStore.get, contactsStore.getServer);
  const base = stay?.coordinates ?? firstStop;
  const [near, setNear] = useState<EssentialPOI[] | null>(null);

  useEffect(() => {
    if (!base) return;
    let live = true;
    void getEssentialsProvider()
      .findNearby(base, NEAR.map((n) => n.category), 5)
      .then((r) => live && setNear(r.status === "ok" ? r.results : []));
    return () => {
      live = false;
    };
  }, [base?.lat, base?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  const nearest = (c: EssentialCategory) => near?.find((p) => p.category === c);

  return (
    <section id="trip-overview" aria-labelledby="trip-overview-title" className="mt-8 scroll-mt-32">
      <h2 id="trip-overview-title" className="font-display text-2xl text-navy-900">Trip at a glance</h2>
      <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Tile done={Boolean(startDate)} title="Dates">
          {startDate ? `Starts ${new Date(startDate + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}. Weather is checked for each day.` : "Set your start date above to get each day's weather and air quality."}
        </Tile>
        <Tile done={Boolean(stay)} title="Where you stay">
          {stay ? (
            <>
              {stay.label}. Every day starts from here.{" "}
              <Link href="/hotels" className="font-semibold text-saffron-600 underline">Change</Link>
            </>
          ) : (
            <>
              No hotel yet. <Link href="/hotels" className="font-semibold text-saffron-600 underline">Pick one near your plan</Link> and days start from it.
            </>
          )}
        </Tile>
        <Tile done={false} title="Getting to Lucknow">
          Flight, train, bus or road, with fair fares from the airport and stations.{" "}
          <Link href="/transport" className="font-semibold text-saffron-600 underline">See how to arrive</Link>
        </Tile>
        <Tile done={contacts.length > 0} title="Emergency contacts">
          {contacts.length > 0 ? `${contacts.length} saved. One tap on SOS alerts them with your live location.` : "Save family or a friend so SOS can alert them with your live location."}{" "}
          <Link href="/sos" className="font-semibold text-saffron-600 underline">{contacts.length > 0 ? "Review" : "Add contacts"}</Link>
        </Tile>
      </ul>

      {base && (
        <div className="mt-4 rounded-2xl border border-sandstone-200 bg-white p-4">
          <p className="text-sm font-bold text-navy-900">Nearest help to {stay ? "your hotel" : "your first stop"}</p>
          <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {NEAR.map((n) => {
              const p = nearest(n.category);
              return (
                <li key={n.category} className="text-sm text-ink">
                  <span aria-hidden="true">{n.icon} </span>
                  <span className="font-semibold">{n.label}:</span>{" "}
                  {near === null ? (
                    "…"
                  ) : p ? (
                    <Link href={buildDirectionsHref(p.coordinates, base, "driving", p.name)} className="text-saffron-600 underline">
                      {p.name} · {p.distanceKm < 1 ? `${Math.round(p.distanceKm * 1000)} m` : `${p.distanceKm.toFixed(1)} km`}
                    </Link>
                  ) : (
                    <Link href="/essentials" className="text-saffron-600 underline">search nearby</Link>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
