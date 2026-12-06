import {buildCheckoutPaymentRequest} from './checkout-payment-request.js';
import {checkoutReleaseState,whopApiBase,usdPresentmentCents} from './checkout-environment.js';
import {validateSandboxOrderFinancialSnapshot} from './sandbox-order-financial-snapshot.js';
// Sandbox PaymentElement ctok -> Whop payment. This function executes a
// charge ONLY when explicitly called by the signed buyer pay action.
// Shopify compareDigest claim precedes Whop POST. Ambiguous outcomes stay
// locked; never retry automatically and NEVER persist/log ctok or card data.
import {verifySandboxBuyerQuoteProof} from './sandbox-buyer-quote-proof.js';
import {inspectPaymentElementConfirmation} from './payment-element-confirmation-gate.js';
import {whopBuyerFromShopifyIntent} from './whop-billing-from-shopify.js';
import {normalizeTemplatePaymentPolicy,readProductionTemplatePolicy} from './sandbox-variant-create.js';
const QUERY='query($key:String!){shop{id metafield(namespace:"whop_checkout",key:$key){value compareDigest}}}';
const WRITE='mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){metafields{id compareDigest}userErrors{code message}}}';
const paymentFailure=(status,reason,stage,extra={})=>({ok:false,status,reason,stage,
  sandbox:true,shopify_order_created:false,automatic_retry_allowed:false,...extra});
