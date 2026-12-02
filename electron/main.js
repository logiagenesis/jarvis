// Jarvis desktop app — main process.
// Holds every secret (Claude, AssemblyAI, ElevenLabs, Google) encrypted on this PC with Windows' own
// protection (Electron safeStorage → DPAPI). The window never sees the keys; it asks main to do the calls.
const { app, BrowserWindow, Tray, Menu, ipcMain, globalShortcut, safeStorage, session, shell, Notification, nativeImage, dialog } = require('electron');
const { pathToFileURL } = require('url');
const path = require('path');
const fs = require('fs');
const google = require('./google');
const claudeCli = require('./claude-cli');
const hello = require('./hello');
let autoUpdater = null;
try { ({ autoUpdater } = require('electron-updater')); } catch { /* not bundled in dev */ }

const isDev = process.argv.includes('--dev');
let win = null, tray = null, quitting = false;

// ---------- encrypted settings ----------
const CFG = () => path.join(app.getPath('userData'), 'jarvis-config.json');
const SECRET_FIELDS = ['anthropicKey', 'assemblyKey', 'elevenKey', 'googleClientSecret', 'googleRefreshToken'];
const DEFAULTS = {
  name: 'Rory', model: 'claude-sonnet-5-5',
  anthropicKey: '', assemblyKey: '', elevenKey: '', elevenVoiceId: '',
  googleClientId: '', googleClientSecret: '', googleRefreshToken: '', googleEmail: '',
  hotkey: 'Control+Alt+J', autoStart: true,
  clapEnabled: true, clapSensitivity: 5, helloLock: false, helloMinutes: 15,
  musicFolder: '', morningTrack: '', morningMusicOn: true, musicSeconds: 20, musicVolume: 0.6,
};
const PUBLIC_FIELDS = ['name', 'model', 'elevenVoiceId', 'googleClientId', 'googleEmail', 'hotkey', 'autoStart',
  'clapEnabled', 'clapSensitivity', 'helloLock', 'helloMinutes', 'musicFolder', 'morningTrack', 'morningMusicOn', 'musicSeconds', 'musicVolume'];
function enc(v) {
  if (!v) return '';
  return safeStorage.isEncryptionAvailable() ? 'enc:' + safeStorage.encryptString(v).toString('base64') : v;
}
function dec(v) {
  if (!v || !v.startsWith('enc:')) return v || '';
  try { return safeStorage.decryptString(Buffer.from(v.slice(4), 'base64')); } catch { return ''; }
}
function readConfig() {
  let raw = {};
  try { raw = JSON.parse(fs.readFileSync(CFG(), 'utf8')); } catch {}
  const c = { ...DEFAULTS, ...raw };
  for (const f of SECRET_FIELDS) c[f] = dec(c[f]);
  return c;
}
function writeConfig(c) {
  const out = { ...c };
  for (const f of SECRET_FIELDS) out[f] = enc(c[f]);
  fs.mkdirSync(path.dirname(CFG()), { recursive: true });
  fs.writeFileSync(CFG(), JSON.stringify(out, null, 2));
}
// What the window may see: never the secrets, only whether they're set.
function publicConfig(c = readConfig()) {
  const pub = Object.fromEntries(PUBLIC_FIELDS.map(k => [k, c[k]]));
  return {
    ...pub, version: app.getVersion(),
    has: {
      claude: !!c.anthropicKey || !!claudeCli.cliPath(), claudeVia: c.anthropicKey ? 'key' : (claudeCli.cliPath() ? 'plan' : ''), stt: !!c.assemblyKey, tts: !!(c.elevenKey && c.elevenVoiceId),
      googleApp: !!(c.googleClientId && c.googleClientSecret), google: !!c.googleRefreshToken,
    },
  };
}

// ---------- window, tray, hotkey ----------
function createWindow() {
  win = new BrowserWindow({
    width: 1600, height: 950, minWidth: 1100, minHeight: 700,
    backgroundColor: '#000000', title: 'Jarvis', show: false, autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'icons', 'icon-512.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      autoplayPolicy: 'no-user-gesture-required', // Jarvis may speak as soon as he opens
      backgroundThrottling: false, // keep the clap listener sharp while the window is hidden in the tray
    },
  });
  win.loadFile(path.join(__dirname, '..', 'index.html'));
  win.webContents.on('console-message', (e, level, message) => { const m = e?.message ?? message; const l = e?.level ?? level; if (l !== 'info' && l !== 'debug' && l !== 0) console.log('[window]', l, m); });
  win.once('ready-to-show', () => { win.show(); if (isDev) win.webContents.openDevTools({ mode: 'detach' }); });
  // Closing the window hides Jarvis to the tray instead of quitting.
  win.on('close', (e) => { if (!quitting) { e.preventDefault(); win.hide(); } });
  // Links (Gmail, Drive) open in the normal browser.
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
}
function showWindow() { if (!win) return; win.show(); win.focus(); }

