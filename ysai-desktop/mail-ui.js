'use strict';
// YSAI Mail frontend: all remote content is textContent. Never render HTML from
// emails, token material, URLs, or provider responses inside the webview.
(function(){
  const $=id=>document.getElementById(id);
  let connected=false;
  let folder='inbox';
  let busy=false;
  function message(text,problem=false) {
    $('mailStatus').textContent=text;
    $('mailStatus').style.color=problem?'#ff9898':'#9cc8e9';
  }
  function composeNotice(text,problem=false){
    $('mailComposeStatus').textContent=text;
    $('mailComposeStatus').style.color=problem?'#ff9898':'#9cc8e9';
  }
  function buttons(active){
    connected=active;
    $('mailSignOut').disabled=!active;
    $('mailSaveDraft').disabled=!active;
    $('mailSend').disabled=!active;
    $('mailLinkOwner').disabled=!active;
  }
  function setBusy(value){busy=value;
    for(const id of ['mailConnect','mailLinkOwner','mailInbox','mailSent',
      'mailDrafts','mailRefresh','mailSaveDraft','mailSend']){
      $(id).disabled=value||(id==='mailLinkOwner'&&!connected)||
        (['mailSaveDraft','mailSend'].includes(id)&&!connected);
    }
  }
  async function refresh(){
    if(!connected){
      $('mailMessages').textContent='Sign in to load messages.';
      return;
    }
    const results=await window.ysai.mailList(folder);
    $('mailFolderTitle').textContent=results.folder?.name||folder;
    const target=$('mailMessages');
    target.replaceChildren();
    const messages=results.messages||[];
    if(messages.length===0){
      target.textContent='No messages in this folder.';
      return;
    }
    for(const msg of messages){
      const card=document.createElement('button');
      card.className='mailItem'+(msg.unread?' unread':'');
      const header=document.createElement('strong');
      header.textContent=(msg.from||msg.to?.join(', ')||'Unknown sender')+
        ' · '+String(msg.subject||'(No subject)').slice(0,200);
      const excerpt=document.createElement('small');
      excerpt.textContent=String(msg.preview||'').slice(0,300);
      card.append(header,excerpt);
      card.addEventListener('click',async()=>{
        if(busy)return;
        setBusy(true);
        $('mailSelectedTitle').textContent='Loading selected message...';
        try{
          const detail=await window.ysai.mailRead(msg.id);
          $('mailSelectedTitle').textContent=detail.subject||'(No subject)';
          $('mailMessageDetail').textContent=
            'From: '+detail.from+'\nTo: '+(detail.to||[]).join(', ')+
            '\nDate: '+(detail.receivedAt||'')+'\n\n'+detail.body+
            '\n\n'+(detail.note||'');
        }catch(err){$('mailMessageDetail').textContent='Unable to read: '+err.message;}
        finally{setBusy(false);}
      });
      target.appendChild(card);
    }
  }
  function compose(){
    return {to:$('mailTo').value.trim(),
      subject:$('mailSubject').value.trim(),
      body:$('mailBodyText').value};
  }
  $('mailConnect').addEventListener('click',async()=>{
    setBusy(true);
    message('Opening private mail-provider sign-in...');
    try{
      const result=await window.ysai.mailSignIn();
      buttons(true);
      message(result.email+' — '+result.note);
      window.dispatchEvent(new Event('ysai:connected'));
      await refresh();
    }catch(err){message(err.message||String(err),true);}
    finally{setBusy(false);}
  });
  $('mailLinkOwner').addEventListener('click',async()=>{
    if(!connected||busy)return;
    if(!window.confirm('Link this independently verified mailbox to platform owner access? This authorizes it on future devices after signing in.'))return;
    setBusy(true);
    try{
      const result=await window.ysai.mailLinkOwner();
      message('Owner identity enrolled: '+result.email+
        '. Your verified mail account now authorizes YSAI Core on this device.');
      window.dispatchEvent(new Event('ysai:connected'));
    }catch(err){message('Unable to link owner: '+err.message,true);}
    finally{setBusy(false);}
  });
  $('mailSetup').addEventListener('click',async()=>{
    try{
      await window.ysai.mailOpenSetup();
      message('Opened the local mail-server setup. Complete its real account provisioning before signing in.');
    }catch(err){message('Cannot open mail setup: '+err.message,true);}
  });
  $('mailSignOut').addEventListener('click',async()=>{
    try{
      const result=await window.ysai.mailSignOut();
      buttons(false);
      $('mailMessages').textContent='Signed out.';
      $('mailMessageDetail').textContent='No message selected.';
      $('mailSelectedTitle').textContent='Message preview';
      message(result.note||'Signed out.');
      window.dispatchEvent(new Event('ysai:disconnected'));
    }catch(err){message(err.message,true);}
  });
  for(const [id,kind] of [['mailInbox','inbox'],['mailSent','sent'],['mailDrafts','drafts']]){
    $(id).addEventListener('click',async()=>{
      if(!connected)return;
      folder=kind;setBusy(true);
      try{await refresh();}
      catch(err){message('Unable to load '+kind+': '+err.message,true);}
      finally{setBusy(false);}
    });
  }
  $('mailRefresh').addEventListener('click',async()=>{
    setBusy(true);
    try{await refresh();}catch(err){message(err.message,true);}finally{setBusy(false);}
  });
  $('mailSaveDraft').addEventListener('click',async()=>{
    if(!connected||busy)return;
    setBusy(true);
    composeNotice('Saving draft to your own mail server...');
    try{
      const result=await window.ysai.mailDraft(compose());
      composeNotice('Draft saved on mail server. ID: '+result.id);
      if(folder==='drafts')await refresh();
    }catch(err){composeNotice('Draft not saved: '+err.message,true);}
    finally{setBusy(false);}
  });
  $('mailSend').addEventListener('click',async()=>{
    if(!connected||busy)return;
    const data=compose();
    if(!window.confirm('Submit this email to '+data.to+' using your verified mailbox?'))return;
    setBusy(true);composeNotice('Submitting message to your mail server...');
    try{
      const result=await window.ysai.mailSend(data);
      composeNotice(result.detail||'Submission accepted; delivery not confirmed.');
      $('mailTo').value='';$('mailSubject').value='';$('mailBodyText').value='';
      if(folder==='sent')await refresh();
    }catch(err){composeNotice('Submission could not be confirmed: '+err.message,true);}
    finally{setBusy(false);}
  });
  buttons(false);
  void window.ysai.mailStatus().then(s=>{
    if(s.signedIn){buttons(true);message('Signed in as '+s.email);
      void refresh().catch(e=>message(e.message,true));}
  }).catch(()=>{});
})();
