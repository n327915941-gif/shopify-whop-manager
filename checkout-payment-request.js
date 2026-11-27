// Shared pure Whop payment request construction. Callers must establish provider
// authorization, final quote and an atomic payment claim before any network call.
import {whopApiBase} from './checkout-environment.js';
export function buildCheckoutPaymentRequest({environment,profile,record,confirmationToken,whopBuyer,intentId,storeId}){
  const base=whopApiBase(profile,environment);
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
          shopify_total_cents:String(record.total_cents)}
      }
  };
}
