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
// Legacy sandbox runtime remains covered; production manager no longer exposes sandbox controls.
assert.match(admin,/whop:\['name','note','account_id','product_id','api_key','webhook_secret'\]/);
assert.match(admin,/if\(kind==='whop'&&\['sandbox','embed_test_plan_id','template_product_id','template_plan_id'\]\.includes\(field\)\)continue;/);
assert.match(admin,/patch\.sandbox=false;/);
assert.match(admin,/accountBooleanFields=new Set\(\['enabled','use_billing_as_shipping','enable_order_import','enable_webhook_order_sync','sandbox','official_payment_element'\]\)/);
assert.match(admin,/accountBooleanFields\.has\(field\)\?accountBooleanSwitch/);
// Offline provider/runtime regressions remain, but the merchant-facing test lab is retired.
assert.doesNotMatch(admin,/v100sandboxLab|创建 Shopify 测试订单|loadSandboxStores/);
assert.doesNotMatch(admin,/id="v100create"|id="v118intent"/);
assert.match(admin,/v165productionRecovery/);
assert.match(admin,/\/admin\/production-order-recovery/);
assert.match(admin,/loadProductionRecoveryStores/);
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
