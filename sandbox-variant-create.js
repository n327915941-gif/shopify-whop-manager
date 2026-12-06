import {checkoutEnvironment,checkoutReleaseState,whopApiBase} from './checkout-environment.js';
// Admin-only Whop Sandbox variant creation backed by Shopify CAS.
// Creates a hidden one-time plan only; payment, ledger unlock and order import
// are NOT enabled. Unknown provider outcomes stay permanently review-locked.
import {previewSandboxVariant,previewProductionVariant,verifySandboxVariantResponse} from './sandbox-variant-preview.js';

const QUERY='query($key:String!){shop{id metafield(namespace:"whop_checkout",key:$key){value compareDigest}}}';
const WRITE='mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){metafields{id compareDigest}userErrors{code message}}}';
async function shopGql(store,query,variables,fetcher){
  const t=await fetcher('https://'+store.domain+'/admin/oauth/access_token',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({grant_type:'client_credentials',
      client_id:store.client_id,client_secret:store.client_secret})
  });
  if(!t.ok)throw Error('SHOPIFY_AUTH_FAILED');
  const token=(await t.json()).access_token;
  if(!token)throw Error('SHOPIFY_TOKEN_EMPTY');
  const r=await fetcher('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
    body:JSON.stringify({query,variables})
  });
  if(!r.ok)throw Error('SHOPIFY_LEDGER_HTTP_'+r.status);
  const p=await r.json();
  if(p.errors?.length||!p.data)throw Error('SHOPIFY_LEDGER_GRAPHQL_FAILED');
  return p.data;
}
async function compareSet(store,owner,key,record,digest,fetcher){
  const r=await shopGql(store,WRITE,{m:[{ownerId:owner,
    namespace:'whop_checkout',key,type:'json',value:JSON.stringify(record),
    compareDigest:digest}]},fetcher);
  if(r.metafieldsSet?.userErrors?.length||
     !r.metafieldsSet?.metafields?.[0]?.id)
    throw Error('SHOPIFY_LEDGER_COMPARE_AND_SET_REJECTED');
  return r.metafieldsSet.metafields[0].compareDigest;
}
const result=(status,reason,extra={})=>({
  ok:false,status,reason,read_only:false,sandbox:true,
  safe_to_charge:false,shopify_order_created:false,payment_attempted:false,...extra
});
export async function createSandboxCartVariant(args,fetcher=fetch){
  return createCartVariant(args,fetcher,'sandbox');
}
export async function createProductionCartVariant(args,fetcher=fetch){
  if(!checkoutReleaseState(args.profile,args.store,args.env).production_checkout_enabled)
    return result(409,'AUTHORIZED_PRODUCTION_RELEASE_REQUIRED',{sandbox:false});
  return createCartVariant(args,fetcher,'production');
}
// Copy only the payment-method policy from a saved, independently re-read
// production template. Never copy its price, product, inventory or metadata.
export function normalizeTemplatePaymentPolicy(value){
  if(value===null)return null;
  if(!value||typeof value!=='object'||Array.isArray(value)||
     !Array.isArray(value.enabled)||!Array.isArray(value.disabled)||
     typeof value.include_platform_defaults!=='boolean')throw Error('TEMPLATE_PAYMENT_POLICY_UNKNOWN');
  const list=items=>{
    if(items.length>100||items.some(v=>typeof v!=='string'||!/^[a-z][a-z0-9_]{0,79}$/.test(v)))
      throw Error('TEMPLATE_PAYMENT_POLICY_INVALID');
    return [...new Set(items)].sort();
  };
  return {enabled:list(value.enabled),disabled:list(value.disabled),include_platform_defaults:value.include_platform_defaults};
}
export async function readProductionTemplatePolicy(profile,fetcher=fetch){
  if(!profile.template_product_id&&!profile.template_plan_id)return {configured:false};
  if(profile.sandbox!==false||!/^biz_[A-Za-z0-9]+$/.test(profile.account_id||'')||
     !/^prod_[A-Za-z0-9]+$/.test(profile.template_product_id||'')||
     !/^plan_[A-Za-z0-9]+$/.test(profile.template_plan_id||'')||!profile.api_key)
    throw Error('TEMPLATE_IDENTITY_INVALID');
  const res=await fetcher(whopApiBase(profile,'production')+'/variants/'+encodeURIComponent(profile.template_plan_id),{
    method:'GET',redirect:'manual',signal:AbortSignal.timeout(12000),
    headers:{Authorization:'Bearer '+profile.api_key,Accept:'application/json','Api-Version-Date':'2026-11-25'}
  });
  if(!res.ok)throw Error('TEMPLATE_READ_UNAVAILABLE');
  const v=await res.json();
  if(v?.id!==profile.template_plan_id||v.account?.id!==profile.account_id||
     v.product?.id!==profile.template_product_id||v.billing_type!=='one_time'||
     String(v.currency||'').toLowerCase()!=='usd'||v.visibility==='archived'||
     v.active===false||v.available===false||v.sandbox===true||v.test===true||v.livemode===false)
    throw Error('TEMPLATE_IDENTITY_MISMATCH');
  return {configured:true,policy:normalizeTemplatePaymentPolicy(v.payment_method_configuration)};
}

