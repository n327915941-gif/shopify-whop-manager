// V49 – independently validate Whop created_at/paid_at against a Shopify-signed
// checkout's issue and expiry times. No network calls, no payments, no writes.
// Recovery of historical payments and authorization to initiate payments are
// different decisions; neither one authorizes Shopify order creation.
const MAX_AGE=30*24*60*60*1000;
const SKEW=60*1000;
const deny=(reason)=>({
 version:'v49-payment-time-window',verified:false,reason,
 historical_reconciliation_allowed:false,
 new_checkout_allowed:false,order_creation_allowed:false,
 automatic_order_sync:false,database_required:false
});
const parseTime=value=>{
 if(typeof value!=='string'||value.length>40||!/^\d{4}-\d\d-\d\dT/.test(value))return NaN;
 return Date.parse(value);
};
export function v49PaymentTimeWindow({
  signedQuote,payment,now=Date.now()
}={}){
 const c=signedQuote;
 if(!c||c.verified!==true||
   !Number.isSafeInteger(c.issued_at)||
   !Number.isSafeInteger(c.expires_at)||
   c.expires_at-c.issued_at!==900000||
   !Number.isSafeInteger(now))
   return deny('signed_checkout_time_unverified');
 // Only allow history within a bounded retention period; this is not a
 // licence to keep encrypted buyer details forever.
 if(now<c.issued_at-SKEW||now>c.expires_at+MAX_AGE)
   return deny('reconciliation_age_outside_policy');
 const created=parseTime(payment?.created_at);
 const paid=parseTime(payment?.paid_at);
 if(!Number.isFinite(created)||!Number.isFinite(paid))
   return deny('whop_payment_timestamps_missing');
 if(created>paid||paid>now+SKEW)
   return deny('whop_payment_chronology_invalid');
 if(created<c.issued_at-SKEW||paid<c.issued_at-SKEW||
    created>c.expires_at||paid>c.expires_at)
   return deny('whop_payment_not_in_signed_checkout_window');
 return {
  version:'v49-payment-time-window',verified:true,
  reason:'whop_paid_in_signed_checkout_window',
  // Historical reconciliation can be read-only for bounded retention.
  historical_reconciliation_allowed:true,
  // This never reuses an already-paid reference to initiate a new checkout.
  new_checkout_allowed:false,
  order_creation_allowed:false,
  automatic_order_sync:false,database_required:false
 };
}
