import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewOrderSyncEvidence} from '../sandbox/v85-order-sync-review-gate.js';
const schema={
 http_status:200,version:'v80-shopify-admin-paid-fields-readiness',
 ok:true,read_only:true,shopify_order_created:false,
 whop_payment_attempted:false,write_test_required:false,
 all_schema_fields_verified:true,
 schema:Object.fromEntries(['OrderCreateOrderInput',
 'OrderCreateOrderTransactionInput','OrderCreateLineItemInput',
 'OrderCreateShippingLineInput','DraftOrderInput'].map(k=>[k,{
 available:true,fields_verified:true,missing_fields:[]}])),
 scopes:{read_orders:true,write_orders:true,write_draft_orders:false},
 order_creation_allowed:false,automatic_order_sync:false
};
const candidate={
 version:'v78-order-create-zero-write-preflight',
 state:'STAGING_CANDIDATE',read_only:true,verified:true,
 independently_verified_payment:true,search_exhaustive:false,
 order_creation_allowed:false,automatic_retry_allowed:false,
 automatic_order_sync:false,manual_review_required:true
};
test('V85 positive evidence is manual review only and never grants creation',()=>{
 const result=reviewOrderSyncEvidence(schema,candidate);
 assert.equal(result.status,'MANUAL_REVIEW_ONLY');
 assert.deepEqual(result.reasons,[]);
 assert.equal(result.schema_fields_confirmed,true);
 assert.equal(result.order_creation_allowed,false);
 assert.equal(result.automatic_retry_allowed,false);
 assert.equal(result.automatic_order_sync,false);
 assert.equal(result.requires_manual_approval_for_any_write,true);
});
test('V85 reserved, committed, unknown and existing-order states block',()=>{
 for(const state of ['RESERVED','ALREADY_RESERVED_OR_COMMITTED',
   'LOCK_UNKNOWN','ORDER_MAY_EXIST','EVIDENCE_MISSING']){
  const r=reviewOrderSyncEvidence(schema,{...candidate,state});
  assert.equal(r.status,'BLOCKED');
  assert.equal(r.order_creation_allowed,false);
 }
});
test('V85 rejects unsafe preflight and malformed schema',()=>{
 const inputs=[
  [schema,{...candidate,automatic_retry_allowed:true}],
  [schema,{...candidate,order_creation_allowed:true}],
  [schema,{...candidate,search_exhaustive:true}],
  [{...schema,scopes:{read_orders:true,write_orders:false}},candidate],
  [schema,null],
  [null,candidate]
 ];
 for(const [s,p] of inputs){
  const r=reviewOrderSyncEvidence(s,p);
  assert.equal(r.status,'BLOCKED');
  assert.equal(r.order_creation_allowed,false);
  assert.equal(r.automatic_order_sync,false);
 }
});
test('V85 never includes payment identifiers or customer details in output',()=>{
 const p={...candidate,payment_id:'pay_Sensitive111',
  customer_email:'private@example.invalid'};
 const text=JSON.stringify(reviewOrderSyncEvidence(schema,p));
 assert.equal(text.includes('pay_Sensitive111'),false);
 assert.equal(text.includes('private@example.invalid'),false);
});
