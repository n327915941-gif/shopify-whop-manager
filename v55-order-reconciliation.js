// V55 — read-only Shopify order verification / uncertain-outcome triage.
// Does not search a truncated order sample to prove nonexistence. The only
// conclusive positive identity is an exact Order GID with independent Shopify
// metafields, paid status and exact expected currency/total.
import {v51InspectReservation} from './v51-payment-reservation.js';
const shopIdOk=x=>/^gid:\/\/shopify\/Shop\/\d{1,20}$/.test(x||'');
const orderIdOk=x=>/^gid:\/\/shopify\/Order\/\d{1,20}$/.test(x||'');
const paymentOk=x=>/^pay_[A-Za-z0-9]{3,100}$/.test(x||'');
const checkoutOk=x=>/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(x||'');
const result=(state,reason,more={})=>({
 version:'v55-shopify-order-reconciliation',state,reason,
 verified:false,read_only:true,order_creation_allowed:false,
 automatic_retry_allowed:false,automatic_order_sync:false,
 manual_review_required:true,database_required:false,...more
});
export const V55_ORDER_QUERY='query($id:ID!){node(id:$id){... on Order{id displayFinancialStatus currencyCode currentTotalPriceSet{shopMoney{amount currencyCode}} payment:metafield(namespace:"whop_sync",key:"payment_id"){value} checkout:metafield(namespace:"whop_sync",key:"checkout_id"){value}}}}';
function cents(money) {
 if(!money||money.currencyCode!=='USD'||typeof money.amount!=='string'||
   !/^\d{1,10}(?:\.\d{1,2})?$/.test(money.amount))return null;
 const [whole,decimal='']=money.amount.split('.');
 const n=Number(whole)*100+Number(decimal.padEnd(2,'0'));
 return Number.isSafeInteger(n)?n:null;
}
export async function v55VerifyExactShopifyOrder({
 orderId,paymentId,checkoutId,expectedCents,graphql
}){
 if(!orderIdOk(orderId)||!paymentOk(paymentId)||!checkoutOk(checkoutId)||
   !Number.isSafeInteger(expectedCents)||expectedCents<1||
   typeof graphql!=='function')return result('UNVERIFIED','invalid_exact_order_query_context');
 let order;
 try{
  const response=await graphql(V55_ORDER_QUERY,{id:orderId});
  order=response?.node;
 }catch{return result('UNAVAILABLE','shopify_exact_order_lookup_unavailable');}
 if(!order||order.id!==orderId)
  return result('UNKNOWN','exact_order_missing_or_wrong_type');
 if(order.payment?.value!==paymentId||order.checkout?.value!==checkoutId)
  return result('CONFLICT','shopify_order_payment_or_checkout_mismatch');
 if(order.displayFinancialStatus!=='PAID')
  return result('NOT_PAID','shopify_order_financial_status_not_paid');
 if(order.currencyCode!=='USD'||
    cents(order.currentTotalPriceSet?.shopMoney)!==expectedCents)
  return result('AMOUNT_MISMATCH','shopify_order_total_not_verified');
 return result('VERIFIED','exact_paid_order_and_payment_checkout_amount_matched',{
   verified:true,matched_order_id:orderId,manual_review_required:false
 });
}
export async function v55InspectPaymentOutcome({
 shopId,paymentId,checkoutId,expectedCents,graphql
}){
 if(!shopIdOk(shopId)||!paymentOk(paymentId)||!checkoutOk(checkoutId)||
   !Number.isSafeInteger(expectedCents)||expectedCents<1||
   typeof graphql!=='function')
  return result('UNVERIFIED','invalid_payment_reconciliation_context');
 const lock=await v51InspectReservation({shopId,paymentId,graphql});
 if(!lock.ok)return result('UNKNOWN','payment_lock_unknown_manual_reconciliation');
 if(lock.state==='absent')
  return result('NO_LOCK','no_payment_reservation_found_not_proof_of_no_order');
 if(lock.checkout_id!==checkoutId)
  return result('CONFLICT','payment_lock_checkout_conflict');
 if(lock.state==='reserved')
  return result('RESERVED','order_create_outcome_unknown_manual_reconciliation');
 if(lock.state!=='committed'||!orderIdOk(lock.shopify_order_id))
  return result('UNKNOWN','payment_lock_state_unrecognized');
 const verified=await v55VerifyExactShopifyOrder({
  orderId:lock.shopify_order_id,paymentId,checkoutId,expectedCents,graphql
 });
 if(!verified.verified)
  return result('COMMITTED_UNVERIFIED','committed_lock_order_needs_manual_review',{
   underlying_reason:verified.reason
  });
 return result('COMMITTED_VERIFIED','matching_shopify_order_already_committed',{
  verified:true,matched_order_id:lock.shopify_order_id,
  manual_review_required:false
 });
}
