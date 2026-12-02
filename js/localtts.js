// Free voice that runs on this PC: Kokoro-82M (open model, Apache-2.0) via kokoro-js, British male voice.
// No account, no key. The model (~90 MB) downloads once from Hugging Face and is cached.
import { hud } from './hud.js';

const LIB = 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js';
const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';
export const VOICE = 'bm_george';
let ttsPromise = null;
let stopFlag = false, current = null, ctx = null;

export function warmUp() {
  if (!ttsPromise) ttsPromise = import(LIB).then(({ KokoroTTS }) => KokoroTTS.from_pretrained(MODEL, { dtype: 'q8', device: 'wasm' }));
  ttsPromise.catch(() => { ttsPromise = null; });
  return ttsPromise;
}

export async function synth(text, voice = VOICE) {
  const tts = await warmUp();
  const a = await tts.generate(text, { voice });
  return { pcm: a.audio, rate: a.sampling_rate };
}

function play({ pcm, rate }) {
  return new Promise((resolve) => {
    if (!ctx || ctx.state === 'closed') ctx = new AudioContext();
    const buf = ctx.createBuffer(1, pcm.length, rate); buf.copyToChannel(pcm, 0);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const an = ctx.createAnalyser(); an.fftSize = 256;
    src.connect(an); an.connect(ctx.destination);
    const bins = new Uint8Array(an.frequencyBinCount); let raf = 0;
    const meter = () => { an.getByteFrequencyData(bins); hud.level = Math.min(1, bins.reduce((x, y) => x + y, 0) / bins.length / 70); raf = requestAnimationFrame(meter); };
    current = src;
    src.onended = () => { cancelAnimationFrame(raf); hud.level = 0; current = null; resolve(); };
    src.start(); meter();
  });
}

export function stop() { stopFlag = true; try { current && current.stop(); } catch {} }

// Speaks sentence by sentence, making the next sentence while the current one plays.
export async function speak(text) {
  stopFlag = false;
  const parts = String(text).replace(/\s+/g, ' ').match(/[^.!?]+[.!?]*/g)?.map(s => s.trim()).filter(Boolean) || [text];
  hud.state = 'speaking';
  try {
    let next = synth(parts[0]);
    for (let i = 0; i < parts.length && !stopFlag; i++) {
      const cur = await next;
      if (i + 1 < parts.length) next = synth(parts[i + 1]);
      if (stopFlag) break;
      await play(cur);
    }
  } finally { hud.state = 'idle'; hud.level = 0; }
}
