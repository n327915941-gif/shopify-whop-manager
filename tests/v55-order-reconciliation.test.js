import test from 'node:test';
import assert from 'node:assert/strict';
import {v55VerifyExactShopifyOrder,v55InspectPaymentOutcome} from '../v55-order-reconciliation.js';
const shopId='gid://shopify/Shop/123',orderId='gid://shopify/Order/9876';
const paymentId='pay_V55Test',checkoutId='6e6b0e79-6b11-4716-9d81-fccde30ab7a9';
const input={orderId,paymentId,checkoutId,expectedCents:125,shopId};
const record=(state='committed',overrides={})=>JSON.stringify({
 v:51,state,payment_id:paymentId,checkout_id:checkoutId,reserved_at:1800000000000,
 ...(state==='committed'?{shopify_order_id:orderId}:{}),...overrides
});
function mock({state='committed',orderChanges={},missing=false,broken=false,failOrder=false}={}){
 const calls=[];
 const graphql=async(query,variables)=>{
  calls.push({query,variables});
  if(query.includes('shop{id metafield(namespace:"whop_sync"')){
   return {shop:{id:shopId,metafield:missing?null:{
    compareDigest:'sha',value:broken?'pending':record(state)}}};
  }
  if(query.includes('node(id:$id)')){
   if(failOrder)throw Error('Admin GraphQL unavailable');
   assert.equal(variables.id,orderId);
   return {node:{
    id:orderId,displayFinancialStatus:'PAID',currencyCode:'USD',
    currentTotalPriceSet:{shopMoney:{amount:'1.25',currencyCode:'USD'}},
    payment:{value:paymentId},checkout:{value:checkoutId},...orderChanges
   }};
  }
  throw Error('unexpected graphql');
 };
 return {graphql,calls};
}
test('exact PAID order with matching checkout, payment and amount is verified without writes',async()=>{
 const m=mock();
 const r=await v55VerifyExactShopifyOrder({...input,graphql:m.graphql});
 assert.equal(r.verified,true);
 assert.equal(r.state,'VERIFIED');
 assert.equal(r.matched_order_id,orderId);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.automatic_retry_allowed,false);
 assert.equal(m.calls.length,1);
 assert.ok(m.calls.every(c=>!c.query.includes('mutation')));
});
test('committed matching lock and independently queried order classifies COMMITTED_VERIFIED',async()=>{
 const m=mock(),r=await v55InspectPaymentOutcome({...input,graphql:m.graphql});
 assert.equal(r.state,'COMMITTED_VERIFIED');
 assert.equal(r.verified,true);
 assert.equal(r.automatic_retry_allowed,false);
 assert.equal(m.calls.length,2);
});
test('reserved lock means UNKNOWN orderCreate outcome and forbids automatic retry',async()=>{
 const m=mock({state:'reserved'});
 const r=await v55InspectPaymentOutcome({...input,graphql:m.graphql});
 assert.equal(r.state,'RESERVED');
 assert.equal(r.manual_review_required,true);
 assert.equal(r.automatic_retry_allowed,false);
 assert.equal(m.calls.length,1);
});
test('absent lock never proves absence of prior Shopify order',async()=>{
 const m=mock({missing:true}),r=await v55InspectPaymentOutcome({...input,graphql:m.graphql});
 assert.equal(r.state,'NO_LOCK');
 assert.equal(r.verified,false);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(m.calls.length,1);
});
test('older pending lock refuses a second order',async()=>{
 const m=mock({broken:true}),r=await v55InspectPaymentOutcome({...input,graphql:m.graphql});
 assert.equal(r.state,'UNKNOWN');
 assert.equal(r.automatic_retry_allowed,false);
});
for(const [title,orderChanges,state] of [
 ['wrong payment metafield',{payment:{value:'pay_OtherPayment'}},'CONFLICT'],
 ['wrong checkout metafield',{checkout:{value:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'}},'CONFLICT'],
 ['unpaid financial status',{displayFinancialStatus:'PENDING'},'NOT_PAID'],
 ['wrong currency',{currencyCode:'EUR'},'AMOUNT_MISMATCH'],
 ['mismatched USD total',{currentTotalPriceSet:{shopMoney:{amount:'1.26',currencyCode:'USD'}}},'AMOUNT_MISMATCH'],
 ['no amount',{currentTotalPriceSet:null},'AMOUNT_MISMATCH'],
 ['wrong order ID',{id:'gid://shopify/Order/999'},'UNKNOWN']
]){
 test('exact lookup rejects '+title,async()=>{
  const m=mock({orderChanges});
  const r=await v55VerifyExactShopifyOrder({...input,graphql:m.graphql});
  assert.equal(r.state,state);assert.equal(r.verified,false);
  assert.equal(r.order_creation_allowed,false);
 });
}
test('network error remains unknown and never retries',async()=>{
 const m=mock({failOrder:true});
 const r=await v55InspectPaymentOutcome({...input,graphql:m.graphql});
 assert.equal(r.state,'COMMITTED_UNVERIFIED');
 assert.equal(r.underlying_reason,'shopify_exact_order_lookup_unavailable');
 assert.equal(r.automatic_retry_allowed,false);
});
test('invalid payment input never performs Shopify request',async()=>{
 let calls=0;
 const r=await v55InspectPaymentOutcome({...input,paymentId:'bad',graphql:()=>{calls++;}});
 assert.equal(r.verified,false);assert.equal(calls,0);
});
