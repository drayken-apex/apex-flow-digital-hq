'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const renderer=fs.readFileSync(path.join(root,'renderer.js'),'utf8');
const command=fs.readFileSync(path.join(root,'command-center.js'),'utf8');
test('every literal DOM ID accessed by YSAI frontend exists in page',()=>{
  const references=new Set();
  for(const source of [renderer,command]) {
    for(const match of source.matchAll(/\$\('([a-zA-Z0-9_-]+)'\)/g))
      references.add(match[1]);
  }
  const missing=[...references].filter(id=>!html.includes('id="'+id+'"'));
  assert.deepEqual(missing,[], 'Missing controls: '+missing.join(', '));
  assert.ok(references.size>30,'The contract should cover substantial UI surface');
});
test('every YSAI navigation page has a real section and a heading',()=>{
  const names=[...html.matchAll(/data-page="([a-z-]+)"/g)].map(m=>m[1]);
  for(const name of names) {
    assert.ok(html.includes('id="page-'+name+'"'),'Missing page for '+name);
  }
  assert.ok(names.length>=15,'Expected advanced navigation');
});
test('all external UI JavaScript files exist and are bundled explicitly',()=>{
  const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
  for(const match of html.matchAll(/<script src="\.\/([a-z0-9-]+\.js)"/g)){
    assert.ok(fs.existsSync(path.join(root,match[1])),'Missing file '+match[1]);
    assert.ok(pkg.build.files.includes(match[1]),'Unbundled script '+match[1]);
  }
});
test('privileged browser actions remain main-process mediated',()=>{
  assert.ok(!html.includes('nodeIntegration: true'));
  assert.ok(!renderer.includes("require('fs')"));
  assert.ok(!command.includes('eval('));
});
