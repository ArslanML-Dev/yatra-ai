// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import "server-only";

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
