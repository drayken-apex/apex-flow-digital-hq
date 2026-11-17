'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {SmsLimiter,maskPhone}=require('../sms-policy.cjs');
test('SMS code is requested at most once per minute and five times daily per number',()=>{
 let now=1_000_000;
 const limiter=new SmsLimiter(()=>now);
 const p='+14155550123';
 assert.equal(limiter.consume(p).remaining,4);
 assert.throws(()=>limiter.consume(p),/Wait 60 seconds/);
 for(let i=0;i<4;i++){now+=60_000;limiter.consume(p);}
 now+=60_000;
 assert.throws(()=>limiter.consume(p),/Daily SMS/);
 now+=24*60*60*1000;
 assert.equal(limiter.consume(p).remaining,4);
});
test('SMS verification refuses invalid phone formats before network use',()=>{
 const limiter=new SmsLimiter();
 for(const p of ['555-0100','+0','', 'abc','+14155550123;bad']){
  assert.throws(()=>limiter.consume(p));
 }
 assert.match(maskPhone('+14155550123'),/0123$/);
 assert.equal(maskPhone('+14155550123').includes('55550'),false);
});
