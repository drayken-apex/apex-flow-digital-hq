'use strict';
// Explicit user-selected file import and read-only hardware diagnostics.
// This is not unrestricted computer control or GPU overclocking.
const os=require('node:os');
const path=require('node:path');
const fs=require('node:fs/promises');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const exec=promisify(execFile);
const ALLOWED=new Set(['.txt','.md','.json','.csv','.js','.ts','.tsx','.html','.yaml','.yml','.log']);
function allowedTextFile(filename){
  const base=path.basename(filename);
  if(base.startsWith('.') || /(?:secret|credential|password|private[-_]key)/i.test(base))return false;
  return ALLOWED.has(path.extname(base).toLowerCase());
}
async function readSelectedFile(filename){
  if(!allowedTextFile(filename))throw new Error('Only non-secret plain-text/source files can be imported.');
  const info=await fs.stat(filename);
  if(!info.isFile()||info.size>50000)throw new Error('File must be regular text and no larger than 50 KB.');
  const content=await fs.readFile(filename,'utf8');
  if(content.includes('\0'))throw new Error('Binary files are not supported.');
  return {name:path.basename(filename),content:content.slice(0,50000),bytes:info.size};
}
async function hardwareReport(){
  const cpus=os.cpus();
  const result={
    platform:os.platform(),release:os.release(),architecture:os.arch(),
    hostname:'Local computer (name withheld)',
    logicalCores:cpus.length,cpuModel:cpus[0]?.model??'Unknown',
    cpuClockMHz:cpus[0]?.speed??null,
    totalRamGiB:Math.round(os.totalmem()/1073741824*10)/10,
    freeRamGiB:Math.round(os.freemem()/1073741824*10)/10,
    gpu:null,
    note:'Read-only system inventory. Optimizing CPU/GPU clocks, drivers, cooling or firmware is not enabled.'
  };
  if(os.platform()==='win32'){
    try{
      const {stdout}=await exec('nvidia-smi',[
        '--query-gpu=name,memory.total,memory.used,utilization.gpu,temperature.gpu',
        '--format=csv,noheader,nounits'
      ],{timeout:5000,maxBuffer:5000,windowsHide:true});
      result.gpu=String(stdout).trim().slice(0,400);
    }catch{result.gpu='NVIDIA telemetry unavailable; driver/vendor tools may be required.';}
  }
  return result;
}
module.exports={allowedTextFile,readSelectedFile,hardwareReport};
