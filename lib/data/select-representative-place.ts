// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Place, PlaceCategory } from "@/types/place";

/** One representative place for a category — prefers an anchor-tagged
 * place with a real image, then any place with a real image, then just
 * the first place (PlaceImage's category-tinted fallback icon handles
 * the rest honestly if no image exists). Shared by any section that
 * needs one representative photo per category (Explore cards, the
 * explore category cards, etc.) so the selection logic
 * lives in exactly one place. */
/** Hand-picked cover photo for each category: the most recognisable,
 * best-lit picture we have for it. */
const COVER: Record<PlaceCategory, string> = {
  heritage: "rumi-darwaza",
  food: "idrees-biryani",
  shopping: "hazratganj-market",
  parks: "begum-hazrat-mahal-park",
  riverfront_evening: "gomti-riverfront-park",
  culture: "state-museum-lucknow",
  transport: "charbagh-railway-station",
};

export function selectRepresentativePlace(places: Place[], category: PlaceCategory): Place | undefined {
  const inCategory = places.filter((p) => p.category === category);
  const cover = inCategory.find((p) => p.id === COVER[category] && p.images.length > 0);
  if (cover) return cover;
  return (
    inCategory.find((p) => p.tags.includes("anchor") && p.images.length > 0) ??
    inCategory.find((p) => p.images.length > 0) ??
    inCategory[0]
  );
}

/** Up to three places with photos for a category's scene. The cover goes in the
 * middle, where the scene is biggest. */
export function scenePhotos(places: Place[], category: PlaceCategory): Place[] {
  const cover = selectRepresentativePlace(places, category);
  const others = places.filter((p) => p.category === category && p.id !== cover?.id && p.images.length > 0);
  return [others[0], cover, others[1]].filter((p) => p !== undefined);
}
