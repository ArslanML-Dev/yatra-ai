// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

"use client";

import { motion } from "framer-motion";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { LUCKNOW_METRO_RED_LINE } from "@/lib/data/metro-stations.lucknow";

const W = 600;
const H = 420;
const PAD = 40;

/** Station positions from their real coordinates, fitted into the box. */
function layout() {
  const lats = LUCKNOW_METRO_RED_LINE.map((s) => s.lat);
  const lngs = LUCKNOW_METRO_RED_LINE.map((s) => s.lng);
  const [s, n, w, e] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  const kx = Math.cos((((s + n) / 2) * Math.PI) / 180);
  const scale = Math.min((W - PAD * 2) / ((e - w) * kx), (H - PAD * 2) / (n - s));
  const ox = (W - (e - w) * kx * scale) / 2;
  const oy = (H - (n - s) * scale) / 2;
  return LUCKNOW_METRO_RED_LINE.map((st) => ({ ...st, x: ox + (st.lng - w) * kx * scale, y: oy + (n - st.lat) * scale }));
}
const STATIONS = layout();
const PATH = STATIONS.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");

/** Stations so close to the next one that their labels need a fixed side. */
const SIDE: Record<string, "left" | "right" | "above"> = { "IT College": "above", "KD Singh Babu Stadium": "left", Hazratganj: "right" };

/**
 * The Red Line drawn to its real shape, airport to Munshipulia. The line
 * draws itself when it scrolls into view and a train runs along it.
 * Stations named in `highlight` get a gold ring and a label.
 */
export function MetroLineDiagram({ highlight = [], className = "" }: { highlight?: string[]; className?: string }) {
  const reduced = useReducedMotion();
  const lit = new Set(highlight);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label="Lucknow Metro Red Line from CCS Airport to Munshipulia">
      <defs>
        <filter id="metro-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <path d={PATH} fill="none" stroke="#c33f67" strokeWidth="14" strokeOpacity="0.35" filter="url(#metro-glow)" />
      <motion.path
        d={PATH}
        fill="none"
        stroke="#d4314a"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduced ? undefined : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: reduced ? 0 : 2.4, ease: [0.65, 0, 0.35, 1] }}
      />
      {!reduced && (
        <circle r="7" fill="#ffffff" stroke="#ffc800" strokeWidth="3">
          <animateMotion dur="14s" repeatCount="indefinite" path={PATH} keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="linear" />
        </circle>
      )}
      {STATIONS.map((p, i) => {
        const on = lit.has(p.name);
        const end = i === 0 || i === STATIONS.length - 1;
        const label = i === 0 ? "CCS Airport" : p.name;
        // Alternate sides so labels in the tight Hazratganj cluster don't collide.
        const right = SIDE[p.name] ? SIDE[p.name] === "right" : i === 0 ? true : i === STATIONS.length - 1 ? false : i % 2 === 1;
        const above = SIDE[p.name] === "above";
        return (
          <g key={p.osmNodeId}>
            <circle cx={p.x} cy={p.y} r={on ? 8 : 5} fill={on ? "#ffc800" : "#ffffff"} stroke={on ? "#ffffff" : "#d4314a"} strokeWidth="2.5" />
            {(on || end) && (
              <text x={above ? p.x : p.x + (right ? 14 : -14)} y={above ? p.y - 16 : p.y + 5} textAnchor={above ? "middle" : right ? "start" : "end"} fontSize="14" fontWeight="700" fill="currentColor" paintOrder="stroke" stroke="rgba(8,42,47,0.55)" strokeWidth="3">
                {label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
