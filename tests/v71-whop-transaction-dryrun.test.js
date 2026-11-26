import test from 'node:test';
import assert from 'node:assert/strict';
import {v38IssueQuoteProof} from '../v38-shopify-quote-proof.js';
import {v71BuildWhopTransactionCandidate,v71RedactedWhopTransactionPreview} from '../v71-whop-transaction-dryrun.js';
const secret='v71-shared-test-quote-secret-12345678901234567890';
const now=1800000000000;
const checkoutId='6e6b0e79-6b11-4716-9d81-fccde30ab7a9';
async function fixture(mode='sandbox'){
 const cart={items:[{variantId:'123',quantity:2}]};
 const form={email:'sensitive@example.invalid',lastName:'Test',
  firstName:'Private',address1:'123 Hidden Road',city:'Seattle',
  provinceCode:'WA',zip:'98101'};
 const quote={ready:true,total_estimated:false,shipping_complete:true,
  currency:'USD',total_cents:1250,shipping_cents:250,
  discount:{status:'none'},
  shipping_groups:[{selected_handle:'standard',options:[{
   handle:'standard',title:'Standard',price_cents:250}]}],
  line_cost_evidence:{verified:true,line_totals:{
   total_cents:1000,allocated_discount_cents:0},
   lines:[{variant_id:'123',quantity:2,subtotal_cents:1000,
    total_cents:1000,allocated_discount_cents:0}]},
  cart_completeness_evidence:{verified:true},
  shipping_discount_evidence:{verified:true,shipping_net_cents:250,
   shipping_discount_cents:0},
  discount_application_evidence:{verified:true,total_applied_discount_cents:0},
  net_shipping_reconciliation:{verified:true,unclassified_residual_cents:0}
 };
 const proof=await v38IssueQuoteProof({secret,now,id:checkoutId,
  storeId:'store_01',whopProfileId:'whop_01',whopAccountId:'biz_v71Test',
  whopProductId:'prod_v71Test',planId:'plan_v71Test',cart,form,quote});
 const snapshot={cart,form,quote,checkout_id:checkoutId,store_id:'store_01',
  reference:proof.reference};
 const draftPreview={ok:true,draft_tax_cents:0,draft_discount_cents:0,
  shopify_quote_total_cents:1250,draft_total_cents:1250,
  storefront_unclassified_residual_cents:0};
 const paymentId='pay_V71Test';
 const audit={payment_id:paymentId,payment_cents:1250,
  payment_identity_verified:true,metadata_reference_matched:true,
  checkout_snapshot_verified:true,quote_signature_verified:true,
  quoted_cents:1250,store_id:'store_01',
  provider_environment:mode,provider_environment_verified:true};
 return {audit,paymentId,secret,snapshot,reference:proof.reference,
   draftPreview,now:now+30000};
}
test('verified sandbox Whop payment produces exactly one TEST external SALE transaction in same input',async()=>{
 const f=await fixture(),r=await v71BuildWhopTransactionCandidate(f);
 assert.equal(r.ok,true);
 assert.deepEqual(r.privateOrderInput.transactions,[{
  kind:'SALE',status:'SUCCESS',gateway:'Whop',
  amountSet:{shopMoney:{amount:'12.50',currencyCode:'USD'}},
  test:true
 }]);
 assert.equal(r.privateOrderInput.metafields.length,2);
 assert.equal(r.privateOrderInput.transactions[0].test,true);
 assert.equal(r.summary.order_creation_allowed,false);
 assert.equal(r.summary.automatic_retry_allowed,false);
});
test('verified provider live mode yields test:false without creating a real charge',async()=>{
 const f=await fixture('live'),r=await v71BuildWhopTransactionCandidate(f);
 assert.equal(r.ok,true);
 assert.equal(r.privateOrderInput.transactions[0].test,false);
 assert.equal(r.summary.order_creation_allowed,false);
});
test('unknown provider environment blocks even otherwise verified payment',async()=>{
 const f=await fixture();delete f.audit.provider_environment_verified;
 const r=await v71BuildWhopTransactionCandidate(f);
 assert.equal(r.ok,false);
 assert.equal(r.reason,'whop_provider_payment_environment_unverified');
});
test('mismatched Whop amount or lack of settled evidence blocks',async()=>{
 for(const mutate of [
  a=>a.audit.payment_cents=1300,
  a=>a.audit.payment_identity_verified=false,
  a=>a.audit.metadata_reference_matched=false,
  a=>a.reference+='broken'
 ]){
  const f=await fixture();mutate(f);
  const r=await v71BuildWhopTransactionCandidate(f);
  assert.equal(r.ok,false);
  assert.equal(r.order_creation_allowed,false);
 }
});
test('redacted JSON hides Whop payment id, signed quote and buyer address',async()=>{
 const f=await fixture(),r=await v71RedactedWhopTransactionPreview(f);
 const text=JSON.stringify(r);
 assert.equal(r.ok,true);
 for(const item of [f.paymentId,f.reference,'123 Hidden Road','sensitive@example.invalid'])
  assert.equal(text.includes(item),false);
 assert.equal(text.includes('transactions'),false);
});
