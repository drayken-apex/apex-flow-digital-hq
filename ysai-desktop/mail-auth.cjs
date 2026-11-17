'use strict';
// Native YSAI Mail OAuth2 Authorization Code + PKCE. No passwords enter the app.
// Token is retained only in Electron's main process; never exposed to HTML.
const {randomBytes,createHash}=require('node:crypto');
const {createServer}=require('node:http');
function issuerRoot(value){
  const u=new URL(value);
  const local=['127.0.0.1','localhost','[::1]'].includes(u.hostname);
  if((u.protocol!=='https:'&&!(local&&u.protocol==='http:'))||
    u.username||u.password||u.search||u.hash||u.pathname!=='/')
    throw new Error('Mail identity issuer requires HTTPS (or a loopback development server).');
  return u.origin;
}
async function jsonRequest(url,opts={},fetcher=fetch){
  const res=await fetcher(url,{...opts,redirect:'error'});
  if(!res.ok)throw new Error('Mail identity service returned HTTP '+res.status);
  const raw=await res.text();
  if(raw.length>100000)throw new Error('Mail identity response was too large');
  return JSON.parse(raw);
}
async function discover(coreBase,fetcher=fetch){
  const p=await jsonRequest(new URL('/ysai/auth/mail-provider',coreBase),{},fetcher);
  if(!p?.configured||!p.issuer)
    throw new Error('YSAI Core has no mail identity provider configured. Start and configure the private mail server first.');
  return issuerRoot(p.issuer);
}
function asAddress(value){return typeof value==='string'&&/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(value);}
async function signIn(coreBase,openExternal,fetcher=fetch){
  const issuer=await discover(coreBase,fetcher);
  const verifier=randomBytes(48).toString('base64url');
  const state=randomBytes(20).toString('hex');
  let server;
  let timer;
  try{
    const pending=await new Promise((resolve,reject)=>{
      let settled=false;
      const done=(err,value)=>{
        if(settled)return;settled=true;
        if(err)reject(err);else resolve(value);
      };
      server=createServer((req,res)=>{
        try{
          const url=new URL(req.url||'/', 'http://127.0.0.1');
          if(url.pathname!=='/ysai-mail/callback'){res.writeHead(404);res.end('Not found');return;}
          if(url.searchParams.get('state')!==state){
            res.writeHead(403);res.end('Sign-in state mismatch');done(new Error('Mail sign-in state mismatch'));return;
          }
          if(url.searchParams.get('error')){
            res.writeHead(400);res.end('Sign-in was not completed');
            done(new Error('Mail sign-in was cancelled or rejected'));return;
          }
          const code=url.searchParams.get('code');
          if(!code||code.length>2000){
            res.writeHead(400);res.end('Authorization code missing');done(new Error('No authorization code received'));return;
          }
          res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'});
          res.end('Axiom Mail sign-in received. Return to Yui Desktop.');
          done(null,code);
        }catch(err){done(err);}
      });
      server.once('error',reject);
      server.listen(0,'127.0.0.1',async()=>{
        try{
          const callback='http://127.0.0.1:'+server.address().port+'/ysai-mail/callback';
          const registered=await jsonRequest(issuer+'/auth/register',{
            method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({
              client_name:'Axiom Mail · YSAI Desktop',redirect_uris:[callback],
              token_endpoint_auth_method:'none',
              grant_types:['authorization_code','refresh_token'],response_types:['code'],
              scope:'openid urn:ietf:params:oauth:scope:mail'
            })
          },fetcher);
          if(typeof registered.client_id!=='string'||registered.client_id.length>15000)
            throw new Error('Mail server did not register the desktop OAuth client.');
          const u=new URL(issuer+'/login');
          u.searchParams.set('client_id',registered.client_id);
          u.searchParams.set('response_type','code');
          u.searchParams.set('redirect_uri',callback);
          u.searchParams.set('scope','openid urn:ietf:params:oauth:scope:mail');
          u.searchParams.set('state',state);
          u.searchParams.set('code_challenge',createHash('sha256').update(verifier).digest('base64url'));
          u.searchParams.set('code_challenge_method','S256');
          timer=setTimeout(()=>done(new Error('Mail sign-in timed out')),180000);
          server._ysaiClient={clientId:registered.client_id,callback};
          await openExternal(u.toString());
        }catch(err){done(err);}
      });
    });
    const {clientId,callback}=server._ysaiClient||{};
    if(!clientId)throw new Error('Mail OAuth client not established');
    const body=new URLSearchParams({
      grant_type:'authorization_code',client_id:clientId,code:pending,
      redirect_uri:callback,code_verifier:verifier
    });
    const tokens=await jsonRequest(issuer+'/auth/token',{
      method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
      body:body.toString()
    },fetcher);
    const accessToken=tokens.access_token;
    if(typeof accessToken!=='string'||accessToken.length<16||accessToken.length>16000)
      throw new Error('Mail server did not return a valid access token.');
    const who=await jsonRequest(issuer+'/auth/userinfo',{
      headers:{Authorization:'Bearer '+accessToken,Accept:'application/json'}
    },fetcher);
    if(!who||who.email_verified!==true||!asAddress(who.email)||!who.sub)
      throw new Error('Mail server did not confirm a verified account identity.');
    return {issuer,accessToken,email:who.email.toLowerCase(),subject:who.sub};
  }finally{
    if(timer)clearTimeout(timer);
    if(server)server.close();
  }
}
module.exports={issuerRoot,discover,signIn};
