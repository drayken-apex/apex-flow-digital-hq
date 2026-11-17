'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mkdtemp,rm}=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {deviceStore}=require('../trusted-device-store.cjs');
test('trusted device is encrypted using Windows safeStorage and local expiry is honored',async()=>{
 const home=await mkdtemp(path.join(os.tmpdir(),'ysai-trust-'));
 const store=deviceStore({userData:home,platform:'win32',
   safeStorage:{
     isEncryptionAvailable:()=>true,
     encryptString:s=>Buffer.from('encrypted-'+Buffer.from(s).toString('base64')),
     decryptString:b=>Buffer.from(String(b).replace(/^encrypted-/,''),'base64').toString()
   }
 });
 try{
  const rec={deviceSecret:'ydv1_'+'A'.repeat(64),baseUrl:'http://127.0.0.1:8787',
    expiresAt:new Date(Date.now()+86400000).toISOString()};
  await store.save(rec);
  assert.deepEqual(await store.load(),rec);
  await store.clear();assert.equal(await store.load(),null);
  await store.save({...rec,expiresAt:new Date(Date.now()-30000).toISOString()});
  assert.equal(await store.load(),null);
 }finally{await rm(home,{recursive:true,force:true});}
});
test('trusted devices refuse non-Windows and unavailable key protection',async()=>{
 const home=await mkdtemp(path.join(os.tmpdir(),'ysai-notrust-'));
 try{
 const s=deviceStore({userData:home,platform:'linux',safeStorage:{isEncryptionAvailable:()=>true}});
 assert.equal(s.available(),false);
 await assert.rejects(()=>s.save({deviceSecret:'ydv1_'+'A'.repeat(64),baseUrl:'https://core.example.org'}));
 }finally{await rm(home,{recursive:true,force:true});}
});
