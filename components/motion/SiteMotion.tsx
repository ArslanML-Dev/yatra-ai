"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type Lenis from "lenis";

const EASE = "power3.out";
const DESKTOP = "(min-width: 1024px) and (pointer: fine)";
/** Places that scroll or zoom by themselves; the wheel is theirs. */
const OWN_WHEEL = ".maplibregl-map, .leaflet-container, dialog, [role=dialog], textarea";

/**
 * All scroll movement on the site, in one place. Pages only mark elements:
 *   data-reveal   rises in with its neighbours, once
 *   data-parallax a photo that drifts inside its frame
 *   data-drift    big lettering that slides a little
 *   data-gate     the homepage gate: the lettering sinks behind it as you leave
 *   data-thread   a thread that is pulled through its stitches
 *   data-train    a train that rides down the day's route
 * GSAP loads after the page is usable, moves only transforms and opacity, and
 * isn't loaded at all when the visitor asked for reduced motion.
 */
export function SiteMotion() {
  const path = usePathname();

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let stopped = false;
    let undo = () => {};
    const start = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (stopped) return;
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.config({ ignoreMobileResize: true });
      const context = gsap.context(() => {
        for (const el of gsap.utils.toArray<HTMLElement>("[data-parallax]")) {
          gsap.fromTo(el, { yPercent: -6, scale: 1.14 }, { yPercent: 6, scale: 1.14, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
        }
        for (const el of gsap.utils.toArray<HTMLElement>("[data-drift]")) {
          gsap.fromTo(el, { xPercent: 6 }, { xPercent: 0, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "top 35%", scrub: 0.6 } });
        }
        const gate = document.querySelector("[data-gate]");
        if (gate) {
          gsap.to("[data-gate-word]", { yPercent: 45, ease: "none", scrollTrigger: { trigger: gate, start: "top top", end: "bottom top", scrub: true } });
        }
        for (const thread of gsap.utils.toArray<SVGElement>("[data-thread]")) {
          gsap.fromTo(thread.querySelector("[data-thread-pull]"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: thread, start: "top 75%", end: "bottom 60%", scrub: 0.4 } });
        }
        reveal(gsap, ScrollTrigger);
      });
      const trains = rideRoutes(gsap, ScrollTrigger);
      // Photos and map results change the page's height after it opens.
      const resized = new ResizeObserver(debounce(() => ScrollTrigger.refresh(), 250));
      resized.observe(document.body);
      undo = () => {
        resized.disconnect();
        trains();
        context.revert();
      };
    };
    // After the first paint and hydration; the page never waits for it.
    const soon = setTimeout(() => void start(), 350);
    return () => {
      stopped = true;
      clearTimeout(soon);
      undo();
    };
  }, [path]);

  useSmoothWheel(path);
  return null;
}

type Gsap = (typeof import("gsap"))["gsap"];
type Trigger = (typeof import("gsap/ScrollTrigger"))["ScrollTrigger"];

/** Cards below the fold rise in together, row by row. What is on screen already stays put. */
function reveal(gsap: Gsap, ScrollTrigger: Trigger) {
  const waiting = gsap.utils.toArray<HTMLElement>("[data-reveal]").filter((el) => el.getBoundingClientRect().top > innerHeight);
  if (!waiting.length) return;
  gsap.set(waiting, { y: 36, autoAlpha: 0.001 });
  ScrollTrigger.batch(waiting, {
    start: "clamp(top 94%)",
    once: true,
    onEnter: (row) => gsap.to(row, { y: 0, autoAlpha: 1, duration: 0.55, ease: EASE, stagger: 0.07, clearProps: "transform,opacity,visibility" }),
  });
}

/** A small train that rides each day's route as you scroll. Trips load late and change, so it watches for them. */
function rideRoutes(gsap: Gsap, ScrollTrigger: Trigger): () => void {
  const running = new Map<Element, () => void>();
  const sync = () => {
    for (const [el, stop] of running) if (!el.isConnected) (stop(), running.delete(el));
    for (const el of document.querySelectorAll<HTMLElement>("[data-train]")) {
      if (running.has(el)) continue;
      const route = el.parentElement!;
      const tween = gsap.fromTo(el, { y: 0, autoAlpha: 1 }, { y: () => route.offsetHeight - el.offsetHeight, ease: "none", scrollTrigger: { trigger: route, start: "top 55%", end: "bottom 55%", scrub: 0.3, invalidateOnRefresh: true } });
      running.set(el, () => (tween.scrollTrigger?.kill(), tween.kill()));
    }
  };
  sync();
  const watcher = new MutationObserver(debounce(() => (sync(), ScrollTrigger.sort()), 200));
  watcher.observe(document.getElementById("main") ?? document.body, { childList: true, subtree: true });
  return () => {
    watcher.disconnect();
    running.forEach((stop) => stop());
  };
}

/** Lenis: weighted wheel scrolling with a mouse. Phones and trackpad gestures inside maps keep their own. */
function useSmoothWheel(path: string) {
  useEffect(() => {
    if (!matchMedia(DESKTOP).matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let lenis: Lenis | null = null;
    let stopped = false;
    void import("lenis").then(({ default: Smooth }) => {
      if (!stopped) lenis = new Smooth({ autoRaf: true, lerp: 0.14, allowNestedScroll: true, prevent: (node) => node.closest(OWN_WHEEL) !== null });
    });
    return () => {
      stopped = true;
      lenis?.destroy();
    };
  }, [path]);
}

function debounce(run: () => void, ms: number): () => void {
  let timer: ReturnType<typeof setTimeout>;
  return () => {
    clearTimeout(timer);
    timer = setTimeout(run, ms);
  };
}
