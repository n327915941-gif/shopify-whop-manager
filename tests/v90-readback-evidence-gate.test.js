import test from 'node:test';
import assert from 'node:assert/strict';
import {assessReadbackSchemaEvidence as assess} from '../sandbox/v90-readback-evidence-gate.js';
const response={
 version:'v89-order-readback-schema',ok:true,read_only:true,
 order_creation_allowed:false,automatic_order_sync:false,
 shopify_order_created:false,whop_payment_attempted:false,
 read_orders_scope_verified:true,all_readback_fields_verified:true,
 schema:{Order:{available:true,fields_verified:true,missing_fields:[]},
  OrderTransaction:{available:true,fields_verified:true,missing_fields:[]}}
};
test('complete V89 response permits schema evidence acceptance, never writes',()=>{
 const r=assess(response);
 assert.equal(r.accepted,true);
 assert.equal(r.live_order_readback_verified,false);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.automatic_order_sync,false);
 assert.equal(r.automatic_retry_allowed,false);
});
test('missing order or transaction fields block acceptance',()=>{
 for(const type of ['Order','OrderTransaction']){
  const r=assess({...response,schema:{
   ...response.schema,[type]:{available:true,fields_verified:false,missing_fields:['test']}}});
  assert.equal(r.accepted,false);
  assert.equal(r.order_creation_allowed,false);
 }
});
test('malformed data, scope failure, write enable or unexpected version block',()=>{
 for(const item of [null,{},[],{...response,read_orders_scope_verified:false},
  {...response,order_creation_allowed:true},
  {...response,automatic_order_sync:true},
  {...response,version:'v80-shopify-admin-paid-fields-readiness'},
  {...response,ok:false},{...response,schema:{}}]){
  const r=assess(item);
  assert.equal(r.accepted,false);
  assert.equal(r.order_creation_allowed,false);
 }
});
