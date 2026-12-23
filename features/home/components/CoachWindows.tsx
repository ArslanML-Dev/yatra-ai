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

const arrow = "flex h-12 w-12 items-center justify-center rounded-lg bg-board-ink text-white hover:bg-[#2b3036]";

/**
 * The must-see monuments through the windows of a blue Indian Railways coach.
 * It pulls in once as you reach it, then you slide along it window by window.
 */
export function CoachWindows({ places }: { places: Place[] }) {
  const track = useRef<HTMLOListElement>(null);
  if (places.length === 0) return null;

  function slide(direction: 1 | -1) {
    const el = track.current;
    const step = el?.querySelector("li")?.getBoundingClientRect().width ?? 320;
    if (!el) return;
    // When scrolling drives the train (SiteMotion), it answers this instead.
    const driven = !el.dispatchEvent(new CustomEvent("coach:slide", { detail: direction * step, cancelable: true }));
    if (!driven) el.scrollBy({ left: direction * step, behavior: "smooth" });
  }

  return (
    <section aria-labelledby="coach-title" className="overflow-hidden pt-14 md:pt-20">
      <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-4 px-4 sm:px-6">
        <div>
          <h2 id="coach-title" className="text-[clamp(1.9rem,5vw,2.9rem)] leading-none text-navy-900">Window seats, first visit</h2>
          <p className="mt-3 max-w-xl text-lg text-ink-soft">
            {places.length} places to see first, from Nawabi halls to old gateways.{" "}
            <Link href="/explore" className="font-semibold text-saffron-600 underline underline-offset-4">See all of Lucknow</Link>
          </p>
        </div>
        <div className="hidden gap-2 md:flex">
          <button type="button" onClick={() => slide(-1)} aria-label="Previous window" className={arrow}>
            <Chevron d="M15 5l-7 7 7 7" />
          </button>
          <button type="button" onClick={() => slide(1)} aria-label="Next window" className={arrow}>
            <Chevron d="M9 5l7 7-7 7" />
          </button>
        </div>
      </div>

      <div data-coach className="mt-8">
        <div className="h-3 bg-[#8b939b]" aria-hidden="true" />
        <div className="bg-coach">
          <div className="h-2 bg-[#cfe0f5]/90" aria-hidden="true" />
          <ol ref={track} tabIndex={0} aria-label="Places to see first" className="coach-track flex snap-x snap-mandatory overflow-x-auto px-4 py-6 focus-visible:outline-offset-[-4px] sm:px-6 md:py-8">
            {places.map((place, i) => (
              <li key={place.id} className="w-[78vw] max-w-[21rem] shrink-0 snap-start scroll-ml-4 pr-4 sm:scroll-ml-6 sm:pr-6">
                <div className="group relative">
                  <Link href={`/place/${place.id}`} className="block text-white">
                    <span className="relative block aspect-[4/3] overflow-hidden rounded-[1.4rem] border-[7px] border-[#c9d0d6] bg-board-ink">
                      <PlaceImage place={place} sizes="(min-width: 640px) 336px, 78vw" priority={i === 0} tone="dark" />
                    </span>
                    <span className="mt-4 block font-display text-2xl leading-tight underline-offset-4 group-hover:underline">{place.name}</span>
                    {place.estimatedVisitMinutes > 0 && <span className="block text-base text-white/85">{formatMinutes(place.estimatedVisitMinutes)} to see it well</span>}
                  </Link>
                  <div className="absolute right-4 top-4 rounded-full bg-white">
                    <SavedToggle placeId={place.id} placeName={place.name} />
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <div className="h-2 bg-[#cfe0f5]/90" aria-hidden="true" />
        </div>
        <div className="relative h-9 bg-[#2b3036]" aria-hidden="true">
          <div className="absolute inset-x-0 bottom-0 flex justify-between px-[4vw]">
            {[0, 1, 2, 3].map((bogie) => (
              <span key={bogie} className={`flex gap-2 ${bogie > 1 ? "hidden md:flex" : ""}`}>
                <Wheel />
                <Wheel />
              </span>
            ))}
          </div>
        </div>
        <div className="platform-edge" aria-hidden="true" />
      </div>
    </section>
  );
}

/** A spoked coach wheel; it turns as the page scrolls. */
function Wheel() {
  return (
    <svg data-wheel viewBox="0 0 40 40" className="h-9 w-9" fill="none" stroke="#aab1b8">
      <circle cx="20" cy="20" r="17.5" strokeWidth="5" />
      <circle cx="20" cy="20" r="4" strokeWidth="3" />
      <path d="M20 3v13M20 24v13M3 20h13M24 20h13" strokeWidth="2.5" />
    </svg>
  );
}

function Chevron({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
