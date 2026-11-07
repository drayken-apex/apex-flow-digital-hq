// Safe, bounded read-only snapshot of a public HTTPS page. No browser JS,
// authentication, cookies, redirects, local-network access, or credential reuse.
// Snapshot != full-site crawl; no claim that the model has learned new weights.
import dns from "node:dns/promises";
import https from "node:https";
import net from "node:net";

export function publicIp(address: string): boolean {
  if(net.isIP(address)===4){
    const n=address.split(".").map(Number);
    const [a,b]=n;
    // Reject private, loopback, link-local, benchmark, carrier-grade NAT,
    // documentation networks, multicast and all non-global ranges.
    if (a===0||a===10||a===127||a>=224) return false;
    if (a===100&&b>=64&&b<=127) return false;
    if (a===169&&b===254) return false;
    if (a===172&&b>=16&&b<=31) return false;
    if (a===192&&(b===168||b===0||b===88||b===0)) return false;
    if (a===192&&b===0&&(n[2]===0||n[2]===2)) return false;
    if (a===198&&(b===18||b===19||b===51)) return false;
    if (a===203&&b===0&&n[2]===113) return false;
    if (a===192&&b===0&&n[2]===2) return false;
    if (a===198&&b===51&&n[2]===100) return false;
    return true;
  }
  if(net.isIP(address)===6){
    const value=address.toLowerCase();
    // Global unicast only: rejects ::1, ::ffff IPv4 mappings, fc/fd, fe80,
    // documentation addresses 2001:db8::/32 and other reserved local ranges.
    if (!/^[23][0-9a-f]{3}:/.test(value)) return false;
    if (value.startsWith("2001:db8:")) return false;
    return true;
  }
  return false;
}
export function extractReadableText(html: string, max=22000): string {
  return html
    .replace(/<(script|style|svg|noscript|template|iframe)\b[^>]*>[\s\S]*?<\/\1>/gi," ")
    .replace(/<!--([\s\S]*?)-->/g," ")
    .replace(/<\/?(?:p|div|br|li|h[1-6]|article|section|main|tr|td)[^>]*>/gi,"\n")
    .replace(/<[^>]*>/g," ")
    .replace(/&nbsp;|&#160;/gi," ")
    .replace(/&amp;/gi,"&").replace(/&lt;/gi,"<").replace(/&gt;/gi,">")
    .replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'")
    .replace(/[ \t]+/g," ").replace(/\n\s*\n+/g,"\n")
    .trim().slice(0,max);
}
export function validateWebUrl(input: string): URL {
  const url=new URL(input);
  if(url.protocol!=="https:"||url.port&&url.port!=="443"||
     url.username||url.password||url.hostname.length>253||
     net.isIP(url.hostname)||url.hash||url.href.length>1500){
    throw new Error("Only public HTTPS website pages are allowed, with no credentials, IP addresses, or custom ports.");
  }
  if(["localhost","local","internal"].some(v=>url.hostname===v||url.hostname.endsWith("."+v))){
    throw new Error("Local and internal hostnames are not allowed.");
  }
  return url;
}
export async function publicWebsiteSnapshot(input: string): Promise<{
  url:string;content:string;fetchedAt:string;bytes:number
}> {
  const url=validateWebUrl(input);
  const resolutions=await dns.lookup(url.hostname,{all:true,verbatim:true});
  if(!resolutions.length||resolutions.some(ip=>!publicIp(ip.address))){
    throw new Error("Website resolved to a private, reserved or unsafe network address.");
  }
  const selected=resolutions[0]!;
  const raw=await new Promise<Buffer>((resolve,reject)=>{
    let received=0;const chunks:Buffer[]=[];
    const req=https.request(url,{
      method:"GET",timeout:9000,
      headers:{"Accept":"text/html, text/plain;q=0.8","User-Agent":"YSAI-Research/0.1 (+read-only source snapshot)"},
      maxHeaderSize:12000,
      lookup: (_hostname,_options,callback)=>callback(null,selected.address,selected.family),
    },res=>{
      if(res.statusCode!==200){res.resume();reject(new Error("Website returned HTTP "+res.statusCode+" (redirects are refused)."));return;}
      const type=String(res.headers["content-type"]||"").toLowerCase();
      if(!type.includes("text/html")&&!type.includes("text/plain")){res.resume();reject(new Error("Only HTML or plain-text pages are supported."));return;}
      if(String(res.headers["content-encoding"]||"identity")!=="identity"){res.resume();reject(new Error("Compressed responses are not accepted."));return;}
      const size=Number(res.headers["content-length"]||0);
      if(size>180000){res.resume();reject(new Error("Page exceeds 180 KB snapshot limit."));return;}
      res.on("data",(chunk:Buffer)=>{
        received+=chunk.length;
        if(received>180000){req.destroy(new Error("Page exceeded 180 KB snapshot limit."));return;}
        chunks.push(chunk);
      });
      res.on("end",()=>resolve(Buffer.concat(chunks)));
      res.on("error",reject);
    });
    req.on("timeout",()=>req.destroy(new Error("Website snapshot timed out.")));
    req.on("error",reject);req.end();
  });
  const content=extractReadableText(raw.toString("utf8"));
  if(!content)throw new Error("No readable text could be extracted.");
  return {url:url.href,content,fetchedAt:new Date().toISOString(),bytes:raw.length};
}
