// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";

/** One day of Open-Meteo's daily forecast. Missing values stay undefined. */
export interface DayWeather {
  date: string;
  weatherCode?: number;
  rainChance?: number;
  rainMm?: number;
  tempMax?: number;
  tempMin?: number;
}

// Labelled heuristic: a day counts as rainy at a ≥60% chance or ≥5 mm.
const RAIN_CHANCE_THRESHOLD = 60;
const RAIN_MM_THRESHOLD = 5;
/** Open-Meteo forecasts at most 16 days ahead. */
export const FORECAST_DAYS = 16;
const ENDPOINT = "https://api.open-meteo.com/v1/forecast";
const DAILY_VARS = "weather_code,precipitation_probability_max,precipitation_sum,temperature_2m_max,temperature_2m_min";

type DailyBody = { daily?: Record<string, (number | string | null)[] | undefined> };

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

export function parseDailyForecast(body: unknown): DayWeather[] {
  const daily = (body as DailyBody)?.daily;
  if (!daily || !Array.isArray(daily.time)) return [];
  return daily.time.map((date, i) => ({
    date: String(date),
    weatherCode: num(daily.weather_code?.[i]),
    rainChance: num(daily.precipitation_probability_max?.[i]),
    rainMm: num(daily.precipitation_sum?.[i]),
    tempMax: num(daily.temperature_2m_max?.[i]),
    tempMin: num(daily.temperature_2m_min?.[i]),
  }));
}

export function isRainy(day: DayWeather): boolean {
  return (day.rainChance ?? 0) >= RAIN_CHANCE_THRESHOLD || (day.rainMm ?? 0) >= RAIN_MM_THRESHOLD;
}

/** Daily forecast for [startDate, endDate] (YYYY-MM-DD); null on any failure. */
export async function fetchDailyForecast(at: Coordinates, startDate: string, endDate: string): Promise<DayWeather[] | null> {
  const params = new URLSearchParams({
    latitude: at.lat.toFixed(4),
    longitude: at.lng.toFixed(4),
    daily: DAILY_VARS,
    timezone: "Asia/Kolkata",
    start_date: startDate,
    end_date: endDate,
  });
  try {
    const res = await fetch(`${ENDPOINT}?${params}`, { signal: AbortSignal.timeout(10_000) });
    return res.ok ? parseDailyForecast(await res.json()) : null;
  } catch {
    return null;
  }
}
