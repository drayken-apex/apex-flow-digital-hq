'use strict';
// Standard JMAP (RFC 8620/8621) mail client. All requests use a verified user's
// own OAuth token and stay on the pinned mail origin. Nothing is simulated.
const MAIL='urn:ietf:params:jmap:mail';
const CORE='urn:ietf:params:jmap:core';
const SUBMISSION='urn:ietf:params:jmap:submission';
function validMailAddress(s){return typeof s==='string'&&s.length<=320&&/^[^\s@,<>]+@[^\s@,<>]+\.[a-z]{2,}$/i.test(s);}
function checkUrl(u,origin){
  const parsed=new URL(u,origin);
  if(parsed.origin!==origin||parsed.username||parsed.password||
    parsed.protocol!==(origin.startsWith('https:')?'https:':'http:'))
    throw new Error('JMAP returned an untrusted server address');
  return parsed.toString();
}
async function getJson(url,token,fetcher=fetch,body){
  const res=await fetcher(url,{
    method:body?'POST':'GET',redirect:'error',
    headers:{Authorization:'Bearer '+token,Accept:'application/json',
      ...(body?{'Content-Type':'application/json'}:{})},
    ...(body?{body:JSON.stringify(body)}:{})
  });
  if(!res.ok)throw new Error('Mail server returned HTTP '+res.status);
  const raw=await res.text();
  if(raw.length>1800000)throw new Error('Mail response exceeds size limit');
  return JSON.parse(raw);
}
async function session(identity,fetcher=fetch){
  const data=await getJson(identity.issuer+'/jmap/session',identity.accessToken,fetcher);
  const apiUrl=checkUrl(data.apiUrl,identity.issuer);
  const accountId=data.primaryAccounts?.[MAIL];
  if(typeof accountId!=='string'||!accountId)throw new Error('Mail account is not provisioned on this server.');
  if(!data.capabilities?.[MAIL])throw new Error('JMAP email capability is unavailable.');
  return {issuer:identity.issuer,token:identity.accessToken,
    email:identity.email,apiUrl,accountId,
    submission:Boolean(data.capabilities?.[SUBMISSION])};
}
async function call(s,methods,fetcher=fetch,using=[CORE,MAIL]){
  const data=await getJson(s.apiUrl,s.token,fetcher,{
    using,methodCalls:methods.map((m,i)=>[m[0],m[1],String(i)])
  });
  if(!Array.isArray(data.methodResponses))throw new Error('Invalid JMAP method responses.');
  for(const m of data.methodResponses) {
    if(m[0]==='error')throw new Error('Mail server JMAP error: '+String(m[1]?.type||'unknown'));
  }
  return data.methodResponses.map(m=>m[1]);
}
async function folders(s,fetcher=fetch){
  const [result]=await call(s,[['Mailbox/get',{accountId:s.accountId,ids:null}]],fetcher);
  return (result?.list||[]).map(x=>({id:x.id,name:String(x.name||''),role:x.role||null,unread:x.unreadEmails||0}));
}
function selectFolder(all,kind){
  const matched=all.find(f=>f.role===kind);
  if(!matched)throw new Error('Your mail account does not have a '+kind+' folder yet.');
  return matched;
}
async function list(s,kind,fetcher=fetch){
  if(!['inbox','sent','drafts'].includes(kind))throw new Error('Unsupported mailbox folder.');
  const listFolders=await folders(s,fetcher);
  const folder=selectFolder(listFolders,kind);
  const [result]=await call(s,[['Email/query',{
    accountId:s.accountId,filter:{inMailbox:folder.id},
    sort:[{property:'receivedAt',isAscending:false}],limit:60
  }]],fetcher);
  const ids=result?.ids||[];
  if(!ids.length)return {folder,messages:[],folders:listFolders};
  const [details]=await call(s,[['Email/get',{
    accountId:s.accountId,ids,
    properties:['id','subject','from','to','receivedAt','preview','hasAttachment','keywords']
  }]],fetcher);
  const byId=new Map((details?.list||[]).map(m=>[m.id,m]));
  return {folder,folders:listFolders,messages:ids.filter(id=>byId.has(id)).map(id=>{
    const e=byId.get(id);
    return {id:e.id,subject:e.subject||'(No subject)',
      from:e.from?.[0]?.email||'',to:e.to?.map(x=>x.email)||[],
      receivedAt:e.receivedAt||null,preview:e.preview||'',hasAttachment:Boolean(e.hasAttachment),
      unread:!Boolean(e.keywords?.['$seen'])};
  })};
}
async function read(s,id,fetcher=fetch){
  if(typeof id!=='string'||!id||id.length>512)throw new Error('Invalid mail message identifier.');
  const [result]=await call(s,[['Email/get',{
    accountId:s.accountId,ids:[id],fetchTextBodyValues:true,
    properties:['id','subject','from','to','receivedAt','preview','textBody','bodyValues','hasAttachment']
  }]],fetcher);
  const x=result?.list?.[0];
  if(!x)throw new Error('Mail message not found.');
  const parts=(x.textBody||[]).map(p=>String(x.bodyValues?.[p.partId]?.value||''));
  return {id:x.id,subject:x.subject||'',from:x.from?.[0]?.email||'',
    to:x.to?.map(t=>t.email)||[],receivedAt:x.receivedAt||null,
    body:parts.join('\n').slice(0,100000)||x.preview||'',
    hasAttachment:Boolean(x.hasAttachment),
    note:'Only plain text is rendered; remote images and HTML content are not executed.'};
}
function messageInput(input){
  if(!input||!validMailAddress(input.to)||typeof input.subject!=='string'||
    typeof input.body!=='string'||input.subject.length>300||
    input.body.length>100000||/\r|\n/.test(input.subject))
    throw new Error('Enter a valid recipient, subject (max 300) and message (max 100,000).');
  return {to:input.to.trim().toLowerCase(),subject:input.subject.trim(),body:input.body};
}
async function createDraft(s,input,fetcher=fetch){
  const data=messageInput(input);
  const dir=await folders(s,fetcher);
  const drafts=selectFolder(dir,'drafts');
  const [result]=await call(s,[['Email/set',{
    accountId:s.accountId,
    create:{ysaiDraft:{
      mailboxIds:{[drafts.id]:true},
      from:[{email:s.email}],to:[{email:data.to}],
      subject:data.subject,bodyValues:{text:{value:data.body}},
      textBody:[{partId:'text',type:'text/plain'}]
    }}
  }]],fetcher);
  const created=result?.created?.ysaiDraft;
  if(!created?.id)throw new Error('Mail server rejected draft creation: '+JSON.stringify(result?.notCreated||{}).slice(0,200));
  return {id:created.id,saved:true};
}
async function send(s,input,fetcher=fetch){
  if(!s.submission)throw new Error('Mail submission is not enabled on this server.');
  const data=messageInput(input);
  // Confirm sender identity in the server instead of assuming the email text
  // is authorized for outgoing mail.
  const [identity]=await call(s,[['Identity/get',{accountId:s.accountId,ids:null}]],
    fetcher,[CORE,SUBMISSION]);
  const sendAs=(identity?.list||[]).find(x=>
    String(x.email||'').toLowerCase()===s.email.toLowerCase());
  if(!sendAs)throw new Error('No verified sending identity matches your mail account.');
  const draft=await createDraft(s,data,fetcher);
  const [submitted]=await call(s,[['EmailSubmission/set',{
    accountId:s.accountId,create:{submission:{
      identityId:sendAs.id,emailId:draft.id
    }}
  }]],fetcher,[CORE,MAIL,SUBMISSION]);
  if(!submitted?.created?.submission?.id)
    throw new Error('Mail submission was not accepted. Draft '+draft.id+
      ' is retained: check its status before resending.');
  return {queued:true,submissionId:submitted.created.submission.id,
    detail:'Mail server accepted the submission; recipient delivery is not yet confirmed.'};
}
module.exports={session,folders,list,read,createDraft,send,validMailAddress,checkUrl};
