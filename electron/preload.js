// The only bridge between the Jarvis window and the main process. No secrets ever cross it.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('jarvis', {
  desktop: true,
  selftestAudio: process.env.JARVIS_SELFTEST_AUDIO || '',
  config: { get: () => ipcRenderer.invoke('config:get'), set: (p) => ipcRenderer.invoke('config:set', p) },
  claude: (body) => ipcRenderer.invoke('claude:messages', body),
  sttToken: () => ipcRenderer.invoke('stt:token'),
  tts: (text) => ipcRenderer.invoke('tts:speak', text),
  google: {
    connect: () => ipcRenderer.invoke('google:connect'),
    disconnect: () => ipcRenderer.invoke('google:disconnect'),
    call: (method, args) => ipcRenderer.invoke('google:call', method, args),
  },
  music: {
    chooseFolder: () => ipcRenderer.invoke('music:chooseFolder'),
    list: () => ipcRenderer.invoke('music:list'),
    url: (name) => ipcRenderer.invoke('music:url', name),
  },
  wake: () => ipcRenderer.invoke('window:wake'),
  hello: () => ipcRenderer.invoke('auth:hello'),
  updates: { check: () => ipcRenderer.invoke('update:check'), install: () => ipcRenderer.invoke('update:install') },
  notify: (title, body) => ipcRenderer.invoke('notify', title, body),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  on: (channel, fn) => {
    if (!['jarvis:talk', 'jarvis:brief', 'jarvis:update'].includes(channel)) return;
    ipcRenderer.on(channel, (_e, arg) => fn(arg));
  },
});
