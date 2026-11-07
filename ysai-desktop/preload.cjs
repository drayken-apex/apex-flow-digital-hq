'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const api = Object.freeze({
  configure: (settings) => ipcRenderer.invoke('ysai:configure', settings),
  request: (endpoint, options = {}) => ipcRenderer.invoke('ysai:request', endpoint, options),
  settings: () => ipcRenderer.invoke('ysai:settings'),
  preflight: (baseUrl) => ipcRenderer.invoke('ysai:preflight', baseUrl),
  clearCredentials: () => ipcRenderer.invoke('ysai:clear'),
});
contextBridge.exposeInMainWorld('ysai', api);
