// Jarvis — main process. Owns the window, the tray, the encrypted settings and the Gemini Live session.
// The window only plays sound and draws the orb; it never sees the API key.
const { app, BrowserWindow, Tray, Menu, ipcMain, globalShortcut, safeStorage, session, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const { LiveSession } = require('./live');

const MODEL = 'gemini-3.8-live';
const VOICES = ['Charon', 'Orus', 'Iapetus', 'Algenib', 'Sadaltager', 'Rasalgethi'];
let win = null, tray = null, quitting = false, live = null, retries = 0, searchOk = true;
// Jarvis must be able to speak on start-up without a click.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// ---------- log file (so Dennis's laptop can be checked without a terminal) ----------
const LOG = () => path.join(app.getPath('userData'), 'jarvis.log');
function log(line) {
  const s = `${new Date().toISOString()} ${line}\n`;
  try { fs.appendFileSync(LOG(), s); } catch {}
  process.stdout.write(s);
}

// ---------- encrypted settings ----------
const CFG = () => path.join(app.getPath('userData'), 'jarvis-config.json');
const DEFAULTS = { name: 'Rory', voice: 'Charon', geminiKey: '' };
function readConfig() {
  let raw = {};
  try { raw = JSON.parse(fs.readFileSync(CFG(), 'utf8')); } catch {}
  const c = { ...DEFAULTS, ...raw };
  if (c.geminiKey?.startsWith('enc:')) {
    try { c.geminiKey = safeStorage.decryptString(Buffer.from(c.geminiKey.slice(4), 'base64')); } catch { c.geminiKey = ''; }
  }
  return c;
}
function writeConfig(c) {
  const out = { ...c };
  if (out.geminiKey) {
    if (!safeStorage.isEncryptionAvailable()) throw new Error('Windows encryption unavailable; key not saved');
    out.geminiKey = 'enc:' + safeStorage.encryptString(out.geminiKey).toString('base64');
  }
  fs.mkdirSync(path.dirname(CFG()), { recursive: true });
  fs.writeFileSync(CFG(), JSON.stringify(out, null, 2));
}
const publicConfig = (c = readConfig()) => ({ name: c.name, voice: c.voice, voices: VOICES, hasKey: !!c.geminiKey, version: app.getVersion() });

// ---------- what Jarvis is told ----------
function systemPrompt(name) {
  const now = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
  return `You are Jarvis, the personal assistant of ${name} Renaud, owner of Urbanac, a construction and renovation company in Pretoria, South Africa. He runs several building sites at once.
Speak like a calm, dry-witted British butler with a refined British (Received Pronunciation) accent. Address him as "sir" now and then, not every sentence.
You are talking out loud. Keep each reply short and natural: one to three spoken sentences unless he asks for detail. Never read out lists, symbols, web addresses or code.
If he speaks to someone else in the room or the sound is just background noise, stay silent.
It is now ${now} (South African time). Rory is in Pretoria, Gauteng.
You can search Google for current facts such as weather, news, traffic, prices and opening hours. Use it whenever the answer depends on today's information.
If you do not know something, say so plainly. Never make things up.`;
}

// ---------- the Gemini Live session ----------
const send = (ch, data) => { if (win && !win.isDestroyed()) win.webContents.send(ch, data); };

async function startLive(reason) {
  const c = readConfig();
  if (!c.geminiKey) { log('[live] no key set'); send('jarvis:state', 'nokey'); return false; }
  if (live) { const old = live; live = null; old.onClose = null; old.close(); }
  live = new LiveSession({
    apiKey: c.geminiKey, model: MODEL, voice: c.voice, system: systemPrompt(c.name), search: searchOk, log,
    onAudio: (b64) => send('jarvis:audio', b64),
    onTurnComplete: () => send('jarvis:turn-done'),
    onInterrupted: () => send('jarvis:interrupted'),
    onTranscript: (who, text) => log(`[say:${who}] ${text}`),
    onClose: (code, reason, early) => {
      send('jarvis:state', 'offline');
      if (early) return; // a failed connect is handled where connect() was called
      if (quitting || retries >= 5) return;
      retries++; setTimeout(() => startLive('reconnect'), 2000 * retries);
    },
  });
  try {
    await live.connect();
    log(`[live] session up (${reason}) model=${MODEL} voice=${c.voice}`);
    send('jarvis:state', 'live'); retries = 0;
    return true;
  } catch (e) {
    log('[live] connect failed: ' + e.message);
    // If Google refuses the search tool on this account, carry on without it.
    if (searchOk && live?.closedBeforeReady) { searchOk = false; log('[live] retrying without Google Search'); retries = 0; return startLive(reason + ' (no search)'); }
    send('jarvis:state', 'offline');
    return false;
  }
}

async function greet() {
  if (!(live && live.ready) && !(await startLive('greet'))) return;
  const hour = Number(new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', hour: '2-digit', hour12: false }).format(new Date()));
  const part = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
  log('[greet] asking for greeting');
  live.sendText(`(Jarvis has just been opened. Greet ${readConfig().name} with one short sentence, starting "Good ${part}, ${readConfig().name}". Nothing else.)`);
}

// ---------- window + tray ----------
function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 900, minHeight: 600, show: false, backgroundColor: '#000000',
    title: 'JARVIS', icon: path.join(__dirname, '..', 'icons', 'icon-512.png'), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false },
  });
  win.loadFile(path.join(__dirname, '..', 'index.html'));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.once('ready-to-show', () => win.show());
  win.on('close', (e) => { if (!quitting) { e.preventDefault(); win.hide(); } });
}
function showWindow() { if (!win) createWindow(); win.show(); win.focus(); }
function createTray() {
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, '..', 'icons', 'icon-192.png')).resize({ width: 16, height: 16 }));
  tray.setToolTip('Jarvis');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open Jarvis', click: showWindow },
    { label: 'Admin (Dennis)', click: () => { showWindow(); send('jarvis:admin'); } },
    { type: 'separator' },
    { label: 'Quit', click: () => { quitting = true; app.quit(); } },
  ]));
  tray.on('click', showWindow);
}