function createTray() {
  const img = nativeImage.createFromPath(path.join(__dirname, '..', 'icons', 'icon-192.png')).resize({ width: 16, height: 16 });
  tray = new Tray(img);
  tray.setToolTip('Jarvis');
  createTrayMenu();
  tray.on('click', showWindow);
}
function createTrayMenu() {
  if (!tray) return;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open Jarvis', click: showWindow },
    { label: 'Talk to Jarvis', click: () => { showWindow(); win.webContents.send('jarvis:talk'); } },
    { label: 'Brief me', click: () => { showWindow(); win.webContents.send('jarvis:brief'); } },
    { type: 'separator' },
    ...(updateReady ? [{ label: 'Restart to install update', click: () => { quitting = true; autoUpdater.quitAndInstall(); } }] : []),
    { label: `Version ${app.getVersion()}`, enabled: false },
    { label: 'Quit Jarvis', click: () => { quitting = true; app.quit(); } },
  ]));
}

// ---------- remote updates ----------
// New versions are published as GitHub Releases (logiagenesis/jarvis). Jarvis checks at start and every
// 4 hours, downloads in the background, and installs when it restarts (or right away from the tray menu).
let updateReady = false;
function setupUpdates() {
  if (!autoUpdater || !app.isPackaged) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('update-downloaded', (info) => {
    updateReady = true; createTrayMenu();
    if (Notification.isSupported()) new Notification({ title: 'Jarvis update ready', body: `Version ${info.version} installs when Jarvis restarts.` }).show();
    win?.webContents.send('jarvis:update', info.version);
  });
  autoUpdater.on('error', (e) => console.warn('update check failed:', e?.message));
  const check = () => autoUpdater.checkForUpdates().catch(() => {});
  check(); setInterval(check, 4 * 3600e3);
}

function applyHotkeyAndStartup(c = readConfig()) {
  globalShortcut.unregisterAll();
  if (c.hotkey) {
    try { globalShortcut.register(c.hotkey, () => { showWindow(); win.webContents.send('jarvis:talk'); }); }
    catch (e) { console.warn('hotkey failed', e.message); }
  }
  if (process.platform === 'win32' && app.isPackaged) app.setLoginItemSettings({ openAtLogin: !!c.autoStart }); // opens when Windows starts
}

