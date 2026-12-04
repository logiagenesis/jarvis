// Jarvis 2.0 — main process.
// Owns: the window, tray, hotkey, auto-start, settings (encrypted), Google access, and the log.
// The voice conversation itself (mic, Gemini Live, speaker) lives in app/jarvis.js.
const { app, BrowserWindow, Tray, Menu, ipcMain, globalShortcut, nativeImage, safeStorage, session, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const google = require('./google');

if (!app.requestSingleInstanceLock()) { app.quit(); return; }

const USER = app.getPath('userData');
const CFG_FILE = path.join(USER, 'config.json');
const LOG_FILE = path.join(USER, 'jarvis.log');
const SECRET_KEYS = ['geminiKey', 'googleClientSecret', 'googleRefreshToken'];
const DEFAULTS = { name: 'Rory', voice: 'Charon', autoStart: true, geminiKey: '', googleClientId: '', googleClientSecret: '', googleRefreshToken: '', googleEmail: '' };

function log(...a) {
  const line = `${new Date().toISOString()} ${a.join(' ')}\n`;
  try { fs.appendFileSync(LOG_FILE, line); } catch {}
}

function readConfig() {
  let raw = {};
  try { raw = JSON.parse(fs.readFileSync(CFG_FILE, 'utf8')); } catch {}
  const c = { ...DEFAULTS, ...raw };
  for (const k of SECRET_KEYS) {
    if (raw[k + 'Enc']) {
      try { c[k] = safeStorage.decryptString(Buffer.from(raw[k + 'Enc'], 'base64')); } catch { c[k] = ''; }
    }
    delete c[k + 'Enc'];
  }
  return c;
}

function writeConfig(patch) {
  const c = { ...readConfig(), ...patch };
  const out = { ...c };
  for (const k of SECRET_KEYS) {
    out[k + 'Enc'] = c[k] ? safeStorage.encryptString(c[k]).toString('base64') : '';
    delete out[k];
  }
  fs.mkdirSync(USER, { recursive: true });
  fs.writeFileSync(CFG_FILE, JSON.stringify(out, null, 2));
  applyAutoStart(c.autoStart);
  return c;
}

function applyAutoStart(on) {
  try { app.setLoginItemSettings({ openAtLogin: !!on, args: [app.getAppPath()] }); } catch (e) { log('[autostart]', e.message); }
}

let win, adminWin, tray;

function createWindow() {
  win = new BrowserWindow({
    width: 460, height: 460, frame: false, transparent: true, resizable: false,
    alwaysOnTop: true, skipTaskbar: false, show: false, title: 'Jarvis',
    icon: path.join(__dirname, '..', 'app', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, backgroundThrottling: false },
  });
  win.loadFile(path.join(__dirname, '..', 'app', 'index.html'));
  win.once('ready-to-show', () => win.show());
  win.on('close', (e) => { if (!app.isQuitting) { e.preventDefault(); win.hide(); } });
}

function openAdmin() {
  if (adminWin && !adminWin.isDestroyed()) { adminWin.show(); adminWin.focus(); return; }
  adminWin = new BrowserWindow({
    width: 620, height: 760, title: 'Jarvis — Admin', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  adminWin.loadFile(path.join(__dirname, '..', 'app', 'admin.html'));
}

function wake() {
  if (!win) return;
  win.show();
  win.webContents.send('jarvis:wake');
}

function createTray() {
  const img = nativeImage.createFromPath(path.join(__dirname, '..', 'app', 'icon.png')).resize({ width: 16, height: 16 });
  tray = new Tray(img);
  tray.setToolTip('Jarvis');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Talk to Jarvis', click: wake },
    { label: 'Show / hide', click: () => (win.isVisible() ? win.hide() : win.show()) },
    { type: 'separator' },
    { label: 'Admin…', click: openAdmin },
    { label: 'Open log', click: () => shell.openPath(LOG_FILE) },
    { type: 'separator' },
    { label: 'Quit Jarvis', click: () => { app.isQuitting = true; app.quit(); } },
  ]));
  tray.on('click', wake);
}

// ---------- IPC ----------
ipcMain.handle('cfg:get', () => {
  const c = readConfig();
  // Renderer gets the Gemini key (it opens the voice session) but never Google secrets.
  return { name: c.name, voice: c.voice, autoStart: c.autoStart, geminiKey: c.geminiKey, googleConnected: !!c.googleRefreshToken, googleEmail: c.googleEmail, googleClientId: c.googleClientId, hasClientSecret: !!c.googleClientSecret };
});
ipcMain.handle('cfg:set', (_e, patch) => {
  const allowed = ['name', 'voice', 'autoStart', 'geminiKey', 'googleClientId', 'googleClientSecret'];
  const clean = {};
  for (const k of allowed) if (k in patch && patch[k] !== undefined && patch[k] !== null) clean[k] = typeof patch[k] === 'string' ? patch[k].trim() : patch[k];
  writeConfig(clean);
  log('[cfg] updated', Object.keys(clean).join(','));
  if (win) win.webContents.send('jarvis:config-changed');
  return true;
});
ipcMain.handle('google:connect', async () => {
  const c = readConfig();
  if (!c.googleClientId || !c.googleClientSecret) return { ok: false, error: 'Enter the Google client ID and secret first.' };
  try {
    const r = await google.connect(c.googleClientId, c.googleClientSecret, (url) => shell.openExternal(url));
    writeConfig({ googleRefreshToken: r.refreshToken, googleEmail: r.email });
    log('[google] connected', r.email);
    if (win) win.webContents.send('jarvis:config-changed');
    return { ok: true, email: r.email };
  } catch (e) { log('[google] connect failed', e.message); return { ok: false, error: e.message }; }
});
ipcMain.handle('google:disconnect', () => { writeConfig({ googleRefreshToken: '', googleEmail: '' }); return true; });
ipcMain.handle('tool:run', async (_e, name, args) => {
  const c = readConfig();
  try {
    const res = await google.runTool(name, args || {}, c);
    log('[tool]', name, JSON.stringify(args || {}), 'ok');
    return res;
  } catch (e) {
    log('[tool]', name, 'error', e.message);
    return { error: e.message };
  }
});
ipcMain.on('log', (_e, msg) => log(String(msg)));
ipcMain.on('win:hide', () => win && win.hide());

app.on('second-instance', wake);

app.whenReady().then(() => {
  log('[app] start', app.getVersion());
  // Allow the microphone for our own window only.
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(perm === 'media'));
  session.defaultSession.setPermissionCheckHandler((wc, perm) => perm === 'media');
  if (!fs.existsSync(CFG_FILE)) writeConfig({}); else applyAutoStart(readConfig().autoStart);
  createWindow();
  createTray();
  globalShortcut.register('Control+Space', wake);
  if (!readConfig().geminiKey) openAdmin();
});

app.on('window-all-closed', (e) => e.preventDefault());
app.on('will-quit', () => globalShortcut.unregisterAll());
