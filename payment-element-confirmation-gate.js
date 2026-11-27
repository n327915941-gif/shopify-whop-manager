// Experimental PaymentElement confirmation-token admission.
// Pure validation / state transition planner. Does NOT create payments.
// Tokens must never be written into logs, Shopify metafields or diagnostics.
const validId=(prefix,value)=>new RegExp('^'+prefix+'_[A-Za-z0-9]{1,160}$').test(String(value||''));
export function inspectPaymentElementConfirmation({
  intent,token,accountId,storeId,quoteProofVerified=false,
  amountCents,nowSeconds=Math.floor(Date.now()/1000)
}){
  const denied=(reason)=>({ok:false,reason,read_only:true,
    payment_attempted:false,shopify_order_created:false,
    automatic_retry_allowed:false});
  if(!validId('ctok',token))return denied('CONFIRMATION_TOKEN_INVALID');
  if(!/^biz_[A-Za-z0-9]{1,160}$/.test(String(accountId||''))||
     !/^[A-Za-z0-9_-]{1,64}$/.test(String(storeId||'')))
    return denied('PAYMENT_ELEMENT_ACCOUNT_OR_STORE_INVALID');
  if(intent?.v!==2||intent?.store!==storeId||
     !/^[a-f0-9]{64}$/.test(String(intent.quote_hash||''))||
     intent.currency!=='USD'||!Number.isSafeInteger(amountCents)||
     amountCents<1||amountCents!==intent.total_cents)
    return denied('PAYMENT_ELEMENT_INTENT_OR_AMOUNT_MISMATCH');
  if(!quoteProofVerified)return denied('FRESH_SHOPIFY_QUOTE_REQUIRED');
  if(intent.state==='payment_confirmation_preparing'||
     intent.state==='payment_confirmation_unknown')
    return denied('PAYMENT_CONFIRMATION_LOCKED_NO_RETRY');
  if(intent.state==='variant_payment_verified'||
     intent.state==='order_create_preparing'||intent.state==='order_created')
    return denied('PAYMENT_ALREADY_RECORDED_NO_RETRY');
  if(!['quoted','variant_created'].includes(intent.state))
    return denied('INTENT_NOT_AVAILABLE_FOR_PAYMENT_CONFIRMATION');
  if(!Number.isSafeInteger(nowSeconds)||nowSeconds<=0)
    return denied('CLOCK_INVALID');
  return {ok:true,read_only:true,confirmation_token_shape_valid:true,
    proposed_state:'payment_confirmation_preparing',
    unknown_outcome_state:'payment_confirmation_unknown',
    compare_digest_required:true,one_time_only:true,
    amount_cents:amountCents,currency:'USD',
    payment_attempted:false,shopify_order_created:false,
    automatic_retry_allowed:false,
    next_requirement:'SERVER_PAYMENT_CREATE_API_AND_IDEMPOTENCY_NOT_ENABLED'};
}
