// Yatranama microphone tap: turns the browser's audio into 16 kHz mono
// 16-bit pieces of 64 ms, the format live transcription reads.
// Author: ArslanML-Dev
const RATE = 16000;
const PIECE = 1024;

class MicTap extends AudioWorkletProcessor {
  constructor() {
    super();
    this.step = sampleRate / RATE;
    this.piece = new Int16Array(PIECE);
    this.filled = 0;
    this.sum = 0;
    this.count = 0;
    this.position = 0;
  }

  process(inputs) {
    const input = inputs[0]?.[0];
    if (!input) return true;
    for (const sample of input) {
      this.sum += sample;
      this.count++;
      this.position++;
      if (this.position < this.step) continue;
      // The average of the samples each output sample stands for.
      this.position -= this.step;
      this.piece[this.filled++] = Math.max(-1, Math.min(1, this.sum / this.count)) * 0x7fff;
      this.sum = 0;
      this.count = 0;
      if (this.filled === PIECE) {
        this.port.postMessage(this.piece.buffer, [this.piece.buffer]);
        this.piece = new Int16Array(PIECE);
        this.filled = 0;
      }
    }
    return true;
  }
}

registerProcessor("mic-tap", MicTap);
