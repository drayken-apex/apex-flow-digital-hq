'use strict';
const $ = id => document.getElementById(id);
const state = { messages: [], conversationId: null, speak: false, busy: false };
function notice(message, isError = false) {
  $('notice').textContent = message;
  $('notice').className = isError ? 'error' : '';
}
function stringify(value) { return JSON.stringify(value, null, 2); }
function addMessage(role, content) {
  const el = document.createElement('div');
  el.className = 'bubble ' + (role === 'user' ? 'user' : 'yui');
  el.textContent = content;
  $('chatlog').appendChild(el);
  $('chatlog').scrollTop = $('chatlog').scrollHeight;
  if (role !== 'user' && state.speak && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(content.slice(0, 4000)));
  }
}
function busy(button, active) { button.disabled = active; }
async function request(endpoint, options) {
  try {
    const result = await window.ysai.request(endpoint, options);
    notice('Connected · last action succeeded');
    return result;
  } catch (err) {
    notice(err.message || String(err), true);
    throw err;
  }
}
function showPage(page) {
  document.querySelectorAll('.page').forEach(el => el.classList.toggle('active', el.id === 'page-' + page));
  document.querySelectorAll('[data-page]').forEach(el => el.classList.toggle('active', el.dataset.page === page));
  const labels = {
    command:'Command Center',chat:'Yui Chat',brain:'Neural Brain',memory:'Memory',mail:'Axiom Mail',
    knowledge:'Knowledge Vault',research:'Research Lab',agents:'Super Agent Studio',profile:'My Profile',
    fleet:'Agent Fleet',ysas:'YSAS App Store',development:'Development',tasks:'Tasks',browser:'Website Review',saibrowser:'SAI Browser',
    models:'Models & Compute',devices:'Devices & Hardware',voice:'Voice & Presence',system:'System Health',
    workspaces:'Workspaces',people:'Users & Access',settings:'Settings & Sign-in'
  };
  $('heading').textContent = labels[page] || 'YSAI';
}
document.querySelectorAll('[data-page]').forEach(button => button.addEventListener('click', () => showPage(button.dataset.page)));
window.ysai.onBrowserPage(snapshot=>{
  if (!snapshot || typeof snapshot.text !== 'string' || typeof snapshot.url !== 'string') return;
  $('knowledgeTitle').value=String(snapshot.title||'Captured website').slice(0,200);
  $('knowledgeText').value=snapshot.text.slice(0,30000);
  $('knowledgeSourceUrl').value=snapshot.url.slice(0,1500);
  showPage('knowledge');
  notice('SAI Browser captured this page. Review the text and destination workspace before clicking Store provided text.');
});
$('chooseKnowledgeFile').addEventListener('click',async()=>{
  $('chooseKnowledgeFile').disabled=true;
  try {
    const file=await window.ysai.selectTextFile();
    if(!file)return;
    $('knowledgeTitle').value=file.name;
    $('knowledgeText').value=file.content;
    $('knowledgeSourceUrl').value='';
    $('fileImportStatus').textContent=file.name+' · '+file.bytes+' bytes previewed locally. Review before storing.';
    showPage('knowledge');
  }catch(err){notice(err.message||String(err),true);}
  finally{$('chooseKnowledgeFile').disabled=false;}
});
$('inspectHardware').addEventListener('click',async()=>{
  $('inspectHardware').disabled=true;
  try {
    const report=await window.ysai.hardwareReport();
    $('hardwareData').textContent=JSON.stringify(report,null,2);
    notice('Read-only hardware diagnostics completed. No settings were modified.');
  }catch(err){$('hardwareData').textContent=err.message||String(err);}
  finally{$('inspectHardware').disabled=false;}
});
$('hardwareAdvice').addEventListener('click',()=>{
  const report=$('hardwareData').textContent;
  $('message').value='Review this read-only Windows hardware report and suggest safe, reversible performance improvements. Do not execute any changes without approval.\\n'+report.slice(0,3500);
  showPage('chat');
});
$('launchSaiBrowser').addEventListener('click',async()=>{
  $('launchSaiBrowser').disabled=true;
  try { await window.ysai.openSaiBrowser(); notice('SAI Browser window opened.'); }
  catch(err){ notice(err.message||String(err),true); }
  finally {$('launchSaiBrowser').disabled=false;}
});

