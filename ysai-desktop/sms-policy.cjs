'use strict';
// In-process abuse protection in addition to provider-side rate limits.
// Never store or log SMS codes or phone numbers persistently.
const WINDOW=24*60*60*1000;
const COOLDOWN=60*1000;
class SmsLimiter {
 constructor(now=()=>Date.now()){this.now=now;this.records=new Map();}
 consume(phone){
   if(typeof phone!=='string'||!/^\+[1-9][0-9]{7,14}$/.test(phone))
     throw new Error('Use a valid international phone number, such as +14155550123.');
   const now=this.now();
   for(const [k,v] of this.records)if(now-v.first>WINDOW)this.records.delete(k);
   const state=this.records.get(phone)||{first:now,last:-Infinity,count:0};
   if(now-state.last<COOLDOWN) {
     const seconds=Math.ceil((COOLDOWN-(now-state.last))/1000);
     throw new Error('Wait '+seconds+' seconds before requesting another code.');
   }
   if(state.count>=5)throw new Error('Daily SMS request limit reached for this number. Try again later.');
   state.count++;state.last=now;
   this.records.set(phone,state);
   return {remaining:5-state.count,cooldownSeconds:60};
 }
}
function maskPhone(phone){return String(phone).slice(0,2)+'••••'+String(phone).slice(-4);}
module.exports={SmsLimiter,maskPhone};
