import test from 'node:test';
import assert from 'node:assert/strict';
import {v51ReservePayment,v51FinalizeReservation,v51InspectReservation} from '../v51-payment-reservation.js';
const shopId='gid://shopify/Shop/55',paymentId='pay_VerifyFinal55';
const checkoutId='6e6b0e79-6b11-4716-9d81-fccde30ab7a9',orderId='gid://shopify/Order/999';
const evidence={whop_paid_verified:true,signed_shopify_quote_verified:true,
 encrypted_shopify_snapshot_verified:true};
const fixture=async(change={})=>{
 let record=null,updates=0;
 const queries=[];
 const graphql=async(query,variables)=>{
   queries.push(query);
   if(query.includes('node(id:$id)')){
     if(change.failQuery)throw Error('timeout');
     return {node:{id:orderId,displayFinancialStatus:'PAID',currencyCode:'USD',
       currentTotalPriceSet:{shopMoney:{amount:'2.50',currencyCode:'USD'}},
       payment:{value:paymentId},checkout:{value:checkoutId},...change.order}};
   }
   if(query.includes('shop{id metafield')){
     return {shop:{id:shopId,metafield:record}};
   }
   if(query.includes('metafieldsSet')){
     const input=variables.m[0];
     if(record&&input.compareDigest!==record.compareDigest)
       return {metafieldsSet:{userErrors:[{code:'STALE_OBJECT'}],metafields:[]}};
     record={value:input.value,compareDigest:'digest'+(++updates)};
     return {metafieldsSet:{userErrors:[],metafields:[{compareDigest:record.compareDigest}]}};
   }
   throw Error('unexpected query');
 };
 const locked=await v51ReservePayment({shopId,paymentId,checkoutId,
  evidence,graphql,now:1800000000000});
 assert.equal(locked.ok,true);
 return {graphql,locked,queries,changes:()=>updates};
};
const finalize=(f,extra={})=>v51FinalizeReservation({
 shopId,paymentId,checkoutId,orderId,expectedCents:250,
 compareDigest:f.locked.compare_digest,graphql:f.graphql,...extra
});
test('fresh Shopify exact order read required for CAS finalization',async()=>{
 const f=await fixture(),r=await finalize(f);
 assert.equal(r.ok,true);
 assert.equal(r.state,'committed');
 assert.equal(f.changes(),2);
 assert.equal(f.queries.some(x=>x.includes('node(id:$id)')),true);
});
test('even fully fabricated caller proof cannot bypass Shopify amount mismatch',async()=>{
 const f=await fixture({order:{currentTotalPriceSet:{shopMoney:{
  amount:'1.00',currencyCode:'USD'}}}});
 const r=await finalize(f,{orderEvidence:{
  shopify_order_verified:true,payment_id_matched:true,checkout_id_matched:true}});
 assert.equal(r.ok,false);
 assert.equal(r.reason,'shopify_order_identity_status_or_amount_mismatch');
 assert.equal(f.changes(),1);
 assert.equal((await v51InspectReservation({shopId,paymentId,graphql:f.graphql})).state,'reserved');
});
test('no order read or unverified status leaves reservation and forbids retry',async()=>{
 for(const change of [
  {failQuery:true},
  {order:{displayFinancialStatus:'PENDING'}},
  {order:{payment:{value:'pay_Another55'}}},
  {order:{checkout:{value:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'}}}
 ]){
  const f=await fixture(change),r=await finalize(f);
  assert.equal(r.ok,false);
  assert.equal(r.automatic_retry_allowed,false);
  assert.equal(f.changes(),1);
 }
});
