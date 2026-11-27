// Shared pure Whop payment request construction. Callers must establish provider
// authorization, final quote and an atomic payment claim before any network call.
import {whopApiBase} from './checkout-environment.js';
export function buildCheckoutPaymentRequest({environment,profile,record,confirmationToken,whopBuyer,intentId,storeId}){
  const base=whopApiBase(profile,environment);
  // Production requests and receipt evidence must identify the same
  // immutable merchant, environment, amount and Shopify quote.
  if(environment==='production'&&(
    profile?.enabled!==true||record?.environment!=='production'||
    record?.account_id!==profile.account_id||record?.product_id!==profile.product_id||
    record?.store!==storeId||!/^plan_[A-Za-z0-9]+$/.test(record?.variant_id||'')||
    !/^[a-f0-9]{64}$/.test(record?.quote_hash||'')||
    intentId!=='ci_'+record.quote_hash.slice(0,56)||
    !Number.isSafeInteger(record?.total_cents)||record.total_cents<1||
    record.variant_amount_cents!==record.total_cents))
    throw Error('PRODUCTION_PAYMENT_QUOTE_BINDING_MISMATCH');
  return {url:base+'/payments',idempotencyKey:'shopify-'+environment+'-ctok-'+intentId,
    body:{
        account_id:profile.account_id,variant_id:record.variant_id,
        confirmation_token:confirmationToken,apply_surcharge:false,
        email:whopBuyer.email,
        // Card confirmation tokens carry the billing address from the hosted SDK.
        // Whop's create-payment billing_address field is exclusively for PayPal.
        shipping_address:whopBuyer.shipping_address,
        metadata:{shopify_intent_id:intentId,
          shopify_store_id:storeId,shopify_quote_digest:record.quote_hash,
          shopify_total_cents:String(record.total_cents),
          ...(environment==='production'?{shopify_currency:'USD',shopify_checkout_environment:'production'}:{})}
      }
  };
}
