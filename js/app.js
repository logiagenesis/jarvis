import { load, save, remove, settings, saveSettings, todayKey, nowSAST, uid } from './store.js';
import { hud, startBackground, startReactor, enableTilt } from './hud.js';
import * as voice from './voice.js';
import * as ms from './m365.js';
import { PERSONA, converse } from './brain.js';
import { DEMO_CAL, DEMO_MAIL, DEMO_SITES } from './demo.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const PRICES = { 'claude-sonnet-5-5': [2, 10], 'claude-opus-5-5': [4, 20] }; // USD per million tokens, platform.claude.com

let S = settings();
let cal = [], mail = [], live = false, busy = false;

// ---------- data stores ----------
const sites = () => load('sites', null) || DEMO_SITES;
const tasks = () => load('tasks', []);
const issues = () => load('issues', []);
const memory = () => load('memory', []);
const historyKey = () => 'history.' + todayKey();
const history = () => load(historyKey(), []);

// ---------- rendering ----------
function renderCal() {
  $('cal-src').textContent = live ? 'OUTLOOK' : 'DEMO';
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
  $('mail-src').textContent = live ? 'OUTLOOK' : 'DEMO';
  const b = load('board.' + todayKey(), null);
  if (!b) { $('board').innerHTML = '<div class="empty">Say "brief me" or press BRIEF ME and Jarvis will sort your inbox.</div>'; return; }
  const link = (it) => { const m = mail.find(x => x.id === it.email_id); return m?.link ? `<a href="${esc(m.link)}" target="_blank" rel="noopener">${esc(it.title)}</a>` : esc(it.title); };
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
  $('log').innerHTML = h.map(m => `<div class="msg ${m.role === 'user' ? 'user' : 'jarvis'}"><span class="who">${m.role === 'user' ? esc(S.name.toUpperCase()) : 'JARVIS'}</span>${esc(m.content)}</div>`).join('');
  $('log').scrollTop = 1e9;
}
function sysLine(text) {
  const d = document.createElement('div'); d.className = 'msg sys'; d.innerHTML = `<span class="who">SYSTEM</span>${esc(text)}`;
  $('log').appendChild(d); $('log').scrollTop = 1e9;
}
function renderAll() { renderCal(); renderTasks(); renderBoard(); renderSites(); renderLog(); chips(); }

function chips() {
  const b = $('chip-brain');
  b.textContent = 'BRAIN: ' + (S.apiKey ? S.model.replace('claude-', '').toUpperCase() : 'NO KEY');
  b.className = 'chip ' + (S.apiKey ? 'ok' : 'warn');
  const m = $('chip-m365');
  m.textContent = 'M365: ' + (live ? 'CONNECTED' : 'DEMO DATA'); m.className = 'chip ' + (live ? 'ok' : 'warn');
}
function stateLabel() {
  $('state-label').textContent = { idle: 'STANDBY', listening: 'LISTENING', thinking: 'PROCESSING', speaking: 'SPEAKING' }[hud.state] || '';
  $('btn-mic').classList.toggle('live', hud.state === 'listening');
  $('chip-mic').textContent = 'MIC: ' + (hud.state === 'listening' ? 'LIVE' : 'OFF');
  $('chip-mic').className = 'chip ' + (hud.state === 'listening' ? 'live' : '');
  requestAnimationFrame(stateLabel);
}
function tick() {
  const now = new Date();
  $('clock-time').textContent = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(now);
  $('clock-date').textContent = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', weekday: 'long', day: 'numeric', month: 'long' }).format(now).toUpperCase();
}

// ---------- data loading ----------
async function loadData() {
  live = false;
  const token = await ms.getToken();
  if (token) {
    try {
      [cal, mail] = await Promise.all([ms.fetchCalendar(token), ms.fetchMail(token)]);
      live = true;
    } catch (e) { sysLine('Microsoft 365 read failed: ' + e.message + ' — showing demo data.'); }
  }
  if (!live) { cal = DEMO_CAL; mail = DEMO_MAIL; }
  renderAll();
}

function fmtTime(iso) {
  return new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));
}
function contextText() {
  const iss = issues().filter(i => i.open), tk = tasks().filter(t => !t.done);
  return `CONTEXT (${live ? 'LIVE data from his Microsoft 365' : 'DEMO data: tell him this is sample data, not his real inbox'})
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

THINGS TO REMEMBER ABOUT ${S.name.toUpperCase()}:
${memory().map(m => '- ' + m).join('\n') || '- nothing yet'}`;
}

