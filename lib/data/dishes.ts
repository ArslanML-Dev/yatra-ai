// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Dish } from "@/types/dish";
import { LUCKNOW_DISHES } from "./lucknow-dishes";

/** Every city's dishes. A new city adds its own list here and gets its dish pages with no other change. */
const DISHES: Record<string, Dish[]> = { lucknow: LUCKNOW_DISHES };

export const getDishes = (destinationId: string): Dish[] => DISHES[destinationId] ?? [];

export const getDish = (destinationId: string, slug: string): Dish | undefined => getDishes(destinationId).find((d) => d.slug === slug);

export const dishHref = (dish: Pick<Dish, "slug">) => `/explore/food/${dish.slug}`;
