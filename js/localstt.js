// Free speech-to-text that runs on this PC: OpenAI Whisper (base.en) via transformers.js.
// No account, no key, no Google. The model (~80 MB) downloads once from Hugging Face and is cached.
import { hud } from './hud.js';

const LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
const MODEL = 'Xenova/whisper-base.en';
const RATE = 16000;
let asrPromise = null;
let active = null;

export function warmUp() {
  if (!asrPromise) asrPromise = import(LIB).then(({ pipeline, env }) => {
    env.allowLocalModels = false;
    return pipeline('automatic-speech-recognition', MODEL, { dtype: 'q8', device: 'wasm' });
  });
  asrPromise.catch(() => { asrPromise = null; }); // retry next time if offline
  return asrPromise;
}

const cleanText = (t) => String(t || '').replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();

export async function transcribe(float32) {
  const asr = await warmUp();
  const out = await asr(float32, { language: 'english' }).catch(() => asr(float32));
  return cleanText(out?.text);
}

export function localListening() { return !!active; }
export function stopLocal() { if (active) active.stop(); }

// Records one spoken turn (starts when you speak, ends after ~1.2 s of silence) and transcribes it.
export async function listenLocal(onInterim, { maxMs = 20000, waitMs = 7000 } = {}) {
  if (active) { stopLocal(); return ''; }
  const asrReady = warmUp();
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
  const ctx = new AudioContext({ sampleRate: RATE });
  const src = ctx.createMediaStreamSource(stream);
  const proc = ctx.createScriptProcessor(2048, 1, 1);
  const chunks = [];
  let started = false, lastVoice = 0;
  const t0 = performance.now();
  hud.state = 'listening';
  onInterim && onInterim('Listening…');

  const audio = await new Promise((resolve) => {
    let done = false;
    const finish = () => { if (done) return; done = true; resolve(chunks); };
    active = { stop: finish };
    proc.onaudioprocess = (e) => {
      const ch = e.inputBuffer.getChannelData(0);
      let sum = 0; for (let i = 0; i < ch.length; i++) sum += ch[i] * ch[i];
      const rms = Math.sqrt(sum / ch.length);
      const now = performance.now();
      if (rms > 0.015) { started = true; lastVoice = now; }
      if (started) chunks.push(new Float32Array(ch));
      if (!started && now - t0 > waitMs) finish();
      if (started && now - lastVoice > 1200) finish();
      if (now - t0 > maxMs) finish();
    };
    src.connect(proc); proc.connect(ctx.destination);
  });

  proc.disconnect(); src.disconnect(); stream.getTracks().forEach(t => t.stop()); ctx.close().catch(() => {});
  active = null;
  if (!audio.length) { hud.state = 'idle'; return ''; }
  const len = audio.reduce((n, c) => n + c.length, 0);
  const all = new Float32Array(len); let o = 0; for (const c of audio) { all.set(c, o); o += c.length; }
  hud.state = 'thinking';
  onInterim && onInterim('…');
  try { await asrReady; return await transcribe(all); }
  finally { hud.state = 'idle'; }
}

// Decode an audio file (any format Chromium reads) to 16 kHz mono for testing.
export async function fileToPcm(url) {
  const buf = await (await fetch(url)).arrayBuffer();
  const tmp = new AudioContext();
  const decoded = await tmp.decodeAudioData(buf); tmp.close();
  const off = new OfflineAudioContext(1, Math.ceil(decoded.duration * RATE), RATE);
  const s = off.createBufferSource(); s.buffer = decoded; s.connect(off.destination); s.start();
  return (await off.startRendering()).getChannelData(0);
}
