import test from 'node:test';
import assert from 'node:assert/strict';
import {
 v41SealSnapshot,v41UnsealSnapshot,v41SnapshotKey,
 v41WriteShopifySnapshot,v41ReadShopifySnapshot,v41DeleteShopifySnapshot
} from '../v41-shopify-snapshot.js';
const now=1800000000000,secret='v41-secret-12345678901234567890123456789012345';
const shopId='gid://shopify/Shop/123456789',shop='shop-example.myshopify.com';
const checkoutId='6e6b0e79-6b11-4716-9d81-fccde30ab7a9';
const snap=()=>({
 checkout_id:checkoutId,store_id:'store_01',issued_at:now,expires_at:now+900000,
 reference:'fake-signed-reference.for-test-only',
 cart:{items:[{variantId:'123',quantity:2}]},
 quote:{currency:'USD',total_cents:100,shipping_cents:0},
 form:{email:'myprivatebuyer@example.com',firstName:'Secret',lastName:'Buyer',
 address1:'123 Secret Lane',city:'San Francisco',provinceCode:'CA',zip:'94110',
 phone:'+15550000000'}
});
test('seal/read encrypted snapshot and prevent all PII at rest',async()=>{
 const record=await v41SealSnapshot({secret,shopId,snapshot:snap(),now});
 assert.equal(record.contains_plaintext_pii,false);
 assert.match(record.key,/^c_[0-9a-f]{62}$/);
 for(const pii of ['myprivatebuyer@example.com','123 Secret Lane','+15550000000'])
   assert.equal(record.value.includes(pii),false);
 const opened=await v41UnsealSnapshot({secret,shopId,checkoutId,
   record:record.value,now});
 assert.equal(opened.ok,true);
 assert.equal(opened.snapshot.form.email,'myprivatebuyer@example.com');
});
test('different IV gives different ciphertext for identical checkout',async()=>{
 const a=await v41SealSnapshot({secret,shopId,snapshot:snap(),now});
 const b=await v41SealSnapshot({secret,shopId,snapshot:snap(),now});
 assert.notEqual(a.value,b.value);
 assert.equal(a.key,b.key);
});
test('wrong key, wrong Shopify shop owner, wrong checkout ID and tampering fail',async()=>{
 const record=await v41SealSnapshot({secret,shopId,snapshot:snap(),now});
 const tampered=JSON.parse(record.value);
 tampered.ciphertext=tampered.ciphertext.replace(/.$/,x=>x==='A'?'B':'A');
 const cases=[
  {secret:'wrong-key-12345678901234567890123456',shopId,checkoutId,record:record.value},
  {secret,shopId:'gid://shopify/Shop/42',checkoutId,record:record.value},
  {secret,shopId,checkoutId:'19ee755d-d75b-4099-8a8e-413bf5dbde9b',record:record.value},
  {secret,shopId,checkoutId,record:JSON.stringify(tampered)}
 ];
 for(const c of cases)
  assert.equal((await v41UnsealSnapshot({...c,now})).ok,false);
});
test('expired snapshot cannot be read for fulfillment',async()=>{
 const record=await v41SealSnapshot({secret,shopId,snapshot:snap(),now});
 assert.equal((await v41UnsealSnapshot({secret,shopId,checkoutId,record:record.value,
   now:now+900001})).ok,false);
});
test('invalid cart, address, price and oversized snapshot all reject',async()=>{
 for(const edit of [
  x=>x.cart.items=[],
  x=>x.quote.total_cents=0,
  x=>x.quote.currency='EUR',
  x=>x.form.email=0,
  x=>x.form.address1='',
  x=>x.form.address2='A'.repeat(25000)
 ]){
  const x=snap();edit(x);
  await assert.rejects(v41SealSnapshot({secret,shopId,snapshot:x,now}));
 }
});
test('Shopify CAS snapshot creation uses compareDigest:null, never overwrites existing values',async()=>{
 const record=await v41SealSnapshot({secret,shopId,snapshot:snap(),now});
 let calls=0;
 const fetchImpl=async(url,opts)=>{
  calls++;
  assert.equal(url,'https://'+shop+'/admin/api/2026-10/graphql.json');
  const data=JSON.parse(opts.body);
  assert.equal(data.variables.m[0].compareDigest,null);
  assert.equal(data.variables.m[0].ownerId,shopId);
  assert.equal(data.variables.m[0].namespace,'whop_checkout');
  assert.equal(data.variables.m[0].type,'multi_line_text_field');
  return {ok:true,json:async()=>({data:{metafieldsSet:{
    metafields:[{compareDigest:'new-digest'}],userErrors:[]}}})};
 };
 const r=await v41WriteShopifySnapshot({shop,accessToken:'test-only-token',
   shopId,record,requestFetch:fetchImpl});
 assert.equal(r.written,true);
 assert.equal(calls,1);
});
test('Shopify duplicate CAS write rejection fails closed',async()=>{
 const record=await v41SealSnapshot({secret,shopId,snapshot:snap(),now});
 const r=await v41WriteShopifySnapshot({shop,accessToken:'token',shopId,record,
  requestFetch:async()=>({ok:true,json:async()=>({data:{metafieldsSet:{
   metafields:[],userErrors:[{code:'STALE_OBJECT',message:'Exists'}]}}})})});
 assert.equal(r.written,false);
 assert.equal(r.reason,'shopify_compare_digest_create_rejected');
});
test('Shopify read decrypts only a matching authenticated shop record',async()=>{
 const record=await v41SealSnapshot({secret,shopId,snapshot:snap(),now});
 const fetchImpl=async(url,opts)=>{
  const data=JSON.parse(opts.body);
  assert.equal(data.variables.key,record.key);
  return {ok:true,json:async()=>({data:{shop:{id:shopId,
    metafield:{value:record.value,compareDigest:'digest-abc'}}}})};
 };
 const out=await v41ReadShopifySnapshot({
  shop,accessToken:'token',shopId,checkoutId,secret,now,requestFetch:fetchImpl});
 assert.equal(out.ok,true);
 assert.equal(out.compare_digest,'digest-abc');
 assert.equal(out.snapshot.form.lastName,'Buyer');
});
test('delete is explicit and only removes the exact shop-owned snapshot key',async()=>{
 const expected=await v41SnapshotKey(checkoutId);
 const fetchImpl=async(_,opts)=>{
  const data=JSON.parse(opts.body);
  assert.match(data.query,/metafieldsDelete/);
  assert.equal(data.variables.m[0].namespace,'whop_checkout');
  assert.equal(data.variables.m[0].key,expected);
  assert.equal(data.variables.m[0].ownerId,shopId);
  return {ok:true,json:async()=>({data:{metafieldsDelete:{
   deletedMetafields:[{key:expected,namespace:'whop_checkout',ownerId:shopId}],
   userErrors:[]}}})};
 };
 const result=await v41DeleteShopifySnapshot({
  shop,accessToken:'token',shopId,checkoutId,requestFetch:fetchImpl});
 assert.equal(result.deleted,true);
});
