'use strict';
// All state is loaded from Apex Core. No simulated AI/agent statuses.
// This is a client for a workspace-scoped registry, not a second local database.
(function () {
  const $=id=>document.getElementById(id);
  const state={workspaces:[],workspaceId:'',brains:[],agents:[],knowledge:[],links:[],storeApps:[],storeSaved:[],identity:null};
  let initialized=false;
  const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function report(message,isError=false) {
    const node=$('notice');
    if (node){node.textContent=message;node.className=isError?'error':'';}
  }
  async function req(endpoint,options) {
    try {return await window.ysai.request(endpoint,options);}
    catch(e){report(String(e.message||e),true);throw e;}
  }
  function node(text,tag='div',className='item'){
    const el=document.createElement(tag);el.className=className;el.textContent=text;return el;
  }
  function action(text,callback,destructive=false) {
    const button=node(text,'button','miniAction');
    if (destructive)button.style.borderColor='#b37c53';
    button.addEventListener('click',async()=>{
      button.disabled=true;
      try{await callback();}catch(e){report(e.message,true);}
      finally{button.disabled=false;}
    });
    return button;
  }
  function selected(){
    if(!uuid.test(state.workspaceId))throw new Error('Select or create a workspace first.');
    return state.workspaceId;
  }
  function isOwner(){
    const workspace=state.workspaces.find(w=>w.id===state.workspaceId);
    return workspace?.role==='owner';
  }
  function showWorkspaceData(){
    $('agentCount').textContent=String(state.agents.length);
    $('brainCount').textContent=String(state.brains.length);
    $('knowledgeCount').textContent=String(state.knowledge.length);
    window.YSAIGraph?.setData({brains:state.brains,agents:state.agents,knowledge:state.knowledge,links:state.links});
    $('graphNote').textContent='Loaded '+state.agents.length+' agent definitions, '+state.brains.length+
      ' brains and '+state.knowledge.length+' knowledge sources. Relationships reflect stored workspace records.';
    $('deepBrainNote').textContent=$('graphNote').textContent;
  }
  async function refreshWorkspaces(selectId) {
    const data=await req('/ysai/workspaces');
    state.workspaces=Array.isArray(data.workspaces)?data.workspaces:[];
    const picker=$('workspaceSelect');
    picker.replaceChildren();
    picker.appendChild(new Option('Choose workspace',''));
    const list=$('workspacesList');list.replaceChildren();
    for(const w of state.workspaces){
      picker.appendChild(new Option(w.name+' · '+w.kind,w.id));
      const item=node(w.name+' · '+w.kind+' · '+w.role);
      item.appendChild(action('Open',()=>chooseWorkspace(w.id)));
      list.appendChild(item);
    }
    if(!state.workspaces.length)list.appendChild(node('No workspaces yet. Create a Personal, Business, Portfolio or Research world.'));
    const id=selectId || (state.workspaces.some(w=>w.id===state.workspaceId)?state.workspaceId:state.workspaces[0]?.id);
    if(id)await chooseWorkspace(id);
  }
  async function chooseWorkspace(id) {
    if(!uuid.test(id))return;
    const changed=state.workspaceId!==id;
    state.workspaceId=id;
    if(changed)window.dispatchEvent(new CustomEvent('ysai:workspace-changed',{detail:{workspaceId:id}}));
    $('workspaceSelect').value=id;
    state.agents=[];state.brains=[];state.knowledge=[];state.links=[];
    try {await refreshResources();}
    catch(e){report(e.message,true);}
  }
  async function refreshResources(){
    const id=selected();
    const routes=['agents','brains','knowledge','links'];
    const results=await Promise.allSettled(routes.map(route=>req('/ysai/'+route+'?workspaceId='+id)));
    for(let i=0;i<routes.length;i++){
      const field=routes[i];
      state[field]=results[i].status==='fulfilled'
        ? (results[i].value[field==='knowledge'?'items':field] || []) : [];
    }
    showWorkspaceData();
    renderAgents();renderBrains();renderKnowledge();renderLinks();renderMembers().catch(()=>{});
    void refreshStore().catch(()=>{});
  }
  function renderAgents(){
    for(const target of ['agentsList','fleetList']){
      const root=$(target);root.replaceChildren();
      if(!state.agents.length)root.appendChild(node('No agents have been created in this workspace.'));
      for(const agent of state.agents){
        const item=node(agent.name+' · '+agent.status+'\n'+agent.instruction.slice(0,240));
        if(target==='agentsList'){
          item.appendChild(action('Edit',async()=>{
            const name=window.prompt('Agent name',agent.name);if(name===null)return;
            const instruction=window.prompt('Agent instructions',agent.instruction);if(instruction===null)return;
            await req('/ysai/agents/'+agent.id,{method:'PATCH',body:{name:name.trim(),instruction:instruction.slice(0,8000)}});
            await refreshResources();
          }));
          item.appendChild(action('Delete',async()=>{
            if(!window.confirm('Delete agent '+agent.name+'? This cannot be undone.'))return;
            await req('/ysai/agents/'+agent.id,{method:'DELETE'});await refreshResources();
          },true));
        }
        root.appendChild(item);
      }
    }
  }
  function renderBrains(){
    const root=$('brainsList');root.replaceChildren();
    const options=$('agentBrain');options.replaceChildren();options.appendChild(new Option('No dedicated brain',''));
    if(!state.brains.length)root.appendChild(node('No model-route brains created in this workspace.'));
    for(const brain of state.brains){
      options.appendChild(new Option(brain.name,brain.id));
      const item=node(brain.name+' · '+brain.model_route+'\n'+brain.purpose.slice(0,180));
      item.appendChild(action('Delete',async()=>{
        if(!window.confirm('Delete brain '+brain.name+'? Assigned agents will lose this route.'))return;
        await req('/ysai/brains/'+brain.id,{method:'DELETE'});await refreshResources();
      },true));
      root.appendChild(item);
    }
  }
  function renderKnowledge(){
    const root=$('knowledgeList');root.replaceChildren();
    if(!state.knowledge.length)root.appendChild(node('No knowledge sources saved yet.'));
    for(const entry of state.knowledge){
      const item=node(entry.title+' · '+entry.source_type+(entry.source_url?'\n'+entry.source_url:''));
      item.appendChild(action('Inspect',async()=>{
        const data=await req('/ysai/knowledge/'+entry.id);
        window.alert(data.item?.source_type==='url_reference'
          ? 'Saved URL reference (not fetched):\n'+data.item.source_url
          : 'Stored source text:\n'+String(data.item?.content||'').slice(0,2500));
      }));
      if(isOwner())item.appendChild(action('Delete',async()=>{
        if(!window.confirm('Delete source '+entry.title+'?'))return;
        await req('/ysai/knowledge/'+entry.id,{method:'DELETE'});await refreshResources();
      },true));
      root.appendChild(item);
    }
  }
  function renderLinks(){
    const root=$('linksList');root.replaceChildren();
    const from=$('linkFrom'),to=$('linkTo');
    for(const picker of [from,to]){
      picker.replaceChildren();picker.appendChild(new Option('Select source',''));
      for(const item of state.knowledge)picker.appendChild(new Option(item.title,item.id));
    }
    const names=new Map(state.knowledge.map(item=>[item.id,item.title]));
    for(const link of state.links){
      const item=node((names.get(link.from_id)||link.from_id)+' → '+(names.get(link.to_id)||link.to_id)+' · '+link.relation);
      item.appendChild(action('Delete',async()=>{
        if(!window.confirm('Remove this knowledge link?'))return;
        await req('/ysai/links/'+link.id,{method:'DELETE'});await refreshResources();
      },true));
      root.appendChild(item);
    }
    if(!state.links.length)root.appendChild(node('No connected notes yet.'));
  }
  async function refreshStore(){
    const workspaceId=selected();
    const results=await Promise.allSettled([
      req('/ysas/apps?workspaceId='+workspaceId),
      req('/ysas/saved?workspaceId='+workspaceId)
    ]);
    state.storeApps=results[0].status==='fulfilled'?results[0].value.apps||[]:[];
    state.storeSaved=results[1].status==='fulfilled'?results[1].value.saved||[]:[];
    const catalog=$('storeCatalog');catalog.replaceChildren();
    if(!state.storeApps.length)catalog.appendChild(node('No apps registered in this workspace.'));
    for(const app of state.storeApps){
      const item=node(app.name+' · '+app.app_type+' · '+app.lifecycle+' · '+app.target_platform+
        '\\n'+String(app.description||'').slice(0,220)+
        '\\nPermissions requested (not granted): '+JSON.stringify(app.permission_manifest||[]));
      item.appendChild(action('Save shortcut',async()=>{
        await req('/ysas/save',{method:'POST',body:{workspaceId,appId:app.id}});
        await refreshStore();report('Shortcut saved. No executable was installed.');
      }));
      catalog.appendChild(item);
    }
    const saved=$('storeSaved');saved.replaceChildren();
    if(!state.storeSaved.length)saved.appendChild(node('No app shortcuts saved.'));
    for(const app of state.storeSaved){
      const item=node(app.name+' · '+app.app_type+' · '+app.lifecycle);
      if(app.app_type==='web'&&app.launch_url)item.appendChild(action('Open in SAI Browser',async()=>{
        await window.ysai.openSaiBrowser(app.launch_url);
      }));
      item.appendChild(action('Remove shortcut',async()=>{
        await req('/ysas/saved/'+app.id+'?workspaceId='+workspaceId,{method:'DELETE'});
        await refreshStore();
      },true));
      saved.appendChild(item);
    }
  }
  async function renderMembers(){
    const root=$('membersList');root.replaceChildren();
    if(!isOwner()){root.textContent='Only the workspace owner can inspect and change access grants.';return;}
    const data=await req('/ysai/access?workspaceId='+selected());
    for(const member of (data.users||[])){
      const item=node(member.user_id+' · '+member.role+' · Agents: '+member.can_manage_agents+
        ' · View agents: '+member.can_view_agents+' · View brains: '+member.can_view_brains+' · Brains: '+member.can_manage_brains+' · Write knowledge: '+member.can_manage_knowledge+' · Read knowledge: '+member.can_read_knowledge);
      item.appendChild(action('Revoke',async()=>{
        if(!window.confirm('Revoke workspace access for '+member.user_id+'?'))return;
        await req('/ysai/access/'+member.user_id+'?workspaceId='+selected(),{method:'DELETE'});
        await renderMembers();
      },true));
      root.appendChild(item);
    }
    if(!data.users?.length)root.appendChild(node('No other members have access.'));
  }
  function wire(id,fn){
    const button=$(id);if(!button)return;
    button.addEventListener('click',async()=>{button.disabled=true;try{await fn();}catch(e){report(e.message,true);}finally{button.disabled=false;}});
  }
  function init(){
    if(initialized)return;initialized=true;
    window.YSAIGraph?.init();
    $('workspaceSelect').addEventListener('change',event=>{void chooseWorkspace(event.target.value);});
    wire('createWorkspace',async()=>{
      const name=$('newWorkspaceName').value.trim();
      const kind=$('newWorkspaceKind').value;
      await req('/ysai/workspaces',{method:'POST',body:{name,kind}});
      $('newWorkspaceName').value='';
      await refreshWorkspaces();
    });
    wire('researchSearch',async()=>{
      const query=$('researchQuery').value.trim();
      $('researchStatus').textContent='Searching local source provider…';
      const result=await req('/ysai/research',{method:'POST',body:{
        workspaceId:selected(),query
      }});
      const output=$('researchResults');output.replaceChildren();
      $('researchStatus').textContent=result.results.length+' results · '+result.searchedAt+' · '+result.provider;
      if(!result.results.length)output.appendChild(node('No matching sources were returned. Try a different search.'));
      for(const item of result.results){
        const row=node(item.title+'\\n'+item.snippet+'\\nSource: '+item.url);
        const link=document.createElement('button');
        link.className='miniAction';link.textContent='Open in SAI Browser';
        link.addEventListener('click',()=>{
          void window.ysai.openSaiBrowser(item.url).catch(e=>report(e.message,true));
        });
        row.appendChild(link);output.appendChild(row);
      }
    });
    wire('refreshStore',refreshStore);
    wire('createStoreApp',async()=>{
      const slug=$('storeSlug').value.trim().toLowerCase();
      const appType=$('storeType').value;
      const result=await req('/ysas/apps',{method:'POST',body:{
        workspaceId:selected(),slug,name:$('storeName').value.trim(),
        description:$('storeDescription').value.trim(),appType,
        launchUrl:$('storeLaunch').value.trim()||null,
        sourceRepo:$('storeRepo').value.trim()||null,
        sha256:$('storeDigest').value.trim().toLowerCase()||null,
        targetPlatform:$('storePlatform').value,
        permissions:[]
      }});
      report(result.note||'Draft app registered. No installation or code execution.');
      await refreshStore();
    });
    wire('createAgent',async()=>{
      await req('/ysai/agents',{method:'POST',body:{
        workspaceId:selected(),name:$('newAgentName').value.trim(),
        instruction:$('newAgentInstruction').value.trim(),
        brainId:$('agentBrain').value||null,
      }});
      $('newAgentName').value='';$('newAgentInstruction').value='';await refreshResources();
      report('Draft agent saved. Running autonomously requires an execution adapter.');
    });
    wire('createKnowledgeLink',async()=>{
      const fromId=$('linkFrom').value,toId=$('linkTo').value;
      if(!uuid.test(fromId)||!uuid.test(toId)||fromId===toId)throw new Error('Choose two different knowledge sources.');
      await req('/ysai/links',{method:'POST',body:{
        workspaceId:selected(),fromId,toId,
        relation:$('linkRelation').value.trim()||'related'
      }});
      $('linkRelation').value='';await refreshResources();
      report('Knowledge backlink saved and displayed in the neural graph.');
    });
    wire('createBrain',async()=>{
      await req('/ysai/brains',{method:'POST',body:{
        workspaceId:selected(),name:$('newBrainName').value.trim(),
        purpose:$('newBrainPurpose').value.trim(),modelRoute:$('newBrainRoute').value,
      }});
      $('newBrainName').value='';$('newBrainPurpose').value='';await refreshResources();
      report('Brain route saved. It uses the model configured in Apex Core.');
    });
    wire('importStarterKnowledge',async()=>{
      const pack=await window.ysai.starterKnowledge();
      if(!Array.isArray(pack.entries))throw new Error('Invalid foundation pack.');
      const loaded=await req('/ysai/knowledge?workspaceId='+selected());
      const existing=new Set((loaded.items||[]).map(v=>v.title));
      let added=0;
      for(const entry of pack.entries){
        if(existing.has(entry.title))continue;
        await req('/ysai/knowledge',{method:'POST',body:{
          workspaceId:selected(),
          title:entry.title,
          sourceType:'owner_text',
          sourceUrl:entry.source,
          content:entry.content
        }});
        added++;
      }
      $('starterStatus').textContent=added+' new starter documents imported into this workspace. '+(pack.entries.length-added)+' already present.';
      await refreshResources();
    });
    wire('addKnowledge',async()=>{
      await req('/ysai/knowledge',{method:'POST',body:{
        workspaceId:selected(),title:$('knowledgeTitle').value.trim(),
        content:$('knowledgeText').value.trim(),sourceType:'owner_text',
        ...($('knowledgeSourceUrl').value.trim()?{sourceUrl:$('knowledgeSourceUrl').value.trim()}:{})
      }});
      $('knowledgeTitle').value='';$('knowledgeText').value='';$('knowledgeSourceUrl').value='';await refreshResources();
      report('Knowledge source saved. Model retrieval integration is separately gated.');
    });
    wire('reviewWebsite',async()=>{
      const response=await req('/ysai/review-site',{method:'POST',body:{
        workspaceId:selected(),title:$('reviewTitle').value.trim(),
        url:$('reviewUrl').value.trim()
      }});
      $('reviewStatus').textContent='Public website snapshot saved: '+response.readableCharacters+
        ' readable characters, fetched '+response.fetchedAt+
        '. This is one page, not a complete website crawl.';
      await refreshResources();
    });
    wire('saveUrl',async()=>{
      await req('/ysai/knowledge',{method:'POST',body:{
        workspaceId:selected(),title:$('reviewTitle').value.trim(),
        sourceType:'url_reference',sourceUrl:$('reviewUrl').value.trim(),content:''
      }});
      $('reviewStatus').textContent='URL reference stored. Live site contents have not yet been analyzed.';
      await refreshResources();
    });
    wire('grantAccess',async()=>{
      await req('/ysai/access',{method:'POST',body:{
        workspaceId:selected(),userId:$('memberUuid').value.trim(),role:$('memberRole').value,
        canViewAgents:$('viewAgents').checked,canManageAgents:$('allowAgents').checked,
        canViewBrains:$('viewBrains').checked,canManageBrains:$('allowBrains').checked,
        canManageKnowledge:$('allowKnowledgeWrite').checked,canReadKnowledge:$('allowKnowledge').checked,
      }});
      $('memberUuid').value='';await renderMembers();report('Workspace-scoped access grant saved.');
    });
    wire('modelsRefresh',async()=>{
      const data=await req('/health/providers');
      $('modelsReport').textContent=JSON.stringify(data,null,2).slice(0,16000);
    });
    wire('commandRefresh',async()=>{
      const data=await req('/health');
      $('commandHealth').textContent=data.ok?'Apex Core connected; database healthy':'Core reachable; database or runtime unhealthy';
      await refreshResources();
    });
    $('accountButton').addEventListener('click',()=>{document.querySelector('[data-page="people"]')?.click();});
    document.querySelectorAll('[data-jump]').forEach(button=>button.addEventListener('click',()=>document.querySelector('[data-page="'+button.dataset.jump+'"]')?.click()));
    window.addEventListener('ysai:graph-select',event=>{
      const info=event.detail||{};
      if(info.kind==='agent')document.querySelector('[data-page="agents"]')?.click();
      else if(info.kind==='brain')document.querySelector('[data-page="brain"]')?.click();
      else if(info.kind==='source')document.querySelector('[data-page="knowledge"]')?.click();
      report('Selected graph node: '+(info.label||'Yui'));
    });
    window.addEventListener('ysai:connected',async()=>{
      try{
        const system=await req('/yui/developer/console');
        state.identity=system.identity;
        $('corePill').textContent=system.identity?.isOwner?'Owner session verified':'Session connected';
        await refreshWorkspaces();
      }catch(e){
        $('corePill').textContent='Connected; platform setup needed';
        report('YSAI workspaces may require migration 006: '+e.message,true);
      }
    });
    window.addEventListener('ysai:disconnected',()=>{$('corePill').textContent='Core disconnected';});
  }
  window.YSAICommand={init,refreshWorkspaces,refreshResources,selectedWorkspace:()=>state.workspaceId};
  init();
})();
