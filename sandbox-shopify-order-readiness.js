// Readiness assessment for Shopify paid order creation from a v2 cart intent.
// Pure / redacted / read only: never decrypt customer or manufacture tax lines.
export function inspectSandboxShopifyOrderReadiness({record,receiptEvidence}){
  const blockers=[],verified=[];
  const add=k=>{if(!blockers.includes(k))blockers.push(k);};
  if(record?.v!==2||
     !/^[a-f0-9]{64}$/.test(String(record?.quote_hash||''))||
     !['variant_created','variant_payment_verified'].includes(record?.state))
    add('INTENT_STATE_OR_DIGEST_NOT_RECONCILED');
  else verified.push('shopify_intent_ledger');
  const amounts=['subtotal_cents','shipping_cents','tax_cents',
    'discount_cents','total_cents'];
  const moneyOk=amounts.every(k=>Number.isSafeInteger(record?.[k])&&
    record[k]>=0 &&record[k]<=100000000);
  if(!moneyOk||record.total_cents<=0||
     record.subtotal_cents+record.shipping_cents+
       record.tax_cents-record.discount_cents!==record.total_cents)
    add('SHOPIFY_AMOUNT_EQUATION_NOT_VERIFIED');
  else verified.push('shopify_total_equation');
  if(record?.currency!=='USD')add('SHOPIFY_CURRENCY_NOT_USD');
  if(!Array.isArray(record?.items)||record.items.length<1||
     record.items.length>25||
     record.items.some(x=>!/^\d+$/.test(String(x.variantId||''))||
       !Number.isSafeInteger(x.quantity)||x.quantity<=0))
    add('SHOPIFY_LINE_ITEMS_INVALID');
  else verified.push('shopify_item_identity');
  const selections=record?.selected_shipping;
  if(!Array.isArray(selections)||selections.length<1||
     selections.some(x=>typeof x.title!=='string'||!x.title.trim()||
       !Number.isSafeInteger(x.price_cents)||x.price_cents<0)||
     selections.reduce((sum,x)=>sum+x.price_cents,0)!==record?.shipping_cents)
    add('SHOPIFY_SHIPPING_BREAKDOWN_UNVERIFIED');
  else verified.push('shopify_shipping_totals');
  if(record?.sealed_customer?.version!==1||
     typeof record.sealed_customer.ciphertext!=='string'||
     !record.sealed_customer.ciphertext||
     typeof record.sealed_customer.iv!=='string')
    add('ENCRYPTED_CUSTOMER_SNAPSHOT_MISSING');
  // Buyer data exists only as an encrypted snapshot; do not decrypt in a status API.
  add('CUSTOMER_DELIVERY_DATA_NOT_INDEPENDENTLY_VALIDATED');
  // New intents may carry immutable Shopify Storefront per-line cost evidence.
  // Existing intents remain blocked: never reconstruct prices from a total.
  const prices=record?.line_price_snapshot;
  const items=record?.items;
  const pricesVerified=prices?.source==='shopify_storefront_cart_line_cost'&&
    Array.isArray(prices.items)&&Array.isArray(items)&&
    prices.items.length===items.length&&
    new Set(items.map(item=>String(item.variantId))).size===items.length&&
    new Set(prices.items.map(row=>String(row.variantId))).size===prices.items.length&&
    prices.subtotal_cents===record?.subtotal_cents&&
    items.every(item=>prices.items.some(row=>
      row.variantId===item.variantId && row.quantity===item.quantity &&
      Number.isSafeInteger(row.unit_price_cents)&&row.unit_price_cents>=0&&
      row.subtotal_cents===row.unit_price_cents*row.quantity)) &&
    prices.items.reduce((n,row)=>n+row.subtotal_cents,0)===record?.subtotal_cents;
  if(pricesVerified)verified.push('shopify_line_unit_price_snapshot');
  else add('VERIFIED_UNIT_PRICE_SNAPSHOT_REQUIRED');
  if(record?.tax_cents>0)add('VERIFIED_TAX_RATE_LINE_BREAKDOWN_REQUIRED');
  if(record?.discount_cents>0)add('VERIFIED_DISCOUNT_ALLOCATION_REQUIRED');
  if(record?.state!=='variant_payment_verified'||!/^pay_[A-Za-z0-9]+$/.test(
    String(record?.payment_id||''))||
     record?.payment_amount_cents!==record?.total_cents)
    add('PERSISTED_PAYMENT_RECEIPT_REQUIRED');
  const expectedIntent=/^[a-f0-9]{64}$/.test(String(record?.quote_hash||''))?
    'ci_'+record.quote_hash.slice(0,56):null;
  const receiptMatches=receiptEvidence?.ok===true&&
    receiptEvidence.intent_id===expectedIntent&&
    receiptEvidence.payment_id===record?.payment_id&&
    receiptEvidence.variant_id===record?.variant_id&&
    receiptEvidence.amount_cents===record?.total_cents&&
    record?.payment_variant_id===record?.variant_id;
  if(!receiptMatches)add('FRESH_WHOP_RECEIPT_EVIDENCE_REQUIRED');
  else verified.push('provider_plan_payment_quote_evidence');
  // Blocking until fully tested. An external payment is not a Shopify order lock.
  add('SIGNED_WEBHOOK_TO_INTENT_BINDING_NOT_IMPLEMENTED');
  add('SHOPIFY_ORDER_CAS_IDEMPOTENCY_NOT_IMPLEMENTED');
  add('SHOPIFY_PAID_ORDER_SCHEMA_AND_READBACK_NOT_VERIFIED');
  return {ok:false,read_only:true,
    order_creation_allowed:false,automatic_order_sync:false,
    shopify_order_created:false,
    total_cents:moneyOk?record.total_cents:null,
    items_count:Array.isArray(record?.items)?record.items.length:0,
    verified,blockers,
    next_requirement:'COMPLETE_SOURCE_VERIFIED_FINANCIAL_SNAPSHOT_AND_ORDER_CAS'};
}
