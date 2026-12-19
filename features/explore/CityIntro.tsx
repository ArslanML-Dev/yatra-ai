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

const SCENE_MS = 2000;
// A different cut for every shot, like an edited time-lapse reel.
const CUTS = ["fx-punch", "fx-whip-l", "fx-rise", "fx-whip-r", "fx-spin", "fx-pull"];
// The calm version: a slow push-in on every shot, no flash, no whip pans.
const CALM_CUTS = ["fx-drift"];
const CALM_MS = 3600;

/**
 * A fast, edited time-lapse reel of the city: a new shot every 2 s with
 * a different cut each time (punch-in, whip pan, rise, spin, pull), a
 * flash on every cut and quick title cards, looping like a film.
 * Built from the same Wikimedia Commons photos as the rest of the site, so
 * it costs no extra download and plays instantly on slow phones. Tap the
 * reel to pause it; photo credits live on /credits.
 */
export function CityIntro({
  scenes,
  city,
  tagline,
  heading = "h1",
  calm = false,
  className = "h-[78vh] min-h-120",
}: {
  scenes: IntroScene[];
  city: string;
  tagline: string;
  heading?: "h1" | "h2";
  /** Slow cross-fades instead of the fast edited cuts. */
  calm?: boolean;
  /** Height classes for the reel. */
  className?: string;
}) {
  const Heading = heading;
  const sceneMs = calm ? CALM_MS : SCENE_MS;
  const cuts = calm ? CALM_CUTS : CUTS;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!playing || reduce || scenes.length < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % scenes.length), sceneMs);
    return () => clearInterval(timer);
  }, [playing, reduce, scenes.length, sceneMs]);

  const scene = scenes[index];
  return (
    <section
      aria-label={`${city} in pictures`}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("a,button")) setPlaying((p) => !p);
      }}
      className={`relative isolate ${className} w-full overflow-hidden bg-navy-950 text-white [contain:paint]`}>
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
          className={`intro-frame absolute inset-0 h-full w-full object-cover ${i === index ? `is-on ${cuts[i % cuts.length]}` : ""} ${i === (index + scenes.length - 1) % scenes.length ? "is-prev" : ""}`}
          style={{ animationPlayState: playing ? "running" : "paused" }}
        />
      ))}
      {playing && !reduce && !calm && <div key={`flash-${index}`} className="intro-flash pointer-events-none absolute inset-0 bg-white" aria-hidden="true" />}
      <div className="absolute inset-0 z-[2] bg-[linear-gradient(180deg,rgba(5,12,24,0.55)_0%,rgba(5,12,24,0.1)_35%,rgba(5,12,24,0.85)_100%)]" />

      <div className="relative z-10 mx-auto flex h-full max-w-6xl flex-col justify-end px-6 pb-14">
        <p className="intro-rise text-sm font-bold uppercase tracking-[0.3em] text-saffron-400">Welcome to</p>
        <Heading className="intro-rise mt-2 font-display text-[clamp(3.5rem,13vw,8rem)] leading-[0.92] tracking-tight [animation-delay:150ms]">{city}</Heading>
        <p className="intro-rise mt-3 max-w-xl text-lg text-white/90 sm:text-xl [animation-delay:300ms]">{tagline}</p>
        <ul className="sr-only">
          {scenes.map((s) => (
            <li key={s.image}>
              {s.kicker}: {s.title}
            </li>
          ))}
        </ul>
        <div key={index} aria-hidden="true" className="intro-caption mt-8 border-l-4 border-saffron-500 pl-4">
          <p className="text-xs font-bold uppercase tracking-widest text-white/75">{scene.kicker}</p>
          <p className="font-display text-2xl sm:text-3xl">{scene.title}</p>
        </div>
        <div className="mt-6 flex items-center gap-4">
          <div className="flex flex-1 gap-1.5" aria-hidden="true">
            {scenes.map((s, i) => (
              <button key={s.image} type="button" tabIndex={-1} onClick={() => setIndex(i)} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
                <span
                  className={`block h-full bg-white ${i < index ? "w-full" : i === index && playing && !reduce ? "intro-progress" : i === index ? "w-full" : "w-0"}`}
                  style={i === index ? { animationDuration: `${sceneMs}ms` } : undefined}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
