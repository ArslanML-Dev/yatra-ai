import type { DayAirQuality, DayWeather } from "@/lib/weather/open-meteo";
import { aqiBand, weatherLabel } from "@/lib/weather/open-meteo";

/** One line of weather + air quality for a trip day (Open-Meteo). */
export function DayConditions({ weather, air }: { weather?: DayWeather; air?: DayAirQuality }) {
  if (!weather && !air) return null;
  const parts: string[] = [];
  if (weather) {
    const label = weatherLabel(weather.weatherCode);
    if (label) parts.push(label);
    if (weather.tempMin !== undefined && weather.tempMax !== undefined) {
      parts.push(`${Math.round(weather.tempMin)}–${Math.round(weather.tempMax)}°C`);
    }
    if (weather.rainChance !== undefined) parts.push(`${weather.rainChance}% rain`);
  }
  const unhealthy = air !== undefined && air.maxAqi > 100;
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-body-sm text-ink-soft">
      {parts.length > 0 && <span>{parts.join(" · ")}</span>}
      {air && (
        <span className={unhealthy ? "font-medium text-saffron-600" : undefined}>
          Air quality: AQI up to {Math.round(air.maxAqi)} ({aqiBand(air.maxAqi)})
          {unhealthy ? " — consider a mask outdoors" : ""}
        </span>
      )}
      <span className="text-xs text-ink-soft">Forecast: Open-Meteo</span>
    </p>
  );
}
