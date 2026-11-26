// V65 Shopify discount application cross-check (read-only).
// The application's totalAllocatedAmount is independent of discount
// allocations reported on CartLine / CartDeliveryGroup. A discrepancy
// means the quote cannot be trusted for the opt-in checkout trial.
const parse=m=>{
 if(m?.currencyCode!=='USD'||typeof m.amount!=='string'||
   !/^\d{1,10}(?:\.\d{1,2})?$/.test(m.amount))return null;
 const [whole,frac='']=m.amount.split('.');
 const n=Number(whole)*100+Number(frac.padEnd(2,'0'));
 return Number.isSafeInteger(n)?n:null;
};
const blocked=reason=>({
 version:'v65-shopify-discount-applications',verified:false,reason,
 checkout_trial_allowed:false,order_creation_allowed:false,
 automatic_order_sync:false,discount_amount_verified:false
});
export function v65VerifyDiscountApplications(cart,lineEvidence,shippingEvidence){
 if(lineEvidence?.verified!==true||shippingEvidence?.verified!==true)
  return blocked('shopify_cart_discount_line_or_shipping_unavailable');
 if(!Array.isArray(cart?.discountApplications)||
   cart.discountApplications.length>100)
  return blocked('shopify_discount_applications_missing_or_too_many');
 const line=lineEvidence?.line_totals?.allocated_discount_cents;
 const shipping=shippingEvidence?.shipping_discount_cents;
 if(!Number.isSafeInteger(line)||line<0||
   !Number.isSafeInteger(shipping)||shipping<0)
  return blocked('shopify_discount_allocation_totals_invalid');
 let appLine=0,appShipping=0;
 for(const app of cart.discountApplications){
  const amount=parse(app?.totalAllocatedAmount);
  if(amount===null||!['LINE_ITEM','SHIPPING_LINE'].includes(app?.targetType))
    return blocked('shopify_discount_application_target_or_currency_invalid');
  if(app.targetType==='LINE_ITEM')appLine+=amount;
  else appShipping+=amount;
  if(![appLine,appShipping].every(Number.isSafeInteger))
    return blocked('shopify_discount_application_overflow');
 }
 if(appLine!==line||appShipping!==shipping)
  return blocked('shopify_discount_application_allocation_total_mismatch');
 return {
  version:'v65-shopify-discount-applications',verified:true,
  application_count:cart.discountApplications.length,
  product_discount_cents:appLine,shipping_discount_cents:appShipping,
  total_applied_discount_cents:appLine+appShipping,
  // This verifies the current Storefront cart allocations, not final order
  // tax or the correctness of Admin orderCreate financial fields.
  discount_amount_verified:false,
  checkout_trial_allowed:true,order_creation_allowed:false,
  automatic_order_sync:false
 };
}
