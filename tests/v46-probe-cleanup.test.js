import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createStandaloneHandler} from '../sandbox/shopify-storage-probe-worker.js';
const domain='test-only.myshopify.com',token='z'.repeat(48);
const env={SHOPIFY_TEST_DOMAIN:domain,SHOPIFY_TEST_CLIENT_ID:'test-client',
 SHOPIFY_TEST_CLIENT_SECRET:'test-secret',SHOPIFY_TEST_ADMIN_TOKEN:token,
 SHOPIFY_TEST_ALLOW_WRITE:'true'};
const oldKey='p_0123456789abcdef0123456789abcdef';
const oldVal='probe-v44-'+oldKey.slice(2);
function req(path,body,auth=token){
 return new Request('https://check.example.workers.dev'+path,{method:'POST',
  headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},
  body:JSON.stringify(body)});
}
const mock=({missing=false,cleanupError=false,foreign=false,paginated=false}={})=>{
 const calls=[];
 const fn=async(url,opts)=>{
  calls.push({url,opts});
  if(url.includes('oauth/access_token'))
   return {ok:true,json:async()=>({access_token:'test-admin-key'})};
  const data=JSON.parse(opts.body);
  if(data.query.includes('metafields(first:100')){
   const nodes=missing?[]:[{key:oldKey,value:foreign?'customer data':oldVal}];
   return {ok:true,json:async()=>({data:{shop:{
    id:'gid://shopify/Shop/123',
    metafields:{nodes,pageInfo:{hasNextPage:paginated}}
   }}})};
  }
  if(data.query.includes('metafieldsDelete')){
   assert.equal(data.variables.m[0].key,oldKey);
   assert.match(data.query,/userErrors\{field message\}/);
   assert.doesNotMatch(data.query,/userErrors\{code message\}/);
   return {ok:true,json:async()=>({data:{metafieldsDelete:{
    deletedMetafields:cleanupError?[]:[{key:oldKey,namespace:'whop_checkout_probe',
     ownerId:'gid://shopify/Shop/123'}],
    userErrors:cleanupError?[{field:['metafields'],message:'Error'}]:[]
   }}})};
  }
  throw Error('Unexpected upstream request '+url);
 };
 return {fn,calls};
};
test('V46 panel compiles and exposes safe listing and selected cleanup',async()=>{
 const r=await createStandaloneHandler(new Request('https://check.example.workers.dev/panel'),env);
 const html=await r.text();
 const js=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
 assert.ok(js);
 assert.doesNotThrow(()=>new vm.Script(js));
 assert.match(html,/查找历史临时测试记录/);
 assert.match(html,/仅清理指定历史测试记录/);
});
test('list historical probe keys only; no mutations',async()=>{
 const m=mock();
 const r=await createStandaloneHandler(req('/probe-leftovers',{}),env,m.fn);
 const j=await r.json();
 assert.equal(r.status,200);
 assert.equal(j.ok,true);
 assert.equal(j.read_only,true);
 assert.equal(j.leftover_count,1);
 assert.deepEqual(j.keys,[oldKey]);
 assert.equal(m.calls.length,2);
 assert.equal(m.calls.some(x=>x.opts.body?.includes('metafieldsDelete')),false);
});
test('listing requires admin token',async()=>{
 const m=mock();
 const r=await createStandaloneHandler(req('/probe-leftovers',{},null),env,m.fn);
 assert.equal(r.status,401);
 assert.equal(m.calls.length,0);
});
test('cleanup requires confirmed write opt-in',async()=>{
 const m=mock();
 const r=await createStandaloneHandler(req('/probe-leftovers',{delete_key:oldKey}),
 env,m.fn);
 assert.equal(r.status,403);
 assert.equal(m.calls.length,0);
 const other=await createStandaloneHandler(req('/probe-leftovers',{
  delete_key:oldKey,confirm:'SHOPIFY_METAFIELD_TEST_WRITE'
 }),{...env,SHOPIFY_TEST_ALLOW_WRITE:'false'},m.fn);
 assert.equal(other.status,403);
 assert.equal(m.calls.length,0);
});
test('explicit cleanup deletes exactly one old V44 probe, creates nothing',async()=>{
 const m=mock();
 const r=await createStandaloneHandler(req('/probe-leftovers',{
  delete_key:oldKey,confirm:'SHOPIFY_METAFIELD_TEST_WRITE'
 }),env,m.fn);
 const j=await r.json();
 assert.equal(j.deleted,true);assert.equal(j.ok,true);
 assert.equal(m.calls.length,3);
 assert.equal(m.calls.some(x=>x.opts.body?.includes('metafieldsSet')),false);
 assert.equal(m.calls.some(x=>x.opts.body?.includes('orderCreate')),false);
});
test('cleanup never deletes mismatching values or arbitrary business metafields',async()=>{
 const m=mock({foreign:true});
 const r=await createStandaloneHandler(req('/probe-leftovers',{
  delete_key:oldKey,confirm:'SHOPIFY_METAFIELD_TEST_WRITE'
 }),env,m.fn);
 const j=await r.json();
 assert.equal(j.ok,false);
 assert.equal(m.calls.length,2);
 assert.equal(m.calls.some(x=>x.opts.body?.includes('metafieldsDelete')),false);
});
test('cleanup fails closed when listing is paginated',async()=>{
 const m=mock({paginated:true});
 const r=await createStandaloneHandler(req('/probe-leftovers',{
  delete_key:oldKey,confirm:'SHOPIFY_METAFIELD_TEST_WRITE'
 }),env,m.fn);
 const j=await r.json();
 assert.equal(j.ok,false);
 assert.equal(j.reason,'probe_listing_incomplete_manual_review_required');
 assert.equal(m.calls.length,2);
});
test('cleanup reports Shopify delete rejection',async()=>{
 const m=mock({cleanupError:true});
 const r=await createStandaloneHandler(req('/probe-leftovers',{
  delete_key:oldKey,confirm:'SHOPIFY_METAFIELD_TEST_WRITE'
 }),env,m.fn);
 const j=await r.json();
 assert.equal(j.ok,false);
 assert.equal(j.deleted,false);
 assert.equal(j.manual_review_required,true);
});
