// Buyer-scoped, read-only settlement status. The existing checkout proof
// authenticates the exact immutable quote. Never charge or create an order here.
import {verifySandboxBuyerQuoteProof} from './sandbox-buyer-quote-proof.js';
const fail=(reason,status=409)=>({ok:false,reason,status,read_only:true});
export async function readSandboxPaymentStatus({env,storeId,store,profile,intentId,quoteProof},fetcher=fetch,now=Math.floor(Date.now()/1000)){
  if(!store?.enabled||store.whop_embed_test_enabled!==true||!profile?.enabled||
     profile.sandbox!==true||!/^ci_[a-f0-9]{56}$/.test(intentId||''))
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
       !/^[a-f0-9]{64}$/.test(r.quote_hash||'')||intentId!=='ci_'+r.quote_hash.slice(0,56)||
       !await verifySandboxBuyerQuoteProof(env,storeId,r.quote_hash,quoteProof,now))
      return fail('STATUS_PROOF_INVALID',401);
    const paid=['variant_payment_verified','order_create_preparing','order_created'].includes(r.state)&&
      /^pay_[A-Za-z0-9]{1,100}$/.test(r.payment_id||'')&&
      r.payment_amount_cents===r.total_cents&&r.payment_variant_id===r.variant_id&&
      Number.isSafeInteger(r.total_cents)&&r.total_cents>0&&r.currency==='USD';
    const created=paid&&r.state==='order_created'&&/^gid:\/\/shopify\/Order\/\d+$/.test(r.shopify_order_id||'');
    return {ok:true,status:200,read_only:true,sandbox:true,intent_id:intentId,
      amount_cents:r.total_cents,currency:'USD',payment_verified:paid,
      shopify_order_created:created,
      state:created?'order_created':paid?'payment_verified':
        r.payment_failure_reason?'review_required':'pending',
      ...(created?{order_reference:r.shopify_order_id.split('/').at(-1)}:{})};
  }catch{return fail('STATUS_READ_UNAVAILABLE',503);}
}
