"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { CSSProperties } from "react";

/** The sky over Lucknow through the day. Each entry holds from its hour until the next one. */
const SKIES = [
  { from: 0, name: "night" },
  { from: 5, name: "dawn" },
  { from: 8, name: "day" },
  { from: 16, name: "evening" },
  { from: 19, name: "night" },
] as const;
const NAMES = ["dawn", "day", "evening", "night"] as const;

export function skyAt(hour: number): (typeof NAMES)[number] {
  return SKIES.findLast((s) => hour >= s.from)!.name;
}

/** The strip under the gate runs from 6 in the morning to midnight. */
const FIRST = 6;
const SPAN = 18;
const place = (hour: number) => `${Math.min(100, Math.max(0, ((hour - FIRST) / SPAN) * 100))}%`;

/** Rumi Darwaza under the sky of the hour the outing starts, and the hours it will fill. */
export function OutingSky({ hour, minutes, days }: { hour: number; minutes: number; days: number }) {
  const sky = skyAt(hour);
  const isNight = sky === "night";
  // Up at 6, highest at noon, down at 6. The moon keeps to one side.
  const turn = isNight ? 0.24 : Math.min(1, Math.max(0, (hour - 6) / 12));
  const orb = { left: `${10 + turn * 78}%`, top: `${isNight ? 16 : 72 - Math.sin(turn * Math.PI) * 60}%` };
  return (
    <div className="outing-sky" data-sky={sky} aria-hidden="true">
      {NAMES.map((name) => (
        <div key={name} className={`sky-layer sky-${name}`} data-on={name === sky} />
      ))}
      <span className="sky-orb" style={orb} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/lucknow/gate-dusk-cut-1920.webp" srcSet="/lucknow/gate-dusk-cut-960.webp 960w, /lucknow/gate-dusk-cut-1920.webp 1920w" sizes="(min-width: 1024px) 80vw, 130vw" alt="" className="sky-gate" />
      <div className="sky-hours">
        {days > 0
          ? Array.from({ length: days }, (_, i) => <span key={i} className="sky-lit" style={{ left: `${(i * 100) / days + 1}%`, width: `${100 / days - 2}%` }} />)
          : <span className="sky-lit" style={{ left: place(hour), width: `calc(${place(hour + minutes / 60)} - ${place(hour)})` } as CSSProperties} />}
      </div>
    </div>
  );
}
