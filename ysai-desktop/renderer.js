'use strict';
const $ = id => document.getElementById(id);
const state = { messages: [], speak: false, busy: false };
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
  $('heading').textContent = ({ chat: 'Yui Chat', development: 'Development', memory: 'Memory', system: 'System Health', settings: 'Connection' })[page];
}
document.querySelectorAll('[data-page]').forEach(button => button.addEventListener('click', () => showPage(button.dataset.page)));
$('send').addEventListener('click', async () => {
  const input = $('message');
  const content = input.value.trim();
  if (!content || state.busy) return;
  state.busy = true; busy($('send'), true);
  addMessage('user', content);
  state.messages.push({ role: 'user', content });
  input.value = '';
  try {
    const result = await request('/yui/chat', { method: 'POST', body: { messages: state.messages.slice(-20) } });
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
$('clearChat').addEventListener('click', () => {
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
    const item = document.createElement('div');
    item.className = 'item';
    item.textContent = (change.change_key || change.id) + ' · ' + change.status + '\n' +
      (change.request_text || '').slice(0, 220);
    $('changes').appendChild(item);
  }
}
$('refreshChanges').addEventListener('click', () => { void refreshChanges().catch(() => {}); });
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
    $('connection').className = 'status ok';
    $('settingsStatus').textContent = 'Connection verified. Token stays in memory until the application closes.';
    showPage('chat');
  } catch (err) {
    $('settingsStatus').textContent = 'Connection failed: ' + err.message;
    $('connection').textContent = 'Not connected';
    $('connection').className = 'status error';
  } finally { busy($('connect'), false); }
});
$('disconnect').addEventListener('click', async () => {
  await window.ysai.clearCredentials();
  $('connection').textContent = 'Disconnected';
  $('connection').className = 'status';
  $('settingsStatus').textContent = 'Credentials cleared from application memory.';
});
void window.ysai.settings().then(settings => {
  $('coreUrl').value = settings.baseUrl;
  showPage('settings');
}).catch(err => notice(err.message, true));
