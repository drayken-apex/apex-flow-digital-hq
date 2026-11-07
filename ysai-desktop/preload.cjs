'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const api = Object.freeze({
  configure: (settings) => ipcRenderer.invoke('ysai:configure', settings),
  setCoreUrl: (baseUrl) => ipcRenderer.invoke('ysai:set-core-url', baseUrl),
  request: (endpoint, options = {}) => ipcRenderer.invoke('ysai:request', endpoint, options),
  settings: () => ipcRenderer.invoke('ysai:settings'),
  openSaiBrowser: (url) => ipcRenderer.invoke('ysai:open-browser', url),
  selectTextFile: () => ipcRenderer.invoke('ysai:select-file'),
  hardwareReport: () => ipcRenderer.invoke('ysai:hardware-report'),
  onBrowserPage: (callback) => {
    if (typeof callback !== 'function') return;
    ipcRenderer.on('ysai:browser-page', (_event, data) => callback(data));
  },
  starterKnowledge: () => ipcRenderer.invoke('ysai:starter-knowledge'),
  preflight: (baseUrl) => ipcRenderer.invoke('ysai:preflight', baseUrl),
  authProviders: () => ipcRenderer.invoke('ysai:auth-providers'),
  googleLogin: () => ipcRenderer.invoke('ysai:google-login'),
  phoneRequest: (phone) => ipcRenderer.invoke('ysai:phone-request', phone),
  phoneVerify: (phone, code) => ipcRenderer.invoke('ysai:phone-verify', phone, code),
  clearCredentials: () => ipcRenderer.invoke('ysai:clear'),
});
contextBridge.exposeInMainWorld('ysai', api);
