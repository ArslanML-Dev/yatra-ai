// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { TravelMode } from "@/features/transport/lib/osrm";

/** Longer than any instruction. A clip that never reports its end (a phone call took the speaker) is given up on. */
const STUCK_MS = 15_000;

export interface VoiceQueue<Line> {
  /** Speaks as soon as the voice is free. `build` runs at that moment, so the distance is true when it is heard; null says nothing. */
  say: (build: () => Line | null) => void;
  /** Forgets what is waiting. What is being said is stopped by the caller. */
  clear: () => void;
  busy: () => boolean;
}

/**
 * One instruction at a time, each to its last word. A new one waits for the
 * one being spoken; if several come up meanwhile only the newest is kept,
 * because the others are about turns already behind you.
 */
export function voiceQueue<Line>(play: (line: Line) => Promise<unknown>, stuckMs = STUCK_MS): VoiceQueue<Line> {
  let waiting: (() => Line | null) | null = null;
  let speaking = false;

  async function run() {
    speaking = true;
    while (waiting) {
      const build: () => Line | null = waiting;
      waiting = null;
      const line = build();
      if (line === null) continue;
      let timer: ReturnType<typeof setTimeout> | undefined;
      await Promise.race([play(line).catch(() => {}), new Promise((done) => (timer = setTimeout(done, stuckMs)))]);
      clearTimeout(timer);
    }
    speaking = false;
  }

  return {
    say(build) {
      waiting = build;
      if (!speaking) void run();
    },
    clear() {
      waiting = null;
    },
    busy: () => speaking,
  };
}

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
/** Assumed until the speed is known: about 30 km/h. */
const CITY_MPS = 8;

/** How far before a turn "now" is said: about seven seconds away, so faster roads hear it earlier. */
export function nowM(by: TravelMode, speed: number | null): number {
  return by === "walk" ? 25 : clamp((speed ?? CITY_MPS) * 7, 45, 160);
}

/** The distances at which a turn is called out again, nearest first. */
function remindersM(by: TravelMode, speed: number | null): number[] {
  const now = nowM(by, speed);
  return by === "walk" ? [now] : [now, clamp((speed ?? CITY_MPS) * 28, 250, 800), 2000];
}

/** Whether the next turn should be spoken now. `saidAt` is how far away it was when last spoken, null if never. */
export function promptDue(saidAt: number | null, toTurnM: number, by: TravelMode, speed: number | null): boolean {
  return saidAt === null || remindersM(by, speed).some((m) => toTurnM <= m && saidAt > m * 1.5);
}

/**
 * How fast the preview travels, in metres a second: quick between turns, at
 * a real car's or walker's pace around them, and unhurried while the voice is speaking.
 */
export function previewSpeed(by: TravelMode, totalM: number, toTurnM: number, sinceTurnM: number, talking: boolean): number {
  const pace = by === "walk" ? { slow: 4, fast: 14, near: 40 } : { slow: 14, fast: 50, near: 160 };
  if (sinceTurnM < pace.near / 4) return pace.slow;
  const braking = pace.slow + Math.max(0, toTurnM - pace.near) / 2.5;
  return Math.min(braking, talking ? pace.slow * 1.5 : Math.max(pace.fast, totalM / 150));
}