$('send').addEventListener('click', async () => {
  const input = $('message');
  const content = input.value.trim();
  if (!content || state.busy) return;
  state.busy = true; busy($('send'), true);
  addMessage('user', content);
  state.messages.push({ role: 'user', content });
  input.value = '';
  try {
    const workspaceId = window.YSAICommand?.selectedWorkspace?.() || '';
    if (!workspaceId) throw new Error('Select or create a workspace first to keep this chat isolated.');
    const result = await request('/ysai/chat/session', { method: 'POST', body: {
      workspaceId, message: content,
      ...(state.conversationId?{conversationId:state.conversationId}:{})
    }});
    state.conversationId = result.conversationId;
    void refreshChatHistory();
    // Existing Yui runtime returns an envelope; resolve only documented reply forms.
    const reply = typeof result.reply === 'string' ? result.reply :
      typeof result.message === 'string' ? result.message :
      typeof result.answer === 'string' ? result.answer :
      typeof result.response === 'string' ? result.response :
      null;
    if (!reply) {
      addMessage('yui', 'The server responded without a recognized reply field. Raw result:\n' + stringify(result).slice(0, 4000));
    } else {
      addMessage('yui', reply);
      state.messages.push({ role: 'assistant', content: reply });
    }
  } catch (err) { addMessage('yui', 'Request failed: ' + err.message); }
  finally { state.busy = false; busy($('send'), false); }
});
$('message').addEventListener('keydown', event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); $('send').click(); } });
async function refreshChatHistory() {
  const workspaceId=window.YSAICommand?.selectedWorkspace?.();
  if(!workspaceId)return;
  try{
    const result=await request('/ysai/conversations?workspaceId='+workspaceId);
    const list=$('chatHistory');
    list.replaceChildren();
    list.appendChild(new Option('New conversation',''));
    for(const record of (result.conversations||[])) {
      list.appendChild(new Option(
        String(record.title||'Conversation').slice(0,70),record.id
      ));
    }
    list.value=state.conversationId||'';
  }catch(err){notice('Unable to load conversation history: '+err.message,true);}
}
$('loadHistory').addEventListener('click',async()=>{
  const workspaceId=window.YSAICommand?.selectedWorkspace?.();
  const id=$('chatHistory').value;
  if(!id||!workspaceId)return;
  try{
    const result=await request('/ysai/conversations/'+id+'?workspaceId='+workspaceId);
    state.conversationId=id;
    state.messages=[];
    $('chatlog').replaceChildren();
    for(const message of result.messages||[]){
      if(message.role==='user'||message.role==='assistant'){
        addMessage(message.role==='user'?'user':'yui',message.content);
        state.messages.push({role:message.role,content:message.content});
      } else addMessage('yui','Previous model error: '+message.content);
    }
    if(!result.messages?.length)addMessage('yui','This conversation has no messages yet.');
  }catch(err){notice('Could not restore conversation: '+err.message,true);}
});
window.addEventListener('ysai:workspace-changed', () => {
  state.conversationId = null;
  state.messages = [];
  $('chatlog').replaceChildren();
  addMessage('yui', 'Workspace changed. This conversation has been cleared to keep worlds separate.');
  void refreshChatHistory();
});
$('clearChat').addEventListener('click', () => {
  state.conversationId = null;
  $('chatHistory').value='';
  state.messages = [];
  $('chatlog').replaceChildren();
  addMessage('yui', 'New conversation. Previous messages are no longer in this window; Yui memory remains stored on the server.');
});
$('speakToggle').addEventListener('click', () => {
  state.speak = !state.speak;
  $('speakToggle').textContent = 'Voice: ' + (state.speak ? 'On' : 'Off');
  if (!state.speak && 'speechSynthesis' in window) window.speechSynthesis.cancel();
});
$('devSend').addEventListener('click', async () => {
  const content = $('devPrompt').value.trim();
  if (!content) return;
  busy($('devSend'), true);
  $('devReply').textContent = 'Working through authorized tools…';
  try {
    const project = $('project').value.trim();
    const result = await request('/yui/developer/chat', {
      method: 'POST', body: { messages: [{ role: 'user', content }], ...(project ? { project } : {}) }
    });
    $('devReply').textContent = String(result.reply || 'No model reply') + '\nPhase: ' + result.phase;
    $('devSteps').textContent = stringify(result.steps || []);
    await refreshChanges();
  } catch (err) { $('devReply').textContent = err.message; }
  finally { busy($('devSend'), false); }
});
async function refreshChanges() {
  const result = await request('/yui/changes');
  $('changes').replaceChildren();
  const changes = Array.isArray(result.changes) ? result.changes : [];
  if (!changes.length) $('changes').textContent = 'No change records.';
  for (const change of changes.slice(0, 30)) {
    const key = String(change.change_key || '');
    const item = document.createElement('button');
    item.className = 'item';
    item.style.textAlign = 'left';
    item.textContent = key + ' · ' + change.status + '\n' +
      (change.request_text || '').slice(0, 220);
    item.disabled = !/^YUI-[0-9]{1,10}$/.test(key);
    item.addEventListener('click', () => { void selectChange(key); });
    $('changes').appendChild(item);
  }
}
$('refreshChanges').addEventListener('click', () => { void refreshChanges().catch(() => {}); });

