"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { passageTo } from "@/lib/nav/passages";

const PICTURES = ["/lucknow/passage-steam.webp", "/lucknow/passage-leaves.webp"];
const gatePicture = () => `/lucknow/passage-gate-${innerWidth < 768 ? "phone" : "wide"}.webp`;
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
  // The page before this one: two tabs of one section turn towards each other.
  const [way, setWay] = useState<{ from?: string; to: string }>({ to: path });
  if (way.to !== path) setWay({ from: way.to, to: path });
  const passage = passageTo(path, way.to === path ? way.from : way.to);

  // Where the old page stood when the visitor tapped, so it can be cut and moved around what they saw.
  useEffect(() => {
    const measure = () => {
      // A tap ends the passage that is still playing. Otherwise React holds the next page, SOS too, until it is over.
      if (layer.current) layer.current.hidden = true;
      place("from");
      document.documentElement.style.setProperty("--from-ground", getComputedStyle(document.body).backgroundColor);
      const tabs = document.querySelector("body > nav.fixed")?.getBoundingClientRect();
      px("--floor", tabs?.height ? tabs.top : innerHeight);
    };
    document.addEventListener("click", measure, { capture: true });
    return () => document.removeEventListener("click", measure, { capture: true });
  }, []);

  // A moment later, because Next.js scrolls the new page to its top in the same step.
  useLayoutEffect(() => queueMicrotask(() => place("to")), [path]);

  // Later changes on the same page must not play it again.
  useEffect(() => {
    const el = layer.current;
    const over = setTimeout(() => {
      if (el) el.hidden = true;
    }, OVER);
    return () => clearTimeout(over);
  }, [path]);

  // Fetched once the page is idle, so the first passage has its pictures.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const later = setTimeout(() => {
      for (const src of [gatePicture(), ...PICTURES]) new Image().src = src;
    }, 1500);
    return () => clearTimeout(later);
  }, []);

  return (
      <div key={path} ref={layer} className="passage" data-passage={passage} aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
  );
}
