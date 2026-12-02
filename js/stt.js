// Premium speech-to-text: AssemblyAI Universal streaming (16 kHz PCM over WebSocket).
// The desktop app's main process hands us a 60-second token; the real key never reaches this window.
import { hud } from './hud.js';

const MODEL = 'universal-3-5-pro';
const RATE = 16000;

// AudioWorklet that turns the mic into 16-bit PCM chunks of ~50 ms.
const WORKLET = `
class PcmTap extends AudioWorkletProcessor {
  constructor() { super(); this.buf = []; }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) {
      for (let i = 0; i < ch.length; i++) this.buf.push(ch[i]);
      if (this.buf.length >= 800) {
        const out = new Int16Array(this.buf.length);
        let sum = 0;
        for (let i = 0; i < this.buf.length; i++) { const s = Math.max(-1, Math.min(1, this.buf[i])); out[i] = s < 0 ? s * 0x8000 : s * 0x7fff; sum += s * s; }
        this.port.postMessage({ pcm: out.buffer, rms: Math.sqrt(sum / this.buf.length) }, [out.buffer]);
        this.buf = [];
      }
    }
    return true;
  }
}
registerProcessor('pcm-tap', PcmTap);`;

let active = null;

export function premiumAvailable(cfg) { return !!(window.jarvis?.desktop && cfg?.has?.stt); }

// Resolves with the final text of one spoken turn ('' if nothing said). onInterim(text) for the live caption.
export async function listenPremium(onInterim, { maxMs = 30000 } = {}) {
  if (active) { stopPremium(); return ''; }
  const t = await window.jarvis.sttToken();
  if (t.error) throw new Error('Speech service: ' + t.error);

  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
  const ctx = new AudioContext({ sampleRate: RATE });
  await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' })));
  const src = ctx.createMediaStreamSource(stream);
  const tap = new AudioWorkletNode(ctx, 'pcm-tap');
  src.connect(tap);

  const params = new URLSearchParams({ sample_rate: String(RATE), speech_model: MODEL, token: t.token });
  const ws = new WebSocket(`wss://streaming.assemblyai.com/v3/ws?${params}`);
  ws.binaryType = 'arraybuffer';

  return new Promise((resolve, reject) => {
    let finalText = '', lastInterim = '', settled = false, opened = false;
    const finish = (text) => {
      if (settled) return; settled = true;
      try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'Terminate' })); } catch {}
      try { ws.close(); } catch {}
      try { tap.disconnect(); src.disconnect(); } catch {}
      stream.getTracks().forEach(tr => tr.stop());
      ctx.close();
      hud.level = 0; hud.state = 'idle'; active = null; clearTimeout(timer);
      resolve((text || '').trim());
    };
    active = { finish: () => finish(finalText || lastInterim) };
    const timer = setTimeout(() => finish(finalText || lastInterim), maxMs);

    tap.port.onmessage = (e) => {
      hud.level = Math.min(1, e.data.rms * 6);
      if (ws.readyState === 1) ws.send(e.data.pcm);
    };
    ws.onopen = () => { opened = true; hud.state = 'listening'; };
    ws.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.type === 'Turn') {
        lastInterim = m.transcript || lastInterim;
        if (onInterim) onInterim(m.transcript || '');
        if (m.end_of_turn) { finalText = m.transcript || ''; finish(finalText); }
      }
    };
    ws.onerror = () => { if (!opened && !settled) { settled = true; active = null; stream.getTracks().forEach(tr => tr.stop()); ctx.close(); hud.state = 'idle'; reject(new Error('Could not reach the speech service.')); } };
    ws.onclose = () => finish(finalText || lastInterim);
  });
}

export function stopPremium() { if (active) active.finish(); }
export function premiumListening() { return !!active; }
