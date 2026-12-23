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
import { SCALLOPED_ARCH } from "../lucknow-shapes";

const arrow = "flex h-12 w-12 items-center justify-center rounded-full border border-sandstone-300 text-navy-900 hover:bg-sandstone-100";

/** The must-see monuments, each through a scalloped Imambara arch. Swipe, or use the arrows. */
export function ArchWindows({ places }: { places: Place[] }) {
  const track = useRef<HTMLOListElement>(null);
  if (places.length === 0) return null;

  function slide(direction: 1 | -1) {
    const el = track.current;
    el?.scrollBy({ left: direction * (el.querySelector("li")?.getBoundingClientRect().width ?? 320), behavior: "smooth" });
  }

  return (
    <section aria-labelledby="arches-title" className="overflow-hidden pt-16 md:pt-24">
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <clipPath id="scalloped-arch" clipPathUnits="objectBoundingBox">
          <path d={SCALLOPED_ARCH} />
        </clipPath>
      </svg>
      <div className="mx-auto flex max-w-7xl items-end justify-between gap-4 px-4 sm:px-6">
        <div>
          <h2 id="arches-title" className="home-title">See these first</h2>
          <p className="mt-3 max-w-xl text-lg text-ink-soft">
            {places.length} places from the time of the Nawabs.{" "}
            <Link href="/explore" className="font-semibold text-saffron-600 underline underline-offset-4">See all of Lucknow</Link>
          </p>
        </div>
        <div className="hidden gap-2 md:flex">
          <button type="button" onClick={() => slide(-1)} aria-label="Previous place" className={arrow}><Chevron d="M15 5l-7 7 7 7" /></button>
          <button type="button" onClick={() => slide(1)} aria-label="Next place" className={arrow}><Chevron d="M9 5l7 7-7 7" /></button>
        </div>
      </div>
      <ol ref={track} tabIndex={0} aria-label="Places to see first" className="arch-track mt-8 flex snap-x snap-mandatory overflow-x-auto pb-2 focus-visible:outline-offset-[-4px]">
        {places.map((place, i) => (
          <li key={place.id} className="w-[74vw] max-w-[23rem] shrink-0 snap-start pr-4 sm:pr-7">
            <div className="group relative">
              <Link href={`/place/${place.id}`} className="block">
                <span className="relative block aspect-[3/4] overflow-hidden bg-dusk [clip-path:url(#scalloped-arch)]">
                  <PlaceImage place={place} sizes="(min-width: 640px) 368px, 74vw" priority={i === 0} tone="dark" />
                </span>
                <span className="mt-4 block font-display text-2xl leading-tight text-navy-900 underline-offset-4 group-hover:underline">{place.name}</span>
                {place.estimatedVisitMinutes > 0 && <span className="block text-base text-ink-soft">{formatMinutes(place.estimatedVisitMinutes)} to see it well</span>}
              </Link>
              <div className="absolute right-3 top-[calc(100%-9.5rem)] rounded-full bg-white">
                <SavedToggle placeId={place.id} placeName={place.name} />
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Chevron({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