// ---------- IPC: everything that needs a secret happens here ----------
function wire() {
  ipcMain.handle('config:get', () => publicConfig());
  ipcMain.handle('config:set', (_e, patch) => {
    const c = readConfig();
    for (const [k, v] of Object.entries(patch || {})) {
      if (!(k in DEFAULTS) || k === 'googleRefreshToken' || k === 'googleEmail') continue;
      if (SECRET_FIELDS.includes(k) && (v === undefined || v === null || v === '')) continue; // blank = keep existing secret
      c[k] = v;
    }
    writeConfig(c); applyHotkeyAndStartup(c);
    return publicConfig(c);
  });

  // Claude: the window sends the request body; main adds the key.
  ipcMain.handle('claude:messages', async (_e, body) => {
    const c = readConfig();
    // No API key: use the Claude subscription signed in on this PC.
    if (!c.anthropicKey) return claudeCli.messages(body, c.model);
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': c.anthropicKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { error: { status: r.status, message: j?.error?.message || `HTTP ${r.status}` } };
    return { data: j };
  });

  // AssemblyAI: short-lived token so the window can stream audio without seeing the real key.
  ipcMain.handle('stt:token', async () => {
    const c = readConfig();
    if (!c.assemblyKey) return { error: 'No AssemblyAI key set' };
    const r = await fetch('https://streaming.assemblyai.com/v3/token?expires_in_seconds=60', { headers: { Authorization: c.assemblyKey } });
    const j = await r.json().catch(() => ({}));
    return r.ok ? { token: j.token } : { error: j.error || `HTTP ${r.status}` };
  });

  // ElevenLabs: returns MP3 bytes for the window to play.
  ipcMain.handle('tts:speak', async (_e, text) => {
    const c = readConfig();
    if (!c.elevenKey || !c.elevenVoiceId) return { error: 'No ElevenLabs key/voice set' };
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(c.elevenVoiceId)}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': c.elevenKey, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text: String(text).slice(0, 2500), model_id: 'eleven_flash_v2_5' }),
    });
    if (!r.ok) return { error: `ElevenLabs HTTP ${r.status}: ${(await r.text()).slice(0, 200)}` };
    return { audio: Buffer.from(await r.arrayBuffer()) };
  });

  // Google: one-time sign-in, then silent refresh forever (until revoked).
  ipcMain.handle('google:connect', async () => {
    const c = readConfig();
    if (!c.googleClientId || !c.googleClientSecret) return { error: 'Add the Google client ID and secret in Settings first.' };
    try {
      const { refreshToken, email } = await google.signIn(c.googleClientId, c.googleClientSecret, (url) => shell.openExternal(url));
      const c2 = readConfig(); c2.googleRefreshToken = refreshToken; c2.googleEmail = email || ''; writeConfig(c2);
      showWindow();
      return { ok: true, email };
    } catch (e) { return { error: e.message }; }
  });
  ipcMain.handle('google:disconnect', () => { const c = readConfig(); c.googleRefreshToken = ''; c.googleEmail = ''; writeConfig(c); return { ok: true }; });
  ipcMain.handle('google:call', async (_e, method, args) => {
    const c = readConfig();
    if (!c.googleRefreshToken) return { error: 'Google not connected' };
    try { return { data: await google.call(c, method, args || {}) }; }
    catch (e) {
      if (e.code === 'invalid_grant') { c.googleRefreshToken = ''; writeConfig(c); }
      return { error: e.message };
    }
  });

  // ---------- morning music (a folder of music files on this PC) ----------
  const AUDIO = /\.(mp3|m4a|aac|wav|ogg|flac|opus)$/i;
  const listMusic = (dir) => { try { return fs.readdirSync(dir).filter(f => AUDIO.test(f)).sort(); } catch { return []; } };
  ipcMain.handle('music:chooseFolder', async () => {
    const r = await dialog.showOpenDialog(win, { title: 'Choose the folder with Jarvis morning music', properties: ['openDirectory'] });
    if (r.canceled || !r.filePaths[0]) return publicConfig();
    const c = readConfig(); c.musicFolder = r.filePaths[0];
    const files = listMusic(c.musicFolder); if (!files.includes(c.morningTrack)) c.morningTrack = files[0] || '';
    writeConfig(c); return publicConfig(c);
  });
  ipcMain.handle('music:list', () => { const c = readConfig(); return c.musicFolder ? listMusic(c.musicFolder) : []; });
  ipcMain.handle('music:url', (_e, name) => {
    const c = readConfig(); const file = name || c.morningTrack;
    if (!c.musicFolder || !file || !listMusic(c.musicFolder).includes(file)) return null;
    return pathToFileURL(path.join(c.musicFolder, file)).href;
  });
  ipcMain.handle('window:wake', () => showWindow());
  ipcMain.handle('auth:hello', () => { const c = readConfig(); return c.helloLock ? hello.verify(c.helloMinutes || 15) : { ok: true, note: 'lock off' }; });
  ipcMain.handle('update:check', async () => {
    if (!autoUpdater || !app.isPackaged) return { status: 'Updates only run in the installed app.' };
    try { const r = await autoUpdater.checkForUpdates(); return { status: r?.updateInfo?.version && r.updateInfo.version !== app.getVersion() ? `Downloading ${r.updateInfo.version}…` : 'Jarvis is up to date.' }; }
    catch (e) { return { status: 'Update check failed: ' + e.message }; }
  });
  ipcMain.handle('update:install', () => { if (updateReady) { quitting = true; autoUpdater.quitAndInstall(); } });

  ipcMain.handle('notify', (_e, title, body) => { if (Notification.isSupported()) new Notification({ title, body }).show(); });
  ipcMain.handle('open-external', (_e, url) => { if (/^https:\/\//.test(url)) shell.openExternal(url); });
}

// ---------- start ----------
if (!app.requestSingleInstanceLock()) { app.quit(); }
else {
  app.on('second-instance', showWindow);
  app.whenReady().then(() => {
    // Allow the microphone for our own page only.
    session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(perm === 'media' && wc === win?.webContents));
    session.defaultSession.setPermissionCheckHandler((wc, perm) => perm === 'media');
    wire(); createWindow(); createTray(); applyHotkeyAndStartup(); setupUpdates();
  });
  app.on('before-quit', () => { quitting = true; });
  app.on('will-quit', () => globalShortcut.unregisterAll());
  app.on('window-all-closed', (e) => e.preventDefault()); // stay in the tray
}
