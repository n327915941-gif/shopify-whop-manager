import assert from 'node:assert/strict';
import {createProductionPaymentFromToken,createSandboxPaymentFromToken} from '../sandbox-payment-element-charge.js';
import {createProductionShopifyOrder,createSandboxShopifyTestOrder} from '../sandbox-shopify-order-execute.js';
const args={env:{WHOP_SANDBOX_ORDER_WRITE_ENABLED:'true',WHOP_PRODUCTION_ORDER_WRITE_ENABLED:'true'},storeId:'store_fixture',store:{enabled:true,whop_profile:'fixture',whop_embed_test_enabled:true,whop_sandbox_order_write_enabled:true,production_checkout_enabled:true},profile:{enabled:true,sandbox:false,account_id:'biz_Fixture',product_id:'prod_Fixture'},intentId:'ci_'+'a'.repeat(56),paymentId:'pay_Fixture',confirmationToken:'ctok_Fixture'};
let calls=0;
const network=async()=>{calls++;throw Error('Network must not be called');};
for(const fn of [createProductionPaymentFromToken,createProductionShopifyOrder]){
 for(const profile of [args.profile,{...args.profile,sandbox:true},{...args.profile,sandbox:undefined}]){
  const result=await fn({...args,profile},network);
  assert.equal(result.ok,false);
  assert.equal(result.reason,'AUTHORIZED_PRODUCTION_RELEASE_REQUIRED');
  assert.equal(result.shopify_order_created,false);
  assert.equal(result.sandbox,false);
 }
}
for(const fn of [createSandboxPaymentFromToken,createSandboxShopifyTestOrder]){
 const result=await fn(args,network);
 assert.equal(result.ok,false);
 assert.equal(result.shopify_order_created,false);
}
assert.equal(calls,0);
console.log('PASS shared executors retain production release gate and block cross-mode network calls');
