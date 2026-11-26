import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createStandaloneHandler} from '../sandbox/shopify-encrypted-snapshot-test-worker.js';
const domain='staging-shop.myshopify.com',token='v53-isolated-test-token-12345678901234567890';
const env={SHOPIFY_TEST_DOMAIN:domain,
 SHOPIFY_TEST_CLIENT_ID:'test-app-id',SHOPIFY_TEST_CLIENT_SECRET:'test-app-secret',
 SHOPIFY_TEST_ADMIN_TOKEN:token,SHOPIFY_TEST_ALLOW_WRITE:'true'};
const request=(path,body,secret=token)=>new Request('https://isolated.example.workers.dev'+path,{
 method:'POST',headers:{'Content-Type':'application/json',
  ...(secret?{Authorization:'Bearer '+secret}:{})},body:JSON.stringify(body)});
function shopMock({deleteError=false,readError=false}={}){
 const calls=[],stored=new Map();
 let probeOwner='gid://shopify/Shop/12345';
 const mock=async (url,options)=>{
  calls.push({url,options});
  if(url.includes('api.whop.com'))throw Error('Unexpected Whop call!');
  if(url.endsWith('/admin/oauth/access_token'))
   return {ok:true,json:async()=>({access_token:'test-shopify-admin-access-token'})};
  const payload=JSON.parse(options.body),query=payload.query;
  if(query==='query{shop{id}}')
   return {ok:true,json:async()=>({data:{shop:{id:probeOwner}}})};
  if(query.includes('metafieldsSet')){
   const entry=payload.variables.m[0];
   assert.equal(entry.compareDigest,null);
   assert.equal(entry.namespace,'whop_checkout');
   assert.equal(entry.type,'multi_line_text_field');
   assert.ok(!entry.value.includes('synthetic@example.invalid'));
   assert.ok(!entry.value.includes('100 Example Test Road'));
   stored.set(entry.key,entry.value);
   return {ok:true,json:async()=>({data:{
    metafieldsSet:{metafields:[{compareDigest:'new-digest'}],userErrors:[]}
   }})};
  }
  if(query.includes('metafield(namespace:"whop_checkout"')){
   if(readError)return {ok:false,status:403};
   const value=stored.get(payload.variables.key);
   return {ok:true,json:async()=>({data:{shop:{
    id:probeOwner,metafield:value?{value,compareDigest:'latest-digest'}:null
   }}})};
  }
  if(query.includes('metafieldsDelete')){
   assert.equal(payload.variables.m[0].namespace,'whop_checkout');
   const key=payload.variables.m[0].key;
   if(!deleteError)stored.delete(key);
   return {ok:true,json:async()=>({data:{metafieldsDelete:{
    deletedMetafields:deleteError?[]:[{key,namespace:'whop_checkout',ownerId:probeOwner}],
    userErrors:deleteError?[{field:['metafields'],message:'Permission denied'}]:[]
   }}})};
  }
  throw Error('Unexpected Shopify API '+query);
 };
 return {mock,calls,stored};
}
test('V53 health reports version, no payment or auto order support',async()=>{
 const r=await createStandaloneHandler(new Request('https://isolated.example.workers.dev/health'),env);
 const data=await r.json();
 assert.equal(data.build,'v53-synthetic-encrypted-snapshot-test');
 assert.equal(data.no_whop_access,true);
 assert.equal(data.shopify_order_creation,false);
 assert.equal(data.database_required,false);
 assert.equal(JSON.stringify(data).includes(env.SHOPIFY_TEST_CLIENT_SECRET),false);
});
test('snapshot panel is functional JS and contains deliberate consent text',async()=>{
 const r=await createStandaloneHandler(new Request('https://isolated.example.workers.dev/snapshot-panel'),env);
 const html=await r.text();
 assert.equal(r.status,200);
 assert.match(html,/SHOPIFY_ENCRYPTED_SNAPSHOT_TEST/);
 assert.match(html,/虚构的邮箱/);
 assert.match(html,/加密快照/);
 const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
 assert.ok(script);assert.doesNotThrow(()=>new vm.Script(script));
});
test('no consent or disabled write flag reaches Shopify',async()=>{
 const m=shopMock();
 const r=await createStandaloneHandler(request('/snapshot-test',{confirm:'SHOPIFY_ENCRYPTED_SNAPSHOT_TEST'}),
  {...env,SHOPIFY_TEST_ALLOW_WRITE:'false'},m.mock);
 assert.equal(r.status,403);
 const wrong=await createStandaloneHandler(request('/snapshot-test',{confirm:'wrong'}),env,m.mock);
 assert.equal(wrong.status,403);
 const unauthorized=await createStandaloneHandler(request('/snapshot-test',{confirm:'SHOPIFY_ENCRYPTED_SNAPSHOT_TEST'},null),env,m.mock);
 assert.equal(unauthorized.status,401);
 assert.equal(m.calls.length,0);
});
test('synthetic Shopify native snapshot is encrypted, roundtrip verified, deleted and absence verified',async()=>{
 const m=shopMock();
 const r=await createStandaloneHandler(request('/snapshot-test',{confirm:'SHOPIFY_ENCRYPTED_SNAPSHOT_TEST'}),env,m.mock);
 assert.equal(r.status,200);
 const data=await r.json();
 assert.equal(data.ok,true);
 assert.equal(data.encrypted_cas_write_verified,true);
 assert.equal(data.encrypted_readback_verified,true);
 assert.equal(data.test_record_deleted,true);
 assert.equal(data.post_delete_absence_verified,true);
 assert.equal(data.manual_cleanup_review_required,false);
 assert.equal(data.whop_payment_attempted,false);
 assert.equal(data.shopify_order_created,false);
 assert.equal(m.stored.size,0);
 assert.equal(JSON.stringify(data).includes('synthetic@example.invalid'),false);
 assert.equal(JSON.stringify(data).includes('test-shopify-admin-access-token'),false);
 assert.equal(m.calls.some(x=>x.options?.body?.includes('orderCreate')),false);
});
test('delete refusal fails closed, reports a cleanable synthetic test key only',async()=>{
 const m=shopMock({deleteError:true});
 const r=await createStandaloneHandler(request('/snapshot-test',{confirm:'SHOPIFY_ENCRYPTED_SNAPSHOT_TEST'}),env,m.mock);
 const data=await r.json();
 assert.equal(data.ok,false);
 assert.equal(data.manual_cleanup_review_required,true);
 assert.match(data.synthetic_test_key,/^c_[0-9a-f]{62}$/);
 assert.equal(data.order_creation_allowed,false);
});
