import { test } from "node:test";
import assert from "node:assert/strict";
import { micFailure } from "@/lib/hooks/use-voice-input";
import { NOTHING_HEARD_MS, PAUSE_MS, VoiceActivity } from "@/lib/voice/voice-activity";
import { Transcript } from "@/lib/voice/transcript";
import { encodeWav } from "@/lib/voice/wav";

/** Feeds loudness samples 100 ms apart and returns the last verdict and when it came. */
function run(levels: number[]) {
  const activity = new VoiceActivity(0);
  for (let i = 0; i < levels.length; i++) {
    const verdict = activity.add(levels[i], i * 100);
    if (verdict === "finished" || verdict === "silent") return { verdict, ms: i * 100, heard: activity.heard };
  }
  return { verdict: "running", ms: levels.length * 100, heard: activity.heard };
}
const of = (level: number, ms: number) => new Array<number>(ms / 100).fill(level);

test("stops after the pause that ends a sentence, not during a short breath", () => {
  const speech = [...of(0.002, 500), ...of(0.1, 1500), ...of(0.002, 800), ...of(0.1, 1500)];
  assert.equal(run(speech).verdict, "running");
  const ended = run([...speech, ...of(0.002, 3000)]);
  assert.equal(ended.verdict, "finished");
  assert.ok(ended.ms <= 4300 + PAUSE_MS + 200);
});

test("hears a soft voice, and the end of a sentence on a loud street", () => {
  assert.equal(run([...of(0.001, 500), ...of(0.014, 1000), ...of(0.001, 3000)]).verdict, "finished");
  assert.equal(run([...of(0.015, 500), ...of(0.12, 1500), ...of(0.015, 3000)]).verdict, "finished");
});

test("gives up on a muted mic without calling it speech", () => {
  const silent = run(of(0, 10000));
  assert.deepEqual([silent.verdict, silent.heard], ["silent", false]);
  assert.ok(silent.ms <= NOTHING_HEARD_MS + 100);
});

test("each microphone error gets its own advice", () => {
  assert.equal(micFailure("NotAllowedError"), "denied");
  assert.equal(micFailure("NotFoundError"), "missing");
  assert.equal(micFailure("NotReadableError"), "busy");
});

test("20 seconds of WAV fits the server's limit", async () => {
  const wav = encodeWav(new Float32Array(20 * 16000));
  const bytes = new Uint8Array(await wav.arrayBuffer());
  assert.equal(new TextDecoder().decode(bytes.slice(0, 4)), "RIFF");
  assert.ok((bytes.length * 4) / 3 < 1024 * 1024);
});

test("live words grow, are corrected, then settle, across two sentences", () => {
  const t = new Transcript();
  const interim = (text: string) => t.add({ serverContent: { interimInputTranscription: { text } } });
  assert.equal(interim("do din"), true);
  assert.equal(t.isSettled, false);
  interim("2 din kebab");
  assert.equal(t.text, "2 din kebab");
  t.add({ serverContent: { inputTranscription: { text: "2 din, kebabs." } } });
  assert.deepEqual([t.text, t.isSettled], ["2 din, kebabs.", true]);
  interim("with family");
  assert.deepEqual([t.text, t.isSettled], ["2 din, kebabs. with family", false]);
  assert.equal(t.add({ setupComplete: {} }), false);
});
