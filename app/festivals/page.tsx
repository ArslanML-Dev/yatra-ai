// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/brand/PageHead";
import { readFounderList } from "@/lib/db/founder-db";
import { FESTIVALS, festivalDates } from "@/lib/data/festivals";
import { FestivalIdea } from "@/features/festivals/FestivalIdea";

export const metadata: Metadata = {
  title: "Festivals of 2027 — Yatranama",
  description: "Twelve months of festivals and fairs, from Bada Mangal in Lucknow to Dev Deepawali in Varanasi, with dates for 2027.",
};

const MONTHS = Array.from({ length: 12 }, (_, i) => ({
  name: new Date(Date.UTC(2027, i, 1)).toLocaleDateString("en-IN", { month: "long", timeZone: "UTC" }),
  list: FESTIVALS.filter((f) => Number(f.from.slice(5, 7)) === i + 1),
}));

export default async function FestivalsPage() {
  const { ready } = await readFounderList();
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <PageHead title="Festivals of 2027" hi="साल भर के मेले और त्योहार">Go when a town is most itself. Dates marked “may move” depend on the moon or the organisers.</PageHead>
      {MONTHS.map((m) => (
        <section key={m.name} aria-labelledby={m.name} className="mt-10 gap-8 border-t-2 border-navy-900 pt-4 md:grid md:grid-cols-[10rem_1fr]">
          <h2 id={m.name} className="text-3xl text-navy-900">{m.name}</h2>
          <ul className="divide-y divide-sandstone-200">
            {m.list.map((f) => (
              <li key={f.name} className="py-4 first:pt-1">
                <h3 className="text-2xl leading-tight text-navy-900">{f.name}</h3>
                <p className="mt-1 font-semibold text-saffron-600">{festivalDates(f)}{f.moves && !f.when ? ", may move" : ""}. {f.place}</p>
                <p className="mt-1 max-w-2xl text-lg leading-snug text-ink">{f.text}</p>
                <Link href={`/ask?q=${encodeURIComponent(`2 days in ${f.place} for ${f.name}`)}`} className="inline-flex min-h-11 items-center font-semibold text-navy-900 underline underline-offset-4">Plan a trip for it</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {ready && <section aria-labelledby="idea" className="mt-14 border-t-2 border-navy-900 pt-4">
        <h2 id="idea" className="text-3xl text-navy-900">Is yours missing?</h2>
        <p className="mt-1 text-lg text-ink-soft">Small village fairs are welcome most of all.</p>
        <FestivalIdea />
      </section>}
    </div>
  );
}
