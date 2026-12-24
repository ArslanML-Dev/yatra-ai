"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { CUTS, passageTo } from "@/lib/nav/passages";

const PICTURES = ["/lucknow/passage-steam.webp", "/lucknow/passage-leaves.webp"];
const gatePicture = () => `/lucknow/passage-gate-${innerWidth < 768 ? "phone" : "wide"}.webp`;
/** Photos ready to be cut in, and the passages that have had their cuts on this visit. */
const ready = new Set<string>();
const seen = new Set<string>();
/** Longer than any passage in passages.css. */
const OVER = 2500;

const px = (name: string, value: number) => document.documentElement.style.setProperty(name, `${Math.round(value)}px`);
/** Where the page starts on screen, and how much of it is hidden behind the top bar. */
function place(which: "from" | "to") {
  const top = document.getElementById("main")?.getBoundingClientRect().top ?? 0;
  const bar = document.querySelector("body > header")?.getBoundingClientRect().bottom ?? 0;
  px(`--${which}-y`, Math.max(0, bar - top));
  px(`--${which}-top`, Math.max(bar, top));
}

/**
 * The layer that crosses the screen between two pages: the gate, the steam,
 * the seam. It is shown only while the browser is changing pages, and nothing
 * waits for it: the next page is already there, underneath.
 */
export function Passage() {
  const path = usePathname();
  const layer = useRef<HTMLDivElement>(null);
  const cuts = useRef<HTMLDivElement>(null);
  const passage = passageTo(path);

  // Where the old page stood when the visitor tapped, so it can be cut and moved around what they saw.
  useEffect(() => {
    const measure = () => {
      // A tap ends the passage that is still playing. Otherwise React holds the next page, SOS too, until it is over.
      if (layer.current) layer.current.hidden = true;
      if (cuts.current) cuts.current.hidden = true;
      place("from");
      document.documentElement.style.setProperty("--from-ground", getComputedStyle(document.body).backgroundColor);
      const tabs = document.querySelector("body > nav.fixed")?.getBoundingClientRect();
      px("--floor", tabs?.height ? tabs.top : innerHeight);
    };
    document.addEventListener("click", measure, { capture: true });
    return () => document.removeEventListener("click", measure, { capture: true });
  }, []);

  // The cuts play the first time only, and only when both photos are already here.
  useLayoutEffect(() => {
    const passage = passageTo(path);
    if (!cuts.current || !passage || passage === "none") return;
    if (seen.has(passage) || !CUTS[passage].every((photo) => ready.has(photo))) return;
    cuts.current.hidden = false;
    seen.add(passage);
  }, [path]);

  // A moment later, because Next.js scrolls the new page to its top in the same step.
  useLayoutEffect(() => queueMicrotask(() => place("to")), [path]);

  // Later changes on the same page must not play it again.
  useEffect(() => {
    const el = layer.current;
    const photos = cuts.current;
    const over = setTimeout(() => {
      if (el) el.hidden = true;
      if (photos) photos.hidden = true;
    }, OVER);
    return () => clearTimeout(over);
  }, [path]);

  // Fetched once the page is idle, so the first passage has its pictures.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const later = setTimeout(() => {
      for (const src of [gatePicture(), ...PICTURES]) new Image().src = src;
      void fetchCuts();
    }, 1500);
    return () => clearTimeout(later);
  }, []);

  return (
    <>
      <div key={`cuts ${path}`} ref={cuts} hidden className="passage-cuts" aria-hidden="true">
        {passage && passage !== "none" && CUTS[passage].map((photo) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={photo} src={`/reel/${photo}.webp`} alt="" loading="lazy" />
        ))}
      </div>
      <div key={path} ref={layer} className="passage" data-passage={passage} aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </>
  );
}

/** About 600 KB in all, one photo at a time, so it never competes with the page. Not on slow or metered connections. */
async function fetchCuts() {
  const line = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (line?.saveData || /2g|3g/.test(line?.effectiveType ?? "")) return;
  for (const photo of new Set(Object.values(CUTS).flat())) {
    if (ready.has(photo)) continue;
    const img = new Image();
    img.src = `/reel/${photo}.webp`;
    await img.decode().then(() => ready.add(photo), () => {});
  }
}
