// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

export const WAV_RATE = 16000;

/** 16-bit mono WAV file from samples in the range -1 to 1. */
export function encodeWav(pcm: Float32Array, rate = WAV_RATE): Blob {
  const view = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const text = (offset: number, t: string) => [...t].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + pcm.length * 2, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, pcm.length * 2, true);
  pcm.forEach((v, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 0x7fff, true));
  return new Blob([view], { type: "audio/wav" });
}

/**
 * Any recording as mono 16 kHz WAV, the format Gemini reads whatever the
 * browser recorded in (Chrome and Firefox WebM or Ogg, Safari MP4). Null if
 * the browser can't decode its own recording.
 */
export async function toWav(recording: Blob, ctx: BaseAudioContext): Promise<Blob | null> {
  try {
    const decoded = await ctx.decodeAudioData(await recording.arrayBuffer());
    const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * WAV_RATE), WAV_RATE);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start();
    return encodeWav((await offline.startRendering()).getChannelData(0));
  } catch {
    return null;
  }
}
