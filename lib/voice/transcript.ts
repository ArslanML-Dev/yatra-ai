// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/** The parts of a Gemini Live message that carry words. */
export interface LiveMessage {
  setupComplete?: unknown;
  serverContent?: {
    interimInputTranscription?: { text?: string };
    inputTranscription?: { text?: string };
  };
}

const join = (a: string, b: string) => [a.trim(), b.trim()].filter(Boolean).join(" ");

/**
 * The sentence so far. Gemini keeps rewriting the words it is unsure of
 * (interim), then settles them at a pause (final).
 */
export class Transcript {
  private settled = "";
  private unsure = "";

  /** Takes one message; true if the words changed. */
  add({ serverContent }: LiveMessage): boolean {
    const before = this.text;
    const final = serverContent?.inputTranscription?.text;
    const interim = serverContent?.interimInputTranscription?.text;
    if (final?.trim()) {
      this.settled = join(this.settled, final);
      this.unsure = "";
    }
    if (interim) this.unsure = interim;
    return this.text !== before;
  }

  get text(): string {
    return join(this.settled, this.unsure);
  }

  /** Words are in, and none of them can still change. */
  get isSettled(): boolean {
    return this.settled !== "" && this.unsure === "";
  }
}
