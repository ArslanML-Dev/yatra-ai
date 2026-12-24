// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { base64 } from "./base64";
import { Transcript, type LiveMessage } from "./transcript";

const SOCKET = "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained";
/** After the last word, wait this long for a correction. */
const SETTLE_MS = 400;
/** Then give up on live words and let the recording be transcribed. */
const FINISH_MAX_MS = 2500;

/**
 * Words while they are being spoken, in any browser. The sound goes straight
 * to Gemini's live transcription over a WebSocket, opened with a one-use token
 * from our server so the API key stays there. Anything that goes wrong only
 * means `finish()` returns null, and the caller transcribes its recording.
 */
export class LiveWords {
  private readonly transcript = new Transcript();
  private readonly closing = new AbortController();
  private readonly onWords: (text: string) => void;
  private socket: WebSocket | null = null;
  private tap: AudioWorkletNode | null = null;
  private tapLoaded: Promise<void> | undefined;
  private ready = false;
  private failed = false;
  /** Sound spoken before the connection was up, so no first word is lost. */
  private waiting: string[] = [];
  private changed: () => void = () => {};

  /** Connects at once, while the permission prompt may still be open. */
  constructor(lang: string, ctx: AudioContext | null, onWords: (text: string) => void) {
    this.onWords = onWords;
    this.tapLoaded = ctx?.audioWorklet?.addModule("/mic-worklet.js");
    if (!this.tapLoaded) {
      this.failed = true;
      return;
    }
    this.tapLoaded.catch(() => this.fail());
    this.connect(lang).catch(() => this.fail());
  }

  get text(): string {
    return this.transcript.text;
  }

  /** Starts sending what the microphone hears. */
  async listen(ctx: AudioContext, stream: MediaStream) {
    try {
      await this.tapLoaded;
      if (this.failed || this.closing.signal.aborted) return;
      this.tap = new AudioWorkletNode(ctx, "mic-tap", { numberOfOutputs: 0 });
      this.tap.port.onmessage = (e: MessageEvent<ArrayBuffer>) => {
        this.send({ realtimeInput: { audio: { data: base64(new Uint8Array(e.data)), mimeType: "audio/pcm;rate=16000" } } });
      };
      ctx.createMediaStreamSource(stream).connect(this.tap);
    } catch {
      this.fail();
    }
  }

  /** The whole sentence, or null when live words can't be relied on. */
  async finish(): Promise<string | null> {
    if (!this.tap) this.fail();
    this.tap?.port.close();
    const ended = !this.failed && this.ready;
    this.send({ realtimeInput: { audioStreamEnd: true } });
    if (!this.failed) {
      await new Promise<void>((done) => {
        let settle: ReturnType<typeof setTimeout> | undefined;
        const giveUp = setTimeout(done, FINISH_MAX_MS);
        this.changed = () => {
          clearTimeout(settle);
          if (this.failed) {
            clearTimeout(giveUp);
            done();
          } else if (this.transcript.isSettled) settle = setTimeout(done, SETTLE_MS);
        };
        this.changed();
      });
    }
    // The server may hang up once it has settled the last word; that text is good.
    const lost = this.failed && !(ended && this.transcript.isSettled);
    const text = lost ? null : this.text || null;
    this.close();
    return text;
  }

  close() {
    this.closing.abort();
    this.tap?.port.close();
    this.tap?.disconnect();
    this.socket?.close();
  }

  private async connect(lang: string) {
    const res = await fetch("/api/ai/listen", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang }),
      signal: AbortSignal.any([this.closing.signal, AbortSignal.timeout(6000)]),
    });
    if (!res.ok) return this.fail();
    const { token, setup } = (await res.json()) as { token: string; setup: unknown };
    if (this.closing.signal.aborted) return;
    const socket = new WebSocket(`${SOCKET}?access_token=${encodeURIComponent(token)}`);
    this.socket = socket;
    socket.binaryType = "arraybuffer";
    socket.onopen = () => socket.send(JSON.stringify({ setup }));
    socket.onclose = () => this.fail();
    socket.onmessage = (e: MessageEvent<string | ArrayBuffer>) => this.receive(e.data);
  }

  private receive(data: string | ArrayBuffer) {
    if (this.closing.signal.aborted) return;
    let message: LiveMessage;
    try {
      message = JSON.parse(typeof data === "string" ? data : new TextDecoder().decode(data)) as LiveMessage;
    } catch {
      return;
    }
    if (message.setupComplete && !this.ready) {
      this.ready = true;
      this.waiting.forEach((m) => this.socket?.send(m));
      this.waiting = [];
    }
    if (this.transcript.add(message)) this.onWords(this.text);
    this.changed();
  }

  private send(message: unknown) {
    if (this.failed) return;
    const text = JSON.stringify(message);
    if (!this.ready) this.waiting.push(text);
    else if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(text);
  }

  private fail() {
    if (this.closing.signal.aborted) return;
    this.failed = true;
    this.waiting = [];
    this.changed();
  }
}
