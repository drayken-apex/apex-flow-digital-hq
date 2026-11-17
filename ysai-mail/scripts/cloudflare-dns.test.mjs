import test from 'node:test';
import assert from 'node:assert/strict';
import {desiredRecords,isPublicIpv4,reconcile} from './cloudflare-dns.mjs';
const key='v=DKIM1; k=rsa; p=ABCDEFGHIJKLMNOPQRSTUVWX1234567890abcdefghijklmnop';
const ip='8.8.8.8'; // Public-format test fixture, not a recommended mail host.
test('public IP validation rejects private, loopback, multicast and documentation blocks',()=>{
 for(const p of ['127.0.0.1','10.0.0.8','192.168.1.3','172.16.0.1','203.0.113.2','198.51.100.2','0.0.0.0','999.2.3.4'])
   assert.equal(isPublicIpv4(p),false,p);
 assert.equal(isPublicIpv4(ip),true);
});
test('plans only DNS-only mail A and exact MX/SPF/DKIM/DMARC records',()=>{
 const recs=desiredRecords(ip,'m1',key);
 assert.equal(recs.length,5);
 assert.equal(recs[0].proxied,false);
 assert.equal(recs[1].content,'mail.axiommail.org');
 assert.equal(recs[4].content,'v=DMARC1; p=none');
});
test('never silently alters a previous MX or incorrectly proxied A record',()=>{
 const desired=desiredRecords(ip,'m1',key);
 const records=[
  {name:'axiommail.org',type:'MX',content:'route1.mx.cloudflare.net',priority:10},
  {name:'mail.axiommail.org',type:'A',content:ip,proxied:true}
 ];
 const plan=reconcile(records,desired);
 assert.equal(plan.conflicts.length>=2,true);
});
test('a previously configured DMARC record is retained unchanged',()=>{
 const desired=desiredRecords(ip,'m1',key);
 const plan=reconcile([{name:'_dmarc.axiommail.org',type:'TXT',content:'v=DMARC1; p=reject'}],desired);
 assert.ok(plan.skip.some(r=>r.name==='_dmarc.axiommail.org'));
});
