// The only bridge between the window and the main process. No secrets cross it.
const { contextBridge, ipcRenderer } = require('electron');
const CHANNELS = ['jarvis:audio', 'jarvis:turn-done', 'jarvis:interrupted', 'jarvis:state', 'jarvis:admin', 'jarvis:heard', 'jarvis:wake-req'];
contextBridge.exposeInMainWorld('jarvis', {
  google: { connect: () => ipcRenderer.invoke('google:connect'), disconnect: () => ipcRenderer.invoke('google:disconnect') },
  config: { get: () => ipcRenderer.invoke('config:get'), set: (p) => ipcRenderer.invoke('config:set', p) },
  ready: () => ipcRenderer.invoke('jarvis:ready'),
  greet: () => ipcRenderer.invoke('jarvis:greet'),
  wake: () => ipcRenderer.invoke('jarvis:wake'),
  sleep: () => ipcRenderer.invoke('jarvis:sleep'),
  log: (line) => ipcRenderer.invoke('jarvis:log', line),
  mic: (b64) => ipcRenderer.send('jarvis:mic', b64),
  on: (ch, fn) => { if (CHANNELS.includes(ch)) ipcRenderer.on(ch, (_e, arg) => fn(arg)); },
});
