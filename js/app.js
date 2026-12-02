import { load, save, remove, settings, saveSettings, todayKey, nowSAST, uid } from './store.js';
import { hud, startBackground, startReactor, enableTilt } from './hud.js';
import * as voice from './voice.js';
import * as stt from './stt.js';
import * as clap from './clap.js';
import * as localstt from './localstt.js';
import * as localtts from './localtts.js';
import * as music from './music.js';
import { PERSONA, converse } from './brain.js';
import { DEMO_CAL, DEMO_MAIL, DEMO_SITES } from './demo.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const PRICES = { 'claude-sonnet-5-5': [2, 10], 'claude-opus-5-5': [4, 20] }; // USD per million tokens, platform.claude.com

const DESKTOP = !!window.jarvis?.desktop;
let S = settings();          // local, non-secret settings (name, voice, rate…)
let CFG = { has: {} };       // desktop config from the main process (secrets stay there)
let cal = [], mail = [], live = false, busy = false;

// ---------- data stores ----------
const sites = () => load('sites', null) || DEMO_SITES;
const tasks = () => load('tasks', []);
const issues = () => load('issues', []);
const memory = () => load('memory', []);
const historyKey = () => 'history.' + todayKey();
// Drop anything that is machine text (tool calls / JSON) instead of words a person said.
const isJunk = (m) => typeof m?.content !== 'string' || /"tool_calls"|"input"\s*:|^\s*[\[{]/.test(m.content);
const history = () => {
  const h = load(historyKey(), []);
  const clean = h.filter(m => !isJunk(m));
  if (clean.length !== h.length) save(historyKey(), clean);
  return clean;
};

// ---------- rendering ----------
function renderCal() {
  $('cal-src').textContent = live ? 'GOOGLE' : 'DEMO';
  $('cal').innerHTML = cal.length ? cal.map(e =>
    `<li><span class="t">${esc(e.time)}${e.end ? '–' + esc(e.end) : ''}</span>${esc(e.title)}<span class="sub">${esc([e.where, e.who].filter(Boolean).join(' · '))}</span></li>`
  ).join('') : '<div class="empty">Nothing in the calendar today.</div>';
}
function renderTasks() {
  const t = tasks().filter(x => !x.done || Date.now() - (x.doneAt || 0) < 3600e3);
  $('task-count').textContent = tasks().filter(x => !x.done).length + ' OPEN';
  $('tasks').innerHTML = t.length ? t.map(x =>
    `<li class="${x.done ? 'done' : ''}"><span class="x" data-task="${x.id}" title="Done">✓</span>${esc(x.text)}<span class="sub">${esc([x.site, x.due].filter(Boolean).join(' · '))}</span></li>`
  ).join('') : '<div class="empty">No open tasks.</div>';
}
function renderBoard() {
  $('mail-src').textContent = live ? 'GMAIL' : 'DEMO';
  const b = load('board.' + todayKey(), null);
  if (!b) { $('board').innerHTML = '<div class="empty">Say "brief me" or press BRIEF ME and Jarvis will sort your inbox.</div>'; return; }
  const link = (it) => { const m = mail.find(x => x.id === it.email_id); return m?.link && m.link.startsWith('https://') ? `<a href="${esc(m.link)}" target="_blank" rel="noopener">${esc(it.title)}</a>` : esc(it.title); };
  const bucket = (cls, label, arr) => `<div class="bucket ${cls}"><h5>${label} (${arr.length})</h5>${arr.map(it =>
    `<div class="bitem">${link(it)}${it.why ? `<span class="why">${esc(it.why)}</span>` : ''}</div>`).join('') || '<div class="empty">—</div>'}</div>`;
  $('board').innerHTML = bucket('urgent', 'URGENT', b.urgent || []) + bucket('today', 'TODAY', b.today || []) + bucket('fyi', 'FYI', b.fyi || []);
}
function renderSites() {
  const iss = issues().filter(i => i.open);
  const known = sites();
  const names = [...known.map(s => s.name), ...iss.map(i => i.site).filter(n => !known.some(s => s.name.toLowerCase() === n.toLowerCase()))];
  const uniq = [...new Set(names)];
  $('sites').innerHTML = uniq.map(n => {
    const s = known.find(k => k.name === n) || { name: n };
    const mine = iss.filter(i => i.site.toLowerCase() === n.toLowerCase());
    return `<div class="site"><div class="site-name">${esc(n)}</div>
      <div class="site-meta">${esc([s.foreman, s.phone].filter(Boolean).join(' · ')) || '&nbsp;'}</div>
      ${mine.map(i => `<div class="issue ${i.severity}"><span class="x" data-issue="${i.id}" title="Sorted">✓</span>${esc(i.issue)}</div>`).join('') || '<div class="empty">No open issues.</div>'}</div>`;
  }).join('') || '<div class="empty">Add your sites in Settings.</div>';
}
function renderLog() {
  const h = history();
  $('log').innerHTML = h.map(m => `<div class="msg ${m.role === 'user' ? 'user' : 'jarvis'}"><span class="who">${m.role === 'user' ? esc(userName().toUpperCase()) : 'JARVIS'}</span>${esc(m.content)}</div>`).join('');
  $('log').scrollTop = 1e9;
}
function sysLine(text) {
  const d = document.createElement('div'); d.className = 'msg sys'; d.innerHTML = `<span class="who">SYSTEM</span>${esc(text)}`;
  $('log').appendChild(d); $('log').scrollTop = 1e9;
}
function renderAll() { renderCal(); renderTasks(); renderBoard(); renderSites(); renderLog(); chips(); }

function chips() {
  const b = $('chip-brain');
  const brainOn = DESKTOP ? CFG.has.claude : !!S.apiKey;
  b.textContent = 'BRAIN: ' + (brainOn ? (DESKTOP && CFG.has.claudeVia === 'plan' ? 'CLAUDE PLAN' : model().replace('claude-', '').toUpperCase()) : 'NO KEY');
  b.className = 'chip ' + (brainOn ? 'ok' : 'warn');
  const m = $('chip-google');
  m.textContent = 'GOOGLE: ' + (live ? 'CONNECTED' : 'DEMO DATA'); m.className = 'chip ' + (live ? 'ok' : 'warn');
}
function stateLabel() {
  $('state-label').textContent = { idle: 'STANDBY', listening: 'LISTENING', thinking: 'PROCESSING', speaking: 'SPEAKING' }[hud.state] || '';
  $('btn-mic').classList.toggle('live', hud.state === 'listening');
  $('chip-mic').textContent = 'MIC: ' + (hud.state === 'listening' ? 'LIVE' : 'OFF') + (stt.premiumAvailable(CFG) ? ' · HD' : '');
  $('chip-mic').className = 'chip ' + (hud.state === 'listening' ? 'live' : '');
  requestAnimationFrame(stateLabel);
}
function tick() {
  const now = new Date();
  $('clock-time').textContent = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(now);
  $('clock-date').textContent = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', weekday: 'long', day: 'numeric', month: 'long' }).format(now).toUpperCase();
}

// ---------- data loading ----------
const model = () => (DESKTOP ? CFG.model : S.model) || 'claude-sonnet-5-5';
const userName = () => (DESKTOP ? CFG.name : S.name) || 'Rory';
const brainReady = () => (DESKTOP ? !!CFG.has.claude : !!S.apiKey);

async function gcall(method, args) {
  const r = await window.jarvis.google.call(method, args);
  if (r.error) throw new Error(r.error);
  return r.data;
}
async function loadData() {
  live = false;
  if (DESKTOP && CFG.has.google) {
    try {
      [cal, mail] = await Promise.all([gcall('today'), gcall('mail', { hours: 36 })]);
      live = true;
    } catch (e) { sysLine('Google read failed: ' + e.message + ' — showing demo data.'); }
  }
  if (!live) { cal = DEMO_CAL; mail = DEMO_MAIL; }
  renderAll();
}

function fmtTime(iso) {
  return new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));
}
function contextText() {
  const iss = issues().filter(i => i.open), tk = tasks().filter(t => !t.done);
  return `CONTEXT (${live ? 'LIVE data from his Google Workspace' : 'DEMO data: tell him this is sample data, not his real inbox'})
Now: ${nowSAST()} (South African time)

CALENDAR TODAY:
${cal.map(e => `- ${e.time}${e.end ? '-' + e.end : ''} ${e.title}${e.where ? ' @ ' + e.where : ''}${e.who ? ' (organiser ' + e.who + ')' : ''}`).join('\n') || '- nothing scheduled'}

INBOX, last 36 hours, newest first:
${mail.map(m => `- [${m.id}] ${fmtTime(m.received)} | from ${m.from}${m.fromAddr ? ' <' + m.fromAddr + '>' : ''} | ${m.subject}${m.unread ? ' | UNREAD' : ''}${m.important ? ' | HIGH IMPORTANCE' : ''}\n  ${m.preview.replace(/\s+/g, ' ')}`).join('\n') || '- no new mail'}

ACTIVE SITES:
${sites().map(s => `- ${s.name}${s.foreman ? ', foreman ' + s.foreman : ''}${s.phone ? ', ' + s.phone : ''}`).join('\n')}

OPEN SITE ISSUES:
${iss.map(i => `- ${i.site}: ${i.issue} [${i.severity}] logged ${fmtTime(i.at)}`).join('\n') || '- none'}

OPEN TASKS:
${tk.map(t => `- ${t.text}${t.site ? ' (' + t.site + ')' : ''}${t.due ? ' due ' + t.due : ''}`).join('\n') || '- none'}

THINGS TO REMEMBER ABOUT ${userName().toUpperCase()}:
${memory().map(m => '- ' + m).join('\n') || '- nothing yet'}`;
}

