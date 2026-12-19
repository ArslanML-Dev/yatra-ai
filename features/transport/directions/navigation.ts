// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";
import { haversineDistanceKm } from "@/lib/geo/distance";
import type { RouteStep } from "./route";

/** Closer than this to a turn counts as having reached it. */
export const STEP_REACHED_M = 25;
/** Further than this from the route line counts as off route. */
export const OFF_ROUTE_M = 60;
/** Closer than this to the destination counts as arrived. */
export const ARRIVED_M = 30;

const toPoint = ([lng, lat]: [number, number]): Coordinates => ({ lat, lng });

/** Metres between two points. */
export function metres(a: Coordinates, b: Coordinates): number {
  return haversineDistanceKm(a, b) * 1000;
}

/** Compass bearing from a to b, 0-360 degrees (0 = north). */
export function bearing(a: Coordinates, b: Coordinates): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const y = Math.sin(toRad(b.lng - a.lng)) * Math.cos(toRad(b.lat));
  const x = Math.cos(toRad(a.lat)) * Math.sin(toRad(b.lat)) - Math.sin(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(toRad(b.lng - a.lng));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/** Shortest distance in metres from p to the segment a-b (flat-earth, fine at city scale). */
function toSegmentM(p: Coordinates, a: Coordinates, b: Coordinates): number {
  const k = 111_320 * Math.cos((p.lat * Math.PI) / 180);
  const ax = (a.lng - p.lng) * k, ay = (a.lat - p.lat) * 110_570;
  const bx = (b.lng - p.lng) * k, by = (b.lat - p.lat) * 110_570;
  const dx = bx - ax, dy = by - ay;
  const len = dx * dx + dy * dy;
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len));
  return Math.hypot(ax + t * dx, ay + t * dy);
}

/** Metres from p to the nearest point of the route line. */
export function distanceToLineM(p: Coordinates, line: [number, number][]): number {
  if (line.length === 0) return Infinity;
  if (line.length === 1) return metres(p, toPoint(line[0]));
  let best = Infinity;
  for (let i = 1; i < line.length; i++) best = Math.min(best, toSegmentM(p, toPoint(line[i - 1]), toPoint(line[i])));
  return best;
}

/**
 * Index of the next manoeuvre to announce. Steps already passed (we came
 * within STEP_REACHED_M of them, or a later one is closer) are skipped,
 * so jumping ahead on the route never leaves the banner behind.
 */
export function nextStepIndex(p: Coordinates, steps: RouteStep[], current: number): number {
  let i = Math.max(1, current);
  while (i < steps.length - 1) {
    const here = steps[i].at;
    const after = steps[i + 1].at;
    if (!here || !after) break;
    const dHere = metres(p, toPoint(here));
    const dAfter = metres(p, toPoint(after));
    // Reached the turn, or already past it (closer to the next turn than the turn itself is),
    // so a sparse GPS fix that skips the turn's radius still moves on.
    const passed = dHere < 300 && dAfter < metres(toPoint(here), toPoint(after)) - 15;
    if (dHere <= STEP_REACHED_M || dAfter < dHere || passed) i++;
    else break;
  }
  return Math.min(i, steps.length - 1);
}

/** A big arrow for a manoeuvre. */
export function turnArrow(step: RouteStep | undefined): string {
  if (!step) return "⬆️";
  if (step.type === "arrive") return "🏁";
  if (step.type === "roundabout" || step.type === "rotary") return "🔄";
  const m = step.modifier ?? "";
  if (m === "uturn") return "↩️";
  if (m.includes("left")) return m.includes("slight") ? "↖️" : "⬅️";
  if (m.includes("right")) return m.includes("slight") ? "↗️" : "➡️";
  return "⬆️";
}

/** "in 350 m" / "in 1.2 km". */
export function inDistance(m: number): string {
  if (m < 1000) return `in ${Math.max(10, Math.round(m / 10) * 10)} m`;
  return `in ${(m / 1000).toFixed(1)} km`;
}

/** Points along the route every `stepM` metres, for the "Preview the drive" demo. */
export function samplePath(line: [number, number][], stepM: number): Coordinates[] {
  const out: Coordinates[] = [];
  for (let i = 1; i < line.length; i++) {
    const a = toPoint(line[i - 1]);
    const b = toPoint(line[i]);
    const n = Math.max(1, Math.round(metres(a, b) / stepM));
    for (let k = 0; k < n; k++) out.push({ lat: a.lat + ((b.lat - a.lat) * k) / n, lng: a.lng + ((b.lng - a.lng) * k) / n });
  }
  if (line.length) out.push(toPoint(line[line.length - 1]));
  return out;
}

export type NavVoiceLang = "en" | "hi";

/** A distance as it should be spoken: "In 50 metres", "In 1.5 kilometres", or the Hindi "50 मीटर बाद". */
export function spokenDistance(m: number, lang: NavVoiceLang): string {
  const metresR = Math.max(10, Math.round(m / 10) * 10);
  const km = Math.round(m / 100) / 10;
  if (lang === "hi") return m < 1000 ? `${metresR} मीटर बाद` : `${km} किलोमीटर बाद`;
  if (m < 1000) return `In ${metresR} metres`;
  return `In ${km} ${km === 1 ? "kilometre" : "kilometres"}`;
}

const HI_TURN: Record<string, string> = {
  left: "बाएँ मुड़ें",
  right: "दाएँ मुड़ें",
  "slight left": "हल्का बाएँ मुड़ें",
  "slight right": "हल्का दाएँ मुड़ें",
  "sharp left": "तेज़ बाएँ मुड़ें",
  "sharp right": "तेज़ दाएँ मुड़ें",
  uturn: "यू-टर्न लें",
  straight: "सीधे चलते रहें",
};

/** The Hindi instruction for one step, built from its manoeuvre (no translation call needed). */
export function stepTextHi(step: RouteStep): string {
  const road = step.name ? `${step.name} पर ` : "";
  const m = step.modifier ?? "";
  switch (step.type) {
    case "depart":
      return `${road}चलना शुरू करें`;
    case "arrive":
      return "आपकी मंज़िल आ जाएगी";
    case "roundabout":
    case "rotary":
      return `गोल चक्कर से ${step.name ? `${step.name} की ओर ` : ""}निकलें`;
    case "merge":
    case "on ramp":
    case "off ramp":
    case "fork":
      return `${road}${m.includes("left") ? "बाईं ओर रहें" : m.includes("right") ? "दाईं ओर रहें" : "सीधे रहें"}`;
    default:
      return `${road}${HI_TURN[m] ?? HI_TURN.straight}`;
  }
}

/** The full spoken line for the next turn. */
export function spokenStep(step: RouteStep, toTurnM: number, lang: NavVoiceLang): string {
  return lang === "hi" ? `${spokenDistance(toTurnM, "hi")}, ${stepTextHi(step)}` : `${spokenDistance(toTurnM, "en")}, ${step.text}`;
}
