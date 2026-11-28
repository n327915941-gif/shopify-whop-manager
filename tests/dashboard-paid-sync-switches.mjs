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
const mock=async(url,options)=>{
 if(options.method==='GET')return Response.json({success:true,result:{bindings:[
  {name:'SHOPIFY_STORES',type:'plain_text',text:env.SHOPIFY_STORES},
  {name:'WHOP_ACCOUNTS',type:'secret_text'},
  {name:'ADMIN_TOKEN',type:'secret_text'}
 ]}});
 const payload=JSON.parse(await options.body.get('settings').text());
 const bindings=payload.bindings;
 assert.equal(bindings.find(b=>b.name==='WHOP_ACCOUNTS').type,'inherit');
 calls.push({text:bindings.find(b=>b.name==='SHOPIFY_STORES').text});
 return Response.json({success:true,result:{id:'updated'}});
};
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
const html=enhanceAdminHtml('<head></head><body><main><section id="accounts"></section></main></body>');
assert.match(html,/enable_webhook_order_sync/);
assert.match(html,/enable_order_import/);
assert.doesNotMatch(html,/testShopSecret|testWhopSecret/);
console.log('PASS: boolean config and secure paid-sync toggles, rejecting missing plan and nonboolean');

// Exercise release isolation in the existing pull-request workflow.
await import('./production-release-control.mjs');

// The release regression above also exercises distinct merchant/product pairings.

// Exercise integrated Storefront discovery in the paid-sync regression workflow too.
await import('./shopify-store-discovery.mjs');
