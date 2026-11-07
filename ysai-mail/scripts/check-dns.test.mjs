import test from 'node:test';
import assert from 'node:assert/strict';
import {assess} from './check-dns.mjs';
const domain='axiommail.org', host='mail.'+domain, ip='203.0.113.15';
const records={
 mailIPs:[ip],mx:[{preference:10,exchange:host}],
 rootTxt:[['v=spf1 ip4:'+ip+' -all']],
 dmarcTxt:[['v=DMARC1; p=none; rua=mailto:dmarc@axiommail.org']],
 dkimTxt:[['v=DKIM1; k=rsa; p=ABCDEF']],
 ptr:[host+'.'],ns:['dana.ns.cloudflare.com','jon.ns.cloudflare.com']
};
test('preflight verifies direct DNS-only MX, SPF, DKIM, DMARC, PTR and Cloudflare NS',()=>{
 const good=assess(records,domain,host,ip,'selector1');
 assert.equal(good.ready,true);
 assert.equal(good.checks.length,7);
});
test('refuses Cloudflare routing MX conflicting with direct Stalwart',()=>{
 const altered={...records,mx:[{preference:1,exchange:'route1.mx.cloudflare.net'}]};
 const report=assess(altered,domain,host,ip,'selector1');
 assert.equal(report.ready,false);
 assert.equal(report.checks.find(x=>x.name==='direct inbound MX').ok,false);
});
test('missing SPF, DKIM and reverse DNS do not pass as ready',()=>{
 const altered={...records,rootTxt:[],dkimTxt:[],ptr:[]};
 const report=assess(altered,domain,host,ip,'selector1');
 assert.equal(report.ready,false);
 for(const name of ['single SPF policy','DKIM signing public key','reverse DNS (PTR)'])
 assert.equal(report.checks.find(x=>x.name===name).ok,false);
});
test('without a DKIM selector, preflight never claims full deliverability',()=>{
 assert.equal(assess(records,domain,host,ip).ready,false);
});
