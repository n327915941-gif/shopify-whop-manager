import test from 'node:test';
import assert from 'node:assert/strict';
import {signCheckoutReference} from '../v34-checkout-correlation.js';
import {verifyPaymentCheckoutCorrelation} from '../v36-payment-correlation.js';
import {verifyWhopPaymentEvent} from '../v32-whop-payment.js';
const secret='Z'.repeat(64);
const now=1800000000000;
const claims=()=>({v:1,checkout_id:'co_123456',store_id:'store_01',
  whop_profile:'whop_01',plan_id:'plan_1234',cart_digest:'hash_123456',
  currency:'USD',total_cents:2042,issued_at:now,expires_at:now+300000});
async function fixture(){
  const token=await signCheckoutReference(secret,claims());
  return {
    payment:{id:'pay_123456',company:{id:'biz_123456'},status:'paid',
      substatus:'succeeded',currency:'usd',amount:20.42,
      metadata:{shopify_checkout_reference:token}},
    eventPaymentId:'pay_123456',profileId:'whop_01',
    accountId:'biz_123456',secret,now
  };
}
test('server-fetched payment with exact signed reference and charge passes diagnostic, never order gate',async()=>{
  const r=await verifyPaymentCheckoutCorrelation(await fixture());
  assert.equal(r.verified,true);
  assert.equal(r.total_cents,2042);
  assert.equal(r.checkout_id,'co_123456');
  assert.equal(r.order_creation_allowed,false);
  assert.equal(r.automatic_order_sync,false);
  assert.equal(r.shipping_address_verified,false);
});
for(const [name,change,expected] of [
  ['missing metadata',f=>delete f.payment.metadata,'payment_metadata_missing'],
  ['plan metadata cannot replace payment metadata',f=>{delete f.payment.metadata;f.payment.plan={metadata:{shopify_checkout_reference:'fake'}};},'payment_metadata_missing'],
  ['missing reference',f=>f.payment.metadata={},'checkout_reference_missing'],
  ['tampered reference',f=>f.payment.metadata.shopify_checkout_reference+='bad','checkout_reference_unverified'],
  ['wrong account',f=>f.payment.company.id='biz_other','whop_account_mismatch'],
  ['not successful',f=>f.payment.status='pending','payment_not_settled'],
  ['refunded flag',f=>f.payment.refunded=true,'payment_refunded_or_disputed'],
  ['mismatch amount',f=>f.payment.amount=20.43,'payment_amount_mismatch'],
  ['missing amount',f=>delete f.payment.amount,'payment_amount_mismatch'],
  ['mismatch currency',f=>f.payment.currency='eur','payment_currency_mismatch'],
  ['wrong webhook payment id',f=>f.eventPaymentId='pay_other','payment_identity_unverified'],
  ['expired reference',f=>f.now=now+300001,'checkout_reference_unverified'],
  ['cross profile',f=>f.profileId='whop_02','checkout_reference_unverified']
])test('fails closed on '+name,async()=>{
  const f=await fixture();change(f);
  const r=await verifyPaymentCheckoutCorrelation(f);
  assert.equal(r.verified,false);
  assert.equal(r.reason,expected);
  assert.equal(r.order_creation_allowed,false);
});
test('unauthenticated webhook metadata cannot override independently fetched payment record',async()=>{
  const f=await fixture();
  const event={type:'payment.succeeded',data:{id:'pay_123456',
    metadata:{shopify_checkout_reference:f.payment.metadata.shopify_checkout_reference}}};
  const fetched={...f.payment,metadata:{}};
  const request=async()=>({ok:true,json:async()=>fetched});
  const result=await verifyWhopPaymentEvent(event,{account_id:'biz_123456',api_key:'test-key'},request,{
    correlation_enabled:true,profile_id:'whop_01',signing_secret:secret
  });
  assert.equal(result.verified,true);
  assert.equal(result.checkout_correlation.verified,false);
  assert.equal(result.cart_link_verified,false);
  assert.equal(result.order_creation_allowed,false);
});
