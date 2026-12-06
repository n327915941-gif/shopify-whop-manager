// Buyer-triggered Sandbox Plan creation, permitted only for a recent,
// server-issued Shopify quote proof. The real creator performs an irreversible
// Shopify compareDigest claim before POST to Whop; do not retry uncertain states.
import {verifySandboxBuyerQuoteProof} from './sandbox-buyer-quote-proof.js';
import {createSandboxCartVariant,createProductionCartVariant} from './sandbox-variant-create.js';
import {checkoutReleaseState} from './checkout-environment.js';

const deny=(status,reason)=>({ok:false,status,reason,
  sandbox:true,payment_attempted:false,shopify_order_created:false,
  automatic_retry_allowed:false});
export async function ensureBuyerSandboxPlan(args,fetcher=fetch,nowSeconds=Math.floor(Date.now()/1000)){
  return ensureBuyerPlan(args,fetcher,nowSeconds,'sandbox');
}
export async function ensureBuyerProductionPlan(args,fetcher=fetch,nowSeconds=Math.floor(Date.now()/1000)){
  if(!checkoutReleaseState(args.profile,args.store,args.env).production_checkout_enabled)
    return {...deny(409,'AUTHORIZED_PRODUCTION_RELEASE_REQUIRED'),sandbox:false};
  return ensureBuyerPlan(args,fetcher,nowSeconds,'production');
}
async function ensureBuyerPlan({env,storeId,store,profile,intentId,quoteProof},fetcher,nowSeconds,environment){
  const production=environment==='production';
  if(!/^ci_[a-f0-9]{56}$/.test(String(intentId||''))||
     !/^[A-Za-z0-9_-]{1,64}$/.test(String(storeId||''))||
     !store?.enabled||(!production&&store.whop_embed_test_enabled!==true)||
     !profile?.enabled||profile.sandbox!==!production||
     store.whop_profile==null)
    return deny(409,'BUYER_SANDBOX_BINDING_INVALID');
  let stage='read_ledger';
  try{
    const auth=await fetcher('https://'+store.domain+'/admin/oauth/access_token',{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({grant_type:'client_credentials',
        client_id:store.client_id,client_secret:store.client_secret})
    });
    if(!auth.ok)return deny(503,'BUYER_SHOPIFY_AUTH_UNAVAILABLE');
    const token=(await auth.json()).access_token;
    if(!token)return deny(503,'BUYER_SHOPIFY_TOKEN_UNAVAILABLE');
    const res=await fetcher('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
      headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
      body:JSON.stringify({query:'query($key:String!){shop{metafield(namespace:"whop_checkout",key:$key){value}}}',
        variables:{key:intentId}})
    });
    if(!res.ok)return deny(503,'BUYER_SHOPIFY_INTENT_READ_UNAVAILABLE');
    const data=await res.json();
    if(data.errors?.length)return deny(503,'BUYER_SHOPIFY_INTENT_QUERY_FAILED');
    const record=JSON.parse(data.data?.shop?.metafield?.value||'null');
    if(record?.v!==2||record.store!==storeId||
       record.profile!==store.whop_profile||
       (production?(record.environment!=='production'||record.account_id!==profile.account_id||record.product_id!==profile.product_id):(record.environment!=null&&record.environment!=='sandbox'))||
       !/^[a-f0-9]{64}$/.test(String(record.quote_hash||''))||
       intentId!=='ci_'+record.quote_hash.slice(0,56)||
       !Number.isSafeInteger(record.total_cents)||record.total_cents<1||
       record.currency!=='USD')
      return deny(409,'BUYER_INTENT_QUOTE_OR_BINDING_INVALID');
    const signed=await verifySandboxBuyerQuoteProof(
      env,storeId,record.quote_hash,quoteProof,nowSeconds
    );
    if(!signed)return deny(409,'BUYER_FRESH_QUOTE_PROOF_REQUIRED');
    if(record.state==='variant_created'){
      // The existing provider Plan will be independently read back by the
      // buyer readiness gate; this result alone does not authorize payment.
      if(!/^plan_[A-Za-z0-9]+$/.test(String(record.variant_id||''))||
         record.variant_amount_cents!==record.total_cents)
        return deny(409,'BUYER_SAVED_PLAN_INVALID');
      if(production&&(profile.template_product_id||profile.template_plan_id)){
        if(!Number.isSafeInteger(record.expires_at)||record.expires_at<=nowSeconds)
          return deny(409,'BUYER_QUOTED_INTENT_EXPIRED');
        stage='variant_create';
        return createProductionCartVariant({env,storeId,store,profile,intentId},fetcher);
      }
      return {ok:true,status:200,reused:true,
        intent_id:intentId,variant_id:record.variant_id,
        amount_cents:record.total_cents,currency:'USD',
        state:'variant_created',payment_attempted:false,
        shopify_order_created:false};
    }
    if(record.state!=='quoted')
      return deny(409,'BUYER_INTENT_ALREADY_LOCKED_NO_RETRY');
    if(!Number.isSafeInteger(record.expires_at)||record.expires_at<nowSeconds)
      return deny(409,'BUYER_QUOTED_INTENT_EXPIRED');
    stage='variant_create';
    const out=await (production?createProductionCartVariant:createSandboxCartVariant)({
      env,storeId,store,profile,intentId
    },fetcher);
    if(!out.ok)return out;
    return {ok:true,status:out.status,reused:out.reused===true,
      intent_id:intentId,variant_id:out.variant_id,
      amount_cents:out.amount_cents,currency:'USD',
      state:'variant_created',payment_attempted:false,
      shopify_order_created:false};
  }catch{
    return deny(503,stage==='variant_create'?
      'BUYER_VARIANT_CREATE_OUTCOME_NEEDS_REVIEW':
      'BUYER_SHOPIFY_LEDGER_UNAVAILABLE');
  }
}
