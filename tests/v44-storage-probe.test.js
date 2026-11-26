import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {v44ShopifyStorageProbe} from '../v44-shopify-storage-probe.js';
const store={enabled:true,domain:'test-example.myshopify.com',
 client_id:'client-secret-id',client_secret:'private-secret-value'};
function mock({createRejected=false,deleteRejected=false,shopID='gid://shopify/Shop/112233'}={}){
 const requests=[];
 let value='',key='';
 const fn=async(url,opts)=>{
  requests.push({url,body:opts.body,method:opts.method});
  if(url.endsWith('/admin/oauth/access_token'))
   return {ok:true,json:async()=>({access_token:'private-admin-token'})};
  const {query,variables={}}=JSON.parse(opts.body||'{}');
  if(query.includes('currentAppInstallation'))
   return {ok:true,json:async()=>({data:{shop:{id:shopID,currencyCode:'USD'},
    currentAppInstallation:{accessScopes:[{handle:'read_orders'},{handle:'write_orders'}]}}})};
  if(query.includes('metafieldsSet')){
   assert.equal(variables.m[0].compareDigest,null);
   assert.equal(variables.m[0].namespace,'whop_checkout_probe');
   value=variables.m[0].value;key=variables.m[0].key;
   assert.match(value,/^probe-v44-/);
   assert.match(key,/^p_[0-9a-f]{32}$/);
   return {ok:true,json:async()=>({data:{metafieldsSet:{
     metafields:createRejected?[]:[{compareDigest:'fixture-digest'}],
     userErrors:createRejected?[{code:'STALE_OBJECT'}]:[]
   }}})};
  }
  if(query.includes('metafield(namespace:"whop_checkout_probe"')){
   assert.equal(variables.key,key);
   return {ok:true,json:async()=>({data:{shop:{
    id:shopID,metafield:{value}}}})};
  }
  if(query.includes('metafieldsDelete')){
   assert.equal(variables.m[0].key,key);
   return {ok:true,json:async()=>({data:{metafieldsDelete:{
     deletedMetafields:deleteRejected?[]:[{
       key,namespace:'whop_checkout_probe',ownerId:shopID}],
     userErrors:deleteRejected?[{code:'ACCESS_DENIED'}]:[]
   }}})};
  }
  throw Error('Unexpected GraphQL request');
 };
 return {fn,requests};
}
test('default Shopify permission diagnostic is READ ONLY',async()=>{
 const m=mock(),r=await v44ShopifyStorageProbe({store,requestFetch:m.fn});
 assert.equal(r.connected,true);
 assert.equal(r.read_only,true);
 assert.equal(r.write_test_required,true);
 assert.equal(r.shop_metafield_write_verified,false);
 assert.equal(r.automatic_order_sync,false);
 assert.equal(m.requests.length,2);
 assert.equal(m.requests.some(x=>x.body?.includes('metafieldsSet')),false);
 assert.equal(JSON.stringify(r).includes('private-admin-token'),false);
});
test('explicit test uses only no-PII CAS write/read/delete in Shopify native metafield',async()=>{
 const m=mock(),r=await v44ShopifyStorageProbe({store,requestFetch:m.fn,runWriteTest:true});
 assert.equal(r.shop_metafield_write_verified,true);
 assert.equal(r.probe_created,true);
 assert.equal(r.probe_read_back,true);
 assert.equal(r.probe_deleted,true);
 assert.equal(r.probe_cleanup_needs_review,false);
 assert.equal(r.shopify_order_created,false);
 assert.equal(m.requests.length,5);
 assert.equal(m.requests.some(x=>x.body?.includes('orderCreate')),false);
 assert.equal(m.requests.some(x=>x.body?.includes('draftOrderCreate')),false);
 assert.equal(JSON.stringify(r).includes('private-secret-value'),false);
});
test('Shopify CAS rejection never reports successful permissions',async()=>{
 const m=mock({createRejected:true});
 const r=await v44ShopifyStorageProbe({store,requestFetch:m.fn,runWriteTest:true});
 assert.equal(r.shop_metafield_write_verified,false);
 assert.equal(r.probe_created,false);
 assert.equal(r.order_created,undefined);
});
test('failed deletion requires manual cleanup and cannot count as full success',async()=>{
 const m=mock({deleteRejected:true});
 const r=await v44ShopifyStorageProbe({store,requestFetch:m.fn,runWriteTest:true});
 assert.equal(r.shop_metafield_write_verified,false);
 assert.equal(r.probe_cleanup_needs_review,true);
 assert.ok(r.diagnostic_errors.includes('shopify_probe_cleanup_unconfirmed'));
});
test('invalid Shopify store config rejects before any network action',async()=>{
 const m=mock();const r=await v44ShopifyStorageProbe({
  store:{...store,domain:'evil.test'},requestFetch:m.fn,runWriteTest:true});
 assert.equal(r.connected,false);
 assert.equal(m.requests.length,0);
});
test('Worker route requires ADMIN_TOKEN, explicit feature flag and exact confirmation for writes',()=>{
 const worker=fs.readFileSync(new URL('../worker.js',import.meta.url),'utf8');
 assert.ok(worker.includes("import {v44ShopifyStorageProbe}"));
 assert.ok(worker.includes("await authorized(req,env)"));
 assert.ok(worker.includes("'/admin/shopify-storage-readiness'"));
 assert.ok(worker.includes("env.WHOP_SHOPIFY_PERMISSION_PROBE!=='true'"));
 assert.ok(worker.includes("body.confirm!=='SHOPIFY_METAFIELD_TEST_WRITE'"));
});
