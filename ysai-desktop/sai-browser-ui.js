'use strict';
const $=id=>document.getElementById(id);
async function execute(fn){try{await fn();$('status').textContent='SAI Browser · Isolated';}
catch(e){$('status').textContent=String(e.message||e).slice(0,80);}}
const control=action=>execute(()=>window.sai.control(action));
$('back').addEventListener('click',()=>control('back'));
$('forward').addEventListener('click',()=>control('forward'));
$('reload').addEventListener('click',()=>control('reload'));
$('go').addEventListener('click',()=>execute(()=>window.sai.navigate($('address').value,$('engine').value)));
$('capture').addEventListener('click',()=>execute(async()=>{
  const answer=await window.sai.capturePage();
  $('status').textContent='Page text sent to YSAI preview ('+answer.characters+' chars); review before saving.';
}));
$('address').addEventListener('keydown',event=>{if(event.key==='Enter')$('go').click();});
window.sai.onState(state=>{
  const root=$('tabs');root.replaceChildren();
  for(const [index,tab] of (state.tabs||[]).entries()){
    const button=document.createElement('button');
    button.textContent=(tab.title||'New Tab').slice(0,24);
    button.title=tab.url;
    button.className=index===state.active?'active':'';
    button.addEventListener('click',()=>execute(()=>window.sai.switchTab(index)));
    root.appendChild(button);
    const closer=document.createElement('button');
    closer.textContent='×';closer.title='Close tab';
    closer.addEventListener('click',()=>execute(()=>window.sai.closeTab(index)));
    root.appendChild(closer);
  }
  const plus=document.createElement('button');plus.textContent='+';plus.title='New tab';
  plus.addEventListener('click',()=>execute(()=>window.sai.newTab()));
  root.appendChild(plus);
  const current=state.tabs?.[state.active];
  if(current&&document.activeElement!==$('address'))$('address').value=current.url||'';
});
document.addEventListener('keydown',event=>{
  if(event.ctrlKey&&event.key.toLowerCase()==='l'){event.preventDefault();$('address').focus();$('address').select();}
  if(event.ctrlKey&&event.key.toLowerCase()==='t'){event.preventDefault();void execute(()=>window.sai.newTab());}
  if(event.ctrlKey&&event.key.toLowerCase()==='w'){event.preventDefault();void execute(()=>window.sai.closeTab(0));}
});
