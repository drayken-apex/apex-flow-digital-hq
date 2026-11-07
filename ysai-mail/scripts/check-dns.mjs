// Axiom Mail: READ-ONLY public DNS preflight; does not change Cloudflare or send mail.
import {resolve4,resolveMx,resolveTxt,resolveNs,reverse} from 'node:dns/promises';
import {pathToFileURL} from 'node:url';
const flat=r=>(r||[]).map(x=>Array.isArray(x)?x.join(''):String(x));
export function assess(record,domain,mailHost,expectedIP='',selector=''){
  const rows=[];
  const add=(name,ok,detail)=>rows.push({name,ok,detail});
  const mailIPs=(record.mailIPs||[]);
  add('mail host IPv4',mailIPs.length>0&&(!expectedIP||mailIPs.includes(expectedIP)),
      mailIPs.length?mailIPs.join(', '):'missing A record');
  const mx=record.mx||[];
  add('direct inbound MX',mx.length===1&&
      mx[0].exchange.replace(/\.$/,'').toLowerCase()===mailHost.toLowerCase(),
      mx.length?mx.map(m=>m.preference+':'+m.exchange).join(', '):'no MX record');
  const root=flat(record.rootTxt);
  const spf=root.filter(x=>/^v=spf1\b/i.test(x));
  add('single SPF policy',spf.length===1&&
      (expectedIP?spf[0].includes('ip4:'+expectedIP):true)&&/[-~]all\s*$/i.test(spf[0]||''),
      spf.length?spf.join('; '):'missing SPF');
  const dmarc=flat(record.dmarcTxt).filter(x=>/^v=DMARC1\b/i.test(x));
  add('DMARC record',dmarc.length===1&&/\bp=(none|quarantine|reject)\b/i.test(dmarc[0]),
      dmarc.length?dmarc.join('; '):'missing DMARC');
  if(selector){
    const dkim=flat(record.dkimTxt).filter(x=>/v=DKIM1/i.test(x)&&/\bp=\S+/.test(x));
    add('DKIM signing public key',dkim.length>0,dkim.length?'published':'DKIM missing for selector '+selector);
  }else add('DKIM signing public key',false,'selector not supplied; copy actual selector from Stalwart');
  const ptr=(record.ptr||[]).map(x=>x.replace(/\.$/,'').toLowerCase());
  add('reverse DNS (PTR)',ptr.includes(mailHost.toLowerCase()),ptr.join(', ')||'missing PTR or expected IP not supplied');
  add('Cloudflare nameservers',(record.ns||[]).some(x=>/\.ns\.cloudflare\.com\.?$/i.test(x)),
      (record.ns||[]).join(', ')||'no nameservers');
  return {domain,mailHost,expectedIP:expectedIP||null,checks:rows,ready:rows.every(x=>x.ok)};
}
async function lookup(q,fn){
  try{return {data:await fn(),error:null}}
  catch(e){return {data:[],error:{source:q,code:String(e?.code||e?.message||e)}}}
}
export async function examine(domain='axiommail.org',ip='',selector=''){
  if(!/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(domain))throw new Error('Invalid domain');
  if(ip&&!/^(?:\d{1,3}\.){3}\d{1,3}$/.test(ip))throw new Error('Use a public IPv4 address');
  const mailHost='mail.'+domain;
  const [mailIPs,mx,rootTxt,dmarcTxt,dkimTxt,ptr,ns]=await Promise.all([
    lookup(mailHost,()=>resolve4(mailHost)),
    lookup(domain,()=>resolveMx(domain)),
    lookup(domain,()=>resolveTxt(domain)),
    lookup('_dmarc.'+domain,()=>resolveTxt('_dmarc.'+domain)),
    selector?lookup(selector+'._domainkey.'+domain,()=>resolveTxt(selector+'._domainkey.'+domain)):{data:[],error:null},
    ip?lookup(ip,()=>reverse(ip)):{data:[],error:null},
    lookup(domain,()=>resolveNs(domain))
  ]);
  const lookups={mailIPs,mx,rootTxt,dmarcTxt,dkimTxt,ptr,ns};
  const errors=Object.values(lookups).map(x=>x.error).filter(Boolean);
  const data=Object.fromEntries(Object.entries(lookups).map(([k,v])=>[k,v.data]));
  const report=assess(data,domain,mailHost,ip,selector);
  report.lookupErrors=errors;
  report.ready=report.ready&&errors.length===0;
  for(const row of report.checks) {
    const map={
      'mail host IPv4':'mailIPs','direct inbound MX':'mx',
      'single SPF policy':'rootTxt','DMARC record':'dmarcTxt',
      'DKIM signing public key':'dkimTxt','reverse DNS (PTR)':'ptr',
      'Cloudflare nameservers':'ns'
    };
    const issue=lookups[map[row.name]]?.error;
    if(issue){row.ok=false;row.detail='DNS query failed: '+issue.code+' (not proof of a missing record)';}
  }
  return report;
}
const invoked=process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href;
if(invoked){
  const domain=process.argv[2]||'axiommail.org';
  const ip=process.argv[3]||'';
  const selector=process.argv[4]||'';
  try{
    const report=await examine(domain,ip,selector);
    console.log('AXIOM MAIL PUBLIC DNS PREFLIGHT (read-only)\n');
    for(const item of report.checks)
      console.log((item.ok?'PASS':'NOT READY')+' '+item.name+' — '+item.detail);
    if(report.lookupErrors.length)
      console.log('\nDNS RESOLVER ERRORS: Some records could not be checked. Do not assume they are absent.');
    console.log('\nOVERALL:',report.ready?'DNS CHECKS PASS (delivery still requires live testing)':'NOT READY — do not cut over MX or claim delivery works');
    if(!report.ready)process.exitCode=2;
  }catch(error){console.error('Preflight error:',error.message);process.exitCode=1;}
}
