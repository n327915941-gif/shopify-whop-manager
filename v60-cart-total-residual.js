// V60 — arithmetic ONLY. A residual cannot be classified as tax, discount or
// duty without independent Shopify checkout breakdown.
const fail=reason=>({version:'v60-cart-total-residual',verified:false,reason,
  residual_cents:null,residual_identified:false,
  order_creation_allowed:false,automatic_order_sync:false,
  tax_amount_verified:false,discount_amount_verified:false});
export function v60CartTotalResidual(quote){
 const e=quote?.line_cost_evidence;
 if(e?.verified!==true)return fail('line_cost_evidence_missing');
 const total=quote?.total_cents;
 const shipping=quote?.shipping_cents;
 const line=e.line_totals?.total_cents;
 if(![total,shipping,line].every(Number.isSafeInteger)||
    total<0||shipping<0||line<0)
   return fail('shopify_cart_financial_components_invalid');
 const delta=total-line-shipping;
 if(!Number.isSafeInteger(delta))
   return fail('shopify_cart_total_residual_overflow');
 return {version:'v60-cart-total-residual',verified:true,
  line_total_cents:line,shipping_cents:shipping,
  shopify_cart_total_cents:total,residual_cents:delta,
  residual_identified:false,
  // This delta may represent discounts, taxes, duties, pricing rules,
  // shipping adjustments, or a combination thereof. Zero is not proof
  // taxes and discounts were independently verified.
  classification:'unattributed_checkout_adjustments',
  order_creation_allowed:false,automatic_order_sync:false,
  tax_amount_verified:false,discount_amount_verified:false};
}
