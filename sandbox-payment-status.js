// Buyer-scoped, read-only settlement status. The existing checkout proof
// authenticates the exact immutable quote. Never charge or create an order here.
import {verifySandboxBuyerQuoteProof} from './sandbox-buyer-quote-proof.js';
import {checkoutEnvironment,whopApiBase,usdPresentmentCents} from './checkout-environment.js';
const fail=(reason,status=409)=>({ok:false,reason,status,read_only:true});
export async function readSandboxPaymentStatus(args,fetcher=fetch,now=Math.floor(Date.now()/1000)){
  return readCheckoutPaymentStatus(args,fetcher,now,'sandbox');
}
export async function readProductionPaymentStatus(args,fetcher=fetch,now=Math.floor(Date.now()/1000)){
  return readCheckoutPaymentStatus(args,fetcher,now,'production');
}
async function readCheckoutPaymentStatus({env,storeId,store,profile,intentId,quoteProof},fetcher,now,environment){
  const production=environment==='production';
  if(!store?.enabled||(!production&&store.whop_embed_test_enabled!==true)||!profile?.enabled||
     checkoutEnvironment(profile)!==environment||!/^ci_[a-f0-9]{56}$/.test(intentId||''))
    return fail('STATUS_BINDING_INVALID',401);
  try{
    const auth=await fetcher('https://'+store.domain+'/admin/oauth/access_token',{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
      headers:{'Content-Type':'application/json'},body:JSON.stringify({
        grant_type:'client_credentials',client_id:store.client_id,client_secret:store.client_secret})});
    if(!auth.ok)return fail('STATUS_READ_UNAVAILABLE',503);
    const token=(await auth.json()).access_token;
    if(!token)return fail('STATUS_READ_UNAVAILABLE',503);
    const res=await fetcher('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
      headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
      body:JSON.stringify({query:'query($key:String!){shop{metafield(namespace:"whop_checkout",key:$key){value}}}',variables:{key:intentId}})});
    if(!res.ok)return fail('STATUS_READ_UNAVAILABLE',503);
    const j=await res.json();
    if(j.errors?.length)return fail('STATUS_READ_UNAVAILABLE',503);
    const r=JSON.parse(j.data?.shop?.metafield?.value||'null');
    if(r?.v!==2||r.store!==storeId||r.profile!==store.whop_profile||
       (production?(r.environment!=='production'||r.account_id!==profile.account_id||r.product_id!==profile.product_id):(r.environment!=null&&r.environment!=='sandbox'))||
       !/^[a-f0-9]{64}$/.test(r.quote_hash||'')||intentId!=='ci_'+r.quote_hash.slice(0,56)||
       !await verifySandboxBuyerQuoteProof(env,storeId,r.quote_hash,quoteProof,now))
      return fail('STATUS_PROOF_INVALID',401);
    const paid=['variant_payment_verified','order_create_preparing','order_created'].includes(r.state)&&
      /^pay_[A-Za-z0-9]{1,100}$/.test(r.payment_id||'')&&
      r.payment_amount_cents===r.total_cents&&r.payment_variant_id===r.variant_id&&
      Number.isSafeInteger(r.total_cents)&&r.total_cents>0&&r.currency==='USD';
    const created=paid&&r.state==='order_created'&&/^gid:\/\/shopify\/Order\/\d+$/.test(r.shopify_order_id||'');
    // A submitted payment may fail without ever emitting a successful receipt.
    // Read only the already-bound payment; never retry it or trust browser IDs.
    let failure=null,providerPaid=false;
    if(!paid&&r.state==='payment_confirmation_submitted'&&
       /^pay_[A-Za-z0-9]{1,100}$/.test(r.payment_id||'')&&
       /^plan_[A-Za-z0-9]{1,100}$/.test(r.variant_id||'')&&
       r.payment_variant_id===r.variant_id&&r.payment_amount_cents===r.total_cents&&
       Number.isSafeInteger(r.total_cents)&&r.total_cents>0&&r.currency==='USD'&&
       /^biz_[A-Za-z0-9]{1,100}$/.test(profile.account_id||'')&&profile.api_key){
      try{
        const res=await fetcher(whopApiBase(profile,environment)+'/payments/'+encodeURIComponent(r.payment_id),{
          method:'GET',redirect:'manual',signal:AbortSignal.timeout(8000),
          headers:{Authorization:'Bearer '+profile.api_key,Accept:'application/json','Api-Version-Date':'2026-11-25'}});
        if(res.ok){
          const p=await res.json();
          const exact=p?.id===r.payment_id&&p.account_id===profile.account_id&&
            p.product_id===profile.product_id&&p.variant_id===r.variant_id&&
            usdPresentmentCents(p.presentment_total)===r.total_cents&&
            (!production||(p.sandbox!==true&&p.test!==true&&p.livemode!==false));
          if(exact&&p.status==='paid'&&p.substatus==='succeeded'&&p.paid_at!=null)providerPaid=true;
          // "open / failed" is a failed attempt, not proof of final cancellation.
          // Keep the existing CAS lock even for reported failures.
          if(exact&&p.paid_at==null&&['open','void','uncollectible'].includes(p.status)&&
             ['failed','blocked','canceled','uncollectible','price_too_low'].includes(p.substatus)){
            const buyerSafeCodes=['insufficient_funds','expired_card','invalid_card_number','invalid_cvc','invalid_cvc_or_expiration','card_not_supported','generic_decline','card_declined_by_issuer','bank_declined','contact_issuer','processing_error'];
            const code=buyerSafeCodes.includes(p.decline_code)?p.decline_code:null;
            failure={provider_status:p.status,provider_substatus:p.substatus,decline_code:code,
              terminal_uncollected:['void','uncollectible'].includes(p.status)};
          }
        }
      }catch{/* No provider evidence: remain pending, never infer failure. */}
    }
    // Optional buyer receipt: only after the exact ledger payment and Shopify order are verified.
    // Never return raw Shopify or Whop objects, or full payment credentials.
    let receipt=null;
    if(created){
      const money=m=>{
        const a=m?.shopMoney;
        return a?.currencyCode==='USD'&&/^\d+(?:\.\d{1,2})?$/.test(String(a.amount))?
          Math.round(Number(a.amount)*100):null;
      };
      const str=(v,n=250)=>typeof v==='string'?v.slice(0,n):'';
      const address=a=>a?{name:str(a.name),address1:str(a.address1),address2:str(a.address2),
        city:str(a.city),province:str(a.province),zip:str(a.zip),country:str(a.country)}:null;
      try{
        const query='query($id:ID!){order(id:$id){id name email shippingAddress{name address1 address2 city province zip country} billingAddress{name address1 address2 city province zip country} subtotalPriceSet{shopMoney{amount currencyCode}} totalShippingPriceSet{shopMoney{amount currencyCode}} totalTaxSet{shopMoney{amount currencyCode}} totalDiscountsSet{shopMoney{amount currencyCode}} totalPriceSet{shopMoney{amount currencyCode}} shippingLines(first:50){nodes{title} pageInfo{hasNextPage}} lineItems(first:100){nodes{title variantTitle quantity discountedTotalSet{shopMoney{amount currencyCode}} image{url}} pageInfo{hasNextPage}}}}';
        const orderRes=await fetcher('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
          method:'POST',redirect:'manual',signal:AbortSignal.timeout(10000),
          headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
          body:JSON.stringify({query,variables:{id:r.shopify_order_id}})});
        if(orderRes.ok){
          const json=await orderRes.json(),o=json.data?.order;
          if(!json.errors?.length&&o?.id===r.shopify_order_id&&money(o.totalPriceSet)===r.total_cents&&
             Array.isArray(o.lineItems?.nodes)&&!o.lineItems.pageInfo?.hasNextPage&&
             !o.shippingLines?.pageInfo?.hasNextPage){
            receipt={order_name:str(o.name),email:str(o.email),shipping_address:address(o.shippingAddress),
              billing_address:address(o.billingAddress),shipping_methods:(o.shippingLines?.nodes||[]).map(x=>str(x.title)),
              subtotal_cents:money(o.subtotalPriceSet),shipping_cents:money(o.totalShippingPriceSet),
              tax_cents:money(o.totalTaxSet),discount_cents:money(o.totalDiscountsSet),
              items:o.lineItems.nodes.map(x=>({title:str(x.title),variant:str(x.variantTitle),
                quantity:Number.isSafeInteger(x.quantity)?x.quantity:null,total_cents:money(x.discountedTotalSet),
                image:/^https:\/\/cdn\.shopify\.com\//.test(x.image?.url||'')?x.image.url:null}))};
          }
        }
      }catch{/* Payment confirmation remains valid if optional receipt details are unavailable. */}
      if(receipt&&profile.api_key&&profile.account_id){
        try{
          const pRes=await fetcher(whopApiBase(profile,environment)+'/payments/'+encodeURIComponent(r.payment_id),{
            method:'GET',redirect:'manual',signal:AbortSignal.timeout(10000),
            headers:{Authorization:'Bearer '+profile.api_key,Accept:'application/json','Api-Version-Date':'2026-11-25'}});
          if(pRes.ok){
            const p=await pRes.json();
            if(p.id===r.payment_id&&(p.company?.id??p.company_id??p.account_id)===profile.account_id&&
               p.status==='paid'&&p.substatus==='succeeded'){
              const card=p.payment_instrument?.card;
              const brand=String(card?.brand||p.card_brand||'').toLowerCase();
              const last4=String(card?.last4||p.card_last4||'');
              if(/^[a-z0-9_ -]{2,25}$/.test(brand)||/^\d{4}$/.test(last4))
                receipt.card={brand:/^[a-z0-9_ -]{2,25}$/.test(brand)?brand:null,last4:/^\d{4}$/.test(last4)?last4:null};
            }
          }
        }catch{/* A missing card suffix must never be guessed. */}
      }
    }
    const purchased=created&&Array.isArray(r.items)&&r.items.length>0&&r.items.length<=25&&
      r.items.every(x=>/^\d{1,20}$/.test(String(x.variantId||''))&&Number.isSafeInteger(x.quantity)&&x.quantity>0)&&
      new Set(r.items.map(x=>String(x.variantId))).size===r.items.length?
      r.items.map(x=>({variant_id:String(x.variantId),quantity:x.quantity})):null;
    return {ok:true,status:200,read_only:true,sandbox:!production,intent_id:intentId,
      amount_cents:r.total_cents,currency:'USD',payment_verified:paid||providerPaid,
      ...(production&&r.payment_channel==='whop_express'?{payment_channel:'whop_express'}:{}),
      shopify_order_created:created,
      state:created?'order_created':(paid||providerPaid)?'payment_verified':
        failure?'payment_failed':r.payment_failure_reason?'review_required':'pending',
      ...(failure?{failure,automatic_retry_allowed:false}:r.payment_failure_reason?{failure:{
        stage:'whop_payment_create',
        reason:['WHOP_PAYMENT_CREATE_PERMISSION_DENIED','WHOP_PAYMENT_CREATE_AUTH_REJECTED','WHOP_PAYMENT_CREATE_REQUEST_REJECTED','WHOP_PAYMENT_OUTCOME_REQUIRES_RECONCILIATION'].includes(r.payment_failure_reason)?r.payment_failure_reason:'PAYMENT_OUTCOME_REQUIRES_REVIEW',
        provider_status:Number.isInteger(r.payment_provider_http_status)&&r.payment_provider_http_status>=400&&r.payment_provider_http_status<=599?r.payment_provider_http_status:null,
        provider_error_code:typeof r.payment_provider_error_code==='string'&&/^[a-z][a-z0-9_-]{1,64}$/.test(r.payment_provider_error_code)?r.payment_provider_error_code:null
      },automatic_retry_allowed:false}:{}),
      ...(created?{order_reference:r.shopify_order_id.split('/').at(-1),...(receipt?{receipt}:{}),...(purchased?{purchased_items:purchased}:{})}:{})};
  }catch{return fail('STATUS_READ_UNAVAILABLE',503);}
}
