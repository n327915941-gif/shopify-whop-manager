import {checkoutReleaseState,whopApiBase} from './checkout-environment.js';
// Currency-safe exact cent parser for provider amount evidence.
const usdCents=value=>{
  if(value?.currency!=='usd')return null;
  const amount=String(value.amount??'');
  if(!/^(?:0|[1-9][0-9]{0,8})(?:\.[0-9]{1,2})?$/.test(amount))
    return null;
  const [whole,fraction='']=amount.split('.');
  return Number(whole)*100+Number(fraction.padEnd(2,'0'));
};
const planCents=value=>{
  const amount=String(value??'');
  if(!/^(?:0|[1-9][0-9]{0,6})(?:\.[0-9]{1,2})?$/.test(amount))
    return null;
  const [whole,fraction='']=amount.split('.');
  return Number(whole)*100+Number(fraction.padEnd(2,'0'));
};
// Sandbox payment webhook queue processor. Resolves Shopify store and ci_
// from provider-owned Whop Variant metadata (NOT webhook body) and delegates
// to the independent CAS receipt ledger. Never creates a Shopify order.
export async function processSandboxVariantWebhookReceipt(args,fetcher=fetch,admitter){
  return processVariantWebhookReceipt(args,fetcher,admitter,'sandbox');
}
export async function processProductionVariantWebhookReceipt(args,fetcher=fetch,admitter){
  return processVariantWebhookReceipt(args,fetcher,admitter,'production');
}
async function processVariantWebhookReceipt({config,profileId,paymentId,accountId,env={},expectedStoreId=null,diagnosticOnly=false},fetcher,admitter,environment){
  const production=environment==='production';
  const fail=reason=>({ok:false,reason,
    order_created:false,automatic_retry_allowed:false});
  const profile=config?.whops?.[profileId];
  if(!profile?.enabled||profile?.sandbox!==!production||
     accountId!==profile.account_id||
     !/^pay_[A-Za-z0-9]{1,100}$/.test(String(paymentId||'')))
    return fail('SANDBOX_WEBHOOK_IDENTITY_INVALID');
  if(typeof admitter!=='function')return fail('RECEIPT_ADMITTER_UNAVAILABLE');
  const headers={Authorization:'Bearer '+profile.api_key,
    Accept:'application/json','Api-Version-Date':'2026-11-25'};
  try{
    const paymentResponse=await fetcher(
      whopApiBase(profile,environment)+'/payments/'+encodeURIComponent(paymentId),{
        method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),headers
      });
    const diagnostic=(reason,details={})=>({...fail(reason),...(diagnosticOnly?{read_only:true,environment,http_status:paymentResponse.status,...details}:{})});
    if(!paymentResponse.ok)return diagnostic('SANDBOX_WEBHOOK_PAYMENT_READ_FAILED');
    const payment=await paymentResponse.json();
    const checks={
      payment_id_matched:payment?.id===paymentId,
      account_matched:payment?.account_id===profile.account_id,
      payment_status_paid:payment?.status==='paid',
      payment_substatus_succeeded:payment?.substatus==='succeeded',
      variant_id_valid:/^plan_[A-Za-z0-9]+$/.test(String(payment?.variant_id||''))
    };
    if(Object.values(checks).some(value=>!value)){
      // Only allow known provider statuses/codes; never return raw provider payloads.
      const allowed=(value,values)=>values.includes(value)?value:null;
      const identity=checks.payment_id_matched&&checks.account_matched;
      const details={checks,failure_reasons:Object.keys(checks).filter(key=>!checks[key])};
      if(identity){
        details.status=allowed(payment.status,['open','pending','paid','void','uncollectible','draft','canceled','cancelled','failed','incomplete','processing']);
        details.substatus=allowed(payment.substatus,['succeeded','failed','pending','processing','canceled','cancelled','requires_action','requires_payment_method','requires_confirmation','incomplete','initiated','created','past_due','retrying']);
        details.paid_at_present=payment.paid_at!=null;
        details.decline_code=allowed(payment.decline_code,['insufficient_funds','expired_card','invalid_card_number','invalid_cvc','invalid_cvc_or_expiration','card_not_supported','generic_decline','card_declined_by_issuer','bank_declined','contact_issuer','processing_error','authentication_required']);
      }
      // Pending payments must never enter receipt admission. For explicit
      // admin diagnostics only, independently read the provider-owned Plan
      // to distinguish stores sharing the same Whop account.
      if(production&&diagnosticOnly&&identity&&checks.variant_id_valid&&expectedStoreId){
        details.store_attribution={verified:false,selected_store_matched:null,reason:'PLAN_METADATA_UNVERIFIED'};
        try{
          const planResponse=await fetcher(
            whopApiBase(profile,environment)+'/variants/'+encodeURIComponent(payment.variant_id),{
              method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),headers
            });
          details.store_attribution.http_status=planResponse.status;
          if(planResponse.ok){
            const plan=await planResponse.json(),meta=plan?.metadata;
            const sid=String(meta?.shopify_store_id||''),iid=String(meta?.shopify_intent_id||''),digest=String(meta?.shopify_quote_digest||'');
            const candidate=config?.stores?.[sid];
            const attributed=plan?.id===payment.variant_id&&plan?.account?.id===profile.account_id&&
              plan?.product?.id===profile.product_id&&payment.product_id===profile.product_id&&
              meta?.shopify_checkout_environment==='production'&&
              payment.sandbox!==true&&payment.test!==true&&payment.livemode!==false&&
              plan.sandbox!==true&&plan.test!==true&&plan.livemode!==false&&
              /^[A-Za-z0-9_-]{1,64}$/.test(sid)&&Object.hasOwn(config?.stores||{},sid)&&
              /^ci_[a-f0-9]{56}$/.test(iid)&&/^[a-f0-9]{64}$/.test(digest)&&
              iid==='ci_'+digest.slice(0,56)&&candidate?.whop_profile===profileId;
            if(attributed){
              details.store_attribution={verified:true,scope:'provider_plan_metadata',store_id:sid,
                selected_store_matched:sid===expectedStoreId,
                reason:sid===expectedStoreId?'SELECTED_STORE_MATCHED':'PAYMENT_SELECTED_STORE_MISMATCH',
                http_status:planResponse.status};
            }
          }
        }catch{details.store_attribution.reason='PLAN_READ_UNAVAILABLE';}
      }
      return diagnostic(production?'PRODUCTION_WEBHOOK_PAYMENT_NOT_VERIFIED':'SANDBOX_WEBHOOK_PAYMENT_NOT_VERIFIED',details);
    }
    const variantResponse=await fetcher(
      whopApiBase(profile,environment)+'/variants/'+encodeURIComponent(payment.variant_id),{
        method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),headers
      });
    if(!variantResponse.ok)return fail('SANDBOX_WEBHOOK_VARIANT_READ_FAILED');
    const variant=await variantResponse.json();
    const meta=variant?.metadata;
    const storeId=String(meta?.shopify_store_id||'');
    const intentId=String(meta?.shopify_intent_id||'');
    const quoteHash=String(meta?.shopify_quote_digest||'');
    const declaredTotal=String(meta?.shopify_total_cents||'');
    const declaredCurrency=String(meta?.shopify_currency||'');
    const expectedCents=Number(declaredTotal);
    const store=config?.stores?.[storeId];
    if(expectedStoreId&&storeId!==expectedStoreId)return fail('PAYMENT_SELECTED_STORE_MISMATCH');
    if((production&&(meta?.shopify_checkout_environment!=='production'||payment.sandbox===true||payment.test===true||payment.livemode===false||variant?.sandbox===true||variant?.test===true||variant?.livemode===false||!checkoutReleaseState(profile,store,env).production_checkout_enabled))||
       variant?.id!==payment.variant_id||
       variant?.account?.id!==profile.account_id||
       variant?.product?.id!==profile.product_id||
       !/^[A-Za-z0-9_-]{1,64}$/.test(storeId)||
       !/^ci_[a-f0-9]{56}$/.test(intentId)||
       !/^[a-f0-9]{64}$/.test(quoteHash)||
       intentId!=='ci_'+quoteHash.slice(0,56)||
       !/^[1-9][0-9]{0,8}$/.test(declaredTotal)||
       declaredCurrency!=='USD'||
       variant.billing_type!=='one_time'||variant.currency!=='usd'||
       planCents(variant.initial_price)!==expectedCents||
       payment.product_id!==profile.product_id||
       !payment.paid_at||
       usdCents(payment.presentment_total)!==expectedCents||
       usdCents(payment.presentment_refunded_amount)!==0||
       payment.refunded_at!=null||payment.auto_refunded===true||
       !store?.enabled||(!production&&store.whop_embed_test_enabled!==true)||
       store.whop_profile!==profileId)
      return fail('SANDBOX_WEBHOOK_STORE_OR_PLAN_MISMATCH');
    const admitted=await admitter({
      env,storeId,store,profile,intentId,paymentId,diagnosticOnly
    });
    // A signed paid event can beat the token POST response and its ledger CAS.
    // Retry only the independent receipt READ while the token write is pending.
    // Never repeat a Whop payment or a Shopify order mutation.
    if(!admitted?.ok){
      if(admitted?.reason==='SHOPIFY_INTENT_LOCKED_OR_ALREADY_USED'&&
         admitted.state==='payment_confirmation_preparing')
        return {...fail('SANDBOX_WEBHOOK_WAITING_FOR_PAYMENT_LEDGER'),
          retry_receipt_read:true};
      return {...fail('SANDBOX_WEBHOOK_RECEIPT_RECONCILIATION_REQUIRED'),detail_reason:admitted?.reason||null,blockers:admitted?.blockers||[],intent_state:admitted?.state||null};
    }
    if(diagnosticOnly)return {ok:true,read_only:true,store_id:storeId,intent_id:intentId,receipt_state:admitted.state,amount_cents:admitted.amount_cents,shopify_order_created:admitted.shopify_order_created===true};
    return {ok:true,reason:production?'PRODUCTION_RECEIPT_RECORDED':'SANDBOX_RECEIPT_RECORDED',
      store_id:storeId,intent_id:intentId,
      receipt_recorded:true,order_created:false,
      automatic_retry_allowed:false};
  }catch{return fail('SANDBOX_WEBHOOK_PROVIDER_OR_LEDGER_UNAVAILABLE');}
}
