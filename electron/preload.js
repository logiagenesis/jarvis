const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('jarvis', {
  getConfig: () => ipcRenderer.invoke('cfg:get'),
  setConfig: (patch) => ipcRenderer.invoke('cfg:set', patch),
  connectGoogle: () => ipcRenderer.invoke('google:connect'),
  disconnectGoogle: () => ipcRenderer.invoke('google:disconnect'),
  runTool: (name, args) => ipcRenderer.invoke('tool:run', name, args),
  log: (msg) => ipcRenderer.send('log', msg),
  hide: () => ipcRenderer.send('win:hide'),
  onWake: (fn) => ipcRenderer.on('jarvis:wake', () => fn()),
  onConfigChanged: (fn) => ipcRenderer.on('jarvis:config-changed', () => fn()),
});
