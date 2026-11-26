import test from 'node:test';
import assert from 'node:assert/strict';
import {v86AssessTestOrderPlan} from '../sandbox/v86-test-order-plan.js';
const schema={http_status:200,ok:true,read_only:true,
 all_schema_fields_verified:true,order_creation_allowed:false,
 automatic_order_sync:false,scopes:{read_orders:true,write_orders:true},
 schema:{OrderCreateOrderInput:{fields_verified:true}}};
const shop={dedicated_test_shop:true,domain:'sandbox-example.myshopify.com'};
const payload={test:true,financialStatus:'PENDING',
 lineItems:[{quantity:1,variantId:'gid://shopify/ProductVariant/123'}],
 transactions:[]};
const assess=(patch={})=>v86AssessTestOrderPlan({
 schemaEvidence:schema,payload,shop,...patch});
test('V86 isolated synthetic order plan stays read-only',()=>{
 const r=assess();
 assert.equal(r.ready,true);
 assert.equal(r.real_order_created,false);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.automatic_order_sync,false);
 assert.equal(r.live_ordercreate_compatibility_verified,false);
});
test('V86 production or unconfirmed shop blocks',()=>{
 for(const s of [{...shop,dedicated_test_shop:false},
  {...shop,domain:'merchant.example.com'},null]){
  const r=assess({shop:s});
  assert.equal(r.ready,false);
  assert.equal(r.order_creation_allowed,false);
 }
});
test('V86 paid status, Whop SALE, personal details or multiple products block',()=>{
 const invalid=[
  {...payload,test:false},
  {...payload,financialStatus:'PAID'},
  {...payload,transactions:[{gateway:'Whop',kind:'SALE'}]},
  {...payload,shippingAddress:{city:'Test'}},
  {...payload,email:'test@example.invalid'},
  {...payload,lineItems:[{quantity:2}]},
  {...payload,lineItems:[{quantity:1},{quantity:1}]}
 ];
 for(const p of invalid){
  const r=assess({payload:p});
  assert.equal(r.ready,false);
  assert.equal(r.order_creation_allowed,false);
 }
});
test('V86 missing schema evidence blocks',()=>{
 for(const s of [null,{...schema,ok:false},
  {...schema,scopes:{read_orders:true,write_orders:false}}]){
  const r=assess({schemaEvidence:s});
  assert.equal(r.ready,false);
  assert.equal(r.order_creation_allowed,false);
 }
});
