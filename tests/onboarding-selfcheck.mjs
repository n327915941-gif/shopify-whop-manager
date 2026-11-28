import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import worker from '../worker.js';
globalThis.crypto??=webcrypto;
const admin='onboarding-test-admin-token-1234567890';
const shop={domain:'test-store.myshopify.com',client_id:'fixture-client-id',client_secret:'fixture-client-secret',storefront_access_token:'fixture-storefront-token',whop_profile:'whop_01',enabled:false};
const whop={account_id:'biz_Test123',product_id:'prod_Test123',api_key:'fixture-api-key',webhook_secret:'fixture-webhook-secret',enabled:false,sandbox:true};
const env={ADMIN_TOKEN:admin,SHOPIFY_STORES:JSON.stringify({store_01:shop}),WHOP_ACCOUNTS:JSON.stringify({whop_01:whop})};
const url='https://worker.test/admin/onboarding-selfcheck?id=store_01';
const orig=globalThis.fetch;
let calls=[],denied=false;
try{
 globalThis.fetch=async(input,opts={})=>{
   const u=String(input);calls.push(u);
   if(u.endsWith('/admin/oauth/access_token'))return Response.json({access_token:'fixture-admin-access'});
   if(u.includes('/admin/api/')){
     assert.match(JSON.parse(opts.body).query,/currentAppInstallation/);
     return Response.json({data:{shop:{myshopifyDomain:shop.domain},currentAppInstallation:{id:'gid://shopify/AppInstallation/1',accessScopes:['read_products','write_orders','write_draft_orders','write_app_proxy','read_themes'].map(handle=>({handle}))}}});
   }
   if(u.includes('/api/2026-10/graphql.json')){
     assert.match(JSON.parse(opts.body).query,/^query OnboardingStorefrontProbe/);
     return Response.json(denied?{errors:[{message:'denied'}]}:{data:{shop:{name:'Fixture'},products:{nodes:[]}}});
   }
   if(u.endsWith('/products/prod_Test123'))return Response.json({id:whop.product_id,account:{id:whop.account_id}});
   if(u.endsWith('/a/checkouts/proxy/diagnostic'))return Response.json({proxy_verified:false},{status:401});
   throw Error('Unexpected upstream request '+u);
 };
 const unauthorized=await worker.fetch(new Request(url),env);
 assert.equal(unauthorized.status,401);assert.equal(calls.length,0);
 const headers={Authorization:'Bearer '+admin};
 // Reach the actual POST handlers, not the global method guard. Invalid requests must not contact providers.
 for(const [path,body] of [['/admin/theme-compatibility?id=store_01',{confirm:false}],['/admin/onboarding-storefront-token',{store_id:'store_01',confirm:'wrong'}]]){
   const target='https://worker.test'+path;
   const options={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)};
   assert.equal((await worker.fetch(new Request(target,options),env)).status,401);
   const response=await worker.fetch(new Request(target,{...options,headers:{...options.headers,...headers}}),{...env,CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),CLOUDFLARE_MANAGEMENT_TOKEN:'fixture-management-token-'.repeat(2)});
   assert.equal(response.status,400);
 }
 assert.equal((await worker.fetch(new Request(url,{method:'POST',headers}),env)).status,405);
 assert.equal(calls.length,0);

 const missing=await worker.fetch(new Request(url.replace('store_01','missing'),{headers}),env);
 assert.equal(missing.status,404);assert.equal(calls.length,0);
 const check=async()=>{const res=await worker.fetch(new Request(url,{headers}),env);assert.equal(res.status,200);return res.json();};
 const result=await check(),status=Object.fromEntries(result.checks.map(x=>[x.key,x.state]));
 assert.equal(status.installation,'pass');assert.equal(status.scopes,'pass');assert.equal(status.storefront,'pass');
 assert.equal(status.proxy,'unknown');assert.equal(status.store_enabled,'pending');
 assert.deepEqual(Object.keys(status).sort(),['installation','proxy','scopes','store_enabled','storefront']);
 assert.ok(!calls.some(x=>x.includes('whop.com')),'Shopify self-check must not call Whop');
 const assocUrl=url.replace('/onboarding-selfcheck','/association-selfcheck');
 assert.equal((await worker.fetch(new Request(assocUrl),env)).status,401);
 const assocRes=await worker.fetch(new Request(assocUrl,{headers}),env);
 assert.equal(assocRes.status,200);
 const association=await assocRes.json(),aStatus=Object.fromEntries(association.checks.map(x=>[x.key,x.state]));
 assert.equal(aStatus.association,'pass');assert.equal(association.whop_id,'whop_01');assert.equal(aStatus.whop,'pass');
 assert.equal(aStatus.store_enabled,'pending');assert.equal(aStatus.whop_enabled,'pending');
 assert.equal(aStatus.environment,'pending');assert.equal(aStatus.queue,'pending');assert.equal(aStatus.webhook,'manual');
 assert.equal(aStatus.isolation,'manual');assert.equal(association.read_only,true);
 assert.equal(association.payment_attempted,false);assert.equal(association.order_created,false);
 for(const secret of [shop.client_secret,shop.storefront_access_token,whop.api_key,whop.webhook_secret])assert.ok(!JSON.stringify(association).includes(secret));
 assert.equal(result.read_only,true);assert.equal(result.payment_attempted,false);assert.equal(result.order_created,false);
 assert.ok(calls.some(x=>x.endsWith('/a/checkouts/proxy/diagnostic')));
 for(const secret of [shop.client_secret,shop.storefront_access_token,whop.api_key,whop.webhook_secret,'fixture-admin-access'])assert.ok(!JSON.stringify(result).includes(secret));
 denied=true;assert.equal((await check()).checks.find(x=>x.key==='storefront').state,'unknown');
 console.log('PASS onboarding self-check: authenticated, disabled store supported, no false completion, secrets redacted, read-only');
}finally{globalThis.fetch=orig;}
