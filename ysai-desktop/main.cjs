'use strict';
const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const path = require('node:path');
const { readFile, writeFile, mkdir } = require('node:fs/promises');

let baseUrl = 'http://127.0.0.1:8787';
let token = '';
let windowRef;
let mailIdentity=null;
let mailConnection=null;
function ensureTrustedWindow(event) {
  if(!windowRef||event.sender.id!==windowRef.webContents.id)
    throw new Error('Untrusted YSAI Mail caller');
}
function activeMail(){
  if(!mailIdentity||!mailConnection)throw new Error('Sign in to your real mail account first.');
  return mailConnection;
}

const { normalizedBase, permitted } = require('./policy.cjs');
const { fetchConfig, validPhone, authFetch, verifyWithCore, loginGoogle } = require('./auth-flow.cjs');
const { openSaiBrowser } = require('./sai-browser.cjs');
const { signIn: signInMail } = require('./mail-auth.cjs');
const mailJmap = require('./mail-jmap.cjs');
const { readSelectedFile, hardwareReport } = require('./local-capabilities.cjs');
const { SmsLimiter,maskPhone } = require('./sms-policy.cjs');
const { safeStorage } = require('electron');
const { deviceStore }=require('./trusted-device-store.cjs');
const smsLimiter=new SmsLimiter();
let googleProof='';
let phoneProof='';
let pendingPhone='';
let ownerRecoveryToken='';
let vaultExpiry=null;
let trustedDeviceStore=null;
async function restoreTrustedOwner(){
  if(!trustedDeviceStore?.available())return {restored:false,reason:'Windows DPAPI is unavailable.'};
  const saved=await trustedDeviceStore.load();
  if(!saved)return {restored:false,reason:'This Windows profile has no enrolled owner device.'};
  if(saved.baseUrl!==baseUrl)
    return {restored:false,reason:'Your stored device belongs to a different Core URL.'};
  let response;
  try{
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),6000);
    try{response=await fetch(new URL('/ysai/owner-vault/device/unlock',baseUrl),{
      method:'POST',redirect:'error',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({deviceSecret:saved.deviceSecret}),
      signal:controller.signal
    });}finally{clearTimeout(timer);}
  }catch{return {restored:false,reason:'Local Core is unreachable. Start YSAI Core and reopen the app.'};}
  if(!response.ok){
    if(response.status===401||response.status===403||response.status===409)
      await trustedDeviceStore.clear();
    return {restored:false,reason:'Trusted owner device was rejected. Verify Google + SMS to enroll again.'};
  }
  const payload=await response.json();
  if(typeof payload.deviceSecret!=='string'||typeof payload.session?.token!=='string'||
     !payload.session?.expiresAt)
    throw new Error('Core returned an incomplete trusted-device session.');
  // Rotate the encrypted device credential before exposing any owner session.
  await trustedDeviceStore.save({...saved,deviceSecret:payload.deviceSecret});
  token=payload.session.token;
  vaultExpiry=payload.session.expiresAt;
  return {restored:true,owner:true,expiresAt:vaultExpiry,
    note:'Trusted Windows owner session restored. The device stays enrolled for up to seven days.'};
}
function settingsPath() { return path.join(app.getPath('userData'), 'connection.json'); }
async function loadSettings() {
  try {
    const json = JSON.parse(await readFile(settingsPath(), 'utf8'));
    baseUrl = normalizedBase(json.baseUrl);
  } catch { /* default to loopback */ }
}
async function saveSettings() {
  await mkdir(app.getPath('userData'), { recursive: true });
  await writeFile(settingsPath(), JSON.stringify({ baseUrl }, null, 2), { mode: 0o600 });
}
function registerIpc() {
  ipcMain.handle('ysai:mail-status', async(event)=>{
    ensureTrustedWindow(event);
    return {signedIn:Boolean(mailConnection),
      email:mailIdentity?.email||null,
      ownerAccess:Boolean(mailIdentity&&token===mailIdentity.accessToken)};
  });
  ipcMain.handle('ysai:mail-sign-in',async(event)=>{
    ensureTrustedWindow(event);
    // Never replace an existing owner session until this mail identity is
    // explicitly enrolled. Mail and Core sessions are separate privileges.
    const identity=await signInMail(baseUrl,url=>shell.openExternal(url));
    const connection=await mailJmap.session(identity);
    mailIdentity=identity;mailConnection=connection;
    let ownerAccess=false;
    try {
      const res=await fetch(new URL('/auth/whoami',baseUrl),{
        headers:{Authorization:'Bearer '+identity.accessToken},redirect:'error'
      });
      if(res.ok){
        const who=await res.json();
        token=identity.accessToken;ownerAccess=who.isOwner===true;
      }
    }catch{/* Core may still be local/offline. Mail login is separate. */}
    return {signedIn:true,email:identity.email,ownerAccess,
      note:ownerAccess?'Verified mailbox connected to YSAI Core.':
      'Mailbox signed in. Link owner access with your existing bootstrap account if required.'};
  });
  ipcMain.handle('ysai:mail-owner-link',async(event)=>{
    ensureTrustedWindow(event);
    if(!mailIdentity)throw new Error('Sign in to a verified mailbox first.');
    if(!token||token===mailIdentity.accessToken)
      throw new Error('First connect with the protected local owner bootstrap token in Settings.');
    const res=await fetch(new URL('/ysai/auth/link-owner-mail',baseUrl),{
      method:'POST',redirect:'error',
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({mailToken:mailIdentity.accessToken})
    });
    const response=await res.json().catch(()=>({}));
    if(!res.ok)throw new Error(response.detail||response.error||'Owner linking failed');
    // Future requests to Core now use the verified mailbox token. The original
    // temporary bootstrap credential is no longer needed in process memory.
    token=mailIdentity.accessToken;
    return {linked:true,email:mailIdentity.email};
  });
  ipcMain.handle('ysai:mail-folders',async(event)=>{
    ensureTrustedWindow(event);return mailJmap.folders(activeMail());
  });
  ipcMain.handle('ysai:mail-list',async(event,kind)=>{
    ensureTrustedWindow(event);return mailJmap.list(activeMail(),kind);
  });
  ipcMain.handle('ysai:mail-read',async(event,id)=>{
    ensureTrustedWindow(event);return mailJmap.read(activeMail(),id);
  });
  ipcMain.handle('ysai:mail-draft',async(event,entry)=>{
    ensureTrustedWindow(event);return mailJmap.createDraft(activeMail(),entry);
  });
  ipcMain.handle('ysai:mail-send',async(event,entry)=>{
    ensureTrustedWindow(event);return mailJmap.send(activeMail(),entry);
  });
  ipcMain.handle('ysai:mail-open-setup',async(event)=>{
    ensureTrustedWindow(event);
    await shell.openExternal('http://127.0.0.1:18080/admin');
    return {opened:true};
  });
  ipcMain.handle('ysai:mail-sign-out',async(event)=>{
    ensureTrustedWindow(event);
    if(mailIdentity&&token===mailIdentity.accessToken)token='';
    mailIdentity=null;mailConnection=null;
    return {signedIn:false,note:'Local mail session cleared. Revoke other active sessions from the mail provider account manager.'};
  });
  ipcMain.handle('ysai:preflight', async (_event, candidateUrl) => {
    const checked = normalizedBase(candidateUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(new URL('/health', checked), {
        redirect: 'manual',
        signal: controller.signal,
        headers: { Accept: 'application/json' }
      });
      if (!response.ok) return { reachable: false, status: response.status, detail: 'Core returned HTTP ' + response.status };
      const raw = await response.text();
      if (raw.length > 20000) throw new Error('Unexpectedly large health response');
      let health;
      try { health = JSON.parse(raw); } catch { throw new Error('Core did not return valid JSON health data'); }
      if (health?.service !== 'apex-core-api') return { reachable: false, detail: 'Unexpected service: this address is not Apex Core' };
      return {
        reachable: true, status: response.status, database: health.database?.ok === true,
        tier: health.tier || 'unknown', detail: health.ok ? 'Apex Core is running' : 'Apex Core reachable; database unhealthy'
      };
    } catch (error) {
      return { reachable: false, detail: error?.name === 'AbortError' ? 'Connection timed out' : String(error?.message || error) };
    } finally { clearTimeout(timer); }
  });
  ipcMain.handle('ysai:settings', () => ({ baseUrl, hasToken: Boolean(token) }));
  ipcMain.handle('ysai:hardware-report', async(event)=>{
    if(!windowRef||event.sender.id!==windowRef.webContents.id)throw new Error('Untrusted hardware request');
    return hardwareReport();
  });
  ipcMain.handle('ysai:select-file',async(event)=>{
    if(!windowRef||event.sender.id!==windowRef.webContents.id)throw new Error('Untrusted file request');
    const chosen=await dialog.showOpenDialog(windowRef,{
      title:'Choose one text/source file for Yui to preview',
      properties:['openFile'],
      filters:[{name:'Text, code and documentation',extensions:['txt','md','json','csv','js','ts','tsx','html','yaml','yml','log']}]
    });
    if(chosen.canceled||chosen.filePaths.length!==1)return null;
    return readSelectedFile(chosen.filePaths[0]);
  });

  ipcMain.handle('ysai:open-browser', async (event, url) => {
    if(!windowRef || event.sender.id!==windowRef.webContents.id) throw new Error('Untrusted browser launch caller');
    await openSaiBrowser(url,(snapshot)=>{
      if(windowRef&&!windowRef.isDestroyed()) {
        windowRef.webContents.send('ysai:browser-page',snapshot);
        windowRef.focus();
      }
    });
    return {opened:true};
  });

  ipcMain.handle('ysai:starter-knowledge', async () => {
    const raw=await readFile(path.join(__dirname,'starter-knowledge.json'),'utf8');
    if(raw.length>120000)throw new Error('Starter knowledge pack exceeds safe size.');
    const parsed=JSON.parse(raw);
    if(parsed.schemaVersion!==1||!Array.isArray(parsed.entries)||parsed.entries.length>60)
      throw new Error('Invalid starter knowledge pack.');
    return parsed;
  });

  ipcMain.handle('ysai:set-core-url', async (_event, value) => {
    const validated=normalizedBase(value);
    if(validated!==baseUrl){
      token='';googleProof='';phoneProof='';pendingPhone='';
      ownerRecoveryToken='';vaultExpiry=null;
    }
    baseUrl=validated;
    await saveSettings();
    return {baseUrl,hasToken:Boolean(token)};
  });
  ipcMain.handle('ysai:configure', async (_event, settings) => {
    if (!settings || typeof settings.baseUrl !== 'string' || typeof settings.token !== 'string') {
      throw new Error('Endpoint and bearer token required.');
    }
    const validated = normalizedBase(settings.baseUrl);
    if (!settings.token.trim() || settings.token.length > 16000) throw new Error('Invalid token.');
    baseUrl = validated;
    token = settings.token.trim();
    // This recovery credential never reaches renderer or disk. Backend still
    // validates its actual bootstrap privilege during enrollment.
    ownerRecoveryToken = token;
    googleProof='';phoneProof='';pendingPhone='';vaultExpiry=null;
    await saveSettings(); // never writes credentials to disk
    return { baseUrl, hasToken: true };
  });
  ipcMain.handle('ysai:clear', () => {
    token='';ownerRecoveryToken='';googleProof='';phoneProof='';
    pendingPhone='';vaultExpiry=null;
    return {hasToken:false};
  });
  ipcMain.handle('ysai:auth-providers', async () => {
    const config=await fetchConfig(baseUrl);
    return { googleEnabled: config.googleEnabled === true, phoneEnabled: config.phoneEnabled === true };
  });
  ipcMain.handle('ysai:google-login', async () => {
    const config=await fetchConfig(baseUrl);
    const session=await loginGoogle(config,baseUrl,url=>shell.openExternal(url));
    googleProof=session.accessToken;
    token=session.accessToken; // main process only, never return bearer credentials
    return { connected: true, owner: session.identity.isOwner === true };
  });
  ipcMain.handle('ysai:phone-request', async (_event, phone) => {
    if (!validPhone(phone)) throw new Error('Use an international E.164 phone number, e.g. +15551234567.');
    const config=await fetchConfig(baseUrl);
    if (!config.phoneEnabled) throw new Error('Phone OTP is disabled; configure an SMS provider first.');
    smsLimiter.consume(phone);
    phoneProof='';pendingPhone=phone;
    await authFetch(config,'otp',{phone,create_user:true});
    return {requested:true,
      note:'A sign-in code was requested for '+maskPhone(phone)+'. The provider accepted the request; actual SMS delivery is not guaranteed. Codes are never saved in YSAI.'};
  });
  ipcMain.handle('ysai:phone-verify', async (_event, phone, code) => {
    if (!validPhone(phone)||typeof code!=='string'|| !/^[0-9]{4,10}$/.test(code)) {
      throw new Error('Valid phone and numeric verification code required.');
    }
    const config=await fetchConfig(baseUrl);
    if (!config.phoneEnabled) throw new Error('Phone OTP is disabled.');
    if(phone!==pendingPhone)throw new Error('Request a new SMS code for this exact number before verification.');
    const result=await authFetch(config,'verify',{phone,token:code,type:'sms'});
    const session=await verifyWithCore(baseUrl,result.access_token);
    phoneProof=session.accessToken;
    token=session.accessToken;
    return {connected:true,owner:session.identity.isOwner===true};
  });

  // YSAI Owner Vault: the renderer receives only booleans and session expiry,
  // never Google tokens, SMS proofs, bootstrap secrets or owner bearer tokens.
  ipcMain.handle('ysai:owner-vault-status',async event=>{
    ensureTrustedWindow(event);
    const res=await fetch(new URL('/ysai/owner-vault/status',baseUrl),{redirect:'error'});
    if(!res.ok)throw new Error('Owner Vault is unavailable. Check Core and migration 010.');
    const info=await res.json();
    return {...info,googleVerified:Boolean(googleProof),smsVerified:Boolean(phoneProof),
      recoveryCredentialPresent:Boolean(ownerRecoveryToken),
      sessionExpiresAt:vaultExpiry};
  });
  ipcMain.handle('ysai:owner-vault-act',async(event,mode)=>{
    ensureTrustedWindow(event);
    if(!['enroll','unlock'].includes(mode))throw new Error('Invalid owner vault operation.');
    if(!googleProof||!phoneProof)
      throw new Error('Complete Google sign-in and a NEW verified SMS code first.');
    if(mode==='enroll'&&!ownerRecoveryToken)
      throw new Error('First connect with your original secure local owner recovery credential under Settings.');
    const res=await fetch(new URL('/ysai/owner-vault/'+mode,baseUrl),{
      method:'POST',redirect:'error',headers:{
        'Content-Type':'application/json',
        ...(mode==='enroll'?{Authorization:'Bearer '+ownerRecoveryToken}:{})
      },body:JSON.stringify({googleToken:googleProof,phoneToken:phoneProof})
    });
    const data=await res.json().catch(()=>({}));
    if(!res.ok)throw new Error(data.detail||data.error||'Owner Vault authorization was rejected.');
    if(typeof data.session?.token!=='string')throw new Error('Core returned no verified owner session.');
    token=data.session.token;
    vaultExpiry=data.session.expiresAt||null;
    // Fresh SMS session is single-use; never retain it for future unlocks.
    phoneProof='';pendingPhone='';
    return {owner:true,expiresAt:vaultExpiry,enrolled:mode==='enroll',
      note:'Owner Vault unlocked: both verified factors accepted.'};
  });
  ipcMain.handle('ysai:owner-vault-trust',async(event)=>{
    ensureTrustedWindow(event);
    if(!token.startsWith('yv1_')||!vaultExpiry||Date.parse(vaultExpiry)<=Date.now())
      throw new Error('Unlock the Owner Vault with Google + SMS before trusting this device.');
    if(!trustedDeviceStore?.available())
      throw new Error('This Windows profile does not have usable DPAPI encryption.');
    const label='YSAI Windows · '+(process.env.COMPUTERNAME||'Personal PC').slice(0,60);
    const res=await fetch(new URL('/ysai/owner-vault/device/register',baseUrl),{
      method:'POST',redirect:'error',headers:{
        'Authorization':'Bearer '+token,'Content-Type':'application/json'
      },body:JSON.stringify({name:label})
    });
    const payload=await res.json().catch(()=>({}));
    if(!res.ok)throw new Error(payload.detail||payload.error||'Trusted-device registration failed.');
    const d=payload.device;
    if(!d?.deviceSecret)throw new Error('Core did not issue a device credential.');
    try{
      await trustedDeviceStore.save({deviceSecret:d.deviceSecret,baseUrl,expiresAt:d.expiresAt});
    }catch(err){
      await fetch(new URL('/ysai/owner-vault/device/revoke-self',baseUrl),{
        method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({deviceSecret:d.deviceSecret})
      }).catch(()=>{});
      throw err;
    }
    return {trusted:true,expiresAt:d.expiresAt,
      note:'This Windows user account is trusted for seven days, with revocable encrypted credentials and rotating owner sessions.'};
  });
  ipcMain.handle('ysai:owner-vault-auto-restore',async(event)=>{
    ensureTrustedWindow(event);
    return await restoreTrustedOwner();
  });
  ipcMain.handle('ysai:owner-vault-untrust',async(event)=>{
    ensureTrustedWindow(event);
    const saved=await trustedDeviceStore?.load();
    if(!saved)return {revoked:false,note:'No trusted device is saved on this Windows account.'};
    const res=await fetch(new URL('/ysai/owner-vault/device/revoke-self',baseUrl),{
      method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({deviceSecret:saved.deviceSecret})
    }).catch(()=>null);
    if(!res?.ok)throw new Error('Core could not confirm device revocation. Start Core before removing local enrollment.');
    await trustedDeviceStore.clear();
    token='';vaultExpiry=null;
    return {revoked:true,note:'Trusted Windows device revoked in Core and removed from DPAPI storage.'};
  });
  ipcMain.handle('ysai:owner-vault-lock',async event=>{
    ensureTrustedWindow(event);
    if(token.startsWith('yv1_')){
      await fetch(new URL('/ysai/owner-vault/lock',baseUrl),{
        method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token}
      }).catch(()=>{});
    }
    token='';vaultExpiry=null;phoneProof='';googleProof='';pendingPhone='';
    ownerRecoveryToken='';
    return {locked:true};
  });
  ipcMain.handle('ysai:request', async (_event, endpoint, opts) => {
    // Refresh short owner sessions from the enrolled Windows credential
    // without storing owner bearers or reusing old SMS verification codes.
    if(token.startsWith('yv1_') && vaultExpiry &&
       Date.parse(vaultExpiry)-Date.now()<60000) {
      const status=await restoreTrustedOwner().catch(()=>({restored:false}));
      if(!status.restored && Date.parse(vaultExpiry)<=Date.now()) {
        token='';vaultExpiry=null;
      }
    }
    const method = ['GET','POST','PATCH','DELETE'].includes(opts?.method) ? opts.method : 'GET';
    if (!permitted(method, endpoint)) throw new Error('Endpoint is not permitted in this desktop client.');
    if (!token) throw new Error('Connect with an owner credential first.');
    const target = new URL(endpoint, baseUrl);
    if (target.origin !== baseUrl) throw new Error('Cross-origin request refused.');
    const data = opts?.body;
    if (['POST','PATCH'].includes(method) && (data === null || typeof data !== 'object' ||
        Array.isArray(data) || JSON.stringify(data).length > 150000)) {
      throw new Error('Invalid request body.');
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 120000);
    try {
      const response = await fetch(target, {
        method, redirect: 'manual', signal: controller.signal,
        headers: {
          Authorization: 'Bearer ' + token,
          ...(['POST','PATCH'].includes(method) ? { 'Content-Type': 'application/json' } : {})
        },
        ...(['POST','PATCH'].includes(method) ? { body: JSON.stringify(data) } : {})
      });
      if (response.status >= 300 && response.status < 400) throw new Error('Redirect refused.');
      const raw = await response.text();
      if (raw.length > 2000000) throw new Error('Response too large.');
      let body;
      try { body = JSON.parse(raw); } catch { body = { message: raw.slice(0, 500) }; }
      if (!response.ok) throw new Error(body.detail || body.error || 'HTTP ' + response.status);
      return body;
    } finally {
      clearTimeout(timeout);
    }
  });
}
async function createWindow() {
  windowRef = new BrowserWindow({
    width: 1280, height: 840, minWidth: 850, minHeight: 620,
    title: 'YSAI · Yui Super Artificial Intelligence',
    backgroundColor: '#0a1020',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      webSecurity: true
    }
  });
  windowRef.setMenuBarVisibility(false);
  await windowRef.loadFile(path.join(__dirname, 'index.html'));
  windowRef.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  windowRef.webContents.on('will-navigate', event => event.preventDefault());
}
app.whenReady().then(async () => {
  await loadSettings();
  trustedDeviceStore=deviceStore({safeStorage,userData:app.getPath('userData')});
  registerIpc();
  await createWindow();
  app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) void createWindow();
  });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('before-quit', () => {
   token='';ownerRecoveryToken='';googleProof='';phoneProof='';
   pendingPhone='';vaultExpiry=null;
   mailIdentity=null;mailConnection=null;
 });
module.exports = { normalizedBase, permitted };