// ---------- tools Jarvis can use ----------
async function runTool(name, input) {
  const find = (arr, match, field) => arr.find(x => (x[field] || '').toLowerCase().includes(String(match).toLowerCase()));
  switch (name) {
    case 'update_board': save('board.' + todayKey(), input); renderBoard(); return 'Board updated.';
    case 'add_task': { const t = tasks(); t.push({ id: uid(), text: input.text, site: input.site || '', due: input.due || '', done: false, at: new Date().toISOString() }); save('tasks', t); renderTasks(); return 'Task added.'; }
    case 'complete_task': { const t = tasks(); const x = find(t.filter(y => !y.done), input.match, 'text'); if (!x) return 'No open task matched.'; x.done = true; x.doneAt = Date.now(); save('tasks', t); renderTasks(); return 'Done: ' + x.text; }
    case 'log_site_issue': {
      const i = issues(); i.push({ id: uid(), site: input.site, issue: input.issue, severity: input.severity, open: true, at: new Date().toISOString() }); save('issues', i); renderSites();
      if (DESKTOP && (input.severity === 'critical' || input.severity === 'high')) window.jarvis.notify('Site issue: ' + input.site, input.issue);
      return 'Issue logged.';
    }
    case 'resolve_site_issue': { const i = issues(); const x = find(i.filter(y => y.open), input.match, 'issue'); if (!x) return 'No open issue matched.'; x.open = false; save('issues', i); renderSites(); return 'Resolved: ' + x.issue; }
    case 'read_email': case 'find_contact': case 'search_drive': case 'draft_email': {
      if (!(DESKTOP && CFG.has.google)) return 'Google is not connected yet, so I cannot do that.';
      const map = { read_email: ['email', { id: input.id }], find_contact: ['contacts', { query: input.query }], search_drive: ['drive', { query: input.query }], draft_email: ['draft', input] };
      const [method, args] = map[name];
      const data = await gcall(method, args);
      return JSON.stringify(data).slice(0, 8000);
    }
    case 'set_morning_music': case 'play_music': {
      if (!DESKTOP) return 'Music only works in the desktop app.';
      const files = await window.jarvis.music.list();
      if (!files.length) return 'No music folder is set up yet. It is chosen in the admin section under Morning.';
      const pick = input.query ? music.matchTrack(files, input.query) : CFG.morningTrack;
      if (!pick) return 'No track matched. Tracks available: ' + files.slice(0, 30).join('; ');
      if (name === 'set_morning_music') { CFG = await window.jarvis.config.set({ morningTrack: pick }); return 'Morning music is now: ' + pick; }
      await music.playTrack(pick, { volume: CFG.musicVolume ?? 0.6, seconds: 0 }); return 'Playing: ' + pick;
    }
    case 'stop_music': music.stopMusic(); return 'Music stopped.';
    case 'set_clap_wake': {
      if (!DESKTOP) return 'Clap-to-wake only works in the desktop app.';
      const patch = {};
      if (typeof input.enabled === 'boolean') patch.clapEnabled = input.enabled;
      if (input.sensitivity) patch.clapSensitivity = input.sensitivity;
      CFG = await window.jarvis.config.set(patch); await applyClap();
      return `Clap-to-wake is ${CFG.clapEnabled ? 'on' : 'off'}, sensitivity ${CFG.clapSensitivity}.`;
    }
    case 'remember': { const m = memory(); m.push(input.fact); save('memory', m); return 'Remembered.'; }
    default: return 'Unknown tool.';
  }
}