// Refresh an existing, never-claimed production variant in place. Never
// create a second payable Plan for the same immutable Shopify quote.
// The same CAS ledger used by both payment channels excludes concurrent claims.
export async function refreshUnusedProductionVariantPolicy({storeId,store,profile,intentId,record,ownerId,digest},fetcher=fetch){
  const deny=(reason,locked=false)=>result(409,reason,{sandbox:false,locked_for_review:locked,automatic_retry_allowed:false});
  if(record?.state!=='variant_created'||record.payment_id||record.payment_channel||record.payment_attempt_started_at||
     !digest||!/^plan_[A-Za-z0-9]+$/.test(record.variant_id||'')||record.variant_amount_cents!==record.total_cents)
    return deny('PRODUCTION_TEMPLATE_REFRESH_NOT_SAFE');
  const preview=previewProductionVariant({storeId,store,profile,intentId,record:{...record,state:'quoted'}});
  if(!preview.ok)return deny(preview.reason);
  let claimed=false;
  try{
    const template=await readProductionTemplatePolicy(profile,fetcher);
    if(!template.configured)return deny('PRODUCTION_TEMPLATE_NOT_CONFIGURED');
    const url=whopApiBase(profile,'production')+'/variants/'+encodeURIComponent(record.variant_id);
    const headers={Authorization:'Bearer '+profile.api_key,Accept:'application/json','Api-Version-Date':'2026-11-25'};
    const read=async()=>{
      const response=await fetcher(url,{method:'GET',redirect:'error',signal:AbortSignal.timeout(12000),headers});
      if(!response.ok)throw Error('VARIANT_READ_FAILED');
      const variant=await response.json();
      if(variant.id!==record.variant_id||variant.active===false||variant.available===false||
        !verifySandboxVariantResponse(variant,preview).ok)throw Error('VARIANT_IDENTITY_CHANGED');
      return normalizeTemplatePaymentPolicy(variant.payment_method_configuration);
    };
    const current=await read();
    if(JSON.stringify(current)===JSON.stringify(template.policy))return {ok:true,refreshed:false};
    const preparing={...record,state:'variant_policy_refreshing',updated_at:Math.floor(Date.now()/1000)};
    claimed=true; // A lost CAS response is an unknown outcome, never retry blindly.
    const nextDigest=await compareSet(store,ownerId,intentId,preparing,digest,fetcher);
    if(!nextDigest)return deny('PRODUCTION_TEMPLATE_REFRESH_LOCK_UNKNOWN',true);
    const response=await fetcher(url,{method:'PATCH',redirect:'error',signal:AbortSignal.timeout(15000),
      headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({payment_method_configuration:template.policy})});
    if(!response.ok)return deny('PRODUCTION_TEMPLATE_REFRESH_PROVIDER_REJECTED',true);
    if(JSON.stringify(await read())!==JSON.stringify(template.policy))
      return deny('PRODUCTION_TEMPLATE_REFRESH_READBACK_MISMATCH',true);
    const restoredDigest=await compareSet(store,ownerId,intentId,{...record,updated_at:Math.floor(Date.now()/1000)},nextDigest,fetcher);
    if(typeof restoredDigest!=='string'||!restoredDigest.trim())
      return deny('PRODUCTION_TEMPLATE_REFRESH_FINAL_LOCK_UNKNOWN',true);
    return {ok:true,refreshed:true};
  }catch{return deny('PRODUCTION_TEMPLATE_REFRESH_UNAVAILABLE',claimed);}
}

