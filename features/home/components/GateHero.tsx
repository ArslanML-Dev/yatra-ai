"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MicButton } from "@/components/ui/MicButton";
import { citiesIn } from "@/lib/bot/cities";
import { LUCKNOW_URDU } from "../lucknow-shapes";

const EXAMPLES = ["2 days with family", "One evening of kebabs", "3 din dosto ke saath"];

const srcSet = (name: string) => `/lucknow/${name}-960.webp 960w, /lucknow/${name}-1920.webp 1920w`;
/** The photo is always at least as wide as this, so phones pick a sharp enough file. */
const SIZES = "(min-width: 1024px) 100vw, 900px";

/**
 * The opening: Rumi Darwaza at dusk, with the city's name in Urdu rising in
 * the sky behind it. The photo is laid twice: whole at the back, then only the
 * building in front, so the lettering really stands behind the gate.
 * As the page opens the gate is unlit; then its lamps come on. The unlit gate
 * is the same photo darkened in CSS (.gate-unlit), so it costs no download.
 * Below it, the one thing to do here: say or type the trip.
 */
export function GateHero() {
  const router = useRouter();
  const [text, setText] = useState("");

  function go(sentence: string) {
    const s = sentence.trim();
    // The planner knows Lucknow in depth; a trip that names another city goes to the one-sentence page.
    const elsewhere = citiesIn(s).some((c) => c.id !== "lucknow");
    router.push(s ? `${elsewhere ? "/ask" : "/plan"}?q=${encodeURIComponent(s)}` : "/plan");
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
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/lucknow/gate-dusk-1920.webp" srcSet={srcSet("gate-dusk")} sizes={SIZES} alt="" className="gate-unlit absolute inset-0 h-full w-full" />
          <svg data-gate-word viewBox={LUCKNOW_URDU.viewBox} className="gate-word" aria-hidden="true">
            <path pathLength={1} d={LUCKNOW_URDU.path} />
          </svg>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/lucknow/gate-dusk-cut-1920.webp" srcSet={srcSet("gate-dusk-cut")} sizes={SIZES} alt="" className="absolute inset-x-0 top-0 w-full" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/lucknow/gate-dusk-cut-1920.webp" srcSet={srcSet("gate-dusk-cut")} sizes={SIZES} alt="" className="gate-unlit absolute inset-x-0 top-0 w-full" />
          <span className="gate-lamplight" aria-hidden="true" />
        </div>
      </div>

      <div className="gate-front">
        <h1 className="text-[clamp(2.35rem,6.2vw,4.9rem)] leading-[1.02] text-white">Pehle aap. Tell us your Lucknow trip.</h1>
        <p className="mt-2 text-lg leading-snug lg:mt-3 text-white/90">Real places, fair fares and the way to each stop. Free, no sign-up.</p>
        <form onSubmit={onSubmit} className="trip-ask mt-5 flex flex-col gap-2 rounded-xl border border-white/45 bg-[#0a1022]/45 p-1.5 backdrop-blur-md transition-colors focus-within:border-white/80 focus-within:bg-[#0a1022]/75 sm:flex-row sm:items-center md:mt-7">
          <label htmlFor="hero-trip" className="sr-only">
            Describe your trip
          </label>
          <div className="flex min-w-0 flex-1 items-center gap-1">
            <input
              id="hero-trip"
              autoComplete="off"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="2 days and kebabs"
              maxLength={500}
              className="min-h-14 min-w-0 flex-1 bg-transparent px-4 text-lg text-white placeholder:text-white/80 focus:outline-none"
            />
            <MicButton label="Describe your trip by voice" onText={(t) => setText(t.slice(0, 500))} className="text-white" />
          </div>
          <button type="submit" className="min-h-14 shrink-0 rounded-lg bg-board px-8 text-lg font-bold text-board-ink hover:bg-saffron-400">
            Plan my trip
          </button>
        </form>
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Example trips">
          {EXAMPLES.map((ex) => (
            <li key={ex}>
              <button type="button" onClick={() => go(ex)} className="min-h-11 rounded-full border border-white/40 px-4 text-base text-white hover:border-white hover:bg-white/10">
                {ex}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