// ---------- conversation ----------
async function ask(userText, { effort = 'low', silentUser = false } = {}) {
  if (!userText || busy) return;
  if (!brainReady()) {
    const msg = 'I have no brain connected yet, sir. The Claude key still needs to go into Settings.';
    $('caption').textContent = msg; await voice.speak(msg); return;
  }
  busy = true; voice.stopSpeaking();
  const hist = history();
  if (!silentUser) { hist.push({ role: 'user', content: userText }); save(historyKey(), hist); renderLog(); }
  hud.state = 'thinking'; $('caption').textContent = '…';
  try {
    const prior = cleanHistory(hist.slice(silentUser ? -30 : -31, silentUser ? undefined : -1));
    const { text, usage } = await converse({
      apiKey: S.apiKey, model: model(), staticPrompt: PERSONA(userName()), contextText: contextText(),
      history: prior, userText, runTool, effort,
      onToolUse: (n) => sysLine('Jarvis › ' + n.replace(/_/g, ' ')),
    });
    const reply = text || 'Done, sir.';
    const h2 = history(); if (!isJunk({ content: reply })) { h2.push({ role: 'assistant', content: reply }); save(historyKey(), h2); }
    trackUsage(usage);
    renderLog(); $('caption').textContent = reply;
    hud.state = 'idle'; busy = false;
    await voice.speak(reply);
    if ($('tg-handsfree').checked) startListening();
  } catch (e) {
    hud.state = 'idle'; busy = false;
    let msg = 'Something went wrong talking to my brain: ' + e.message;
    if (e.status === 401) msg = 'My API key was rejected, sir. Please check it in Settings.';
    else if (e.status === 429) msg = 'I am being rate limited. Give me a moment and ask again.';
    else if (/credit/i.test(e.message)) msg = 'My API credits have run out, sir. They need topping up on the Claude platform.';
    else if (e instanceof TypeError) msg = 'I cannot reach the internet right now, sir.';
    sysLine(msg); $('caption').textContent = msg; voice.speak(msg);
  }
}

