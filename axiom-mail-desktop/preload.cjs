'use strict';
const {contextBridge,ipcRenderer}=require('electron');
const api={
  status:()=>ipcRenderer.invoke('axiom:status'),
  config:(data)=>ipcRenderer.invoke('axiom:config',data),
  signIn:()=>ipcRenderer.invoke('axiom:login'),
  signOut:()=>ipcRenderer.invoke('axiom:logout'),
  folders:()=>ipcRenderer.invoke('axiom:folders'),
  messages:(opts)=>ipcRenderer.invoke('axiom:messages',opts),
  message:(id)=>ipcRenderer.invoke('axiom:message',id),
  act:(opts)=>ipcRenderer.invoke('axiom:act',opts),
  draft:(opts)=>ipcRenderer.invoke('axiom:draft',opts),
  send:(opts)=>ipcRenderer.invoke('axiom:send',opts),
  ai:(opts)=>ipcRenderer.invoke('axiom:ai',opts),
  aiWorlds:()=>ipcRenderer.invoke('axiom:ai-worlds'),
  linkOwner:(bootstrapToken)=>ipcRenderer.invoke('axiom:link-owner',bootstrapToken),
  openDocs:()=>ipcRenderer.invoke('axiom:open-docs')
};
contextBridge.exposeInMainWorld('axiom',Object.freeze(api));