let selectedChange = null;
async function selectChange(key) {
  if (!/^YUI-[0-9]{1,10}$/.test(key)) throw new Error('Invalid change reference');
  selectedChange = null;
  ['approveChange', 'rejectChange', 'reviseChange'].forEach(id => { $(id).disabled = true; });
  $('selectedChangeStatus').textContent = 'Loading ' + key + '…';
  try {
    const [details, consoleState] = await Promise.all([
      request('/yui/changes/' + key),
      request('/yui/developer/console')
    ]);
    if (!details.change || details.change.change_key !== key) throw new Error('Change record mismatch');
    selectedChange = details.change;
    const owner = consoleState.identity?.isOwner === true && consoleState.identity?.authorization?.builder_approval === 'allowed';
    const status = details.change.status;
    $('selectedChangeStatus').textContent = key + ' · ' + status +
      (owner ? ' · verified owner' : ' · read-only identity');
    $('selectedChangeDetails').textContent = stringify({
      change: details.change,
      commandRuns: details.commandRuns || []
    }).slice(0, 35000);
    $('approveChange').disabled = !owner || status !== 'READY_FOR_REVIEW';
    $('rejectChange').disabled = !owner || ['DISCARDED', 'APPROVED'].includes(status);
    $('reviseChange').disabled = ['DISCARDED', 'APPROVED'].includes(status);
  } catch (error) {
    $('selectedChangeStatus').textContent = String(error.message || error);
    $('selectedChangeDetails').textContent = 'Unable to inspect change.';
  }
}
async function performChangeAction(tool, args) {
  if (!selectedChange) return;
  const key = selectedChange.change_key;
  if (!/^YUI-[0-9]{1,10}$/.test(key)) return;
  const result = await request('/yui/developer/' + tool, {
    method: 'POST', body: { change: key, ...args }
  });
  if (!result.ok) throw new Error(result.failure || 'Backend rejected action');
  await selectChange(key);
  await refreshChanges();
}
$('approveChange').addEventListener('click', async () => {
  if (!selectedChange || selectedChange.status !== 'READY_FOR_REVIEW') return;
  if (!window.confirm('Approve ' + selectedChange.change_key + '? This authorizes a future merge; it does NOT deploy.')) return;
  $('approveChange').disabled = true;
  try { await performChangeAction('change_approve', {}); }
  catch (error) { notice(error.message, true); }
});
$('rejectChange').addEventListener('click', async () => {
  if (!selectedChange) return;
  const reason = window.prompt('Reason for rejecting this change:');
  if (reason === null) return;
  $('rejectChange').disabled = true;
  try { await performChangeAction('change_reject', { reason: reason.slice(0, 500) }); }
  catch (error) { notice(error.message, true); }
});
$('reviseChange').addEventListener('click', async () => {
  if (!selectedChange) return;
  const instruction = window.prompt('What should Yui revise?');
  if (!instruction || !instruction.trim()) return;
  $('reviseChange').disabled = true;
  try { await performChangeAction('change_revise', { instruction: instruction.trim().slice(0, 2000) }); }
  catch (error) { notice(error.message, true); }
});
$('checkCore').addEventListener('click', async () => {
  $('checkCore').disabled = true;
  $('preflight').textContent = 'Checking health endpoint…';
  try {
    const result = await window.ysai.preflight($('coreUrl').value.trim());
    $('preflight').textContent = stringify(result);
    notice(result.reachable ? result.detail : 'Connection failed: ' + result.detail, !result.reachable);
  } catch (error) {
    $('preflight').textContent = error.message || String(error);
    notice('Invalid Core URL', true);
  } finally { $('checkCore').disabled = false; }
});

