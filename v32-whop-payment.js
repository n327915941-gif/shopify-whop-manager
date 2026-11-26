import {verifyPaymentCheckoutCorrelation} from './v36-payment-correlation.js';
// V32: independently verify a signed Whop webhook's payment via Whop's API.
// READ ONLY: No Shopify write, payment capture, database, queue, or retry state.
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const paymentIdPattern = /^pay_[A-Za-z0-9]{1,100}$/;

export function signedEventPaymentId(event) {
  // Require an exact payment ID inside the event payload; never use an
  // arbitrary client-supplied URL query or a customer-provided ID.
  if (!object(event) || event.type !== 'payment.succeeded') return null;
  const data=event.data;
  const id=object(data) ? data.id : null;
  return typeof id==='string' && paymentIdPattern.test(id) ? id : null;
}

export async function verifyWhopPaymentEvent(event,profile,requestFetch=fetch,options={}) {
  const id=signedEventPaymentId(event);
  if (!id) return {verified:false,reason:'missing_or_invalid_event_payment_id'};
  if (!object(profile)||!/^biz_[A-Za-z0-9]+$/.test(profile.account_id||'')||
      typeof profile.api_key!=='string'||!profile.api_key)
    return {verified:false,reason:'invalid_whop_profile'};
  let response,record;
  try {
    response=await requestFetch('https://api.whop.com/api/v1/payments/'+encodeURIComponent(id),{
      method:'GET',redirect:'manual',signal:AbortSignal.timeout(12000),
      headers:{Authorization:'Bearer '+profile.api_key,Accept:'application/json','Api-Version-Date':'2026-11-23-3'}
    });
    if (!response.ok) return {verified:false,reason:'whop_payment_lookup_failed',http_status:response.status};
    record=await response.json();
  } catch {
    return {verified:false,reason:'whop_payment_lookup_unavailable'};
  }
  if (!object(record)||record.id!==id)
    return {verified:false,reason:'payment_identity_mismatch'};
  const owner=record.company?.id??record.company_id??record.account_id??null;
  if (owner!==profile.account_id)
    return {verified:false,reason:'payment_account_unverified'};
  if (record.status!=='paid'||record.substatus!=='succeeded')
    return {verified:false,reason:'payment_not_succeeded'};
  // Opt-in diagnostic never treats a signed reference as an order authorization.
  let checkout_correlation=null;
  if(options?.correlation_enabled===true) {
    checkout_correlation=await verifyPaymentCheckoutCorrelation({
      payment:record,eventPaymentId:id,profileId:options.profile_id,
      accountId:profile.account_id,secret:options.signing_secret
    });
  }
  // No numeric charge, item/plan, refund, tax or shipping claim is made
  // without a server-authenticated checkout session and exact money model.
  return {verified:true,reason:'payment_status_and_account_verified',
    payment_id:id,profile_account_verified:true,
    final_amount_verified:false,cart_link_verified:checkout_correlation?.verified===true,
    checkout_correlation,shipping_verified:false,
    order_creation_allowed:false,automatic_order_sync:false};
}
