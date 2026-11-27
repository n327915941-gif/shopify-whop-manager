import {validateSandboxOrderFinancialSnapshot} from './sandbox-order-financial-snapshot.js';
// Sandbox PaymentElement ctok -> Whop payment. This function executes a
// charge ONLY when explicitly called by the signed buyer pay action.
// Shopify compareDigest claim precedes Whop POST. Ambiguous outcomes stay
// locked; never retry automatically and NEVER persist/log ctok or card data.
import {verifySandboxBuyerQuoteProof} from './sandbox-buyer-quote-proof.js';
import {inspectPaymentElementConfirmation} from './payment-element-confirmation-gate.js';
import {whopBuyerFromShopifyIntent} from './whop-billing-from-shopify.js';
const QUERY='query($key:String!){shop{id metafield(namespace:"whop_checkout",key:$key){value compareDigest}}}';
const WRITE='mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){metafields{id compareDigest}userErrors{code message}}}';
const fail=(status,reason,stage,extra={})=>({ok:false,status,reason,stage,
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
function cents(m){
  if(String(m?.currency||'').toLowerCase()!=='usd')return null;
  const raw=String(m?.amount??'');
  if(!/^(?:0|[1-9][0-9]{0,8})(?:\.[0-9]{1,2})?$/.test(raw))return null;
  const [whole,part='']=raw.split('.');
  return Number(whole)*100+Number(part.padEnd(2,'0'));
}
function planPriceCents(value){
  const raw=String(value??'');
  if(!/^(?:0|[1-9][0-9]{0,6})(?:\.[0-9]{1,2})?$/.test(raw))
    return null;
  const [whole,fraction='']=raw.split('.');
  return Number(whole)*100+Number(fraction.padEnd(2,'0'));
}
export async function createSandboxPaymentFromToken({
  env,storeId,store,profile,intentId,quoteProof,confirmationToken
},fetcher=fetch,now=Math.floor(Date.now()/1000)){
  const stageBase='preflight';
  if(!/^ci_[a-f0-9]{56}$/.test(String(intentId||''))||
     !store?.enabled||store?.whop_embed_test_enabled!==true||
     profile?.sandbox!==true||profile?.enabled!==true||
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
    if(env.WHOP_SANDBOX_ORDER_WRITE_ENABLED==='true'&&store.whop_sandbox_order_write_enabled===true){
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
      'https://sandbox-api.whop.com/api/v1/variants/'+encodeURIComponent(record.variant_id),{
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
    stage='shopify_cas_claim';
    const preparing={...record,state:'payment_confirmation_preparing',
      payment_attempt_started_at:now,updated_at:now};
    const digest=await cas(store,d.shop.id,intentId,
      preparing,field.compareDigest,fetcher);
    claimed=true;
    stage='whop_payment_create';
    const response=await fetcher('https://sandbox-api.whop.com/api/v1/payments',{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(20000),
      headers:{Authorization:'Bearer '+profile.api_key,
        Accept:'application/json','Content-Type':'application/json',
        'Api-Version-Date':'2026-11-25',
        'Idempotency-Key':'shopify-sandbox-ctok-'+intentId},
      body:JSON.stringify({
        account_id:profile.account_id,variant_id:record.variant_id,
        confirmation_token:confirmationToken,apply_surcharge:false,
        email:whopBuyer.email,
        // Card confirmation tokens carry the billing address from the hosted SDK.
        // Whop's create-payment billing_address field is exclusively for PayPal.
        shipping_address:whopBuyer.shipping_address,
        metadata:{shopify_intent_id:intentId,
          shopify_store_id:storeId,shopify_quote_digest:record.quote_hash,
          shopify_total_cents:String(record.total_cents)}
      })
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
    return {ok:true,status:200,sandbox:true,
      state:'payment_confirmation_submitted',payment_id:payment.id,
      intent_id:intentId,amount_cents:record.total_cents,
      payment_status:payment.status,confirmation_pending:true,
      shopify_order_created:false,automatic_retry_allowed:false};
  }catch{return fail(503,'SANDBOX_PAYMENT_ACTION_UNAVAILABLE',stage,
    {locked_for_review:claimed});}
}
