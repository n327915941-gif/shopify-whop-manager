// V34 no-database, non-PII correlation proof for a Shopify-verified quote.
// Proof is not a durable checkout record and DOES NOT authorize order creation.
const te=new TextEncoder();
const td=new TextDecoder();
const ident=/^[A-Za-z0-9_-]{3,100}$/;
const isInt=x=>Number.isSafeInteger(x)&&x>0;
const b64url=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function fromB64url(s) {
  if(typeof s!=='string'||s.length>3000||!/^[A-Za-z0-9_-]+$/.test(s))throw Error('Invalid token encoding');
  const base=s.replace(/-/g,'+').replace(/_/g,'/');
  return Uint8Array.from(atob(base.padEnd(Math.ceil(base.length/4)*4,'=')),c=>c.charCodeAt(0));
}
async function hmacKey(secret) {
  if(typeof secret!=='string'||secret.length<32||secret.length>2048)
    throw Error('Correlation signing secret not configured');
  return crypto.subtle.importKey('raw',te.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}
function validClaims(c) {
  return c&&typeof c==='object'&&!Array.isArray(c)&&c.v===1&&
    ['checkout_id','store_id','whop_profile','plan_id','cart_digest'].every(k=>ident.test(c[k]||''))&&
    /^plan_[A-Za-z0-9]+$/.test(c.plan_id)&&c.currency==='USD'&&
    isInt(c.total_cents)&&Number.isSafeInteger(c.issued_at)&&
    Number.isSafeInteger(c.expires_at)&&c.expires_at>c.issued_at&&
    c.expires_at-c.issued_at<=15*60*1000;
}
export async function signCheckoutReference(secret,claims) {
  if(!validClaims(claims))throw Error('Invalid verified checkout claims');
  const payload=b64url(te.encode(JSON.stringify(claims)));
  const key=await hmacKey(secret);
  const signature=b64url(new Uint8Array(await crypto.subtle.sign('HMAC',key,te.encode(payload))));
  return payload+'.'+signature;
}
export async function verifyCheckoutReference(secret,token,{now=Date.now(),expectedProfile=null}={}) {
  try {
    if(typeof token!=='string'||token.length>3100)return {verified:false,reason:'invalid_reference'};
    const parts=token.split('.');
    if(parts.length!==2)return {verified:false,reason:'invalid_reference'};
    const key=await hmacKey(secret);
    const signature=fromB64url(parts[1]);
    if(signature.length!==32||!await crypto.subtle.verify('HMAC',key,signature,te.encode(parts[0])))
      return {verified:false,reason:'invalid_signature'};
    const claims=JSON.parse(td.decode(fromB64url(parts[0])));
    if(!validClaims(claims))return {verified:false,reason:'invalid_claims'};
    if(!Number.isSafeInteger(now)||now<claims.issued_at-60000||now>claims.expires_at)
      return {verified:false,reason:'expired_reference'};
    if(expectedProfile!==null&&claims.whop_profile!==expectedProfile)
      return {verified:false,reason:'profile_mismatch'};
    // Correlation is verified only at signature level. Payment/store/address
    // still require server verification and durable Shopify order linkage.
    return {verified:true,claims,order_creation_allowed:false};
  } catch {
    return {verified:false,reason:'invalid_reference'};
  }
}
