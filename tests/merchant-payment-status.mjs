import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import worker from '../worker.js';
globalThis.crypto??=webcrypto;
const secret='secret-test-value';
const env={
 ADMIN_TOKEN:'long-test-admin-token-123456789012345678901',
 SHOPIFY_STORES:JSON.stringify({
  store_01:{name:'Store One',domain:'storeone.myshopify.com',
   client_id:'idOne',client_secret:secret,whop_profile:'whop_01',
   enabled:true,whop_embed_test_enabled:true,
   whop_embed_test_plan_id:'plan_TestOne'}
 }),
 WHOP_ACCOUNTS:JSON.stringify({
  whop_01:{name:'Whop One',account_id:'biz_TestOne',
   product_id:'prod_TestOne',api_key:'whopApiKey',
   webhook_secret:'whopWebhookSecret',enabled:true}
 })
};
const target='https://worker.test/admin/payment-sync/status';
let r=await worker.fetch(new Request(target),env);
assert.equal(r.status,401);
r=await worker.fetch(new Request(target,{headers:{
 Authorization:'Bearer '+env.ADMIN_TOKEN}}),env);
assert.equal(r.status,200);
const body=await r.json();
assert.equal(body.read_only,true);
assert.equal(body.stores.length,1);
assert.equal(body.stores[0].whop_embed_plan_bound,true);
assert.equal(body.stores[0].webhook_order_sync_armed,false);
assert.equal(body.stores[0].paid_order_write_test_verified,false);
assert.equal(body.credentials_exposed,false);
assert.doesNotMatch(JSON.stringify(body),
 /secret-test-value|whopApiKey|whopWebhookSecret/);
console.log('PASS: authenticated merchant sync status; no secrets or false paid readiness');
