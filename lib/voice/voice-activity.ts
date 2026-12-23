// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/** Stop this long after the last word. */
export const PAUSE_MS = 1600;
/** Give up if nobody has spoken by then. */
export const NOTHING_HEARD_MS = 7000;
/** Loudness samples kept to judge the background noise (about 3 s). */
const NOISE_WINDOW = 30;

export type VoiceVerdict = "waiting" | "speaking" | "finished" | "silent";

/**
 * Decides from loudness samples when someone started and stopped talking.
 * The bar moves with the background: the quietest moment of the last few
 * seconds is the noise, and speech has to be clearly louder. A fixed bar
 * missed soft voices and never heard the end of a sentence on a loud street.
 */
export class VoiceActivity {
  heard = false;
  private readonly recent: number[] = [];
  private readonly startedAt: number;
  private lastVoiceAt = 0;

  constructor(now: number) {
    this.startedAt = now;
  }

  add(rms: number, now: number): VoiceVerdict {
    this.recent.push(rms);
    if (this.recent.length > NOISE_WINDOW) this.recent.shift();
    const bar = Math.min(0.05, Math.max(0.01, Math.min(...this.recent) * 2.5));
    if (rms > bar) {
      this.heard = true;
      this.lastVoiceAt = now;
      return "speaking";
    }
    if (this.heard) return now - this.lastVoiceAt > PAUSE_MS ? "finished" : "speaking";
    return now - this.startedAt > NOTHING_HEARD_MS ? "silent" : "waiting";
  }
}
