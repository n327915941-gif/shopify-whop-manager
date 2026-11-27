// Read-only Whop Sandbox payment/variant/Shopify intent correlation.
// This function is evidence gathering ONLY. It cannot authorize a charge,
// set Shopify paid status, change the intent ledger, or create an order.
const cents=money=>{
  if(!money||String(money.currency||'').toLowerCase()!=='usd')return null;
  const raw=String(money.amount??'');
  if(!/^(?:0|[1-9][0-9]{0,8})(?:\.[0-9]{1,2})?$/.test(raw))return null;
  const [whole,fraction='']=raw.split('.');
  const n=Number(whole)*100+Number(fraction.padEnd(2,'0'));
  return Number.isSafeInteger(n)&&n>=0?n:null;
};
const planPrice=price=>{
  if(typeof price!=='number' && typeof price!=='string')return null;
  const raw=String(price);
  if(!/^(?:0|[1-9][0-9]{0,6})(?:\.[0-9]{1,2})?$/.test(raw))return null;
  const [whole,fraction='']=raw.split('.');
  return Number(whole)*100+Number(fraction.padEnd(2,'0'));
};
const matchMetadata=(metadata,expected)=>metadata&&typeof metadata==='object'&&
  Object.entries(expected).every(([key,value])=>metadata[key]===value);
export function inspectSandboxVariantPayment({
  payment,variant,record,profile,intentId,storeId,paymentId
}){
  const blockers=[];
  const add=code=>{if(!blockers.includes(code))blockers.push(code);};
  const digest=String(record?.quote_hash||'');
  const savedPlan=String(record?.variant_id||'');
  const expectedMeta={
    shopify_intent_id:intentId,shopify_store_id:storeId,
    shopify_quote_digest:digest,
    shopify_total_cents:String(record?.total_cents),
    shopify_currency:'USD'
  };
  if(!['variant_created','payment_confirmation_submitted','variant_payment_verified'].includes(record?.state)||
     !/^plan_[A-Za-z0-9]+$/.test(savedPlan)||
     !/^ci_[a-f0-9]{56}$/.test(String(intentId||''))||
     !/^[a-f0-9]{64}$/.test(digest)||
     intentId!=='ci_'+digest.slice(0,56)||
     record?.store!==storeId||!Number.isSafeInteger(record?.total_cents)||
     record.total_cents<1||record.variant_amount_cents!==record.total_cents)
    add('SHOPIFY_VARIANT_INTENT_NOT_VERIFIED');
  if(variant?.id!==savedPlan||variant?.account?.id!==profile?.account_id||
     variant?.product?.id!==profile?.product_id||
     variant?.billing_type!=='one_time'||variant?.currency!=='usd'||
     planPrice(variant?.initial_price)!==record?.total_cents)
    add('VARIANT_IDENTITY_OR_PRICE_MISMATCH');
  if(!matchMetadata(variant?.metadata,expectedMeta))
    add('VARIANT_INTENT_METADATA_MISMATCH');
  if(!/^pay_[A-Za-z0-9]{1,100}$/.test(String(payment?.id||''))||
     (paymentId!=null && payment?.id!==paymentId))
    add('PAYMENT_ID_INVALID');
  if(payment?.status!=='paid'||payment?.substatus!=='succeeded'||
     !payment?.paid_at)
    add('PAYMENT_NOT_FINAL_PAID');
  if(payment?.account_id!==profile?.account_id)
    add('PAYMENT_ACCOUNT_MISMATCH');
  if(payment?.product_id!==profile?.product_id)
    add('PAYMENT_PRODUCT_MISMATCH');
  if(payment?.variant_id!==savedPlan)
    add('PAYMENT_VARIANT_MISMATCH');
  if(['payment_confirmation_submitted','variant_payment_verified'].includes(record?.state)&&
     (record.payment_id!==payment?.id||
      record.payment_amount_cents!==record.total_cents||
      record.payment_variant_id!==savedPlan))
    add('RECORDED_PAYMENT_IDENTITY_MISMATCH');
  // Presentment is buyer currency; settlement totals can be converted.
  const amount=cents(payment?.presentment_total);
  if(amount!==record?.total_cents)add('PAYMENT_PRESENTMENT_TOTAL_MISMATCH');
  // Reject absent refund evidence. Whop can return null for unobservable data.
  const refund=cents(payment?.presentment_refunded_amount);
  if(refund!==0||payment?.refunded_at!=null||
     payment?.auto_refunded===true)
    add('PAYMENT_REFUND_STATUS_NOT_VERIFIED');
  // Payment metadata is not guaranteed to copy variant metadata. When present,
  // conflicting Shopify keys must fail; exact intent is proven by re-reading
  // the provider-owned variant ID and the immutable Shopify ledger binding.
  if(payment?.metadata!=null&&typeof payment.metadata==='object'){
    for(const [key,value] of Object.entries(expectedMeta)){
      if(Object.prototype.hasOwnProperty.call(payment.metadata,key)&&
         payment.metadata[key]!==value){
        add('PAYMENT_METADATA_CONFLICT');break;
      }
    }
  }else if(payment?.metadata!=null){
    add('PAYMENT_METADATA_UNEXPECTED');
  }
  return {
    ok:blockers.length===0,read_only:true,
    correlation_evidence_complete:blockers.length===0,
    intent_id:intentId,variant_id:savedPlan,
    payment_id:/^pay_[A-Za-z0-9]{1,100}$/.test(String(payment?.id||''))?
      payment.id:null,
    amount_cents:amount,blockers,
    verified_evidence:['shopify_intent','provider_variant','provider_payment'],
    shopify_order_created:false,shopify_paid_marked:false,
    safe_to_create_order:false,automatic_order_sync:false,
    note:'Read-only evidence. Buyer, webhook authenticity and Shopify order idempotency not verified.'
  };
}
