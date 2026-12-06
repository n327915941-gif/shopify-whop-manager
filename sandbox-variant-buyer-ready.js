import {checkoutEnvironment,checkoutReleaseState,whopApiBase} from './checkout-environment.js';
import {validateSandboxOrderFinancialSnapshot} from './sandbox-order-financial-snapshot.js';
import {verifySandboxBuyerQuoteProof} from './sandbox-buyer-quote-proof.js';
import {normalizeTemplatePaymentPolicy,readProductionTemplatePolicy} from './sandbox-variant-create.js';
import {selectedExpressMethods} from './production-express-policy.js';
// Read-only gate before exposing a payable Sandbox plan to the buyer.
// Requires a signed Shopify App Proxy caller, same buyer and cart fingerprint,
// non-expired quote, and fresh Whop Variant readback. Never creates a charge.
const sha=async value=>{
  const bytes=new TextEncoder().encode(JSON.stringify(value));
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  return [...hash].map(x=>x.toString(16).padStart(2,'0')).join('');
};
const validMoney=x=>Number.isSafeInteger(x)&&x>=0&&x<=100000000;
const deny=(reason,extra={})=>({ok:false,read_only:true,sandbox:true,
  reason,payment_attempted:false,shopify_order_created:false,...extra});
const moneyCents=x=>{
  const s=String(x??'');
  if(!/^(?:0|[1-9][0-9]{0,8})(?:\.[0-9]{1,2})?$/.test(s))return null;
  const [a,b='']=s.split('.');
  const cents=Number(a)*100+Number(b.padEnd(2,'0'));
  return Number.isSafeInteger(cents)?cents:null;
};
const same=(a,b)=>String(a||'').trim()===String(b||'').trim();
export async function inspectSandboxBuyerPlanReadiness(args,fetcher=fetch,nowSeconds=Math.floor(Date.now()/1000)){
  return inspectBuyerPlanReadiness(args,fetcher,nowSeconds,'sandbox');
}
export async function inspectProductionBuyerPlanReadiness(args,fetcher=fetch,nowSeconds=Math.floor(Date.now()/1000)){
  if(!checkoutReleaseState(args.profile,args.store,args.env).production_checkout_enabled)
    return deny('AUTHORIZED_PRODUCTION_RELEASE_REQUIRED',{sandbox:false});
  return inspectBuyerPlanReadiness(args,fetcher,nowSeconds,'production');
}
async function inspectBuyerPlanReadiness({env,storeId,store,profile,intentId,cart,form,quoteProof},fetcher,nowSeconds,environment){
  const production=environment==='production';
  if(!/^ci_[a-f0-9]{56}$/.test(String(intentId||''))||
     !store?.enabled||(!production&&store?.whop_embed_test_enabled!==true)||
     !profile?.enabled||checkoutEnvironment(profile)!==environment||
     !Array.isArray(cart?.items)||!cart.items.length||
     cart.items.length>25||!form||typeof form!=='object'||
     typeof env?.ADMIN_TOKEN!=='string'||env.ADMIN_TOKEN.length<24)
    return deny('BUYER_SANDBOX_BINDING_NOT_READY');
  const items=cart.items.map(x=>({
    variantId:String(x.variantId),quantity:x.quantity
  }));
  if(items.some(x=>!/^\d+$/.test(x.variantId)||
    !Number.isSafeInteger(x.quantity)||x.quantity<1))
    return deny('BUYER_CART_INVALID');
  const handles=form.shippingHandles;
  if(!Array.isArray(handles)||handles.length<1||handles.length>10||
     handles.some(x=>typeof x!=='string'||x.length>200))
    return deny('BUYER_SHIPPING_SELECTION_INVALID');
  let stage='shopify';
  try{
    const auth=await fetcher('https://'+store.domain+'/admin/oauth/access_token',{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({grant_type:'client_credentials',
        client_id:store.client_id,client_secret:store.client_secret})
    });
    if(!auth.ok)return deny('SHOPIFY_AUTH_UNAVAILABLE');
    const token=(await auth.json()).access_token;
    if(typeof token!=='string'||!token)return deny('SHOPIFY_AUTH_UNAVAILABLE');
    const query='query($key:String!){shop{metafield(namespace:"whop_checkout",key:$key){value}}}';
    const result=await fetcher('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
      headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
      body:JSON.stringify({query,variables:{key:intentId}})
    });
    if(!result.ok)return deny('SHOPIFY_LEDGER_NOT_READABLE');
    const body=await result.json();
    if(body.errors?.length)return deny('SHOPIFY_LEDGER_GRAPHQL_REJECTED');
    const record=JSON.parse(body.data?.shop?.metafield?.value||'null');
    if(record?.v!==2||record?.store!==storeId||
       record?.profile!==store.whop_profile||
       (production?(record.environment!=='production'||record.account_id!==profile.account_id||record.product_id!==profile.product_id):(record.environment!=null&&record.environment!=='sandbox'))||
       record?.state!=='variant_created'||
       record?.currency!=='USD'||
       !/^[a-f0-9]{64}$/.test(String(record.quote_hash||''))||
       intentId!=='ci_'+record.quote_hash.slice(0,56)||
       !/^plan_[A-Za-z0-9]+$/.test(String(record.variant_id||''))||
       !validMoney(record.total_cents)||record.total_cents<1||
       record.variant_amount_cents!==record.total_cents)
      return deny('BUYER_INTENT_NOT_PAYMENT_READY');
    if(!Number.isSafeInteger(record.expires_at)||
       record.expires_at<=0)
      return deny('SHOPIFY_INTENT_EXPIRY_INVALID');
    // Original ci_ expiry applies only before Whop Plan creation. When an
    // existing Plan is reused, a fresh Shopify quote HMAC (5-minute window)
    // is required; it prevents stale prices without forcing a second Plan.
    const quoteProofValid=await verifySandboxBuyerQuoteProof(
      env,storeId,record.quote_hash,quoteProof,nowSeconds
    );
    if(!quoteProofValid)return deny('FRESH_SHOPIFY_QUOTE_PROOF_REQUIRED');
    if([record.subtotal_cents,record.shipping_cents,record.tax_cents,
        record.discount_cents].some(v=>!validMoney(v))||
       record.subtotal_cents+record.shipping_cents+record.tax_cents-
         record.discount_cents!==record.total_cents)
      return deny('BUYER_QUOTE_AMOUNT_EQUATION_INVALID');
    if(production||(env.WHOP_SANDBOX_ORDER_WRITE_ENABLED==='true'&&store.whop_sandbox_order_write_enabled===true)){
      const financial=validateSandboxOrderFinancialSnapshot(record);
      if(!financial.ok)return deny(financial.reason);
    }
    if(!record.sealed_customer||record.sealed_customer.version!==1)
      return deny('BUYER_ENCRYPTED_SNAPSHOT_MISSING');
    // Recompute the exact hash originally constructed by Shopify checkout-intents.
    const buyerInput=JSON.stringify({
      email:String(form.email||'').trim().toLowerCase(),
      first:String(form.firstName||'').trim(),
      last:String(form.lastName||'').trim(),
      address1:String(form.address1||'').trim(),
      address2:String(form.address2||'').trim(),
      city:String(form.city||'').trim(),
      province:String(form.provinceCode||'').trim(),
      zip:String(form.zip||'').trim(),
      phone:String(form.phone||'').trim(),
      billingSameAsShipping:form.billingSameAsShipping!==false,
      ...(form.billingSameAsShipping===false?{
        billingName:String(form.billingName||'').trim(),
        billingAddress1:String(form.billingAddress1||'').trim(),
        billingAddress2:String(form.billingAddress2||'').trim(),
        billingCity:String(form.billingCity||'').trim(),
        billingProvinceCode:String(form.billingProvinceCode||'').trim(),
        billingZip:String(form.billingZip||'').trim()
      }:{})
    });
    const key=await crypto.subtle.importKey('raw',
      new TextEncoder().encode(env.ADMIN_TOKEN),
      {name:'HMAC',hash:'SHA-256'},false,['sign']);
    const fingerprintBytes=new Uint8Array(await crypto.subtle.sign(
      'HMAC',key,new TextEncoder().encode(buyerInput)));
    const buyerFingerprint=[...fingerprintBytes].map(x=>
      x.toString(16).padStart(2,'0')).join('');
    const cartHash=await sha({storeId,items});
    if(cartHash!==record.cart_hash)return deny('BUYER_CART_FINGERPRINT_MISMATCH');
    const quoteHash=await sha({buyerFingerprint,cartHash,
      subtotal:record.subtotal_cents,shipping:record.shipping_cents,
      tax:record.tax_cents,discount:record.discount_cents,
      total:record.total_cents,handles,
      postal:form.zip||'',province:form.provinceCode||'',country:'US',
      ...(production?{environment:'production',profile:store.whop_profile,account_id:profile.account_id,product_id:profile.product_id}:{})});
    const expectedHash=production&&record.retry_base_quote_hash===quoteHash&&/^ci_[a-f0-9]{56}$/.test(record.retry_previous_intent||'')?
      await sha({base_quote_hash:quoteHash,previous_intent:record.retry_previous_intent}):quoteHash;
    if(expectedHash!==record.quote_hash)
      return deny('BUYER_DETAILS_OR_SHIPPING_CHANGED');
    stage='whop';
    const variantResponse=await fetcher(
      whopApiBase(profile,environment)+'/variants/'+encodeURIComponent(record.variant_id),{
        method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),
        headers:{Authorization:'Bearer '+profile.api_key,Accept:'application/json',
          'Api-Version-Date':'2026-11-25'}
      });
    if(!variantResponse.ok)
      return deny('SANDBOX_VARIANT_READ_HTTP_'+variantResponse.status);
    const variant=await variantResponse.json();
    const metadata=variant?.metadata;
    const expected={
      shopify_intent_id:intentId,shopify_store_id:storeId,
      shopify_quote_digest:record.quote_hash,
      shopify_total_cents:String(record.total_cents),
      shopify_currency:'USD',...(production?{shopify_checkout_environment:'production'}:{})
    };
    const valid=(!production||(variant?.sandbox!==true&&variant?.test!==true&&variant?.livemode!==false))&&variant?.id===record.variant_id&&
      variant?.account?.id===profile.account_id&&
      variant?.product?.id===profile.product_id&&
      variant?.billing_type==='one_time'&&
      variant?.currency==='usd'&&
      moneyCents(variant?.initial_price)===record.total_cents&&
      variant?.release_method==='buy_now'&&
      variant?.visibility==='hidden'&&
      variant?.allow_multiple_quantity===false&&
      variant?.active!==false&&variant?.available!==false&&
      variant?.unlimited_stock===false&&variant?.stock===1&&
      metadata&&Object.entries(expected).every(([k,v])=>metadata[k]===v);
    if(!valid)return deny('SANDBOX_PLAN_ACCOUNT_AMOUNT_OR_METADATA_MISMATCH');
    // Only expose the actual dynamically priced Plan's independently read policy.
    // Missing/malformed policy never turns on the wallet UI.
    let walletPolicy;
    if(production){
      try{
        const configuration=normalizeTemplatePaymentPolicy(variant.payment_method_configuration);
        const template=await readProductionTemplatePolicy(profile,fetcher);
        if(template.configured&&JSON.stringify(configuration)!==JSON.stringify(template.policy))
          return deny('PRODUCTION_TEMPLATE_CHANGED_REQUOTE_REQUIRED');
        walletPolicy={verified:true,configuration,express_methods:template.configured?selectedExpressMethods(template.policy):[]};
      }catch{
        if(profile.template_plan_id||profile.template_product_id)return deny('PRODUCTION_TEMPLATE_PAYMENT_POLICY_UNVERIFIED');
      }
    }
    return {ok:true,read_only:true,sandbox:!production,
      intent_id:intentId,plan_id:record.variant_id,
      amount_cents:record.total_cents,currency:'USD',
      buyer_fingerprint_verified:true,cart_fingerprint_verified:true,
      whop_variant_readback_verified:true,
      ...(walletPolicy?{wallet_policy:walletPolicy}:{}),
      payment_attempted:false,shopify_order_created:false,
      automatic_order_sync:false,
      next_requirement:production?'BUYER_EXPLICIT_PRODUCTION_PAYMENT_ONLY':'BUYER_EXPLICIT_SANDBOX_PAYMENT_ONLY'};
  }catch{return deny('BUYER_PLAN_READINESS_UNAVAILABLE',{stage});}
}