// API wants user/assistant turns alternating, starting with the user.
function cleanHistory(h) {
  const out = [];
  for (const m of h) {
    if (!out.length && m.role !== 'user') continue;
    const last = out[out.length - 1];
    if (last && last.role === m.role) last.content += '\n' + m.content;
    else out.push({ role: m.role, content: m.content });
  }
  if (out.length && out[out.length - 1].role === 'user') out.pop(); // the new message is added separately
  return out;
}

function trackUsage(u) {
  const k = 'usage.' + todayKey(); const t = load(k, { input: 0, output: 0, usd: 0 });
  t.input += u.input; t.output += u.output;
  const p = PRICES[model()]; if (p) t.usd += (u.input * p[0] + u.output * p[1]) / 1e6;
  save(k, t);
}

function briefingPrompt() {
  return `Morning briefing please. First call update_board to sort my inbox and calendar into urgent, today and fyi (skip newsletters and statements into fyi). If any email is about a site problem, also log it with log_site_issue, and add a task for any quote I owe someone. Then talk me through it: greet me, the one or two things that need me first, my meetings in order, then anything else worth knowing. Keep it to about a minute of speaking.`;
}
async function brief() {
  sysLine('Running morning briefing…');
  await ask(briefingPrompt(), { effort: 'medium' });
  // show a short label in the log instead of the long instruction
  const h = history(); const i = h.findIndex(m => m.role === 'user' && m.content === briefingPrompt());
  if (i >= 0) { h[i].content = '(Brief me)'; save(historyKey(), h); renderLog(); }
  save('briefed', todayKey());
}

