// V57: admin-only (caller enforces auth) optional read-only exact Shopify order
// inspection using the signed Shopify quote as the source of shop/amount/IDs.
// No writes, no payment initiation, no new database or buyer PII response.
import {v38VerifyQuoteProof} from './v38-shopify-quote-proof.js';
import {v55VerifyExactShopifyOrder} from './v55-order-reconciliation.js';
const blocked=(reason)=>({
 version:'v57-admin-order-outcome',reason,verified:false,read_only:true,
 order_creation_allowed:false,automatic_retry_allowed:false,
 automatic_order_sync:false,database_required:false
});
export async function v57AdminOrderOutcome({
 secret,reference,paymentId,orderId,audit,stores,
 requestFetch=fetch,now=Date.now(),historicalAudit=false
}){
 if(audit?.payment_identity_verified!==true||
    audit?.quote_signature_verified!==true||
    audit?.metadata_reference_matched!==true||
    audit?.payment_id!==paymentId)
  return blocked('verified_whop_paid_payment_required');
 const proof=await v38VerifyQuoteProof({secret,reference,now,
    purpose:historicalAudit?'historical_audit':'checkout'});
 if(!proof.verified)return blocked('shopify_quote_not_verified');
 if(audit.store_id!==proof.store_id||audit.quoted_cents!==proof.total_cents)
   return blocked('audit_shopify_quote_binding_mismatch');
 const store=stores?.[proof.store_id];
 if(!store?.enabled||!store.domain||!store.client_id||!store.client_secret||
    !/^[a-z0-9-]+\.myshopify\.com$/.test(store.domain))
  return blocked('shopify_store_credentials_unavailable');
 try{
  const auth=await requestFetch('https://'+store.domain+'/admin/oauth/access_token',{
   method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({grant_type:'client_credentials',
      client_id:store.client_id,client_secret:store.client_secret})
  });
  if(!auth.ok)return blocked('shopify_auth_unavailable');
  const token=(await auth.json()).access_token;
  if(typeof token!=='string'||!token)
    return blocked('shopify_auth_unavailable');
  const graphql=async(query,variables)=>{
   const response=await requestFetch('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
    body:JSON.stringify({query,variables})
   });
   if(!response.ok)throw Error('shopify_query_transport');
   const json=await response.json();
   if(json.errors?.length||!json.data)throw Error('shopify_query_graphql');
   return json.data;
  };
  const check=await v55VerifyExactShopifyOrder({
   orderId,paymentId,checkoutId:proof.checkout_id,
   expectedCents:proof.total_cents,graphql
  });
  return {...check,version:'v57-admin-order-outcome',
   automatic_order_sync:false,automatic_retry_allowed:false,
   order_creation_allowed:false};
 }catch{return blocked('shopify_exact_order_evidence_unavailable');}
}
