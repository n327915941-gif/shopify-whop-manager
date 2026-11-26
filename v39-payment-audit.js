// V39 – authenticated, READ-ONLY Whop payment-to-Shopify quote diagnostics.
// No payments, no Shopify order writes, no D1/KV/database. Fails closed.
import {v38VerifyQuoteProof} from './v38-shopify-quote-proof.js';
import {v49PaymentTimeWindow} from './v49-payment-time-window.js';
const PAYMENT=/^pay_[A-Za-z0-9]{3,100}$/;
const decimalCents=money=>{
 if(!money||typeof money!=='object'||String(money.currency||'').toLowerCase()!=='usd')
   return null;
 const raw=String(money.amount??'');
 if(!/^\d{1,10}(?:\.\d{1,2})?$/.test(raw))return null;
 const [whole,parts='']=raw.split('.');
 const amount=Number(whole)*100+Number(parts.padEnd(2,'0'));
 return Number.isSafeInteger(amount)?amount:null;
};
const hex=bytes=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
const fail=(blockers,extra={})=>({
  version:'v39-payment-audit',read_only:true,payment_capture_allowed:false,
  order_creation_allowed:false,automatic_order_sync:false,database_required:false,
  blockers,verified:false,...extra
});
const getMoney=p=>p?.total??p?.amount;
export async function v39PaymentAudit({
  secret,reference,paymentId,stores,whops,requestFetch=fetch,
  now=Date.now(),historicalAudit=false
}){
 if(!PAYMENT.test(paymentId||''))return fail(['payment_id_invalid']);
 const quote=await v38VerifyQuoteProof({secret,reference,now,
  purpose:historicalAudit?'historical_audit':'checkout'});
 if(!quote.verified)return fail(['signed_shopify_quote_invalid'],{
   quote_verification_reason:quote.reason
 });
 const store=stores?.[quote.store_id];
 const profile=whops?.[quote.whop_profile];
 if(!store?.enabled||!profile?.enabled||
    store.whop_profile!==quote.whop_profile||
    quote.account_id!==profile.account_id||
    quote.product_id!==profile.product_id)
   return fail(['shopify_whop_binding_mismatch']);
 // Provider environment comes ONLY from server-side Whop credentials and the
 // authenticated API host actually queried; never infer it from buyer inputs.
 const environment=profile.api_environment??'live';
 if(environment!=='live'&&environment!=='sandbox')
   return fail(['whop_api_environment_invalid']);
 let payment;
 try {
  const host=environment==='sandbox'?'sandbox-api.whop.com':'api.whop.com';
  const url='https://'+host+'/api/v1/payments/'+encodeURIComponent(paymentId);
  const response=await requestFetch(url,{method:'GET',redirect:'manual',
    signal:AbortSignal.timeout(15000),
    headers:{Authorization:'Bearer '+profile.api_key,Accept:'application/json',
      'Api-Version-Date':'2026-11-23-3'}});
  if(!response.ok)return fail(['whop_payment_lookup_failed'],{
    whop_http_status:response.status});
  payment=await response.json();
 }catch{return fail(['whop_payment_lookup_failed']);}
 const historicalTime=historicalAudit?v49PaymentTimeWindow({
   signedQuote:quote,payment,now
 }):null;
 if(historicalAudit && !historicalTime.verified)
   return fail(['whop_payment_time_window_invalid'],{
     reason:historicalTime.reason,
     quote_signature_verified:true,
     payment_identity_verified:false
   });
 const blockers=[];
 const owner=payment?.account_id??payment?.company?.id??payment?.company_id??null;
 const plan=payment?.variant_id??payment?.plan?.id??payment?.plan_id??null;
 const product=payment?.product_id??payment?.product?.id??null;
 const statusMatch=payment?.id===paymentId&&owner===quote.account_id&&
   plan===quote.plan_id&&product===quote.product_id&&
   payment.status==='paid'&&payment.substatus==='succeeded'&&
   payment.refunded_at==null&&payment.auto_refunded!==true&&
   payment.dispute_created_at==null&&
   (!payment.refunded_amount || decimalCents(payment.refunded_amount)===0);
 if(!statusMatch)blockers.push('whop_payment_identity_or_status_mismatch');
 const cents=decimalCents(getMoney(payment));
 if(cents===null||cents!==quote.total_cents)blockers.push('whop_amount_vs_shopify_quote_mismatch');
 const meta=payment?.metadata?.shopify_checkout_reference;
 const metadataMatch=typeof meta==='string'&&meta===reference;
 const paymentIdentityVerified=statusMatch&&cents!==null&&
   cents===quote.total_cents&&metadataMatch;
 if(!metadataMatch)blockers.push('shopify_checkout_reference_not_in_whop_payment');
 // The Shopify lock must be checked even if the payment is valid; absence alone
 // would not prove durable checkout details or race-safe order recovery.
 let lockState='not_checked',existingLock=null,existingOrder=null;
 try {
  const auth=await requestFetch('https://'+store.domain+'/admin/oauth/access_token',{
   method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({grant_type:'client_credentials',
     client_id:store.client_id,client_secret:store.client_secret})});
  if(!auth.ok)throw Error('shopify_token_failed');
  const token=(await auth.json()).access_token;
  if(typeof token!=='string'||!token)throw Error('shopify_token_invalid');
  const raw=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(paymentId));
  const key='p_'+hex(raw).slice(0,62);
  const gql=await requestFetch('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
    body:JSON.stringify({query:'query($key:String!){shop{id currencyCode metafield(namespace:"whop_sync",key:$key){value compareDigest}} orders(first:20,query:"tag:whop_external"){nodes{id metafield(namespace:"whop_sync",key:"payment_id"){value}}}}',variables:{key}})
  });
  if(!gql.ok)throw Error('shopify_lock_lookup_failed');
  const data=await gql.json();
  if(data.errors?.length||!data.data?.shop?.id||!Array.isArray(data.data?.orders?.nodes))
    throw Error('shopify_lock_response_invalid');
  lockState='checked';
  existingLock=!!data.data.shop.metafield;
  existingOrder=data.data.orders.nodes.some(x=>x.metafield?.value===paymentId);
  if(data.data.shop.currencyCode!=='USD')blockers.push('shopify_currency_mismatch');
  if(existingLock||existingOrder)blockers.push('payment_already_locked_or_ordered');
 }catch {
  blockers.push('shopify_lock_status_unavailable');
 }
 // Read-only auditing cannot reconstruct the customer's full order or make the
 // Shopify compareDigest lock/orderCreate transaction atomic.
 blockers.push('durable_checkout_snapshot_missing');
 blockers.push('safe_order_recovery_not_implemented');
 return {
  version:'v39-payment-audit',read_only:true,verified:false,
  payment_quote_checks_passed:blockers.length===2 &&
    blockers.every(x=>x==='durable_checkout_snapshot_missing'||x==='safe_order_recovery_not_implemented'),
  payment_id:paymentId,store_id:quote.store_id,
  whop_status:typeof payment.status==='string'?payment.status.slice(0,25):null,
  whop_substatus:typeof payment.substatus==='string'?payment.substatus.slice(0,25):null,
  quoted_cents:quote.total_cents,payment_cents:cents,
  quote_signature_verified:true,
  payment_identity_verified:paymentIdentityVerified,
  provider_environment:environment,
  provider_environment_verified:true,
  payment_time_window_verified:historicalAudit?historicalTime.verified:null,
  historical_audit_only:historicalAudit,
  metadata_reference_matched:metadataMatch,
  shopify_lock_checked:lockState==='checked',
  shopify_lock_present:existingLock,
  existing_order_in_recent_sample:existingOrder,
  blockers,payment_capture_allowed:false,order_creation_allowed:false,
  automatic_order_sync:false,database_required:false
 };
}
