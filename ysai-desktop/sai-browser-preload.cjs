'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('sai',Object.freeze({
  newTab:()=>ipcRenderer.invoke('sai:new'),
  switchTab:id=>ipcRenderer.invoke('sai:switch',id),
  closeTab:id=>ipcRenderer.invoke('sai:close-tab',id),
  navigate:(address,engine)=>ipcRenderer.invoke('sai:navigate',address,engine),
  capturePage:()=>ipcRenderer.invoke('sai:capture-page'),
  control:action=>ipcRenderer.invoke('sai:control',action),
  onState:callback=>{
    if(typeof callback!=='function')return;
    ipcRenderer.on('sai:state',(_event,state)=>callback(state));
  }
}));
