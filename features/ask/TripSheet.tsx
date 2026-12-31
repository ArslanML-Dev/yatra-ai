// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import Link from "next/link";
import { WalkDayButton } from "@/features/walk/WalkDayButton";
import { LEVEL_NOTE, rupees, type BotTrip } from "@/lib/bot/trip";

/** A trip, day by day: the time on the left, the stop and what it costs on the right. */
export function TripSheet({ trip }: { trip: BotTrip }) {
  return (
    <article>
      <h2 className="break-words text-[clamp(1.9rem,6vw,3rem)] leading-[1.05] text-navy-900">{trip.title}</h2>
      <p className="mt-2 text-lg text-ink">About {rupees(trip.total)} for one person, without stay and long travel.</p>
      {LEVEL_NOTE[trip.level] && <p className="mt-4 border-l-4 border-board pl-4 text-lg text-ink">{LEVEL_NOTE[trip.level]}</p>}
      {trip.days.map((d) => (
        <section key={d.day} aria-label={`Day ${d.day}`} className="mt-10">
          <h3 className="border-b-2 border-navy-900 pb-2 text-2xl leading-tight text-navy-900">Day {d.day}, {d.city}: {d.theme}</h3>
          <WalkDayButton pack={{ title: `${trip.title}, day ${d.day}`, stops: d.stops.map((s) => ({ name: s.name, time: s.time, note: s.tip || s.why, lat: s.lat, lng: s.lng })) }}>Walk this day</WalkDayButton>
          <ol className="divide-y divide-sandstone-200">
            {d.stops.map((s, i) => (
              <li key={i} className="grid grid-cols-[4.25rem_1fr] gap-x-3 py-5">
                <time className="pt-0.5 text-lg font-semibold tabular-nums text-saffron-600">{s.time}</time>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <h4 className="break-words text-xl leading-snug text-navy-900">{s.href ? <Link href={s.href} className="underline underline-offset-4">{s.name}</Link> : s.name}</h4>
                    <span className="font-semibold tabular-nums text-navy-900">{rupees(s.cost)}</span>
                  </div>
                  <p className="mt-1 text-lg leading-snug text-ink">{s.why}</p>
                  <p className="mt-1 text-ink-soft">
                    {[s.travelMin > 0 && `${s.travelMin} min from the last stop`, s.hours, !s.href && "Suggested by AI, check locally"].filter(Boolean).join(". ")}
                  </p>
                  {s.tip && <p className="mt-1 text-ink-soft">{s.tip}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
      {(trip.season || trip.tips.length > 0) && (
        <section aria-label="Before you go" className="mt-8">
          <h3 className="text-2xl text-navy-900">Before you go</h3>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-lg text-ink">
            {[trip.season, ...trip.tips].filter(Boolean).map((t) => <li key={t}>{t}</li>)}
          </ul>
        </section>
      )}
      <p className="mt-6 text-ink-soft">Prices, times and hours are estimates. Ask before you pay.</p>
    </article>
  );
}
