// Axiom Mail Cloudflare DNS change tool. Default mode READ-ONLY.
// Every mutating invocation requires --apply AND --confirm-domain axiommail.org.
// No DNS overwrites, deletes, Cloudflare Email Routing changes, or key logging.
import {isIP} from 'node:net';
import {pathToFileURL} from 'node:url';
const domain='axiommail.org';
export function isPublicIpv4(ip){
  if(isIP(ip)!==4)return false;
  const [a,b,c,d]=ip.split('.').map(Number);
  if(a===0||a===10||a===127||a>=224||a===169&&b===254||
     a===172&&b>=16&&b<=31||a===192&&b===168||
     a===100&&b>=64&&b<=127||a===198&&(b===18||b===19)||
     a===192&&b===0&&c===2||a===198&&b===51&&c===100||
     a===203&&b===0&&c===113||a===192&&b===0&&c===0||
     a===192&&b===88&&c===99||a===255)return false;
  return true;
}
const norm=x=>String(x||'').replace(/\.$/,'').trim().toLowerCase();
export function desiredRecords(ip,selector,dkim){
  if(!isPublicIpv4(ip))throw new Error('Require a verified PUBLIC VPS IPv4; private, documentation and reserved IPs are rejected');
  if(!/^[a-z0-9][a-z0-9_-]{0,50}$/i.test(selector))
    throw new Error('DKIM selector must match the REAL selector reported by Stalwart');
  if(typeof dkim!=='string'||dkim.length<35||dkim.length>8000||
     !/^v=DKIM1;/.test(dkim)||!/\bp=[A-Za-z0-9+/=]{20,}/.test(dkim))
    throw new Error('Set AXIOM_DKIM_TXT to the full, real DKIM public TXT record from Stalwart');
  return [
    {type:'A',name:'mail.'+domain,content:ip,ttl:300,proxied:false},
    {type:'MX',name:domain,content:'mail.'+domain,priority:10,ttl:300},
    {type:'TXT',name:domain,content:'v=spf1 ip4:'+ip+' -all',ttl:300},
    {type:'TXT',name:selector+'._domainkey.'+domain,content:dkim,ttl:300},
    {type:'TXT',name:'_dmarc.'+domain,content:'v=DMARC1; p=none',ttl:300}
  ];
}
export function reconcile(existing,desired){
  const create=[],skip=[],conflicts=[];
  for(const item of desired){
    const sameName=existing.filter(x=>norm(x.name)===norm(item.name));
    if(item.type==='A'&&sameName.some(x=>['CNAME','AAAA'].includes(x.type)))
      conflicts.push('Mail host has a CNAME or AAAA record; review existing records before applying');
    const candidates=sameName.filter(x=>x.type===item.type);
    const equals=x=>norm(x.content)===norm(item.content)&&
      (item.type!=='MX'||Number(x.priority)===item.priority)&&
      (item.type!=='A'||x.proxied===false);
    const matched=candidates.find(equals);
    if(item.type==='MX'&&candidates.some(x=>!equals(x)))
      conflicts.push('Existing MX differs, possibly Cloudflare Email Routing. Never overwrite automatically');
    if(item.type==='A'&&candidates.some(x=>!equals(x)))
      conflicts.push('Mail host IP or proxy setting differs. Gray-cloud DNS-only mail host required');
    if(item.type==='TXT'&&item.name===domain&&
      candidates.some(x=>/^v=spf1\b/i.test(x.content||'')&&!equals(x)))
      conflicts.push('Another SPF policy exists. Merge legitimate senders manually; only one SPF permitted');
    if(item.type==='TXT'&&item.name.startsWith('_dmarc.')&&
      candidates.some(x=>/^v=DMARC1\b/i.test(x.content||''))){
      skip.push({...item,note:'Existing DMARC retained without modification'});continue;
    }
    if(item.type==='TXT'&&item.name.includes('._domainkey.')&&
      candidates.some(x=>!equals(x)))
      conflicts.push('An existing DKIM selector has different public key; do not overwrite');
    if(matched)skip.push({...item,note:'Already correctly present'});
    else if(!conflicts.length)create.push(item);
    else create.push(item); // All changes blocked before execution if any conflict.
  }
  return {create,skip,conflicts:[...new Set(conflicts)]};
}
async function cloudflare(path,token,body){
  const res=await fetch('https://api.cloudflare.com/client/v4'+path,{
    method:body?'POST':'GET',redirect:'error',
    headers:{Authorization:'Bearer '+token,Accept:'application/json',
      ...(body?{'Content-Type':'application/json'}:{})},
    ...(body?{body:JSON.stringify(body)}:{})
  });
  const data=await res.json().catch(()=>null);
  if(!res.ok||data?.success!==true)
    throw new Error('Cloudflare API request failed with HTTP '+res.status+' (inspect token permissions and zone ID)');
  return data;
}
async function currentRecords(zone,token){
  const all=[];
  for(let page=1;page<=20;page++){
    const p=await cloudflare('/zones/'+zone+'/dns_records?per_page=100&page='+page,token);
    all.push(...(p.result||[]));
    if(page>=(p.result_info?.total_pages||1))return all;
  }
  throw new Error('Too many DNS records to safely assess; change blocked');
}
function flag(name){return process.argv.includes(name);}
async function main(){
  const token=process.env.CLOUDFLARE_API_TOKEN||'';
  const zone=process.env.CLOUDFLARE_ZONE_ID||'';
  const ip=process.env.AXIOM_MAIL_PUBLIC_IP||'';
  const selector=process.env.AXIOM_DKIM_SELECTOR||'';
  const dkim=process.env.AXIOM_DKIM_TXT||'';
  const apply=flag('--apply');
  if(!token||!(/^[a-f\d]{32}$/i.test(zone)))
    throw new Error('Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ZONE_ID securely in your shell (never paste them into chat)');
  const spec=desiredRecords(ip,selector,dkim);
  const info=await cloudflare('/zones/'+zone,token);
  if(norm(info.result?.name)!==domain)throw new Error('Cloudflare zone is NOT axiommail.org — refusing all changes');
  const current=await currentRecords(zone,token);
  const plan=reconcile(current,spec);
  console.log('Axiom Mail DNS plan for zone '+domain);
  console.log('Already correct:',plan.skip.length,' New records:',plan.create.length);
  for(const x of plan.create)console.log('CREATE:',x.type,x.name,x.type==='TXT'&&x.name.includes('._domainkey.')?'[Stalwart public DKIM key]':x.content);
  if(plan.conflicts.length){
    for(const c of plan.conflicts)console.error('BLOCKED:',c);
    throw new Error('Existing DNS needs manual review; no changes made');
  }
  if(!apply){console.log('DRY RUN ONLY. No DNS changes were made.');return;}
  if(!process.argv.includes('--confirm-domain='+domain)||
     !process.argv.includes('--mail-server-verified')){
    throw new Error('Changes blocked. Require --confirm-domain=axiommail.org and --mail-server-verified after the live VPS, TLS, and SMTP checks.');
  }
  for(const rec of plan.create){
    await cloudflare('/zones/'+zone+'/dns_records',token,rec);
    console.log('Created:',rec.type,rec.name);
  }
  console.log('DNS changes submitted. Verify DNS propagation, full delivery and certificates; not evidence of a live mailbox.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  main().catch(e=>{console.error('Axiom Mail DNS:',e.message);process.exitCode=1;});
}
