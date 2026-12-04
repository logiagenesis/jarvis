// Runs on the audio thread. Two modes:
//  'clap'   – raw microphone (no echo cancel / noise suppression), detects single sharp claps.
//  'stream' – processed microphone, downsampled to 16 kHz 16-bit PCM in ~40 ms chunks for Gemini Live.
class MicProcessor extends AudioWorkletProcessor {
  constructor(opts) {
    super();
    this.mode = opts.processorOptions.mode;
    this.ratio = sampleRate / 16000;
    this.out = new Int16Array(640); this.outLen = 0; this.pos = 0;
    // clap detector state (10 ms frames)
    this.frameN = Math.round(sampleRate / 100);
    this.fSum = 0; this.fPeak = 0; this.fCount = 0;
    this.bg = 0.01; this.prevRms = 0; this.event = null; this.frameNo = 0;
    this.levelAcc = 0; this.levelN = 0;
  }

  frameDone(rms, peak) {
    this.frameNo++;
    if (this.event) {
      this.event.frames++;
      if (rms < this.event.rms * 0.25) {
        // Sound died away quickly: a clap. Long sounds (speech, music, a door) are rejected.
        if (this.event.frames <= 15) this.port.postMessage({ type: 'clap', t: currentTime, rms: this.event.rms, bg: this.bg });
        this.event = null;
      } else if (this.event.frames > 15) {
        this.event = null; this.cool = 20;
      }
    } else if (this.cool > 0) {
      this.cool--;
    } else if (peak > 0.2 && rms > Math.max(this.bg * 8, 0.02) && this.prevRms < rms * 0.35) {
      this.event = { rms, frames: 0 };
    } else {
      this.bg = this.bg * 0.98 + rms * 0.02;
    }
    this.prevRms = rms;
  }

  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch) return true;
    for (let i = 0; i < ch.length; i++) {
      const s = ch[i];
      this.levelAcc += s * s; this.levelN++;
      if (this.mode === 'clap') {
        this.fSum += s * s; const a = s < 0 ? -s : s; if (a > this.fPeak) this.fPeak = a;
        if (++this.fCount >= this.frameN) { this.frameDone(Math.sqrt(this.fSum / this.fCount), this.fPeak); this.fSum = 0; this.fPeak = 0; this.fCount = 0; }
      } else {
        // simple decimation with averaging over the ratio window
        this.pos += 1;
        this.acc = (this.acc || 0) + s; this.accN = (this.accN || 0) + 1;
        if (this.pos >= this.ratio) {
          this.pos -= this.ratio;
          const v = Math.max(-1, Math.min(1, this.acc / this.accN));
          this.out[this.outLen++] = v < 0 ? v * 0x8000 : v * 0x7fff;
          this.acc = 0; this.accN = 0;
          if (this.outLen === this.out.length) {
            this.port.postMessage({ type: 'pcm', buf: this.out.buffer.slice(0) });
            this.outLen = 0;
          }
        }
      }
    }
    if (this.levelN >= 1024) { this.port.postMessage({ type: 'level', v: Math.sqrt(this.levelAcc / this.levelN) }); this.levelAcc = 0; this.levelN = 0; }
    return true;
  }
}
registerProcessor('mic-processor', MicProcessor);
