import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import worker from '../worker.js';
import {enhanceAdminHtml} from '../admin-v27.js';
globalThis.crypto??=webcrypto;
const token='valid-admin-token-1234567890123456789012345678';
const store={name:'Store One',domain:'shopone.myshopify.com',
 client_id:'shopify-client-id-secret',client_secret:'shopify-merchant-secret',
 storefront_access_token:'private-storefront-key',
 whop_profile:'whop_01',enabled:true,whop_embed_test_enabled:true,
 whop_embed_test_plan_id:'plan_Example',variant_mapping:{plan_Example:'12345'}};
const whop={name:'Whop One',account_id:'biz_Example',
 product_id:'prod_Example',api_key:'whop-private-api-key',
 webhook_secret:'private-signing-key',enabled:true,sandbox:false};
const env={ADMIN_TOKEN:token,
 SHOPIFY_STORES:JSON.stringify({store_01:store}),
 WHOP_ACCOUNTS:JSON.stringify({whop_01:whop})};
const url='https://worker.test/admin/credentials/inventory';
const unauthorized=await worker.fetch(new Request(url),env);
assert.equal(unauthorized.status,401);
const get=async e=>{
 const r=await worker.fetch(new Request(url,{
  headers:{Authorization:'Bearer '+token}}),e);
 assert.equal(r.status,200);return r.json();
};
const x=await get(env);
assert.equal(x.credential_values_exposed,false);
assert.equal(x.stores[0].id,'store_01');
assert.equal(x.whops[0].id,'whop_01');
const state=x.stores[0].fields;
assert.equal(state.client_secret.configured,true);
assert.equal(state.client_secret.fingerprint.length,10);
assert.equal(state.storefront_access_token.configured,true);
assert.equal(state.whop_embed_test_plan_id.value,'plan_Example');
assert.equal(state.variant_mapping.count,1);
assert.equal(x.whops[0].fields.sandbox.value,false);
assert.equal(x.whops[0].fields.api_key.configured,true);
for(const secret of [
 'shopify-client-id-secret','shopify-merchant-secret',
 'private-storefront-key','whop-private-api-key','private-signing-key'
])assert.equal(JSON.stringify(x).includes(secret),false);
const same=await get(env);
assert.equal(same.stores[0].fields.client_secret.fingerprint,
 state.client_secret.fingerprint);
const changed=await get({...env,SHOPIFY_STORES:JSON.stringify({
 store_01:{...store,client_secret:'another-shopify-secret'}})});
assert.notEqual(changed.stores[0].fields.client_secret.fingerprint,
 state.client_secret.fingerprint);
const page=enhanceAdminHtml('<head></head><body><main><section id="accounts"></section></main></body>');
assert.match(page,/v101credentialRegistry/);
assert.match(page,/\/admin\/credentials\/inventory/);
assert.match(page,/更新此字段/);
assert.match(page,/账户/);
console.log('PASS: authenticated credential inventory, stable fingerprints and no plaintext secret disclosure');
