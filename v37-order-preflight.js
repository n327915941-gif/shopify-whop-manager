// V37: pure, read-only safety preflight between Shopify quote and verified Whop payment.
// This module has no network access, payment capture, or order mutation.
// A passing diagnostic NEVER authorizes order creation.
const isCents=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999999999;
const str=(s,max=200)=>typeof s==='string'&&s.length>0&&s.length<=max;
const uuid=s=>str(s,36)&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(s);
const moneyToCents=money=>{
 if(!money||money.currency!=='usd'||!(typeof money.amount==='string'||typeof money.amount==='number'))
   return null;
 const val=String(money.amount);
 if(!/^\d{1,10}(?:\.\d{1,2})?$/.test(val))return null;
 const [d,c='']=val.split('.');
 const n=Number(d)*100+Number(c.padEnd(2,'0'));
 return isCents(n)?n:null;
};
export function v37OrderPreflight({quote,checkout,payment,lock}={}){
 const blockers=[];
 if(!quote||quote.ready!==true||quote.total_estimated!==false||
   quote.shipping_complete!==true||
   quote.discount?.status==='invalid_or_inapplicable'||
   quote.currency!=='USD'||!isCents(quote.total_cents))
   blockers.push('shopify_quote_not_final');
 if(!checkout||!uuid(checkout.checkout_id)||
   !str(checkout.store_id,80)||!str(checkout.plan_id,80)||
   !str(checkout.cart_digest,128)||!isCents(checkout.total_cents)||
   checkout.currency!=='USD'||checkout.signature_verified!==true||
   checkout.shopify_quote_verified!==true)
   blockers.push('signed_shopify_checkout_not_verified');
 if(quote&&checkout&&isCents(quote.total_cents)&&isCents(checkout.total_cents)&&
   quote.total_cents!==checkout.total_cents)blockers.push('checkout_quote_amount_mismatch');
 if(!payment||!str(payment.id,100)||!/^pay_[A-Za-z0-9]+$/.test(payment.id)||
   payment.status!=='paid'||payment.substatus!=='succeeded'||
   payment.account_verified!==true||payment.plan_verified!==true||
   payment.checkout_signature_verified!==true||
   payment.checkout_id!==checkout?.checkout_id||
   payment.refunded===true||payment.disputed===true)
   blockers.push('whop_payment_or_correlation_unverified');
 if(payment&&checkout&&payment.plan_id!==checkout.plan_id)
   blockers.push('whop_checkout_plan_mismatch');
 const charged=moneyToCents(payment?.total);
 if(charged===null||!quote||charged!==quote.total_cents)
   blockers.push('whop_amount_not_equal_to_shopify_quote');
 if(!lock||lock.shopify_shop_verified!==true||
   lock.payment_lock_checked!==true||lock.existing_payment_lock!==false||
   lock.existing_order_found!==false)
   blockers.push('shopify_idempotency_state_unverified');
 // Signature does not store shipping/customer/order snapshot or enforce single-use.
 blockers.push('durable_shopify_checkout_snapshot_not_implemented');
 blockers.push('atomic_order_commit_and_recovery_not_implemented');
 return {
   version:'v37-read-only-order-preflight',
   validation_passed:blockers.filter(x=>
     x!=='durable_shopify_checkout_snapshot_not_implemented'&&
     x!=='atomic_order_commit_and_recovery_not_implemented').length===0,
   blockers,order_creation_allowed:false,automatic_order_sync:false,
   read_only:true,database_required:false,shopify_order_created:false
 };
}
