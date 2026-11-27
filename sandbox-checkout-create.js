// Admin-only Sandbox creation, no payment or Shopify order write.
// Metafield compareDigest claims prevent races; ambiguous states need manual review.
import {buildSandboxCheckoutConfiguration,validateDynamicCheckoutResponse} from './whop-dynamic-checkout.js';
const QUERY='query($key:String!){shop{id metafield(namespace:"whop_checkout",key:$key){value compareDigest}}}';
const MUTATION='mutation($items:[MetafieldsSetInput!]!){metafieldsSet(metafields:$items){metafields{id compareDigest}userErrors{code message}}}';
async function graphql(store,q,variables,fetcher){
  const auth=await fetcher('https://'+store.domain+'/admin/oauth/access_token',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({grant_type:'client_credentials',
      client_id:store.client_id,client_secret:store.client_secret})
  });
  if(!auth.ok)throw Error('SHOPIFY_AUTH_UNAVAILABLE');
  const token=(await auth.json()).access_token;
  if(typeof token!=='string'||!token)throw Error('SHOPIFY_AUTH_UNAVAILABLE');
  const res=await fetcher('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
    body:JSON.stringify({query:q,variables})
  });
  if(!res.ok)throw Error('SHOPIFY_GRAPHQL_HTTP_'+res.status);
  const body=await res.json();
  if(body.errors?.length||!body.data)throw Error('SHOPIFY_GRAPHQL_REJECTED');
  return body.data;
}
async function cas(store,owner,key,record,digest,fetcher){
  const data=await graphql(store,MUTATION,{items:[{
    ownerId:owner,namespace:'whop_checkout',key,
    type:'json',value:JSON.stringify(record),compareDigest:digest
  }]},fetcher);
  if(data.metafieldsSet?.userErrors?.length||
     !data.metafieldsSet?.metafields?.[0]?.id)
    throw Error('SHOPIFY_INTENT_COMPARE_AND_SET_FAILED');
  return data.metafieldsSet.metafields[0].compareDigest;
}
export async function createSandboxDynamicCheckout({storeId,store,profile,intentId},fetcher=fetch){
  if(!/^ci_[a-f0-9]{56}$/.test(String(intentId))||!store?.enabled||
     !profile?.enabled||profile.sandbox!==true)
    return {ok:false,status:409,reason:'ACTIVE_SANDBOX_BINDING_REQUIRED'};
  try{
    const data=await graphql(store,QUERY,{key:intentId},fetcher);
    const meta=data.shop?.metafield;
    if(!data.shop?.id||!meta?.compareDigest||!meta.value)
      return {ok:false,status:404,reason:'SHOPIFY_INTENT_NOT_FOUND'};
    const record=JSON.parse(meta.value);
    if(record.store!==storeId||record.profile!==store.whop_profile||
       !intentId.endsWith(String(record.quote_hash||'').slice(0,56)))
      return {ok:false,status:409,reason:'INTENT_ASSOCIATION_MISMATCH'};
    if(record.state==='checkout_created')
      return {ok:true,status:200,reused:true,intent_id:intentId,
        checkout_id:record.checkout_id,amount_cents:record.total_cents,
        checkout_created:true,payment_attempted:false,shopify_order_created:false};
    if(record.state!=='quoted')
      return {ok:false,status:409,reason:'INTENT_LOCKED_MANUAL_RECONCILIATION',
        state:record.state};
    const payload=buildSandboxCheckoutConfiguration({intentId,record,profile});
    const claim={...record,state:'checkout_preparing',updated_at:Math.floor(Date.now()/1000)};
    const digest=await cas(store,data.shop.id,intentId,claim,meta.compareDigest,fetcher);
    let response;
    try{
      response=await fetcher('https://sandbox-api.whop.com/api/v1/checkout_configurations',{
        method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
        headers:{Authorization:'Bearer '+profile.api_key,
          Accept:'application/json','Content-Type':'application/json',
          'Api-Version-Date':'2026-11-23-3',
          'Idempotency-Key':'shopify-sandbox-'+intentId},
        body:JSON.stringify(payload)
      });
    }catch{return {ok:false,status:502,reason:'WHOP_OUTCOME_UNKNOWN_MANUAL_REVIEW',
      intent_id:intentId,locked_for_review:true};}
    if(!response.ok){
      // Whop authorization failures are definitive refusals, not evidence of
      // a completed checkout. Do not expose raw provider error or credentials.
      let providerCode='';
      try{
        const raw=await response.text();
        if(raw.length<4096){
          const body=JSON.parse(raw);
          const candidate=String(body?.error?.code||body?.code||body?.error?.type||
            body?.type||'').toLowerCase();
          if(/^[a-z][a-z0-9_-]{1,64}$/.test(candidate))providerCode=candidate;
        }
      }catch{}
      const denied=response.status===403;
      const reason=denied?'WHOP_SANDBOX_CHECKOUT_PERMISSION_OR_ACCOUNT_DENIED':
        'WHOP_CHECKOUT_CREATION_HTTP_'+response.status;
      const diagnostic={
        ok:false,status:denied?403:502,reason,
        provider_status:response.status,
        provider_error_code:providerCode||null,
        required_permission:null,
        diagnostic_stage:'whop_checkout_create',
        request_environment:'sandbox',
        request_api:'v1/checkout_configurations',
        suspected_causes:denied?['resource_permission_denied',
          'account_not_accessible','endpoint_access_restricted']:
          ['provider_request_rejected_or_unavailable'],
        check:'Verify sandbox key identity, biz_ ownership and endpoint compatibility before changing permissions.',
        intent_id:intentId,locked_for_review:true,
        payment_attempted:false,shopify_order_created:false
      };
      // Keep claim safely locked. Never blindly retry after an ambiguous
      // provider failure, including HTTP 403 returned to a previous attempt.
      return diagnostic;
    }
    let validated;
    try{validated=validateDynamicCheckoutResponse(await response.json(),payload);}
    catch(e){return {ok:false,status:409,reason:String(e.message||'WHOP_RESPONSE_UNVERIFIED'),
      intent_id:intentId,locked_for_review:true};}
    const complete={...claim,state:'checkout_created',
      checkout_id:validated.checkout_id,variant_id:validated.plan_id,
      checkout_amount_cents:validated.amount_cents,updated_at:Math.floor(Date.now()/1000)};
    try{await cas(store,data.shop.id,intentId,complete,digest,fetcher);}
    catch{return {ok:false,status:503,reason:'WHOP_CREATED_LEDGER_UPDATE_UNKNOWN',
      intent_id:intentId,locked_for_review:true};}
    return {ok:true,status:201,sandbox:true,intent_id:intentId,
      checkout_id:validated.checkout_id,variant_id:validated.plan_id,
      amount_cents:validated.amount_cents,currency:'USD',
      checkout_created:true,payment_attempted:false,
      shopify_order_created:false,automatic_order_sync:false,
      note:'CONFIGURATION_ONLY_NO_PAYMENT'};
  }catch(e){return {ok:false,status:409,
    reason:String(e.message||'SANDBOX_CHECKOUT_UNAVAILABLE').slice(0,130)};}
}
