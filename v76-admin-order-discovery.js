// V76 — optional admin bearer-token protected discovery of an existing
// Shopify order after an uncertain orderCreate response. READ ONLY.
import {v38VerifyQuoteProof} from './v38-shopify-quote-proof.js';
import {v75FindExistingOrderByMarkers} from './v75-order-marker-discovery.js';
const denied=reason=>({
 version:'v76-admin-order-discovery',state:'UNVERIFIED',reason,
 verified:false,read_only:true,manual_review_required:true,
 order_creation_allowed:false,automatic_retry_allowed:false,
 automatic_order_sync:false,database_required:false
});
export async function v76AdminDiscoverOrder({
 secret,reference,paymentId,audit,stores,
 requestFetch=fetch,now=Date.now(),historicalAudit=false
}={}){
 if(audit?.payment_identity_verified!==true||
    audit?.quote_signature_verified!==true||
    audit?.metadata_reference_matched!==true||
    audit?.payment_id!==paymentId)
  return denied('independently_verified_whop_payment_required');
 const quote=await v38VerifyQuoteProof({
  secret,reference,now,purpose:historicalAudit?'historical_audit':'checkout'
 });
 if(!quote.verified||quote.total_cents!==audit.quoted_cents||
    quote.store_id!==audit.store_id)
  return denied('signed_shopify_quote_binding_unverified');
 const store=stores?.[quote.store_id];
 if(!store?.enabled||
    !/^[a-z0-9-]+\.myshopify\.com$/.test(store.domain||'')||
    typeof store.client_id!=='string'||
    typeof store.client_secret!=='string')
  return denied('configured_shopify_store_unavailable');
 try{
  const auth=await requestFetch('https://'+store.domain+'/admin/oauth/access_token',{
   method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({grant_type:'client_credentials',
    client_id:store.client_id,client_secret:store.client_secret})
  });
  if(!auth.ok)return denied('shopify_order_discovery_authorization_unavailable');
  const token=(await auth.json()).access_token;
  if(typeof token!=='string'||!token)
   return denied('shopify_order_discovery_authorization_unavailable');
  const graphql=async(query,variables)=>{
    const response=await requestFetch(
     'https://'+store.domain+'/admin/api/2026-10/graphql.json',{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
      headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
      body:JSON.stringify({query,variables})
     });
    if(!response.ok)throw Error('Shopify lookup failed');
    const payload=await response.json();
    if(payload.errors?.length||!payload.data)throw Error('Shopify GraphQL error');
    return payload.data;
  };
  const found=await v75FindExistingOrderByMarkers({
   paymentId,checkoutId:quote.checkout_id,
   expectedCents:quote.total_cents,graphql,maxPages:3
  });
  return {...found,version:'v76-admin-order-discovery',
   order_creation_allowed:false,automatic_retry_allowed:false,
   automatic_order_sync:false,manual_review_required:true};
 }catch{return denied('shopify_order_discovery_unavailable');}
}
