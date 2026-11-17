// Trusted Windows device session management for YSAI Owner Vault.
// A device may be registered only by an existing Google+SMS owner session.
// Device proofs are revocable, expire in 7 days, rotate on each use, and
// create 15-minute owner sessions without copying a long-lived owner token.
import { createHash, randomBytes } from "node:crypto";
import { one, query } from "../db.js";
import { issueSession } from "./owner-vault.js";

const DAY=86400000;
export const TRUST_DAYS=7;
export const DEVICE_PATTERN=/^ydv1_[A-Za-z0-9_-]{64}$/;
const digest=(token:string)=>createHash("sha256").update(token).digest("hex");
const generate=()=>"ydv1_"+randomBytes(48).toString("base64url");
export function safeDeviceLabel(name:unknown):string{
 if(typeof name!=="string")throw new Error("Device name required");
 const label=name.trim();
 if(label.length<2||label.length>100||/[\x00-\x1f\x7f]/.test(label))
   throw new Error("Invalid trusted-device label");
 return label;
}
export async function registerTrustedDevice(name:string){
 const label=safeDeviceLabel(name);
 const secret=generate();
 const expiresAt=new Date(Date.now()+TRUST_DAYS*DAY).toISOString();
 const row=await one<{id:string}>(`
   INSERT INTO public.ysai_owner_vault_devices(token_hash,display_name,expires_at)
   VALUES($1,$2,$3::timestamptz) RETURNING id::text`,
   [digest(secret),label,expiresAt]);
 if(!row?.id)throw new Error("Could not register trusted device");
 return {id:row.id,deviceSecret:secret,expiresAt,label};
}
export async function redeemTrustedDevice(value:string){
 if(typeof value!=="string"||!DEVICE_PATTERN.test(value))return null;
 const next=generate();
 // Only the first request holding this rotating secret succeeds. A copied or
 // replayed value immediately fails after successful redemption.
 const row=await one<{id:string;expires_at:string;display_name:string}>(`
   UPDATE public.ysai_owner_vault_devices
   SET token_hash=$2,last_used_at=now()
   WHERE token_hash=$1 AND revoked_at IS NULL AND expires_at>now()
   RETURNING id::text,expires_at::text,display_name`,[digest(value),digest(next)]);
 if(!row)return null;
 const session=await issueSession();
 return {deviceSecret:next,deviceId:row.id,expiresAt:row.expires_at,
   label:row.display_name,session};
}
export async function revokeTrustedDevice(value:string){
 if(typeof value!=="string"||!DEVICE_PATTERN.test(value))return false;
 const row=await one<{id:string}>(`
   UPDATE public.ysai_owner_vault_devices
   SET revoked_at=now()
   WHERE token_hash=$1 AND revoked_at IS NULL RETURNING id::text`,[digest(value)]);
 return Boolean(row);
}
export async function revokeTrustedDeviceById(id:string){
 if(!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(id))return false;
 const row=await one<{id:string}>(`
   UPDATE public.ysai_owner_vault_devices
   SET revoked_at=now()
   WHERE id=$1::uuid AND revoked_at IS NULL RETURNING id::text`,[id]);
 return Boolean(row);
}
export async function listTrustedDevices(){
 const rows=await query<{id:string;display_name:string;created_at:string;
   expires_at:string;last_used_at:string|null;revoked_at:string|null}>(`
   SELECT id::text,display_name,created_at::text,expires_at::text,
   last_used_at::text,revoked_at::text
   FROM public.ysai_owner_vault_devices ORDER BY created_at DESC LIMIT 50`);
 return rows.map(x=>({id:x.id,name:x.display_name,
   createdAt:x.created_at,expiresAt:x.expires_at,
   lastUsedAt:x.last_used_at,revokedAt:x.revoked_at}));
}
