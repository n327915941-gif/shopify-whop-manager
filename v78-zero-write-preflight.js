// V78: staged read-only preflight for a prospective Shopify orderCreate.
// NEVER grants create or retry. Shopify CAS and OrderCreate are not atomic.
// Caller must provide authenticated Whop/Shopify quote evidence, an already
// recovered AES-GCM snapshot, and an authenticated Shopify GraphQL READ client.
import {v51InspectReservation} from './v51-payment-reservation.js';
import {v77RedactedPaidOrderPreview} from './v77-external-paid-state.js';
import {v55InspectPaymentOutcome} from './v55-order-reconciliation.js';
import {v75FindExistingOrderByMarkers} from './v75-order-marker-discovery.js';
const validShop=x=>/^gid:\/\/shopify\/Shop\/\d{1,20}$/.test(x||'');
const validPay=x=>/^pay_[A-Za-z0-9]{3,100}$/.test(x||'');
const deny=(state,reason,extra={})=>({
 version:'v78-order-create-zero-write-preflight',state,reason,
 verified:false,read_only:true,manual_review_required:true,
 order_creation_allowed:false,automatic_retry_allowed:false,
 automatic_order_sync:false,database_required:false,
 buyer_pii_exposed:false,...extra
});
export async function v78CheckZeroWritePreflight(args={}){
 const {shopId,paymentId,graphql,audit,snapshot}=args;
 if(!validShop(shopId)||!validPay(paymentId)||
    typeof graphql!=='function'||
    audit?.payment_id!==paymentId||
    audit?.payment_identity_verified!==true||
    audit?.checkout_snapshot_verified!==true||
    !Number.isSafeInteger(audit?.payment_cents)||audit.payment_cents<1||
    snapshot?.quote?.total_cents!==audit.payment_cents)
  return deny('EVIDENCE_MISSING','independent_paid_whop_and_shopify_evidence_required');
 // The Shopify Shop lock is a compareDigest CAS primitive: neither its
 // absence nor its presence alone proves whether an order was created.
 const lock=await v51InspectReservation({shopId,paymentId,graphql});
 if(!lock.ok)
  return deny('LOCK_UNKNOWN','payment_lock_unreadable_requires_manual_review');
 if(lock.state==='committed'){
  const status=await v55InspectPaymentOutcome({
   shopId,paymentId,checkoutId:snapshot.checkout_id,
   expectedCents:audit.payment_cents,graphql
  });
  return deny('ALREADY_RESERVED_OR_COMMITTED',
    'existing_payment_lock_must_not_create_another_order',{
    existing_order_state:status.state,
    independently_verified_order:status.verified===true
  });
 }
 if(lock.state==='reserved')
  return deny('RESERVED','prior_order_create_may_have_succeeded');
 if(lock.state!=='absent')
  return deny('LOCK_UNKNOWN','unrecognized_payment_lock_state');
 // A missing Shopify shop lock is NOT proof the earlier orderCreate failed.
 // Search a bounded recent sample before even showing a staging candidate.
 // All non-empty matches, duplicates, mismatches and search failures block.
 const discovered=await v75FindExistingOrderByMarkers({
   paymentId,checkoutId:snapshot.checkout_id,
   expectedCents:audit.payment_cents,graphql,maxPages:3
 });
 if(discovered.state!=='NOT_FOUND_IN_SAMPLE')
   return deny('ORDER_MAY_EXIST',
     'shopify_order_marker_search_not_clear_for_new_candidate',{
       discovery_state:discovered.state,
       independently_verified_order:discovered.verified===true
     });
 // Not-found in a bounded sample still cannot rule out orders outside the
 // queried window. It remains manual review ONLY and never permits writes.
 // This only assembles a REDACTED paid input for review, not the private
 // address/email or the future real orderCreate mutation.
 const draft=await v77RedactedPaidOrderPreview(args);
 if(!draft.ok)
  return deny('PAYLOAD_REJECTED','verified_paid_order_candidate_unavailable');
 return deny('STAGING_CANDIDATE',
  'no_lock_seen_and_candidate_valid_but_order_absence_is_not_proven',{
  verified:true,source_readiness_checked:true,
  independently_verified_payment:true,
  candidate_financial_status:draft.financial_status_preview,
  sandbox_preview:draft.sandbox_preview,
  search_exhaustive:false,
  // Not authority to reserve or orderCreate; no atomicity guarantee.
  manual_review_required:true
 });
}
