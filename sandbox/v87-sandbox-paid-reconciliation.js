// V87 — PURE read-only mock evidence comparator for Whop Sandbox -> Shopify.
// This must never send OrderCreate, charge a card, or authorize an automatic retry.
// It is intentionally independent from the production Worker.
const deny=(reason)=>({
 version:'v87-sandbox-paid-reconciliation',state:'BLOCKED',reason,
 matched:false,manual_review_required:true,read_only:true,
 order_creation_allowed:false,automatic_order_sync:false,
 automatic_retry_allowed:false,real_payment_attempted:false
});
const validId=(v,prefix)=>typeof v==='string' &&
 new RegExp('^'+prefix+'[A-Za-z0-9]{3,100}$').test(v);
const cents=(amount)=>{
 if(typeof amount!=='string'||!/^\d{1,9}\.\d{2}$/.test(amount))
  return null;
 const [whole,dec]=amount.split('.');
 const value=Number(whole)*100+Number(dec);
 return Number.isSafeInteger(value)&&value>0?value:null;
};
export function v87CompareSandboxPaidEvidence({whop,shopify,expected}={}){
 if(!expected||!validId(expected.paymentId,'pay_')||
    typeof expected.checkoutId!=='string'||expected.checkoutId.length<8||
    !Number.isSafeInteger(expected.totalCents)||expected.totalCents<1)
  return deny('expected_identity_invalid');
 if(!whop||whop.id!==expected.paymentId||
    whop.environment!=='sandbox'||whop.environment_verified!==true||
    whop.status!=='paid'||whop.substatus!=='succeeded'||
    whop.refunded!==false||whop.disputed!==false||
    whop.currency!=='USD'||whop.amount_cents!==expected.totalCents||
    whop.checkout_id!==expected.checkoutId||
    whop.provider_verified!==true)
  return deny('whop_sandbox_payment_unverified');
 if(!shopify||!/^gid:\/\/shopify\/Order\/\d+$/.test(shopify.id||'')||
    shopify.displayFinancialStatus!=='PAID'||
    shopify.test!==true||shopify.currencyCode!=='USD'||
    shopify.payment_id!==expected.paymentId||
    shopify.checkout_id!==expected.checkoutId)
  return deny('shopify_paid_order_identity_mismatch');
 const orderCents=cents(shopify.total_amount);
 if(orderCents===null||orderCents!==expected.totalCents)
  return deny('shopify_paid_total_mismatch');
 return {version:'v87-sandbox-paid-reconciliation',
  state:'SANDBOX_EVIDENCE_MATCHED',matched:true,
  reason:'verified_synthetic_provider_and_order_evidence_match',
  manual_review_required:true,read_only:true,
  evidence_only:true,live_api_write_verified:false,
  order_creation_allowed:false,automatic_order_sync:false,
  automatic_retry_allowed:false,real_payment_attempted:false};
}
