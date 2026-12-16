// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

/**
 * The homepage explainer: a looping, four-beat storyboard of what the
 * planner actually does. Nothing here is mocked: the chips are what the
 * rule parser read from the sentence, the dots are the real places at
 * their real coordinates, and the routes are the real engine's plan
 * (computed on the server in app/page.tsx).
 */

export interface StoryPlace {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export interface StoryDay {
  dayNumber: number;
  theme?: string;
  stops: StoryPlace[];
}

interface PlanStoryboardProps {
  sentence: string;
  chips: string[];
  places: StoryPlace[];
  days: StoryDay[];
}

const BEATS = ["You write one line", "It reads it back", "It finds the places", "It plans each day"] as const;
const BEAT_MS = [3600, 2600, 2600, 4800];
const DAY_COLOURS = ["#e0702a", "#c33f67", "#1f6a73", "#3d6a48", "#8c2f1c"];

const W = 520;
const H = 360;
const PAD = 34;

/** Fits lat/lng into the SVG box, north up. */
function useProjection(focus: StoryPlace[]) {
  return useMemo(() => {
    // Frame the planned stops with a wide margin; far-off places fall
    // outside the frame, which is fine for a storyboard.
    const lats = focus.map((p) => p.lat);
    const lngs = focus.map((p) => p.lng);
    const padLat = (Math.max(...lats) - Math.min(...lats)) * 0.35 + 0.004;
    const padLng = (Math.max(...lngs) - Math.min(...lngs)) * 0.35 + 0.004;
    const [minLat, maxLat] = [Math.min(...lats) - padLat, Math.max(...lats) + padLat];
    const [minLng, maxLng] = [Math.min(...lngs) - padLng, Math.max(...lngs) + padLng];
    const sx = (W - 2 * PAD) / (maxLng - minLng || 1);
    const sy = (H - 2 * PAD) / (maxLat - minLat || 1);
    const s = Math.min(sx, sy);
    const ox = (W - (maxLng - minLng) * s) / 2;
    const oy = (H - (maxLat - minLat) * s) / 2;
    return (p: { lat: number; lng: number }) => ({ x: ox + (p.lng - minLng) * s, y: H - (oy + (p.lat - minLat) * s) });
  }, [focus]);
}

export function PlanStoryboard({ sentence, chips, places, days }: PlanStoryboardProps) {
  const reduced = useReducedMotion();
  const [beat, setBeat] = useState(reduced ? 3 : 0);
  const [typed, setTyped] = useState(reduced ? sentence.length : 0);
  const [paused, setPaused] = useState(false);
  const focus = useMemo(() => days.flatMap((d) => d.stops), [days]);
  const project = useProjection(focus.length ? focus : places);

  // Beat clock: advance through the four beats and loop.
  useEffect(() => {
    if (reduced || paused) return;
    const t = setTimeout(() => {
      setBeat((b) => (b + 1) % BEATS.length);
      if (beat === BEATS.length - 1) setTyped(0);
    }, BEAT_MS[beat]);
    return () => clearTimeout(t);
  }, [beat, reduced, paused]);

  // Typewriter for beat 0.
  useEffect(() => {
    if (reduced || paused || beat !== 0 || typed >= sentence.length) return;
    const t = setTimeout(() => setTyped((n) => n + 1), 38);
    return () => clearTimeout(t);
  }, [beat, typed, sentence.length, reduced, paused]);

  const planIds = new Set(days.flatMap((d) => d.stops.map((s) => s.id)));
  const dayOf = new Map(days.flatMap((d, i) => d.stops.map((s) => [s.id, i] as const)));

  return (
    <div
      className="relative overflow-hidden rounded-[2rem] bg-navy-950 text-ivory shadow-[0_30px_80px_-30px_rgba(8,42,47,0.7)]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="bg-jaali-light absolute inset-0" aria-hidden="true" />
      <div className="relative grid gap-0 md:grid-cols-[1fr_1.15fr]">
        {/* Left: the words */}
        <div className="flex flex-col gap-5 p-7 sm:p-9">
          <ol className="flex flex-wrap gap-2" aria-label="Steps">
            {BEATS.map((label, i) => (
              <li key={label}>
                <button
                  type="button"
                  onClick={() => {
                    setBeat(i);
                    setTyped(i === 0 ? 0 : sentence.length);
                  }}
                  aria-current={beat === i ? "step" : undefined}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    beat === i ? "bg-saffron-500 text-navy-950" : "bg-ivory/10 text-ivory/70 hover:bg-ivory/20"
                  }`}
                >
                  {i + 1}. {label}
                </button>
              </li>
            ))}
          </ol>

          <div className="rounded-2xl bg-ivory/[0.07] p-4 ring-1 ring-ivory/15">
            <p className="text-[0.7rem] uppercase tracking-[0.2em] text-saffron-400">You type</p>
            <p className="mt-1 min-h-[3.5rem] text-lg leading-snug text-ivory" aria-live="off">
              &ldquo;{sentence.slice(0, beat === 0 ? typed : sentence.length)}
              {beat === 0 && !reduced && <span className="ml-0.5 inline-block h-5 w-[2px] translate-y-1 animate-pulse bg-saffron-400" />}
              &rdquo;
            </p>
          </div>

          <div className="min-h-[2.5rem]">
            <AnimatePresence>
              {beat >= 1 && (
                <motion.ul className="flex flex-wrap gap-2" initial="hide" animate="show" exit={{ opacity: 0 }}>
                  {chips.map((c, i) => (
                    <motion.li
                      key={c}
                      variants={{ hide: { opacity: 0, y: 8, scale: 0.9 }, show: { opacity: 1, y: 0, scale: 1 } }}
                      transition={{ delay: reduced ? 0 : i * 0.18, type: "spring", stiffness: 300, damping: 22 }}
                      className="ticket bg-sandstone-100 px-4 py-1.5 text-sm font-semibold text-navy-950"
                    >
                      {c}
                    </motion.li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>

          <div className="mt-auto flex min-h-[7.5rem] flex-col gap-2">
            <AnimatePresence>
              {beat === 3 &&
                days.map((d, i) => (
                  <motion.div
                    key={d.dayNumber}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: reduced ? 0 : 0.4 + i * 0.6 }}
                    className="flex items-start gap-3 text-sm"
                  >
                    <span className="mt-0.5 shrink-0 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-bold text-navy-950" style={{ background: DAY_COLOURS[i % DAY_COLOURS.length] }}>
                      Day {d.dayNumber}
                    </span>
                    <span className="text-ivory/85">{d.stops.map((s) => s.name).join(" → ")}</span>
                  </motion.div>
                ))}
            </AnimatePresence>
          </div>
        </div>

        {/* Right: the city */}
        <div className="relative border-t border-ivory/10 md:border-t-0 md:border-l">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label="Lucknow's places as dots, grouped into one area per day">
            {/* Compass rose, top-right, like an old survey map */}
            <g transform={`translate(${W - 40} 40)`} opacity="0.5" stroke="#f4a14f" fill="none">
              <circle r="16" strokeDasharray="2 3" />
              <path d="M0-22 L4 0 L0 22 L-4 0Z" fill="#f4a14f" stroke="none" />
              <text y="-26" textAnchor="middle" fontSize="10" fill="#f4a14f" stroke="none">N</text>
            </g>

            {places.map((p, idx) => {
              const { x, y } = project(p);
              const inPlan = planIds.has(p.id);
              const day = dayOf.get(p.id);
              const lit = beat >= 2 && inPlan;
              const fill = beat === 3 && day !== undefined ? DAY_COLOURS[day % DAY_COLOURS.length] : lit ? "#f4a14f" : "#fbf4e6";
              return (
                <motion.circle
                  key={p.id}
                  cx={x}
                  cy={y}
                  initial={false}
                  animate={{ r: lit ? 7 : 3.2, opacity: beat >= 2 && !inPlan ? 0.25 : 0.9, fill }}
                  transition={{ delay: reduced ? 0 : beat === 2 ? idx * 0.04 : 0, duration: 0.45 }}
                />
              );
            })}

            {beat === 3 &&
              days.map((d, i) => {
                const pts = d.stops.map(project);
                if (pts.length < 2) return null;
                const path = pts.map((p, j) => `${j ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
                return (
                  <motion.path
                    key={d.dayNumber}
                    d={path}
                    fill="none"
                    stroke={DAY_COLOURS[i % DAY_COLOURS.length]}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="1 0"
                    initial={{ pathLength: reduced ? 1 : 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ delay: reduced ? 0 : 0.4 + i * 0.6, duration: 1.1, ease: "easeInOut" }}
                  />
                );
              })}
            {beat === 3 &&
              focus.map((p, i) => {
                const { x, y } = project(p);
                // Skip a label that would sit on top of an earlier one.
                const clash = focus.slice(0, i).some((q) => {
                  const o = project(q);
                  return Math.abs(o.x - x) < 70 && Math.abs(o.y - y) < 14;
                });
                if (clash) return null;
                return (
                  <motion.text
                    key={`label-${p.id}`}
                    x={x + 10}
                    y={y + 4}
                    fontSize="12"
                    fill="#fbf4e6"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.85 }}
                    transition={{ delay: reduced ? 0 : 0.8 + i * 0.15 }}
                  >
                    {p.name.length > 22 ? `${p.name.slice(0, 20)}…` : p.name}
                  </motion.text>
                );
              })}
          </svg>
          <p className="absolute bottom-3 left-4 text-[0.7rem] tracking-wide text-ivory/50">
            Real places, real coordinates, real engine output
          </p>
        </div>
      </div>
    </div>
  );
}
