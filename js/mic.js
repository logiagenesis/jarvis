// The one microphone stream. Always open (for the clap), but audio only goes to Gemini while Jarvis is awake.
import { hud } from './hud.js';
import { isSpeaking } from './audio.js';

let ctx = null, stream = null, node = null, open = false, sending = false;
let onPcm = () => {}, onClap = () => {}, onDebug = () => {};

function b64(buf) {
  const bytes = new Uint8Array(buf); let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export async function open_({ pcm, clap, debug, sensitivity = 5 }) {
  if (open) return;
  onPcm = pcm; onClap = clap; onDebug = debug || (() => {});
  // Echo cancelling on (so he doesn't hear himself); noise suppression and auto-gain off (they flatten claps).
  stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
  ctx = new AudioContext({ sampleRate: 16000 });
  await ctx.audioWorklet.addModule('js/mic-worklet.js');
  node = new AudioWorkletNode(ctx, 'mic-tap');
  node.port.postMessage({ sens: sensitivity });
  node.port.onmessage = ({ data }) => {
    if (data.clap) return onClap();
    if (data.clapCheck) return onDebug(data.clapCheck);
    if (!data.pcm) return;
    if (sending) {
      onPcm(b64(data.pcm));
      if (!isSpeaking()) { hud.state = 'listening'; hud.level = Math.min(1, data.rms * 10); }
    }
  };
  ctx.createMediaStreamSource(stream).connect(node);
  open = true;
}
export function setSending(on) {
  sending = on;
  if (!on && hud.state === 'listening') { hud.state = 'idle'; hud.level = 0; }
}
export function setSensitivity(s) { node?.port.postMessage({ sens: s }); }
export const isOpen = () => open;
export const isSending = () => sending;