async function startListening() {
  if (voice.isListening()) { voice.stopListening(); return; }
  if (stt.premiumListening()) { stt.stopPremium(); return; }
  if (localstt.localListening()) { localstt.stopLocal(); return; }
  if (busy) return;
  voice.stopSpeaking(); music.duck(true, CFG.musicVolume ?? 0.6);
  try {
    const onInterim = (t) => { $('caption').textContent = t; };
    const said = stt.premiumAvailable(CFG) ? await stt.listenPremium(onInterim)
      : DESKTOP ? await localstt.listenLocal(onInterim)
      : await voice.listen(S.lang, onInterim);
    if (said) { $('caption').textContent = said; await route(said); }
    else { $('caption').textContent = "I didn't catch that, sir."; }
  } catch (e) { console.warn('listen failed:', e.message); $('caption').textContent = "My hearing isn't working right now, sir."; }
  finally { if (hud.state === 'listening') hud.state = 'idle'; music.duck(false, CFG.musicVolume ?? 0.6); }
}
async function route(text) {
  if (/^(jarvis[, ]*)?(brief me|morning brief(ing)?|give me my briefing)\b/i.test(text.trim())) return brief();
  return ask(text);
}

// ---------- settings ----------
const SECRET_INPUTS = { 's-key': 'anthropicKey', 's-aai': 'assemblyKey', 's-eleven': 'elevenKey', 's-gsecret': 'googleClientSecret' };
const HAS_FOR = { 's-key': 'claude', 's-aai': 'stt', 's-eleven': 'tts', 's-gsecret': 'googleApp' };

