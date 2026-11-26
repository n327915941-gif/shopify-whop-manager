// V64 — fail-closed Shopify quote evidence gate for Whop metadata trial.
// This is NOT Admin OrderCreate readiness or final tax assessment.
const deny=(blockers)=>({
 version:'v64-shopify-quote-gate',verified:false,
 checkout_trial_allowed:false,proof_issuance_allowed:false,
 order_creation_allowed:false,automatic_order_sync:false,
 blockers:[...new Set(blockers)]
});
export function v64ShopifyQuoteGate(quote){
 const issues=[];
 if(quote?.ready!==true||quote?.total_estimated!==false||
    quote?.shipping_complete!==true||quote?.currency!=='USD'||
    !Number.isSafeInteger(quote?.total_cents)||quote.total_cents<1)
  issues.push('shopify_nonestimated_delivery_quote_required');
 if(quote?.discount?.status==='invalid_or_inapplicable')
  issues.push('discount_invalid_or_unavailable');
 if(quote?.line_cost_evidence?.verified!==true)
  issues.push('shopify_line_costs_unverified');
 if(quote?.cart_completeness_evidence?.verified!==true)
  issues.push('shopify_cart_lines_or_discount_integrity_unverified');
 if(quote?.shipping_discount_evidence?.verified!==true)
  issues.push('shopify_shipping_discount_allocations_unverified');
 if(quote?.discount_application_evidence?.verified!==true)
  issues.push('shopify_discount_application_totals_unverified');
 if(quote?.net_shipping_reconciliation?.verified!==true)
  issues.push('shopify_net_shipping_reconciliation_unverified');
 // Residual may contain taxes / duties. A zero residual does not prove them
 // final, but nonzero residual is not by itself grounds to invent a tax.
 if(issues.length)return deny(issues);
 return {
  version:'v64-shopify-quote-gate',verified:true,
  checkout_trial_allowed:true,proof_issuance_allowed:true,
  order_creation_allowed:false,automatic_order_sync:false,
  final_tax_verified:false,admin_order_payload_verified:false,
  residual_classified:false,blockers:[]
 };
}
