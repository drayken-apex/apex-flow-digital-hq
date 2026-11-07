'use strict';
// SAI Browser — YSAI's own isolated Chromium browsing window.
// No Yui bearer token, Node API, extension install, arbitrary file access,
// mic/camera access or background downloads are exposed to visited sites.
const {BrowserWindow,WebContentsView,ipcMain,session}=require('electron');
const path=require('node:path');
const {safeBrowseUrl,resolveAddress}=require('./sai-url.cjs');
let browser=null;
let tabs=[];
let active=-1;
let handlersRegistered=false;
let onPageCapture=null;
const HEIGHT=74;
function browserSession(){
  const partition=session.fromPartition('persist:sai-browser');
  partition.setPermissionRequestHandler((_web, _permission, cb)=>cb(false));
  partition.setPermissionCheckHandler(()=>false);
  partition.on('will-download',event=>event.preventDefault());
  if(!partition.__ysaiSafe) {
    partition.__ysaiSafe=true;
    partition.webRequest.onBeforeRequest((details,callback)=>{
      try {
        const url=new URL(details.url);
        if(['http:','https:'].includes(url.protocol)) {
          safeBrowseUrl(details.url);
          callback({cancel:false});
        } else if(['data:','blob:','about:'].includes(url.protocol)) callback({cancel:false});
        else callback({cancel:true});
      } catch { callback({cancel:true}); }
    });
  }
  return partition;
}
function isBrowserSender(event){
  if(!browser||event.sender.id!==browser.webContents.id)throw new Error('SAI Browser sender mismatch.');
}
function notify(){
  if(!browser||browser.isDestroyed())return;
  browser.webContents.send('sai:state',{
    active,tabs:tabs.map((t,i)=>({
      id:i,title:(t.view.webContents.getTitle()||'New Tab').slice(0,60),
      url:t.view.webContents.getURL()||'',
      loading:t.view.webContents.isLoading(),
    }))
  });
}
function layout(){
  if(!browser)return;
  const [width,height]=browser.getContentSize();
  tabs.forEach((tab,i)=>{
    tab.view.setBounds({x:0,y:HEIGHT,width:Math.max(500,width),height:Math.max(100,height-HEIGHT)});
    if(i===active) {
      if(!browser.contentView.children.includes(tab.view))browser.contentView.addChildView(tab.view);
    }else if(browser.contentView.children.includes(tab.view))browser.contentView.removeChildView(tab.view);
  });
}
async function addTab(location){
  if(!browser)throw new Error('Browser window not open.');
  if(tabs.length>=12)throw new Error('Maximum 12 tabs');
  const partition=browserSession();
  const view=new WebContentsView({
    webPreferences:{session:partition,sandbox:true,contextIsolation:true,
      nodeIntegration:false,webSecurity:true,javascript:true,
      spellcheck:false}
  });
  const tab={view};
  const index=tabs.push(tab)-1;
  view.webContents.setWindowOpenHandler(({url})=>{
    try { const destination=safeBrowseUrl(url);void addTab(destination); } catch{}
    return {action:'deny'};
  });
  view.webContents.on('will-navigate',(event,url)=>{
    try {safeBrowseUrl(url);}catch{event.preventDefault();}
  });
  for(const event of ['did-navigate','did-navigate-in-page','page-title-updated','did-start-loading','did-stop-loading'])
    view.webContents.on(event,notify);
  active=index;
  layout();notify();
  await view.webContents.loadURL(safeBrowseUrl(location));
  notify();return index;
}
function registerHandlers(){
  if(handlersRegistered)return;handlersRegistered=true;
  ipcMain.handle('sai:new',async(event)=>{
    isBrowserSender(event);await addTab('https://duckduckgo.com/');return true;
  });
  ipcMain.handle('sai:switch',async(event,id)=>{
    isBrowserSender(event);
    if(!Number.isInteger(id)||id<0||id>=tabs.length)throw new Error('Invalid tab');
    active=id;layout();notify();return true;
  });
  ipcMain.handle('sai:close-tab',async(event,id)=>{
    isBrowserSender(event);
    if(!Number.isInteger(id)||id<0||id>=tabs.length)throw new Error('Invalid tab');
    const [removed]=tabs.splice(id,1);
    if(browser.contentView.children.includes(removed.view))browser.contentView.removeChildView(removed.view);
    removed.view.webContents.close();
    active=tabs.length?Math.min(active>=id?active-1:active,tabs.length-1):-1;
    if(!tabs.length)await addTab('https://duckduckgo.com/');
    layout();notify();return true;
  });
  ipcMain.handle('sai:capture-page', async(event)=>{
    isBrowserSender(event);
    if(active<0 || !onPageCapture)throw new Error('No YSAI workspace window available.');
    const wc=tabs[active].view.webContents;
    const url=safeBrowseUrl(wc.getURL());
    // Captures only the visible page's text with an explicit user action.
    // Returned text is untrusted and is NOT automatically saved or sent to AI.
    const data=await wc.executeJavaScript(
      "({title:String(document.title||'').slice(0,160),text:String(document.body?.innerText||'').slice(0,30000)})",
      true
    );
    if(!data || typeof data.text!=='string'||!data.text.trim())
      throw new Error('No visible text was found on this page.');
    const snapshot={url,title:String(data.title||'Website').slice(0,160),
      text:data.text.slice(0,30000),capturedAt:new Date().toISOString()};
    onPageCapture(snapshot);
    return {previewSent:true,characters:snapshot.text.length};
  });
  ipcMain.handle('sai:navigate',async(event,value,engine)=>{
    isBrowserSender(event);
    if(active<0)return false;
    const url=resolveAddress(value,engine);
    await tabs[active].view.webContents.loadURL(url);
    notify();return true;
  });
  ipcMain.handle('sai:control',async(event,action)=>{
    isBrowserSender(event);
    if(active<0)return false;
    const wc=tabs[active].view.webContents;
    if(action==='back'&&wc.canGoBack())wc.goBack();
    else if(action==='forward'&&wc.canGoForward())wc.goForward();
    else if(action==='reload')wc.reload();
    else if(action==='stop')wc.stop();
    else throw new Error('Unknown or unavailable browser action');
    return true;
  });
}
async function openSaiBrowser(startUrl,captureCallback){
  if(typeof captureCallback==='function')onPageCapture=captureCallback;
  const initial=startUrl?safeBrowseUrl(startUrl):'https://duckduckgo.com/';
  registerHandlers();
  if(browser&&!browser.isDestroyed()){
    browser.focus();
    if(startUrl)await addTab(initial);
    return;
  }
  browser=new BrowserWindow({
    width:1380,height:900,minWidth:900,minHeight:600,
    title:'SAI Browser · YSAI',
    backgroundColor:'#06101f',
    webPreferences:{
      preload:path.join(__dirname,'sai-browser-preload.cjs'),
      sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,
    }
  });
  browser.setMenuBarVisibility(false);
  browser.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  browser.webContents.on('will-navigate',event=>event.preventDefault());
  browser.on('resize',layout);
  browser.on('closed',()=>{
    for(const tab of tabs){try{tab.view.webContents.close()}catch{}}
    tabs=[];active=-1;browser=null;
  });
  await browser.loadFile(path.join(__dirname,'sai-browser.html'));
  await addTab(initial);
}
module.exports={openSaiBrowser};
