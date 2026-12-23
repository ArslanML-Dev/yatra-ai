"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useRef, useState } from "react";

const LETTERS = "ABCDEFGHIJKLMNOPRSTUVY";
const STEP_MS = 45;
/** Flips each letter makes before it settles; later letters settle later. */
const FLIPS = 5;

/**
 * Split-flap lettering, as on an old departure board. The letters run once,
 * the first time the row is seen, and then stay put. The server renders the
 * finished word, and reduced motion keeps it.
 */
export function FlapText({ text }: { text: string }) {
  const word = text.toUpperCase();
  const ref = useRef<HTMLSpanElement>(null);
  const [tick, setTick] = useState<number | null>(null);

  useEffect(() => {
    if (!ref.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      let t = 0;
      timer = setInterval(() => {
        t += 1;
        const done = t > word.length + FLIPS;
        if (done) clearInterval(timer);
        setTick(done ? null : t);
      }, STEP_MS);
    });
    seen.observe(ref.current);
    return () => {
      seen.disconnect();
      clearInterval(timer);
    };
  }, [word]);

  return (
    <span ref={ref} className="whitespace-nowrap">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" translate="no">
        {[...word].map((letter, i) => {
          const settled = tick === null || tick > i + FLIPS || letter === " ";
          return (
            <span key={i} className="flap" data-space={letter === " " ? "" : undefined}>
              {settled ? (letter === " " ? "\u00a0" : letter) : LETTERS[(i * 7 + tick * 5) % LETTERS.length]}
            </span>
          );
        })}
      </span>
    </span>
  );
}
