"use client";

import { useState } from "react";
import Image from "next/image";
import type { Place, PlaceCategory } from "@/types/place";

/**
 * One category-icon set, used everywhere a place image can fail or be
 * missing — hand-authored inline (no icon-library dependency), 24x24,
 * stroke-based to match a single consistent visual language.
 */
const CATEGORY_ICON: Record<PlaceCategory, React.ReactNode> = {
  heritage: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 21V10.5L12 4l8 6.5V21" />
      <path d="M9 21v-6a3 3 0 0 1 6 0v6" />
      <path d="M4 21h16" />
    </svg>
  ),
  food: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 3v7a2 2 0 0 0 2 2v9" />
      <path d="M7 3v5M11 3v5" />
      <path d="M17 3c-1.5 0-3 1.5-3 4s1.5 4 3 4v10" />
    </svg>
  ),
  shopping: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8h12l-1 12a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1L6 8Z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </svg>
  ),
  parks: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3 6 12h3l-4 6h5" />
      <path d="M12 8l5 8h-3l3.5 5H9" />
      <path d="M12 21v-4" />
    </svg>
  ),
  riverfront_evening: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 5a3 3 0 1 1-3 3" />
      <path d="M3 15q2-2 4 0t4 0 4 0 4 0" />
      <path d="M3 19q2-2 4 0t4 0 4 0 4 0" />
    </svg>
  ),
  culture: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 21V7l6-4 6 4v14" />
      <path d="M9 21v-5h4v5M9 10h.01M13 10h.01M9 14h.01M13 14h.01" />
    </svg>
  ),
  transport: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="5" width="16" height="11" rx="2" />
      <path d="M4 12h16M8 16v2M16 16v2" />
      <circle cx="8" cy="19" r="0.5" fill="currentColor" />
      <circle cx="16" cy="19" r="0.5" fill="currentColor" />
    </svg>
  ),
};

/** Ground colour of the tile shown when a place has no photo of its own.
 * An honest tile beats a photo of somewhere else. */
const CATEGORY_GROUND: Record<PlaceCategory, string> = {
  heritage: "bg-[#8a4a1a]",
  food: "bg-[#8f3f1a]",
  shopping: "bg-[#6d2f63]",
  parks: "bg-[#25603f]",
  riverfront_evening: "bg-[#24407a]",
  culture: "bg-[#33447d]",
  transport: "bg-[#3e4c59]",
};

interface PlaceImageProps {
  place: Place;
  sizes: string;
  priority?: boolean;
  className?: string;
  /** "sm" for compact list/slot thumbnails, "lg" for hero/card imagery. */
  iconSize?: "sm" | "lg";
  /** "light" (default) for white/sandstone card surfaces, "dark" for a
   * photographic hero band expecting light overlay text. */
  tone?: "light" | "dark";
}

/**
 * The single place-image renderer, used everywhere a place photo can
 * appear. Empty `images[]` and a failed load are the same case — both
 * land on the same category-tinted icon fallback, never a broken-image
 * glyph or blank box.
 */
export function PlaceImage({ place, sizes, priority, className, iconSize = "lg", tone = "light" }: PlaceImageProps) {
  // 0 = first choice (resized thumbnail), 1 = full-size original, 2 = give up.
  const [attempt, setAttempt] = useState(0);
  const image = place.images[0];
  const src = image ? (attempt === 0 ? image.url : attempt === 1 ? originalOf(image.url) : undefined) : undefined;

  if (image && src) {
    return (
      <>
        <Image
          key={src}
          src={src}
          alt={image.alt}
          fill
          unoptimized
          priority={priority}
          sizes={sizes}
          className={`object-cover ${className ?? ""}`}
          onError={() => setAttempt((a) => (a === 0 && originalOf(image.url) !== image.url ? 1 : 2))}
        />
        {image.dishOnly && iconSize === "lg" && (
          <span className="absolute bottom-2 left-2 rounded-md bg-navy-950/75 px-2 py-0.5 text-xs text-ivory">Photo of the dish</span>
        )}
      </>
    );
  }

  return (
    <div
      className={`absolute inset-0 flex justify-center overflow-hidden text-white/90 ${CATEGORY_GROUND[place.category]} ${tone === "dark" ? "items-start pt-6 brightness-75" : "items-center"}`}
    >
      <div className="bg-jaali-light pointer-events-none absolute inset-0 opacity-25" aria-hidden="true" />
      {iconSize === "sm" ? (
        <span className="relative h-6 w-6">{CATEGORY_ICON[place.category]}</span>
      ) : (
        <span className="relative h-12 w-12">{CATEGORY_ICON[place.category]}</span>
      )}
    </div>
  );
}

/** Wikimedia thumbnail URL → the original file URL, used as a second try
 * when a resized thumbnail is unavailable. Other URLs are returned as is. */
export function originalOf(url: string): string {
  const m = url.match(/^https:\/\/(?:thumb|upload)\.wikimedia\.org\/wikipedia\/commons\/thumb\/(.\/..\/[^/]+)\/[^/]+$/);
  return m ? `https://upload.wikimedia.org/wikipedia/commons/${m[1]}` : url;
}
