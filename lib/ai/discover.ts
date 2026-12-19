// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import "server-only";
import type { PlaceCategory } from "@/types/place";
import { generateJson, type JsonSchema } from "./gemini";

/** One AI-suggested dish or place that was checked against Wikipedia:
 * `why` is Wikipedia's own summary and `sourceUrl` links the article. */
export interface Discovery {
  name: string;
  kind: "dish" | "place";
  veg: boolean;
  sweet: boolean;
  area: string;
  why: string;
  sourceUrl: string;
  /** The article's own lead photo, only when Wikipedia marks it free-licensed. */
  image?: string;
}

interface RawDiscovery {
  name: string;
  kind: "dish" | "place";
  veg: boolean;
  sweet: boolean;
  area: string;
  wikipediaTitle: string;
}

const MAX_ITEMS = 18;

const itemSchema: JsonSchema = {
  type: "object",
  required: ["name", "kind", "veg", "sweet", "area", "wikipediaTitle"],
  properties: {
    name: { type: "string" },
    kind: { type: "string", enum: ["dish", "place"] },
    veg: { type: "boolean", description: "True only if fully vegetarian (no meat, fish or egg)." },
    sweet: { type: "boolean", description: "True for a sweet, dessert or sweet drink." },
    area: { type: "string", description: "Lucknow neighbourhood, or empty for a dish." },
    wikipediaTitle: { type: "string", description: "Exact title of its English Wikipedia article. Leave the item out if it has none." },
  },
};

const schema: JsonSchema = {
  type: "object",
  required: ["items"],
  properties: { items: { type: "array", items: itemSchema } },
};

const ASK: Record<PlaceCategory, string> = {
  food: "famous Lucknow dishes, mixing veg, non-veg (kebabs, biryani, nihari) and at least 6 sweets and desserts (e.g. gajar ka halwa, shahi tukda, malai gilori, makhan malai), plus chaat and Awadhi mains (kind = dish), and famous Lucknow eateries or sweet shops that have their own article (kind = place).",
  parks: "famous parks, gardens, lakes and green spaces in Lucknow (e.g. the zoo, botanical garden, Gautam Buddha Park, Kukrail forest). kind = place.",
  heritage: "famous heritage monuments, imambaras, gates and historic buildings in Lucknow. kind = place.",
  shopping: "famous markets and shopping streets in Lucknow (chikankari, attar, bazaars). kind = place.",
  culture: "famous museums, galleries, temples, gurudwaras and cultural venues in Lucknow. kind = place.",
  riverfront_evening: "popular evening spots, riverfronts and lit-up places in Lucknow. kind = place.",
  transport: "useful transport hubs in Lucknow. kind = place.",
};

const WIKI_API = "https://en.wikipedia.org/w/api.php";

interface WikiPage {
  title: string;
  extract: string;
  image?: string;
}

/** Looks up Wikipedia articles by title in one call; missing titles are absent. */
export async function wikipediaPages(titles: string[]): Promise<Map<string, WikiPage>> {
  const out = new Map<string, WikiPage>();
  if (titles.length === 0) return out;
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    redirects: "1",
    prop: "extracts|pageimages",
    piprop: "thumbnail",
    pithumbsize: "480",
    pilicense: "free",
    pilimit: "max",
    exintro: "1",
    explaintext: "1",
    exsentences: "2",
    exlimit: "max",
    titles: titles.join("|"),
  });
  try {
    const res = await fetch(`${WIKI_API}?${params}`, {
      headers: { "User-Agent": "YatraAI/1.0 (https://yatra-ai-five.vercel.app)" },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 86_400 },
    });
    if (!res.ok) return out;
    const body = (await res.json()) as {
      query?: {
        normalized?: { from: string; to: string }[];
        redirects?: { from: string; to: string }[];
        pages?: { title: string; missing?: boolean; extract?: string; thumbnail?: { source?: string } }[];
      };
    };
    const q = body.query ?? {};
    const byTitle = new Map((q.pages ?? []).filter((p) => !p.missing && p.extract).map((p) => [p.title, p]));
    const hop = (t: string, list?: { from: string; to: string }[]) => list?.find((r) => r.from === t)?.to ?? t;
    for (const t of titles) {
      const page = byTitle.get(hop(hop(t, q.normalized), q.redirects));
      if (!page?.extract) continue;
      const src = page.thumbnail?.source;
      // Only Wikimedia-hosted images, which the CSP allows and credit links back to.
      const image = src && /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(src) ? src : undefined;
      out.set(t, { title: page.title, extract: page.extract, image });
    }
  } catch {
    // Network or JSON failure: nothing is verified, so nothing is shown.
  }
  return out;
}

/** Keeps only items with a real Wikipedia article (places must mention
 * Lucknow), using the article's own summary instead of Gemini's words. */
async function verify(items: RawDiscovery[], category: PlaceCategory): Promise<Discovery[]> {
  const pages = await wikipediaPages([...new Set(items.map((d) => d.wikipediaTitle.trim()).filter(Boolean))].slice(0, 20)); // TextExtracts returns at most 20 intros per call
  const seen = new Set<string>();
  const out: Discovery[] = [];
  for (const d of items) {
    const page = pages.get(d.wikipediaTitle.trim());
    if (!page || seen.has(page.title)) continue;
    if (category !== "food" && !/lucknow/i.test(page.extract)) continue;
    seen.add(page.title);
    out.push({
      name: d.name.slice(0, 60),
      kind: d.kind,
      veg: d.veg,
      sweet: d.sweet,
      area: d.area.slice(0, 40),
      why: page.extract.replace(/\s+/g, " ").slice(0, 220),
      sourceUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, "_"))}`,
      ...(page.image ? { image: page.image } : {}),
    });
  }
  return out;
}

/** Asks Gemini for well-known extras in a category, then keeps only the
 * ones Wikipedia confirms; null when Gemini is unavailable. */
export async function discover(
  category: PlaceCategory,
  vegOnly: boolean,
  knownNames: string[],
  userKey: string,
): Promise<Discovery[] | null> {
  const prompt = [
    `List up to ${MAX_ITEMS} ${ASK[category]}`,
    "Only real, well-known, currently existing things that have their own English Wikipedia article. Never invent anything; if unsure, leave it out.",
    vegOnly ? "The traveller is vegetarian: list only fully vegetarian items (veg = true)." : "",
    knownNames.length ? `Skip these, already listed: ${knownNames.join(", ")}.` : "",
  ]
    .filter(Boolean)
    .join("\n");
  const result = await generateJson<{ items: RawDiscovery[] }>({ prompt, schema, userKey });
  if (!result.ok) return null;
  const known = new Set(knownNames.map((n) => n.toLowerCase()));
  const fresh = result.data.items.filter((d) => !known.has(d.name.toLowerCase()) && (!vegOnly || d.veg)).slice(0, MAX_ITEMS);
  return verify(fresh, category);
}
