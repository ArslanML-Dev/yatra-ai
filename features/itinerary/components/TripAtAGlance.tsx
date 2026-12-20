// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Itinerary } from "@/types/itinerary";
import type { LucknowArea, Place } from "@/types/place";

const AREA_LABEL: Record<LucknowArea, string> = {
  "old-lucknow": "Old Lucknow",
  "hazratganj-central": "Hazratganj",
  "gomti-nagar-modern": "Gomti Nagar",
  riverfront: "Gomti riverfront",
};

/** Practical notes a travel desk would add, chosen from what the plan holds. */
function beforeYouGo(itinerary: Itinerary, stops: Place[]): string[] {
  const has = (test: (p: Place) => boolean) => stops.some(test);
  const prefs = itinerary.preferences;
  const notes: string[] = [];
  if (has((p) => p.category === "heritage"))
    notes.push("Carry a photo ID and some cash for monument tickets; dress modestly and keep shoes easy to slip off at the imambaras and shrines.");
  if (has((p) => p.category === "food")) notes.push("Street stalls often take UPI, but keep small change. Eat at busy counters and drink sealed water.");
  if (has((p) => p.category === "riverfront_evening" || p.category === "parks"))
    notes.push("Evenings by the river and in parks bring mosquitoes: carry repellent and a light layer in winter.");
  if (prefs.kidsAges?.length) notes.push("With kids: plan a rest after lunch, pack water and snacks, and keep a cab app ready for longer hops.");
  if (prefs.luggage === "heavy") notes.push("Drop heavy bags at your hotel first; the old-city lanes are narrow and crowded.");
  if (itinerary.days.length > 1) notes.push("Keep each day in one part of the city, as planned here, so you spend time at places, not in traffic.");
  notes.push("Opening hours can change on holidays and Fridays: check the day card before you leave.");
  return notes.slice(0, 5);
}

/**
 * The overview a good itinerary opens with: what each day covers, where,
 * and roughly how long, then the practical notes for the road.
 */
export function TripAtAGlance({ itinerary, placesById }: { itinerary: Itinerary; placesById: Map<string, Place> }) {
  const days = itinerary.days.map((day) => {
    const stops = day.slots.filter((s) => !s.skipped).map((s) => placesById.get(s.placeId)).filter((p): p is Place => !!p);
    const areas = [...new Set(stops.map((p) => (p.area ? AREA_LABEL[p.area] : null)).filter((a): a is string => !!a))];
    const minutes = stops.reduce((sum, p) => sum + p.estimatedVisitMinutes, 0);
    const meals = stops.filter((p) => p.category === "food").length;
    return { day, stops, areas, minutes, meals };
  });
  const allStops = days.flatMap((d) => d.stops);
  if (allStops.length === 0) return null;
  const notes = beforeYouGo(itinerary, allStops);

  return (
    <section id="trip-glance" aria-labelledby="trip-glance-title" className="mt-8 scroll-mt-32 rounded-3xl border border-sandstone-200/70 bg-white p-5 shadow-soft md:p-6">
      <h2 id="trip-glance-title" className="font-display text-2xl text-navy-900">
        Trip at a glance
      </h2>
      <ol className="mt-4 flex flex-col divide-y divide-sandstone-200/70">
        {days.map(({ day, stops, areas, minutes, meals }) => (
          <li key={day.dayNumber} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-3">
            <span className="w-14 shrink-0 text-xs font-bold uppercase tracking-wider text-saffron-600">Day {day.dayNumber}</span>
            <span className="min-w-0 flex-1 text-sm text-navy-900">
              <span className="font-semibold">{day.theme ?? (stops[0]?.name ? `From ${stops[0].name}` : "Your day")}</span>
              {areas.length > 0 && <span className="text-ink-soft"> · {areas.join(", ")}</span>}
            </span>
            <span className="text-xs text-ink-soft">
              {stops.length} stop{stops.length === 1 ? "" : "s"} · ~{Math.max(1, Math.round(minutes / 60))} h at places
              {meals > 0 ? ` · ${meals} meal stop${meals > 1 ? "s" : ""}` : ""}
            </span>
          </li>
        ))}
      </ol>
      <h3 className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-ink-soft/80">Before you go</h3>
      <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-sm text-ink-soft">
        {notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </section>
  );
}
