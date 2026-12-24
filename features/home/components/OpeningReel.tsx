"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";
import { useEffect, useRef } from "react";
import { LUCKNOW_URDU } from "../lucknow-shapes";
import { REEL_KEY } from "../reel-script";

/** The last shot ends here and the homepage's own gate takes over (app/reel.css). */
const LENGTH = 2900;
/** On a slow connection the homepage matters more than its opening. */
const PATIENCE = 1400;

/** A click, not a press: the page underneath must not get the second half of the tap. */
const GOODBYES = ["click", "keydown", "wheel", "touchmove"];

/** In the order they are cut. The first four play inside the city's name. */
const SHOTS = ["janeshwar", "jalebi", "charbagh", "clock", "chhota", "chikan", "jalebi", "hazratganj", "martiniere"];

/**
 * Three seconds of Lucknow, cut like a reel: the city plays inside its own
 * name, the name opens into full pictures, and the last cut lands on the gate
 * the homepage starts with. A tap, a key or a scroll ends it.
 */
export function OpeningReel() {
  const reel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.reel !== "wait" || !reel.current) return;
    let over: ReturnType<typeof setTimeout>;
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      clearTimeout(over);
      clearTimeout(patience);
      for (const e of GOODBYES) removeEventListener(e, end);
      root.dataset.reel = "done";
      try {
        localStorage.setItem(REEL_KEY, new Date().toDateString());
      } catch {}
    };
    for (const e of GOODBYES) addEventListener(e, end, { passive: true });
    const patience = setTimeout(end, PATIENCE);
    const pictures = [...reel.current.querySelectorAll("img")];
    void Promise.all(pictures.map((img) => img.decode())).then(() => {
      if (ended) return;
      clearTimeout(patience);
      root.dataset.reel = "play";
      over = setTimeout(end, LENGTH);
    }, end);
    return () => {
      for (const e of GOODBYES) removeEventListener(e, end);
      clearTimeout(over);
      clearTimeout(patience);
      if (location.pathname === "/") return;
      end();
      delete root.dataset.reel;
    };
  }, []);

  return (
    <div ref={reel} className="reel">
      <div aria-hidden="true">
        {SHOTS.map((shot, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={`/reel/${shot}.webp`} alt="" loading="lazy" className="reel-shot" />
        ))}
        <div className="reel-name">
          <svg viewBox={LUCKNOW_URDU.viewBox}>
            <path pathLength={1} d={LUCKNOW_URDU.path} />
          </svg>
        </div>
      </div>
      <div className="reel-ways">
        <button type="button">Skip</button>
        {/* Help is never behind an animation. */}
        <Link href="/sos" onClick={(e) => e.stopPropagation()}>SOS</Link>
      </div>
    </div>
  );
}