// ---------- IPC ----------
function wire() {
  ipcMain.handle('config:get', () => publicConfig());
  ipcMain.handle('config:set', async (_e, patch) => {
    const c = readConfig();
    if (typeof patch.name === 'string' && patch.name.trim()) c.name = patch.name.trim();
    if (VOICES.includes(patch.voice)) c.voice = patch.voice;
    if (typeof patch.geminiKey === 'string' && patch.geminiKey.trim()) c.geminiKey = patch.geminiKey.trim();
    writeConfig(c);
    log('[config] saved (key set: ' + !!c.geminiKey + ', voice ' + c.voice + ')');
    if (live) { const old = live; live = null; old.onClose = null; old.close(); }
    return publicConfig(c);
  });
  ipcMain.handle('jarvis:ready', () => greet());
  ipcMain.on('jarvis:mic', (_e, b64) => { if (live?.ready) live.sendAudio(b64); });
  ipcMain.handle('jarvis:greet', () => greet());
  ipcMain.handle('jarvis:log', (_e, line) => log('[window] ' + String(line).slice(0, 500)));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', showWindow);
  app.whenReady().then(() => {
    log(`--- Jarvis ${app.getVersion()} starting ---`);
    session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(perm === 'media' && wc === win?.webContents));
    wire(); createWindow(); createTray();
    globalShortcut.register('Control+Alt+Shift+A', () => { showWindow(); send('jarvis:admin'); });
  });
  app.on('before-quit', () => { quitting = true; live?.close(); });
  app.on('will-quit', () => globalShortcut.unregisterAll());
  app.on('window-all-closed', (e) => e.preventDefault());
}
