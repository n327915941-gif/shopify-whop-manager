import test from 'node:test';
import assert from 'node:assert/strict';
import {v49PaymentTimeWindow} from '../v49-payment-time-window.js';
const issued=Date.parse('2026-11-26T10:00:00.000Z');
const quote=()=>({verified:true,issued_at:issued,expires_at:issued+900000});
const payment=()=>({created_at:'2026-11-26T10:02:00.000Z',
 paid_at:'2026-11-26T10:05:00.000Z'});
test('paid within the quote can be audited two hours later, not re-charged',()=>{
 const r=v49PaymentTimeWindow({signedQuote:quote(),payment:payment(),now:issued+7200000});
 assert.equal(r.verified,true);
 assert.equal(r.historical_reconciliation_allowed,true);
 assert.equal(r.new_checkout_allowed,false);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.automatic_order_sync,false);
});
for(const [name,mutation,reason] of [
 ['paid after quote expiry',p=>p.paid_at='2026-11-26T10:16:00.000Z','whop_payment_not_in_signed_checkout_window'],
 ['payment created before quote',p=>p.created_at='2026-11-26T09:00:00.000Z','whop_payment_not_in_signed_checkout_window'],
 ['missing paid time',p=>delete p.paid_at,'whop_payment_timestamps_missing'],
 ['missing created time',p=>delete p.created_at,'whop_payment_timestamps_missing'],
 ['reversed chronology',p=>p.created_at='2026-11-26T10:10:00.000Z','whop_payment_chronology_invalid'],
 ['malformed paid time',p=>p.paid_at='not-a-date','whop_payment_timestamps_missing']
]){
 test('rejects '+name,()=>{
  const p=payment();mutation(p);
  const r=v49PaymentTimeWindow({signedQuote:quote(),payment:p,now:issued+7200000});
  assert.equal(r.verified,false);assert.equal(r.reason,reason);
  assert.equal(r.historical_reconciliation_allowed,false);
  assert.equal(r.order_creation_allowed,false);
 });
}
test('rejects verification after bounded 30-day history',()=>{
 const q=quote();
 const r=v49PaymentTimeWindow({signedQuote:q,payment:payment(),
   now:q.expires_at+30*24*60*60*1000+1});
 assert.equal(r.verified,false);
 assert.equal(r.reason,'reconciliation_age_outside_policy');
});
test('rejects unsigned claims and altered expiry interval',()=>{
 const q=quote();q.verified=false;
 assert.equal(v49PaymentTimeWindow({signedQuote:q,payment:payment(),now:issued+1000000}).verified,false);
 q.verified=true;q.expires_at+=1;
 assert.equal(v49PaymentTimeWindow({signedQuote:q,payment:payment(),now:issued+1000000}).verified,false);
});
test('rejects paid timestamp in future',()=>{
 const q=quote();
 assert.equal(v49PaymentTimeWindow({signedQuote:q,payment:payment(),
   now:issued+120000}).verified,false);
});
test('redacted state never emits Whop buyer fields or payment timestamps',()=>{
 const p=payment();p.customer_email='private@example.com';
 const r=v49PaymentTimeWindow({signedQuote:quote(),payment:p,now:issued+2000000});
 const result=JSON.stringify(r);
 assert.equal(result.includes('private@example.com'),false);
 assert.equal(result.includes(p.paid_at),false);
});
