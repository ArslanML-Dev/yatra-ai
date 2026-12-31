"use client";

import { useSyncExternalStore } from "react";
import type { Place } from "@/types/place";
import { Icon } from "@/components/ui/Icon";
import { indiaNow, NOT_CONFIRMED, statusNow } from "@/lib/places/hours";

const everyMinute = (tick: () => void) => {
  const timer = setInterval(tick, 60_000);
  return () => clearInterval(timer);
};
const minuteNow = () => Math.floor(Date.now() / 60_000);

/** Open or shut right now, by the clock in India. Empty until the browser takes over. */
function OpenNow({ place }: { place: Place }) {
  const minute = useSyncExternalStore(everyMinute, minuteNow, () => null);
  const now = minute === null ? null : statusNow(place, indiaNow(new Date(minute * 60_000)));
  if (!now) return null;
  return <p className={`text-base font-semibold ${now.open ? "text-green-800" : "text-red-700"}`}>{now.text}</p>;
}

const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** When a place can be visited, who says so, and plain words when nobody could confirm it. */
export function OpeningTimes({ place }: { place: Place }) {
  if (place.category === "transport") return null;
  const h = place.openingHours;
  return (
    <section aria-labelledby="hours-title" className="mt-5 max-w-2xl border-l-4 border-saffron-600 pl-4">
      <h2 id="hours-title" className="flex items-center gap-2 text-base font-semibold text-ink-soft">
        <Icon name="clock" /> Opening hours
      </h2>
      {h ? (
        <>
          <p className="mt-1 text-xl font-semibold leading-snug text-navy-900">{h.weekdayText.join(". ")}</p>
          <OpenNow place={place} />
          {h.note && <p className="mt-1 text-base text-ink-soft">{h.note}</p>}
          <p className="mt-1 text-sm text-ink-soft">
            {h.status === "official" ? "Official source" : "Not official"}:{" "}
            <a href={h.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{h.source}</a>, read on {day(h.checkedOn)}. Festivals can change it.
          </p>
        </>
      ) : (
        <>
          <p className="mt-1 text-xl font-semibold leading-snug text-navy-900">{NOT_CONFIRMED}</p>
          <p className="mt-1 text-base text-ink-soft">We found no source we trust for this place, so we won&rsquo;t guess. Call or ask someone nearby before you travel for it.</p>
        </>
      )}
    </section>
  );
}
