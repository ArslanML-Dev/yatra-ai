import { test } from "node:test";
import assert from "node:assert/strict";
import { aqiBand, parseDailyAqi, weatherLabel } from "@/lib/weather/open-meteo";
import { closureOn } from "@/features/itinerary/trip/closures";
import { allLucknowPlaces } from "@/lib/data";

test("weatherLabel names WMO weather codes", () => {
  assert.equal(weatherLabel(0), "Clear sky");
  assert.equal(weatherLabel(3), "Overcast");
  assert.equal(weatherLabel(63), "Rain");
  assert.equal(weatherLabel(95), "Thunderstorm");
  assert.equal(weatherLabel(undefined), undefined);
});

test("parseDailyAqi keeps the worst hour of each day", () => {
  const body = {
    hourly: {
      time: ["2026-12-07T00:00", "2026-12-07T13:00", "2026-12-08T09:00", "2026-12-08T10:00"],
      us_aqi: [90, 160, null, 120],
    },
  };
  assert.deepEqual(parseDailyAqi(body), [
    { date: "2026-12-07", maxAqi: 160 },
    { date: "2026-12-08", maxAqi: 120 },
  ]);
});

test("aqiBand uses the US EPA bands", () => {
  assert.equal(aqiBand(42), "Good");
  assert.equal(aqiBand(100), "Moderate");
  assert.equal(aqiBand(101), "Unhealthy for sensitive groups");
  assert.equal(aqiBand(180), "Unhealthy");
  assert.equal(aqiBand(250), "Very unhealthy");
  assert.equal(aqiBand(420), "Hazardous");
});

test("closureOn tells an official closing day from a reported one", () => {
  const byId = (id: string) => allLucknowPlaces.find((p) => p.id === id)!;
  assert.equal(closureOn(byId("bara-imambara"), "2026-12-07"), "closed"); // a Monday
  assert.equal(closureOn(byId("bara-imambara"), "2026-12-08"), null);
  assert.equal(closureOn(byId("aminabad-market"), "2026-12-10"), "reported"); // a Thursday
});
