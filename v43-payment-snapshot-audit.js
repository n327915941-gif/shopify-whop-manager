// V43 – private snapshot recovery audit after independently verified Whop payment.
// This file NEVER makes a Shopify order or discloses decrypted buyer details.
import {v39PaymentAudit} from './v39-payment-audit.js';
import {v38VerifyQuoteProof,v38IssueQuoteProof} from './v38-shopify-quote-proof.js';
import {v41ReadShopifySnapshot} from './v41-shopify-snapshot.js';
const fail=(base,reason)=>({...base,version:'v43-payment-snapshot-audit',
  checkout_snapshot_verified:false,checkout_snapshot_reason:reason,
  order_creation_allowed:false,automatic_order_sync:false,
  blockers:[...new Set([...(base.blockers||[]),reason])]});
export async function v43PaymentSnapshotAudit({
 secret,reference,paymentId,stores,whops,requestFetch=fetch,now=Date.now(),historicalAudit=false
}){
 const audit=await v39PaymentAudit({secret,reference,paymentId,stores,whops,requestFetch,now,historicalAudit});
 if(audit.payment_quote_checks_passed!==true)
   return fail(audit,'prior_whop_payment_or_quote_check_failed');
 const quote=await v38VerifyQuoteProof({secret,reference,now,
   purpose:historicalAudit?'historical_audit':'checkout'});
 if(!quote.verified)return fail(audit,'signed_shopify_quote_invalid');
 const store=stores?.[quote.store_id];
 if(!store?.domain||!store.client_id||!store.client_secret)
   return fail(audit,'shopify_store_credentials_missing');
 try {
  const auth=await requestFetch('https://'+store.domain+'/admin/oauth/access_token',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({grant_type:'client_credentials',
      client_id:store.client_id,client_secret:store.client_secret})
  });
  if(!auth.ok)return fail(audit,'shopify_snapshot_access_unavailable');
  const token=(await auth.json()).access_token;
  if(typeof token!=='string'||!token)return fail(audit,'shopify_snapshot_access_unavailable');
  const owner=await requestFetch('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
    body:JSON.stringify({query:'query{shop{id}}'})
  });
  if(!owner.ok)return fail(audit,'shopify_snapshot_owner_unavailable');
  const data=await owner.json(),shopId=data.data?.shop?.id;
  if(data.errors?.length||!/^gid:\/\/shopify\/Shop\/\d{1,20}$/.test(shopId||''))
    return fail(audit,'shopify_snapshot_owner_unavailable');
  const saved=await v41ReadShopifySnapshot({
    shop:store.domain,accessToken:token,shopId,
    checkoutId:quote.checkout_id,secret,now,requestFetch,
    allowExpired:historicalAudit
  });
  if(!saved.ok)return fail(audit,'encrypted_shopify_checkout_snapshot_missing');
  const snapshot=saved.snapshot;
  if(snapshot.reference!==reference||snapshot.store_id!==quote.store_id||
     snapshot.checkout_id!==quote.checkout_id||
     snapshot.quote?.total_cents!==quote.total_cents||
     snapshot.quote?.currency!=='USD')
    return fail(audit,'encrypted_snapshot_identity_or_total_mismatch');
  // Recreate the V38 signature from the recovered encrypted fields, using
  // the original checkout ID/time: any altered cart/address/discount/shipping
  // changes the reference HMAC, even if attacker controlled Shopify metafield.
  const recreated=await v38IssueQuoteProof({
    secret,storeId:quote.store_id,whopProfileId:quote.whop_profile,
    whopAccountId:quote.account_id,whopProductId:quote.product_id,
    planId:quote.plan_id,cart:snapshot.cart,
    form:snapshot.form,quote:snapshot.quote,
    now:quote.expires_at-900000,id:quote.checkout_id
  });
  if(recreated.reference!==reference||
     recreated.cart_digest!==quote.cart_digest||
     recreated.details_digest!==quote.details_digest)
    return fail(audit,'encrypted_snapshot_does_not_match_signed_shopify_quote');
  const remaining=audit.blockers.filter(x=>x!=='durable_checkout_snapshot_missing');
  return {
    ...audit,version:'v43-payment-snapshot-audit',
    checkout_snapshot_verified:true,
    checkout_snapshot_reason:'encrypted_shopify_snapshot_and_signed_quote_matched',
    encrypted_customer_details_recovered_server_side:true,
    customer_pii_exposed:false,
    // This is intentionally NOT a read-and-write order transition.
    payment_quote_checks_passed:true,verified:false,
    blockers:remaining,order_creation_allowed:false,automatic_order_sync:false
  };
 } catch{
  return fail(audit,'encrypted_shopify_checkout_snapshot_unavailable');
 }
}