$('refreshMemory').addEventListener('click', async () => {
  try {
    const result = await request('/yui/memory');
    $('memoryList').replaceChildren();
    for (const memory of (result.memories || []).slice(0, 40)) {
      const item = document.createElement('div');
      item.className = 'item';
      item.textContent = (memory.kind || 'memory') + ' · ' + (memory.subject || '') +
        '\n' + (memory.content || '').slice(0, 500);
      $('memoryList').appendChild(item);
    }
    if (!result.memories?.length) $('memoryList').textContent = 'No accessible memories.';
  } catch {}
});
async function refreshHealth() {
  const outcomes = await Promise.allSettled([request('/health'), request('/health/providers')]);
  $('health').textContent = outcomes[0].status === 'fulfilled' ? stringify(outcomes[0].value) : String(outcomes[0].reason);
  $('providers').textContent = outcomes[1].status === 'fulfilled' ? stringify(outcomes[1].value) : String(outcomes[1].reason);
}
$('refreshHealth').addEventListener('click', () => { void refreshHealth(); });
$('connect').addEventListener('click', async () => {
  busy($('connect'), true);
  try {
    await window.ysai.configure({ baseUrl: $('coreUrl').value.trim(), token: $('token').value.trim() });
    $('token').value = '';
    // Verify authentication, not just a 200 status from public /health.
    const who = await request('/yui/system');
    $('connection').textContent = 'Connected · ' + (who.runtime || 'Yui');
    // Check sign-in methods only after a functioning Core is available.
    void $('checkAuthProviders').click();
    $('connection').className = 'status ok';
    $('settingsStatus').textContent = 'Connection verified. Token stays in memory until the application closes.';
    void refreshOwnerVault();
    window.dispatchEvent(new Event("ysai:connected"));
    showPage('chat');
  } catch (err) {
    await window.ysai.clearCredentials().catch(() => {});
    $('settingsStatus').textContent = 'Connection failed: ' + err.message;
    $('connection').textContent = 'Not connected';
    $('connection').className = 'status error';
  } finally { busy($('connect'), false); }
});
async function markAuthenticated(outcome) {
  $('token').value = '';
  $('connection').textContent = outcome.owner ? 'Connected · Verified owner' : 'Connected · Member';
  $('connection').className = 'status ok';
  $('settingsStatus').textContent = outcome.owner
    ? 'Signed in. Verified owner access is resolved by the server.'
    : 'Signed in. Access to workspaces depends on your owner-assigned permissions.';
  window.dispatchEvent(new Event('ysai:connected'));
  showPage('command');
}
$('checkAuthProviders').addEventListener('click', async () => {
  $('checkAuthProviders').disabled = true;
  try {
    await window.ysai.setCoreUrl($('coreUrl').value.trim());
    const available = await window.ysai.authProviders();
    $('googleSignIn').disabled = !available.googleEnabled;
    $('requestOtp').disabled = !available.phoneEnabled;
    $('verifyOtp').disabled = !available.phoneEnabled;
    $('authStatus').textContent = 'Google: ' + (available.googleEnabled ? 'Ready to sign in' : 'Provider configuration required') +
      ' · Phone: ' + (available.phoneEnabled ? 'Ready to verify' : 'Not configured') +
      '. Google requires a trusted GoTrue issuer, Google client credentials and a desktop callback allowlist. Creating a Google account alone does not grant owner privileges.';
  } catch (err) {
    $('authStatus').textContent = 'Authentication discovery failed: ' + err.message;
    notice(err.message, true);
  } finally { $('checkAuthProviders').disabled = false; }
});
$('googleSignIn').addEventListener('click', async () => {
  $('googleSignIn').disabled = true;
  $('authStatus').textContent = 'Google sign-in opened in your browser. Complete the account sign-in there.';
  try {
    const outcome = await window.ysai.googleLogin();
    await markAuthenticated(outcome);
    await refreshOwnerVault();
  } catch (err) {
    $('authStatus').textContent = 'Google sign-in failed: ' + err.message;
    notice(err.message, true);
  } finally { $('googleSignIn').disabled = false; }
});
$('requestOtp').addEventListener('click', async () => {
  $('requestOtp').disabled = true;
  try {
    const result = await window.ysai.phoneRequest($('loginPhone').value.trim());
    $('authStatus').textContent = result.note || 'SMS code requested.';
  } catch (err) {
    $('authStatus').textContent = err.message;notice(err.message, true);
  } finally { $('requestOtp').disabled = false; }
});
$('verifyOtp').addEventListener('click', async () => {
  $('verifyOtp').disabled = true;
  try {
    const outcome = await window.ysai.phoneVerify($('loginPhone').value.trim(),$('loginCode').value.trim());
    $('loginCode').value = '';
    await markAuthenticated(outcome);
    await refreshOwnerVault();
  } catch (err) { $('authStatus').textContent = err.message;notice(err.message,true); }
  finally { $('verifyOtp').disabled = false; }
});
let ownerVaultEnrolled=false;
function vaultFactor(id,active,yes,no){
  const el=$(id);
  el.classList.toggle('on',Boolean(active));
  el.querySelector('span').textContent=active?yes:no;
}
async function refreshOwnerVault(){
  $('vaultRefresh').disabled=true;
  try{
    const result=await window.ysai.ownerVaultStatus();
    ownerVaultEnrolled=Boolean(result.enrolled);
    vaultFactor('vaultGoogleStatus',result.googleVerified,
      'Provider verified for this session','Google sign-in required');
    vaultFactor('vaultSmsStatus',result.smsVerified,
      'Fresh SMS session verified','Request and verify a new SMS code');
    $('vaultGoogleRing').classList.toggle('on',Boolean(result.googleVerified));
    $('vaultSmsRing').classList.toggle('on',Boolean(result.smsVerified));
    const ready=Boolean(result.configured)&&Boolean(result.googleVerified)&&Boolean(result.smsVerified);
    $('vaultEnroll').disabled=!ready||ownerVaultEnrolled||!result.recoveryCredentialPresent;
    $('vaultUnlock').disabled=!ready||!ownerVaultEnrolled;
    $('vaultLock').disabled=!result.sessionExpiresAt;
    $('vaultTrust').disabled=!result.sessionExpiresAt;
    // Removal requires the server to revoke the saved device.
    $('vaultUntrust').disabled=false;
    $('vaultVisual').classList.toggle('unlocked',Boolean(result.sessionExpiresAt));
    $('vaultStatus').textContent=!result.configured
      ? 'Google OAuth or SMS is not configured on Core. Finish provider setup to activate the Owner Vault.'
      : ownerVaultEnrolled
      ? 'Your owner factors are enrolled. Use Google sign-in plus a NEW SMS verification to unlock.'
      : 'Initial enrollment: connect with your protected owner recovery token, sign in with Google, verify your phone, then enroll.';
    $('vaultExpiry').textContent=result.sessionExpiresAt
      ? 'Owner Vault session expires at '+new Date(result.sessionExpiresAt).toLocaleTimeString()
      : 'Owner Vault locked. No active privileged session on this device.';
  }catch(err){
    $('vaultStatus').textContent='Owner Vault unavailable: '+(err.message||String(err));
    $('vaultEnroll').disabled=true;$('vaultUnlock').disabled=true;
    $('vaultLock').disabled=true;
  }finally{$('vaultRefresh').disabled=false;}
}
$('vaultRefresh').addEventListener('click',()=>{void refreshOwnerVault();});
$('vaultTrust').addEventListener('click',async()=>{
  $('vaultTrust').disabled=true;
  try{
    const result=await window.ysai.ownerVaultTrust();
    $('vaultStatus').textContent=result.note;
  }catch(err){$('vaultStatus').textContent='Trusted-device setup failed: '+err.message;}
  finally{await refreshOwnerVault();}
});
$('vaultUntrust').addEventListener('click',async()=>{
  if(!window.confirm('Remove this Windows PC as a trusted YSAI owner device? You will need Google and SMS again.'))return;
  $('vaultUntrust').disabled=true;
  try{
    const result=await window.ysai.ownerVaultUntrust();
    $('vaultStatus').textContent=result.note;
    window.dispatchEvent(new Event('ysai:disconnected'));
  }catch(err){$('vaultStatus').textContent='Device revocation failed: '+err.message;}
  finally{await refreshOwnerVault();}
});
async function actOnVault(mode,button){
  busy(button,true);
  try{
    const result=await window.ysai.ownerVaultAct(mode);
    $('vaultStatus').textContent=result.note;
    await markAuthenticated(result);
    await refreshOwnerVault();
  }catch(err){
    $('vaultStatus').textContent='Owner authorization refused: '+(err.message||String(err));
    notice(err.message||String(err),true);
    await refreshOwnerVault();
  }finally{busy(button,false);}
}
$('vaultEnroll').addEventListener('click',()=>{void actOnVault('enroll',$('vaultEnroll'));});
$('vaultUnlock').addEventListener('click',()=>{void actOnVault('unlock',$('vaultUnlock'));});
$('vaultLock').addEventListener('click',async()=>{
  busy($('vaultLock'),true);
  try{
    const result=await window.ysai.ownerVaultLock();
    $('settingsStatus').textContent='Owner Vault locked. Google + a new SMS code required for the next unlock.';
    window.dispatchEvent(new Event('ysai:disconnected'));
    $('connection').textContent='Owner Vault locked';
    $('connection').className='status';
    showPage('settings');
  }catch(err){notice(err.message||String(err),true);}
  finally{await refreshOwnerVault();}
});
window.addEventListener('ysai:connected',()=>{void refreshOwnerVault();});
$('disconnect').addEventListener('click', async () => {
  await window.ysai.clearCredentials();
  $('connection').textContent = 'Disconnected';
  $('connection').className = 'status';
  $('settingsStatus').textContent = 'Credentials cleared from application memory.';
  await refreshOwnerVault();
  window.dispatchEvent(new Event("ysai:disconnected"));
});
void window.ysai.settings().then(async settings => {
  $('coreUrl').value=settings.baseUrl;
  showPage('settings');
  const restored=await window.ysai.ownerVaultAutoRestore();
  if(restored.restored){
    await markAuthenticated(restored);
    $('settingsStatus').textContent=restored.note;
  }else{
    $('vaultStatus').textContent=restored.reason||'Trusted owner session unavailable.';
    void refreshOwnerVault();
  }
}).catch(err => notice(err.message, true));
