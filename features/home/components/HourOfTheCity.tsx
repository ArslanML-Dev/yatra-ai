"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { verseForHour } from "@/lib/data/lucknow-verses";
import { Verse } from "@/components/verse/Verse";

const EVENING = 17;
const hourInLucknow = () => Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(new Date()));
/** Checks again every minute, so a tab left open moves on with the day. */
const everyMinute = (changed: () => void) => {
  const timer = setInterval(changed, 60_000);
  return () => clearInterval(timer);
};

/** A couplet for this hour in Lucknow, and the one kind of place that suits it. */
export function HourOfTheCity() {
  const hour = useSyncExternalStore(everyMinute, hourInLucknow, () => EVENING);
  const { verse, link } = verseForHour(hour);
  return (
    <section aria-label="Lucknow at this hour" className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 md:pt-24">
      <Verse verse={verse} />
      <p className="mt-2 text-right">
        <Link href={link.href} className="inline-flex min-h-11 items-center text-lg font-semibold text-saffron-600 underline underline-offset-4">{link.label}</Link>
      </p>
    </section>
  );
}
