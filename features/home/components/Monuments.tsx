"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";
import { useRef } from "react";
import type { Place } from "@/types/place";
import { formatMinutes } from "@/lib/utils/format";
import { PlaceImage } from "@/features/places/components/PlaceImage";
import { SavedToggle } from "@/features/places/components/SavedToggle";

const arrow = "flex h-12 w-12 items-center justify-center border border-sandstone-300 text-navy-900 hover:bg-sandstone-100";

/** The must-see monuments, side by side. Swipe, or use the arrows. */
export function Monuments({ places }: { places: Place[] }) {
  const track = useRef<HTMLOListElement>(null);
  if (places.length === 0) return null;

  function slide(direction: 1 | -1) {
    const el = track.current;
    el?.scrollBy({ left: direction * (el.querySelector("li")?.getBoundingClientRect().width ?? 320), behavior: "smooth" });
  }

  return (
    <section aria-labelledby="monuments-title" className="overflow-hidden py-20 md:py-32">
      <div className="mx-auto flex max-w-7xl items-end justify-between gap-6 px-4 sm:px-6">
        <div>
          <h2 id="monuments-title" className="home-title">The city of the Nawabs</h2>
          <p className="mt-4 max-w-xl text-lg text-ink-soft">
            Lucknow was the capital of the Nawabs, the rulers of Awadh, from 1775 to 1856. Begin with these {places.length} places.
          </p>
        </div>
        <div className="hidden gap-2 md:flex">
          <button type="button" onClick={() => slide(-1)} aria-label="Previous place" className={arrow}><Chevron d="M15 5l-7 7 7 7" /></button>
          <button type="button" onClick={() => slide(1)} aria-label="Next place" className={arrow}><Chevron d="M9 5l7 7-7 7" /></button>
        </div>
      </div>
      <ol ref={track} tabIndex={0} aria-label="Places to see first" className="rail mt-10 flex snap-x snap-mandatory overflow-x-auto pb-2 focus-visible:outline-offset-[-4px] md:mt-14">
        {places.map((place, i) => (
          <li key={place.id} className="w-[80vw] max-w-[27rem] shrink-0 snap-start pr-4 sm:pr-6">
            <div className="group relative">
              <Link href={`/place/${place.id}`} className="block">
                <span className="relative block aspect-[4/5] overflow-hidden bg-dusk">
                  <PlaceImage place={place} sizes="(min-width: 640px) 432px, 80vw" priority={i === 0} tone="dark" className="slow-zoom" />
                </span>
                <span className="mt-5 block font-display text-[1.65rem] leading-tight text-navy-900">{place.name}</span>
                {place.estimatedVisitMinutes > 0 && <span className="mt-1 block text-base text-ink-soft">Allow {formatMinutes(place.estimatedVisitMinutes)}</span>}
              </Link>
              <div className="absolute right-3 top-3 rounded-full bg-white">
                <SavedToggle placeId={place.id} placeName={place.name} />
              </div>
            </div>
          </li>
        ))}
      </ol>
      <div className="mx-auto mt-10 max-w-7xl px-4 sm:px-6">
        <Link href="/explore/heritage" className="line-link">See every monument</Link>
      </div>
    </section>
  );
}

function Chevron({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
