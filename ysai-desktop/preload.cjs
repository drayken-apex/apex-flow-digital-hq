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
  ownerVaultStatus: () => ipcRenderer.invoke('ysai:owner-vault-status'),
  ownerVaultAct: (mode) => ipcRenderer.invoke('ysai:owner-vault-act',mode),
  ownerVaultLock: () => ipcRenderer.invoke('ysai:owner-vault-lock'),
  ownerVaultTrust: () => ipcRenderer.invoke('ysai:owner-vault-trust'),
  ownerVaultAutoRestore: () => ipcRenderer.invoke('ysai:owner-vault-auto-restore'),
  ownerVaultUntrust: () => ipcRenderer.invoke('ysai:owner-vault-untrust'),
  clearCredentials: () => ipcRenderer.invoke('ysai:clear'),
  mailStatus: () => ipcRenderer.invoke('ysai:mail-status'),
  mailSignIn: () => ipcRenderer.invoke('ysai:mail-sign-in'),
  mailLinkOwner: () => ipcRenderer.invoke('ysai:mail-owner-link'),
  mailFolders: () => ipcRenderer.invoke('ysai:mail-folders'),
  mailList: (folder) => ipcRenderer.invoke('ysai:mail-list',folder),
  mailRead: (id) => ipcRenderer.invoke('ysai:mail-read',id),
  mailDraft: (entry) => ipcRenderer.invoke('ysai:mail-draft',entry),
  mailSend: (entry) => ipcRenderer.invoke('ysai:mail-send',entry),
  mailOpenSetup: () => ipcRenderer.invoke('ysai:mail-open-setup'),
  mailSignOut: () => ipcRenderer.invoke('ysai:mail-sign-out'),
});
contextBridge.exposeInMainWorld('ysai', api);
