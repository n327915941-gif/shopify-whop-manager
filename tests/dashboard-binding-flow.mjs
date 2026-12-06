import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {Script} from 'node:vm';
import worker from '../worker.js';
import {enhanceAdminHtml} from '../admin-v27.js';
globalThis.crypto??=webcrypto;
const admin='verified-long-admin-secret-1234567890';
const env={
 ADMIN_TOKEN:admin,
 SHOPIFY_STORES:JSON.stringify({
  shop_a:{name:'Shop A',domain:'shop-a.myshopify.com',client_id:'clienta',
   client_secret:'shopify-private-a',whop_profile:'whop_1',enabled:true},
  shop_b:{name:'Shop B',domain:'shop-b.myshopify.com',client_id:'clientb',
   client_secret:'shopify-private-b',whop_profile:'whop_2',enabled:true}
 }),
 WHOP_ACCOUNTS:JSON.stringify({
  whop_1:{name:'Whop One',account_id:'biz_123456',product_id:'prod_123456',
   api_key:'whop-private-1',webhook_secret:'hook-private-1',enabled:true},
  whop_2:{name:'Whop Two',account_id:'biz_999999',product_id:'prod_999999',
   api_key:'whop-private-2',webhook_secret:'hook-private-2',enabled:true}
 })
};
const noAuth=await worker.fetch(new Request('https://worker.test/admin/config'),env);
assert.equal(noAuth.status,401);
const yesAuth=await worker.fetch(new Request('https://worker.test/admin/config',{
 headers:{Authorization:'Bearer '+admin}}),env);
assert.equal(yesAuth.status,200);
const config=await yesAuth.json();
assert.deepEqual(config.stores.map(x=>[x.id,x.whop_profile]),
 [['shop_a','whop_1'],['shop_b','whop_2']]);
assert.equal(config.whops.length,2);
assert.doesNotMatch(JSON.stringify(config),/shopify-private|whop-private|hook-private/);
const page=await (await worker.fetch(new Request('https://worker.test/dashboard'),env)).text();
assert.doesNotMatch(page,/v28associations|编辑该店铺绑定|刷新店铺与 Whop 关联/);
assert.match(page,/v110Associations/);
assert.match(page,/v110binding-controls/);
assert.match(page,/更换关联/);
assert.match(page,/关联账户检查/);
assert.match(page,/完整接入自检/);
assert.match(page,/admin\/config/);
assert.match(page,/shopify-whop-admin-session/);
assert.doesNotMatch(page,/shopify-private|whop-private/);
const extracted=page.match(/<script id="v27-admin">([\s\S]*?)<\/script>/);
assert.ok(extracted);
new Script(extracted[1],{filename:'dashboard-binding-enhancement.js'});
const professional=await (await worker.fetch(new Request('https://worker.test/manager'),env)).text();
assert.doesNotMatch(professional,/v28associations/);
assert.match(professional,/v110Associations/);
const restricted=await worker.fetch(new Request('https://worker.test/admin/credentials/status',{
 headers:{Authorization:'Bearer '+admin}}),env);
assert.equal((await restricted.json()).write_enabled,false);
console.log('PASS: selected multi-store Whop binding UI, protected data, no secret exposure, write gated');
