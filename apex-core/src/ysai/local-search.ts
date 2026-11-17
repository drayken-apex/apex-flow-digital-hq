// A self-hosted SearXNG instance can provide live public web search without
// paid AI API keys. This adapter only accepts explicitly configured loopback
// endpoints, strips result HTML and refuses redirects or huge responses.
import { isIP } from "node:net";
export type ResearchHit={ title:string;url:string;snippet:string;engine:string };
export function searxBase(raw:string):string {
  const url=new URL(raw);
  const hostname=url.hostname;
  if(url.protocol!=="http:"||!["127.0.0.1","localhost","[::1]"].includes(hostname)||
     url.username||url.password||url.search||url.hash||
     url.pathname!=="/"||!url.port)throw new Error("Use a loopback SearXNG base URL with explicit port.");
  return url.origin;
}
export function safePublicResult(raw:string):string|null {
  try{
    const u=new URL(raw);
    if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash)return null;
    const host=u.hostname.toLowerCase();
    if(isIP(host)||host==="localhost"||host.endsWith(".local")||host.endsWith(".internal")||
       host.endsWith(".onion")||host.endsWith(".test")||!host.includes("."))return null;
    return u.toString();
  }catch{return null;}
}
function textOnly(input:unknown,max=900){
  return String(input??"").replace(/<[^>]+>/g," ").replace(/&nbsp;/gi," ")
    .replace(/&amp;/gi,"&").replace(/&lt;/gi,"<").replace(/&gt;/gi,">")
    .replace(/\s+/g," ").trim().slice(0,max);
}
export async function publicSearch(input:{
  baseUrl:string;query:string;max?:number
}, fetcher:typeof fetch=fetch):Promise<{
  query:string;results:ResearchHit[];searchedAt:string;provider:"searxng"
}> {
  const origin=searxBase(input.baseUrl);
  const q=input.query.trim();
  if(q.length<3||q.length>250)throw new Error("Search must be between 3 and 250 characters.");
  const url=new URL("/search",origin);
  url.searchParams.set("q",q);
  url.searchParams.set("format","json");
  url.searchParams.set("safesearch","1");
  const control=new AbortController();
  const timer=setTimeout(()=>control.abort(),12000);
  try{
    const response=await fetcher(url,{redirect:"error",signal:control.signal,headers:{Accept:"application/json"}});
    if(!response.ok)throw new Error("Local search returned HTTP "+response.status+
      ". Enable JSON output in SearXNG settings or check whether it is running.");
    const raw=await response.text();
    if(raw.length>250000)throw new Error("Search response exceeded safe size.");
    const parsed=JSON.parse(raw) as {results?:Array<{title?:string;url?:string;content?:string;engine?:string}>};
    if(!Array.isArray(parsed.results))throw new Error("SearXNG returned unexpected search data.");
    const max=Math.max(1,Math.min(20,input.max??8));
    const dedupe=new Set<string>(),results:ResearchHit[]=[];
    for(const item of parsed.results){
      const target=safePublicResult(String(item.url??""));
      if(!target||dedupe.has(target))continue;
      dedupe.add(target);
      results.push({title:textOnly(item.title,180),url:target,
        snippet:textOnly(item.content,1000),engine:textOnly(item.engine,60)});
      if(results.length>=max)break;
    }
    return {query:q,results,searchedAt:new Date().toISOString(),provider:"searxng"};
  }finally{clearTimeout(timer);}
}
