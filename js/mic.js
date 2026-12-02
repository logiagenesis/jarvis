// Microphone → Gemini. One stream, echo cancelling on, 16 kHz PCM sent in 100 ms chunks.
import { hud } from './hud.js';
import { isSpeaking } from './audio.js';

let ctx = null, stream = null, node = null, on = false;

function b64(buf) {
  const bytes = new Uint8Array(buf); let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export async function start(send) {
  if (on) return;
  stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
  ctx = new AudioContext({ sampleRate: 16000 });
  await ctx.audioWorklet.addModule('js/mic-worklet.js');
  node = new AudioWorkletNode(ctx, 'mic-tap');
  node.port.onmessage = ({ data }) => {
    if (!on) return;
    send(b64(data.pcm));
    if (!isSpeaking()) { hud.state = 'listening'; hud.level = Math.min(1, data.rms * 6); }
  };
  ctx.createMediaStreamSource(stream).connect(node);
  on = true;
}

export function stop() {
  on = false;
  try { stream?.getTracks().forEach(t => t.stop()); } catch {}
  try { ctx?.close(); } catch {}
  ctx = stream = node = null;
  if (hud.state === 'listening') { hud.state = 'idle'; hud.level = 0; }
}
export const isOn = () => on;
