"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useState } from "react";
import type { Place, PlaceCategory } from "@/types/place";
import { isVegLike } from "@/types/user-preferences";
import { useWikiImages } from "@/lib/images/use-wiki-images";
import { useProfile } from "@/features/profile/lib/use-profile";
import { postAi } from "@/lib/ai/client";
import { LUCKNOW_DISHES } from "@/lib/data/lucknow-dishes";
import { CATEGORY_WORLD } from "@/lib/theme/worlds";
import { PlaceCard } from "./PlaceCard";

interface Discovery {
  name: string;
  kind: "dish" | "place";
  veg: boolean;
  sweet?: boolean;
  area: string;
  why: string;
  sourceUrl?: string;
  image?: string;
  wiki?: string;
}

type FoodGroup = "veg" | "non-veg" | "mixed" | "sweets";

const GROUP_TITLE: Record<FoodGroup, string> = {
  veg: "Pure veg",
  "non-veg": "Non-veg",
  mixed: "Veg & non-veg menu",
  sweets: "Sweets & desserts",
};

function mapsLink(name: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, Lucknow`)}`;
}

/**
 * Which food section a curated place belongs to. Only places verified as
 * vegetarian go under Pure veg; a kitchen that also cooks meat (or whose
 * menu we haven't verified) goes under "Veg & non-veg menu", never Veg.
 */
export function placeGroup(place: Place): FoodGroup {
  if (place.subcategory === "dessert" || place.subcategory === "sweets") return "sweets";
  if (place.dietary === "vegetarian") return "veg";
  if (place.dietary === "non-veg") return "non-veg";
  return "mixed";
}

const MEAT = /\b(kebab|kabab|biryani|nihari|korma|qorma|chicken|mutton|gosht|fish|egg|anda|keema|kheema|galouti|kakori|paya|haleem|shami|seekh|boti|tunday|meat|lamb|prawn)\b/i;
const VEG_WORD = /\b(veg|vegetable|paneer|aloo|dal|subz|sabzi|soya|mushroom)\b/i;

/** Double-checks a "veg" label: a dish named after meat is never filed under veg. */
export function looksNonVeg(name: string): boolean {
  return MEAT.test(name) && !VEG_WORD.test(name);
}

function dishGroup(d: Discovery): FoodGroup {
  if (d.sweet) return "sweets";
  if (d.kind === "dish") return d.veg && !looksNonVeg(d.name) ? "veg" : "non-veg";
  // An eatery from Gemini: only verified-veg names go under Pure veg.
  return d.veg && !looksNonVeg(`${d.name} ${d.why}`) ? "veg" : looksNonVeg(`${d.name} ${d.why}`) ? "non-veg" : "mixed";
}

const FALLBACK_DISHES: Discovery[] = LUCKNOW_DISHES.map((d) => ({
  name: d.name,
  kind: "dish",
  veg: d.veg,
  sweet: d.kind === "sweet",
  area: "",
  why: d.note,
  wiki: d.wiki,
}));

