import test from 'node:test';
import assert from 'node:assert/strict';
import {v41SealSnapshot} from '../v41-shopify-snapshot.js';
import {v52CleanupVerifiedSnapshot} from '../v52-privacy-cleanup.js';
const secret='v52-test-encryption-secret-12345678901234567890';
const now=1800000000000,shopId='gid://shopify/Shop/123';
const checkoutId='6e6b0e79-6b11-4716-9d81-fccde30ab7a9';
const paymentId='pay_V52Test',orderId='gid://shopify/Order/9876';
async function fixture(){
 const snapshot={
  checkout_id:checkoutId,store_id:'store_01',issued_at:now,expires_at:now+900000,
  reference:'signed.shopify.checkout.reference.for-test',
  cart:{items:[{variantId:'100',quantity:1}]},
  quote:{total_cents:100,currency:'USD'},
  form:{email:'customer@private.invalid',lastName:'Customer',
    address1:'Private Street 100',city:'Boston',zip:'02110'}
 };
 const record=await v41SealSnapshot({secret,shopId,snapshot,now});
 const base={shop:'shop-test.myshopify.com',shopId,accessToken:'secret-shopify-token',
  secret,paymentId,checkoutId,now:now+950000};
 const state={v:51,state:'committed',payment_id:paymentId,
  checkout_id:checkoutId,reserved_at:0,shopify_order_id:orderId};
 let deleted=false;
 const flags={orderValid:true,committed:true,lookupFailed:false,deletedResponse:true,
  snapshotPresent:true};
 const calls=[];
 const graphql=async(query,variables)=>{
  calls.push({type:'graphql',query});
  if(query.includes('whop_sync",key:$key')){
   return {shop:{id:shopId,metafield:{value:JSON.stringify(flags.committed?state:
    {...state,state:'reserved',shopify_order_id:undefined}),compareDigest:'sha'}}};
  }
  if(query.includes('node(id:$id)')){
   if(flags.lookupFailed)throw Error('Shopify read failed');
   return {node:{id:orderId,displayFinancialStatus:flags.orderValid?'PAID':'PENDING',
    payment:{value:paymentId},checkout:{value:checkoutId}}};
  }
  throw Error('Unexpected Shopify GraphQL');
 };
 const requestFetch=async(_,opts)=>{
  const j=JSON.parse(opts.body);
  calls.push({type:'fetch',query:j.query});
  if(j.query.includes('metafield(namespace:"whop_checkout"')){
   return {ok:true,json:async()=>({data:{shop:{id:shopId,
     metafield:flags.snapshotPresent?{value:record.value,compareDigest:'a'}:null}}})};
  }
  if(j.query.includes('metafieldsDelete')){
   deleted=true;
   const items=flags.deletedResponse?[{key:record.key,
     namespace:'whop_checkout',ownerId:shopId}]:[];
   return {ok:true,json:async()=>({data:{metafieldsDelete:{
     deletedMetafields:items,userErrors:[]}}})};
  }
  throw Error('Unexpected fetch');
 };
 return {base,flags,calls,graphql,requestFetch,wasDeleted:()=>deleted};
}
test('cleans expired encrypted snapshot only with committed lock and independently verified paid order',async()=>{
 const f=await fixture();
 const out=await v52CleanupVerifiedSnapshot({...f.base,graphql:f.graphql,
  requestFetch:f.requestFetch});
 assert.equal(out.ok,true);assert.equal(out.deleted,true);
 assert.equal(out.customer_data_exposed,false);
 assert.equal(out.order_creation_allowed,false);
 assert.equal(f.wasDeleted(),true);
 const output=JSON.stringify(out);
 assert.equal(output.includes('customer@private.invalid'),false);
 assert.equal(output.includes('Private Street 100'),false);
});
test('refuses deletion if lock is still reserved',async()=>{
 const f=await fixture();f.flags.committed=false;
 const out=await v52CleanupVerifiedSnapshot({...f.base,
  graphql:f.graphql,requestFetch:f.requestFetch});
 assert.equal(out.ok,false);assert.equal(f.wasDeleted(),false);
 assert.equal(out.reason,'committed_payment_lock_not_verified');
});
test('refuses deletion if Shopify order is not paid',async()=>{
 const f=await fixture();f.flags.orderValid=false;
 const out=await v52CleanupVerifiedSnapshot({...f.base,
  graphql:f.graphql,requestFetch:f.requestFetch});
 assert.equal(out.ok,false);assert.equal(f.wasDeleted(),false);
 assert.equal(out.reason,'shopify_order_payment_checkout_evidence_mismatch');
});
test('refuses deletion if exact encrypted shop snapshot is missing',async()=>{
 const f=await fixture();f.flags.snapshotPresent=false;
 const out=await v52CleanupVerifiedSnapshot({...f.base,
  graphql:f.graphql,requestFetch:f.requestFetch});
 assert.equal(out.ok,false);assert.equal(f.wasDeleted(),false);
});
test('does not claim deletion success if Shopify omits deletedMetafields confirmation',async()=>{
 const f=await fixture();f.flags.deletedResponse=false;
 const out=await v52CleanupVerifiedSnapshot({...f.base,
  graphql:f.graphql,requestFetch:f.requestFetch});
 assert.equal(out.ok,false);assert.equal(out.deleted,false);
 assert.equal(out.reason,'encrypted_snapshot_delete_unconfirmed');
});
test('Shopify order lookup failure never proceeds to snapshot read/delete',async()=>{
 const f=await fixture();f.flags.lookupFailed=true;
 const out=await v52CleanupVerifiedSnapshot({...f.base,
  graphql:f.graphql,requestFetch:f.requestFetch});
 assert.equal(out.ok,false);assert.equal(f.wasDeleted(),false);
 assert.equal(f.calls.filter(x=>x.type==='fetch').length,0);
});
