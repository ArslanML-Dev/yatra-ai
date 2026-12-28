// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { RouteStep } from "./route";

/**
 * The shape of a turn sign on a 64 x 64 board: which way the arrow bends, and
 * for a roundabout how far round it goes. India drives on the left, so a
 * roundabout is taken clockwise and a U-turn swings to the right.
 */
export interface Sign {
  /** The road you take, as an SVG path. */
  path: string;
  /** The roads you don't take, drawn faintly. */
  ghost?: string;
  /** Tip of the arrow, and the way it points in degrees (0 = up). */
  head: { x: number; y: number; angle: number };
  /** Which exit, written inside the roundabout. */
  exit?: number;
}

const ROUNDABOUT = ["roundabout", "rotary", "roundabout turn"];
const KEEP = ["fork", "on ramp", "off ramp", "merge"];

export const isRoundabout = (step: Pick<RouteStep, "type">) => ROUNDABOUT.includes(step.type ?? "");

const r1 = (n: number) => Math.round(n * 10) / 10;
/** The point `d` away from x, y in direction `angle`. */
const from = (x: number, y: number, d: number, angle: number) => {
  const a = (angle * Math.PI) / 180;
  return { x: r1(x + d * Math.sin(a)), y: r1(y - d * Math.cos(a)) };
};

/** -180 to 180: how far a manoeuvre turns you, right being positive. */
function modifierAngle(modifier = ""): number {
  if (modifier === "uturn") return 180;
  const size = modifier.includes("slight") ? 45 : modifier.includes("sharp") ? 135 : 90;
  return modifier.includes("left") ? -size : modifier.includes("right") ? size : 0;
}

/** A stem from the bottom that bends towards `angle`. */
function bend(angle: number): Sign {
  if (angle === 0) return { path: "M32 60V18", head: { x: 32, y: 6, angle: 0 } };
  const y = Math.abs(angle) > 100 ? 18 : Math.abs(angle) > 60 ? 26 : 36;
  const end = from(32, y, Math.abs(angle) > 100 ? 20 : 15, angle);
  return { path: `M32 60V${y + 9}Q32 ${y} ${from(32, y, 9, angle).x} ${from(32, y, 9, angle).y}L${end.x} ${end.y}`, head: { ...from(32, y, Math.abs(angle) > 100 ? 31 : 27, angle), angle } };
}

function roundabout(step: RouteStep): Sign {
  const [cx, cy, r] = [32, 29, 14];
  let angle = step.turn ?? modifierAngle(step.modifier);
  // Nearly all the way back: the first exit is hard left, any later one has gone right round.
  if (Math.abs(angle) > 150) angle = step.exit === 1 ? -150 : 150;
  const out = from(cx, cy, r, angle);
  const spoke = from(cx, cy, r + 7, angle);
  const large = angle + 180 > 180 ? 1 : 0;
  return {
    path: `M32 62V${cy + r}A${r} ${r} 0 ${large} 1 ${out.x} ${out.y}L${spoke.x} ${spoke.y}`,
    ghost: `M${cx} ${cy + r}A${r} ${r} 0 1 1 ${cx + 0.1} ${cy + r}`,
    head: { ...from(cx, cy, r + 18, angle), angle },
    exit: step.exit,
  };
}

export function signFor(step: RouteStep): Sign {
  const angle = modifierAngle(step.modifier);
  if (step.modifier === "uturn" && !isRoundabout(step)) return { path: "M19 60V26A12.5 12.5 0 0 1 44 26V40", head: { x: 44, y: 53, angle: 180 } };
  if (isRoundabout(step)) return roundabout(step);
  if (KEEP.includes(step.type ?? "") && angle !== 0) {
    const side = Math.sign(angle) * 32;
    return { ...bend(side), ghost: bend(-side).path };
  }
  if (step.type === "end of road" && angle !== 0) return { ...bend(angle), ghost: bend(-angle).path };
  return bend(angle);
}
