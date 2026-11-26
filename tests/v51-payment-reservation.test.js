import test from 'node:test';
import assert from 'node:assert/strict';
import {
 v51ReservationKey,v51InspectReservation,v51ReservePayment,v51FinalizeReservation
} from '../v51-payment-reservation.js';
const shopId='gid://shopify/Shop/12345';
const paymentId='pay_CasReservation1';
const checkoutId='6e6b0e79-6b11-4716-9d81-fccde30ab7a9';
const orderId='gid://shopify/Order/988';
const evidence={whop_paid_verified:true,signed_shopify_quote_verified:true,
 encrypted_shopify_snapshot_verified:true};
function shop(){
 let record=null,digestCounter=0;
 const calls=[];
 const graphql=async(query,vars)=>{
  calls.push({query,vars});
  if(query.includes('node(id:$id)')){
   return {node:{id:orderId,displayFinancialStatus:'PAID',currencyCode:'USD',
     currentTotalPriceSet:{shopMoney:{amount:'1.00',currencyCode:'USD'}},
     payment:{value:paymentId},checkout:{value:checkoutId}}};
  }
  if(query.startsWith('query(')){
   return {shop:{id:shopId,metafield:record&&{...record}}};
  }
  if(!query.includes('metafieldsSet'))throw Error('unexpected GraphQL');
  const m=vars.m[0];
  assert.equal(m.namespace,'whop_sync');
  assert.equal(m.ownerId,shopId);
  assert.match(m.key,/^p_[0-9a-f]{62}$/);
  if(m.compareDigest===null&&record ||
     m.compareDigest!==null&&(!record||record.compareDigest!==m.compareDigest)){
    return {metafieldsSet:{metafields:[],userErrors:[{code:'STALE_OBJECT'}]}};
  }
  record={value:m.value,compareDigest:'digest-'+(++digestCounter)};
  return {metafieldsSet:{metafields:[{compareDigest:record.compareDigest}],
    userErrors:[]}};
 };
 return {graphql,calls,record:()=>record};
}
const reservation=(graphql,changes={})=>({
 shopId,paymentId,checkoutId,now:1800000000000,evidence,graphql,...changes
});
test('exact payment ID hashes to stable Shopify-native lock key',async()=>{
 const key=await v51ReservationKey(paymentId);
 assert.match(key,/^p_[a-f0-9]{62}$/);
 assert.equal(key,await v51ReservationKey(paymentId));
 assert.notEqual(key,await v51ReservationKey('pay_OtherPayment99'));
});
test('two competing CAS reservations allow only one winner',async()=>{
 const db=shop();
 const [a,b]=await Promise.all([
  v51ReservePayment(reservation(db.graphql)),
  v51ReservePayment(reservation(db.graphql))
 ]);
 assert.equal([a,b].filter(x=>x.ok).length,1);
 assert.equal([a,b].filter(x=>x.ok===false).length,1);
 assert.equal(a.order_creation_allowed,false);
 assert.equal(b.automatic_retry_allowed,false);
 assert.equal(JSON.parse(db.record().value).state,'reserved');
});
test('reinspection of reserved payment never authorizes another order',async()=>{
 const db=shop(),created=await v51ReservePayment(reservation(db.graphql));
 assert.equal(created.ok,true);
 const state=await v51InspectReservation({shopId,paymentId,graphql:db.graphql});
 assert.equal(state.state,'reserved');
 assert.equal(state.checkout_id,checkoutId);
 assert.equal(state.order_creation_allowed,false);
 assert.equal(state.automatic_retry_allowed,false);
});
test('missing payment, quote or encrypted snapshot evidence cannot create lock',async()=>{
 for(const key of Object.keys(evidence)){
  const db=shop(),bad={...evidence,[key]:false};
  const r=await v51ReservePayment(reservation(db.graphql,{evidence:bad}));
  assert.equal(r.ok,false);
  assert.equal(db.calls.length,0);
 }
});
test('finalization requires confirmed matching Shopify order and original digest',async()=>{
 const db=shop(),lock=await v51ReservePayment(reservation(db.graphql));
 const done=await v51FinalizeReservation({
  shopId,paymentId,checkoutId,orderId,
  compareDigest:lock.compare_digest,expectedCents:100,graphql:db.graphql
 });
 assert.equal(done.ok,true);
 assert.equal(done.state,'committed');
 assert.equal(done.order_creation_allowed,false);
 const state=await v51InspectReservation({shopId,paymentId,graphql:db.graphql});
 assert.equal(state.state,'committed');
 assert.equal(state.shopify_order_id,orderId);
 assert.equal(state.automatic_retry_allowed,false);
});
test('Shopify amount mismatch cannot finalize or modify reservation',async()=>{
 const db=shop(),lock=await v51ReservePayment(reservation(db.graphql));
 const before=db.calls.filter(x=>x.query.includes('metafieldsSet')).length;
 const out=await v51FinalizeReservation({
  shopId,paymentId,checkoutId,orderId,compareDigest:lock.compare_digest,
  expectedCents:200,graphql:db.graphql
 });
 assert.equal(out.ok,false);
 assert.equal(db.calls.filter(x=>x.query.includes('metafieldsSet')).length,before);
 assert.equal(JSON.parse(db.record().value).state,'reserved');
});
test('wrong or stale compareDigest refuses order finalization',async()=>{
 const db=shop();await v51ReservePayment(reservation(db.graphql));
 const out=await v51FinalizeReservation({
  shopId,paymentId,checkoutId,orderId,
  compareDigest:'stale-digest',expectedCents:100,graphql:db.graphql
 });
 assert.equal(out.ok,false);
 assert.equal(JSON.parse(db.record().value).state,'reserved');
});
test('unknown Shopify write result is manual reconciliation, never retry',async()=>{
 const db=shop();
 const fail=async()=>{throw Error('network timed out after write');};
 const out=await v51ReservePayment(reservation(fail));
 assert.equal(out.ok,false);
 assert.equal(out.reason,'reservation_write_unknown_manual_reconciliation');
 assert.equal(out.automatic_retry_allowed,false);
 assert.equal(out.manual_reconciliation_required,true);
});
test('existing older-format Shopify lock fails closed for inspection',async()=>{
 const fake=async()=>({shop:{id:shopId,metafield:{
  value:'pending',compareDigest:'abc'}}});
 const state=await v51InspectReservation({shopId,paymentId,graphql:fake});
 assert.equal(state.ok,false);
 assert.equal(state.reason,'reservation_content_unknown_manual_reconciliation');
 assert.equal(state.order_creation_allowed,false);
});
