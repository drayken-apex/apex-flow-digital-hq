const $ = id => document.getElementById(id);
const hash = new URLSearchParams(location.hash.slice(1));
if (hash.has('key')) { sessionStorage.setItem('yui-key', hash.get('key')); history.replaceState(null, '', '/'); }
const key = sessionStorage.getItem('yui-key');
let initialized = false;
async function api(path, body) {
  const response = await fetch(path, {method:body ? 'POST':'GET', headers:{Authorization:`Bearer ${key || ''}`, 'Content-Type':'application/json'}, ...(body ? {body:JSON.stringify(body)}:{})});
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}
const gb = n => `${(n / 1024 ** 3).toFixed(1)} GB`;
function message(role, text) { const div=document.createElement('div');div.className=`message ${role}`;const label=document.createElement('b');label.textContent=role==='user'?'You':'Yui';div.append(label,document.createTextNode(text));$('messages').append(div);$('messages').scrollTop=$('messages').scrollHeight; }
async function historyForMode() { const rows=await api(`/api/history?mode=${$('mode').value}`);$('messages').replaceChildren();rows.forEach(row=>message(row.role,row.content)); }
async function refresh() {
  try { const s=await api('/api/status');$('connection').textContent='LOCAL CONNECTION';$('yui').textContent=s.yui?.status==='ok'?'Yui is online':'Yui is offline';$('updated').textContent=s.updated?`Updated ${new Date(s.updated*1000).toLocaleTimeString()}`:'Collecting metrics';$('cpu').textContent=s.cpu_percent==null?'—':`${s.cpu_percent}%`;$('ram').textContent=s.ram_percent==null?'—':`${s.ram_percent}%`;$('ram-detail').textContent=s.ram_total?`${gb(s.ram_available)} available / ${gb(s.ram_total)}`:'Unavailable';$('gpu').textContent=s.gpu_percent==null?'—':`${s.gpu_percent}%`;$('gpu-detail').textContent=s.gpu_total_mb?`${Math.round(s.gpu_used_mb)} / ${Math.round(s.gpu_total_mb)} MB · ${s.gpu_temperature}°C`:'Unavailable';$('disk').textContent=s.disk_free==null?'—':gb(s.disk_free);if(!initialized){$('mode').value=s.preferences.mode;$('voice').checked=s.preferences.voice;initialized=true;await historyForMode();}$('voice-state').textContent=s.preferences.voice?(s.voice?.status || 'Voice worker is starting'):'Voice is off';if(!$('send').disabled)await historyForMode();
  } catch(error){$('connection').textContent='DISCONNECTED';$('error').textContent=error.message;}
}
async function savePreferences(){try{await api('/api/preferences',{mode:$('mode').value,voice:$('voice').checked});await historyForMode();await refresh();}catch(error){$('error').textContent=error.message;}}
$('mode').addEventListener('change',savePreferences);$('voice').addEventListener('change',savePreferences);
$('chat').addEventListener('submit',async event=>{event.preventDefault();const text=$('prompt').value.trim();if(!text)return;$('send').disabled=true;$('error').textContent='';try{await api('/api/chat',{text,mode:$('mode').value});$('prompt').value='';await historyForMode();}catch(error){$('error').textContent=error.message;}finally{$('send').disabled=false;}});
refresh();setInterval(refresh,5000);

document.querySelectorAll('[data-command]').forEach(button=>button.addEventListener('click',()=>{
  if($('send').disabled)return;
  $('prompt').value=button.dataset.command;
  $('chat').requestSubmit();
}));