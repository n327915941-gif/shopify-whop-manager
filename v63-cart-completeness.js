// V63 read-only Shopify Storefront cart completeness and item discount checks.
// Shopify pagination/aggregate quantity MUST be verified; first:25 never
// proves no additional lines unless pageInfo confirms no further pages.
const fail=reason=>({version:'v63-shopify-cart-completeness',
 verified:false,reason,order_creation_allowed:false,
 automatic_order_sync:false,automatic_retry_allowed:false,
 tax_verified:false,discount_fully_verified:false});
const money=m=>{
 if(m?.currencyCode!=='USD'||typeof m.amount!=='string'||
    !/^\d{1,10}(?:\.\d{1,2})?$/.test(m.amount))return null;
 const [a,b='']=m.amount.split('.');
 const n=Number(a)*100+Number(b.padEnd(2,'0'));
 return Number.isSafeInteger(n)?n:null;
};
export function v63VerifyCartCompleteness(cart,requested){
 const edges=cart?.lines?.edges;
 if(!Array.isArray(edges)||edges.length===0||
    !Array.isArray(requested?.items)||requested.items.length===0||
    cart?.lines?.pageInfo?.hasNextPage!==false||
    !Number.isSafeInteger(cart?.totalQuantity))
  return fail('shopify_cart_line_pagination_or_quantity_unverified');
 let expected=0,actual=0,allocated=0,observedDifference=0;
 for(const item of requested.items){
  if(!/^\d{1,20}$/.test(String(item?.variantId??''))||
    !Number.isSafeInteger(item.quantity)||item.quantity<1||item.quantity>99)
   return fail('requested_cart_item_invalid');
  expected+=item.quantity;
 }
 for(const edge of edges){
  const line=edge?.node;
  const qty=line?.quantity;
  if(!Number.isSafeInteger(qty)||qty<1)return fail('shopify_cart_line_quantity_invalid');
  actual+=qty;
  const subtotal=money(line?.cost?.subtotalAmount);
  const total=money(line?.cost?.totalAmount);
  if(subtotal===null||total===null||total>subtotal)
   return fail('shopify_cart_line_prices_unverified');
  const alloc=line?.discountAllocations;
  if(!Array.isArray(alloc))return fail('shopify_line_discount_allocations_unavailable');
  let sum=0;
  for(const item of alloc){
   const n=money(item?.discountedAmount);
   if(n===null||item.targetType!=='LINE_ITEM')
    return fail('shopify_line_discount_allocation_target_or_amount_invalid');
   sum+=n;
   if(!Number.isSafeInteger(sum))return fail('shopify_line_discount_allocation_overflow');
  }
  if(sum>subtotal-total)
   return fail('shopify_line_allocations_exceed_observed_price_reduction');
  allocated+=sum;observedDifference+=subtotal-total;
 }
 if(![expected,actual,allocated,observedDifference].every(Number.isSafeInteger))
   return fail('shopify_cart_money_or_quantity_overflow');
 if(expected!==actual||cart.totalQuantity!==actual)
   return fail('shopify_cart_total_quantity_mismatch');
 return {version:'v63-shopify-cart-completeness',verified:true,
  total_quantity:actual,line_count:edges.length,
  observed_line_price_reduction_cents:observedDifference,
  observed_allocations_cents:allocated,
  unclassified_line_price_difference_cents:observedDifference-allocated,
  // Remaining difference can include pricing effects; classification is
  // deliberately withheld even when the difference is zero.
  discount_fully_verified:false,tax_verified:false,
  order_creation_allowed:false,automatic_order_sync:false,
  automatic_retry_allowed:false};
}
