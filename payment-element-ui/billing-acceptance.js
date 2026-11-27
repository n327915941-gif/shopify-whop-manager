// Read-only validation for the merchant's existing Production component preview.
// No SDK calls, tokens, card data, storage, or customer information in results.
export const managerOrigin='https://whop-to-shopify.n327915941.workers.dev';
export function inspectBillingAcceptance(data){
  if(data?.kind!=='production-billing-acceptance-v1'||
    !/^[a-f0-9-]{36}$/.test(String(data.request_id||''))||
    typeof data.billingSameAsShipping!=='boolean')return null;
  const text=(v,max=250)=>typeof v==='string'&&v.length<=max?v.trim():'';
  const address=raw=>({
    name:text(raw?.name),line1:text(raw?.line1),line2:text(raw?.line2),
    city:text(raw?.city),state:text(raw?.state,2),postal_code:text(raw?.postal_code,10),
    country:text(raw?.country,2)
  });
  const shipping=address(data.shipping_address);
  const billing=address(data.billing_address);
  const complete=a=>!!(a.name&&a.line1&&a.city&&/^[A-Z]{2}$/.test(a.state)&&
    /^\d{5}(?:-\d{4})?$/.test(a.postal_code)&&a.country==='US');
  const email=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(data.email));
  const shippingValid=complete(shipping),billingValid=complete(billing);
  const same=Object.keys(shipping).every(k=>shipping[k]===billing[k]);
  const sourceValid=!data.billingSameAsShipping||same;
  return {kind:'production-billing-acceptance-result-v1',request_id:data.request_id,
    email_received:email,shipping_fields_valid:shippingValid,billing_fields_valid:billingValid,
    billing_source_valid:sourceValid,local_validation_passed:email&&shippingValid&&billingValid&&sourceValid,
    provider_submission_attempted:false,token_created:false,payment_attempted:false};
}
