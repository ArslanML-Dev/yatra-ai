"use client";

import { useState } from "react";
import Image from "next/image";
import type { Place, PlaceCategory } from "@/types/place";
import { illustrativePhoto } from "@/lib/images/illustrative";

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

/** Soft, category-tinted ground for the icon on a light (card/thumbnail)
 * surface — reuses the app's existing palette so a fallback never looks
 * like a foreign/decorative element. */
/** A category-coloured gradient used when a place has no photo (or the
 * photo fails), so a missing image still reads as a designed tile. */
const CATEGORY_GRADIENT: Record<PlaceCategory, string> = {
  heritage: "from-[#7a3b12] via-[#b5651d] to-[#e8a849]",
  food: "from-[#5b2a0e] via-[#a4471b] to-[#e07a3a]",
  shopping: "from-[#4a1d4f] via-[#8a3b7a] to-[#d27aa8]",
  parks: "from-[#123d2a] via-[#2f7a4f] to-[#7cc08a]",
  riverfront_evening: "from-[#0d1b3d] via-[#24407a] to-[#e3925a]",
  culture: "from-[#1b2447] via-[#3b4f8f] to-[#8aa3e0]",
  transport: "from-[#1f2933] via-[#3e4c59] to-[#9aa5b1]",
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
  // No photo of its own: a photo of the same kind of place, marked "Illustrative".
  const stand = place.images[0] ? null : illustrativePhoto(place.subcategory ?? place.category);
  const image = place.images[0] ?? (stand ? { url: stand.url, alt: `Illustrative photo for ${place.name}` } : undefined);
  const src = image ? (attempt === 0 ? image.url : attempt === 1 ? originalOf(image.url) : undefined) : undefined;

  if (image && src) {
    if (stand) {
      return (
        <>
          <Image key={src} src={src} alt={image.alt} fill unoptimized priority={priority} sizes={sizes} className={`object-cover ${className ?? ""}`} onError={() => setAttempt(2)} />
          {iconSize === "lg" && (
            <span className="absolute bottom-2 left-2 rounded-full bg-navy-950/70 px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-ivory">Illustrative</span>
          )}
        </>
      );
    }
    return (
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
    );
  }

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br text-white/90 ${CATEGORY_GRADIENT[place.category]} ${tone === "dark" ? "brightness-75" : ""}`}
    >
      <div className="bg-jaali-light pointer-events-none absolute inset-0 opacity-25" aria-hidden="true" />
      {iconSize === "sm" ? (
        <span className="relative h-6 w-6">{CATEGORY_ICON[place.category]}</span>
      ) : (
        <div className="relative flex flex-col items-center gap-3 px-6 text-center">
          <span className="h-14 w-14 drop-shadow">{CATEGORY_ICON[place.category]}</span>
          <span className="font-display text-xl leading-tight text-white drop-shadow">{place.name}</span>
        </div>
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
