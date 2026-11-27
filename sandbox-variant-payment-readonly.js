// Read-only verification of Whop Sandbox payment identity for a per-cart
// Variant. Never writes Shopify ledger, creates an order, or enables payment.
const moneyCents=m=>{
  if(!m||String(m.currency||'').toLowerCase()!=='usd')return null;
  const v=String(m.amount??'');
  if(!/^(0|[1-9][0-9]{0,8})(?:\.[0-9]{1,2})?$/.test(v))return null;
  const [whole,frac='']=v.split('.');
  const cents=Number(whole)*100+Number(frac.padEnd(2,'0'));
  return Number.isSafeInteger(cents)?cents:null;
};
export function inspectSandboxVariantPayment({payment,record,profile,intentId,storeId}){
  const blockers=[];
  if(record?.state!=='variant_created'||
     !/^plan_[A-Za-z0-9]+$/.test(String(record?.variant_id||''))||
     !/^ci_[a-f0-9]{56}$/.test(String(intentId||''))||
     !/^([a-f0-9]{64})$/.test(String(record?.quote_hash||''))||
     intentId!=='ci_'+record.quote_hash.slice(0,56)||
     record.store!==storeId)
    blockers.push('SHOPIFY_VARIANT_INTENT_NOT_VERIFIED');
  if(payment?.id==null||!/^pay_[A-Za-z0-9]+$/.test(String(payment.id)))
    blockers.push('PAYMENT_ID_INVALID');
  if(payment?.status!=='paid'||payment?.substatus!=='succeeded')
    blockers.push('PAYMENT_NOT_FINAL_PAID');
  if(payment?.account_id!==profile?.account_id)
    blockers.push('PAYMENT_ACCOUNT_MISMATCH');
  if(payment?.product_id!==profile?.product_id)
    blockers.push('PAYMENT_PRODUCT_MISMATCH');
  if(payment?.variant_id!==record?.variant_id)
    blockers.push('PAYMENT_VARIANT_MISMATCH');
  if(moneyCents(payment?.total)!==record?.total_cents)
    blockers.push('PAYMENT_TOTAL_MISMATCH');
  if(moneyCents(payment?.refunded_amount)!==0 ||
     moneyCents(payment?.tax_refunded_amount)!==0)
    blockers.push('PAYMENT_REFUND_STATUS_NOT_VERIFIED');
  const metadata=payment?.metadata;
  for(const [k,expected] of Object.entries({
    shopify_intent_id:intentId,shopify_store_id:storeId,
    shopify_quote_digest:record?.quote_hash,
    shopify_total_cents:String(record?.total_cents),
    shopify_currency:'USD'
  })){
    if(!metadata||metadata[k]!==expected){
      blockers.push('PAYMENT_INTENT_METADATA_NOT_VERIFIED');break;
    }
  }
  return {ok:blockers.length===0,read_only:true,
    payment_id:/^pay_[A-Za-z0-9]+$/.test(String(payment?.id||''))?payment.id:null,
    intent_id:intentId,variant_id:record?.variant_id||null,
    amount_cents:moneyCents(payment?.total),
    blockers,shopify_order_created:false,shopify_paid_marked:false,
    safe_to_create_order:false,
    note:'Diagnostic evidence only; separate buyer, webhook and order-dedup verification required'};
}
