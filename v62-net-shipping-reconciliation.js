// V62 pure read-only arithmetic: product lines after line allocations +
// shipping net of shipping-target discounts. The remaining residual is NOT
// automatically a tax, duty, discount or rounding adjustment.
const blocked=reason=>({
 version:'v62-net-shipping-reconciliation',verified:false,reason,
 unclassified_residual_cents:null,tax_verified:false,
 order_creation_allowed:false,automatic_order_sync:false,
 automatic_retry_allowed:false
});
export function v62ReconcileNetShippingQuote(quote){
 const lines=quote?.line_cost_evidence,ship=quote?.shipping_discount_evidence;
 const total=quote?.total_cents,product=lines?.line_totals?.total_cents;
 const gross=ship?.shipping_gross_cents,discount=ship?.shipping_discount_cents,
  net=ship?.shipping_net_cents;
 if(lines?.verified!==true||ship?.verified!==true)
  return blocked('independent_shopify_line_or_delivery_evidence_missing');
 if(![total,product,gross,discount,net].every(Number.isSafeInteger)||
   total<0||product<0||gross<0||discount<0||net<0||
   gross-discount!==net)
  return blocked('shopify_price_or_shipping_inconsistent');
 // Ensure the observed delivery option gross is the legacy selected
 // shipping price before its allocations. Never double-count discounts.
 if(quote?.shipping_cents!==gross)
  return blocked('selected_shipping_gross_does_not_match_quote');
 const residual=total-product-net;
 if(!Number.isSafeInteger(residual))
  return blocked('shopify_financial_residual_overflow');
 return {
  version:'v62-net-shipping-reconciliation',verified:true,
  shopify_total_cents:total,product_line_total_cents:product,
  selected_shipping_gross_cents:gross,
  shipping_discount_cents:discount,
  selected_shipping_net_cents:net,
  unclassified_residual_cents:residual,
  // Even 0 does not prove tax/duty/other adjustments are zero.
  residual_classified:false,tax_verified:false,
  duty_verified:false,order_level_discount_verified:false,
  order_creation_allowed:false,automatic_order_sync:false,
  automatic_retry_allowed:false
 };
}