// ---------- tools Jarvis can use ----------
async function runTool(name, input) {
  const find = (arr, match, field) => arr.find(x => (x[field] || '').toLowerCase().includes(String(match).toLowerCase()));
  switch (name) {
    case 'update_board': save('board.' + todayKey(), input); renderBoard(); return 'Board updated.';
    case 'add_task': { const t = tasks(); t.push({ id: uid(), text: input.text, site: input.site || '', due: input.due || '', done: false, at: new Date().toISOString() }); save('tasks', t); renderTasks(); return 'Task added.'; }
    case 'complete_task': { const t = tasks(); const x = find(t.filter(y => !y.done), input.match, 'text'); if (!x) return 'No open task matched.'; x.done = true; x.doneAt = Date.now(); save('tasks', t); renderTasks(); return 'Done: ' + x.text; }
    case 'log_site_issue': { const i = issues(); i.push({ id: uid(), site: input.site, issue: input.issue, severity: input.severity, open: true, at: new Date().toISOString() }); save('issues', i); renderSites(); return 'Issue logged.'; }
    case 'resolve_site_issue': { const i = issues(); const x = find(i.filter(y => y.open), input.match, 'issue'); if (!x) return 'No open issue matched.'; x.open = false; save('issues', i); renderSites(); return 'Resolved: ' + x.issue; }
    case 'remember': { const m = memory(); m.push(input.fact); save('memory', m); return 'Remembered.'; }
    default: return 'Unknown tool.';
  }
}

// ---------- conversation ----------
async function ask(userText, { effort = 'low', silentUser = false } = {}) {
  if (!userText || busy) return;
  if (!S.apiKey) {
    const msg = 'I have no brain connected yet, sir. Open Settings and paste in the Claude API key, then we can talk properly.';
    $('caption').textContent = msg; await voice.speak(msg); return;
  }
  busy = true; voice.stopSpeaking();
  const hist = history();
  if (!silentUser) { hist.push({ role: 'user', content: userText }); save(historyKey(), hist); renderLog(); }
  hud.state = 'thinking'; $('caption').textContent = '…';
  try {
    const prior = cleanHistory(hist.slice(silentUser ? -30 : -31, silentUser ? undefined : -1));
    const { text, usage } = await converse({
      apiKey: S.apiKey, model: S.model, staticPrompt: PERSONA(S.name), contextText: contextText(),
      history: prior, userText, runTool, effort,
      onToolUse: (n) => sysLine('Jarvis › ' + n.replace(/_/g, ' ')),
    });
    const reply = text || 'Done, sir.';
    const h2 = history(); h2.push({ role: 'assistant', content: reply }); save(historyKey(), h2);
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
  const p = PRICES[S.model]; if (p) t.usd += (u.input * p[0] + u.output * p[1]) / 1e6;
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
  if (busy) return;
  try {
    const said = await voice.listen(S.lang, (t) => { $('caption').textContent = t; });
    if (said) await route(said);
  } catch (e) { sysLine(e.message); }
}
async function route(text) {
  if (/^(jarvis[, ]*)?(brief me|morning brief(ing)?|give me my briefing)\b/i.test(text.trim())) return brief();
  return ask(text);
}

// ---------- settings ----------
async function openSettings() {
  $('s-key').value = S.apiKey; $('s-model').value = S.model; $('s-name').value = S.name;
  $('s-lang').value = S.lang; $('s-rate').value = S.rate;
  $('s-client').value = S.msClientId; $('s-tenant').value = S.msTenant;
  $('s-redirect').textContent = ms.redirectUri();
  $('s-sites').value = (load('sites', null) || []).map(s => [s.name, s.foreman, s.phone].join(' | ')).join('\n');
  $('s-memory').value = memory().join('\n');
  const voices = voice.voiceSupported.speak ? await voice.listVoices() : [];
  const cur = voice.pickVoice(voices, S.voice);
  $('s-voice').innerHTML = voices.filter(v => v.lang?.startsWith('en')).map(v => `<option ${v === cur ? 'selected' : ''}>${esc(v.name)}</option>`).join('');
  $('settings').hidden = false;
}
async function saveSettingsForm() {
  S = { ...S, apiKey: $('s-key').value.trim(), model: $('s-model').value, name: $('s-name').value.trim() || 'Rory',
    lang: $('s-lang').value, rate: parseFloat($('s-rate').value) || 1, voice: $('s-voice').value,
    msClientId: $('s-client').value.trim(), msTenant: $('s-tenant').value.trim() || 'organizations' };
  saveSettings(S);
  const lines = $('s-sites').value.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length) save('sites', lines.map(l => { const [name, foreman = '', phone = ''] = l.split('|').map(x => x.trim()); return { name, foreman, phone }; }));
  else remove('sites');
  save('memory', $('s-memory').value.split('\n').map(l => l.trim()).filter(Boolean));
  await applyVoice();
  $('settings').hidden = true; renderAll();
}
async function applyVoice() {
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
  const lines = ['Initialising core…', 'Loading Urbanac site registry…', 'Linking Microsoft 365 mail and calendar…',
    'Calibrating voice interface…', `Brain: ${S.apiKey ? S.model : 'not connected'}`, 'All systems nominal.'];
  for (const l of lines) {
    for (const ch of '> ' + l + '\n') { $('bootlog').textContent += ch; await new Promise(r => setTimeout(r, 12)); }
    await new Promise(r => setTimeout(r, 120));
  }
  $('engage').hidden = false; $('boothint').hidden = false;
}

