// Runs on the audio thread: turns the microphone into 100 ms chunks of 16-bit PCM (16 kHz).
class MicTap extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(1600); this.n = 0; }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) {
      for (let i = 0; i < ch.length; i++) {
        this.buf[this.n++] = ch[i];
        if (this.n === this.buf.length) {
          const out = new Int16Array(this.n); let sum = 0;
          for (let j = 0; j < this.n; j++) { const s = Math.max(-1, Math.min(1, this.buf[j])); out[j] = s < 0 ? s * 0x8000 : s * 0x7fff; sum += s * s; }
          this.port.postMessage({ pcm: out.buffer, rms: Math.sqrt(sum / this.n) }, [out.buffer]);
          this.n = 0;
        }
      }
    }
    return true;
  }
}
registerProcessor('mic-tap', MicTap);
