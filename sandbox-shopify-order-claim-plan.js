// Pure CAS state planner for a future Shopify orderCreate integration.
// Never performs Shopify writes. Unknown provider outcomes must remain locked.
// Requires complete and separately verified Sandbox order evidence.
const valid=(prefix,id)=>new RegExp('^'+prefix+'_[A-Za-z0-9]+$').test(String(id||''));
const reject=(reason)=>({ok:false,read_only:true,reason,
  can_retry_order_create:false,order_creation_allowed:false});
export function planSandboxShopifyOrderClaim({
  record,orderEvidence,storeId,intentId,paymentId
}){
  if(record?.v!==2||record?.store!==storeId||
     !/^ci_[a-f0-9]{56}$/.test(String(intentId||''))||
     !/^[a-f0-9]{64}$/.test(String(record?.quote_hash||''))||
     intentId!=='ci_'+record.quote_hash.slice(0,56)||
     !valid('pay',paymentId)||
     record?.payment_id!==paymentId||
     record?.payment_amount_cents!==record.total_cents||
     !valid('plan',record?.variant_id)||
     record?.payment_variant_id!==record.variant_id)
    return reject('ORDER_CLAIM_IDENTITY_OR_PAYMENT_MISMATCH');
  if(record.state==='order_created')
    return {ok:false,read_only:true,reason:'ORDER_ALREADY_CREATED',
      shopify_order_id:record.shopify_order_id||null,
      can_retry_order_create:false,order_creation_allowed:false};
  if(record.state==='order_create_preparing'||
     record.state==='order_create_unknown')
    return reject('ORDER_CREATE_ALREADY_CLAIMED_RECONCILIATION_REQUIRED');
  if(record.state!=='variant_payment_verified')
    return reject('PAID_RECEIPT_NOT_READY_FOR_ORDER_CLAIM');
  // The order adapter is still not live-validated. A preview is not enough.
  if(orderEvidence?.ok!==true||
     orderEvidence?.schema_validated!==true||
     orderEvidence?.buyer_and_tax_verified!==true||
     orderEvidence?.order_idempotency_readback_verified!==true)
    return reject('ORDER_EVIDENCE_OR_SCHEMA_NOT_LIVE_VERIFIED');
  return {ok:true,read_only:true,preparing_state:'order_create_preparing',
    intended_transition:'variant_payment_verified -> order_create_preparing',
    compare_digest_required:true,order_creation_allowed:false,
    can_retry_order_create:false,
    unknown_provider_result_state:'order_create_unknown',
    next_requirement:'IMPLEMENT_SHOPIFY_ORDER_CREATE_AFTER_LIVE_SCHEMA_AND_RECEIPT_TEST'};
}
