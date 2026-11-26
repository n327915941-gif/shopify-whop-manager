// V47 — deterministic reconciliation decisions. Pure, read-only and fail-closed.
// "Safe to investigate" is NEVER "safe to create an order".
const result=(state,reason,extra={})=>({
  version:'v47-no-db-reconciliation-state',
  state,reason,read_only:true,order_creation_allowed:false,
  automatic_order_sync:false,automatic_retry_allowed:false,
  database_required:false,requires_manual_review:true,...extra
});
export function v47ReconciliationState(audit){
 if(!audit||typeof audit!=='object')
   return result('UNVERIFIED','missing_reconciliation_evidence');
 const blockers=Array.isArray(audit.blockers)?audit.blockers:[];
 // Payment identity is separately established by Whop's server response.
 // Shopify lock or an observed order is NOT itself evidence of a bad payment.
 if(audit.quote_signature_verified!==true||
    audit.metadata_reference_matched!==true||
    audit.payment_identity_verified!==true)
   return result('PAYMENT_UNVERIFIED','payment_or_signed_quote_not_independently_verified');
 if(audit.shopify_lock_checked!==true)
   return result('SHOPIFY_STATE_UNKNOWN','shopify_lock_lookup_not_confirmed');
 if(audit.shopify_lock_present===true)
   return result('LOCK_PRESENT','existing_shopify_payment_lock_requires_reconciliation');
 if(audit.existing_order_in_recent_sample===true)
   return result('ORDER_OBSERVED','shopify_order_candidate_already_exists');
 if(audit.shopify_lock_present!==false||
    audit.existing_order_in_recent_sample!==false)
   return result('SHOPIFY_STATE_UNKNOWN','incomplete_lock_or_order_observation');
 if(audit.checkout_snapshot_verified!==true)
   return result('SNAPSHOT_UNVERIFIED','encrypted_checkout_snapshot_not_verified');
 const unsafe=blockers.filter(x=>x!=='safe_order_recovery_not_implemented');
 if(unsafe.length)
   return result('OTHER_BLOCKERS','reconciliation_other_blockers_present',{
     blocker_count:unsafe.length
   });
 // Even with verified payment, snapshot and a missing lock at ONE instant,
 // there is no atomic Shopify orderCreate+metafield transaction. Never retry.
 return result('AWAITING_ATOMIC_COMMIT_DESIGN',
   'payment_and_snapshot_verified_but_order_atomicity_unresolved',{
     payment_evidence_complete:true,shopify_snapshot_evidence_complete:true
   });
}
