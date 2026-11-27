import assert from 'node:assert/strict';
import {inspectSandboxVariantPayment} from '../sandbox-variant-payment-readonly.js';

const digest='a'.repeat(64),intentId='ci_'+digest.slice(0,56);
const record={state:'variant_created',store:'store',quote_hash:digest,
  variant_id:'plan_Test',variant_amount_cents:7199,total_cents:7199};
const profile={account_id:'biz_Test',product_id:'prod_Test'};
const metadata={
  shopify_intent_id:intentId,shopify_store_id:'store',
  shopify_quote_digest:digest,shopify_total_cents:'7199',
  shopify_currency:'USD'
};
const variant={id:'plan_Test',account:{id:profile.account_id},
  product:{id:profile.product_id},billing_type:'one_time',
  currency:'usd',initial_price:71.99,metadata};
const payment={id:'pay_Test',status:'paid',substatus:'succeeded',
  paid_at:'2026-11-27T00:00:00.000Z',
  account_id:profile.account_id,product_id:profile.product_id,
  variant_id:'plan_Test',presentment_total:{amount:'71.99',currency:'usd'},
  presentment_refunded_amount:{amount:'0.00',currency:'usd'},
  refunded_at:null,auto_refunded:false,
  metadata:{}};
const examine=(p=payment,v=variant,r=record)=>
  inspectSandboxVariantPayment({payment:p,variant:v,record:r,profile,
    intentId,storeId:'store',paymentId:'pay_Test'});
const result=examine();
assert.equal(result.ok,true);
assert.equal(result.correlation_evidence_complete,true);
assert.equal(result.amount_cents,7199);
assert.equal(result.safe_to_create_order,false);
assert.equal(result.shopify_order_created,false);
assert.equal(result.automatic_order_sync,false);
assert.equal(examine({...payment,metadata:null}).ok,true);
assert.equal(examine({...payment,metadata:{shopify_intent_id:'ci_wrong'}}).ok,false);
assert.equal(examine({...payment,variant_id:'plan_Other'}).ok,false);
assert.equal(examine({...payment,product_id:'prod_Other'}).ok,false);
assert.equal(examine({...payment,presentment_total:{amount:'72.00',currency:'usd'}}).ok,false);
assert.equal(examine({...payment,presentment_total:{amount:'71x99',currency:'usd'}}).ok,false);
assert.equal(examine({...payment,presentment_total:null}).ok,false);
assert.equal(examine({...payment,presentment_refunded_amount:null}).ok,false);
assert.equal(examine({...payment,presentment_refunded_amount:{amount:'1.00',currency:'usd'}}).ok,false);
assert.equal(examine({...payment,status:'pending'}).ok,false);
assert.equal(examine({...payment,paid_at:null}).ok,false);
assert.equal(examine({...payment,id:'pay_Another'}).ok,false);
assert.equal(examine(payment,{...variant,metadata:{}}).ok,false);
assert.equal(examine(payment,{...variant,initial_price:70}).ok,false);
assert.equal(examine(payment,{...variant,account:{id:'biz_Other'}}).ok,false);
assert.equal(examine(payment,variant,{...record,state:'checkout_preparing'}).ok,false);
const postAdmission={...record,state:'variant_payment_verified',
  payment_id:'pay_Test',payment_amount_cents:7199,
  payment_variant_id:'plan_Test'};
assert.equal(examine(payment,variant,postAdmission).ok,true,
  'a saved paid receipt must be re-inspectable');
assert.equal(examine(payment,variant,{...postAdmission,payment_id:'pay_Other'}).ok,false);
assert.equal(examine(payment,variant,{...postAdmission,payment_amount_cents:7000}).ok,false);

assert.equal(examine(payment,variant,{...record,variant_amount_cents:7000}).ok,false);
console.log('PASS paid receipt + exact provider Plan metadata + Shopify ci_ correlation (read only)');
