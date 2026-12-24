// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { RouteStep } from "./route";

/**
 * Everything turn-by-turn navigation says, as short phrases recorded once in
 * Yatra's voices (scripts/voice/record.py). An instruction is a distance
 * phrase followed by a turn phrase, so a few dozen recordings cover any route
 * in India, with no download at the turn and no speech service to run out.
 * Road names can't be recorded in advance; they stay on the screen.
 */

const DISTANCES_M = [
  ...Array.from({ length: 10 }, (_, i) => (i + 1) * 10),
  ...Array.from({ length: 17 }, (_, i) => 150 + i * 50),
  ...[1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 40, 50, 60, 70, 80, 100, 125, 150, 200, 250, 300, 400, 500].map((km) => km * 1000),
];

const EXITS = ["", "first", "second", "third", "fourth", "fifth", "sixth"];
const EXITS_HI = ["", "पहले", "दूसरे", "तीसरे", "चौथे", "पाँचवें", "छठे"];

const PHRASES: Record<string, { en: string; hi: string }> = {
  now: { en: "Now,", hi: "अब," },
  left: { en: "turn left.", hi: "बाएँ मुड़ें।" },
  right: { en: "turn right.", hi: "दाएँ मुड़ें।" },
  "slight left": { en: "bear left.", hi: "थोड़ा बाएँ मुड़ें।" },
  "slight right": { en: "bear right.", hi: "थोड़ा दाएँ मुड़ें।" },
  "sharp left": { en: "take a sharp left.", hi: "तेज़ी से बाएँ मुड़ें।" },
  "sharp right": { en: "take a sharp right.", hi: "तेज़ी से दाएँ मुड़ें।" },
  uturn: { en: "make a U-turn.", hi: "यू टर्न लें।" },
  straight: { en: "continue straight.", hi: "सीधे चलते रहें।" },
  "keep left": { en: "keep left.", hi: "बाईं ओर रहें।" },
  "keep right": { en: "keep right.", hi: "दाईं ओर रहें।" },
  "keep straight": { en: "keep straight.", hi: "सीधे रहें।" },
  roundabout: { en: "at the roundabout, take the exit.", hi: "गोल चक्कर से बाहर निकलें।" },
  ...Object.fromEntries(
    [1, 2, 3, 4, 5, 6].map((n) => [`roundabout ${n}`, { en: `at the roundabout, take the ${EXITS[n]} exit.`, hi: `गोल चक्कर से ${EXITS_HI[n]} रास्ते पर निकलें।` }]),
  ),
  arrive: { en: "you will reach your destination.", hi: "आपकी मंज़िल आ जाएगी।" },
  arrived: { en: "You have arrived.", hi: "आप अपनी मंज़िल पर पहुँच गए हैं।" },
  reroute: { en: "Finding a new route.", hi: "नया रास्ता ढूँढ रहे हैं।" },
  "turn back": { en: "You are going the wrong way. Turn around when it is safe.", hi: "आप ग़लत दिशा में जा रहे हैं। सुरक्षित जगह देखकर वापस मुड़ें।" },
  hello: { en: "Namaste. Welcome to Yatra.", hi: "नमस्ते। यात्रा में आपका स्वागत है।" },
};

function distancePhrase(m: number): { en: string; hi: string } {
  if (m < 1000) return { en: `In ${m} metres,`, hi: `${m} मीटर बाद,` };
  const km = m / 1000;
  return { en: `In ${km} ${km === 1 ? "kilometre" : "kilometres"},`, hi: `${km} किलोमीटर बाद,` };
}

/** Every phrase to record, by id. */
export const NAV_PHRASES: Record<string, { en: string; hi: string }> = {
  ...PHRASES,
  ...Object.fromEntries(DISTANCES_M.map((m) => [`${m}m`, distancePhrase(m)])),
};

/** The recorded distance nearest to `m`, by proportion: 2.2 km is said as 2, not 2.5. */
export function distanceId(m: number): string {
  const far = Math.max(m, DISTANCES_M[0]);
  const off = (d: number) => Math.abs(Math.log(d / far));
  return `${DISTANCES_M.reduce((a, b) => (off(b) < off(a) ? b : a))}m`;
}

/** The recorded phrase for a manoeuvre. Follows `stepText` in route.ts. */
export function turnId(step: Pick<RouteStep, "type" | "modifier" | "exit">): string {
  const turn = step.modifier ?? "";
  if (turn === "uturn") return "uturn";
  switch (step.type) {
    case "arrive":
      return "arrive";
    case "roundabout":
    case "rotary":
    case "roundabout turn":
      return step.exit && step.exit <= 6 ? `roundabout ${step.exit}` : "roundabout";
    case "merge":
    case "on ramp":
    case "off ramp":
    case "fork":
      return turn.includes("left") ? "keep left" : turn.includes("right") ? "keep right" : "keep straight";
    default:
      return turn in PHRASES ? turn : "straight";
  }
}

/** The recordings for one instruction, in order. */
export function stepPhrases(step: RouteStep, toTurnM: number, now = false): string[] {
  return [now ? "now" : distanceId(toTurnM), turnId(step)];
}
