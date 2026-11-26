import test from 'node:test';
import assert from 'node:assert/strict';
import {assessFutureProductionShop as assess} from '../sandbox/v88-future-production-shop-guard.js';
const base={domain:'jxm0cd-e8.myshopify.com',environment:'isolated_readonly'};
test('V88 scoped schema read only is allowed, never write',()=>{
 const r=assess({...base,operation:'SCHEMA_READ'});
 assert.equal(r.read_only_access_allowed,true);
 assert.equal(r.mutation_allowed,false);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.automatic_order_sync,false);
});
test('V88 order read is allowed, unsafe operations all denied',()=>{
 assert.equal(assess({...base,operation:'ORDER_READ'}).read_only_access_allowed,true);
 for(const operation of ['ORDER_CREATE','ORDER_MARK_PAID','METAFIELD_WRITE','WHOP_PAYMENT','ORDER_DELETE']){
  const r=assess({...base,operation});
  assert.equal(r.read_only_access_allowed,false);
  assert.equal(r.mutation_allowed,false);
 }
});
test('V88 matching shop and isolation required',()=>{
 for(const patch of [
  {domain:'other.myshopify.com'},
  {environment:'production'},
  {environment:null},
  {domain:null}
 ]){
  const r=assess({...base,operation:'SCHEMA_READ',...patch});
  assert.equal(r.read_only_access_allowed,false);
  assert.equal(r.order_creation_allowed,false);
 }
});
test('V88 shop test assertion is never write authorization',()=>{
 const r=assess({...base,operation:'ORDER_CREATE',explicitTestShopVerified:true});
 assert.equal(r.dedicated_test_shop_verified,true);
 assert.equal(r.mutation_allowed,false);
 assert.equal(r.order_creation_allowed,false);
});
