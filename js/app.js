// Jarvis window. One controller: STANDBY (mic open only for the clap) <-> AWAKE (talking with Gemini).
// No text for Rory. Admin panel for Dennis only (Ctrl+Alt+Shift+A or tray).
import { hud, startBackground, startReactor } from './hud.js';
import * as audio from './audio.js';
import * as mic from './mic.js';
import { chime } from './chime.js';

const $ = (id) => document.getElementById(id);
const J = window.jarvis;
const IDLE_MS = 30000;          // back to standby after 30 s with nobody talking
let awake = false, lastActivity = 0, lastClap = 0, firstAudioAt = 0, readyAt = 0;

const touch = () => { lastActivity = Date.now(); };

async function wake(why) {
  touch();
  if (awake) return;
  awake = true;
  chime();
  J.log(`wake (${why})`);
  const ok = await J.wake();
  if (!ok) { J.log('wake failed: no Gemini session'); awake = false; return; }
  mic.setSending(true);
}
function sleep(why) {
  if (!awake) return;
  awake = false;
  mic.setSending(false);
  J.sleep();
  J.log(`standby (${why})`);
}

// Two claps between 0.15 s and 0.9 s apart = wake. While he's talking, a double clap stops him.
function onClap() {
  const now = Date.now(), gap = now - lastClap;
  J.log(`clap (gap ${gap} ms)`);
  if (gap > 150 && gap < 900) {
    lastClap = 0;
    if (audio.isSpeaking()) { audio.stopAll(); J.log('double clap: stopped speaking'); touch(); return; }
    wake('double clap');
  } else lastClap = now;
}

function tick() {
  $('clock').textContent = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
  if (awake && audio.isSpeaking()) touch();
  if (awake && Date.now() - lastActivity > IDLE_MS) sleep('30 s quiet');
}

async function openAdmin(msg = '') {
  const c = await J.config.get();
  $('a-name').value = c.name;
  $('a-key').value = ''; $('a-key').placeholder = c.hasKey ? 'saved (leave blank to keep)' : 'not set';
  $('a-voice').innerHTML = c.voices.map(v => `<option${v === c.voice ? ' selected' : ''}>${v}</option>`).join('');
  $('a-sens').value = c.clapSensitivity;
  $('a-gid').value = c.googleClientId || '';
  $('a-gsecret').value = ''; $('a-gsecret').placeholder = c.hasGoogleSecret ? 'saved (leave blank to keep)' : 'not set';
  $('a-gstatus').textContent = c.googleEmail ? 'Google: connected as ' + c.googleEmail : 'Google: not connected';
  $('a-ver').textContent = 'Version ' + c.version;
  $('a-status').textContent = msg;
  $('admin').hidden = false;
}

// If the settings could not be read at start-up, keep trying quietly in the background.
let retryTimer = null;
function retryLater() {
  if (retryTimer) return;
  retryTimer = setTimeout(async () => { retryTimer = null; const ok = await J.ready(); if (ok) { awake = true; touch(); mic.setSending(true); } }, 15000);
}

async function init() {
  startBackground($('bg')); startReactor($('reactor'));
  tick(); setInterval(tick, 1000);
  const cfg = await J.config.get();

  J.on('jarvis:audio', (b64) => {
    if (!firstAudioAt) { firstAudioAt = performance.now(); J.log(`first sound ${Math.round(firstAudioAt - readyAt)} ms after window ready`); }
    touch(); audio.play(b64);
  });
  J.on('jarvis:interrupted', () => audio.stopAll());
  J.on('jarvis:heard', () => touch());
  J.on('jarvis:state', (s) => {
    // Never show the setup panel on its own: Rory must not see it. Dennis opens it with Ctrl+Alt+Shift+A.
    if (s === 'nokey') { J.log('no key: staying quiet, admin not opened'); retryLater(); }
    if (s === 'offline' && awake) { awake = false; mic.setSending(false); }
  });
  J.on('jarvis:admin', () => openAdmin());
  J.on('jarvis:wake-req', () => wake('hotkey'));

  $('a-close').onclick = () => { $('admin').hidden = true; };
  $('a-gconnect').onclick = async () => {
    $('a-gstatus').textContent = 'Saving, then opening Google sign-in in your browser…';
    await J.config.set({ googleClientId: $('a-gid').value, googleClientSecret: $('a-gsecret').value });
    $('a-gsecret').value = '';
    const r = await J.google.connect();
    $('a-gstatus').textContent = r.error ? 'Google: ' + r.error : 'Google: connected as ' + r.email;
  };
  $('a-gdisconnect').onclick = async () => { await J.google.disconnect(); $('a-gstatus').textContent = 'Google: not connected'; };
  $('a-sens').oninput = () => mic.setSensitivity(Number($('a-sens').value));
  $('a-save').onclick = async () => {
    $('a-status').textContent = 'Saving…';
    try {
      await J.config.set({ name: $('a-name').value, voice: $('a-voice').value, geminiKey: $('a-key').value, clapSensitivity: Number($('a-sens').value) });
      $('a-key').value = '';
      $('a-status').textContent = 'Saved. Jarvis should speak now.';
      firstAudioAt = 0; readyAt = performance.now();
      awake = false; await J.greet(); awake = true; touch(); mic.setSending(true);
    } catch (e) { $('a-status').textContent = 'Could not save: ' + e.message; }
  };

  try {
    await mic.open_({ pcm: (b) => J.mic(b), clap: onClap, debug: (d) => J.log('clap check ' + JSON.stringify(d)), sensitivity: cfg.clapSensitivity });
    J.log('mic open');
  } catch (e) { J.log('mic failed: ' + e.message); }

  // On start-up: greet, then listen for 30 s, then standby.
  readyAt = performance.now();
  hud.state = 'thinking';
  const ok = await J.ready();
  if (ok) { awake = true; touch(); mic.setSending(true); }
  else hud.state = 'idle';
}
init();
