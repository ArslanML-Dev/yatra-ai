// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Dish } from "@/types/dish";
import type { Place } from "@/types/place";

/** What a visitor can narrow the food page to. */
export type Course = "all" | "veg" | "meat" | "sweet" | "drink";

const DRINKS = new Set(["tea-stall", "coffee-house"]);

export function dishFits(d: Dish, course: Course): boolean {
  if (course === "all") return true;
  if (course === "veg") return d.veg;
  if (course === "meat") return !d.veg;
  return d.kind === course;
}

/** Only a kitchen verified as vegetarian counts as vegetarian; one we haven't verified is left out. */
export function kitchenFits(p: Place, course: Course): boolean {
  if (course === "all") return true;
  if (course === "veg") return p.dietary === "vegetarian";
  if (course === "meat") return p.dietary === "non-veg" || p.dietary === "both";
  if (course === "sweet") return p.subcategory === "dessert" || p.subcategory === "sweets";
  return DRINKS.has(p.subcategory ?? "");
}
