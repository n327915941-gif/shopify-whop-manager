import test from 'node:test';
import assert from 'node:assert/strict';
import {v38IssueQuoteProof} from '../v38-shopify-quote-proof.js';
import {v77BuildPrivatePaidOrderPreview,v77RedactedPaidOrderPreview} from '../v77-external-paid-state.js';
const secret='v77-safe-whop-paid-state-secret-12345678901234567890';
const now=1800000000000,checkoutId='6e6b0e79-6b11-4716-9d81-fccde30ab7a9',paymentId='pay_V77Paid';
async function fixture(mode='sandbox'){
 const cart={items:[{variantId:'123',quantity:2}]};
 const form={email:'private@example.invalid',lastName:'Buyer',address1:'100 Private Road',city:'Seattle',provinceCode:'WA',zip:'98101'};
 const quote={ready:true,total_estimated:false,shipping_complete:true,currency:'USD',total_cents:1250,shipping_cents:250,discount:{status:'none'},
  shipping_groups:[{selected_handle:'ground',options:[{handle:'ground',title:'Ground',price_cents:250}]}],
  cart_completeness_evidence:{verified:true},
  line_cost_evidence:{verified:true,line_totals:{total_cents:1000,allocated_discount_cents:0},lines:[{variant_id:'123',quantity:2,subtotal_cents:1000,total_cents:1000,allocated_discount_cents:0}]},
  shipping_discount_evidence:{verified:true,shipping_net_cents:250,shipping_discount_cents:0},
  discount_application_evidence:{verified:true,total_applied_discount_cents:0},
  net_shipping_reconciliation:{verified:true,unclassified_residual_cents:0}};
 const p=await v38IssueQuoteProof({secret,now,id:checkoutId,storeId:'store_01',whopProfileId:'whop_01',whopAccountId:'biz_V77',whopProductId:'prod_V77',planId:'plan_V77',cart,form,quote});
 return {secret,reference:p.reference,paymentId,now:now+30000,snapshot:{checkout_id:checkoutId,store_id:'store_01',reference:p.reference,cart,form,quote},
  draftPreview:{ok:true,draft_tax_cents:0,draft_discount_cents:0,draft_total_cents:1250,shopify_quote_total_cents:1250,storefront_unclassified_residual_cents:0},
  audit:{payment_id:paymentId,payment_cents:1250,payment_identity_verified:true,quote_signature_verified:true,metadata_reference_matched:true,checkout_snapshot_verified:true,
   quoted_cents:1250,store_id:'store_01',provider_environment:mode,provider_environment_verified:true}};
}
test('verified sandbox external sale creates only a private PAID TEST order preview',async()=>{
 const f=await fixture(),r=await v77BuildPrivatePaidOrderPreview(f);
 assert.equal(r.ok,true);
 assert.equal(r.privateOrderInput.financialStatus,'PAID');
 assert.equal(r.privateOrderInput.test,true);
 assert.equal(r.privateOrderInput.transactions[0].test,true);
 assert.equal(r.privateOrderInput.metafields.length,2);
 assert.equal(r.summary.order_creation_allowed,false);
 assert.equal(r.summary.automatic_retry_allowed,false);
});
test('verified live external sale stays test:false in dry run and never calls Shopify',async()=>{
 const r=await v77BuildPrivatePaidOrderPreview(await fixture('live'));
 assert.equal(r.ok,true);
 assert.equal(r.privateOrderInput.test,false);
 assert.equal(r.privateOrderInput.transactions[0].test,false);
 assert.equal(r.summary.order_creation_allowed,false);
});
test('missing independent Whop paid evidence always blocks marking paid',async()=>{
 for(const key of ['payment_identity_verified','metadata_reference_matched','provider_environment_verified','checkout_snapshot_verified']){
  const f=await fixture();f.audit[key]=false;
  const r=await v77BuildPrivatePaidOrderPreview(f);
  assert.equal(r.ok,false);
  assert.equal(r.order_creation_allowed,false);
 }
});
test('missing or mismatched payment amount never marks PAID',async()=>{
 for(const cents of [1249,undefined]){
  const f=await fixture();f.audit.payment_cents=cents;
  const r=await v77BuildPrivatePaidOrderPreview(f);
  assert.equal(r.ok,false);
 }
});
test('redacted preview hides personal and payment identifiers',async()=>{
 const f=await fixture(),r=await v77RedactedPaidOrderPreview(f);
 const json=JSON.stringify(r);
 assert.equal(r.ok,true);
 for(const secret of [f.paymentId,f.reference,'private@example.invalid','100 Private Road'])
  assert.equal(json.includes(secret),false);
 assert.equal(json.includes('privateOrderInput'),false);
});
