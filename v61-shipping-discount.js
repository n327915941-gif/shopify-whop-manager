// V61: Shopify Storefront delivery-group discount evidence only.
// This never claims shipping costs/taxes are final Admin OrderCreate amounts.
const parseMoney=m=>{
 if(m?.currencyCode!=='USD'||typeof m.amount!=='string'||
  !/^\d{1,10}(?:\.\d{1,2})?$/.test(m.amount))return null;
 const [whole,decimal='']=m.amount.split('.');
 const cents=Number(whole)*100+Number(decimal.padEnd(2,'0'));
 return Number.isSafeInteger(cents)?cents:null;
};
const fail=reason=>({version:'v61-shipping-discount-evidence',
 verified:false,reason,order_creation_allowed:false,
 automatic_order_sync:false,discount_amount_verified:false,
 tax_amount_verified:false});
export function v61VerifyDeliveryDiscounts(groups,expectedHandles){
 if(!Array.isArray(groups)||groups.length<1||groups.length>10)
  return fail('shopify_delivery_groups_unavailable');
 if(expectedHandles!=null&&
   (!Array.isArray(expectedHandles)||expectedHandles.length!==groups.length))
  return fail('selected_delivery_handles_mismatch');
 let gross=0,discount=0,net=0;
 const out=[];
 for(let i=0;i<groups.length;i++){
  const g=groups[i],selected=g?.selectedDeliveryOption;
  if(!selected||typeof selected.handle!=='string'||
    (expectedHandles&&selected.handle!==expectedHandles[i])||
    !Array.isArray(g.deliveryOptions)||
    !g.deliveryOptions.some(x=>x.handle===selected.handle))
   return fail('selected_shipping_option_unverified');
  const cost=parseMoney(selected.estimatedCost);
  const allocations=g.discountAllocations;
  if(cost===null||!Array.isArray(allocations))
   return fail('shipping_discount_evidence_missing');
  let off=0;
  for(const alloc of allocations){
   const n=parseMoney(alloc?.discountedAmount);
   if(n===null||alloc?.targetType!=='SHIPPING_LINE')
    return fail('shipping_allocation_invalid_or_wrong_target');
   off+=n;
   if(!Number.isSafeInteger(off))
    return fail('shipping_money_overflow');
  }
  if(off>cost)return fail('shipping_discount_exceeds_selected_cost');
  gross+=cost;discount+=off;net+=cost-off;
  if(![gross,discount,net].every(Number.isSafeInteger))
   return fail('shipping_money_overflow');
  out.push({group_index:i,selected_handle:selected.handle,
    gross_cents:cost,shipping_discount_cents:off,net_cents:cost-off});
 }
 return {version:'v61-shipping-discount-evidence',verified:true,
  shipping_gross_cents:gross,shipping_discount_cents:discount,
  shipping_net_cents:net,groups:out,
  // Shopify Storefront estimated values never independently prove final tax.
  discount_amount_verified:false,tax_amount_verified:false,
  order_creation_allowed:false,automatic_order_sync:false};
}
