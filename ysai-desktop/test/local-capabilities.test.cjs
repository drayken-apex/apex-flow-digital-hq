'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {allowedTextFile,hardwareReport}=require('../local-capabilities.cjs');
test('file picker only imports selected, ordinary text/code files',()=>{
  for(const name of ['notes.md','src/main.ts','accounting.csv','agent.yaml'])
    assert.equal(allowedTextFile(name),true,name);
  for(const name of ['.env','.env.local','private-key.pem','my-passwords.txt','run.exe','test.dll','image.png'])
    assert.equal(allowedTextFile(name),false,name);
});
test('read-only hardware inventory reports physical specs without actions',async()=>{
  const info=await hardwareReport();
  assert.ok(info.logicalCores>=1);
  assert.ok(info.totalRamGiB>0);
  assert.ok(info.cpuModel);
  assert.match(info.note,/Read-only/);
});
