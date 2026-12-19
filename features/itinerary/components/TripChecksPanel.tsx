"use client";

import { useMemo, useState } from "react";
import type { Place } from "@/types/place";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { runTripChecks, type ProposalKind } from "@/features/itinerary/trip/auto-checks";
import type { TripConditions } from "@/features/itinerary/trip/use-trip-weather";

const KIND_LABEL: Record<ProposalKind, string> = {
  closure: "Closure",
  rain: "Weather",
  air: "😷 Air quality",
  heat: "🌡️ Temperature",
  meal: "Meals",
  pacing: "Pacing",
  route: "Route",
};

/** Automatic checks for the current trip. Nothing changes on its own:
 * each change is a suggestion to accept or dismiss; advice is "Got it".
 * Weather comes from the page (useTripConditions), shared with the day cards. */
export function TripChecksPanel({ places, conditions }: { places: Place[]; conditions: TripConditions }) {
  const { trip, replaceTrip } = useTrip();
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const status = conditions.status;
  const forecast = status === "ready" ? conditions.weather : undefined;
  const air = status === "ready" ? conditions.air : undefined;
  const proposals = useMemo(
    () => (trip ? runTripChecks({ trip, places, weather: forecast, air }) : []),
    [trip, places, forecast, air],
  );

  if (!trip) return null;
  const visible = proposals.filter((p) => !dismissed.has(p.id));
  const dismiss = (id: string) => setDismissed((prev) => new Set(prev).add(id));

  return (
    <section className="rounded-card border border-sandstone-200/70 bg-white p-6 shadow-soft" aria-labelledby="trip-check-heading">
      <h2 id="trip-check-heading" className="text-h4 font-display text-navy-900">
        Trip check
      </h2>
      <p className="mt-1 text-body-sm text-ink-soft">
        {status === "no-date" && "Set your start date above to also check the weather and closures. "}
        {status === "loading" && "Checking the forecast… "}
        {status === "unavailable" && "The weather forecast couldn't be loaded right now. "}
        {status === "out-of-range" && "Your dates are beyond the 16-day forecast; weather will be checked closer to the trip. "}
        {status === "past" && "Your trip dates are in the past, so weather isn't checked. "}
        {status === "ready" && "Forecast from Open-Meteo. "}
        These checks use straight-line travel estimates; each stop shows road times where available.
      </p>

      {visible.length === 0 ? (
        <p className="mt-4 rounded-xl bg-leaf-600/10 px-4 py-3 text-sm text-navy-900">
          Nothing to fix — meals, pacing and route order look fine
          {status === "ready" ? ", and no rain or closures clash with your plan." : "."}
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {visible.map((p) => (
            <li key={p.id} className="rounded-xl bg-sandstone-100 px-4 py-3 text-sm">
              <p className="text-caption font-medium uppercase text-saffron-600">{KIND_LABEL[p.kind]}</p>
              <p className="mt-0.5 font-medium text-navy-900">{p.title}</p>
              {p.trip && <p className="text-xs text-ink-soft">Suggested change. Your plan stays as is unless you accept.</p>}
              <ul className="mt-1.5 flex flex-col gap-0.5 text-ink-soft">
                {p.changes.map((change) => (
                  <li key={change}>• {change}</li>
                ))}
              </ul>
              <div className="mt-3 flex gap-2">
                {p.trip && (
                  <button
                    type="button"
                    onClick={() => replaceTrip(p.trip!)}
                    className="rounded-full bg-navy-900 px-4 py-1.5 text-xs font-medium text-ivory transition-colors hover:bg-navy-800"
                  >
                    Accept
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => dismiss(p.id)}
                  className="rounded-full border border-navy-900/20 px-4 py-1.5 text-xs font-medium text-navy-900 transition-colors hover:bg-white"
                >
                  {p.trip ? "Dismiss" : "Got it"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
