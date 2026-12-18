"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import wikimediaLoader from "@/lib/images/wikimedia-loader";

export interface IntroScene {
  image: string;
  alt: string;
  kicker: string;
  title: string;
  credit: string;
}

const SCENE_MS = 1500;
// A different cut for every shot, like an edited time-lapse reel.
const CUTS = ["fx-punch", "fx-whip-l", "fx-rise", "fx-whip-r", "fx-spin", "fx-pull"];

/**
 * A fast, edited time-lapse reel of the city: a new shot every 1.5 s with
 * a different cut each time (punch-in, whip pan, rise, spin, pull), a
 * flash on every cut and quick title cards, looping like a film.
 * Built from the same Wikimedia Commons photos as the rest of the site, so
 * it costs no extra download and plays instantly on slow phones.
 */
export function CityIntro({ scenes, city, tagline }: { scenes: IntroScene[]; city: string; tagline: string }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!playing || reduce || scenes.length < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % scenes.length), SCENE_MS);
    return () => clearInterval(timer);
  }, [playing, reduce, scenes.length]);

  const scene = scenes[index];
  return (
    <section aria-label={`${city} in pictures`} className="relative isolate h-[78vh] min-h-120 w-full overflow-hidden bg-navy-950 text-white [contain:paint]">
      {scenes.map((s, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={s.image}
          src={s.image}
          srcSet={[500, 960, 1280].map((w) => `${wikimediaLoader({ src: s.image, width: w })} ${w}w`).join(", ")}
          sizes="100vw"
          alt={i === index ? s.alt : ""}
          aria-hidden={i !== index}
          loading={i < 3 ? "eager" : "lazy"}
          className={`intro-frame absolute inset-0 h-full w-full object-cover ${i === index ? `is-on ${CUTS[i % CUTS.length]}` : ""} ${i === (index + scenes.length - 1) % scenes.length ? "is-prev" : ""}`}
          style={{ animationPlayState: playing ? "running" : "paused" }}
        />
      ))}
      {playing && !reduce && <div key={`flash-${index}`} className="intro-flash pointer-events-none absolute inset-0 bg-white" aria-hidden="true" />}
      <div className="absolute inset-0 z-[2] bg-[linear-gradient(180deg,rgba(5,12,24,0.55)_0%,rgba(5,12,24,0.1)_35%,rgba(5,12,24,0.85)_100%)]" />

      <div className="relative z-10 mx-auto flex h-full max-w-6xl flex-col justify-end px-6 pb-14">
        <p className="intro-rise text-sm font-bold uppercase tracking-[0.3em] text-saffron-400">Welcome to</p>
        <h1 className="intro-rise mt-2 font-display text-[clamp(3.5rem,13vw,8rem)] leading-[0.92] tracking-tight [animation-delay:150ms]">{city}</h1>
        <p className="intro-rise mt-3 max-w-xl text-lg text-white/90 sm:text-xl [animation-delay:300ms]">{tagline}</p>
        <div key={index} className="intro-caption mt-8 border-l-4 border-saffron-500 pl-4">
          <p className="text-xs font-bold uppercase tracking-widest text-white/75">{scene.kicker}</p>
          <p className="font-display text-2xl sm:text-3xl">{scene.title}</p>
        </div>
        <div className="mt-6 flex items-center gap-4">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "Pause the intro" : "Play the intro"}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/50 bg-white/10 backdrop-blur transition-colors hover:bg-white/20"
          >
            {playing ? "❚❚" : "▶"}
          </button>
          <div className="flex flex-1 gap-1.5" aria-hidden="true">
            {scenes.map((s, i) => (
              <button key={s.image} type="button" tabIndex={-1} onClick={() => setIndex(i)} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
                <span
                  className={`block h-full bg-white ${i < index ? "w-full" : i === index && playing && !reduce ? "intro-progress" : i === index ? "w-full" : "w-0"}`}
                  style={i === index ? { animationDuration: `${SCENE_MS}ms` } : undefined}
                />
              </button>
            ))}
          </div>
        </div>
        <p className="mt-3 text-[11px] text-white/55">Photo: {scene.credit}</p>
      </div>
    </section>
  );
}
