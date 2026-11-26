// V44: Authenticated Shopify shop metafield permission diagnostic.
// Never handles customer data, payments, or Shopify orders.
// Caller MUST require admin token and separate opt-in for the write probe.
async function v44ShopifyStorageProbe({
  store,requestFetch=fetch,runWriteTest=false
}){
 const base={version:'v44-shopify-storage-readiness',read_only:!runWriteTest,
  shopify_order_created:false,automatic_order_sync:false,
  payment_enabled:false,database_required:false};
 const fail=(reason,extra={})=>({...base,connected:false,reason,...extra});
 if(!store?.enabled||!store.client_id||!store.client_secret||
    !/^[a-z0-9-]+\.myshopify\.com$/.test(store.domain||''))
    return fail('shopify_store_configuration_unavailable');
 const baseURL='https://'+store.domain+'/admin/api/2026-10/graphql.json';
 let accessToken;
 try{
  const auth=await requestFetch('https://'+store.domain+'/admin/oauth/access_token',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({grant_type:'client_credentials',
      client_id:store.client_id,client_secret:store.client_secret})
  });
  if(!auth.ok)return fail('shopify_admin_auth_failed',{http_status:auth.status});
  accessToken=(await auth.json()).access_token;
  if(typeof accessToken!=='string'||!accessToken)return fail('shopify_admin_auth_failed');
 }catch{return fail('shopify_admin_auth_unavailable');}
 const graphql=async(query,variables={})=>{
  const r=await requestFetch(baseURL,{method:'POST',redirect:'manual',
    signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json',
      'X-Shopify-Access-Token':accessToken},
    body:JSON.stringify({query,variables})});
  if(!r.ok)throw Error('Shopify GraphQL request unavailable');
  const parsed=await r.json();
  if(parsed.errors?.length||!parsed.data)throw Error('Shopify GraphQL error');
  return parsed.data;
 };
 let shop;
 try {
  const data=await graphql('query{shop{id currencyCode} currentAppInstallation{accessScopes{handle}}}');
  if(!/^gid:\/\/shopify\/Shop\/\d{1,20}$/.test(data.shop?.id||''))
    return fail('shopify_shop_owner_unavailable');
  shop=data.shop;
  if(!runWriteTest) {
   return {...base,connected:true,reason:'read_only_shopify_graphql_access_ok',
     shop_currency:shop.currencyCode||null,
     access_scopes_available:Array.isArray(data.currentAppInstallation?.accessScopes),
     shop_metafield_write_verified:false,write_test_required:true};
  }
 }catch{return fail('shopify_graphql_scope_lookup_unavailable');}
 // A fresh, random no-PII probe is created CAS-if-absent and removed afterward.
 // No real order or customer record is mutated. Unknown outcomes are not retried.
 const nonce=crypto.randomUUID().replace(/-/g,'');
 const key='p_'+nonce;
 const namespace='whop_checkout_probe',value='probe-v44-'+nonce;
 const identifier={ownerId:shop.id,namespace,key};
 let created=false,readBack=false,deleted=false;
 const errors=[];
 try{
  const r=await graphql('mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){metafields{id compareDigest} userErrors{code message}}}',{
    m:[{...identifier,type:'single_line_text_field',value,compareDigest:null}]
  });
  if(r.metafieldsSet?.userErrors?.length||
     !r.metafieldsSet?.metafields?.[0]?.compareDigest)
    errors.push('shopify_metafield_cas_create_rejected');
  else created=true;
  if(created){
   const check=await graphql('query($key:String!){shop{id metafield(namespace:"whop_checkout_probe",key:$key){value}}}',{key});
   readBack=check.shop?.id===shop.id&&check.shop.metafield?.value===value;
   if(!readBack)errors.push('shopify_probe_readback_failed');
  }
 }catch{errors.push('shopify_probe_create_or_read_unknown');}
 // Attempt best-effort cleanup even if the create outcome is unknown.
 try{
  const rm=await graphql('mutation($m:[MetafieldIdentifierInput!]!){metafieldsDelete(metafields:$m){deletedMetafields{key namespace ownerId} userErrors{field message}}}',{
    m:[identifier]
  });
  deleted=rm.metafieldsDelete?.userErrors?.length===0&&
    rm.metafieldsDelete?.deletedMetafields?.some(x=>
      x?.key===key&&x?.namespace===namespace&&x?.ownerId===shop.id)===true;
  if(!deleted)errors.push('shopify_probe_cleanup_unconfirmed');
 }catch{errors.push('shopify_probe_cleanup_unavailable');}
 return {...base,connected:true,reason:errors.length?'probe_not_fully_verified':'shopify_shop_metafield_cas_verified',
  shop_metafield_write_verified:created&&readBack&&deleted,
  probe_created:created,probe_read_back:readBack,probe_deleted:deleted,
  probe_cleanup_needs_review:!deleted,
  diagnostic_errors:errors,permission_test_only:true};
}


