import test from "node:test";
import assert from "node:assert/strict";
import {validateGoogle,validateSms,factorsMatch,VAULT_SESSION_MINUTES,
  SMS_PROOF_MAX_AGE_SECONDS} from "../src/auth/owner-vault.js";
test("Owner Vault requires verified Google provider; email alone cannot grant privileges",()=>{
 assert.equal(validateGoogle({id:"u",email:"owner@example.org",
   email_confirmed_at:"2026-11-07"}),false);
 assert.equal(validateGoogle({id:"u",email:"owner@example.org",
   app_metadata:{providers:["google"]}}),false);
 assert.equal(validateGoogle({id:"u",email:"owner@example.org",
   app_metadata:{providers:["google"]},email_confirmed_at:"2026-11-07"}),true);
});
test("Owner Vault requires independently verified E.164 phone",()=>{
 assert.equal(validateSms({id:"u",phone:"+14155550123"}),false);
 assert.equal(validateSms({id:"u",phone:"555-0123",phone_confirmed_at:"2026-11-07"}),false);
 assert.equal(validateSms({id:"u",phone:"+14155550123",phone_confirmed_at:"2026-11-07"}),true);
});
test("Owner Vault matches both ENROLLED identities, not arbitrary Google or SMS sign-ins",()=>{
 const enrolled={google_user_id:"google-id",google_email:"owner@example.org",
   phone_user_id:"phone-id",phone_e164:"+14155550123"};
 const proof={googleUserId:"google-id",googleEmail:"owner@example.org",
   phoneUserId:"phone-id",phone:"+14155550123",phoneProofHash:"test"};
 assert.equal(factorsMatch(proof,enrolled),true);
 assert.equal(factorsMatch({...proof,phoneUserId:"other"},enrolled),false);
 assert.equal(factorsMatch({...proof,googleEmail:"attacker@example.org"},enrolled),false);
 assert.equal(VAULT_SESSION_MINUTES,15);
 assert.equal(SMS_PROOF_MAX_AGE_SECONDS,180);
});
