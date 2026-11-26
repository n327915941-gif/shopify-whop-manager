import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {v38IssueQuoteProof} from '../v38-shopify-quote-proof.js';
import {v69PrivateOrderIdentityCandidate,v69RedactedOrderIdentityPreview} from '../v69-order-identity-payload.js';
const secret='v69-tests-signed-quote-secret-12345678901234567890';
const now=1800000000000;
const checkoutId='6e6b0e79-6b11-4716-9d81-fccde30ab7a9';
const paymentId='pay_V69Committed';
async function fixture(){
 const cart={items:[{variantId:'123',quantity:2}]};
 const form={firstName:'Hidden',lastName:'Person',email:'hidden@example.invalid',
  address1:'123 Private Lane',city:'Seattle',provinceCode:'WA',zip:'98101'};
 const quote={ready:true,total_estimated:false,shipping_complete:true,currency:'USD',
   total_cents:1250,shipping_cents:250,shipping_groups:[{selected_handle:'standard',
    options:[{handle:'standard',title:'Standard',price_cents:250}]}],
   discount:{status:'none'},
   cart_completeness_evidence:{verified:true},
   line_cost_evidence:{verified:true,line_totals:{total_cents:1000,allocated_discount_cents:0},
     lines:[{variant_id:'123',quantity:2,subtotal_cents:1000,
       total_cents:1000,allocated_discount_cents:0}]},
   shipping_discount_evidence:{verified:true,shipping_net_cents:250,shipping_discount_cents:0},
   discount_application_evidence:{verified:true,total_applied_discount_cents:0},
   net_shipping_reconciliation:{verified:true,unclassified_residual_cents:0}
 };
 const proof=await v38IssueQuoteProof({secret,now,id:checkoutId,
  storeId:'store_01',whopProfileId:'whop_01',
  whopAccountId:'biz_test123',whopProductId:'prod_test123',
  planId:'plan_test123',cart,form,quote});
 const snapshot={checkout_id:checkoutId,store_id:'store_01',
  reference:proof.reference,cart,form,quote};
 const draftPreview={ok:true,draft_tax_cents:0,draft_discount_cents:0,
  shopify_quote_total_cents:1250,draft_total_cents:1250,
  storefront_unclassified_residual_cents:0};
 const audit={payment_identity_verified:true,metadata_reference_matched:true,
  quote_signature_verified:true,checkout_snapshot_verified:true,
  quoted_cents:1250,store_id:'store_01',payment_id:paymentId};
 return {snapshot,draftPreview,audit,secret,reference:proof.reference,paymentId,now:now+30000};
}
test('strict dry-run identity marker and checkout marker are in the SAME order payload',async()=>{
 const f=await fixture(),r=await v69PrivateOrderIdentityCandidate(f);
 assert.equal(r.ok,true);
 assert.equal(r.privateOrderInput.sourceIdentifier,'whop:'+paymentId);
 assert.deepEqual(r.privateOrderInput.metafields,[
  {namespace:'whop_sync',key:'payment_id',type:'single_line_text_field',value:paymentId},
  {namespace:'whop_sync',key:'checkout_id',type:'single_line_text_field',value:checkoutId}
 ]);
 assert.equal(r.privateOrderInput.lineItems[0].quantity,2);
 assert.equal(r.privateOrderInput.transactions,undefined);
 assert.equal(r.summary.order_creation_allowed,false);
 assert.equal(r.summary.automatic_retry_allowed,false);
});
test('redacted diagnostics never expose payment id, signed reference, buyer or raw payload',async()=>{
 const f=await fixture(),r=await v69RedactedOrderIdentityPreview(f);
 const raw=JSON.stringify(r);
 assert.equal(r.ok,true);
 for(const sensitive of [f.paymentId,f.reference,'hidden@example.invalid','123 Private Lane'])
  assert.equal(raw.includes(sensitive),false);
 assert.equal(raw.includes('privateOrderInput'),false);
});
test('unverified Whop paid receipt or snapshot blocks assembling all metadata',async()=>{
 for(const key of ['payment_identity_verified','metadata_reference_matched',
   'quote_signature_verified','checkout_snapshot_verified']){
  const f=await fixture();f.audit[key]=false;
  const r=await v69PrivateOrderIdentityCandidate(f);
  assert.equal(r.ok,false);
  assert.equal(r.order_creation_allowed,false);
 }
});
test('mismatched payment id, quote or checkout amount all fail closed',async()=>{
 for(const mutate of [
  f=>f.paymentId='pay_OtherId',
  f=>f.reference+='changed',
  f=>f.snapshot.quote.total_cents=1200,
  f=>f.audit.quoted_cents=1200,
  f=>f.snapshot.checkout_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
 ]){
  const f=await fixture();mutate(f);
  const r=await v69PrivateOrderIdentityCandidate(f);
  assert.equal(r.ok,false);assert.equal(r.order_creation_allowed,false);
 }
});
test('no Shopify network or order mutation path exposed',()=>{
 const source=fs.readFileSync(new URL('../v69-order-identity-payload.js',import.meta.url),'utf8');
 assert.equal(source.includes('fetch('),false);
 assert.equal(source.includes('mutation('),false);
});
