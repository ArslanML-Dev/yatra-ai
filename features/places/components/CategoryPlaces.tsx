"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Created by Arslan Khan.

import Link from "next/link";
import type { Place, PlaceCategory } from "@/types/place";
import { isVegLike } from "@/types/user-preferences";
import { useProfile } from "@/features/profile/lib/use-profile";
import { LUCKNOW_DISHES, type LucknowDish } from "@/lib/data/lucknow-dishes";
import { CATEGORY_WORLD } from "@/lib/theme/worlds";
import { PlaceCard } from "./PlaceCard";
import { PlaceImage } from "./PlaceImage";
import { SavedToggle } from "./SavedToggle";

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

/** The square mark on every Indian food packet: green is veg, brown is not. */
export function VegMark({ veg }: { veg: boolean }) {
  return <span role="img" aria-label={veg ? "Vegetarian" : "Not vegetarian"} className="veg-mark" style={{ color: veg ? "var(--veg)" : "var(--nonveg)" }} />;
}

/** The dishes to ask for by name, laid side by side like plates on a long table. */
function Dishes({ dishes }: { dishes: LucknowDish[] }) {
  return (
    <ul className="dish-rail mt-4" tabIndex={0} aria-label="Dishes to ask for, scroll sideways for more">
      {dishes.map((d) => (
        <li key={d.name}>
          <a href={mapsLink(d.name)} target="_blank" rel="noopener noreferrer" aria-label={`Find ${d.name} on the map`} className="group block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={d.photo} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-md object-cover" />
            <span className="mt-3 flex items-center gap-2 font-display text-[1.4rem] leading-tight text-navy-900 underline-offset-4 group-hover:underline">
              {d.name} <VegMark veg={d.veg} />
            </span>
            <span className="mt-1 block text-base leading-snug text-ink-soft">{d.note}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** One line of the menu: what it is, what it is known for, and its photo. */
function MenuRow({ place, loves }: { place: Place; loves?: number }) {
  return (
    <li className="flex gap-1 border-b border-sandstone-300 py-5 sm:gap-4">
      <Link href={`/place/${place.id}`} className="group flex min-w-0 flex-1 gap-4">
        <span className="menu-photo">
          <PlaceImage place={place} sizes="7rem" iconSize="sm" />
        </span>
        <span className="min-w-0">
          <span className="block font-display text-[1.4rem] leading-tight text-navy-900 underline-offset-4 group-hover:underline sm:text-2xl">{place.name}</span>
          <span className="mt-1.5 line-clamp-3 text-base leading-snug text-ink">{place.whyVisit ?? place.description}</span>
          {loves && <span className="mt-1 block text-base text-ink-soft">Loved by {loves}</span>}
        </span>
      </Link>
      <SavedToggle placeId={place.id} placeName={place.name} />
    </li>
  );
}

/** A category's hand-picked places. Food is grouped into Veg, Non-veg and
 * Sweets, with the section matching the saved diet first; nothing is hidden. */
export function CategoryPlaces({ category, places, loves }: { category: PlaceCategory; places: Place[]; loves: Record<string, number> }) {
  const { profile } = useProfile();
  const dietary = profile?.preferences.foodPreferences?.dietary;

  if (category !== "food") {
    return (
      <div data-list={CATEGORY_WORLD[category]} className="place-list grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
        {places.map((place) => (
          <PlaceCard key={place.id} place={place} loves={loves[place.id]} />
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
      <nav className="flex flex-wrap gap-x-7" aria-label="Food sections">
        {order.map((g) => (
          <a key={g} href={`#food-${g}`} className="flex min-h-11 items-center text-lg font-semibold text-saffron-600 underline underline-offset-4">
            {GROUP_TITLE[g]}
            {g === order[0] && dietary && dietary !== "no-preference" ? " (your choice)" : ""}
          </a>
        ))}
      </nav>
      <p className="mt-2 text-base text-ink-soft">Most photos show the dish a place is known for, not the shop itself. Under a dish, a green mark means vegetarian and a red one means meat.</p>
      {order.map((g) => {
        const curated = places.filter((p) => placeGroup(p) === g);
        const dishes = LUCKNOW_DISHES.filter((d) => dishGroup(d) === g);
        return (
          <section key={g} id={`food-${g}`} className="mt-12 scroll-mt-24 md:mt-16">
            <h2 className="border-b-4 border-navy-900 pb-3 text-[clamp(2.1rem,5vw,3.2rem)] leading-none text-navy-900">{GROUP_TITLE[g]}</h2>
            {curated.length > 0 && (
              <ul className="menu-list">
                {curated.map((place) => (
                  <MenuRow key={place.id} place={place} loves={loves[place.id]} />
                ))}
              </ul>
            )}
            {dishes.length > 0 && (
              <>
                <h3 className="mt-10 text-[1.65rem] text-navy-900">Ask for these by name</h3>
                <Dishes dishes={dishes} />
              </>
            )}
          </section>
        );
      })}
    </>
  );
}
