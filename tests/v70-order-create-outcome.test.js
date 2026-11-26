import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {v70ClassifyOrderCreateOutcome} from '../v70-order-create-outcome.js';
const orderId='gid://shopify/Order/1001',paymentId='pay_testV70',
 checkoutId='6e6b0e79-6b11-4716-9d81-fccde30ab7a9';
const base=(payload={order:{id:orderId},userErrors:[]})=>({
 response:{data:{orderCreate:payload}},paymentId,checkoutId,expectedCents:1250
});
function makeGraphql(change={}){
 let reads=0;
 return {get reads(){return reads},graphql:async()=>{
  reads++;
  return {node:{
   id:orderId,displayFinancialStatus:'PAID',currencyCode:'USD',
   currentTotalPriceSet:{shopMoney:{amount:'12.50',currencyCode:'USD'}},
   payment:{value:paymentId},checkout:{value:checkoutId},...change
  }};
 }};
}
test('transport timeout never retries even if backend may have committed',async()=>{
 const r=await v70ClassifyOrderCreateOutcome({
  ...base(),error:Error('connection reset after write')});
 assert.equal(r.state,'UNKNOWN');assert.equal(r.automatic_retry_allowed,false);
 assert.equal(r.order_creation_allowed,false);
});
test('successful Shopify response is verified ONLY after exact paid order query',async()=>{
 const g=makeGraphql(),r=await v70ClassifyOrderCreateOutcome({
  ...base(),graphql:g.graphql});
 assert.equal(r.state,'EXACT_ORDER_VERIFIED');
 assert.equal(r.verified,true);
 assert.equal(r.matched_order_id,orderId);
 assert.equal(g.reads,1);
 assert.equal(r.automatic_retry_allowed,false);
});
test('financially pending Shopify order is unverified, NEVER marked completed',async()=>{
 const g=makeGraphql({displayFinancialStatus:'PENDING'});
 const r=await v70ClassifyOrderCreateOutcome({...base(),graphql:g.graphql});
 assert.equal(r.state,'ORDER_UNVERIFIED');
 assert.equal(r.verified,false);
 assert.equal(r.automatic_retry_allowed,false);
});
test('payment ID mismatch, quote mismatch and network read errors all require manual review',async()=>{
 const changes=[
  {payment:{value:'pay_different'}},
  {currentTotalPriceSet:{shopMoney:{amount:'12.51',currencyCode:'USD'}}}
 ];
 for(const change of changes){
  const g=makeGraphql(change);
  const r=await v70ClassifyOrderCreateOutcome({...base(),graphql:g.graphql});
  assert.equal(r.state,'ORDER_UNVERIFIED');
  assert.equal(r.manual_review_required,true);
 }
 const result=await v70ClassifyOrderCreateOutcome({...base(),graphql:async()=>{throw Error('network')}}); 
 assert.equal(result.state,'ORDER_UNVERIFIED');
});
test('orderCreate user errors and malformed responses are not safe to retry',async()=>{
 for(const input of [
  base({order:null,userErrors:[{message:'invalid'}]}),
  base({order:{id:orderId},userErrors:[{message:'partial'}]}),
  base({order:null,userErrors:[]}),
  {response:null}
 ]){
  const r=await v70ClassifyOrderCreateOutcome({...input,graphql:makeGraphql().graphql});
  assert.equal(r.verified,false);
  assert.equal(r.automatic_retry_allowed,false);
  assert.equal(r.order_creation_allowed,false);
 }
});
test('no module network call to OrderCreate or Shopify write mutation',()=>{
 const source=fs.readFileSync(new URL('../v70-order-create-outcome.js',import.meta.url),'utf8');
 assert.equal(source.includes('fetch('),false);
 assert.equal(source.includes('mutation('),false);
});
