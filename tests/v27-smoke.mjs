import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {Script} from 'node:vm';
import worker from '../worker.js';
import {credentialWriteReady,updateCredential} from '../v27-secrets.js';
import {enhanceAdminHtml} from '../admin-v27.js';
import {V26_CLIENT_SCRIPT} from '../v26-client.js';
globalThis.crypto??=webcrypto;
const store={name:'One',domain:'test-store.myshopify.com',client_id:'client123',client_secret:'secret123',whop_profile:'whop_01',enabled:true};
const whop={name:'A',account_id:'biz_Test123',product_id:'prod_Test123',api_key:'apiKey123',webhook_secret:'webhook123',enabled:true};
const admin='correct-admin-token-is-very-long-123456';
const env={
  SHOPIFY_STORES:JSON.stringify({store_01:store}),
  WHOP_ACCOUNTS:JSON.stringify({whop_01:whop}),
  ADMIN_TOKEN:admin
};
const parsedScript=V26_CLIENT_SCRIPT.replace(/^<script>/,'').replace(/<\/script>$/,'');
new Script(parsedScript,{filename:'checkout-client-v27.js'});
const page=enhanceAdminHtml('<html><head></head><body><main><section id="accounts" hidden></section></main></body></html>');
assert.match(page,/v27-auth-section/);
assert.match(page,/精简管理/);
assert.match(page,/Cloudflare 安全密钥管理/);
assert.equal(page.includes('apiKey123'),false);
const denied=await worker.fetch(new Request('https://worker.test/admin/credentials/status'),env);
assert.equal(denied.status,401);
const read=await worker.fetch(new Request('https://worker.test/admin/credentials/status',{
  headers:{Authorization:'Bearer '+admin}
}),env);
assert.equal(read.status,200);
const status=await read.json();
assert.equal(status.write_enabled,false);
assert.equal(status.credential_values_exposed,false);
const panel=await worker.fetch(new Request('https://worker.test/dashboard'),env);
assert.equal(panel.status,200);
const html=await panel.text();
assert.match(html,/container\.id='v27secrets'/);
assert.match(html,/id=\\"v27logout\\"|id="v27logout"/);
const professional=await (await worker.fetch(new Request('https://worker.test/manager'),env)).text();
assert.match(professional,/专业调试/);
assert.equal(credentialWriteReady(env),false);
const secure={...env,
  CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),
  CLOUDFLARE_MANAGEMENT_TOKEN:'secure-cloudflare-writer-token-1234567890'};
assert.equal(credentialWriteReady(secure),true);
let request;
const mock=async (url,options)=>{
  request={url,options};
  if(options.method==='GET')return Response.json({success:true,result:{bindings:[
    {name:'SHOPIFY_STORES',type:'plain_text',text:secure.SHOPIFY_STORES},
    {name:'WHOP_ACCOUNTS',type:'secret_text'},
    {name:'ADMIN_TOKEN',type:'secret_text'}
  ]}});
  return Response.json({success:true,result:{id:'new'}});
};
const correct=await updateCredential(secure,{
  kind:'shopify',id:'store_01',confirm:'store_01',
  patch:{whop_embed_test_enabled:true}
},mock);
assert.equal(correct.status,200);
assert.deepEqual(correct.result.fields_updated,['whop_embed_test_enabled']);
assert.equal(request.options.method,'PATCH');
assert.match(request.url,/\/workers\/scripts\/whop-to-shopify\/settings$/);
assert.equal(request.options.headers.Authorization,'Bearer '+secure.CLOUDFLARE_MANAGEMENT_TOKEN);
const sent=JSON.parse(await request.options.body.get('settings').text());
assert.equal(sent.bindings.length,3);
const plain=sent.bindings.find(x=>x.name==='SHOPIFY_STORES');
assert.equal(plain.type,'plain_text');
assert.equal(JSON.parse(plain.text).store_01.client_secret,'secret123');
assert.equal(JSON.parse(plain.text).store_01.whop_embed_test_enabled,true);
assert.equal(sent.bindings.find(x=>x.name==='WHOP_ACCOUNTS').type,'inherit');
assert.doesNotMatch(JSON.stringify(correct),/secret123|secure-cloudflare-writer-token/);
const bad=await updateCredential(secure,{kind:'whop',id:'whop_01',confirm:'wrong',patch:{api_key:'whatever'}},mock);
assert.equal(bad.status,400);
const noBinding=await updateCredential(secure,{kind:'shopify',id:'store_01',confirm:'store_01',patch:{whop_profile:'whop_MISSING'}},mock);
assert.equal(noBinding.status,400);
const forbidden=await worker.fetch(new Request('https://worker.test/admin/credentials/upsert',{
  method:'POST',headers:{Authorization:'Bearer bad','Content-Type':'application/json'},
  body:JSON.stringify({kind:'shopify',id:'store_01',confirm:'store_01',patch:{enabled:true}})
}),secure);
assert.equal(forbidden.status,401);
// Signed ZIP endpoint returns a city/state suggestion without sending street address.
const params=new URLSearchParams({shop:store.domain,timestamp:String(Math.floor(Date.now()/1000)),path_prefix:'/a/checkouts',zip:'97301'});
const message=[...params].map(([k,v])=>k+'='+v).sort().join('');
const hmac=await crypto.subtle.importKey('raw',new TextEncoder().encode(store.client_secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
params.set('signature',Buffer.from(await crypto.subtle.sign('HMAC',hmac,new TextEncoder().encode(message))).toString('hex'));
const originalFetch=globalThis.fetch;
let upstreamUrl='';
globalThis.fetch=async(url)=>{
  upstreamUrl=String(url);
  return Response.json({places:[{'place name':'Salem','state abbreviation':'OR'}]});
};
const zip=await worker.fetch(new Request('https://worker.test/proxy/zip?'+params.toString()),env);
assert.equal(zip.status,200);
const zipData=await zip.json();
assert.equal(zipData.city,'Salem');
assert.equal(zipData.state,'OR');
assert.equal(zipData.street_verified,false);
assert.equal(upstreamUrl,'https://api.zippopotam.us/us/97301');
const invalidZip=await worker.fetch(new Request('https://worker.test/proxy/zip?'+params.toString().replace('zip=97301','zip=99999')),env);
assert.equal(invalidZip.status,401);
globalThis.fetch=originalFetch;
const whopPlanEnv={...env,SHOPIFY_STORES:JSON.stringify({store_01:{
  ...store,whop_embed_test_enabled:true,whop_embed_test_plan_id:'plan_Test123'}})};
globalThis.fetch=async(url,options)=>{
  assert.equal(String(url),'https://api.whop.com/api/v1/variants/plan_Test123');
  assert.equal(options.headers.Authorization,'Bearer apiKey123');
  return Response.json({id:'plan_Test123',account:{id:'biz_Test123'},product:{id:'prod_Test123'},
    billing_type:'one_time',currency:'usd',initial_price:59.98});
};
const checked=await worker.fetch(new Request('https://worker.test/admin/whop-plan-check?id=store_01',{
  headers:{Authorization:'Bearer '+admin}
}),whopPlanEnv);
assert.equal(checked.status,200);
const checkResult=await checked.json();
assert.equal(checkResult.account_match,true);
assert.equal(checkResult.product_match,true);
assert.equal(checkResult.can_quote_payment,true);
assert.equal(checkResult.test_enabled,true);
assert.doesNotMatch(JSON.stringify(checkResult),/apiKey123|client123/);
globalThis.fetch=originalFetch;
console.log('PASS: admin mode UI, login hiding selectors, safe masked config, optional Cloudflare encrypted write, validation');
