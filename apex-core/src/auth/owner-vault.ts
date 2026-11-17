// YSAI Owner Vault. Google and fresh SMS proofs must BOTH pass provider
// verification. The bootstrap owner must explicitly enroll both factors.
// Opaque short-lived owner tokens grant no default access to third parties.
import { createHash, randomBytes } from "node:crypto";
import { env } from "../env.js";
import { one, query } from "../db.js";

export const VAULT_SESSION_MINUTES=15;
export const SMS_PROOF_MAX_AGE_SECONDS=180;
const hash=(value:string)=>createHash("sha256").update(value).digest("hex");
type User={id?:string;email?:string|null;email_confirmed_at?:string|null;
  phone?:string|null;phone_confirmed_at?:string|null;
  app_metadata?:{provider?:string;providers?:string[]};
  identities?:Array<{provider?:string}>};
export type Proofs={googleToken:string;phoneToken:string};
export type OwnerFactors={googleUserId:string;googleEmail:string;phoneUserId:string;phone:string;phoneProofHash:string};
type Enrollment={google_user_id:string;google_email:string;phone_user_id:string;phone_e164:string};

function configured(){
  return Boolean(env.authIssuerUrl&&env.authPublishableKey&&
     env.googleSigninEnabled&&env.phoneSigninEnabled);
}
export async function enrolled():Promise<boolean>{
  // New installations must apply 010 before enrollment. If the table is
  // missing, only recovery/bootstrap works; never grant a faux MFA session.
  const exists=await one<{present:string|null}>(
    "SELECT to_regclass('public.ysai_owner_vault_enrollment')::text AS present");
  if(!exists?.present)return false;
  const r=await one<{id:number}>("SELECT id FROM public.ysai_owner_vault_enrollment WHERE id=1");
  return Boolean(r);
}
function tokenIssuedAt(token:string):number{
  // Provider validates the actual access token via /auth/v1/user first.
  // Decode iat ONLY after live validation; this is a freshness constraint,
  // not signature verification performed by us.
  const encoded=token.split(".")[1];
  if(!encoded||token.split(".").length!==3)return 0;
  try {
    const data=JSON.parse(Buffer.from(encoded,"base64url").toString("utf8")) as {iat?:unknown};
    return typeof data.iat==="number"&&Number.isFinite(data.iat)?data.iat:0;
  }catch{return 0;}
}
function freshProof(token:string,now=Math.floor(Date.now()/1000)){
  const issued=tokenIssuedAt(token);
  return issued>0&&issued<=now+30&&now-issued<=SMS_PROOF_MAX_AGE_SECONDS;
}
export function validateGoogle(user:User):boolean{
  const providers=new Set([user.app_metadata?.provider,
    ...(user.app_metadata?.providers??[]),
    ...(user.identities??[]).map(x=>x.provider)]);
  return providers.has("google")&&Boolean(user.id)&&
    typeof user.email==="string"&&/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(user.email)&&
    Boolean(user.email_confirmed_at);
}
export function validateSms(user:User):boolean{
  return Boolean(user.id)&&typeof user.phone==="string"&&
    /^\+[1-9][0-9]{7,14}$/.test(user.phone)&&Boolean(user.phone_confirmed_at);
}
async function getUser(token:string):Promise<User|null>{
  if(!configured()||typeof token!=="string"||token.length<20||token.length>16000)return null;
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),6000);
  try {
    const res=await fetch(env.authIssuerUrl!.replace(/\/+$/,"")+"/auth/v1/user",{
      headers:{apikey:env.authPublishableKey!,Authorization:"Bearer "+token},
      redirect:"error",signal:controller.signal
    });
    if(!res.ok)return null;
    const contentLength=Number(res.headers.get("content-length")||"0");
    if(contentLength>15000)return null;
    const raw=await res.text();
    if(raw.length>15000)return null;
    return JSON.parse(raw) as User;
  }catch{return null;}finally{clearTimeout(timeout);}
}
export async function verifyFactors(input:Proofs):Promise<OwnerFactors|null>{
  if(!configured()||!input||!freshProof(input.phoneToken))return null;
  const [google,phone]=await Promise.all([getUser(input.googleToken),getUser(input.phoneToken)]);
  if(!google||!phone||!validateGoogle(google)||!validateSms(phone))return null;
  return {googleUserId:google.id!,googleEmail:google.email!.toLowerCase(),
    phoneUserId:phone.id!,phone:phone.phone!,phoneProofHash:hash(input.phoneToken)};
}
export async function enrollmentRecord():Promise<Enrollment|null>{
  return one<Enrollment>(`SELECT google_user_id::text,google_email,
     phone_user_id::text,phone_e164 FROM public.ysai_owner_vault_enrollment WHERE id=1`);
}
export function factorsMatch(f:OwnerFactors,e:Enrollment):boolean {
  return f.googleUserId===e.google_user_id&&f.phoneUserId===e.phone_user_id&&
    f.googleEmail===e.google_email&&f.phone===e.phone_e164;
}
export async function consumeProof(f:OwnerFactors):Promise<boolean>{
  const inserted=await one<{proof_hash:string}>(`
    INSERT INTO public.ysai_owner_vault_used_sms_proofs(proof_hash)
    VALUES($1) ON CONFLICT DO NOTHING RETURNING proof_hash`,[f.phoneProofHash]);
  return Boolean(inserted);
}
export async function issueSession(_verifiedFactors?:OwnerFactors):Promise<{token:string;expiresAt:string}>{
  // The caller must verify+match enrollment and atomically consume the proof
  // before reaching this function.
  const token="yv1_"+randomBytes(40).toString("base64url");
  const expiresAt=new Date(Date.now()+VAULT_SESSION_MINUTES*60000).toISOString();
  await one(`INSERT INTO public.ysai_owner_vault_sessions(token_hash,expires_at)
     VALUES($1,$2::timestamptz) RETURNING token_hash`,[hash(token),expiresAt]);
  return {token,expiresAt};
}
export async function verifyVaultSession(token:string):Promise<boolean>{
  if(typeof token!=="string"||!/^yv1_[A-Za-z0-9_-]{53,60}$/.test(token))return false;
  const session=await one<{token_hash:string}>(`
    UPDATE public.ysai_owner_vault_sessions SET last_used_at=now()
    WHERE token_hash=$1 AND expires_at>now() RETURNING token_hash`,[hash(token)]);
  return Boolean(session);
}
export async function revokeVaultSession(token:string):Promise<void>{
  if(/^yv1_[A-Za-z0-9_-]{53,60}$/.test(token))
    await query("DELETE FROM public.ysai_owner_vault_sessions WHERE token_hash=$1",[hash(token)]);
}
export function state(){return {configured:configured(),sessionMinutes:VAULT_SESSION_MINUTES,
  twoFactors:["google","sms"],freshSmsSeconds:SMS_PROOF_MAX_AGE_SECONDS};}