/** One AI or built-in suggestion card, with a map search link. */
function DiscoveryCard({ d }: { d: Discovery }) {
  return (
    <li className="overflow-hidden rounded-2xl border border-navy-900/10">
      {d.image && (
        // Wikipedia's own free-licensed lead photo; the Wikipedia link below credits it.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={d.image} alt={d.name} loading="lazy" className="h-36 w-full object-cover" />
      )}
      <div className="p-4">
      <div className="flex items-start justify-between gap-2">
        <h4 className="font-display text-lg text-navy-900">{d.name}</h4>
        {d.kind === "dish" && (
          <span className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-medium ${d.veg ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
            {d.veg ? "Veg" : "Non-veg"}
          </span>
        )}
      </div>
      {d.area && <p className="text-xs text-navy-700">{d.area}</p>}
      <p className="mt-1 text-sm text-navy-800">{d.why}</p>
      <div className="mt-2 flex gap-4 text-sm font-medium text-saffron-600">
        <a href={mapsLink(d.name)} target="_blank" rel="noopener noreferrer" className="hover:underline">
          Find on map
        </a>
        {d.sourceUrl && (
          <a href={d.sourceUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
            Source: Wikipedia
          </a>
        )}
      </div>
      </div>
    </li>
  );
}

function SourceNote({ ai }: { ai: Discovery[] | null | "loading" }) {
  return (
    <p className="mt-1 text-sm text-navy-700">
      {ai === "loading"
        ? "Asking Gemini for more…"
        : ai
          ? "Extra picks found by Gemini (generative AI). Each one is checked against Wikipedia and anything we can't confirm is dropped."
          : "Dishes from our built-in list."}
    </p>
  );
}

/** Curated cards plus Gemini extras. Food is grouped into Veg, Non-veg and
 * Sweets, with the section matching the saved diet first; nothing is hidden. */
export function CategoryPlaces({ category, places }: { category: PlaceCategory; places: Place[] }) {
  const { profile } = useProfile();
  const dietary = profile?.preferences.foodPreferences?.dietary;
  const [result, setResult] = useState<{ key: string; items: Discovery[] | null } | null>(null);
  const ai: Discovery[] | null | "loading" = result?.key === category ? result.items : "loading";
  const dishPhotos = useWikiImages(category === "food" ? [...new Set(FALLBACK_DISHES.map((d) => d.wiki ?? ""))] : []);

  useEffect(() => {
    if (category === "transport") return;
    let live = true;
    postAi<{ items: Discovery[] }>("/api/ai/discover", { category, vegOnly: false }).then((res) => {
      if (live) setResult({ key: category, items: res?.items ?? null });
    });
    return () => {
      live = false;
    };
  }, [category]);

  if (category !== "food") {
    const extras = ai === "loading" || !ai ? [] : ai;
    return (
      <>
        <div data-list={CATEGORY_WORLD[category]} className="place-list grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
          {places.map((place) => (
            <PlaceCard key={place.id} place={place} />
          ))}
        </div>
        {category !== "transport" && ai !== null && (
          <section className="mt-14" aria-live="polite">
            <h2 className="font-display text-2xl text-navy-900">More famous spots</h2>
            <SourceNote ai={ai} />
            <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {extras.map((d) => (
                <DiscoveryCard key={d.name} d={d} />
              ))}
            </ul>
          </section>
        )}
      </>
    );
  }

  const order: FoodGroup[] = isVegLike(dietary)
    ? ["veg", "sweets", "mixed", "non-veg"]
    : dietary === "non-veg"
      ? ["non-veg", "mixed", "sweets", "veg"]
      : ["veg", "non-veg", "mixed", "sweets"];
  // Verified AI dishes first, then our built-in list fills any gaps.
  const aiNames = new Set((Array.isArray(ai) ? ai : []).map((d) => d.name.toLowerCase()));
  const dishes = ai === "loading" ? [] : [...(ai ?? []), ...FALLBACK_DISHES.filter((d) => !aiNames.has(d.name.toLowerCase()))];

  return (
    <>
      <nav className="flex flex-wrap gap-2" aria-label="Food sections">
        {order.map((g) => (
          <a key={g} href={`#food-${g}`} className="flex min-h-11 items-center rounded-xl border border-navy-900/15 px-3.5 text-sm font-medium text-navy-800 hover:border-saffron-500">
            {GROUP_TITLE[g]}
            {g === order[0] && dietary && dietary !== "no-preference" ? " · your preference" : ""}
          </a>
        ))}
      </nav>
      <SourceNote ai={ai} />
      {order.map((g) => {
        const curated = places.filter((p) => placeGroup(p) === g);
        const extras = dishes.filter((d) => dishGroup(d) === g);
        return (
          <section key={g} id={`food-${g}`} className="mt-12 scroll-mt-24" aria-live="polite">
            <h2 className="font-display text-3xl text-navy-900">{GROUP_TITLE[g]}</h2>
            {curated.length > 0 && (
              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {curated.map((place) => (
                  <PlaceCard key={place.id} place={place} />
                ))}
              </div>
            )}
            {ai === "loading" ? (
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-28 animate-pulse rounded-2xl bg-navy-900/5" />
                ))}
              </div>
            ) : (
              extras.length > 0 && (
                <>
                  <h3 className="mt-6 text-sm font-semibold text-navy-700">Dishes and spots to try</h3>
                  <ul className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {extras.map((d) => (
                      <DiscoveryCard key={d.name} d={d.image || !d.wiki ? d : { ...d, image: dishPhotos[d.wiki] }} />
                    ))}
                  </ul>
                </>
              )
            )}
          </section>
        );
      })}
    </>
  );
}
