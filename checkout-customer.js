// AES-GCM envelope for checkout customer delivery data stored in Shopify metafields.
// Uses the existing ADMIN_TOKEN as key material; rotating it makes old records
// unreadable. Migrate/reconcile outstanding payments before rotating the token.
// Never put decrypted contents into Whop metadata, logs, or browser responses.
const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=s=>{
  if(!/^[A-Za-z0-9_-]+$/.test(s))throw Error('INVALID_ENVELOPE');
  const raw=atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4));
  return Uint8Array.from(raw,c=>c.charCodeAt(0));
};
async function aesKey(env){
  if(typeof env.ADMIN_TOKEN!=='string'||env.ADMIN_TOKEN.length<24)
    throw Error('CHECKOUT_ENCRYPTION_SECRET_UNAVAILABLE');
  const seed=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(
    'shopify-whop-shipping-envelope-v1\0'+env.ADMIN_TOKEN));
  return crypto.subtle.importKey('raw',seed,{name:'AES-GCM'},false,['encrypt','decrypt']);
}
export async function sealCheckoutCustomer(env,quoteHash,form){
  if(!/^[a-f0-9]{64}$/.test(quoteHash))throw Error('INVALID_QUOTE_DIGEST');
  const keys=['email','firstName','lastName','address1','address2',
    'city','provinceCode','zip','phone','billingName','billingAddress1',
    'billingAddress2','billingCity','billingProvinceCode','billingZip'];
  const customer={billingSameAsShipping:form.billingSameAsShipping!==false};
  for(const key of keys){
    const value=String(form[key]||'').trim();
    if(value.length>250)throw Error('SHIPPING_FIELD_TOO_LONG');
    customer[key]=value;
  }
  if(!customer.email||!customer.lastName||!customer.address1||
     !customer.city||!customer.provinceCode||!customer.zip)
    throw Error('SHIPPING_DETAILS_INCOMPLETE');
  if(!customer.billingSameAsShipping &&
     (!customer.billingName||!customer.billingAddress1||!customer.billingCity||
      !/^[A-Z]{2}$/.test(customer.billingProvinceCode)||
      !/^\\d{5}(?:-\\d{4})?$/.test(customer.billingZip)))
    throw Error('BILLING_DETAILS_INCOMPLETE');
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const cipher=await crypto.subtle.encrypt({
    name:'AES-GCM',iv,additionalData:new TextEncoder().encode(quoteHash)
  },await aesKey(env),new TextEncoder().encode(JSON.stringify(customer)));
  return {version:1,iv:b64(iv),ciphertext:b64(new Uint8Array(cipher))};
}
export async function openCheckoutCustomer(env,quoteHash,envelope){
  if(envelope?.version!==1||typeof envelope.iv!=='string'||
     typeof envelope.ciphertext!=='string'||!/^[a-f0-9]{64}$/.test(quoteHash))
    throw Error('INVALID_SHIPPING_ENVELOPE');
  const decrypted=await crypto.subtle.decrypt({
    name:'AES-GCM',iv:unb64(envelope.iv),
    additionalData:new TextEncoder().encode(quoteHash)
  },await aesKey(env),unb64(envelope.ciphertext));
  const customer=JSON.parse(new TextDecoder().decode(decrypted));
  if(typeof customer.email!=='string'||typeof customer.address1!=='string')
    throw Error('INVALID_SHIPPING_CONTENT');
  return customer;
}
