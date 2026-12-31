// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import Link from "next/link";
import { festivalDates, festivalsSoon, todayInIndia } from "@/lib/data/festivals";

/** The next few festivals, on the home page. */
export function FestivalStrip() {
  const next = festivalsSoon(todayInIndia(), 366).slice(0, 4);
  if (!next.length) return null;
  return (
    <section aria-labelledby="festivals-title" className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
      <h2 id="festivals-title" className="home-title">What is coming up</h2>
      <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
        {next.map((f) => (
          <li key={f.name} className="border-t-2 border-navy-900 pt-4">
            <p className="font-semibold text-saffron-600">{festivalDates(f)}</p>
            <h3 className="mt-1 text-2xl leading-tight text-navy-900">{f.name}</h3>
            <p className="mt-1 text-ink-soft">{f.place}</p>
            <p className="mt-2 text-lg leading-snug text-ink">{f.text}</p>
          </li>
        ))}
      </ul>
      <Link href="/festivals" className="mt-4 inline-flex min-h-11 items-center text-lg font-semibold text-saffron-600 underline underline-offset-4">See all twelve months</Link>
    </section>
  );
}
