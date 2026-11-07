// YSAI Mail/OpenID Connect: validate a LIVE token with a pinned, owner-configured
// issuer. Email strings by themselves never authenticate or grant owner access.
import { createHash } from "node:crypto";
export type MailIdentity={id:string;subject:string;email:string;issuer:string};
export function mailIssuer():string|null {
  const value=process.env["YSAI_MAIL_OIDC_ISSUER"];
  if(!value)return null;
  const u=new URL(value);
  const local=["localhost","127.0.0.1","[::1]"].includes(u.hostname);
  if((u.protocol!=="https:"&&!(local&&u.protocol==="http:"))||
     u.username||u.password||u.search||u.hash||u.pathname!=="/")
     throw new Error("YSAI mail identity issuer must be HTTPS, or local HTTP during setup.");
  return u.origin;
}
export function principalId(issuer:string,subject:string):string {
  if(!subject||subject.length>240)throw new Error("Invalid identity subject");
  // Deterministic namespaced UUID; same identity on different devices.
  // This does NOT grant any roles.
  const hash=createHash("sha256").update("YSAI_OIDC_1\u0000"+issuer+"\u0000"+subject).digest();
  hash[6]=(hash[6]!&0x0f)|0x40;
  hash[8]=(hash[8]!&0x3f)|0x80;
  const hex=hash.subarray(0,16).toString("hex");
  return hex.slice(0,8)+"-"+hex.slice(8,12)+"-"+hex.slice(12,16)+"-"+hex.slice(16,20)+"-"+hex.slice(20,32);
}
export async function verifyMailToken(token:string,fetcher:typeof fetch=fetch):Promise<MailIdentity|null>{
  const issuer=mailIssuer();
  if(!issuer||typeof token!=="string"||token.length<16||token.length>16000)return null;
  const abort=new AbortController();
  const timer=setTimeout(()=>abort.abort(),7000);
  try {
    const response=await fetcher(issuer+"/auth/userinfo",{
      method:"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json"},
      redirect:"error",signal:abort.signal
    });
    if(!response.ok)return null;
    const contentLength=Number(response.headers.get("content-length")||0);
    if(contentLength>10000)return null;
    const raw=await response.text();
    if(raw.length>10000)return null;
    const user=JSON.parse(raw) as Record<string,unknown>;
    const email=typeof user.email==="string"?user.email.trim().toLowerCase():"";
    const subject=typeof user.sub==="string"?user.sub:"";
    if(user.email_verified!==true||!subject||!email||
       !/^[a-z0-9.!#$%&'*+\/?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email))return null;
    return {id:principalId(issuer,subject),subject,email,issuer};
  }catch{return null;}
  finally{clearTimeout(timer);}
}
