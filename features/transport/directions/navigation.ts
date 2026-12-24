// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";
import { haversineDistanceKm } from "@/lib/geo/distance";
import type { RouteStep } from "./route";
import { NAV_PHRASES, stepPhrases, turnId } from "./nav-phrases";
import { navDistance, navPhrase, navText } from "./nav-text";
import type { IconName } from "@/components/ui/icon-paths";

/** Further than this from the route line counts as off route. */
export const OFF_ROUTE_M = { walk: 40, drive: 60 } as const;
/** Closer than this to the destination counts as arrived. */
export const ARRIVED_M = 30;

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

/** A big arrow for a manoeuvre. */
export function turnArrow(step: RouteStep | undefined): { icon: IconName; rotate: number } {
  if (!step) return { icon: "up", rotate: 0 };
  if (step.type === "arrive") return { icon: "flag", rotate: 0 };
  if (step.type === "roundabout" || step.type === "rotary" || step.type === "roundabout turn") return { icon: "roundabout", rotate: 0 };
  const m = step.modifier ?? "";
  if (m === "uturn") return { icon: "uturn", rotate: 0 };
  const angle = m.includes("slight") ? 45 : m.includes("sharp") ? 135 : 90;
  if (m.includes("left")) return { icon: "up", rotate: -angle };
  if (m.includes("right")) return { icon: "up", rotate: angle };
  return { icon: "up", rotate: 0 };
}

/** "in 350 m" / "in 1.2 km". */
export function inDistance(m: number): string {
  if (m < 1000) return `in ${Math.max(10, Math.round(m / 10) * 10)} m`;
  return `in ${(m / 1000).toFixed(1)} km`;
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
    case "roundabout turn":
      return `गोल चक्कर से ${step.exit ? `${step.exit} नंबर के रास्ते से ` : ""}${step.name ? `${step.name} की ओर ` : ""}निकलें`;
    case "merge":
    case "on ramp":
    case "off ramp":
    case "fork":
      return `${road}${m.includes("left") ? "बाईं ओर रहें" : m.includes("right") ? "दाईं ओर रहें" : "सीधे रहें"}`;
    default:
      return `${road}${HI_TURN[m] ?? HI_TURN.straight}`;
  }
}

/** Distances at which a turn is called out again. The first is the "now" call. */
export const REMIND_M = { walk: [25], drive: [90, 400, 2000] } as const;

/** The full spoken line for the next turn. `now` is the short reminder just before it. */
export function spokenStep(step: RouteStep, toTurnM: number, lang: NavVoiceLang, now = false): string {
  if (now) return lang === "hi" ? `अब ${stepTextHi(step)}` : `Now, ${step.text.charAt(0).toLowerCase()}${step.text.slice(1)}`;
  return lang === "hi" ? `${spokenDistance(toTurnM, "hi")}, ${stepTextHi(step)}` : `${spokenDistance(toTurnM, "en")}, ${step.text}`;
}

/** One recorded phrase as text in the voice language. */
export function phraseIn(id: string, lang: string): string {
  const text = navText(lang);
  return text ? navPhrase(text, id) : NAV_PHRASES[id][lang === "hi-IN" ? "hi" : "en"];
}

/** The instruction on screen. Outside English and Hindi the road's name stands apart, so no language needs its grammar. */
export function stepIn(step: RouteStep, lang: string): { text: string; road?: string } {
  const text = navText(lang);
  if (text) return { text: navPhrase(text, turnId(step)), road: step.name || undefined };
  return { text: lang === "hi-IN" ? stepTextHi(step) : step.text };
}

/** The distance on screen: "in 350 m", or its translation. */
export function distanceIn(m: number, lang: string): string {
  const text = navText(lang);
  return text ? navDistance(text, m) : lang === "hi-IN" ? spokenDistance(m, "hi") : inDistance(m);
}

/** The line a device's voice reads when there is no recording. */
export function spokenIn(step: RouteStep, toTurnM: number, lang: string, now = false): string {
  const text = navText(lang);
  if (!text) return spokenStep(step, toTurnM, lang === "hi-IN" ? "hi" : "en", now);
  const [, turn] = stepPhrases(step, toTurnM, now);
  return `${now ? text.now : navDistance(text, toTurnM)}, ${navPhrase(text, turn)}`;
}
