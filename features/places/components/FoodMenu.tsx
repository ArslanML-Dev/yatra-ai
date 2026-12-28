"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useState } from "react";
import type { Dish } from "@/types/dish";
import type { Place } from "@/types/place";
import { isVegLike } from "@/types/user-preferences";
import { useProfile } from "@/features/profile/lib/use-profile";
import { dishFits, kitchenFits, type Course } from "../lib/courses";
import { DishWall } from "./DishWall";
import { MenuRow } from "./MenuRow";

const COURSES: { id: Course; label: string }[] = [
  { id: "all", label: "Everything" },
  { id: "veg", label: "Vegetarian" },
  { id: "meat", label: "Kebabs and meat" },
  { id: "sweet", label: "Sweets" },
  { id: "drink", label: "Drinks" },
];
const FIRST_DISHES = 10;
const FIRST_KITCHENS = 8;

/** What to eat, then where. One choice at the top filters both. */
export function FoodMenu({ dishes, places, loves }: { dishes: Dish[]; places: Place[]; loves: Record<string, number> }) {
  const { profile } = useProfile();
  const [picked, setPicked] = useState<Course | null>(null);
  const [allDishes, setAllDishes] = useState(false);
  const [allKitchens, setAllKitchens] = useState(false);
  // A diet the traveller saved is already their choice. Otherwise the whole menu is shown.
  const course = picked ?? (isVegLike(profile?.preferences.foodPreferences?.dietary) ? "veg" : "all");
  const menu = dishes.filter((d) => dishFits(d, course));
  const kitchens = places.filter((p) => kitchenFits(p, course));
  const shownDishes = allDishes ? menu : menu.slice(0, FIRST_DISHES);
  const shownKitchens = allKitchens ? kitchens : kitchens.slice(0, FIRST_KITCHENS);

  return (
    <>
      <section aria-labelledby="dishes-title">
        <h2 id="dishes-title" className="section-title">What to eat</h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-lg text-ink-soft">Tap a dish to see what it is, how to order it and where to find it. A green mark means vegetarian, a red one means meat.</p>
        <div className="choices mt-6" role="group" aria-label="Show">
          {COURSES.map((c) => (
            <button key={c.id} type="button" aria-pressed={c.id === course} onClick={() => { setPicked(c.id); setAllDishes(false); setAllKitchens(false); }}>
              {c.label}
            </button>
          ))}
        </div>
        <div className="mt-9"><DishWall dishes={shownDishes} /></div>
        {menu.length > shownDishes.length && <MoreButton onClick={() => setAllDishes(true)}>Show all {menu.length} dishes</MoreButton>}
      </section>

      {kitchens.length > 0 && (
        <section aria-labelledby="kitchens-title" className="mt-20 md:mt-28">
          <h2 id="kitchens-title" className="section-title">Where Lucknow eats</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-lg text-ink-soft">Picked one by one. Most photos show the dish a place is known for, not the shop itself.</p>
          <ul className="menu-list mt-6">
            {shownKitchens.map((place) => <MenuRow key={place.id} place={place} loves={loves[place.id]} />)}
          </ul>
          {kitchens.length > shownKitchens.length && <MoreButton onClick={() => setAllKitchens(true)}>Show all {kitchens.length} places</MoreButton>}
        </section>
      )}
    </>
  );
}

export function MoreButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <p className="mt-10 text-center">
      <button type="button" onClick={onClick} className="min-h-12 rounded-lg border-2 border-navy-900 px-6 text-lg font-semibold text-navy-900 hover:bg-sandstone-100">{children}</button>
    </p>
  );
}