async function openSettings() {
  $('s-model').value = model(); $('s-name').value = userName();
  $('s-lang').value = S.lang; $('s-rate').value = S.rate;
  $('s-sites').value = (load('sites', null) || []).map(s => [s.name, s.foreman, s.phone].join(' | ')).join('\n');
  $('s-memory').value = memory().join('\n');
  document.querySelectorAll('.desktop-only').forEach(el => el.hidden = !DESKTOP);
  document.querySelectorAll('.browser-only').forEach(el => el.hidden = DESKTOP);
  document.querySelector('#admin-tabs button.on')?.click(); // show only the selected admin tab
  if (DESKTOP) {
    CFG = await window.jarvis.config.get();
    for (const [id] of Object.entries(SECRET_INPUTS)) { $(id).value = ''; $(id).placeholder = CFG.has[HAS_FOR[id]] ? 'saved ✓ (leave blank to keep)' : 'not set'; }
    $('s-voiceid').value = CFG.elevenVoiceId || ''; $('s-gclient').value = CFG.googleClientId || '';
    $('s-hotkey').value = CFG.hotkey || ''; $('s-autostart').checked = !!CFG.autoStart;
    $('s-gstatus').textContent = CFG.has.google ? `Connected as ${CFG.googleEmail || 'Google account'}` : 'Not connected';
    $('s-clap').checked = !!CFG.clapEnabled; $('s-clapsens').value = CFG.clapSensitivity || 5; $('s-hello').checked = !!CFG.helloLock;
    $('s-music-on').checked = !!CFG.morningMusicOn; $('s-music-secs').value = CFG.musicSeconds ?? 20; $('s-music-vol').value = CFG.musicVolume ?? 0.6;
    await refreshMusicUI();
    $('a-version').textContent = 'v' + (CFG.version || '');
  } else {
    $('s-key').value = S.apiKey;
  }
  const u = load('usage.' + todayKey(), { input: 0, output: 0, usd: 0 });
  $('s-usage').textContent = `${u.input.toLocaleString()} tokens in, ${u.output.toLocaleString()} out` + (u.usd ? ` — about $${u.usd.toFixed(2)} so far today` : '');
  const voices = voice.voiceSupported.speak ? await voice.listVoices() : [];
  const cur = voice.pickVoice(voices, S.voice);
  $('s-voice').innerHTML = voices.filter(v => v.lang?.startsWith('en')).map(v => `<option ${v === cur ? 'selected' : ''}>${esc(v.name)}</option>`).join('');
  $('settings').hidden = false;
}
async function saveSettingsForm() {
  S = { ...S, model: $('s-model').value, name: $('s-name').value.trim() || 'Rory', lang: $('s-lang').value,
    rate: parseFloat($('s-rate').value) || 1, voice: $('s-voice').value };
  if (DESKTOP) {
    const patch = { model: S.model, name: S.name, elevenVoiceId: $('s-voiceid').value.trim(), googleClientId: $('s-gclient').value.trim(),
      hotkey: $('s-hotkey').value.trim(), autoStart: $('s-autostart').checked,
      clapEnabled: $('s-clap').checked, clapSensitivity: parseInt($('s-clapsens').value, 10) || 5, helloLock: $('s-hello').checked,
      morningMusicOn: $('s-music-on').checked, morningTrack: $('s-track').value || '',
      musicSeconds: Math.max(0, parseInt($('s-music-secs').value, 10) || 0), musicVolume: parseFloat($('s-music-vol').value) || 0.6 };
    for (const [id, key] of Object.entries(SECRET_INPUTS)) { const v = $(id).value.trim(); if (v) patch[key] = v; }
    CFG = await window.jarvis.config.set(patch);
    await applyClap();
  } else {
    S.apiKey = $('s-key').value.trim();
  }
  saveSettings(S);
  const lines = $('s-sites').value.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length) save('sites', lines.map(l => { const [name, foreman = '', phone = ''] = l.split('|').map(x => x.trim()); return { name, foreman, phone }; }));
  else remove('sites');
  save('memory', $('s-memory').value.split('\n').map(l => l.trim()).filter(Boolean));
  await applyVoice();
  $('settings').hidden = true; renderAll();
}
async function refreshMusicUI() {
  $('s-music-folder').textContent = CFG.musicFolder ? 'Folder: ' + CFG.musicFolder : 'No music folder chosen';
  const files = await window.jarvis.music.list();
  $('s-track').innerHTML = files.length ? files.map(f => `<option ${f === CFG.morningTrack ? 'selected' : ''}>${esc(f)}</option>`).join('') : '<option value="">(no music files found)</option>';
}
async function applyVoice() {
  voice.setPremiumTTS(DESKTOP && !!CFG.has.tts);
  if (!voice.voiceSupported.speak) return;
  const v = await voice.listVoices();
  voice.configureVoice(voice.pickVoice(v, S.voice), S.rate);
}

// ---------- boot ----------
function greeting() {
  const hr = +new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', hour: '2-digit', hour12: false }).format(new Date());
  return hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
}
async function bootSequence() {
  const lines = ['Initialising core…', 'Loading Urbanac site registry…',
    `Google Workspace: ${live ? 'linked' : 'demo data'}…`,
    `Voice: ${stt.premiumAvailable(CFG) ? 'HD speech recognition' : 'standard'} / ${CFG.has?.tts ? 'HD voice' : 'Windows voice'}`,
    `Brain: ${brainReady() ? model() : 'not connected'}`, 'All systems nominal.'];
  for (const l of lines) {
    for (const ch of '> ' + l + '\n') { $('bootlog').textContent += ch; await new Promise(r => setTimeout(r, 10)); }
    await new Promise(r => setTimeout(r, 100));
  }
  if (DESKTOP) {
    await applyClap();
    if (CFG.clapEnabled) return standby();   // wait for clap-clap
    return engage();                          // the desktop app may speak straight away, no click needed
  }
  $('engage').hidden = false; $('boothint').hidden = false;
}

