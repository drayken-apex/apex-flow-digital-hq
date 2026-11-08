'use strict';
// External GoTrue OAuth/OTP support for the Electron main process.
// Never put provider tokens in the renderer or in connection.json.
const { randomBytes, createHash } = require('node:crypto');
const { createServer } = require('node:http');

function issuerUrl(value) {
  const u = new URL(value);
  const local = ['127.0.0.1','localhost','[::1]'].includes(u.hostname);
  if ((u.protocol !== 'https:' && !(local && u.protocol === 'http:')) ||
    u.username || u.password || u.search || u.hash || u.pathname !== '/') {
    throw new Error('Authentication provider must use an HTTPS root URL (localhost is permitted for testing).');
  }
  return u.origin;
}
function validPhone(value) {
  return typeof value === 'string' && /^\+[1-9][0-9]{7,14}$/.test(value);
}
function providerOptions(config) {
  if (!config || config.type !== 'gotrue' ||
      typeof config.issuer !== 'string' ||
      typeof config.publishableKey !== 'string' ||
      config.publishableKey.length < 8) {
    throw new Error('Apex Core does not have a configured GoTrue identity provider.');
  }
  return { ...config, issuer: issuerUrl(config.issuer) };
}
async function fetchConfig(coreBase, fetcher=fetch) {
  let response;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try { response = await fetcher(new URL('/ysai/auth/providers',coreBase), {
      redirect:'error',signal:controller.signal
    }); } finally { clearTimeout(timer); }
  } catch(error) {
    throw new Error('Local YSAI Core is not reachable at '+coreBase+
      '. Start the YSAI Local Core service, then select Check core connectivity.');
  }
  if(!response.ok) throw new Error('Identity provider discovery failed: HTTP '+response.status);
  const config = await response.json();
  // A healthy standalone Core intentionally starts with Google/SMS disabled.
  // Missing credentials are NOT a connection failure.
  if(!config || config.type !== 'gotrue') throw new Error('Unrecognized Core authentication configuration.');
  if(!config.googleEnabled && !config.phoneEnabled) {
    return {googleEnabled:false,phoneEnabled:false,issuer:null,publishableKey:null,
      setupRequired:true,
      guidance:'Google sign-in is not configured on YSAI Core. Configure a GoTrue/Supabase auth project, Google OAuth Client ID and Secret, and a local desktop callback URL allowlist before enabling it.'};
  }
  return providerOptions(config);
}
async function authFetch(config,path,body,fetcher=fetch) {
  const response=await fetcher(config.issuer+'/auth/v1/'+path,{
    method:'POST',redirect:'error',
    headers:{'Content-Type':'application/json',apikey:config.publishableKey},
    body:JSON.stringify(body)
  });
  const json=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error('Identity provider error: HTTP '+response.status+
    (json.msg||json.error_description||json.error ? ' (review identity provider configuration)' : ''));
  return json;
}
async function verifyWithCore(coreBase,accessToken,fetcher=fetch) {
  if(typeof accessToken!=='string'||accessToken.length<20||accessToken.length>16000)
    throw new Error('Identity provider did not return a usable access token.');
  const response=await fetcher(new URL('/auth/whoami',coreBase),{
    headers:{Authorization:'Bearer '+accessToken},redirect:'error'
  });
  if(!response.ok)throw new Error('Core rejected the identity provider session (HTTP '+response.status+').');
  const data=await response.json();
  if(!data?.user?.id)throw new Error('Core did not return a verified identity.');
  return { accessToken,identity:data };
}
function challenge(verifier){return createHash('sha256').update(verifier).digest('base64url');}
function googleAuthorizeUrl(config,callbackUrl,codeChallenge) {
  const url = new URL(config.issuer+'/auth/v1/authorize');
  url.searchParams.set('provider','google');
  url.searchParams.set('redirect_to',callbackUrl);
  url.searchParams.set('code_challenge',codeChallenge);
  url.searchParams.set('code_challenge_method','s256');
  return url.toString();
}
async function loginGoogle(config,coreBase,openExternal,fetcher=fetch) {
  if(!config.googleEnabled)throw new Error('Google sign-in is not configured. YSAI Core must be connected to a trusted GoTrue identity provider with Google OAuth enabled. See the Google sign-in setup instructions.');
  const verifier=randomBytes(48).toString('base64url');
  const state=randomBytes(20).toString('hex');
  let server;
  let timeout;
  try {
    const code=await new Promise((resolve,reject)=>{
      let completed=false;
      const fail=e=>{if(completed)return;completed=true;reject(e);};
      const succeed=value=>{if(completed)return;completed=true;resolve(value);};
      server=createServer((req,res)=>{
        try{
          const url=new URL(req.url||'/', 'http://127.0.0.1');
          if(url.pathname!=='/auth/callback') {
            res.writeHead(404);res.end('Not found');return;
          }
          if(url.searchParams.get('state')!==state) {
            res.writeHead(403);res.end('Sign-in state mismatch');return;
          }
          if(url.searchParams.has('error')){
            const code=String(url.searchParams.get('error')||'oauth_error').slice(0,80);
            res.writeHead(400,{'Content-Type':'text/plain'});res.end('Google sign-in was cancelled or rejected.');
            fail(new Error('Google OAuth returned '+code+'. Confirm callback allowlist and OAuth credentials.'));return;
          }
          const authCode=url.searchParams.get('code');
          if(!authCode||authCode.length>2000){
            res.writeHead(400);res.end('No authorization code received');
            fail(new Error('Google did not return an authorization code.'));return;
          }
          res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'});
          res.end('YSAI sign-in received. Return to the YSAI Desktop window.');
          succeed(authCode);
        }catch(e){fail(e);}
      });
      server.on('error',fail);
      (async()=>{
        await new Promise((resolveListen,rejectListen)=>{
          server.listen(0,'127.0.0.1',resolveListen);
          server.once('error',rejectListen);
        });
        const port=server.address().port;
        const callbackUrl='http://127.0.0.1:'+port+'/auth/callback?state='+state;
        timeout=setTimeout(()=>fail(new Error('Google sign-in timed out.')),180000);
        await openExternal(googleAuthorizeUrl(config,callbackUrl,challenge(verifier)));
      })().catch(fail);
    });
    const tokens=await authFetch(config,'token?grant_type=pkce',{
      auth_code:code,code_verifier:verifier,
    },fetcher);
    try{return await verifyWithCore(coreBase,tokens.access_token,fetcher);}
    catch(error){throw new Error('Google authentication completed, but Core did not accept the user session. Check issuer and role mapping. '+String(error.message||error));}
  } finally {
    if(timeout)clearTimeout(timeout);
    if(server)server.close();
  }
}
module.exports={issuerUrl,validPhone,providerOptions,fetchConfig,authFetch,verifyWithCore,challenge,googleAuthorizeUrl,loginGoogle};
