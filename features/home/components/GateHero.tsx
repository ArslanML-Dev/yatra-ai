"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MicButton } from "@/components/ui/MicButton";
import { LUCKNOW_URDU } from "../lucknow-shapes";

const EXAMPLES = ["2 days with family", "One evening of kebabs", "3 days with friends"];

const srcSet = (name: string) => `/lucknow/${name}-960.webp 960w, /lucknow/${name}-1920.webp 1920w`;
/** The photo is always at least as wide as this, so phones pick a sharp enough file. */
const SIZES = "(min-width: 1024px) 100vw, 900px";

/**
 * The opening: Rumi Darwaza at dusk, with the city's name in Urdu rising in
 * the sky behind it. The photo is laid twice: whole at the back, then only the
 * building in front, so the lettering really stands behind the gate.
 * Below it, the one thing to do here: say or type the trip.
 */
export function GateHero() {
  const router = useRouter();
  const [text, setText] = useState("");

  function go(sentence: string) {
    const s = sentence.trim();
    router.push(s ? `/plan?q=${encodeURIComponent(s)}` : "/plan");
  }
  function onSubmit(e: FormEvent) {
    e.preventDefault();
    go(text);
  }

  return (
    <section className="gate-hero">
      <div className="gate-stage" data-gate>
        <div className="gate-picture">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/lucknow/gate-dusk-1920.webp" srcSet={srcSet("gate-dusk")} sizes={SIZES} fetchPriority="high" alt="Rumi Darwaza in Lucknow at dusk, its great arch lit in amber" className="absolute inset-0 h-full w-full" />
          <svg data-gate-word viewBox={LUCKNOW_URDU.viewBox} className="gate-word" aria-hidden="true">
            <path pathLength={1} d={LUCKNOW_URDU.path} />
          </svg>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/lucknow/gate-dusk-cut-1920.webp" srcSet={srcSet("gate-dusk-cut")} sizes={SIZES} alt="" className="absolute inset-x-0 top-0 w-full" />
        </div>
      </div>

      <div className="gate-front">
        <h1 className="text-[clamp(2.5rem,5.4vw,4.75rem)] leading-[1.02] text-white">Come to Lucknow as its guest</h1>
        <p className="mt-4 text-xl leading-snug text-white/90">Tell us how long you have. We will arrange the days.</p>
        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-2 rounded-[3px] bg-[#fbfaf5] p-2 sm:flex-row sm:items-center md:mt-8">
          <label htmlFor="hero-trip" className="sr-only">
            Describe your trip
          </label>
          <div className="flex min-w-0 flex-1 items-center gap-1">
            <input
              id="hero-trip"
              autoComplete="off"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="2 days, kebabs, monuments"
              maxLength={500}
              className="min-h-14 min-w-0 flex-1 bg-transparent px-4 text-lg text-dusk placeholder:text-[#5b6478] focus:outline-none"
            />
            <MicButton label="Describe your trip by voice" onText={(t) => setText(t.slice(0, 500))} className="text-dusk" />
          </div>
          <button type="submit" className="min-h-14 shrink-0 rounded-[2px] bg-board px-8 text-lg font-bold text-board-ink hover:bg-saffron-400">
            Plan my trip
          </button>
        </form>
        <ul className="mt-3 flex flex-wrap gap-x-6" aria-label="Example trips">
          {EXAMPLES.map((ex) => (
            <li key={ex}>
              <button type="button" onClick={() => go(ex)} className="min-h-11 text-base text-white/90 underline decoration-white/40 underline-offset-[6px] hover:text-white hover:decoration-white">
                {ex}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
