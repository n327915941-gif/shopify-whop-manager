// V41: Shopify-native encrypted checkout snapshot support (NOT wired to live routes).
// No D1, KV, separate database or raw PII in the Shopify metafield value.
// Explicit caller action is required for writes; nothing is scheduled or enabled.
const te=new TextEncoder(), td=new TextDecoder('utf-8',{fatal:true});
const NS='whop_checkout',TTL=15*60*1000,MAX=20000;
const b64=a=>btoa(String.fromCharCode(...a)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function un64(s) {
  if(typeof s!=='string'||s.length>40000||!/^[A-Za-z0-9_-]+$/.test(s))throw Error('Bad base64url');
  const x=s.replace(/-/g,'+').replace(/_/g,'/');
  const bytes=Uint8Array.from(atob(x.padEnd(Math.ceil(x.length/4)*4,'=')),c=>c.charCodeAt(0));
  if(b64(bytes)!==s)throw Error('Noncanonical base64url encoding');
  return bytes;
}
const hex=a=>Array.from(new Uint8Array(a),n=>n.toString(16).padStart(2,'0')).join('');
const uuid=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(s);
const shopGid=s=>typeof s==='string'&&/^gid:\/\/shopify\/Shop\/\d{1,20}$/.test(s);
const storeId=s=>typeof s==='string'&&/^[\w-]{1,80}$/.test(s);
const monetary=n=>Number.isSafeInteger(n)&&n>=1&&n<=99999999999;
async function aesKey(secret){
  if(typeof secret!=='string'||secret.length<32)throw Error('Encryption secret missing');
  // Separate encryption key from V38 signing despite shared Cloudflare Secret.
  const digest=await crypto.subtle.digest('SHA-256',te.encode('shopify-snapshot-aesgcm-v41:'+secret));
  return crypto.subtle.importKey('raw',digest,'AES-GCM',false,['encrypt','decrypt']);
}
export async function v41SnapshotKey(checkoutId){
  if(!uuid(checkoutId))throw Error('Checkout ID invalid');
  const d=await crypto.subtle.digest('SHA-256',te.encode(checkoutId));
  return 'c_'+hex(d).slice(0,62);
}
function validateSnapshot(s,now) {
  if(!s||!uuid(s.checkout_id)||!storeId(s.store_id)||
    !monetary(s.quote?.total_cents)||s.quote?.currency!=='USD'||
    !Array.isArray(s.cart?.items)||s.cart.items.length<1||s.cart.items.length>20||
    !s.cart.items.every(x=>/^\d{1,20}$/.test(String(x.variantId||''))&&
      Number.isSafeInteger(x.quantity)&&x.quantity>=1&&x.quantity<=99)||
    typeof s.form?.email!=='string'||typeof s.form?.lastName!=='string'||
    !s.form?.address1||!s.form?.city||!s.form?.zip||
    typeof s.reference!=='string'||s.reference.length>6000||
    !Number.isSafeInteger(s.issued_at)||!Number.isSafeInteger(s.expires_at)||
    s.expires_at-s.issued_at!==TTL||
    now<s.issued_at-60000||now>s.expires_at)
    throw Error('Incomplete or expired checkout snapshot');
}
export async function v41SealSnapshot({secret,shopId,snapshot,now=Date.now()}){
  if(!shopGid(shopId))throw Error('Shop owner ID invalid');
  validateSnapshot(snapshot,now);
  const plain=te.encode(JSON.stringify({v:41,shop_id:shopId,...snapshot}));
  if(plain.length>MAX)throw Error('Checkout snapshot too large');
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const associated=te.encode('v41:'+shopId+':'+snapshot.checkout_id);
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:associated,tagLength:128},
    await aesKey(secret),plain);
  const record=JSON.stringify({v:41,iv:b64(iv),ciphertext:b64(new Uint8Array(cipher))});
  // Shopify metafield value cannot be read by the public Storefront API
  // unless explicitly exposed via a definition; the payload is encrypted anyway.
  return {key:await v41SnapshotKey(snapshot.checkout_id),namespace:NS,
    type:'multi_line_text_field',value:record,checkout_id:snapshot.checkout_id,
    expires_at:snapshot.expires_at,contains_plaintext_pii:false};
}
export async function v41UnsealSnapshot({
 secret,shopId,checkoutId,record,now=Date.now(),allowExpired=false
}){
 try{
  if(!shopGid(shopId)||!uuid(checkoutId)||typeof record!=='string'||record.length>40000)
    throw Error('Invalid snapshot owner');
  const parsed=JSON.parse(record);
  if(parsed?.v!==41)throw Error('Snapshot schema mismatch');
  const iv=un64(parsed.iv);
  if(iv.length!==12)throw Error('IV mismatch');
  const associated=te.encode('v41:'+shopId+':'+checkoutId);
  const bytes=await crypto.subtle.decrypt({
    name:'AES-GCM',iv,additionalData:associated,tagLength:128
  },await aesKey(secret),un64(parsed.ciphertext));
  const snapshot=JSON.parse(td.decode(bytes));
  if(snapshot?.v!==41||snapshot.shop_id!==shopId||
    snapshot.checkout_id!==checkoutId)throw Error('Snapshot identity mismatch');
  // Historical audit may inspect an expired snapshot only after external
  // Whop paid_at verification. Keep structural validation in BOTH modes.
  // The caller never receives customer PII in its public JSON response.
  validateSnapshot(snapshot,allowExpired
    ?Math.min(now,snapshot.expires_at):now);
  return {ok:true,snapshot};
 }catch{return {ok:false,reason:'snapshot_missing_or_invalid'};}
}
const GQL_READ='query($key:String!){shop{id metafield(namespace:"whop_checkout",key:$key){value compareDigest}}}';
const GQL_CREATE='mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){metafields{id compareDigest} userErrors{code field message}}}';
const GQL_DELETE='mutation($m:[MetafieldIdentifierInput!]!){metafieldsDelete(metafields:$m){deletedMetafields{key namespace ownerId} userErrors{field message}}}';
async function graphql(shop,token,query,variables,requestFetch){
 if(!/^[a-z0-9-]+\.myshopify\.com$/.test(shop||'')||
   typeof token!=='string'||!token)throw Error('Invalid Shopify connection');
 const response=await requestFetch('https://'+shop+'/admin/api/2026-10/graphql.json',{
  method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
  headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
  body:JSON.stringify({query,variables})
 });
 if(!response.ok)throw Error('Shopify GraphQL unavailable');
 const j=await response.json();
 if(j.errors?.length||!j.data)throw Error('Shopify GraphQL rejected');
 return j.data;
}
// Shopify CAS: compareDigest:null guarantees creation only if absent.
export async function v41WriteShopifySnapshot({
 shop,accessToken,shopId,record,requestFetch=fetch
}){
 if(!shopGid(shopId)||record?.namespace!==NS||
   record?.type!=='multi_line_text_field'||!/^c_[a-f0-9]{62}$/.test(record.key||'')||
   typeof record.value!=='string'||record.value.length>40000)
   return {written:false,reason:'snapshot_record_invalid'};
 try {
  const data=await graphql(shop,accessToken,GQL_CREATE,{m:[{
   ownerId:shopId,namespace:NS,key:record.key,type:record.type,
   value:record.value,compareDigest:null
  }]},requestFetch);
  const result=data.metafieldsSet;
  if(result?.userErrors?.length||!result?.metafields?.[0]?.compareDigest)
    return {written:false,reason:'shopify_compare_digest_create_rejected'};
  return {written:true,namespace:NS,key:record.key,
    compare_digest:result.metafields[0].compareDigest};
 }catch{return {written:false,reason:'shopify_snapshot_write_unknown_check_before_retry'};}
}
export async function v41ReadShopifySnapshot({
 shop,accessToken,shopId,checkoutId,secret,now=Date.now(),requestFetch=fetch,
 allowExpired=false
}){
 try{
  const key=await v41SnapshotKey(checkoutId);
  const data=await graphql(shop,accessToken,GQL_READ,{key},requestFetch);
  if(data.shop?.id!==shopId||typeof data.shop.metafield?.value!=='string')
    return {ok:false,reason:'shopify_snapshot_not_found'};
  const result=await v41UnsealSnapshot({
    secret,shopId,checkoutId,record:data.shop.metafield.value,now,allowExpired
  });
  if(!result.ok)return result;
  return {ok:true,snapshot:result.snapshot,
    compare_digest:data.shop.metafield.compareDigest};
 }catch{return {ok:false,reason:'shopify_snapshot_read_failed'};}
}
// Opt-in cleanup ONLY after independently confirmed completion/reconciliation.
// No automatic cleanup without a future explicit lifecycle integration.
export async function v41DeleteShopifySnapshot({
 shop,accessToken,shopId,checkoutId,requestFetch=fetch
}){
 try {
  if(!shopGid(shopId))throw Error('Invalid shop');
  const key=await v41SnapshotKey(checkoutId);
  const data=await graphql(shop,accessToken,GQL_DELETE,{
    m:[{ownerId:shopId,namespace:NS,key}]
  },requestFetch);
  const output=data.metafieldsDelete;
  const matched=output?.deletedMetafields?.some(x=>
    x?.ownerId===shopId&&x.namespace===NS&&x.key===key)===true;
  if(output?.userErrors?.length||!matched)
    return {deleted:false,reason:'shopify_snapshot_delete_not_confirmed'};
  return {deleted:true};
 }catch{return {deleted:false,reason:'shopify_snapshot_delete_failed'};}
}