async function createCartVariant({storeId,store,profile,intentId},fetcher,environment){
  const production=environment==='production';
  const deny=(status,reason,extra={})=>result(status,reason,{sandbox:!production,...extra});
  if(!/^ci_[a-f0-9]{56}$/.test(String(intentId||''))||
     !store?.enabled||(!production&&!store?.whop_embed_test_enabled)||
     !profile?.enabled||checkoutEnvironment(profile)!==environment)
    return deny(409,'CHECKOUT_VARIANT_BINDING_REQUIRED');
  let stage='shopify_ledger';
  try{
    const d=await shopGql(store,QUERY,{key:intentId},fetcher);
    const metafield=d.shop?.metafield;
    if(!d.shop?.id||!metafield?.compareDigest||!metafield.value)
      return deny(404,'SHOPIFY_INTENT_NOT_FOUND');
    const record=JSON.parse(metafield.value);
    if(record.store!==storeId||record.profile!==store.whop_profile||
       (production?(record.environment!=='production'||record.account_id!==profile.account_id||record.product_id!==profile.product_id):(record.environment!=null&&record.environment!=='sandbox'))||
       !/^([a-f0-9]{64})$/.test(String(record.quote_hash||''))||
       intentId!=='ci_'+record.quote_hash.slice(0,56))
      return deny(409,'SHOPIFY_INTENT_STORE_OR_QUOTE_MISMATCH');
    if(record.state==='variant_created'){
      if(!/^plan_[A-Za-z0-9]+$/.test(String(record.variant_id||''))||
         record.variant_amount_cents!==record.total_cents)
        return deny(409,'STORED_VARIANT_ID_OR_AMOUNT_UNVERIFIED');
      if(production&&(profile.template_product_id||profile.template_plan_id)){
        const refreshed=await refreshUnusedProductionVariantPolicy({storeId,store,profile,intentId,record,ownerId:d.shop.id,digest:metafield.compareDigest},fetcher);
        if(!refreshed.ok)return refreshed;
      }
      return {ok:true,status:200,reused:true,variant_id:record.variant_id,
        amount_cents:record.total_cents,state:'variant_created',
        safe_to_charge:false,payment_attempted:false,shopify_order_created:false};
    }
    if(record.state!=='quoted')
      return deny(409,'CHECKOUT_INTENT_LOCKED_OR_ALREADY_USED',{state:record.state});
    const preview=(production?previewProductionVariant:previewSandboxVariant)({storeId,store,profile,intentId,record});
    if(!preview.ok)return deny(409,preview.reason);
    let template={configured:false};
    if(production){
      try{template=await readProductionTemplatePolicy(profile,fetcher);}
      catch{return deny(409,'PRODUCTION_TEMPLATE_PAYMENT_POLICY_UNVERIFIED');}
      if(template.configured&&template.policy!==null)
        preview.payload.payment_method_configuration=template.policy;
    }
    stage='claim';
    const preparing={...record,state:'variant_preparing',
      updated_at:Math.floor(Date.now()/1000)};
    const claimedDigest=await compareSet(store,d.shop.id,intentId,
      preparing,metafield.compareDigest,fetcher);
    stage='provider_create';
    let response;
    try{
      response=await fetcher(whopApiBase(profile,environment)+'/variants',{
        method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
        headers:{Authorization:'Bearer '+profile.api_key,
          'Content-Type':'application/json',Accept:'application/json',
          'Api-Version-Date':'2026-11-25',
          'Idempotency-Key':'shopify-'+environment+'-variant-'+intentId},
        body:JSON.stringify(preview.payload)
      });
    }catch{return deny(502,'WHOP_VARIANT_OUTCOME_UNKNOWN_MANUAL_REVIEW',
      {locked_for_review:true,intent_id:intentId});}
    if(!response.ok){
      let code=null;
      try{
        const raw=await response.text();
        if(raw.length<4096){
          const parsed=JSON.parse(raw);
          const x=String(parsed?.error?.code??parsed?.code??'').toLowerCase();
          if(/^[a-z][a-z0-9_-]{1,64}$/.test(x))code=x;
        }
      }catch{}
      return deny(response.status===403?403:409,
        'WHOP_VARIANT_CREATE_REJECTED_MANUAL_REVIEW',{
          provider_status:response.status,provider_error_code:code,
          locked_for_review:true,intent_id:intentId});
    }
    let candidate;
    try{candidate=await response.json();}
    catch{return deny(409,'WHOP_VARIANT_RESPONSE_INVALID_MANUAL_REVIEW',
      {locked_for_review:true,intent_id:intentId});}
    // Fetch by the returned plan ID rather than relying on a create payload that
    // may omit metadata or ownership on some API versions.
    if(!/^plan_[A-Za-z0-9]+$/.test(String(candidate?.id||'')))
      return deny(409,'WHOP_VARIANT_ID_MISSING_MANUAL_REVIEW',
        {locked_for_review:true,intent_id:intentId});
    stage='provider_verify';
    let readback;
    try{
      readback=await fetcher(whopApiBase(profile,environment)+'/variants/'+candidate.id,{
        method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),
        headers:{Authorization:'Bearer '+profile.api_key,Accept:'application/json',
          'Api-Version-Date':'2026-11-25'}
      });
    }catch{return deny(503,'WHOP_VARIANT_READBACK_UNKNOWN',
      {locked_for_review:true,intent_id:intentId});}
    if(!readback.ok)return deny(409,'WHOP_VARIANT_READBACK_REJECTED',
      {locked_for_review:true,provider_status:readback.status,intent_id:intentId});
    const returnedVariant=await readback.json();
    if(template.configured){
      let matches=false;
      try{matches=JSON.stringify(normalizeTemplatePaymentPolicy(returnedVariant.payment_method_configuration))===JSON.stringify(template.policy);}catch{}
      if(!matches)return deny(409,'WHOP_TEMPLATE_PAYMENT_POLICY_MISMATCH',{locked_for_review:true,intent_id:intentId});
    }
    const verified=verifySandboxVariantResponse(returnedVariant,preview);
    if(!verified.ok)return deny(409,verified.reason,
      {locked_for_review:true,intent_id:intentId});
    stage='ledger_complete';
    const complete={...preparing,state:'variant_created',
      variant_id:verified.variant_id,variant_amount_cents:verified.amount_cents,
      updated_at:Math.floor(Date.now()/1000)};
    try{await compareSet(store,d.shop.id,intentId,complete,claimedDigest,fetcher);}
    catch{return deny(503,'VARIANT_CREATED_LEDGER_UPDATE_UNKNOWN',
      {locked_for_review:true,intent_id:intentId});}
    return {ok:true,status:201,sandbox:!production,state:'variant_created',
      intent_id:intentId,variant_id:verified.variant_id,
      amount_cents:verified.amount_cents,currency:'USD',
      safe_to_charge:false,payment_attempted:false,shopify_order_created:false,
      next_requirement:'PAYMENT_TO_INTENT_BINDING_NOT_YET_IMPLEMENTED'};
  }catch{
    return deny(503,'SANDBOX_VARIANT_CREATION_DIAGNOSTIC_FAILED',{
      stage,locked_for_review:stage!=='shopify_ledger',intent_id:intentId});
  }
}
