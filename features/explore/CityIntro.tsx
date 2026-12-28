"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";

export interface IntroScene {
  image: string;
  alt: string;
  kicker: string;
  title: string;
  credit: string;
}

const SCENE_MS = 6000;

/**
 * The city in a few large pictures. Each is held long enough to be looked at,
 * drifts slowly, and melts into the next. It can be paused, stands still for
 * reduced motion, and fetches a picture only just before its turn.
 * Photo credits live on /credits.
 */
export function CityIntro({ scenes, city, tagline, heading: Heading = "h1" }: { scenes: IntroScene[]; city: string; tagline: string; heading?: "h1" | "h2" }) {
  const [index, setIndex] = useState(0);
  const [reached, setReached] = useState(1);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  const still = paused || reduce || scenes.length < 2;

  // The next picture is fetched once the page has settled, not with it.
  useEffect(() => {
    const soon = setTimeout(() => setReached((r) => Math.max(r, index + 2)), 1500);
    return () => clearTimeout(soon);
  }, [index]);

  useEffect(() => {
    if (still) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % scenes.length), SCENE_MS);
    return () => clearTimeout(timer);
  }, [still, index, scenes.length]);

  const show = (i: number) => {
    setReached((r) => Math.max(r, i + 1));
    setIndex(i);
  };
  const scene = scenes[index];
  return (
    <section aria-label={`${city} in pictures`} data-still={still || undefined} className="city-intro relative isolate h-[78vh] min-h-120 w-full overflow-hidden bg-navy-950 text-white [contain:paint]">
      {scenes.slice(0, reached).map((s, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={s.image}
          src={s.image}
          srcSet={`${s.image.replace("-1280.", "-720.")} 720w, ${s.image} 1280w`}
          sizes="100vw"
          alt={i === index ? s.alt : ""}
          aria-hidden={i !== index}
          data-on={i === index || undefined}
          fetchPriority={i === 0 ? "high" : "low"}
          className="city-picture"
        />
      ))}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,12,28,0.4),transparent_30%,rgba(8,12,28,0.35)_55%,rgba(8,12,28,0.9))] lg:bg-[linear-gradient(75deg,rgba(8,12,28,0.88),rgba(8,12,28,0.55)_32%,transparent_62%),linear-gradient(transparent_60%,rgba(8,12,28,0.7))]" />

      <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-8 sm:px-6 md:pb-12">
        <p className="text-xl leading-tight">Welcome to</p>
        <Heading className="text-[clamp(3.4rem,9vw,6.4rem)] leading-[0.95]">{city}</Heading>
        <p className="mt-3 max-w-xl text-lg leading-snug sm:text-xl">{tagline}</p>
        <div className="mt-6 flex items-end justify-between gap-4 border-t-2 border-dashed border-[#e8c37a]/70 pt-3">
          <p key={index} className="city-caption min-w-0 leading-tight">
            <span className="block text-sm text-white/80">{scene.kicker}</span>
            <span className="font-display text-xl sm:text-2xl">{scene.title}</span>
          </p>
          <div className="flex shrink-0 items-center">
            <div className="hidden sm:flex">
              {scenes.map((s, i) => (
                <button key={s.image} type="button" onClick={() => show(i)} aria-label={`Show ${s.title}`} aria-current={i === index || undefined} className="group grid h-11 w-8 place-items-center">
                  <span className="h-2.5 w-2.5 rotate-45 border border-[#e8c37a] group-aria-[current]:bg-[#e8c37a]" />
                </button>
              ))}
            </div>
            {!reduce && (
              <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play the pictures" : "Pause the pictures"} className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/15">
                <Icon name={paused ? "play" : "pause"} className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
