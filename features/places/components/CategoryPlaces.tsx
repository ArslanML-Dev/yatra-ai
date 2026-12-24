"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Place, PlaceCategory } from "@/types/place";
import { isVegLike } from "@/types/user-preferences";
import { useProfile } from "@/features/profile/lib/use-profile";
import { LUCKNOW_DISHES, type LucknowDish } from "@/lib/data/lucknow-dishes";
import { CATEGORY_WORLD } from "@/lib/theme/worlds";
import { PlaceCard } from "./PlaceCard";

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

function dishGroup(d: LucknowDish): FoodGroup {
  if (d.kind === "sweet") return "sweets";
  return d.veg ? "veg" : "non-veg";
}

/** The dishes to ask for by name: small copper plates in a list, like a menu read out loud. */
function Dishes({ dishes }: { dishes: LucknowDish[] }) {
  return (
    <ul className="mt-4 grid gap-x-12 sm:grid-cols-2">
      {dishes.map((d) => (
        <li key={d.name} data-reveal className="border-b border-sandstone-300">
          <a href={mapsLink(d.name)} target="_blank" rel="noopener noreferrer" data-tint="food" aria-label={`Find ${d.name} on the map`} className="group flex items-center gap-4 py-4">
            <span className="cut block w-24 shrink-0">
              <span className="cut-photo block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={d.photo} alt="" loading="lazy" className="h-full w-full object-cover" />
              </span>
            </span>
            <span className="min-w-0">
              <span className="block font-display text-2xl leading-tight text-navy-900 underline-offset-4 group-hover:underline">{d.name}</span>
              <span className="mt-1 block text-base leading-snug text-ink-soft">{d.note}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** A category's hand-picked places. Food is grouped into Veg, Non-veg and
 * Sweets, with the section matching the saved diet first; nothing is hidden. */
export function CategoryPlaces({ category, places }: { category: PlaceCategory; places: Place[] }) {
  const { profile } = useProfile();
  const dietary = profile?.preferences.foodPreferences?.dietary;

  if (category !== "food") {
    return (
      <div data-list={CATEGORY_WORLD[category]} className="place-list grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
        {places.map((place) => (
          <PlaceCard key={place.id} place={place} />
        ))}
      </div>
    );
  }

  const order: FoodGroup[] = isVegLike(dietary)
    ? ["veg", "sweets", "mixed", "non-veg"]
    : dietary === "non-veg"
      ? ["non-veg", "mixed", "sweets", "veg"]
      : ["veg", "non-veg", "mixed", "sweets"];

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
      {order.map((g) => {
        const curated = places.filter((p) => placeGroup(p) === g);
        const dishes = LUCKNOW_DISHES.filter((d) => dishGroup(d) === g);
        return (
          <section key={g} id={`food-${g}`} className="mt-12 scroll-mt-24">
            <h2 className="font-display text-3xl text-navy-900">{GROUP_TITLE[g]}</h2>
            {curated.length > 0 && (
              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {curated.map((place) => (
                  <PlaceCard key={place.id} place={place} />
                ))}
              </div>
            )}
            {dishes.length > 0 && (
              <>
                <h3 className="mt-10 text-2xl text-navy-900">Ask for these by name</h3>
                <Dishes dishes={dishes} />
              </>
            )}
          </section>
        );
      })}
    </>
  );
}
