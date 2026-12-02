// Voice in (Web Speech recognition) and voice out (speechSynthesis).
// Works in Microsoft Edge and Google Chrome on Windows. Firefox has no speech recognition.
import { hud } from './hud.js';

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const voiceSupported = { listen: !!SR, speak: 'speechSynthesis' in window };

// British male voices first: Edge ships "Microsoft Ryan Online (Natural)" which suits Jarvis.
const PREFERRED = [/Ryan.*Natural/i, /Thomas.*Natural/i, /Guy.*Natural/i, /Google UK English Male/i, /George/i, /Daniel/i, /en-GB/i];

export function listVoices() {
  return new Promise((res) => {
    let v = speechSynthesis.getVoices();
    if (v.length) return res(v);
    speechSynthesis.onvoiceschanged = () => res(speechSynthesis.getVoices());
    setTimeout(() => res(speechSynthesis.getVoices()), 1500);
  });
}
export function pickVoice(voices, wanted) {
  if (wanted) { const w = voices.find(v => v.name === wanted); if (w) return w; }
  for (const re of PREFERRED) { const v = voices.find(x => re.test(x.name) || re.test(x.lang)); if (v) return v; }
  return voices.find(v => v.lang && v.lang.startsWith('en')) || voices[0];
}

let currentVoice = null, rate = 1.0, muted = false;
export function configureVoice(voice, r) { currentVoice = voice; rate = r || 1; }
export function setMuted(m) { muted = m; if (m) speechSynthesis.cancel(); }

// Long utterances get cut off in Chrome, so speak sentence by sentence.
export function speak(text) {
  return new Promise((resolve) => {
    if (muted || !voiceSupported.speak || !text) return resolve();
    speechSynthesis.cancel();
    const parts = text.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]*/g) || [text];
    let i = 0;
    hud.state = 'speaking';
    const next = () => {
      if (i >= parts.length) { hud.state = 'idle'; return resolve(); }
      const u = new SpeechSynthesisUtterance(parts[i++].trim());
      if (currentVoice) u.voice = currentVoice;
      u.rate = rate; u.pitch = 0.95;
      u.onend = next; u.onerror = next;
      speechSynthesis.speak(u);
    };
    next();
  });
}
export function stopSpeaking() { speechSynthesis.cancel(); hud.state = 'idle'; }

// --- listening ---
let rec = null, analyser = null, micStream = null, rafId = 0;

async function startMeter() {
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    analyser = ac.createAnalyser(); analyser.fftSize = 256;
    ac.createMediaStreamSource(micStream).connect(analyser);
    const buf = new Uint8Array(analyser.frequencyBinCount);
    const loop = () => {
      analyser.getByteFrequencyData(buf);
      hud.level = Math.min(1, buf.reduce((a, b) => a + b, 0) / buf.length / 90);
      rafId = requestAnimationFrame(loop);
    };
    loop();
  } catch { /* meter is cosmetic only */ }
}
function stopMeter() {
  cancelAnimationFrame(rafId); hud.level = 0;
  if (micStream) micStream.getTracks().forEach(t => t.stop());
  micStream = null;
}

// onInterim(text) while talking; resolves with the final text ('' if nothing heard)
export function listen(lang, onInterim) {
  return new Promise((resolve, reject) => {
    if (!SR) return reject(new Error('Speech recognition needs Microsoft Edge or Google Chrome.'));
    stopSpeaking();
    rec = new SR();
    rec.lang = lang || 'en-ZA'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
    let finalText = '';
    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript; else interim += r[0].transcript;
      }
      onInterim && onInterim(finalText + interim);
    };
    rec.onerror = (e) => { if (e.error !== 'no-speech' && e.error !== 'aborted') console.warn('speech error', e.error); };
    rec.onend = () => { stopMeter(); hud.state = 'idle'; rec = null; resolve(finalText.trim()); };
    hud.state = 'listening';
    startMeter();
    rec.start();
  });
}
export function stopListening() { if (rec) rec.stop(); }
export function isListening() { return !!rec; }
