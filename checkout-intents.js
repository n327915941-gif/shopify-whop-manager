import {readProductionPaymentStatus} from './sandbox-payment-status.js';
import {checkoutReleaseState} from './checkout-environment.js';
import {sealCheckoutCustomer} from './checkout-customer.js';
import {issueSandboxBuyerQuoteProof} from './sandbox-buyer-quote-proof.js';
// No D1: Shopify shop metafields are the durable checkout-intent ledger.
// compareDigest:null makes the first creation a CAS write. Never overwrites.
// This stage does not charge anyone or create an order.
const sha = async value => {
  const raw=new TextEncoder().encode(JSON.stringify(value));
  const h=await crypto.subtle.digest('SHA-256',raw);
  return [...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('');
};
const safe=n=>Number.isSafeInteger(n)&&n>=0&&n<=100000000;
const respond=(status,reason,extra={})=>({ok:false,status,reason,...extra});
async function shopifyAdmin(store,query,variables,fetcher=fetch){
  const auth=await fetcher('https://'+store.domain+'/admin/oauth/access_token',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({grant_type:'client_credentials',
      client_id:store.client_id,client_secret:store.client_secret})
  });
  if(!auth.ok)throw Error('SHOPIFY_AUTH_UNAVAILABLE');
  const token=(await auth.json()).access_token;
  if(typeof token!=='string'||!token)throw Error('SHOPIFY_AUTH_UNAVAILABLE');
  const r=await fetcher('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
    body:JSON.stringify({query,variables})
  });
  if(!r.ok)throw Error('SHOPIFY_GRAPHQL_HTTP_'+r.status);
  const obj=await r.json();
  if(obj.errors?.length||!obj.data)throw Error('SHOPIFY_GRAPHQL_REJECTED');
  return obj.data;
}
async function buildCheckoutIntentRecord(env,{storeId,store,profile,cart,quote,form},environment){
  const production=environment==='production';
  if(production){
    if(profile?.sandbox!==false||profile.enabled!==true||store?.enabled!==true||
       !/^biz_[A-Za-z0-9]+$/.test(String(profile.account_id||''))||
       !/^prod_[A-Za-z0-9]+$/.test(String(profile.product_id||''))||
       typeof store.whop_profile!=='string'||!store.whop_profile)
      return respond(409,'ACTIVE_PRODUCTION_ASSOCIATION_REQUIRED');
  }else if(environment!=='sandbox'||profile?.sandbox!==true||profile.enabled!==true||
     store?.enabled!==true||store.whop_embed_test_enabled!==true)
    return respond(409,'ACTIVE_SANDBOX_ASSOCIATION_REQUIRED');
  if(!quote?.ready||quote.payment_reconciliation_ready!==true||
     quote.total_estimated!==false||quote.shipping_complete!==true||
     (quote.quote_blockers||[]).length)
    return respond(409,'SHOPIFY_FINAL_QUOTE_NOT_VERIFIED',{
      blockers:quote?.quote_blockers||[]});
  const {subtotal_cents:subtotal,shipping_cents:shipping,tax_cents:tax,
    discount_cents:discount,total_cents:total,duty_cents:duty}=quote;
  if([subtotal,shipping,tax,discount,total,duty].some(v=>!safe(v))||
     duty!==0||total<=0||subtotal+shipping+tax-discount!==total||
     quote.currency!=='USD')
    return respond(409,'SHOPIFY_AMOUNT_COMPONENTS_NOT_RECONCILED');
  if(!Array.isArray(cart.items)||!cart.items.length||cart.items.length>25||
     cart.items.some(v=>!/^\d+$/.test(String(v.variantId))||
       !Number.isSafeInteger(v.quantity)||v.quantity<1))
    return respond(400,'CART_ITEMS_INVALID');
  const items=cart.items.map(v=>({variantId:String(v.variantId),quantity:v.quantity}));
  const suppliedPrices=quote.line_price_snapshot;
  const priceEvidence=suppliedPrices?.source==='shopify_storefront_cart_line_cost' &&
    suppliedPrices.subtotal_cents===subtotal &&
    Array.isArray(suppliedPrices.items) &&
    suppliedPrices.items.length===items.length &&
    items.every(item=>suppliedPrices.items.some(price=>
      price.variantId===item.variantId && price.quantity===item.quantity &&
      Number.isSafeInteger(price.unit_price_cents)&&price.unit_price_cents>=0&&
      price.subtotal_cents===price.quantity*price.unit_price_cents)) &&
    suppliedPrices.items.reduce((n,row)=>n+row.subtotal_cents,0)===subtotal ?
      suppliedPrices:null;
  const ts=quote.tax_line_snapshot;
  const taxEvidence=ts?.source==='shopify_admin_draft_calculate'&&
    Array.isArray(ts.lines)&&ts.lines.length<=20&&
    ts.lines.every(x=>typeof x.title==='string'&&x.title.trim()&&x.title.length<=200&&
      /^(0(?:\.\d{1,6})?|1(?:\.0{1,6})?)$/.test(String(x.rate))&&safe(x.amount_cents))&&
    ts.lines.reduce((n,x)=>n+x.amount_cents,0)===tax?
      {source:ts.source,lines:ts.lines.map(x=>({title:x.title,rate:String(x.rate),amount_cents:x.amount_cents}))}:null;
  const ds=quote.discount_snapshot;
  const discountEvidence=ds?.source==='shopify_storefront_cart_code_allocation'&&
    ds.type==='one_fixed_item_discount'&&/^[A-Za-z0-9_-]{1,100}$/.test(ds.code||'')&&
    ds.code.toLowerCase()===String(form.discountCode||'').toLowerCase()&&
    safe(ds.amount_cents)&&ds.amount_cents===discount&&discount<=subtotal&&
    items.length===1&&items[0].variantId===ds.variant_id?
      {source:ds.source,type:ds.type,code:ds.code,amount_cents:discount,variant_id:ds.variant_id}:null;
  const orderWrite=production||(env.WHOP_SANDBOX_ORDER_WRITE_ENABLED==='true'&&
    store.whop_sandbox_order_write_enabled===true);
  if(orderWrite&&(!priceEvidence||(tax>0&&!taxEvidence)||(discount>0&&!discountEvidence)))
    return respond(409,'SHOPIFY_ORDER_FINANCIAL_DETAILS_NOT_VERIFIED');
  const cartHash=await sha({storeId,items});
  const selectedShipping=(quote.shipping_groups||[]).map(group=>{
    const choice=(group.options||[]).find(x=>x.handle===group.selected_handle);
    return {title:String(choice?.title||'').slice(0,100),
      price_cents:choice?.price_cents};
  });
  if(!selectedShipping.length ||
     selectedShipping.some(x=>!x.title||!safe(x.price_cents)) ||
     selectedShipping.reduce((sum,x)=>sum+x.price_cents,0)!==shipping)
    return respond(409,'SHOPIFY_SELECTED_SHIPPING_DETAILS_UNVERIFIED');
  // Bind the quote to this buyer without persisting email or address.
  // HMAC prevents trivial guessing of low-entropy addresses from their digest.
  if(typeof env.ADMIN_TOKEN!=='string'||env.ADMIN_TOKEN.length<24)
    return respond(503,'CHECKOUT_FINGERPRINT_SECRET_UNAVAILABLE');
  const fingerprintKey=await crypto.subtle.importKey('raw',
    new TextEncoder().encode(env.ADMIN_TOKEN),
    {name:'HMAC',hash:'SHA-256'},false,['sign']);
  const buyerInput=JSON.stringify({
    email:String(form.email||'').trim().toLowerCase(),
    first:String(form.firstName||'').trim(),last:String(form.lastName||'').trim(),
    address1:String(form.address1||'').trim(),address2:String(form.address2||'').trim(),
    city:String(form.city||'').trim(),province:String(form.provinceCode||'').trim(),
    zip:String(form.zip||'').trim(),phone:String(form.phone||'').trim(),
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
  const fingerprintBytes=await crypto.subtle.sign('HMAC',fingerprintKey,
    new TextEncoder().encode(buyerInput));
  const buyerFingerprint=[...new Uint8Array(fingerprintBytes)]
    .map(x=>x.toString(16).padStart(2,'0')).join('');
  const quoteHash=await sha({buyerFingerprint,cartHash,subtotal,shipping,tax,discount,total,
    handles:form.shippingHandles||[],postal:form.zip||'',
    province:form.provinceCode||'',country:'US',
    ...(production?{environment:'production',profile:store.whop_profile,
      account_id:profile.account_id,product_id:profile.product_id}:{})});
  // Same cart + same final quote => same ID, so retries are recognized.
  const key='ci_'+quoteHash.slice(0,56);
  const now=Math.floor(Date.now()/1000);
  const sealedCustomer=await sealCheckoutCustomer(env,quoteHash,form);
  const record={v:2,store:storeId,profile:store.whop_profile,cart_hash:cartHash,
    ...(production?{environment:'production',account_id:profile.account_id,
      product_id:profile.product_id}:{}),
    quote_hash:quoteHash,items,selected_shipping:selectedShipping,
    ...(priceEvidence?{line_price_snapshot:priceEvidence}:{}),
    ...(taxEvidence?{tax_line_snapshot:taxEvidence}:{}),
    ...(discountEvidence?{discount_snapshot:discountEvidence}:{}),
    sealed_customer:sealedCustomer,
    quote_hash_algorithm:'sha256',currency:'USD',subtotal_cents:subtotal,
    shipping_cents:shipping,tax_cents:tax,discount_cents:discount,
    total_cents:total,state:'quoted',created_at:now,expires_at:now+900};
  return {ok:true,key,record,orderWrite,taxEvidence,discountEvidence,now};
}
// Internal Production staging: produces an encrypted, environment-bound
// intent from a trusted server quote only. No API calls or ledger writes.
// Never expose the record or encrypted customer envelope to the browser.
export async function previewProductionCheckoutIntent(env,args){
  const result=await buildCheckoutIntentRecord(env,args,'production');
  if(!result.ok)return result;
  return {ok:true,read_only:true,intent_id:result.key,record:result.record,
    payment_attempted:false,shopify_order_created:false,checkout_created:false};
}
export async function prepareSandboxCheckoutIntent(env,args,fetcher=fetch){
  return persistCheckoutIntent(env,args,fetcher,'sandbox');
}
export async function prepareProductionCheckoutIntent(env,args,fetcher=fetch){
  if(!checkoutReleaseState(args.profile,args.store,env).production_checkout_enabled)
    return respond(409,'AUTHORIZED_PRODUCTION_RELEASE_REQUIRED');
  return persistCheckoutIntent(env,args,fetcher,'production');
}
async function persistCheckoutIntent(env,args,fetcher,environment){
  const {storeId,store,profile}=args;
  const production=environment==='production';
  const built=await buildCheckoutIntentRecord(env,args,environment);
  if(!built.ok)return built;
  let {key,record}=built;
  const {orderWrite,taxEvidence,discountEvidence,now}=built;
  const {total_cents:total,tax_cents:tax,discount_cents:discount}=record;
  let quoteHash=record.quote_hash;
  try{
    const read=async()=> (await shopifyAdmin(store,
      'query{shop{id metafield(namespace:"whop_checkout",key:"'+key+'"){value compareDigest}}}',{},fetcher)).shop;
    let shop=await read();
    // Deterministic successor: concurrent requests converge on one CAS-created intent.
    // Only an independently verified terminal, uncollected payment may advance.
    if(production){
      const baseHash=quoteHash;
      for(let attempt=0;shop?.metafield&&attempt<5;attempt++){
        const previous=JSON.parse(shop.metafield.value);
        if(previous?.state!=='payment_confirmation_submitted')break;
        const status=await readProductionPaymentStatus({env,storeId,store,profile,intentId:key,
          quoteProof:await issueSandboxBuyerQuoteProof(env,storeId,quoteHash,now)},fetcher,now);
        if(status.ok!==true||status.state!=='payment_failed'||status.failure?.terminal_uncollected!==true)break;
        const parent=key;
        quoteHash=await sha({base_quote_hash:baseHash,previous_intent:parent});
        key='ci_'+quoteHash.slice(0,56);
        record={...record,quote_hash:quoteHash,retry_base_quote_hash:baseHash,retry_previous_intent:parent,
          sealed_customer:await sealCheckoutCustomer(env,quoteHash,args.form)};
        shop=await read();
      }
    }
    if(!shop?.id)throw Error('SHOPIFY_SHOP_ID_MISSING');
    if(shop.metafield){
      let existing;
      try{existing=JSON.parse(shop.metafield.value)}catch{}
      if(existing?.v===2&&existing?.quote_hash===quoteHash&&existing?.store===storeId&&
         existing.profile===store.whop_profile&&
         (production?(existing.environment==='production'&&existing.account_id===profile.account_id&&existing.product_id===profile.product_id):(existing.environment==null||existing.environment==='sandbox'))){
        // Refresh only an expired, never-used quoted intent. All checkout,
        // claimed, paid and ambiguous states remain immutable/review-only.
        if(existing.state==='quoted'&&Number(existing.expires_at)<now){
          if(!shop.metafield.compareDigest)
            return respond(409,'CHECKOUT_INTENT_REFRESH_DIGEST_UNAVAILABLE');
          const refreshed=await shopifyAdmin(store,
            'mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){metafields{id compareDigest}userErrors{code message}}}',
            {m:[{ownerId:shop.id,namespace:'whop_checkout',key,
              type:'json',value:JSON.stringify(record),
              compareDigest:shop.metafield.compareDigest}]},fetcher);
          if(refreshed.metafieldsSet?.userErrors?.length||
             !refreshed.metafieldsSet?.metafields?.[0]?.id)
            return respond(409,'CHECKOUT_INTENT_REFRESH_CONCURRENT_WRITE');
          return {ok:true,status:200,intent_id:key,reused:true,refreshed:true,
            state:'quoted',amount_cents:total,currency:'USD',
            quote_proof:await issueSandboxBuyerQuoteProof(env,storeId,quoteHash,now),
            expires_at:record.expires_at,checkout_created:false,
            payment_attempted:false,shopify_order_created:false,
            next_requirement:production?'PRODUCTION_VARIANT_REQUIRED':'SANDBOX_DYNAMIC_CONFIGURATION_CAN_BE_CREATED_IN_PRO_MODE'};
        }
        if(orderWrite&&(!existing.line_price_snapshot||
          (tax>0&&JSON.stringify(existing.tax_line_snapshot)!==JSON.stringify(taxEvidence))||
          (discount>0&&JSON.stringify(existing.discount_snapshot)!==JSON.stringify(discountEvidence))))
          return respond(409,'EXISTING_INTENT_FINANCIAL_EVIDENCE_MISSING_OR_CHANGED');
        const freshQuoteProof=['quoted','variant_created'].includes(existing.state)?
          await issueSandboxBuyerQuoteProof(env,storeId,quoteHash,now):null;
        return {ok:true,status:200,intent_id:key,reused:true,
          amount_cents:total,currency:'USD',
          state:existing.state,expires_at:existing.expires_at,
          quote_proof:freshQuoteProof,
          checkout_id:existing.state==='checkout_created'?existing.checkout_id:null,
          ...(production?{production_variant_id:existing.state==='variant_created'?existing.variant_id:null}:{}),
          sandbox_variant_id:!production&&['checkout_created','variant_created'].includes(existing.state)?
            existing.variant_id:null,
          variant_amount_cents:existing.state==='variant_created'?existing.variant_amount_cents:null,
          checkout_amount_cents:existing.state==='checkout_created'?existing.checkout_amount_cents:null,
          checkout_created:existing.state==='checkout_created',
          payment_attempted:existing.state==='payment_verified',
          shopify_order_created:existing.state==='order_created',
          next_requirement:'CHECK_EXISTING_CHECKOUT_OR_PAYMENT_STATE'};
      }
      return respond(409,'CHECKOUT_INTENT_KEY_COLLISION');
    }
    const data=await shopifyAdmin(store,
      'mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){metafields{id key compareDigest}userErrors{code message}}}',
      {m:[{ownerId:shop.id,namespace:'whop_checkout',key,
        type:'json',value:JSON.stringify(record),compareDigest:null}]},fetcher);
    if(data.metafieldsSet?.userErrors?.length||
       !data.metafieldsSet?.metafields?.[0]?.id)
      return respond(409,'CHECKOUT_INTENT_CONCURRENT_WRITE_OR_REJECTED');
    return {ok:true,status:201,intent_id:key,reused:false,
      amount_cents:total,currency:'USD',expires_at:now+900,
      state:'quoted',
      quote_proof:await issueSandboxBuyerQuoteProof(env,storeId,quoteHash,now),
      checkout_created:false,payment_attempted:false,
      shopify_order_created:false,
      next_requirement:'DYNAMIC_WHOP_CHECKOUT_NOT_YET_ENABLED'};
  }catch{
    return respond(503,'SHOPIFY_CHECKOUT_INTENT_PERSISTENCE_UNAVAILABLE');
  }
}
