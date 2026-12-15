import { test } from "node:test";
import assert from "node:assert/strict";
import { isRainy, parseDailyForecast } from "@/lib/weather/open-meteo";

// Shape of a real Open-Meteo /v1/forecast daily response (values made up).
const body = {
  daily: {
    time: ["2026-12-05", "2026-12-06", "2026-12-07"],
    weather_code: [3, 63, 1],
    precipitation_probability_max: [10, 85, null],
    precipitation_sum: [0, 12.4, 6.1],
    temperature_2m_max: [24.1, 21.0, 23.5],
    temperature_2m_min: [11.2, 13.4, 10.9],
  },
};

test("parseDailyForecast aligns the daily arrays by date", () => {
  const days = parseDailyForecast(body);
  assert.equal(days.length, 3);
  assert.deepEqual(days[1], { date: "2026-12-06", weatherCode: 63, rainChance: 85, rainMm: 12.4, tempMax: 21, tempMin: 13.4 });
});

test("parseDailyForecast turns nulls into undefined", () => {
  assert.equal(parseDailyForecast(body)[2].rainChance, undefined);
});

test("parseDailyForecast returns [] for a body without daily data", () => {
  assert.deepEqual(parseDailyForecast({ error: true }), []);
});

test("a day is rainy by probability or by amount", () => {
  const [dry, wet, wetByAmount] = parseDailyForecast(body);
  assert.equal(isRainy(dry), false);
  assert.equal(isRainy(wet), true);
  assert.equal(isRainy(wetByAmount), true);
});
