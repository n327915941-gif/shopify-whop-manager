// Read-only builder for Whop Sandbox Variant creation (POST /api/v1/variants).
// No requests or writes here. Existing checkout-config creation stays disabled
// for locked intents; a variant alone is NOT proof of a payment/cart binding.
const validId=(prefix,v)=>new RegExp('^'+prefix+'_[A-Za-z0-9]+$').test(String(v||''));
export function previewSandboxVariant(args){return previewCheckoutVariant(args,'sandbox');}
export function previewProductionVariant(args){return previewCheckoutVariant(args,'production');}
function previewCheckoutVariant({storeId,store,profile,intentId,record},environment){
  const production=environment==='production';
  if(!/^ci_[a-f0-9]{56}$/.test(String(intentId||''))||
     !validId('biz',profile?.account_id)||!validId('prod',profile?.product_id)||
     profile?.sandbox!==!production||profile?.enabled!==true||
     (production?(record?.environment!=='production'||record?.account_id!==profile.account_id||
       record?.product_id!==profile.product_id):(record?.environment!=null&&record.environment!=='sandbox'))||
     !store?.enabled||store?.whop_profile!==record?.profile||
     record?.store!==storeId||record?.v!==2||
     record?.state!=='quoted'||
     !/^([a-f0-9]{64})$/.test(String(record?.quote_hash||''))||
     intentId!=='ci_'+record.quote_hash.slice(0,56))
    return {ok:false,reason:'SANDBOX_VARIANT_IDENTITY_OR_STATE_INVALID'};
  const x=record;
  // Checkout intent v2 omits duty_cents after quote verification.
  // Missing means zero here because the intent writer rejected nonzero duties.
  // Explicit nonzero, null, or invalid duty fields must still be rejected.
  const duty=x.duty_cents===undefined?0:x.duty_cents;
  const values=[x.subtotal_cents,x.shipping_cents,x.tax_cents,
    x.discount_cents,x.total_cents,duty];
  if(x.currency!=='USD'||values.some(n=>!Number.isSafeInteger(n)||n<0)||
     duty!==0||x.total_cents<1||x.total_cents>100000000||
     x.subtotal_cents+x.shipping_cents+x.tax_cents-x.discount_cents!==x.total_cents||
     !Array.isArray(x.items)||!x.items.length)
    return {ok:false,reason:'SANDBOX_VARIANT_QUOTE_INVALID'};
  if(Number(x.expires_at)<=Date.now()/1000)
    return {ok:false,reason:'SANDBOX_VARIANT_INTENT_EXPIRED'};
  const metadata={
    shopify_intent_id:intentId,shopify_store_id:storeId,
    shopify_quote_digest:x.quote_hash,
    shopify_total_cents:String(x.total_cents),shopify_currency:'USD',
    ...(production?{shopify_checkout_environment:'production'}:{})
  };
  const payload={
    account_id:profile.account_id,product_id:profile.product_id,
    billing_type:'one_time',release_method:'buy_now',
    currency:'usd',initial_price:x.total_cents/100,renewal_price:0,
    visibility:'hidden',allow_multiple_quantity:false,
    unlimited_stock:false,stock:1,
    title:production?'Shopify Checkout':'Shopify Sandbox Checkout',override_tax_type:'inclusive',
    metadata
  };
  return {ok:true,read_only:true,environment,endpoint:'/api/v1/variants',
    request_method:'POST',request_not_sent:true,amount_cents:x.total_cents,
    currency:'USD',payload,
    blockers:['VARIANT_CREATE_NOT_EXECUTED',
      'PAYMENT_RECEIPT_BINDING_TO_INTENT_NOT_YET_VERIFIED',
      'OLD_CHECKOUT_CONFIGURATION_LOCKS_REQUIRE_MANUAL_RECONCILIATION'],
    safe_to_charge:false,shopify_order_created:false};
}

/**
 * Validates a newly-created or re-read Whop Variant against the trusted
 * Shopify quote preview. This is a pure verifier; it makes no API calls and
 * never marks a checkout ready for payment.
 */
export function verifySandboxVariantResponse(variant,preview){
  if(!preview?.ok||preview.request_not_sent!==true)
    return {ok:false,reason:'VARIANT_PREVIEW_UNTRUSTED'};
  const p=preview.payload||{},meta=variant?.metadata;
  if(preview.environment==='production'&&(variant?.sandbox===true||variant?.test===true||variant?.livemode===false))
    return {ok:false,reason:'PROVIDER_TEST_VARIANT_NOT_ACCEPTED',safe_to_charge:false};
  const owner=variant?.account?.id??variant?.account_id;
  const product=variant?.product?.id??variant?.product_id;
  const price=variant?.initial_price_due?.amount;
  const amountCents=typeof price==='string'&&/^\d+(?:\.\d{1,2})?$/.test(price)?
    Math.round(Number(price)*100):null;
  if(!validId('plan',variant?.id)||owner!==p.account_id||
     product!==p.product_id||variant?.billing_type!=='one_time'||
     variant?.release_method!=='buy_now'||variant?.currency!=='usd'||
     variant?.visibility!=='hidden'||variant?.unlimited_stock!==false||
     variant?.allow_multiple_quantity!==false||
     variant?.stock!==1||
     amountCents!==preview.amount_cents||
     Math.round(Number(variant?.initial_price)*100)!==preview.amount_cents||
     Number(variant?.renewal_price)!==0||
     !meta||Object.entries(p.metadata).some(([key,value])=>meta[key]!==value))
    return {ok:false,reason:'VARIANT_RESPONSE_IDENTITY_OR_QUOTE_MISMATCH',
      safe_to_charge:false};
  return {ok:true,variant_id:variant.id,amount_cents:amountCents,
    currency:'USD',metadata_verified:true,account_verified:true,
    product_verified:true,safe_to_charge:false,
    next_requirement:'VERIFY_PAYMENT_TO_VARIANT_AND_SHOPIFY_INTENT_BINDING'};
}
