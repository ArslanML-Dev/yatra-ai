// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import "server-only";
import type { PlaceCategory } from "@/types/place";
import { generateJson, type JsonSchema } from "./gemini";

/** One AI-suggested dish or place. Not verified data: the UI labels it. */
export interface Discovery {
  name: string;
  kind: "dish" | "place";
  veg: boolean;
  sweet: boolean;
  area: string;
  why: string;
  whereToTry: string;
}

const MAX_ITEMS = 18;

const itemSchema: JsonSchema = {
  type: "object",
  required: ["name", "kind", "veg", "sweet", "area", "why", "whereToTry"],
  properties: {
    name: { type: "string" },
    kind: { type: "string", enum: ["dish", "place"] },
    veg: { type: "boolean", description: "True only if fully vegetarian (no meat, fish or egg)." },
    sweet: { type: "boolean", description: "True for a sweet, dessert or sweet drink." },
    area: { type: "string", description: "Lucknow neighbourhood, or empty for a dish." },
    why: { type: "string", description: "Max 18 words." },
    whereToTry: { type: "string", description: "For a dish: 1-2 well-known Lucknow shops. For a place: empty." },
  },
};

const schema: JsonSchema = {
  type: "object",
  required: ["items"],
  properties: { items: { type: "array", items: itemSchema } },
};

const ASK: Record<PlaceCategory, string> = {
  food: "famous Lucknow dishes, mixing veg, non-veg (kebabs, biryani, nihari) and at least 6 sweets and desserts (e.g. gajar ka halwa, shahi tukda, malai gilori, makhan malai), plus chaat and Awadhi mains. kind = dish.",
  parks: "famous parks, gardens, lakes and green spaces in Lucknow (e.g. the zoo, botanical garden, Gautam Buddha Park, Kukrail forest). kind = place.",
  heritage: "famous heritage monuments, imambaras, gates and historic buildings in Lucknow. kind = place.",
  shopping: "famous markets and shopping streets in Lucknow (chikankari, attar, bazaars). kind = place.",
  culture: "famous museums, galleries, temples, gurudwaras and cultural venues in Lucknow. kind = place.",
  riverfront_evening: "popular evening spots, riverfronts and lit-up places in Lucknow. kind = place.",
  transport: "useful transport hubs in Lucknow. kind = place.",
};

/** Asks Gemini for well-known extras in a category; null when unavailable. */
export async function discover(
  category: PlaceCategory,
  vegOnly: boolean,
  knownNames: string[],
  userKey: string,
): Promise<Discovery[] | null> {
  const prompt = [
    `List up to ${MAX_ITEMS} ${ASK[category]}`,
    "Only real, well-known, currently existing things. Never invent a shop or place; if unsure, leave it out.",
    vegOnly ? "The traveller is vegetarian: list only fully vegetarian items (veg = true)." : "",
    knownNames.length ? `Skip these, already listed: ${knownNames.join(", ")}.` : "",
  ]
    .filter(Boolean)
    .join("\n");
  const result = await generateJson<{ items: Discovery[] }>({ prompt, schema, userKey });
  if (!result.ok) return null;
  const known = new Set(knownNames.map((n) => n.toLowerCase()));
  return result.data.items
    .filter((d) => !known.has(d.name.toLowerCase()) && (!vegOnly || d.veg))
    .slice(0, MAX_ITEMS)
    .map((d) => ({ ...d, name: d.name.slice(0, 60), why: d.why.slice(0, 160), whereToTry: d.whereToTry.slice(0, 120), area: d.area.slice(0, 40) }));
}
