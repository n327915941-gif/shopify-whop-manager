// Explicit template opt-in only. Platform defaults do not imply express opt-in.
// Provider and device availability are separate conditions.
export function selectedExpressMethods(configuration){
  if(!configuration||!Array.isArray(configuration.enabled)||!Array.isArray(configuration.disabled)||
     typeof configuration.include_platform_defaults!=='boolean')return [];
  // Apple Pay is intentionally disabled for this integration, even if selected in Whop.
  return ['google_pay'].filter(method=>configuration.enabled.includes(method)&&!configuration.disabled.includes(method));
}

// This checks agreement with the browser's reported sheet amount, not a
// provider receipt. The existing signed intent and payment executor remain mandatory.
export function validateRegionalWalletFinalQuote({quote,form,methods}){
  const reject=reason=>({ok:false,reason});
  if(form?.wallet_type!=='google_pay'||!Array.isArray(methods)||!methods.includes(form.wallet_type))
    return reject('WALLET_METHOD_NO_LONGER_SELECTED');
  if(!Number.isSafeInteger(form.wallet_amount_cents)||form.wallet_amount_cents<1||
    quote?.currency!=='USD'||quote.ready!==true||quote.payment_reconciliation_ready!==true||
    quote.total_estimated!==false||!Array.isArray(quote.quote_blockers)||quote.quote_blockers.length)
    return reject('WALLET_FINAL_QUOTE_UNVERIFIED');
  const handles=form.shippingHandles,groups=quote.shipping_groups;
  if(!Array.isArray(handles)||handles.length!==1||typeof handles[0]!=='string'||!handles[0]||
    !Array.isArray(groups)||groups.length!==1||groups[0].selected_handle!==handles[0])
    return reject('WALLET_FINAL_SHIPPING_CHANGED');
  if(quote.total_cents!==form.wallet_amount_cents)
    return reject('WALLET_FINAL_AMOUNT_CHANGED');
  return {ok:true,amount_cents:quote.total_cents};
}
