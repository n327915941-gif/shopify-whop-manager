// Read-only-in-Whop receipt reconciliation for per-cart Sandbox checkout.
// Records verified receipt in Shopify shop metafield; NEVER creates an order.
const QUERY='query($key:String!){shop{id metafield(namespace:"whop_checkout",key:$key){value compareDigest}}}';
const MUTATION='mutation($items:[MetafieldsSetInput!]!){metafieldsSet(metafields:$items){metafields{id compareDigest}userErrors{code message}}}';
async function gql(store,q,vars,fetcher){
  const t=await fetcher('https://'+store.domain+'/admin/oauth/access_token',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({grant_type:'client_credentials',
      client_id:store.client_id,client_secret:store.client_secret})
  });
  if(!t.ok)throw Error('SHOPIFY_AUTH_UNAVAILABLE');
  const token=(await t.json()).access_token;
  if(!token)throw Error('SHOPIFY_AUTH_UNAVAILABLE');
  const r=await fetcher('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
    body:JSON.stringify({query:q,variables:vars})
  });
  if(!r.ok)throw Error('SHOPIFY_GRAPHQL_HTTP_'+r.status);
  const result=await r.json();
  if(result.errors?.length||!result.data)throw Error('SHOPIFY_GRAPHQL_REJECTED');
  return result.data;
}
const cents=money=>{
  if(!money||String(money.currency).toUpperCase()!=='USD')return null;
  const raw=String(money.amount||'');
  if(!/^(?:0|[1-9]\d{0,8})(?:\.\d{1,2})?$/.test(raw))return null;
  const [whole,frac='']=raw.split('.');
  const value=Number(whole)*100+Number(frac.padEnd(2,'0'));
  return Number.isSafeInteger(value)?value:null;
};
export async function verifySandboxDynamicReceipt({storeId,store,profile,intentId,paymentId},fetcher=fetch){
  if(!/^ci_[a-f0-9]{56}$/.test(intentId)||!/^pay_[A-Za-z0-9]{1,100}$/.test(paymentId)||
     !store?.enabled||!profile?.enabled||profile.sandbox!==true)
    return {ok:false,status:400,reason:'SANDBOX_PAYMENT_IDENTITY_INVALID'};
  try{
    const d=await gql(store,QUERY,{key:intentId},fetcher);
    const f=d.shop?.metafield;
    if(!d.shop?.id||!f?.value)return {ok:false,status:404,reason:'INTENT_NOT_FOUND'};
    const record=JSON.parse(f.value);
    if(record.store!==storeId||record.profile!==store.whop_profile||
       !intentId.endsWith(String(record.quote_hash||'').slice(0,56)))
      return {ok:false,status:409,reason:'INTENT_STORE_MISMATCH'};
    if(record.state==='payment_verified')
      return {ok:record.payment_id===paymentId,status:record.payment_id===paymentId?200:409,
        reason:record.payment_id===paymentId?'RECEIPT_ALREADY_VERIFIED':'DIFFERENT_PAYMENT_ALREADY_VERIFIED',
        intent_id:intentId,payment_id:record.payment_id||null,
        amount_cents:record.total_cents,shopify_order_created:false};
    if(record.state!=='checkout_created'||!/^ch_[A-Za-z0-9]+$/.test(record.checkout_id||''))
      return {ok:false,status:409,reason:'CHECKOUT_NOT_CREATED_OR_LOCKED',
        intent_state:record.state};
    const response=await fetcher('https://sandbox-api.whop.com/api/v1/payments/'+encodeURIComponent(paymentId),{
      method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),
      headers:{Authorization:'Bearer '+profile.api_key,Accept:'application/json',
        'Api-Version-Date':'2026-11-23-3'}
    });
    if(!response.ok)return {ok:false,status:409,reason:'WHOP_PAYMENT_HTTP_'+response.status};
    const payment=await response.json();
    const amount=cents(payment.presentment_total)??cents(payment.total)??cents(payment.amounts?.total);
    const refundMoney=payment.amounts?.refunded??
      (payment.refunded_amount===undefined?null:
        {amount:payment.refunded_amount,currency:'USD'});
    const refunded=cents(refundMoney);
    const owner=payment.account_id??payment.company_id??payment.company?.id;
    const plan=payment.variant_id??payment.plan_id??payment.variant?.id;
    const meta=payment.metadata||{};
    const matched=payment.id===paymentId && payment.status==='paid' &&
      payment.substatus==='succeeded'&&owner===profile.account_id &&
      payment.checkout_configuration_id===record.checkout_id &&
      plan===record.variant_id &&
      amount===record.total_cents && refunded===0 &&
      meta.shopify_intent_id===intentId && meta.shopify_store_id===storeId &&
      meta.shopify_quote_digest===record.quote_hash &&
      meta.shopify_total_cents===String(record.total_cents) &&
      meta.shopify_currency==='USD';
    if(!matched)return {ok:false,status:409,reason:'PAYMENT_CART_ACCOUNT_AMOUNT_OR_METADATA_MISMATCH',
      provider_status:String(payment.status||'unknown'),provider_substatus:String(payment.substatus||'unknown'),
      shopify_order_created:false};
    const next={...record,state:'payment_verified',payment_id:paymentId,
      payment_verified_at:Math.floor(Date.now()/1000)};
    const saved=await gql(store,MUTATION,{items:[{
      ownerId:d.shop.id,namespace:'whop_checkout',key:intentId,
      value:JSON.stringify(next),type:'json',compareDigest:f.compareDigest
    }]},fetcher);
    if(saved.metafieldsSet?.userErrors?.length||!saved.metafieldsSet?.metafields?.[0]?.id)
      return {ok:false,status:409,reason:'PAYMENT_VERIFIED_LEDGER_CONCURRENT_WRITE',
        locked_for_review:true};
    return {ok:true,status:200,verified:true,intent_id:intentId,
      checkout_id:record.checkout_id,payment_id:paymentId,
      amount_cents:amount,currency:'USD',state:'payment_verified',
      shopify_order_created:false,automatic_order_sync:false,
      reason:'PAYMENT_VERIFIED_ORDER_CREATION_NOT_ENABLED'};
  }catch(e){return {ok:false,status:503,
    reason:String(e.message||'PAYMENT_VERIFICATION_UNAVAILABLE').slice(0,120)};}
}
