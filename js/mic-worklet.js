// Audio thread. Two jobs on one microphone stream:
// 1) 100 ms chunks of 16-bit PCM (16 kHz) for Gemini, 2) clap detection (sharp, short bangs).
class MicTap extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buf = new Float32Array(1600); this.n = 0;
    this.floor = 0.01;          // background loudness, adapts slowly
    this.cand = null;           // possible clap being checked { rms, age }
    this.refractory = 0;        // frames to ignore after a clap
    this.sens = 5;              // 1 (loud claps only) .. 10 (soft claps)
    this.port.onmessage = ({ data }) => { if (data.sens) this.sens = data.sens; };
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch) return true;
    // --- clap detector, per 128-sample frame (8 ms) ---
    let sum = 0, peak = 0;
    for (let i = 0; i < ch.length; i++) { const v = ch[i]; sum += v * v; const a = v < 0 ? -v : v; if (a > peak) peak = a; }
    const rms = Math.sqrt(sum / ch.length);
    const ratio = 16 - this.sens;               // sens 5 -> 11x louder than background
    const minPeak = 0.55 - this.sens * 0.045;   // sens 5 -> 0.33
    if (this.refractory > 0) this.refractory--;
    if (this.cand) {
      this.cand.age++;
      if (this.cand.age >= 12 && this.cand.age <= 18) this.cand.tail = Math.max(this.cand.tail, rms); // ~100-150 ms later
      if (this.cand.age === 19) {
        const short = this.cand.tail < this.cand.rms * 0.3; // a clap dies away fast, speech does not
        this.port.postMessage({ clapCheck: { rms: +this.cand.rms.toFixed(3), peak: +this.cand.peak.toFixed(3), tail: +this.cand.tail.toFixed(3), floor: +this.floor.toFixed(4), short } });
        if (short) { this.port.postMessage({ clap: true }); this.refractory = 10; }
        this.cand = null;
      }
    } else if (!this.refractory && peak > minPeak && rms > this.floor * ratio) {
      this.cand = { rms, peak, tail: 0, age: 0 };
    }
    if (!this.cand) this.floor = this.floor * 0.995 + Math.min(rms, this.floor * 3) * 0.005;
    // --- PCM for Gemini ---
    for (let i = 0; i < ch.length; i++) {
      this.buf[this.n++] = ch[i];
      if (this.n === this.buf.length) {
        const out = new Int16Array(this.n); let s2 = 0;
        for (let j = 0; j < this.n; j++) { const s = Math.max(-1, Math.min(1, this.buf[j])); out[j] = s < 0 ? s * 0x8000 : s * 0x7fff; s2 += s * s; }
        this.port.postMessage({ pcm: out.buffer, rms: Math.sqrt(s2 / this.n) }, [out.buffer]);
        this.n = 0;
      }
    }
    return true;
  }
}
registerProcessor('mic-tap', MicTap);
