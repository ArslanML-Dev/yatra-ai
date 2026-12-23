"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useMemo, useState } from "react";
import type { Coordinates } from "@/types/place";
import { doorToDoor, type DoorToDoor, type TripLeg } from "@/features/transport/lib/multimodal";
import { Icon } from "@/components/ui/Icon";

const ICON = { walk: "walk", auto: "auto", metro: "metro" } as const;

function legText(leg: TripLeg): string {
  if (leg.mode === "metro") return `Metro from ${leg.from} to ${leg.to}, ${leg.stops} stop${leg.stops === 1 ? "" : "s"}, towards ${leg.toward}`;
  const where = leg.to === "Destination" ? "to your destination" : `to ${leg.to} metro station`;
  return leg.mode === "walk" ? `Walk ${leg.km < 1 ? `${Math.max(50, Math.round(leg.km * 20) * 50)} m` : `${leg.km.toFixed(1)} km`} ${where}` : `Auto ${where}, ${leg.km.toFixed(1)} km`;
}

const usesMetro = (trip: DoorToDoor) => trip.legs.some((l) => l.mode === "metro");

/** Metro, auto and walking combined, when that beats going by road all the way. */
export function DoorToDoorCard({ from, to }: { from: Coordinates; to: Coordinates }) {
  const { fastest, cheapest } = useMemo(() => doorToDoor(from, to, new Date().getHours()), [from, to]);
  const [pick, setPick] = useState<"fastest" | "cheapest">("cheapest");
  if (!usesMetro(fastest) && !usesMetro(cheapest)) return null;
  const same = fastest.minutes === cheapest.minutes && fastest.cost === cheapest.cost;
  const trip = pick === "fastest" ? fastest : cheapest;

  const option = (id: typeof pick, label: string, t: DoorToDoor) => (
    <button
      type="button"
      onClick={() => setPick(id)}
      aria-pressed={pick === id}
      className={`min-h-11 flex-1 rounded-xl px-3 py-2 text-left ${pick === id ? "bg-navy-900 text-white" : "bg-sandstone-100 text-navy-900 hover:bg-sandstone-200"}`}
    >
      <span className="block text-sm font-semibold">{label}</span>
      <span className="block text-sm tabular-nums opacity-85">{t.minutes} min · ₹{t.cost}</span>
    </button>
  );

  return (
    <section aria-labelledby="door-title" className="rounded-2xl border border-sandstone-200 bg-white p-5">
      <h2 id="door-title" className="font-display text-xl text-navy-900">Using the metro</h2>
      {same ? (
        <p className="mt-1 text-ink-soft tabular-nums">About {trip.minutes} min and ₹{trip.cost}, door to door. Quickest and best value.</p>
      ) : (
        <div className="mt-3 flex gap-2">
          {option("cheapest", "Best value", cheapest)}
          {option("fastest", "Quickest", fastest)}
        </div>
      )}
      <ol className="mt-4 flex flex-col gap-3">
        {trip.legs.map((leg, i) => (
          <li key={i} className="flex items-start gap-3">
            <Icon name={ICON[leg.mode]} className="mt-0.5 h-5 w-5" />
            <span className="min-w-0 flex-1 text-ink">{legText(leg)}</span>
            <span className="shrink-0 text-sm text-ink-soft tabular-nums">
              {leg.minutes} min{leg.cost > 0 ? ` · ₹${leg.cost}` : ""}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-ink-soft">Metro fare for one person, auto fare for the whole auto. Estimates; trains run about 6 am to 10 pm.</p>
    </section>
  );
}
