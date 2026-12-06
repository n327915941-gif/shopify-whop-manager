import assert from 'node:assert/strict';
import {updateCredential} from '../v27-secrets.js';
import {enhanceAdminHtml} from '../admin-v27.js';
const secret='testShopSecret',api='testWhopSecret';
const shop={domain:'sample.myshopify.com',client_id:'testClient',
 client_secret:secret,enabled:true,whop_profile:'whop_01',
 whop_embed_test_plan_id:'plan_Tester001'};
const whop={enabled:true,account_id:'biz_Test001',
 product_id:'prod_Test001',api_key:api,webhook_secret:'webhook_test'};
const env={CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),
 CLOUDFLARE_MANAGEMENT_TOKEN:'test-long-cloudflare-management-token-123456789',
 SHOPIFY_STORES:JSON.stringify({store_01:shop}),
 WHOP_ACCOUNTS:JSON.stringify({whop_01:whop})};
let calls=[];
const mockFor=source=>async(url,options)=>{
 if(options.method==='GET')return Response.json({success:true,result:{bindings:[
  {name:'SHOPIFY_STORES',type:'plain_text',text:source.SHOPIFY_STORES},
  {name:'WHOP_ACCOUNTS',type:'secret_text'},
  {name:'ADMIN_TOKEN',type:'secret_text'}
 ]}});
 const payload=JSON.parse(await options.body.get('settings').text());
 const bindings=payload.bindings;
 assert.equal(bindings.find(b=>b.name==='WHOP_ACCOUNTS').type,'inherit');
 calls.push({text:bindings.find(b=>b.name==='SHOPIFY_STORES').text});
 return Response.json({success:true,result:{id:'updated'}});
};
const mock=mockFor(env);
const request=patch=>({kind:'shopify',id:'store_01',confirm:'store_01',patch});
let result=await updateCredential(env,request({
 enable_webhook_order_sync:true}),mock);
assert.equal(result.status,200);
assert.deepEqual(result.result.fields_updated,['enable_webhook_order_sync']);
assert.equal(JSON.parse(calls[0].text).store_01.enable_webhook_order_sync,true);
assert.equal(JSON.parse(calls[0].text).store_01.client_secret,secret);
assert.equal(JSON.stringify(result).includes(secret),false);
result=await updateCredential(env,request({enable_order_import:true}),mock);
assert.equal(result.status,200);
assert.deepEqual(result.result.fields_updated,['enable_order_import']);
const previous=calls.length;
result=await updateCredential(env,request({enable_order_import:'true'}),mock);
assert.equal(result.status,400);assert.equal(calls.length,previous);
result=await updateCredential(env,request({enable_webhook_order_sync:true}),mock);
assert.equal(result.status,200);
const missingPlan={...env,SHOPIFY_STORES:JSON.stringify({store_01:{
 ...shop,whop_embed_test_plan_id:''}})};
result=await updateCredential(missingPlan,request({
 enable_webhook_order_sync:true}),mock);
assert.equal(result.status,400);
assert.equal(result.result.reason,'SYNC_PLAN_OR_PRODUCTION_RELEASE_REQUIRED');
// The explicit released production intent path does not need a legacy fixed Plan.
const productionProfile={...whop,sandbox:false};
const dynamicEnv={...missingPlan,
 WHOP_ACCOUNTS:JSON.stringify({whop_01:productionProfile}),
 WHOP_PRODUCTION_ORDER_WRITE_ENABLED:'true',
 WHOP_PRODUCTION_RELEASE:JSON.stringify({enabled:true,shop:shop.domain,profile:shop.whop_profile,
  account_id:productionProfile.account_id,product_id:productionProfile.product_id,approval_reference:'fixture-only'}),
 WHOP_ORDER_QUEUE:{send(){throw Error('configuration save must never enqueue');}}};
// A stale Cloudflare snapshot must still reject the mutation.
const beforeStale=calls.length;
result=await updateCredential(dynamicEnv,request({enable_webhook_order_sync:true}),mock);
assert.equal(result.status,409);assert.equal(calls.length,beforeStale);
// Use the actual matching snapshot for the positive regression.
result=await updateCredential(dynamicEnv,request({enable_webhook_order_sync:true}),mockFor(dynamicEnv));
assert.equal(result.status,200);
const dynamicSaved=JSON.parse(calls.at(-1).text).store_01;
assert.equal(dynamicSaved.enable_webhook_order_sync,true);
assert.equal(dynamicSaved.whop_embed_test_plan_id,'');
assert.equal(dynamicSaved.client_secret,secret);
assert.equal(dynamicSaved.enable_order_import,undefined);
for(const invalid of [
 {...dynamicEnv,WHOP_PRODUCTION_ORDER_WRITE_ENABLED:'false'},
 {...dynamicEnv,WHOP_ORDER_QUEUE:undefined},
 {...dynamicEnv,WHOP_ACCOUNTS:JSON.stringify({whop_01:{...productionProfile,sandbox:true}})},
 {...dynamicEnv,WHOP_ACCOUNTS:JSON.stringify({whop_01:{...productionProfile,product_id:'prod_Other'}})}
]){
 const count=calls.length;
 result=await updateCredential(invalid,request({enable_webhook_order_sync:true}),mock);
 assert.equal(result.status,400);assert.equal(calls.length,count);
}
const html=enhanceAdminHtml('<head></head><body><main><section id="accounts"></section></main></body>');
assert.match(html,/enable_webhook_order_sync/);
assert.match(html,/enable_order_import/);
assert.match(html,/retiredShopEditorFields=new Set\(\['whop_embed_test_enabled','whop_embed_test_plan_id'\]\)/);
assert.match(html,/if\(kind==='shopify'&&retiredShopEditorFields\.has\(field\)\)continue/);
assert.match(html,/accountBooleanFields\.has\(field\)\?accountBooleanSwitch/);
assert.match(html,/data-account-boolean-switch/);
assert.match(html,/setAttribute\('role','switch'\)/);
assert.match(html,/paint\(state\.value\);status\.textContent='保存失败/);
assert.match(html,/Shopify 部署 Access Token/);
assert.match(html,/Storefront API 访问令牌/);

assert.doesNotMatch(html,/testShopSecret|testWhopSecret/);
console.log('PASS: boolean config and secure paid-sync toggles, rejecting missing plan and nonboolean');

// Exercise release isolation in the existing pull-request workflow.
await import('./production-release-control.mjs');

// The release regression above also exercises distinct merchant/product pairings.

// Exercise integrated Storefront discovery in the paid-sync regression workflow too.
await import('./shopify-store-discovery.mjs');
