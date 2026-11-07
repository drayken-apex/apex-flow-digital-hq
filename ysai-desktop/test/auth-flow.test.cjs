'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  issuerUrl, validPhone, providerOptions, challenge,
  googleAuthorizeUrl, verifyWithCore,
} = require('../auth-flow.cjs');
test('identity provider rejects untrusted or credentialed issuers',()=>{
  assert.equal(issuerUrl('https://auth.example.org'),'https://auth.example.org');
  assert.equal(issuerUrl('http://127.0.0.1:9999'),'http://127.0.0.1:9999');
  for(const value of ['http://auth.example.org','https://a:b@auth.example.org',
    'javascript:alert(1)','https://auth.example.org/path','https://auth.example.org/?x=1']){
    assert.throws(()=>issuerUrl(value),value);
  }
});
test('phone sign-in requires E.164 format',()=>{
  assert.equal(validPhone('+14155552671'),true);
  for(const value of ['555-555-5555','+0','123456','+123','+14155552671;exit'])assert.equal(validPhone(value),false);
});
test('provider configuration must include a real public auth key',()=>{
  assert.throws(()=>providerOptions({issuer:'https://auth.example.org',publishableKey:'x',type:'gotrue'}));
  assert.equal(providerOptions({issuer:'https://auth.example.org',publishableKey:'published_public_key',type:'gotrue'}).issuer,'https://auth.example.org');
});
test('Google sign-in request uses PKCE and external browser redirect',()=>{
  const url=new URL(googleAuthorizeUrl({issuer:'https://auth.example.org'},
    'http://127.0.0.1:32321/auth/callback?state=random','somechallenge'));
  assert.equal(url.pathname,'/auth/v1/authorize');
  assert.equal(url.searchParams.get('provider'),'google');
  assert.equal(url.searchParams.get('code_challenge_method'),'s256');
  assert.equal(url.searchParams.get('code_challenge'),'somechallenge');
  assert.equal(challenge('code-verifier'),'qdgLLRr1saFHT6DWfWU28VNPIi7e9ynEBnBG3Oadw9g');
});
test('auth login requires Apex Core verification before trusting bearer',async()=>{
  await assert.rejects(()=>verifyWithCore('https://core.example.org','fake_token',async()=>new Response('{}',{status:401})));
  const token='a'.repeat(32);
  const result=await verifyWithCore('https://core.example.org',token,async()=>new Response(JSON.stringify({user:{id:'uid'},isOwner:true}),{status:200}));
  assert.equal(result.identity.user.id,'uid');
});
