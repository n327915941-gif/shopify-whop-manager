// V38 – signed, short-lived Shopify Storefront quote proof.
// No PII in the proof, no database, no payment capture or order creation.
const utf8=new TextEncoder();
const enc=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function dec(s){
  if(typeof s!=='string'||s.length<1||s.length>6000||!/^[A-Za-z0-9_-]+$/.test(s))throw Error('Invalid proof encoding');
  const v=s.replace(/-/g,'+').replace(/_/g,'/');
  const bytes=Uint8Array.from(atob(v.padEnd(Math.ceil(v.length/4)*4,'=')),x=>x.charCodeAt(0));
  if(enc(bytes)!==s)throw Error('Noncanonical proof encoding');
  return bytes;
}
async function key(secret){
  if(typeof secret!=='string'||secret.length<32)throw Error('Quote signing secret unavailable');
  // Domain separation prevents cross-use with other HMAC claims.
  const digest=await crypto.subtle.digest('SHA-256',utf8.encode('shopify-whop-quote-v38:'+secret));
  return crypto.subtle.importKey('raw',digest,{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}
const hex=buffer=>Array.from(new Uint8Array(buffer),n=>n.toString(16).padStart(2,'0')).join('');
const digest=async x=>hex(await crypto.subtle.digest('SHA-256',utf8.encode(JSON.stringify(x))));
const validId=(s,p)=>typeof s==='string'&&new RegExp('^'+p+'_[A-Za-z0-9]+$').test(s);
const validAmount=x=>Number.isSafeInteger(x)&&x>0&&x<=99999999999;
function normalizeCart(cart){
  if(!Array.isArray(cart?.items)||cart.items.length<1||cart.items.length>20)throw Error('Cart missing');
  const lines=cart.items.map(x=>{
    const variant=String(x.variantId||'');
    if(!/^\d{1,20}$/.test(variant)||!Number.isSafeInteger(x.quantity)||x.quantity<1||x.quantity>99)
      throw Error('Invalid cart line');
    return [variant,x.quantity];
  });
  lines.sort((a,b)=>a[0].localeCompare(b[0]));
  const summed=[];
  for(const [variant,qty] of lines) {
    const last=summed[summed.length-1];
    if(last&&last[0]===variant)last[1]+=qty;
    else summed.push([variant,qty]);
  }
  if(summed.some(x=>x[1]>99))throw Error('Invalid accumulated quantity');
  return summed;
}
function normalizeAddress(form){
  const data={};
  for(const k of ['email','firstName','lastName','address1','address2','city','provinceCode','zip','phone'])
    data[k]=typeof form?.[k]==='string'?form[k].trim():'';
  const country='US';
  if(!data.email||!data.lastName||!data.address1||!data.city||
    !/^[A-Z]{2}$/.test(data.provinceCode.toUpperCase())||!data.zip)
    throw Error('Delivery identity incomplete');
  data.provinceCode=data.provinceCode.toUpperCase();
  return {...data,country,discountCode:String(form?.discountCode||'').trim().toUpperCase(),
    shippingHandles:Array.isArray(form?.shippingHandles)?form.shippingHandles.map(String):[]};
}
export async function v38IssueQuoteProof({
  secret,storeId,whopProfileId,whopAccountId,whopProductId,planId,
  cart,form,quote,now=Date.now(),id=crypto.randomUUID()
}){
  if(!validId(whopAccountId,'biz')||!validId(whopProductId,'prod')||
     !validId(planId,'plan')||
     !/^[\w-]{1,80}$/.test(storeId||'')||
     !/^[\w-]{1,80}$/.test(whopProfileId||'')||
     !/^[0-9a-f-]{36}$/.test(id)||
     !Number.isSafeInteger(now)||
     quote?.ready!==true||quote?.total_estimated!==false||
     quote?.shipping_complete!==true||quote?.currency!=='USD'||
     !validAmount(quote?.total_cents)||
     quote?.discount?.status==='invalid_or_inapplicable')
    throw Error('Verified final quote and Whop binding required');
  const lines=normalizeCart(cart);
  const address=normalizeAddress(form);
  const cartDigest=await digest({v:1,storeId,lines});
  const detailsDigest=await digest({v:1,storeId,address,
    shipping_groups:quote.shipping_groups||[],total_cents:quote.total_cents});
  const claims={v:38,id,store_id:storeId,whop_profile:whopProfileId,
    account_id:whopAccountId,product_id:whopProductId,plan_id:planId,
    currency:'USD',total_cents:quote.total_cents,
    cart_digest:cartDigest,details_digest:detailsDigest,
    issued_at:now,expires_at:now+15*60*1000};
  const body=enc(utf8.encode(JSON.stringify(claims)));
  const sig=enc(new Uint8Array(await crypto.subtle.sign('HMAC',await key(secret),utf8.encode(body))));
  return {reference:body+'.'+sig,checkout_id:id,expires_at:claims.expires_at,
    cart_digest:cartDigest,details_digest:detailsDigest,
    payment_enabled:false,automatic_order_sync:false,
    order_creation_allowed:false,database_required:false};
}
export async function v38VerifyQuoteProof({
 secret,reference,now=Date.now(),storeId=null,planId=null,
 expectedCents=null,purpose='checkout'
}){
 const fail=reason=>({verified:false,reason,order_creation_allowed:false});
 try{
  if(typeof reference!=='string'||reference.length>6000)return fail('reference_missing_or_oversize');
  const parts=reference.split('.');
  if(parts.length!==2)return fail('reference_format_invalid');
  const mac=dec(parts[1]);
  if(mac.length!==32||!await crypto.subtle.verify('HMAC',await key(secret),mac,utf8.encode(parts[0])))
    return fail('reference_signature_invalid');
  const claims=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(dec(parts[0])));
  if(claims?.v!==38||!/^[0-9a-f-]{36}$/.test(claims.id||'')||
    !/^[\w-]{1,80}$/.test(claims.store_id||'')||
    !validId(claims.account_id,'biz')||!validId(claims.product_id,'prod')||
    !validId(claims.plan_id,'plan')||claims.currency!=='USD'||
    !validAmount(claims.total_cents)||
    !/^[a-f0-9]{64}$/.test(claims.cart_digest||'')||
    !/^[a-f0-9]{64}$/.test(claims.details_digest||'')||
    !Number.isSafeInteger(claims.issued_at)||
    !Number.isSafeInteger(claims.expires_at)||
    claims.expires_at-claims.issued_at!==900000||
    (purpose!=='checkout'&&purpose!=='historical_audit')||
    now<claims.issued_at-60000||
    (purpose==='checkout'&&now>claims.expires_at)||
    (purpose==='historical_audit'&&now>claims.expires_at+30*86400000)||
    (storeId!==null&&claims.store_id!==storeId)||
    (planId!==null&&claims.plan_id!==planId)||
    (expectedCents!==null&&claims.total_cents!==expectedCents))
    return fail('reference_claims_mismatch_or_expired');
  return {verified:true,reason:'signed_shopify_quote_matched',
    checkout_id:claims.id,store_id:claims.store_id,
    whop_profile:claims.whop_profile,account_id:claims.account_id,
    product_id:claims.product_id,plan_id:claims.plan_id,
    total_cents:claims.total_cents,currency:claims.currency,
    cart_digest:claims.cart_digest,details_digest:claims.details_digest,
    issued_at:claims.issued_at,expires_at:claims.expires_at,
    new_checkout_allowed:purpose==='checkout',historical_audit_only:purpose==='historical_audit',
    order_creation_allowed:false};
 }catch{return fail('reference_invalid');}
}
