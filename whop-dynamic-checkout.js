// Sandbox-only builder for a per-Shopify-cart Whop checkout configuration.
// Pure payload builder; exporting it does not charge, create or publish a checkout.
// Provider account/product IDs and amounts come exclusively from trusted server state.
export function buildSandboxCheckoutConfiguration({intentId,record,profile}){
  if(!/^ci_[a-f0-9]{56}$/.test(String(intentId||'')) ||
     profile?.sandbox!==true || !/^biz_[A-Za-z0-9]+$/.test(profile.account_id||'') ||
     !/^prod_[A-Za-z0-9]+$/.test(profile.product_id||''))
    throw Error('SANDBOX_CHECKOUT_IDENTITY_INVALID');
  if(record?.v!==2 || record?.sealed_customer?.version!==1 ||
     record?.state!=='quoted' ||
     record?.currency!=='USD'||!Number.isSafeInteger(record?.total_cents) ||
     record.total_cents<=0 || record.total_cents>100000000 ||
     record?.profile===undefined || !Array.isArray(record?.items) ||
     !record.items.length || !Array.isArray(record?.selected_shipping))
    throw Error('SHOPIFY_CHECKOUT_INTENT_INVALID');
  if(Date.now()/1000>record.expires_at)
    throw Error('SHOPIFY_CHECKOUT_INTENT_EXPIRED');
  if(record.total_cents!==record.subtotal_cents+record.shipping_cents+
      record.tax_cents-record.discount_cents)
    throw Error('SHOPIFY_AMOUNT_COMPONENTS_NOT_RECONCILED');
  if(!/^[a-f0-9]{64}$/.test(record.quote_hash||''))
    throw Error('SHOPIFY_QUOTE_DIGEST_INVALID');
  const amount=(record.total_cents/100).toFixed(2);
  // 2026-11 Whop API uses inline "variant" (formerly "plan").
  const variant={
    product_id:profile.product_id,
    billing_type:'one_time',
    initial_price:Number(amount),
    currency:'usd'
  };
  // Keys are deliberate, bounded metadata. No addresses, emails or API keys.
  const metadata={
    shopify_intent_id:intentId,
    shopify_store_id:record.store,
    shopify_quote_digest:record.quote_hash,
    shopify_total_cents:String(record.total_cents),
    shopify_currency:'USD'
  };
  return {account_id:profile.account_id,mode:'payment',variant,metadata};
}
export function validateDynamicCheckoutResponse(response,expected){
  const id=String(response?.id||'');
  if(!/^ch_[A-Za-z0-9]+$/.test(id))
    throw Error('WHOP_CHECKOUT_CONFIGURATION_ID_UNVERIFIED');
  const planId=String(response?.variant?.id??response?.variant_id??response?.plan?.id??'');
  if(!/^plan_[A-Za-z0-9]+$/.test(planId))
    throw Error('WHOP_DYNAMIC_PLAN_ID_UNVERIFIED');
  const expectedPrice=Number(expected?.variant?.initial_price);
  const reported=Number(response?.variant?.initial_price??response?.plan?.initial_price);
  if(!Number.isFinite(expectedPrice)||!Number.isFinite(reported)||
     Math.round(expectedPrice*100)!==Math.round(reported*100))
    throw Error('WHOP_DYNAMIC_PLAN_AMOUNT_MISMATCH');
  // The create response can omit metadata for read-scope restrictions.
  // Reject conflicting metadata; the final paid receipt MUST echo all fields.
  if(response?.metadata!=null &&
     response.metadata.shopify_intent_id!==expected?.metadata?.shopify_intent_id)
    throw Error('WHOP_CHECKOUT_METADATA_MISMATCH');
  if(response?.account_id!=null && response.account_id!==expected.account_id)
    throw Error('WHOP_CHECKOUT_ACCOUNT_MISMATCH');
  const returnedCurrency=response?.variant?.currency??response?.plan?.currency;
  if(returnedCurrency!=null && String(returnedCurrency).toUpperCase()!=='USD')
    throw Error('WHOP_CHECKOUT_CURRENCY_MISMATCH');
  return {checkout_id:id,plan_id:planId,
    amount_cents:Math.round(reported*100),currency:'USD'};
}
