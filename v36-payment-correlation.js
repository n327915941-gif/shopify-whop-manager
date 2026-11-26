// V36: read-only Whop payment-to-Shopify checkout correlation.
// Only the independently fetched Whop PAYMENT record is considered authoritative.
// Never use webhook-supplied metadata as proof, or plan-level metadata for a purchase.
import {verifyCheckoutReference} from './v34-checkout-correlation.js';

const isObject=x=>x!==null && typeof x==='object' && !Array.isArray(x);
const paymentId=x=>typeof x==='string' && /^pay_[A-Za-z0-9]{1,100}$/.test(x);
const fail=(reason,detail={})=>({
  verified:false,reason,...detail,
  automatic_order_sync:false,order_creation_allowed:false
});
function parseUsdCents(value) {
  // Whop API reports decimal major units. Convert without float math.
  if(typeof value!=='number' && typeof value!=='string')return null;
  const str=String(value);
  if(!/^(0|[1-9]\d{0,10})(?:\.\d{1,2})?$/.test(str))return null;
  const [major,minor='']=str.split('.');
  const cents=BigInt(major)*100n+BigInt(minor.padEnd(2,'0')||'0');
  return cents>0n && cents<=BigInt(Number.MAX_SAFE_INTEGER)?Number(cents):null;
}

export async function verifyPaymentCheckoutCorrelation({
  payment,eventPaymentId,profileId,accountId,secret,now=Date.now()
}={}) {
  if(!isObject(payment)||!paymentId(eventPaymentId)||payment.id!==eventPaymentId)
    return fail('payment_identity_unverified');
  if(typeof profileId!=='string'||typeof accountId!=='string')
    return fail('profile_unavailable');
  const owner=payment.company?.id??payment.company_id??payment.account_id??null;
  if(owner!==accountId)return fail('whop_account_mismatch');
  if(payment.status!=='paid'||payment.substatus!=='succeeded')
    return fail('payment_not_settled');
  // Do not infer no refund/chargeback from an absent API field.
  if(payment.refunded===true||payment.disputed===true)
    return fail('payment_refunded_or_disputed');
  if(!isObject(payment.metadata))
    return fail('payment_metadata_missing');
  const token=payment.metadata.shopify_checkout_reference;
  if(typeof token!=='string'||!token)
    return fail('checkout_reference_missing');
  const verified=await verifyCheckoutReference(secret,token,{
    now,expectedProfile:profileId
  });
  if(!verified.verified)return fail('checkout_reference_unverified',{
    reference_error:verified.reason
  });
  const claims=verified.claims;
  if(String(payment.currency||'').toUpperCase()!==claims.currency)
    return fail('payment_currency_mismatch');
  const charged=parseUsdCents(payment.amount);
  if(charged===null||charged!==claims.total_cents)
    return fail('payment_amount_mismatch');
  // Exact amount and signed reference alone cannot verify shipping address,
  // line items, settlement/refunds and persistent Shopify checkout linkage.
  return {
    verified:true,
    reason:'signed_reference_and_payment_amount_matched',
    payment_id:eventPaymentId,
    checkout_id:claims.checkout_id,
    store_id:claims.store_id,
    whop_profile:claims.whop_profile,
    plan_id:claims.plan_id,
    cart_digest:claims.cart_digest,
    total_cents:claims.total_cents,
    currency:claims.currency,
    shipping_address_verified:false,
    checkout_snapshot_persisted:false,
    shopify_order_link_verified:false,
    automatic_order_sync:false,
    order_creation_allowed:false
  };
}
