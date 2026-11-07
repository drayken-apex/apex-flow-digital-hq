'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {session,folders,list,read,createDraft,send,validMailAddress,checkUrl} = require('../mail-jmap.cjs');
const {issuerRoot} = require('../mail-auth.cjs');

const issuer='https://mail.axiommail.org';
const accountId='account1';
function mockServer(){
 const requests=[];
 const fetcher=async(url,options={})=>{
   const target=String(url);
   requests.push({url:target,options});
   const ok=(value)=>({ok:true,text:async()=>JSON.stringify(value)});
   if(target.endsWith('/jmap/session'))return ok({
     apiUrl:issuer+'/jmap/api',primaryAccounts:{'urn:ietf:params:jmap:mail':accountId},
     capabilities:{
       'urn:ietf:params:jmap:mail':{},
       'urn:ietf:params:jmap:submission':{}
     }
   });
   if(target.endsWith('/jmap/api')){
     const calls=JSON.parse(options.body).methodCalls;
     const results=calls.map(([name,data,id])=>{
       if(name==='Mailbox/get')return [name,{list:[
         {id:'inbox-id',name:'Inbox',role:'inbox',unreadEmails:1},
         {id:'draft-id',name:'Drafts',role:'drafts'},
         {id:'sent-id',name:'Sent',role:'sent'}]},id];
       if(name==='Email/query')return [name,{ids:['msg1']},id];
       if(name==='Email/get')return [name,{list:[{
         id:'msg1',subject:'Project estimate',from:[{email:'test@gmail.com'}],
         to:[{email:'admin@axiommail.org'}],receivedAt:'2026-11-07T10:00:00Z',
         preview:'Please review',textBody:[{partId:'p1'}],
         bodyValues:{p1:{value:'Safe text message'}},keywords:{}
       }]},id];
       if(name==='Email/set')return [name,{created:{ysaiDraft:{id:'draft-created'}}},id];
       if(name==='Identity/get')return [name,{list:[{id:'identity1',email:'admin@axiommail.org'}]},id];
       if(name==='EmailSubmission/set')return [name,{created:{submission:{id:'submission1'}}},id];
       return ['error',{type:'unknownMethod'},id];
     });
     return ok({methodResponses:results});
   }
   throw new Error('Unexpected URL: '+target);
 };
 return {fetcher,requests};
}
test('Axiom Mail addresses use standard @ syntax and reject internal # handle for SMTP',()=>{
 assert.equal(validMailAddress('admin@axiommail.org'),true);
 assert.equal(validMailAddress('support@axiommail.org'),true);
 assert.equal(validMailAddress('alex@axiommail.org'),true);
 assert.equal(validMailAddress('alex#axiommail.org'),false);
 assert.equal(validMailAddress('bad\r\nBCC:other@example.com'),false);
});
test('mail issuer rejects plain remote HTTP or injected paths',()=>{
 assert.equal(issuerRoot(issuer),issuer);
 assert.throws(()=>issuerRoot('http://mail.axiommail.org'));
 assert.throws(()=>issuerRoot('https://mail.axiommail.org/evil'));
 assert.throws(()=>checkUrl('https://evil.example/jmap/api',issuer));
});
test('real JMAP messages are loaded through a verified account without HTML rendering',async()=>{
 const m=mockServer();
 const s=await session({issuer,accessToken:'secretfake000000000000',email:'admin@axiommail.org'},m.fetcher);
 assert.equal(s.email,'admin@axiommail.org');
 assert.equal((await folders(s,m.fetcher))[0].name,'Inbox');
 const inbox=await list(s,'inbox',m.fetcher);
 assert.equal(inbox.messages[0].subject,'Project estimate');
 const msg=await read(s,'msg1',m.fetcher);
 assert.equal(msg.body,'Safe text message');
 assert.equal(msg.hasAttachment,false);
 assert.ok(m.requests.every(r=>r.url.startsWith(issuer+'/')));
});
test('Axiom Mail drafts remain drafts and sending requires a verified JMAP identity',async()=>{
 const m=mockServer();
 const s=await session({issuer,accessToken:'secretfake000000000000',email:'admin@axiommail.org'},m.fetcher);
 const message={to:'support@axiommail.org',subject:'Hello',body:'Message body'};
 const draft=await createDraft(s,message,m.fetcher);
 assert.equal(draft.saved,true);
 const result=await send(s,message,m.fetcher);
 assert.equal(result.queued,true);
 assert.match(result.detail,/not yet confirmed/i);
 await assert.rejects(()=>send(s,{...message,to:'bad#axiommail.org'},m.fetcher));
 await assert.rejects(()=>send(s,{...message,subject:'Hi\nBCC:bad@evil.example'},m.fetcher));
});
