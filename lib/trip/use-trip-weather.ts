"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useMemo, useState } from "react";
import type { Place } from "@/types/place";
import type { Trip } from "@/types/trip";
import { tripDayDate } from "./auto-checks";
import {
  AIR_QUALITY_DAYS,
  FORECAST_DAYS,
  fetchDailyAqi,
  fetchDailyForecast,
  type DayAirQuality,
  type DayWeather,
} from "@/lib/weather/open-meteo";

export type WeatherStatus = "no-date" | "past" | "out-of-range" | "loading" | "unavailable" | "ready";

export interface TripConditions {
  status: WeatherStatus;
  weather?: DayWeather[];
  air?: DayAirQuality[];
}

// Today's date in Lucknow (IST), not UTC: between 00:00 and 05:30 IST the
// UTC date is still yesterday.
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

/** The trip's dates that fall inside a forecast window of `days` days. */
function windowFor(trip: Trip, days: number): { start: string; end: string } | null {
  if (!trip.startDate) return null;
  const first = today();
  const last = tripDayDate(first, days);
  const start = trip.startDate > first ? trip.startDate : first;
  const tripEnd = tripDayDate(trip.startDate, trip.itinerary.days.length);
  const end = tripEnd < last ? tripEnd : last;
  return start <= end ? { start, end } : null;
}

/** Weather (16-day) and air quality (7-day) for the trip's dates, fetched
 * once for the itinerary page and shared by the day cards and Trip check. */
export function useTripConditions(trip: Trip | null, places: Place[]): TripConditions {
  const center = useMemo(() => {
    const n = places.length || 1;
    return {
      lat: places.reduce((s, p) => s + p.coordinates.lat, 0) / n,
      lng: places.reduce((s, p) => s + p.coordinates.lng, 0) / n,
    };
  }, [places]);
  const wx = trip ? windowFor(trip, FORECAST_DAYS) : null;
  const aq = trip ? windowFor(trip, AIR_QUALITY_DAYS) : null;
  const past = Boolean(trip?.startDate) && tripDayDate(trip!.startDate!, trip!.itinerary.days.length) < today();
  const key = !trip?.startDate ? "no-date" : past ? "past" : !wx ? "out-of-range" : `${wx.start}..${wx.end}|${aq ? `${aq.start}..${aq.end}` : ""}`;
  const [state, setState] = useState<{ key: string } & TripConditions>({ key: "", status: "loading" });

  useEffect(() => {
    if (key === "no-date" || key === "past" || key === "out-of-range") return;
    const [wxRange, aqRange] = key.split("|");
    const [ws, we] = wxRange.split("..");
    let cancelled = false;
    Promise.all([
      fetchDailyForecast(center, ws, we),
      aqRange ? fetchDailyAqi(center, ...(aqRange.split("..") as [string, string])) : Promise.resolve(null),
    ]).then(([weather, air]) => {
      if (cancelled) return;
      setState({ key, status: weather ? "ready" : "unavailable", weather: weather ?? undefined, air: air ?? undefined });
    });
    return () => {
      cancelled = true;
    };
  }, [key, center]);

  if (key === "no-date" || key === "past" || key === "out-of-range") return { status: key };
  return state.key === key ? state : { status: "loading" };
}
