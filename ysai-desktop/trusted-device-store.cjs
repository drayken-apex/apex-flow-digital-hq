'use strict';
// Windows DPAPI via Electron safeStorage. A rotating device secret is never
// stored as plaintext; the unrestricted owner token is NEVER persisted.
const fs=require('node:fs/promises');
const path=require('node:path');
function deviceStore({safeStorage,userData,platform=process.platform}){
  const file=path.join(userData,'trusted-owner-device.dat');
  const available=()=>platform==='win32'&&Boolean(safeStorage?.isEncryptionAvailable?.());
  async function save(record){
    if(!available())throw new Error('Trusted device requires Windows DPAPI encryption.');
    if(!record||typeof record.deviceSecret!=='string'||!/^ydv1_[A-Za-z0-9_-]{64}$/.test(record.deviceSecret))
      throw new Error('Invalid trusted-device credential');
    if(typeof record.baseUrl!=='string'||!record.baseUrl.startsWith('http://127.0.0.1:')&&
      !record.baseUrl.startsWith('https://'))
      throw new Error('Invalid trusted-device Core address.');
    const json=JSON.stringify({deviceSecret:record.deviceSecret,baseUrl:record.baseUrl,
      expiresAt:record.expiresAt||null});
    const encrypted=safeStorage.encryptString(json);
    await fs.mkdir(userData,{recursive:true});
    const tmp=file+'.new';
    await fs.writeFile(tmp,encrypted,{mode:0o600});
    await fs.rename(tmp,file);
  }
  async function load(){
    if(!available())return null;
    let bytes;
    try{bytes=await fs.readFile(file);}catch(error){if(error.code==='ENOENT')return null;throw error;}
    try{
      const record=JSON.parse(safeStorage.decryptString(bytes));
      if(!record||!/^ydv1_[A-Za-z0-9_-]{64}$/.test(record.deviceSecret))return null;
      if(record.expiresAt && Date.parse(record.expiresAt)<Date.now()){await clear();return null;}
      return record;
    }catch{return null;}
  }
  async function clear(){await fs.rm(file,{force:true});await fs.rm(file+'.new',{force:true}).catch(()=>{});}
  return {save,load,clear,available};
}
module.exports={deviceStore};
