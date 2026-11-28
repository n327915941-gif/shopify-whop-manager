import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {updateCredential} from '../v27-secrets.js';
const worker=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const client=readFileSync(new URL('../v26-client.js',import.meta.url),'utf8');
const admin=readFileSync(new URL('../admin-v27.js',import.meta.url),'utf8');
assert.match(worker,/profile\.sandbox!==true/);
assert.match(worker,/sandbox-api\.whop\.com\/api\/v1\/variants/);
assert.match(worker,/whop_test_plan_id:null,whop_test_profile:null,\s*whop_test_environment:null,\s*whop_test_reason:'CHECKOUT_REQUIRES_EXACT_SAVED_INTENT',\s*whop_payment_ready:false/);
assert.match(client,/data-whop-checkout-environment','sandbox'/);
assert.match(client,/data\.whop_test_environment!=='sandbox'/);
assert.match(client,/Whop SDK script loaded\. Waiting for the provider checkout to become available; payment readiness is not yet confirmed\./);
assert.match(admin,/embed_test_plan_id','sandbox'/);
assert.match(admin,/v100sandboxLab/);
assert.match(admin,/#accounts>section#v100sandboxLab\{display:block!important\}/);
assert.match(admin,/创建 Shopify 测试订单/);
assert.match(admin,/\/admin\/external-import/);
assert.match(admin,/data\.sandbox_payment===true/);
assert.match(worker,/test:w\.sandbox===true,transactions/);
assert.match(worker,/shopify_test_order:w\.sandbox===true/);
const account={account_id:'biz_Test123',product_id:'prod_Test123',
 api_key:'sandbox-test-key',webhook_secret:'whsec',enabled:true};
const env={
 CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),
 CLOUDFLARE_MANAGEMENT_TOKEN:'x'.repeat(45),
 SHOPIFY_STORES:JSON.stringify({store_01:{domain:'sample.myshopify.com',
 client_id:'cid',client_secret:'secret',enabled:true,whop_profile:'whop_01'}}),
 WHOP_ACCOUNTS:JSON.stringify({whop_01:account})
};
const patch=x=>({kind:'whop',id:'whop_01',confirm:'whop_01',patch:x});
let called=0;
const mock=async()=>{called++;return Response.json({success:true})};
assert.equal((await updateCredential(env,patch({sandbox:true}),mock)).status,200);
assert.equal(called,1);
assert.equal((await updateCredential(env,patch({sandbox:'true'}),mock)).status,400);
assert.equal(called,1);
console.log('PASS: official Whop sandbox embed explicit; merchant flag is validated and safe');
