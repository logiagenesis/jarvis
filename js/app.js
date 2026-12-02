// Jarvis window: orb, clock, sound. No text for Rory. Admin panel for Dennis only.
import { hud, startBackground, startReactor } from './hud.js';
import * as audio from './audio.js';
import * as mic from './mic.js';

const $ = (id) => document.getElementById(id);
const J = window.jarvis;
let firstAudioAt = 0, readyAt = 0;

function tick() {
  $('clock').textContent = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
}

async function openAdmin(msg = '') {
  const c = await J.config.get();
  $('a-name').value = c.name;
  $('a-key').value = ''; $('a-key').placeholder = c.hasKey ? 'saved (leave blank to keep)' : 'not set';
  $('a-voice').innerHTML = c.voices.map(v => `<option${v === c.voice ? ' selected' : ''}>${v}</option>`).join('');
  $('a-ver').textContent = 'Version ' + c.version;
  $('a-status').textContent = msg;
  $('admin').hidden = false;
}

async function startMic() {
  if (mic.isOn()) return;
  try { await mic.start((b64) => J.mic(b64)); J.log('mic on'); }
  catch (e) { J.log('mic failed: ' + e.message); }
}

async function init() {
  startBackground($('bg')); startReactor($('reactor'));
  tick(); setInterval(tick, 1000);

  J.on('jarvis:audio', (b64) => {
    if (!firstAudioAt) { firstAudioAt = performance.now(); J.log(`first sound ${Math.round(firstAudioAt - readyAt)} ms after window ready`); }
    audio.play(b64);
  });
  J.on('jarvis:interrupted', () => audio.stopAll());
  J.on('jarvis:turn-done', () => J.log('turn complete'));
  J.on('jarvis:state', (s) => {
    if (s === 'nokey') openAdmin('Paste the Gemini API key to wake Jarvis.');
    if (s === 'offline') { mic.stop(); hud.state = 'idle'; }
    if (s === 'live') startMic();
  });
  J.on('jarvis:admin', () => openAdmin());

  $('a-close').onclick = () => { $('admin').hidden = true; };
  $('a-save').onclick = async () => {
    $('a-status').textContent = 'Saving…';
    try {
      await J.config.set({ name: $('a-name').value, voice: $('a-voice').value, geminiKey: $('a-key').value });
      $('a-key').value = '';
      $('a-status').textContent = 'Saved. Jarvis should speak now.';
      firstAudioAt = 0; readyAt = performance.now();
      await J.greet();
    } catch (e) { $('a-status').textContent = 'Could not save: ' + e.message; }
  };

  readyAt = performance.now();
  hud.state = 'thinking';
  await J.ready();
  if (!audio.isSpeaking()) setTimeout(() => { if (hud.state === 'thinking') hud.state = 'idle'; }, 8000);
}
init();