let engaged = false, hudShown = false;
function revealHud() {
  if (hudShown) return; hudShown = true;
  $('boot').classList.add('gone');
  const panels = [...document.querySelectorAll('#hud .panel')];
  panels.forEach((p, i) => { p.style.transitionDelay = (0.25 + i * 0.12) + 's'; });
  setTimeout(() => document.body.classList.remove('preboot'), 150);
  setTimeout(() => panels.forEach(p => { p.style.transitionDelay = ''; }), 2500);
}
// Desktop with clap-to-wake: show the HUD quietly and wait for clap-clap (or the hotkey / a click on the orb).
function standby() {
  revealHud();
  $('caption').textContent = `Standing by. Clap twice${CFG.hotkey ? ', or press ' + CFG.hotkey.replace(/Control/, 'Ctrl') : ''}.`;
}
async function engage() {
  if (engaged) return; engaged = true;
  revealHud();
  await applyVoice();
  const firstToday = load('briefed', '') !== todayKey();
  let musicOn = false;
  if (DESKTOP && CFG.morningMusicOn && CFG.morningTrack && load('music-day', '') !== todayKey()) {
    musicOn = await music.playTrack(CFG.morningTrack, { volume: CFG.musicVolume ?? 0.6, seconds: CFG.musicSeconds ?? 20 });
    if (musicOn) { save('music-day', todayKey()); await new Promise(r => setTimeout(r, 4000)); }
  }
  const g = `${greeting()}, ${userName()}. Jarvis online.` + (!brainReady() ? ' I still need my Claude key before I can think, sir. It goes in the admin section.' : firstToday ? ' Shall we go through your day? Give me a moment.' : ' What do you need?');
  $('caption').textContent = g;
  if (musicOn) music.duck(true, CFG.musicVolume ?? 0.6);
  await voice.speak(g);
  if (brainReady() && firstToday) { music.fadeOutMusic(); await brief(); }
  else { if (musicOn) music.duck(false, CFG.musicVolume ?? 0.6); if ($('tg-handsfree').checked) startListening(); }
}
// Clap-clap, hotkey or tray: wake Jarvis (first time) or start listening (already awake).
async function wake() {
  if (DESKTOP) window.jarvis.wake();
  if (DESKTOP && CFG.helloLock) {
    sysLine('Windows Hello: confirm it is you.');
    const v = await window.jarvis.hello();
    if (!v.ok) { sysLine('Not verified (' + v.note + '). Jarvis stays locked.'); return; }
  }
  if (!engaged) return engage();
  if (!busy) startListening();
}
async function applyClap() {
  if (!DESKTOP) return;
  if (CFG.clapEnabled) {
    try { await clap.startClapListener(() => { sysLine('Clap clap detected.'); wake(); }, { sensitivity: CFG.clapSensitivity || 5, onLevel: (v) => { const m = $('clap-meter'); if (m) m.style.width = Math.min(100, v * 100) + '%'; } }); }
    catch (e) { sysLine('Clap listener could not start: ' + e.message); }
  } else await clap.stopClapListener();
}

// Dev self-test: JARVIS_SELFTEST_AUDIO=<file> runs audio → speech-to-text → Claude → reply and logs each step.
async function selfTest(file) {
  try {
    const t0 = Date.now();
    const pcm = await localstt.fileToPcm('file:///' + file.replace(/\\/g, '/'));
    const said = await localstt.transcribe(pcm);
    console.warn('[selftest] heard:', JSON.stringify(said), 'stt_ms=', Date.now() - t0);
    const t1 = Date.now();
    await route(said);
    console.warn('[selftest] reply:', JSON.stringify($('caption').textContent), 'brain_ms=', Date.now() - t1);
    const t2 = Date.now(); await voice.speak($('caption').textContent);
    console.warn('[selftest] spoke, tts_ms=', Date.now() - t2);
  } catch (e) { console.warn('[selftest] FAILED', e.message); }
}