async function gql(store,query,variables,fetcher){
  const tokenResponse=await fetcher('https://'+store.domain+'/admin/oauth/access_token',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({grant_type:'client_credentials',
      client_id:store.client_id,client_secret:store.client_secret})
  });
  if(!tokenResponse.ok)throw Error('SHOPIFY_AUTH');
  const token=(await tokenResponse.json()).access_token;
  if(!token)throw Error('SHOPIFY_TOKEN');
  const res=await fetcher('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
    body:JSON.stringify({query,variables})
  });
  if(!res.ok)throw Error('SHOPIFY_HTTP');
  const body=await res.json();
  if(body.errors?.length||!body.data)throw Error('SHOPIFY_GRAPHQL');
  return body.data;
}
async function cas(store,owner,key,record,digest,fetcher){
  const res=await gql(store,WRITE,{m:[{
    ownerId:owner,namespace:'whop_checkout',key,type:'json',
    value:JSON.stringify(record),compareDigest:digest
  }]},fetcher);
  if(res.metafieldsSet?.userErrors?.length||
     !res.metafieldsSet?.metafields?.[0]?.id)
    throw Error('CAS_FAILED');
  return res.metafieldsSet.metafields[0].compareDigest;
}
const cents=usdPresentmentCents;
function planPriceCents(value){
  const raw=String(value??'');
  if(!/^(?:0|[1-9][0-9]{0,6})(?:\.[0-9]{1,2})?$/.test(raw))
    return null;
  const [whole,fraction='']=raw.split('.');
  return Number(whole)*100+Number(fraction.padEnd(2,'0'));
}
async function executeCheckoutPayment(environment,{
  env,storeId,store,profile,intentId,quoteProof,confirmationToken
},fetcher=fetch,now=Math.floor(Date.now()/1000)){
  const fail=(status,reason,stage,extra={})=>paymentFailure(status,reason,stage,{sandbox:environment==='sandbox',...extra});
  const stageBase='preflight';
  const release=checkoutReleaseState(profile,store,env);
  if(environment==='production'&&!release.production_checkout_enabled)
    return fail(409,'AUTHORIZED_PRODUCTION_RELEASE_REQUIRED',stageBase,{sandbox:false,payment_attempted:false});
  if(environment!==release.environment)
    return fail(409,environment==='sandbox'?'SANDBOX_PAYMENT_BINDING_INVALID':'CHECKOUT_ENVIRONMENT_MISMATCH',stageBase);
  if(!/^ci_[a-f0-9]{56}$/.test(String(intentId||''))||
     !store?.enabled||(environment==='sandbox'&&store?.whop_embed_test_enabled!==true)||
     profile?.enabled!==true||
     !/^biz_[A-Za-z0-9]+$/.test(String(profile?.account_id||'')))
    return fail(409,'SANDBOX_PAYMENT_BINDING_INVALID',stageBase);
  let stage='shopify_read',claimed=false;
  try{
    const d=await gql(store,QUERY,{key:intentId},fetcher);
    const field=d.shop?.metafield,record=JSON.parse(field?.value||'null');
    if(!field?.compareDigest||!d.shop?.id||record?.v!==2||
       record.store!==storeId||record.profile!==store.whop_profile||
       !/^[a-f0-9]{64}$/.test(String(record.quote_hash||''))||
       intentId!=='ci_'+record.quote_hash.slice(0,56)||
       record.state!=='variant_created'||
       !/^plan_[A-Za-z0-9]+$/.test(String(record.variant_id||''))||
       record.variant_amount_cents!==record.total_cents)
      return fail(409,'PAYMENT_INTENT_NOT_READY_OR_LOCKED',stage);
    if(environment==='production'&&(record.environment!=='production'||record.account_id!==profile.account_id||record.product_id!==profile.product_id))
      return fail(409,'PRODUCTION_LEDGER_BINDING_INVALID',stage,{sandbox:false});
    if(environment==='production'||(env.WHOP_SANDBOX_ORDER_WRITE_ENABLED==='true'&&store.whop_sandbox_order_write_enabled===true)){
      const financial=validateSandboxOrderFinancialSnapshot(record);
      if(!financial.ok)return fail(409,financial.reason,stage);
    }
    const quoteVerified=await verifySandboxBuyerQuoteProof(
      env,storeId,record.quote_hash,quoteProof,now
    );
    const inspected=inspectPaymentElementConfirmation({
      intent:record,token:confirmationToken,accountId:profile.account_id,
      storeId,quoteProofVerified:quoteVerified,
      amountCents:record.total_cents,nowSeconds:now
    });
    if(!inspected.ok)return fail(409,inspected.reason,stage);
    // Only decrypt the CAS-protected Shopify buyer record on the server.
    // Whop receives buyer contact/billing/shipping in its documented body,
    // never in URL parameters, metadata or browser storage.
    let whopBuyer;
    try{whopBuyer=await whopBuyerFromShopifyIntent(env,record);}
    catch{return fail(409,'SHOPIFY_BUYER_BILLING_UNAVAILABLE',stage);}
    stage='whop_variant_read';
    const variantResponse=await fetcher(
      whopApiBase(profile,environment)+'/variants/'+encodeURIComponent(record.variant_id),{
        method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),
        headers:{Authorization:'Bearer '+profile.api_key,
          Accept:'application/json','Api-Version-Date':'2026-11-25'}
      });
    if(!variantResponse.ok)return fail(409,'WHOP_VARIANT_UNAVAILABLE',stage);
    const variant=await variantResponse.json();
    if(variant.id!==record.variant_id||
       variant.account?.id!==profile.account_id||
       variant.product?.id!==profile.product_id||
       variant.currency!=='usd'||
       variant.metadata?.shopify_intent_id!==intentId||
       variant.metadata?.shopify_store_id!==storeId||
       variant.metadata?.shopify_quote_digest!==record.quote_hash||
       variant.metadata?.shopify_total_cents!==String(record.total_cents)||
       variant.metadata?.shopify_currency!=='USD'||
       variant.billing_type!=='one_time'||
       planPriceCents(variant.initial_price)!==record.total_cents)
      return fail(409,'WHOP_VARIANT_NOT_SAME_ORDER_OR_AMOUNT',stage);
    if(environment==='production'&&(variant.metadata?.shopify_checkout_environment!=='production'||variant.sandbox===true||variant.test===true||variant.livemode===false))
      return fail(409,'PRODUCTION_VARIANT_ENVIRONMENT_INVALID',stage,{sandbox:false});
    // Re-read the currently selected template immediately before the shared
    // payment claim; a stale browser cannot submit an obsolete payment policy.
    if(environment==='production'&&(profile.template_product_id||profile.template_plan_id)){
      try{
        const template=await readProductionTemplatePolicy(profile,fetcher);
        if(!template.configured||JSON.stringify(normalizeTemplatePaymentPolicy(variant.payment_method_configuration))!==JSON.stringify(template.policy))
          return fail(409,'PRODUCTION_TEMPLATE_CHANGED_REQUOTE_REQUIRED',stage,{sandbox:false});
      }catch{return fail(409,'PRODUCTION_TEMPLATE_PAYMENT_POLICY_UNVERIFIED',stage,{sandbox:false});}
    }
    stage='shopify_cas_claim';
    const preparing={...record,state:'payment_confirmation_preparing',
      payment_attempt_started_at:now,updated_at:now};
    const digest=await cas(store,d.shop.id,intentId,
      preparing,field.compareDigest,fetcher);
    claimed=true;
    stage='whop_payment_create';
    const request=buildCheckoutPaymentRequest({environment,profile,record,confirmationToken,whopBuyer,intentId,storeId});
    const response=await fetcher(request.url,{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(20000),
      headers:{Authorization:'Bearer '+profile.api_key,
        Accept:'application/json','Content-Type':'application/json',
        'Api-Version-Date':'2026-11-25',
        'Idempotency-Key':request.idempotencyKey},
      body:JSON.stringify(request.body)
    });
    if(!response.ok){
      // Do not echo provider messages: they can contain buyer information.
      let providerCode=null;
      try{
        const body=await response.json();
        const code=String(body?.error?.code||body?.error?.type||'').toLowerCase();
        if(/^[a-z][a-z0-9_-]{1,64}$/.test(code))providerCode=code;
      }catch{}
      const reason=response.status===403?'WHOP_PAYMENT_CREATE_PERMISSION_DENIED':
        response.status===401?'WHOP_PAYMENT_CREATE_AUTH_REJECTED':
        [400,422].includes(response.status)?'WHOP_PAYMENT_CREATE_REQUEST_REJECTED':
        'WHOP_PAYMENT_OUTCOME_REQUIRES_RECONCILIATION';
      // Keep the original lock. The provider response is not proof of no charge.
      try{await cas(store,d.shop.id,intentId,{...preparing,
        payment_provider_http_status:response.status,
        payment_provider_error_code:providerCode,
        payment_failure_reason:reason,updated_at:now},digest,fetcher);}catch{}
      return fail(409,reason,stage,{provider_status:response.status,
        provider_error_code:providerCode,locked_for_review:true});
    }
    let payment;
    try{payment=await response.json();}
    catch{return fail(503,'WHOP_PAYMENT_RESPONSE_UNREADABLE',stage,
      {locked_for_review:true});}
    if(!/^pay_[A-Za-z0-9]+$/.test(String(payment?.id||''))||
       payment.account_id!==profile.account_id||
       (environment==='production'&&(payment.product_id!==profile.product_id||payment.sandbox===true||payment.test===true||payment.livemode===false))||
       payment.variant_id!==record.variant_id||
       cents(payment.presentment_total)!==record.total_cents)
      return fail(409,'WHOP_PAYMENT_RESPONSE_UNVERIFIED',stage,
        {locked_for_review:true});
    stage='shopify_cas_record';
    const submitted={...preparing,state:'payment_confirmation_submitted',
      payment_id:payment.id,payment_amount_cents:record.total_cents,
      payment_variant_id:record.variant_id,updated_at:now};
    try{await cas(store,d.shop.id,intentId,submitted,digest,fetcher);}
    catch{return fail(503,'PAYMENT_SENT_LEDGER_RECORD_UNCERTAIN',stage,
      {locked_for_review:true});}
    return {ok:true,status:200,sandbox:environment==='sandbox',
      state:'payment_confirmation_submitted',payment_id:payment.id,
      intent_id:intentId,amount_cents:record.total_cents,
      payment_status:payment.status,confirmation_pending:true,
      shopify_order_created:false,automatic_retry_allowed:false};
  }catch{return fail(503,'SANDBOX_PAYMENT_ACTION_UNAVAILABLE',stage,
    {locked_for_review:claimed});}
}

// Both modes use the same CAS-protected executor; no caller can override the release gate.
export async function createSandboxPaymentFromToken(args,fetcher=fetch,now=Math.floor(Date.now()/1000)){
  return executeCheckoutPayment('sandbox',args,fetcher,now);
}
export async function createProductionPaymentFromToken(args,fetcher=fetch,now=Math.floor(Date.now()/1000)){
  return executeCheckoutPayment('production',args,fetcher,now);
}