// V46 recovery: list only the exact V44 test namespace; delete requires an
// explicit admin confirmation, existing opt-in and exact key/value match.
// Never deletes unrelated customer/business metafields or creates new records.
async function cleanupPreviousProbe({env,requestFetch,deleteKey=null}){
 const result={version:'v46-probe-cleanup',read_only:!deleteKey,
   shopify_order_created:false,automatic_order_sync:false,
   database_required:false};
 const fail=reason=>({...result,ok:false,reason});
 const domain=env.SHOPIFY_TEST_DOMAIN;
 if(!/^[a-z0-9-]+\.myshopify\.com$/.test(domain||'')||
    !env.SHOPIFY_TEST_CLIENT_ID||!env.SHOPIFY_TEST_CLIENT_SECRET)
   return fail('shopify_connection_unavailable');
 try{
  const auth=await requestFetch('https://'+domain+'/admin/oauth/access_token',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({grant_type:'client_credentials',
      client_id:env.SHOPIFY_TEST_CLIENT_ID,
      client_secret:env.SHOPIFY_TEST_CLIENT_SECRET})
  });
  if(!auth.ok)return fail('shopify_auth_unavailable');
  const token=(await auth.json()).access_token;
  if(typeof token!=='string'||!token)return fail('shopify_auth_unavailable');
  const gql=async(query,variables={})=>{
    const response=await requestFetch('https://'+domain+'/admin/api/2026-10/graphql.json',{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
      headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
      body:JSON.stringify({query,variables})
    });
    if(!response.ok)throw Error('transport');
    const json=await response.json();
    if(json.errors?.length||!json.data)throw Error('graphql');
    return json.data;
  };
  // Stop on pagination rather than claim completeness. Only match random
  // V44 test keys whose values exactly encode the same random suffix.
  const data=await gql('query{shop{id metafields(first:100,namespace:"whop_checkout_probe"){nodes{key value} pageInfo{hasNextPage}}}}');
  const shop=data.shop;
  if(!/^gid:\/\/shopify\/Shop\/\d{1,20}$/.test(shop?.id||'')||
      !Array.isArray(shop.metafields?.nodes))
    return fail('probe_listing_unavailable');
  const matches=shop.metafields.nodes.filter(x=>
    /^p_[a-f0-9]{32}$/.test(x.key||'')&&
    x.value==='probe-v44-'+x.key.slice(2));
  if(shop.metafields.pageInfo?.hasNextPage)
    return fail('probe_listing_incomplete_manual_review_required');
  const keys=matches.map(x=>x.key);
  if(!deleteKey)return {...result,ok:true,
    reason:'test_only_probe_list_complete',
    leftover_count:keys.length,keys};
  if(!/^p_[a-f0-9]{32}$/.test(deleteKey)||!keys.includes(deleteKey))
    return fail('selected_test_probe_not_found_or_value_mismatch');
  const rm=await gql('mutation($m:[MetafieldIdentifierInput!]!){metafieldsDelete(metafields:$m){deletedMetafields{key namespace ownerId} userErrors{field message}}}',{
    m:[{ownerId:shop.id,namespace:'whop_checkout_probe',key:deleteKey}]
  });
  const deletion=rm.metafieldsDelete;
  const confirmed=deletion?.userErrors?.length===0&&
    deletion.deletedMetafields?.some(x=>x?.key===deleteKey&&
      x.namespace==='whop_checkout_probe'&&x.ownerId===shop.id)===true;
  return {...result,ok:confirmed,reason:confirmed?'test_probe_deleted':'probe_deletion_not_confirmed',
    selected_key:deleteKey,deleted:confirmed,manual_review_required:!confirmed};
 }catch{return fail('probe_cleanup_api_unavailable');}
}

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
async function v41SnapshotKey(checkoutId){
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
async function v41SealSnapshot({secret,shopId,snapshot,now=Date.now()}){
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
async function v41UnsealSnapshot({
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
async function v41WriteShopifySnapshot({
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
async function v41ReadShopifySnapshot({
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
async function v41DeleteShopifySnapshot({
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



// V53: the ONLY test record uses synthetic data, never a buyer address.
// Always clean up in finally when a confirmed synthetic record exists.
async function v53SyntheticSnapshotTest({env,requestFetch,now=Date.now()}){
 const base={version:'v53-encrypted-snapshot-test',test_only:true,
   shopify_order_created:false,whop_payment_attempted:false,
   database_required:false};
 const report=(reason,extra={})=>({...base,reason,...extra});
 const domain=env.SHOPIFY_TEST_DOMAIN;
 const secret=env.SHOPIFY_TEST_ADMIN_TOKEN;
 if(!/^[a-z0-9-]+\.myshopify\.com$/.test(domain||'')||
    typeof secret!=='string'||secret.length<32)
   return report('test_config_invalid',{ok:false});
 const checkoutId=crypto.randomUUID(),audit={
   oauth_verified:false,cas_written:false,readback_verified:false,
   delete_confirmed:false,absence_verified:false
 };
 let ownerId=null,token=null,createdRecord=null;
 try{
  const response=await requestFetch('https://'+domain+'/admin/oauth/access_token',{
   method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({grant_type:'client_credentials',
     client_id:env.SHOPIFY_TEST_CLIENT_ID,client_secret:env.SHOPIFY_TEST_CLIENT_SECRET})
  });
  if(!response.ok)throw Error('shopify_oauth_failed');
  token=(await response.json()).access_token;
  if(typeof token!=='string'||!token)throw Error('shopify_oauth_failed');
  audit.oauth_verified=true;
  const owner=await requestFetch('https://'+domain+'/admin/api/2026-10/graphql.json',{
   method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
   headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
   body:JSON.stringify({query:'query{shop{id}}'})
  });
  if(!owner.ok)throw Error('shopify_owner_lookup_failed');
  ownerId=(await owner.json())?.data?.shop?.id;
  if(!/^gid:\/\/shopify\/Shop\/\d{1,20}$/.test(ownerId||''))
    throw Error('shopify_owner_lookup_failed');
  const snapshot={
   checkout_id:checkoutId,store_id:'synthetic_checkout_test',
   issued_at:now,expires_at:now+900000,
   reference:'synthetic-not-a-real-signed-whop-reference',
   cart:{items:[{variantId:'123456',quantity:1}]},
   quote:{currency:'USD',total_cents:100},
   form:{email:'synthetic@example.invalid',firstName:'Synthetic',
     lastName:'Test',address1:'100 Example Test Road',address2:'',
     city:'Example City',provinceCode:'CA',zip:'90001'}
  };
  createdRecord=await v41SealSnapshot({
   secret,shopId:ownerId,snapshot,now
  });
  const write=await v41WriteShopifySnapshot({
   shop:domain,accessToken:token,shopId:ownerId,
   record:createdRecord,requestFetch
  });
  if(!write.written)throw Error('shopify_snapshot_cas_write_unconfirmed');
  audit.cas_written=true;
  const roundtrip=await v41ReadShopifySnapshot({
   shop:domain,accessToken:token,shopId:ownerId,
   checkoutId,secret,now,requestFetch
  });
  if(!roundtrip.ok||
    roundtrip.snapshot?.form?.address1!==snapshot.form.address1||
    roundtrip.snapshot?.checkout_id!==checkoutId)
    throw Error('encrypted_shopify_snapshot_readback_failed');
  audit.readback_verified=true;
 }catch(error){
  audit.reason=typeof error?.message==='string'&&
    /^(shopify_|encrypted_)/.test(error.message)
      ?error.message:'synthetic_snapshot_test_failed';
 }finally{
  // Even on ambiguous writes, try to read the exact random checkout record.
  // Delete only if decryption authenticates our own synthetic checkout.
  if(token&&ownerId&&createdRecord){
   try{
    const read=await v41ReadShopifySnapshot({
     shop:domain,accessToken:token,shopId:ownerId,
     checkoutId,secret,now,requestFetch
    });
    if(read.ok&&read.snapshot?.checkout_id===checkoutId&&
       read.snapshot.form?.email==='synthetic@example.invalid'){
      const removal=await v41DeleteShopifySnapshot({
       shop:domain,accessToken:token,shopId:ownerId,checkoutId,requestFetch
      });
      audit.delete_confirmed=removal.deleted===true;
      if(audit.delete_confirmed){
       const after=await v41ReadShopifySnapshot({
        shop:domain,accessToken:token,shopId:ownerId,
        checkoutId,secret,now,requestFetch
       });
       audit.absence_verified=after.ok===false&&
         after.reason==='shopify_snapshot_not_found';
      }
    } else if(!read.ok&&read.reason==='shopify_snapshot_not_found'){
      audit.absence_verified=true;
    }
   }catch{}
  }
 }
 const ok=audit.oauth_verified&&audit.cas_written&&audit.readback_verified&&
   audit.delete_confirmed&&audit.absence_verified;
 return report(ok?'encrypted_shopify_snapshot_roundtrip_verified':
   audit.reason||'synthetic_snapshot_incomplete_or_cleanup_unconfirmed',{
     ok,oauth_verified:audit.oauth_verified,
     encrypted_cas_write_verified:audit.cas_written,
     encrypted_readback_verified:audit.readback_verified,
     test_record_deleted:audit.delete_confirmed,
     post_delete_absence_verified:audit.absence_verified,
     manual_cleanup_review_required:!audit.absence_verified,
     // Synthetic randomly named key only, for cleanup review if necessary.
     synthetic_test_key:!audit.absence_verified?createdRecord?.key||null:null,
     real_customer_data_used:false,order_creation_allowed:false
   });
}
const SNAPSHOT_PANEL=String.raw`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>V53 Shopify 加密快照联调</title>
<style>body{font-family:system-ui,"Microsoft YaHei",sans-serif;background:#f4f7fb;max-width:720px;margin:30px auto;padding:18px;color:#162436}
main{background:white;padding:24px;border-radius:14px;border:1px solid #dde5ed}
h1{font-size:22px}p{line-height:1.7}
input[type=password],input[type=text]{box-sizing:border-box;width:100%;padding:11px;border:1px solid #abc;border-radius:7px}
label{display:block;margin:12px 0}
button{background:#1656a1;color:white;border:0;border-radius:8px;padding:13px;cursor:pointer}
button:disabled{opacity:.5}pre{padding:14px;background:#f1f5f9;white-space:pre-wrap;overflow-wrap:anywhere}
</style></head><body><main><h1>V53 Shopify 加密快照联调</h1>
<p>仅在独立测试 Worker 内运行。使用虚构的邮箱、地址和商品，不会触发 Whop 付款或 Shopify 订单。</p>
<p>本测试会在 Shopify 写入一条随机的加密测试 Metafield，读取、解密验证、删除，再检查已删除。</p>
<label>测试管理令牌<input type="password" id="token" autocomplete="off"></label>
<label><input type="checkbox" id="consent"> 我授权进行一次合成加密快照写入及删除测试</label>
<label>输入确认短语 SHOPIFY_ENCRYPTED_SNAPSHOT_TEST
<input type="text" id="confirm" autocomplete="off"></label>
<button id="run" type="button">执行一次加密快照联调</button>
<pre id="result">尚未运行。写入开关默认关闭。</pre>
</main><script>
(()=>{
const $=x=>document.getElementById(x);
$('run').onclick=async()=>{
 const token=$('token').value;
 if(token.length<32||!$('consent').checked||
  $('confirm').value!=='SHOPIFY_ENCRYPTED_SNAPSHOT_TEST'){
  $('result').textContent='需填写令牌、勾选确认并输入准确短语';return;
 }
 $('run').disabled=true;$('result').textContent='正在进行加密快照单次测试…';
 try{
  const r=await fetch('/snapshot-test',{method:'POST',cache:'no-store',
   headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},
   body:JSON.stringify({confirm:'SHOPIFY_ENCRYPTED_SNAPSHOT_TEST'})});
  $('result').textContent=JSON.stringify({http_status:r.status,...await r.json()},null,2);
 }catch{$('result').textContent='请求失败；请不要重复写入，先检查 Shopify 测试记录';}
 finally{$('run').disabled=false;}
};
})();
</script></body></html>`;

// Independent staging probe: no Shopify × Whop production Worker imports.
// Only tests a store's Shop metafield permissions. Absolutely NO payment APIs.
const WEB_PANEL=String.raw`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Shopify Metafield 权限隔离测试</title>
<style>
:root{font-family:system-ui,"Microsoft YaHei",sans-serif;color:#142235;background:#f2f5fa}
body{max-width:750px;margin:24px auto;padding:0 14px}
main{padding:22px;background:#fff;border-radius:14px;border:1px solid #dce4ee}
h1{font-size:22px}p{line-height:1.6}
input[type=password],input[type=text]{width:100%;box-sizing:border-box;padding:13px;border:1px solid #9aafc4;border-radius:8px}
button{padding:11px 16px;border:0;border-radius:8px;background:#1757a6;color:#fff;cursor:pointer;margin-top:10px}
button:disabled{opacity:.5}
pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f1f5fa;padding:14px;border-radius:8px}
label{display:block;margin:14px 0 7px}
.warn{color:#995311}
</style></head><body><main>
<h1>Shopify 存储权限 · 独立测试</h1>
<p>版本 V46（修复 Metafield 删除查询）。只检查 Shopify 店铺 Metafield 权限；不会调用 Whop，也不会创建 Shopify 订单。无需 D1/KV/数据库。</p>
<label for="secret">SHOPIFY_TEST_ADMIN_TOKEN（只在本页使用，不保存）</label>
<input id="secret" type="password" autocomplete="off" placeholder="粘贴测试令牌">
<button type="button" id="read">只读检查 Shopify 连接和权限</button>
<p class="warn">下面的可选写入测试只会创建一条随机、无个人资料的临时 Metafield，核对后尝试删除。只有你明确启用 Cloudflare 写入测试开关才会执行。</p>
<label><input type="checkbox" id="consent"> 我确认这是测试店铺或已授权进行一次临时写入检查</label>
<label for="confirm">需要输入 SHOPIFY_METAFIELD_TEST_WRITE 才能开始写入测试</label>
<input id="confirm" type="text" autocomplete="off" placeholder="确认短语">
<button type="button" id="write">临时写入 → 读取 → 删除测试</button>
<p class="warn">上次测试若显示 probe_deleted:false，请先使用下方清理功能，不要再创建新测试值。</p>
<button type="button" id="leftovers">查找历史临时测试记录（只读）</button>
<label for="cleanup-key">选择要删除的历史测试 Key（必须从只读查询结果复制）</label>
<input id="cleanup-key" type="text" autocomplete="off" placeholder="p_32位随机十六进制">
<button type="button" id="cleanup">仅清理指定历史测试记录（不创建新记录）</button>
<pre id="out" role="status">尚未开始。建议先执行只读检查。</pre>
</main><script>
(()=>{'use strict';
const $=id=>document.getElementById(id);
async function inspect(write){
 const token=$('secret').value;
 if(token.length<32){$('out').textContent='缺少测试令牌';return;}
 if(write&&(!$('consent').checked||$('confirm').value!=='SHOPIFY_METAFIELD_TEST_WRITE')){
  $('out').textContent='请勾选确认并输入准确的确认短语';return;
 }
 $('read').disabled=$('write').disabled=true;
 $('out').textContent='正在联系 Shopify 测试端点…';
 try {
  const response=await fetch('/inspect',{
   method:'POST',cache:'no-store',
   headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},
   body:JSON.stringify(write?{write_test:true,confirm:'SHOPIFY_METAFIELD_TEST_WRITE'}:{write_test:false})
  });
  const json=await response.json();
  $('out').textContent=JSON.stringify({http_status:response.status,...json},null,2);
 }catch{$('out').textContent='请求失败，请检查 Cloudflare Worker 部署及网络。';}
 finally{$('read').disabled=$('write').disabled=false;}
}
async function leftover(deleteOne){
 const token=$('secret').value;
 if(token.length<32){$('out').textContent='缺少测试令牌';return;}
 if(deleteOne&&(!$('consent').checked||$('confirm').value!=='SHOPIFY_METAFIELD_TEST_WRITE')){
  $('out').textContent='删除操作需要勾选确认并输入原确认短语';return;
 }
 const key=$('cleanup-key').value.trim();
 if(deleteOne&&!/^p_[a-f0-9]{32}$/.test(key)){
  $('out').textContent='必须复制由上方只读功能返回的准确测试 Key';return;
 }
 $('out').textContent='正在核查历史测试记录…';
 try{
  const response=await fetch('/probe-leftovers',{
   method:'POST',cache:'no-store',
   headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},
   body:JSON.stringify(deleteOne?
    {delete_key:key,confirm:'SHOPIFY_METAFIELD_TEST_WRITE'}:{})
  });
  const json=await response.json();
  $('out').textContent=JSON.stringify({http_status:response.status,...json},null,2);
 }catch{$('out').textContent='网络或 Worker 请求失败';}
}
$('leftovers').onclick=()=>leftover(false);
$('cleanup').onclick=()=>leftover(true);
$('read').onclick=()=>inspect(false);
$('write').onclick=()=>inspect(true);
})();
</script></body></html>`;

// V74: ONLY Shopify Admin read queries. This works even with
// SHOPIFY_TEST_ALLOW_WRITE=false. No Whop, no Shopify mutations or orders.
async function v74ShopifyAdminSchemaAudit({env,requestFetch}){
 const flags={version:'v80-shopify-admin-paid-fields-readiness',
  read_only:true,shopify_order_created:false,whop_payment_attempted:false,
  database_required:false,write_test_required:false};
 const fail=reason=>({...flags,ok:false,reason,
  all_schema_fields_verified:false,paid_order_fields_verified:false,
  order_scopes_verified:false,schema_readiness:'BLOCKED',
  manual_review_required:true,order_creation_allowed:false,
  automatic_order_sync:false});
 const domain=env.SHOPIFY_TEST_DOMAIN;
 if(!/^[a-z0-9-]+\.myshopify\.com$/.test(domain||''))
   return fail('shopify_domain_invalid');
 let token;
 try{
  const response=await requestFetch('https://'+domain+'/admin/oauth/access_token',{
   method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({grant_type:'client_credentials',
     client_id:env.SHOPIFY_TEST_CLIENT_ID,
     client_secret:env.SHOPIFY_TEST_CLIENT_SECRET})
  });
  if(!response.ok)throw Error('oauth');
  token=(await response.json()).access_token;
  if(typeof token!=='string'||!token)throw Error('oauth');
 }catch{return fail('shopify_oauth_unavailable');}
 const gql=async(query,variables={})=>{
  const resp=await requestFetch('https://'+domain+'/admin/api/2026-10/graphql.json',{
   method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
   headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
   body:JSON.stringify({query,variables})
  });
  if(!resp.ok)throw Error('graphql_transport');
  const j=await resp.json();
  if(j.errors?.length||!j.data)throw Error('graphql_errors');
  return j.data;
 };
 const requested={
  OrderCreateOrderInput:['lineItems','shippingLines','metafields','transactions',
   'sourceIdentifier','shippingAddress','currency','financialStatus','test'],
  OrderCreateOrderTransactionInput:['amountSet','gateway','kind','status','test'],
  OrderCreateLineItemInput:['variantId','quantity','priceSet'],
  OrderCreateShippingLineInput:['title','priceSet','code'],
  DraftOrderInput:['lineItems','shippingAddress','shippingLine',
   'presentmentCurrencyCode','acceptAutomaticDiscounts']
 };
 try{
  const keys=Object.keys(requested);
  const data=await gql('query($a:String!,$b:String!,$c:String!,$d:String!,$e:String!){a:__type(name:$a){inputFields{name}} b:__type(name:$b){inputFields{name}} c:__type(name:$c){inputFields{name}} d:__type(name:$d){inputFields{name}} e:__type(name:$e){inputFields{name}} currentAppInstallation{accessScopes{handle}}}',{
   a:keys[0],b:keys[1],c:keys[2],d:keys[3],e:keys[4]
  });
  const schema={};
  for(let i=0;i<keys.length;i++){
   const value=data?.[['a','b','c','d','e'][i]];
   const present=Array.isArray(value?.inputFields)?
     new Set(value.inputFields.map(x=>x.name)) : null;
   schema[keys[i]]={
    available:present!==null,
    fields_verified:present!==null&&requested[keys[i]].every(x=>present.has(x)),
    missing_fields:present===null?[...requested[keys[i]]]:
     requested[keys[i]].filter(x=>!present.has(x))
   };
  }
  const granted=new Set((data?.currentAppInstallation?.accessScopes||[])
    .map(x=>x.handle));
  const scopes={
   read_orders:granted.has('read_orders'),
   write_orders:granted.has('write_orders'),
   write_draft_orders:granted.has('write_draft_orders')
  };
  // This is visibility only; write_orders scope is NEVER permission to
  // automatically send an orderCreate mutation from this Worker.
  const allVerified=Object.values(schema).every(x=>x.fields_verified);
  const paidFieldsVerified=['financialStatus','test'].every(
   name=>!schema.OrderCreateOrderInput.missing_fields.includes(name));
  const scopesVerified=scopes.read_orders&&scopes.write_orders;
  // Schema readiness is NOT authorization to write orders: live API
  // introspection confirms field names only, not payment correctness.
  const manualReviewRequired=!allVerified||!scopesVerified;
  return {...flags,ok:true,reason:'shopify_admin_schema_inspected',
   all_schema_fields_verified:allVerified,
   paid_order_fields_verified:paidFieldsVerified,
   order_scopes_verified:scopesVerified,
   schema_readiness:allVerified&&scopesVerified?'FIELDS_PRESENT':'BLOCKED',
   manual_review_required:manualReviewRequired,
   schema,scopes,order_creation_allowed:false,automatic_order_sync:false};
 }catch{return fail('shopify_admin_schema_or_scopes_query_unavailable');}
}
// V89: introspect readback fields only; no Shopify order contents or mutations.
async function v89ReadbackSchemaAudit({env,requestFetch}){
 const flags={version:'v89-order-readback-schema',read_only:true,
  order_creation_allowed:false,automatic_order_sync:false,
  shopify_order_created:false,whop_payment_attempted:false};
 const fail=reason=>({...flags,ok:false,reason,
  all_readback_fields_verified:false,manual_review_required:true});
 const domain=env.SHOPIFY_TEST_DOMAIN;
 if(!/^[a-z0-9-]+\.myshopify\.com$/.test(domain||''))
  return fail('shopify_domain_invalid');
 let token;
 try{
  const response=await requestFetch('https://'+domain+'/admin/oauth/access_token',{
   method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({grant_type:'client_credentials',
    client_id:env.SHOPIFY_TEST_CLIENT_ID,
    client_secret:env.SHOPIFY_TEST_CLIENT_SECRET})
  });
  if(!response.ok)throw Error('oauth');
  token=(await response.json()).access_token;
  if(typeof token!=='string'||!token)throw Error('oauth');
 }catch{return fail('shopify_oauth_unavailable');}
 const required={
  Order:['id','displayFinancialStatus','currencyCode','currentTotalPriceSet','test','transactions','transactionsCount','metafield'],
  OrderTransaction:['id','gateway','kind','status','test','amountSet']
 };
 try{
  const query='query($order:String!,$transaction:String!){order:__type(name:$order){fields{name args{name}}} transaction:__type(name:$transaction){fields{name}} currentAppInstallation{accessScopes{handle}}}';
  const response=await requestFetch('https://'+domain+'/admin/api/2026-10/graphql.json',{
   method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
   headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
   body:JSON.stringify({query,variables:{order:'Order',transaction:'OrderTransaction'}})
  });
  if(!response.ok)throw Error('transport');
  const parsed=await response.json();
  if(parsed.errors?.length||!parsed.data)throw Error('graphql');
  const schema={};
  for(const [name,key] of [['Order','order'],['OrderTransaction','transaction']]){
   const fields=parsed.data[key]?.fields;
   const names=Array.isArray(fields)?new Set(fields.map(x=>x.name)):null;
   const missing=names?required[name].filter(x=>!names.has(x)):[...required[name]];
   schema[name]={available:names!==null,fields_verified:missing.length===0,
    missing_fields:missing};
  }
  // The V91 exact-order query uses these field arguments. Field-name
  // introspection alone cannot guarantee the deployed API accepts them.
  const orderFields=parsed.data.order?.fields;
  const requiredArgs={transactions:['first'],
   metafield:['namespace','key']};
  const argsMissing=[];
  for(const [name,names] of Object.entries(requiredArgs)){
   const definition=orderFields?.find(x=>x.name===name);
   const found=Array.isArray(definition?.args)?
    new Set(definition.args.map(x=>x.name)):null;
   for(const arg of names)if(!found?.has(arg))
    argsMissing.push(name+'.'+arg);
  }
  schema.Order.required_arguments_verified=argsMissing.length===0;
  schema.Order.missing_arguments=argsMissing;
  schema.Order.fields_verified=schema.Order.fields_verified&&argsMissing.length===0;
  const scopes=new Set((parsed.data.currentAppInstallation?.accessScopes||[])
   .map(x=>x.handle));
  const allVerified=Object.values(schema).every(x=>x.fields_verified);
  return {...flags,ok:true,reason:'shopify_readback_schema_inspected',
   all_readback_fields_verified:allVerified,
   read_orders_scope_verified:scopes.has('read_orders'),
   manual_review_required:!allVerified||!scopes.has('read_orders'),
   schema};
 }catch{return fail('shopify_readback_schema_unavailable');}
}
const V74_SCHEMA_PANEL=String.raw`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Shopify V74 只读权限与字段检查</title>
<style>body{font:15px system-ui,"Microsoft YaHei";max-width:720px;margin:30px auto;padding:18px;background:#f3f6fa;color:#172637}
main{background:white;border-radius:12px;padding:22px}
input{display:block;box-sizing:border-box;width:100%;padding:12px;margin:16px 0}
button{background:#1859a1;color:white;border:0;border-radius:7px;padding:12px}
pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f3f6fa;padding:14px}
</style></head><body><main><h2>V74 Shopify 只读字段与权限检查</h2>
<p>只查询 Shopify Admin API 字段及当前应用授权范围。不会创建订单、保存草稿或修改 Shopify 数据，无需开启写入测试。</p>
<label>测试管理员令牌<input id="token" type="password" autocomplete="off"></label>
<button id="run">执行只读检查</button>
<pre id="out">尚未执行</pre></main><script>
(()=>{
const b=document.getElementById('run'),t=document.getElementById('token'),
 out=document.getElementById('out');
b.onclick=async()=>{
 if(t.value.length<32){out.textContent='管理员令牌不能为空';return;}
 b.disabled=true;out.textContent='正在检查 Shopify API 字段和权限…';
 try{
  const r=await fetch('/schema-check',{method:'POST',
   headers:{'Authorization':'Bearer '+t.value,'Content-Type':'application/json'},
   body:'{}',cache:'no-store'});
  out.textContent=JSON.stringify({http_status:r.status,...await r.json()},null,2);
 }catch{out.textContent='连接失败，请核对部署和令牌';}
 finally{b.disabled=false;}
};
})();
</script></body></html>`;

// V94: standalone read-only UI; token used in memory for one request only.
const V94_READBACK_PANEL=String.raw`<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><title>Shopify 订单读取兼容性检查</title>
<style>
:root{font-family:system-ui,"Microsoft YaHei",sans-serif;color-scheme:light}
body{margin:0;background:#f4f6f9;color:#172b42}
main{max-width:760px;margin:5vh auto;padding:20px}
section{background:#fff;border:1px solid #e1e6ed;border-radius:16px;padding:24px}
h1{font-size:21px;margin-top:0}p{line-height:1.6}
label{display:block;font-size:14px;font-weight:600}
input{box-sizing:border-box;width:100%;padding:12px;margin:10px 0 15px;border:1px solid #a9b6c9;border-radius:8px}
button{cursor:pointer;background:#215cc7;color:white;border:0;border-radius:8px;padding:11px 18px;font-size:14px}
button:disabled{opacity:.5;cursor:wait}
pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f3f5fa;padding:14px;border-radius:10px;min-height:80px;font-size:12px}
small{color:#53677f}
</style></head><body><main><section><h1>Shopify 订单读取兼容性检查</h1>
<p>仅检查 Admin GraphQL 的订单与交易字段、查询参数和只读权限。
不会查询实际订单、创建订单或触发 Whop 付款。</p>
<label for="admin-token">隔离 Worker 管理员令牌</label>
<input id="admin-token" type="password" autocomplete="off" spellcheck="false">
<button id="inspect" type="button">执行只读检查</button>
<p><small>令牌不会保存到浏览器本地存储、网址或输出结果。
只发送到当前隔离 Worker 的认证接口。</small></p>
<pre id="result" aria-live="polite">尚未执行</pre></section></main>
<script>
(()=>{'use strict';
const input=document.getElementById('admin-token'),
button=document.getElementById('inspect'),output=document.getElementById('result');
button.onclick=async()=>{
 const token=input.value; input.value='';
 if(token.length<32){output.textContent='令牌格式不正确';return;}
 button.disabled=true; output.textContent='正在只读检查…';
 try{
  const response=await fetch('/order-readback-schema-check',{
   method:'POST',headers:{'Authorization':'Bearer '+token},cache:'no-store'
  });
  const data=await response.json();
  output.textContent=JSON.stringify({http_status:response.status,...data},null,2);
 }catch{output.textContent='检查失败：请核对隔离 Worker 部署与网络';}
 finally{button.disabled=false;}
};
})();
</script></body></html>`;
const json=(data,status=200)=>Response.json(data,{status,headers:{
 'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
 'Referrer-Policy':'no-referrer'
}});
async function authorized(request,env){
 const secret=env.SHOPIFY_TEST_ADMIN_TOKEN;
 const supplied=request.headers.get('Authorization')||'';
 if(typeof secret!=='string'||secret.length<32||supplied.length>256)return false;
 try{
  const utf8=new TextEncoder();
  const key=await crypto.subtle.importKey('raw',utf8.encode(secret),
   {name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
  const signature=await crypto.subtle.sign('HMAC',key,utf8.encode('Bearer '+secret));
  return crypto.subtle.verify('HMAC',key,signature,utf8.encode(supplied));
 }catch{return false;}
}
export async function createStandaloneHandler(request,env,requestFetch=fetch){
 const url=new URL(request.url);
 if(url.pathname==='/health'&&request.method==='GET')
  return json({mode:'shopify_storage_isolated',build:'v80-readonly-paid-order-field-check',
   read_only_default:true,no_whop_access:true,automatic_order_sync:false,
   database_required:false,shopify_order_creation:false,
   configured:!!(env.SHOPIFY_TEST_DOMAIN&&env.SHOPIFY_TEST_CLIENT_ID&&
    env.SHOPIFY_TEST_CLIENT_SECRET&&env.SHOPIFY_TEST_ADMIN_TOKEN),
   write_probe_enabled:env.SHOPIFY_TEST_ALLOW_WRITE==='true'});
 if((url.pathname==='/'||url.pathname==='/panel')&&request.method==='GET')
  return new Response(WEB_PANEL,{headers:{
   'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
   'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
   'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'"
  }});
 if(url.pathname==='/order-readback-schema-panel'&&request.method==='GET')
  return new Response(V94_READBACK_PANEL,{headers:{
   'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
   'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
   'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'"
  }});
 if(url.pathname==='/schema-panel'&&request.method==='GET')
   return new Response(V74_SCHEMA_PANEL,{headers:{
    'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
    'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'"
   }});
 if(url.pathname==='/schema-check'){
   if(request.method!=='POST')return json({error:'Method not allowed'},405);
   if(!await authorized(request,env))return json({error:'Unauthorized'},401);
   // Read-only by design; SHOPIFY_TEST_ALLOW_WRITE intentionally ignored.
   return json(await v74ShopifyAdminSchemaAudit({env,requestFetch}));
 }
 if(url.pathname==='/order-readback-schema-check'){
   if(request.method!=='POST')return json({error:'Method not allowed'},405);
   if(!await authorized(request,env))return json({error:'Unauthorized'},401);
   return json(await v89ReadbackSchemaAudit({env,requestFetch}));
 }
 if(url.pathname==='/snapshot-panel'&&request.method==='GET')
   return new Response(SNAPSHOT_PANEL,{headers:{
     'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
     'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
     'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'"
   }});
 if(url.pathname==='/snapshot-test'){
   if(request.method!=='POST')return json({error:'Method not allowed'},405);
   if(!await authorized(request,env))return json({error:'Unauthorized'},401);
   if(env.SHOPIFY_TEST_ALLOW_WRITE!=='true')
      return json({error:'Synthetic encrypted snapshot write test is disabled'},403);
   if(!String(request.headers.get('Content-Type')||'').toLowerCase().startsWith('application/json'))
      return json({error:'JSON required'},415);
   let body;
   try {
      const raw=await request.text();
      if(raw.length>180)return json({error:'Body too large'},413);
      body=JSON.parse(raw);
   }catch{return json({error:'Invalid JSON'},400);}
   if(body?.confirm!=='SHOPIFY_ENCRYPTED_SNAPSHOT_TEST')
      return json({error:'Explicit snapshot test consent required'},403);
   return json(await v53SyntheticSnapshotTest({env,requestFetch}));
 }
 if(url.pathname==='/probe-leftovers'){
   if(request.method!=='POST')return json({error:'Method not allowed'},405);
   if(!await authorized(request,env))return json({error:'Unauthorized'},401);
   if(!String(request.headers.get('Content-Type')||'').toLowerCase().startsWith('application/json'))
     return json({error:'JSON required'},415);
   let body;
   try{
     const raw=await request.text();
     if(raw.length>350)return json({error:'Body too large'},413);
     body=JSON.parse(raw);
   }catch{return json({error:'Invalid JSON'},400);}
   if(!body||typeof body!=='object'||Array.isArray(body))
     return json({error:'Invalid input'},400);
   const deleteKey=body.delete_key;
   if(deleteKey!==undefined&&(
      env.SHOPIFY_TEST_ALLOW_WRITE!=='true'||
      body.confirm!=='SHOPIFY_METAFIELD_TEST_WRITE'))
     return json({error:'Cleanup requires write flag and exact confirmation'},403);
   return json(await cleanupPreviousProbe({env,requestFetch,
     deleteKey:deleteKey===undefined?null:deleteKey}));
 }
 if(url.pathname!=='/inspect')return json({error:'Not found'},404);
 if(request.method!=='POST')return json({error:'Method not allowed'},405);
 if(!await authorized(request,env))return json({error:'Unauthorized'},401);
 if(!String(request.headers.get('Content-Type')||'').toLowerCase().startsWith('application/json'))
  return json({error:'JSON required'},415);
 let body;
 try{
  const raw=await request.text();
  if(raw.length>500) return json({error:'Body too large'},413);
  body=JSON.parse(raw);
 }catch{return json({error:'Invalid JSON'},400);}
 if(!body||typeof body!=='object'||Array.isArray(body))
  return json({error:'Invalid input'},400);
 const write=body.write_test===true;
 if(write&&(env.SHOPIFY_TEST_ALLOW_WRITE!=='true'||
   body.confirm!=='SHOPIFY_METAFIELD_TEST_WRITE'))
  return json({error:'Temporary write test is disabled or not confirmed'},403);
 const result=await v44ShopifyStorageProbe({
  store:{enabled:true,domain:env.SHOPIFY_TEST_DOMAIN,
    client_id:env.SHOPIFY_TEST_CLIENT_ID,client_secret:env.SHOPIFY_TEST_CLIENT_SECRET},
  requestFetch,runWriteTest:write
 });
 return json(result);
}
// Cloudflare fetch receives (request, env, executionContext). Do NOT treat
// the executionContext as a dependency-injected fetch function.
export default {fetch(request,env){return createStandaloneHandler(request,env,fetch);}};