async function init() {
  startBackground($('bg')); startReactor($('reactor')); stateLabel();
  enableTilt('#hud .panel, #topbar, .inputbar', 5);
  tick(); setInterval(tick, 1000);
  $('tg-handsfree').checked = load('handsfree', true);
  $('tg-mute').checked = load('mute', false); voice.setMuted($('tg-mute').checked);

  if (DESKTOP) {
    CFG = await window.jarvis.config.get();
    window.jarvis.on('jarvis:talk', () => wake());
    window.jarvis.on('jarvis:brief', async () => { if (!engaged) await engage(); else brief(); });
    // Don't let Jarvis wake himself: ignore claps while he talks, listens, thinks or plays music.
    setInterval(() => clap.pauseClap(hud.state !== 'idle' || music.musicPlaying() || busy), 150);
    window.jarvis.on('jarvis:update', (v) => sysLine(`Update ${v} downloaded. It installs next time Jarvis restarts.`));
    localtts.warmUp().then(() => console.warn('[tts] local voice ready')).catch(e => console.warn('[tts] voice load failed:', e.message));
    localstt.warmUp().then(() => console.warn('[stt] local speech model ready')).catch(e => console.warn('[stt] model load failed:', e.message));
    if (window.jarvis.selftestAudio) selfTest(window.jarvis.selftestAudio);
  }
  await loadData();
  setInterval(loadData, 10 * 60e3); // refresh mail + calendar every 10 minutes

  $('engage').onclick = engage;
  $('reactor').onclick = () => wake();
  $('btn-mic').onclick = startListening;
  $('btn-send').onclick = () => { const t = $('txt').value.trim(); $('txt').value = ''; route(t); };
  $('txt').onkeydown = (e) => { if (e.key === 'Enter') $('btn-send').click(); };
  $('btn-brief').onclick = brief;
  $('tg-handsfree').onchange = (e) => save('handsfree', e.target.checked);
  $('tg-mute').onchange = (e) => { save('mute', e.target.checked); voice.setMuted(e.target.checked); };
  $('btn-settings').onclick = openSettings;
  $('btn-close-settings').onclick = () => { $('settings').hidden = true; music.stopMusic(); };
  $('btn-save').onclick = saveSettingsForm;
  $('btn-clear-chat').onclick = () => { remove(historyKey()); renderLog(); };
  document.querySelectorAll('#admin-tabs button').forEach(btn => btn.onclick = () => {
    document.querySelectorAll('#admin-tabs button').forEach(b => b.classList.toggle('on', b === btn));
    document.querySelectorAll('.form .tab').forEach(t => { t.hidden = t.id !== btn.dataset.tab || (t.classList.contains('desktop-only') && !DESKTOP); });
  });
  if (DESKTOP) {
    $('btn-music-folder').onclick = async () => { CFG = await window.jarvis.music.chooseFolder(); await refreshMusicUI(); };
    $('btn-music-test').onclick = () => music.playTrack($('s-track').value, { volume: parseFloat($('s-music-vol').value) || 0.6, seconds: 0 });
    $('btn-music-stop').onclick = () => music.stopMusic();
    $('btn-update-check').onclick = async () => { $('s-update-status').textContent = 'Checking…'; $('s-update-status').textContent = (await window.jarvis.updates.check()).status; };
    $('btn-update-install').onclick = () => window.jarvis.updates.install();
    $('s-clapsens').oninput = async () => { CFG = await window.jarvis.config.set({ clapSensitivity: parseInt($('s-clapsens').value, 10) }); await applyClap(); };
  }
  $('btn-gconnect').onclick = async () => {
    await saveSettingsForm();
    sysLine('Opening Google sign-in in your browser…');
    const r = await window.jarvis.google.connect();
    if (r.error) sysLine('Google: ' + r.error); else { sysLine('Google connected: ' + (r.email || '')); CFG = await window.jarvis.config.get(); loadData(); }
  };
  $('btn-gdisconnect').onclick = async () => { await window.jarvis.google.disconnect(); CFG = await window.jarvis.config.get(); $('settings').hidden = true; loadData(); };
  document.addEventListener('click', (e) => {
    const t = e.target.dataset.task, i = e.target.dataset.issue;
    if (t) runTool('complete_task', { match: tasks().find(x => x.id === t)?.text || '' });
    if (i) runTool('resolve_site_issue', { match: issues().find(x => x.id === i)?.issue || '' });
  });
  // Hold Space to talk (when not typing). In the desktop app the global hotkey works from any program.
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !e.repeat && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA' && $('settings').hidden && $('boot').classList.contains('gone')) {
      e.preventDefault(); if (!voice.isListening() && !stt.premiumListening()) startListening();
    }
  });
  document.addEventListener('keyup', (e) => {
    if (e.code === 'Space') { if (voice.isListening()) voice.stopListening(); if (stt.premiumListening()) stt.stopPremium(); } });

  if (!DESKTOP && !voice.voiceSupported.listen) sysLine('Voice input needs the Jarvis desktop app, or Chrome/Edge for this preview.');
  bootSequence();
}
init();
