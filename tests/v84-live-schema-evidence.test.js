import test from 'node:test';
import assert from 'node:assert/strict';
import {validateSchemaEvidence} from '../sandbox/v84-schema-evidence-gate.js';

// Sanitized evidence supplied by the store administrator after an authenticated
// read-only /schema-check. No credentials, PII, orders or payments included.
const actualV80={
 http_status:200,version:'v80-shopify-admin-paid-fields-readiness',
 read_only:true,shopify_order_created:false,whop_payment_attempted:false,
 database_required:false,write_test_required:false,ok:true,
 reason:'shopify_admin_schema_inspected',all_schema_fields_verified:true,
 schema:Object.fromEntries([
 'OrderCreateOrderInput','OrderCreateOrderTransactionInput',
 'OrderCreateLineItemInput','OrderCreateShippingLineInput','DraftOrderInput'
 ].map(k=>[k,{available:true,fields_verified:true,missing_fields:[]}])),
 scopes:{read_orders:true,write_orders:true,write_draft_orders:false},
 order_creation_allowed:false,automatic_order_sync:false
};
test('V84 real, redacted V80 schema evidence passes without write authorization',()=>{
 const result=validateSchemaEvidence(actualV80);
 assert.equal(result.accepted,true);
 assert.deepEqual(result.issues,[]);
 assert.equal(result.live_payment_validated,false);
 assert.equal(result.order_creation_allowed,false);
 assert.equal(result.automatic_order_sync,false);
 assert.equal(result.manual_order_write_review_required,true);
});
test('V84 evidence is rejected if paid-order input is not verified',()=>{
 const item=structuredClone(actualV80);
 item.schema.OrderCreateOrderInput.fields_verified=false;
 item.schema.OrderCreateOrderInput.missing_fields=['financialStatus'];
 assert.equal(validateSchemaEvidence(item).accepted,false);
});
test('V84 cannot infer authorization from Shopify scopes',()=>{
 const item={...actualV80,order_creation_allowed:true};
 const result=validateSchemaEvidence(item);
 assert.equal(result.accepted,false);
 assert.ok(result.issues.includes('unsafe_write_flags'));
 assert.equal(result.order_creation_allowed,false);
});
test('V84 fails closed for malformed or unsuccessful evidence',()=>{
 for(const value of [null,{},[],{...actualV80,ok:false},
  {...actualV80,scopes:{read_orders:true,write_orders:false}},
  {...actualV80,schema:{}}]){
  const r=validateSchemaEvidence(value);
  assert.equal(r.accepted,false);
  assert.equal(r.order_creation_allowed,false);
 }
});
