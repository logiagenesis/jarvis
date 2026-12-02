// Clap-clap to wake. Listens to the microphone all the time, entirely on this PC: no audio leaves
// the computer. A clap is a short, sharp spike far above the room's background level; two of them
// 0.2–0.9 s apart wake Jarvis.
const WORKLET = `
class ClapTap extends AudioWorkletProcessor {
  constructor() { super(); this.n = 0; this.peak = 0; this.sum = 0; }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) {
      for (let i = 0; i < ch.length; i++) { const a = Math.abs(ch[i]); if (a > this.peak) this.peak = a; this.sum += ch[i] * ch[i]; }
      this.n += ch.length;
      if (this.n >= 256) { // ~5 ms frames at 48 kHz
        this.port.postMessage({ peak: this.peak, rms: Math.sqrt(this.sum / this.n), t: currentTime });
        this.n = 0; this.peak = 0; this.sum = 0;
      }
    }
    return true;
  }
}
registerProcessor('clap-tap', ClapTap);`;

let ctx = null, stream = null, node = null, paused = false;

// sensitivity 1 (needs a loud clap) … 10 (picks up soft claps)
export async function startClapListener(onDoubleClap, { sensitivity = 5, onLevel } = {}) {
  await stopClapListener();
  stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  ctx = new AudioContext();
  await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' })));
  node = new AudioWorkletNode(ctx, 'clap-tap');
  ctx.createMediaStreamSource(stream).connect(node);

  const ratio = 16 - sensitivity;          // how far above background a spike must be
  const minPeak = 0.55 - sensitivity * 0.045; // absolute floor
  let bg = 0.01, lastClap = -10, firstClap = -10, cooldownUntil = 0, inSpike = false, spikeStart = 0;

  node.port.onmessage = ({ data: { peak, rms, t } }) => {
    onLevel && onLevel(peak);
    if (peak > (globalThis.__clapMaxPeak || 0)) globalThis.__clapMaxPeak = peak; // diagnostics (admin meter/tests)
    if (paused || t < cooldownUntil) { bg = bg * 0.995 + rms * 0.005; return; }
    const spike = peak > minPeak && peak > bg * ratio;
    if (spike && !inSpike) { inSpike = true; spikeStart = t; }
    if (!spike && inSpike) {
      inSpike = false;
      const len = t - spikeStart;
      if (len < 0.12) { // claps are short; talking, music and bangs last longer
        if (t - lastClap > 0.15) {
          const gap = t - firstClap;
          if (gap >= 0.2 && gap <= 0.9) { cooldownUntil = t + 3; firstClap = -10; onDoubleClap(); }
          else firstClap = t;
          lastClap = t;
        }
      }
    }
    if (!inSpike) bg = bg * 0.995 + rms * 0.005; // slowly track the room's background noise
  };
}

// Pause while Jarvis is talking or listening, so he doesn't wake himself.
export function pauseClap(p) { paused = !!p; }

export async function stopClapListener() {
  try { node?.disconnect(); } catch {}
  stream?.getTracks().forEach(t => t.stop());
  if (ctx) await ctx.close().catch(() => {});
  ctx = null; stream = null; node = null;
}
export const clapRunning = () => !!ctx;
