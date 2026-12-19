"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useState } from "react";

const memo = new Map<string, Promise<Record<string, string>>>();

/** Loads Wikipedia lead photos for these article titles (one cached request per list). */
export function useWikiImages(titles: string[]): Record<string, string> {
  const key = titles.filter(Boolean).join("|");
  const [images, setImages] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!key) return;
    let live = true;
    let p = memo.get(key);
    if (!p) {
      p = fetch(`/api/wiki-images?t=${encodeURIComponent(key)}`)
        .then((r) => (r.ok ? r.json() : { images: {} }))
        .then((b: { images?: Record<string, string> }) => b.images ?? {})
        .catch(() => ({}));
      memo.set(key, p);
    }
    void p.then((imgs) => live && setImages(imgs));
    return () => {
      live = false;
    };
  }, [key]);
  return images;
}
