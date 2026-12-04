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

// --- Labels and air quality ---------------------------------------------

// WMO weather interpretation codes, as documented by Open-Meteo.
const WMO_LABELS: [number[], string][] = [
  [[0], "Clear sky"],
  [[1], "Mainly clear"],
  [[2], "Partly cloudy"],
  [[3], "Overcast"],
  [[45, 48], "Fog"],
  [[51, 53, 55, 56, 57], "Drizzle"],
  [[61, 63, 65, 66, 67], "Rain"],
  [[71, 73, 75, 77], "Snow"],
  [[80, 81, 82], "Rain showers"],
  [[85, 86], "Snow showers"],
  [[95, 96, 99], "Thunderstorm"],
];

export function weatherLabel(code: number | undefined): string | undefined {
  if (code === undefined) return undefined;
  return WMO_LABELS.find(([codes]) => codes.includes(code))?.[1];
}

export interface DayAirQuality {
  date: string;
  /** Worst hour of the day, US AQI. */
  maxAqi: number;
}

/** Open-Meteo air-quality hourly us_aqi -> worst hour per day. */
export function parseDailyAqi(body: unknown): DayAirQuality[] {
  const hourly = (body as { hourly?: { time?: string[]; us_aqi?: (number | null)[] } })?.hourly;
  if (!Array.isArray(hourly?.time) || !Array.isArray(hourly?.us_aqi)) return [];
  const worst = new Map<string, number>();
  hourly.time.forEach((t, i) => {
    const aqi = num(hourly.us_aqi![i]);
    if (aqi === undefined) return;
    const date = t.slice(0, 10);
    worst.set(date, Math.max(worst.get(date) ?? 0, aqi));
  });
  return [...worst].map(([date, maxAqi]) => ({ date, maxAqi }));
}

/** US EPA AQI categories. */
export function aqiBand(aqi: number): string {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy for sensitive groups";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very unhealthy";
  return "Hazardous";
}

/** Air-quality forecast reaches ~7 days ahead. */
export const AIR_QUALITY_DAYS = 7;
const AQ_ENDPOINT = "https://air-quality-api.open-meteo.com/v1/air-quality";

/** Worst hourly US AQI per day for [startDate, endDate]; null on failure. */
export async function fetchDailyAqi(at: Coordinates, startDate: string, endDate: string): Promise<DayAirQuality[] | null> {
  const params = new URLSearchParams({
    latitude: at.lat.toFixed(4),
    longitude: at.lng.toFixed(4),
    hourly: "us_aqi",
    timezone: "Asia/Kolkata",
    start_date: startDate,
    end_date: endDate,
  });
  try {
    const res = await fetch(`${AQ_ENDPOINT}?${params}`, { signal: AbortSignal.timeout(10_000) });
    return res.ok ? parseDailyAqi(await res.json()) : null;
  } catch {
    return null;
  }
}
