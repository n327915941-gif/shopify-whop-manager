// V70: Shopify orderCreate RETURN assessment only. This module NEVER sends a
// mutation and NEVER retries. An orderCreate response is not final proof of a
// paid and matching order: independent Admin readback is mandatory.
import {v55VerifyExactShopifyOrder} from './v55-order-reconciliation.js';
const orderIdOk=x=>/^gid:\/\/shopify\/Order\/\d{1,20}$/.test(x||'');
const report=(state,reason,extra={})=>({
 version:'v70-order-create-outcome',state,reason,
 verified:false,manual_review_required:true,
 read_only:true,order_creation_allowed:false,
 automatic_retry_allowed:false,automatic_order_sync:false,
 database_required:false,...extra
});
export async function v70ClassifyOrderCreateOutcome({
 response,error,paymentId,checkoutId,expectedCents,graphql
}={}){
 // Even a transport failure before the response does NOT prove the
 // request failed on Shopify. Treat all errors as potentially committed.
 if(error)return report('UNKNOWN','order_create_transport_result_unknown');
 const payload=response?.data?.orderCreate;
 if(!payload||!Array.isArray(payload.userErrors))
  return report('UNKNOWN','order_create_response_missing_or_malformed');
 const orderId=payload.order?.id;
 if(!orderIdOk(orderId)){
  if(payload.userErrors.length)
   return report('REJECTED','shopify_order_create_reported_user_errors_no_retry');
  return report('UNKNOWN','order_create_response_without_valid_order_id');
 }
 // Shopify may return an Order alongside userErrors: never silently trust it.
 if(payload.userErrors.length)
  return report('CONFLICT','order_id_and_errors_both_present_manual_review');
 const checked=await v55VerifyExactShopifyOrder({
   orderId,paymentId,checkoutId,expectedCents,graphql
 });
 if(!checked.verified)
  return report('ORDER_UNVERIFIED','order_created_but_not_independently_verified',{
    underlying_reason:checked.reason
  });
 return report('EXACT_ORDER_VERIFIED',
  'same_payment_checkout_and_paid_total_confirmed_by_shopify',{
   verified:true,matched_order_id:orderId,manual_review_required:false
  });
}
