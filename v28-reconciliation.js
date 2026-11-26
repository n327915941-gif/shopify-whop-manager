// V28 read-only reconciliation policy. Never creates orders or enables payments.
// Inputs must originate from independently verified records before future production use.
const ID=/^[A-Za-z0-9_-]{3,128}$/;
const validId=v=>typeof v==='string'&&ID.test(v);
const cents=v=>Number.isSafeInteger(v)&&v>=0;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);

/**
 * Fail-closed reconciliation preflight.
 * This is a pure diagnostic decision, NOT authorization to create an order.
 * Quote and payment proofs need authenticated persistence in a later release.
 */
export function reconciliationPreflight(input={}) {
  if(!object(input)) return {eligible_for_manual_review:false,blockers:['missing_verified_records'],order_creation_allowed:false,automatic_order_sync:false};
  const {event,payment,quote,existing,now=Date.now()}=input;
  const blockers=[];
  if(!object(event)||!object(payment)||!object(quote)||!object(existing)) {
    return {eligible_for_manual_review:false,blockers:['missing_verified_records'],order_creation_allowed:false};
  }
  if(!validId(event.id)||!validId(event.payment_id)||!validId(payment.id)||
     event.payment_id!==payment.id)blockers.push('payment_event_identity_mismatch');
  if(event.type!=='payment.succeeded'||payment.status!=='paid'||payment.substatus!=='succeeded'||
     payment.refunded===true||payment.disputed===true)blockers.push('payment_not_settled');
  if(!validId(quote.store_id)||!validId(quote.whop_account_id)||
     payment.account_id!==quote.whop_account_id||
     payment.store_id!==quote.store_id)blockers.push('merchant_or_store_mismatch');
  if(!validId(quote.plan_id)||payment.plan_id!==quote.plan_id)
    blockers.push('plan_mismatch');
  if(quote.currency!=='USD'||payment.currency!=='USD')blockers.push('currency_mismatch');
  if(!cents(quote.total_cents)||quote.total_cents<=0||
     !cents(payment.charged_cents)||payment.charged_cents!==quote.total_cents)
    blockers.push('amount_mismatch');
  if(quote.final_verified!==true||quote.estimated===true||
     quote.shipping_verified!==true||quote.tax_verified!==true||
     quote.discount_verified!==true)blockers.push('final_quote_unverified');
  if(!Number.isSafeInteger(quote.expires_at_ms)||!Number.isFinite(now)||
     now>quote.expires_at_ms)blockers.push('quote_expired');
  if(!validId(quote.cart_fingerprint)||payment.cart_fingerprint!==quote.cart_fingerprint)
    blockers.push('cart_identity_mismatch');
  if(quote.shipping_required!==false && quote.address_confirmed!==true)
    blockers.push('shipping_address_unconfirmed');
  // An in-memory flag alone is never sufficient for persistent deduplication.
  if(existing.event_seen===true||existing.payment_seen===true||existing.order_id)
    blockers.push('duplicate_or_existing_order');
  if(existing.persistent_lock_verified!==true)
    blockers.push('persistent_deduplication_unverified');
  if(quote.authenticated_persistence!==true)
    blockers.push('trusted_quote_persistence_unverified');
  return {
    eligible_for_manual_review:blockers.length===0,
    blockers,
    order_creation_allowed:false,
    automatic_order_sync:false
  };
}
