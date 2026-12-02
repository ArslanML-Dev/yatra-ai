"use client";

import { useEffect, useMemo, useState } from "react";
import type { Place } from "@/types/place";
import type { Trip } from "@/types/trip";
import { useTrip } from "@/lib/trip/use-trip";
import { runTripChecks, tripDayDate, type ProposalKind } from "@/lib/trip/auto-checks";
import { FORECAST_DAYS, fetchDailyForecast, type DayWeather } from "@/lib/weather/open-meteo";

const KIND_LABEL: Record<ProposalKind, string> = {
  closure: "Closure",
  rain: "Weather",
  meal: "Meals",
  pacing: "Pacing",
  route: "Route",
};

type WeatherState =
  | { status: "no-date" | "out-of-range" | "loading" | "unavailable" }
  | { status: "ready"; days: DayWeather[] };

// Today's date in Lucknow (IST), not UTC: between 00:00 and 05:30 IST the
// UTC date is still yesterday.
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

/** The trip's dates that fall inside Open-Meteo's 16-day forecast window. */
function forecastRange(trip: Trip): { start: string; end: string } | null {
  if (!trip.startDate) return null;
  const first = today();
  const last = tripDayDate(first, FORECAST_DAYS);
  const start = trip.startDate > first ? trip.startDate : first;
  const tripEnd = tripDayDate(trip.startDate, trip.itinerary.days.length);
  const end = tripEnd < last ? tripEnd : last;
  return start <= end ? { start, end } : null;
}

/** Automatic checks for the current trip, each with a one-tap fix. */
export function TripChecksPanel({ places }: { places: Place[] }) {
  const { trip, replaceTrip } = useTrip();
  const [weather, setWeather] = useState<WeatherState>({ status: "no-date" });
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  // Forecast for the middle of our places (the city), re-fetched when dates change.
  const center = useMemo(() => {
    const n = places.length || 1;
    return {
      lat: places.reduce((s, p) => s + p.coordinates.lat, 0) / n,
      lng: places.reduce((s, p) => s + p.coordinates.lng, 0) / n,
    };
  }, [places]);
  const range = trip ? forecastRange(trip) : null;
  const rangeKey = trip?.startDate ? (range ? `${range.start}..${range.end}` : "out-of-range") : "no-date";

  useEffect(() => {
    if (rangeKey === "no-date" || rangeKey === "out-of-range") return;
    const [start, end] = rangeKey.split("..");
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading state for a new fetch
    setWeather({ status: "loading" });
    fetchDailyForecast(center, start, end).then((days) => {
      if (!cancelled) setWeather(days ? { status: "ready", days } : { status: "unavailable" });
    });
    return () => {
      cancelled = true;
    };
  }, [rangeKey, center]);

  const weatherStatus: WeatherState["status"] =
    rangeKey === "no-date" ? "no-date" : rangeKey === "out-of-range" ? "out-of-range" : weather.status;
  const forecast = weatherStatus === "ready" && weather.status === "ready" ? weather.days : undefined;
  const proposals = useMemo(
    () => (trip ? runTripChecks({ trip, places, weather: forecast }) : []),
    [trip, places, forecast],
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
        {weatherStatus === "no-date" && "Set your start date above to also check the weather and closures. "}
        {weatherStatus === "loading" && "Checking the forecast… "}
        {weatherStatus === "unavailable" && "The weather forecast couldn't be loaded right now. "}
        {weatherStatus === "out-of-range" && "Your dates are beyond the 16-day forecast; weather will be checked closer to the trip. "}
        {weatherStatus === "ready" && "Forecast from Open-Meteo. "}
        Travel times are straight-line estimates.
      </p>

      {visible.length === 0 ? (
        <p className="mt-4 rounded-xl bg-leaf-600/10 px-4 py-3 text-sm text-navy-900">
          Nothing to fix — meals, pacing and route order look fine
          {weatherStatus === "ready" ? ", and no rain or closures clash with your plan." : "."}
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {visible.map((p) => (
            <li key={p.id} className="rounded-xl bg-sandstone-100 px-4 py-3 text-sm">
              <p className="text-caption font-medium uppercase text-saffron-600">{KIND_LABEL[p.kind]}</p>
              <p className="mt-0.5 font-medium text-navy-900">{p.title}</p>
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