async function engage() {
  $('boot').classList.add('gone');
  // panels swivel in one after another
  const panels = [...document.querySelectorAll('#hud .panel')];
  panels.forEach((p, i) => { p.style.transitionDelay = (0.25 + i * 0.12) + 's'; });
  setTimeout(() => document.body.classList.remove('preboot'), 150);
  setTimeout(() => panels.forEach(p => { p.style.transitionDelay = ''; }), 2500);
  await applyVoice();
  const firstToday = load('briefed', '') !== todayKey();
  const g = `${greeting()}, ${S.name}. Jarvis online.` + (!S.apiKey ? ' I still need my API key before I can think, sir. It goes in Settings.' : firstToday ? ' Shall we go through your day? Give me a moment.' : ' What do you need?');
  $('caption').textContent = g;
  await voice.speak(g);
  if (S.apiKey && firstToday) await brief();
  else if ($('tg-handsfree').checked) startListening();
}

async function init() {
  startBackground($('bg')); startReactor($('reactor')); stateLabel();
  enableTilt('#hud .panel, #topbar, .inputbar', 5);
  tick(); setInterval(tick, 1000);
  $('tg-handsfree').checked = load('handsfree', true);
  $('tg-mute').checked = load('mute', false); voice.setMuted($('tg-mute').checked);

  try { if (await ms.handleRedirect()) sysLine('Microsoft 365 connected.'); }
  catch (e) { sysLine('Microsoft sign-in: ' + e.message); }
  if (sessionStorage.getItem('jarvis.silentFailed')) sysLine('Microsoft needs you to sign in once: gear icon > Connect Microsoft 365.');
  else if (S.msClientId && !(await ms.getToken())) { await ms.ensureSignedIn(S.msClientId, S.msTenant); }
  await loadData();
  setInterval(loadData, 10 * 60e3); // refresh mail + calendar every 10 minutes

  // wiring
  $('engage').onclick = engage;
  $('btn-mic').onclick = startListening;
  $('btn-send').onclick = () => { const t = $('txt').value.trim(); $('txt').value = ''; route(t); };
  $('txt').onkeydown = (e) => { if (e.key === 'Enter') $('btn-send').click(); };
  $('btn-brief').onclick = brief;
  $('tg-handsfree').onchange = (e) => save('handsfree', e.target.checked);
  $('tg-mute').onchange = (e) => { save('mute', e.target.checked); voice.setMuted(e.target.checked); };
  $('btn-settings').onclick = openSettings;
  $('btn-close-settings').onclick = () => { $('settings').hidden = true; };
  $('btn-save').onclick = saveSettingsForm;
  $('btn-clear-chat').onclick = () => { remove(historyKey()); renderLog(); };
  $('btn-m365').onclick = async () => { await saveSettingsForm(); sessionStorage.removeItem('jarvis.silentFailed'); try { await ms.signIn(S.msClientId, S.msTenant); } catch (e) { sysLine(e.message); } };
  $('btn-m365-out').onclick = () => { ms.signOut(); $('settings').hidden = true; loadData(); };
  document.addEventListener('click', (e) => {
    const t = e.target.dataset.task, i = e.target.dataset.issue;
    if (t) runTool('complete_task', { match: tasks().find(x => x.id === t)?.text || '' });
    if (i) runTool('resolve_site_issue', { match: issues().find(x => x.id === i)?.issue || '' });
  });
  // Hold Space to talk (when not typing)
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !e.repeat && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA' && $('settings').hidden && $('boot').classList.contains('gone')) {
      e.preventDefault(); if (!voice.isListening()) startListening();
    }
  });
  document.addEventListener('keyup', (e) => { if (e.code === 'Space' && voice.isListening()) voice.stopListening(); });

  if (!voice.voiceSupported.listen) sysLine('Voice input needs Microsoft Edge or Google Chrome. You can still type.');
  bootSequence();
}
init();
