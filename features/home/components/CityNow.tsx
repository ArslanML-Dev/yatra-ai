"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";
import { WidePhoto } from "@/components/ui/WidePhoto";
import { verseForHour } from "@/lib/data/lucknow-verses";
import { WIDE_PHOTOS } from "@/lib/data/wide-photos";
import { useLucknowHour } from "@/lib/hooks/use-lucknow-hour";

/** Lucknow at this hour: one photo across the whole screen, one sentence, and where to go now. */
export function CityNow() {
  const { verse, link, photo } = verseForHour(useLucknowHour());
  return (
    <section aria-label="Lucknow at this hour" className="city-now">
      <div className="absolute inset-0" data-parallax>
        <WidePhoto key={photo} name={photo} />
      </div>
      <div className="city-now-words">
        <p className="font-display text-[clamp(2rem,4.6vw,3.75rem)] leading-[1.12]">{verse.join(" ")}</p>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
          <Link href={link.href} className="line-link">{link.label}</Link>
          <p className="text-base text-[#fff]/85">{WIDE_PHOTOS[photo].place}</p>
        </div>
      </div>
    </section>
  );
}
