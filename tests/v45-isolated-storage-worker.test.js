import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createStandaloneHandler} from '../sandbox/shopify-storage-probe-worker.js';
const domain='test-only.myshopify.com';
const token='z'.repeat(48);
const env={SHOPIFY_TEST_DOMAIN:domain,SHOPIFY_TEST_CLIENT_ID:'test-only-client-id',
 SHOPIFY_TEST_CLIENT_SECRET:'test-only-client-secret',
 SHOPIFY_TEST_ADMIN_TOKEN:token,SHOPIFY_TEST_ALLOW_WRITE:'false'};
const request=(path,body,auth=token)=>new Request('https://storage-check.example.workers.dev'+path,
 {method:'POST',headers:{'Content-Type':'application/json',
  ...(auth?{Authorization:'Bearer '+auth}:{})},body:JSON.stringify(body)});
function mock(){
 const calls=[];
 let record=null;
 const fn=async(url,opts)=>{
  calls.push({url,opts});
  if(url.endsWith('/admin/oauth/access_token'))
   return {ok:true,json:async()=>({access_token:'hidden-access-token'})};
  const {query,variables={}}=JSON.parse(opts.body);
  if(query.includes('currentAppInstallation'))
   return {ok:true,json:async()=>({data:{shop:{id:'gid://shopify/Shop/22',currencyCode:'USD'},
    currentAppInstallation:{accessScopes:[{handle:'read_orders'}]}}})};
  if(query.includes('metafieldsSet')){
   record=variables.m[0];
   assert.equal(record.compareDigest,null);
   assert.equal(record.namespace,'whop_checkout_probe');
   return {ok:true,json:async()=>({data:{metafieldsSet:{
    metafields:[{compareDigest:'test-digest'}],userErrors:[]}}})};
  }
  if(query.includes('metafield(namespace:"whop_checkout_probe"'))
   return {ok:true,json:async()=>({data:{shop:{id:'gid://shopify/Shop/22',
    metafield:{value:record.value}}}})};
  if(query.includes('metafieldsDelete'))
   return {ok:true,json:async()=>({data:{metafieldsDelete:{
    deletedMetafields:[{key:record.key,namespace:record.namespace,
      ownerId:'gid://shopify/Shop/22'}],userErrors:[]}}})};
  throw Error('Unexpected upstream request '+url);
 };
 return {fn,calls};
}
test('public health discloses no secrets',async()=>{
 const r=await createStandaloneHandler(new Request('https://test.dev/health'),env);
 assert.equal(r.status,200);
 const data=await r.json();
 assert.equal(data.configured,true);
 assert.equal(data.no_whop_access,true);
 assert.equal(data.write_probe_enabled,false);
 assert.equal(data.database_required,false);
 assert.equal(data.shopify_order_creation,false);
 const out=JSON.stringify(data);
 assert.equal(out.includes(env.SHOPIFY_TEST_CLIENT_SECRET),false);
 assert.equal(out.includes(token),false);
});
test('public panel displays a no-payment read-only-first UI and compiles JS',async()=>{
 const r=await createStandaloneHandler(new Request('https://test.dev/panel'),env);
 const html=await r.text();
 assert.equal(r.status,200);
 assert.match(html,/Shopify 存储权限/);
 assert.match(html,/只读检查 Shopify/);
 assert.match(html,/SHOPIFY_METAFIELD_TEST_WRITE/);
 assert.match(html,/SHOPIFY_TEST_ADMIN_TOKEN/);
 assert.match(html,/不会调用 Whop/);
 assert.equal(html.includes(token),false);
 assert.equal(html.includes(env.SHOPIFY_TEST_CLIENT_SECRET),false);
 const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
 assert.ok(script);assert.doesNotThrow(()=>new vm.Script(script));
 assert.match(r.headers.get('Content-Security-Policy'),/connect-src 'self'/);
});
test('unauthorized request triggers no Shopify call',async()=>{
 const m=mock();
 const r=await createStandaloneHandler(request('/inspect',{write_test:false},null),env,m.fn);
 assert.equal(r.status,401);assert.equal(m.calls.length,0);
});
test('authenticated default read-only uses Shopify OAuth and query only',async()=>{
 const m=mock();
 const r=await createStandaloneHandler(request('/inspect',{write_test:false}),env,m.fn);
 assert.equal(r.status,200);
 const data=await r.json();
 assert.equal(data.read_only,true);
 assert.equal(data.connected,true);
 assert.equal(data.shop_metafield_write_verified,false);
 assert.equal(data.automatic_order_sync,false);
 assert.equal(m.calls.length,2);
});
test('write test is disabled unless both Cloudflare flag and confirmation are set',async()=>{
 const m=mock();
 const r=await createStandaloneHandler(request('/inspect',{
  write_test:true,confirm:'SHOPIFY_METAFIELD_TEST_WRITE'}),env,m.fn);
 assert.equal(r.status,403);assert.equal(m.calls.length,0);
 const r2=await createStandaloneHandler(request('/inspect',{write_test:true}),
 {...env,SHOPIFY_TEST_ALLOW_WRITE:'true'},m.fn);
 assert.equal(r2.status,403);assert.equal(m.calls.length,0);
});
test('explicit Shopify CAS probe creates/read/deletes no-PII marker without orders',async()=>{
 const m=mock();
 const r=await createStandaloneHandler(request('/inspect',{
  write_test:true,confirm:'SHOPIFY_METAFIELD_TEST_WRITE'
 }),{...env,SHOPIFY_TEST_ALLOW_WRITE:'true'},m.fn);
 assert.equal(r.status,200);
 const data=await r.json();
 assert.equal(data.shop_metafield_write_verified,true);
 assert.equal(data.probe_deleted,true);
 assert.equal(data.shopify_order_created,false);
 assert.equal(m.calls.length,5);
 for(const c of m.calls)
  assert.equal(c.opts.body?.includes('orderCreate'),false);
});
