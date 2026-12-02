// Plays Gemini's voice: base64 16-bit PCM at 24 kHz, chunk by chunk, gap-free. Drives the orb's level.
import { hud } from './hud.js';

const RATE = 24000;
let ctx = null, analyser = null, nextTime = 0;
const live = new Set();

function ensure() {
  if (ctx) return;
  ctx = new AudioContext({ sampleRate: RATE });
  analyser = ctx.createAnalyser(); analyser.fftSize = 256; analyser.connect(ctx.destination);
  const bins = new Uint8Array(analyser.frequencyBinCount);
  (function meter() {
    analyser.getByteFrequencyData(bins);
    const v = bins.reduce((a, b) => a + b, 0) / bins.length / 70;
    if (live.size) { hud.state = 'speaking'; hud.level = Math.min(1, v); }
    else if (hud.state === 'speaking') { hud.state = 'idle'; hud.level = 0; }
    requestAnimationFrame(meter);
  })();
}

export function play(b64) {
  ensure();
  if (ctx.state === 'suspended') ctx.resume();
  const bin = atob(b64);
  const n = bin.length >> 1;
  const buf = ctx.createBuffer(1, n, RATE);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) {
    let s = bin.charCodeAt(i * 2) | (bin.charCodeAt(i * 2 + 1) << 8);
    if (s >= 0x8000) s -= 0x10000;
    ch[i] = s / 32768;
  }
  const src = ctx.createBufferSource(); src.buffer = buf; src.connect(analyser);
  const at = Math.max(ctx.currentTime + 0.02, nextTime);
  src.start(at); nextTime = at + buf.duration;
  live.add(src); src.onended = () => live.delete(src);
}

// Barge-in: stop everything queued at once.
export function stopAll() {
  for (const s of live) { try { s.stop(); } catch {} }
  live.clear(); nextTime = 0;
}
export const isSpeaking = () => live.size > 0;
