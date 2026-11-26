// Create-only, sandbox-only checkout intent preparation.
// This does not create a Whop checkout, charge a customer or mark any Shopify order paid.
// D1 is required for durable one-to-one payment/Shopify-order reconciliation.
const digest = async value => {
  const bytes=new TextEncoder().encode(JSON.stringify(value));
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
};
const safeCents=value=>Number.isSafeInteger(value)&&value>=0&&value<=100000000;
export async function prepareSandboxCheckoutIntent(env,{storeId,store,profile,cart,quote,form}){
  if(profile?.sandbox!==true||profile.enabled!==true||
     store?.enabled!==true||store.whop_embed_test_enabled!==true)
    return {ok:false,status:409,reason:'ACTIVE_SANDBOX_ASSOCIATION_REQUIRED'};
  const db=env.CHECKOUT_DB;
  if(!db?.prepare)return {ok:false,status:503,reason:'CHECKOUT_D1_BINDING_REQUIRED'};
  if(!quote?.ready||quote.payment_reconciliation_ready!==true||
     quote.total_estimated!==false||quote.shipping_complete!==true||
     quote.quote_blockers?.length)
    return {ok:false,status:409,reason:'SHOPIFY_FINAL_QUOTE_NOT_VERIFIED',
      blockers:quote.quote_blockers||[]};
  const {subtotal_cents:subtotal,shipping_cents:shipping,tax_cents:tax,
    discount_cents:discount,total_cents:total,duty_cents:duty}=quote;
  if([subtotal,shipping,tax,discount,total,duty].some(v=>!safeCents(v))||
     duty!==0||total<=0||subtotal+shipping+tax-discount!==total||
     quote.currency!=='USD')
    return {ok:false,status:409,reason:'SHOPIFY_AMOUNT_COMPONENTS_NOT_RECONCILED'};
  if(!Array.isArray(cart.items)||!cart.items.length||cart.items.length>25||
     cart.items.some(v=>!/^\\d+$/.test(String(v.variantId))||
       !Number.isSafeInteger(v.quantity)||v.quantity<1))
    return {ok:false,status:400,reason:'CART_ITEMS_INVALID'};
  const sanitizedItems=cart.items.map(v=>({variantId:String(v.variantId),quantity:v.quantity}));
  const cartDigest=await digest({store:storeId,items:sanitizedItems});
  // Address hash only, never PII in D1. A later checkout stage must
  // retain consented shipping information via an appropriate encrypted store.
  const quoteDigest=await digest({cartDigest,subtotal,shipping,tax,discount,total,
    shippingHandles:form.shippingHandles||[],postal:form.zip||'',
    province:form.provinceCode||'',country:'US'});
  const id='ci_'+crypto.randomUUID().replace(/-/g,'');
  const now=Math.floor(Date.now()/1000);
  try{
    await db.prepare(`INSERT INTO checkout_intents
      (id,store_id,whop_profile_id,shop_domain,cart_digest,quote_digest,
       currency,subtotal_cents,shipping_cents,tax_cents,discount_cents,total_cents,
       created_at,updated_at,expires_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(id,storeId,store.whop_profile,store.domain,cartDigest,quoteDigest,
        'USD',subtotal,shipping,tax,discount,total,now,now,now+900).run();
    return {ok:true,status:201,intent_id:id,amount_cents:total,currency:'USD',
      expires_at:now+900,checkout_created:false,payment_attempted:false,
      shopify_order_created:false,
      next_requirement:'WHOP_SANDBOX_DYNAMIC_CHECKOUT_AND_DURABLE_PAYMENT_BINDING'};
  }catch{
    return {ok:false,status:503,reason:'CHECKOUT_INTENT_DATABASE_UNAVAILABLE'};
  }
}
