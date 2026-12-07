import {checkoutReleaseState} from './checkout-environment.js';
import {discoverProductionTemplates} from './whop-account-discovery.js';
import {persistCredentialInventory,writeCredentialSnapshot} from './credential-storage.js';
// Optional, strictly scoped credential management. No secret reads or plaintext responses.
// Cloudflare token is never sent to the browser or persisted in GitHub.
const SAFE_KIND = {shopify:'SHOPIFY_STORES',whop:'WHOP_ACCOUNTS'};
const FIELDS = {
  shopify:['production_express_enabled','checkout_logo','name','note','domain','client_id','client_secret','whop_profile','enabled','use_billing_as_shipping','whop_embed_test_enabled','whop_embed_test_plan_id','storefront_access_token','enable_order_import','enable_webhook_order_sync','variant_mapping'],
  whop:['name','note','account_id','product_id','api_key','webhook_secret','enabled','embed_test_plan_id','sandbox','template_product_id','template_plan_id','official_payment_element']
};
const SENSITIVE=new Set(['client_secret','api_key','webhook_secret','client_id','storefront_access_token']);
// Opaque authenticated revision of the entire record, including sensitive fields.
// A client can verify deployment propagation without ever receiving raw secrets.
export async function credentialRecordRevision(env,kind,id,record){
  if(typeof env.ADMIN_TOKEN!=='string'||!env.ADMIN_TOKEN)return null;
  const sort=v=>Array.isArray(v)?v.map(sort):
    v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sort(v[k])])):v;
  const enc=new TextEncoder();
  const key=await crypto.subtle.importKey('raw',enc.encode(env.ADMIN_TOKEN),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const digest=await crypto.subtle.sign('HMAC',key,enc.encode(JSON.stringify(['credential-revision-v1',kind,id,sort(record)])));
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
function objectValue(v) {return v !== null && typeof v === 'object' && !Array.isArray(v);}
function safeCloudflareFailure(response,payload) {
  // Cloudflare errors can include sensitive request context: never echo messages.
  const codes=Array.isArray(payload?.errors)?
    payload.errors.map(e=>Number(e?.code)).filter(Number.isSafeInteger).slice(0,5):[];
  const status=Number(response?.status)||502;
  let reason='CLOUDFLARE_WRITE_REJECTED';
  if(status===401 || codes.includes(10000))reason='CLOUDFLARE_TOKEN_AUTH_FAILED';
  else if(status===403)reason='CLOUDFLARE_PERMISSION_DENIED';
  else if(status===404)reason='CLOUDFLARE_ACCOUNT_OR_WORKER_NOT_FOUND';
  else if(status===429)reason='CLOUDFLARE_RATE_LIMIT';
  else if(status===400)reason='CLOUDFLARE_SECRET_REQUEST_INVALID';
  return {error:'Cloudflare rejected the secret update',reason,
    cloudflare_http_status:status,cloudflare_error_codes:codes};
}

// SHOPIFY_STORES is deployed as a plain_text binding, unlike WHOP_ACCOUNTS.
// The Secrets PUT endpoint cannot replace an existing plain_text binding (10053).
// Read the deployed binding descriptors first, and inherit every untouched binding.
async function writeShopifyPlainText(env,expectedText,newText,requestFetch) {
  if(env.MANAGER_STORAGE_MODE==='d1') return persistCredentialInventory(env,'shopify',JSON.parse(newText));
  const url='https://api.cloudflare.com/client/v4/accounts/'+env.CLOUDFLARE_ACCOUNT_ID+
    '/workers/scripts/whop-to-shopify/settings';
  const headers={Authorization:'Bearer '+env.CLOUDFLARE_MANAGEMENT_TOKEN};
  let res;
  try {
    res=await requestFetch(url,{method:'GET',headers,signal:AbortSignal.timeout(15000)});
  }catch{return {ok:false,status:502,result:{error:'Cloudflare settings lookup failed'}};}
  let data;
  try{data=await res.json();}catch{data=null;}
  if(!res.ok||data?.success!==true)
    return {ok:false,status:502,result:safeCloudflareFailure(res,data)};
  const bindings=data.result?.bindings;
  if(!Array.isArray(bindings)||bindings.length===0||bindings.length>100 ||
     bindings.some(b=>!b||typeof b.name!=='string'||!b.name||
       !/^[A-Za-z_][A-Za-z0-9_]*$/.test(b.name)))
    return {ok:false,status:409,result:{error:'Cloudflare bindings are unavailable; no changes made'}};
  const target=bindings.filter(b=>b.name==='SHOPIFY_STORES');
  if(target.length===1&&target[0].type==='secret_text')
    return {ok:false,status:409,result:{error:'SHOPIFY_STORES 已使用加密密钥；当前版本尚不支持安全更新此绑定，请保留密钥类型，未修改任何配置。',reason:'ENCRYPTED_SHOPIFY_REGISTRY_UPDATE_UNAVAILABLE'}};
  if(target.length!==1||target[0].type!=='plain_text'||typeof target[0].text!=='string')
    return {ok:false,status:409,result:{error:'SHOPIFY_STORES is not the expected plain_text binding; no changes made'}};
  const seen=new Set(bindings.map(b=>b.name));
  if(seen.size!==bindings.length)
    return {ok:false,status:409,result:{error:'Cloudflare binding names are ambiguous; no changes made'}};
  let current,expected;
  try {current=JSON.parse(target[0].text);expected=JSON.parse(expectedText);}
  catch {return {ok:false,status:409,result:{error:'Shopify configuration could not be verified'}};}
  // Reject stale snapshots rather than overwrite unrelated changes.
  const sortObject=v=>Array.isArray(v)?v.map(sortObject):
    v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sortObject(v[k])])):v;
  if(JSON.stringify(sortObject(current))!==JSON.stringify(sortObject(expected)))
    return {ok:false,status:409,result:{error:'Shopify config was changed in Cloudflare; refresh and retry'}};
  const nextBindings=bindings.map(b=>b.name==='SHOPIFY_STORES'
    ?{name:'SHOPIFY_STORES',type:'plain_text',text:newText}
    :{name:b.name,type:'inherit'});
  const form=new FormData();
  form.append('settings',new Blob([JSON.stringify({bindings:nextBindings})],{type:'application/json'}),'settings.json');
  try {
    res=await requestFetch(url,{method:'PATCH',headers,body:form,
      signal:AbortSignal.timeout(15000)});
  }catch{return {ok:false,status:502,result:{error:'Cloudflare settings update request failed'}};}
  try{data=await res.json();}catch{data=null;}
  if(!res.ok||data?.success!==true)
    return {ok:false,status:502,result:safeCloudflareFailure(res,data)};
  return {ok:true,status:200,result:{success:true,secret:'SHOPIFY_STORES',
    binding_type:'plain_text',
    note:'Cloudflare accepted Shopify binding update; refresh inventory to confirm'}}; 
}

// Store theme attestations separately from general credential patches.
export async function saveThemeConfirmation(env,id,theme,requestFetch=fetch){
  if(!credentialWriteReady(env))return {status:503,result:{error:'Secure configuration writing unavailable'}};
  if(!/^[A-Za-z0-9_-]{1,64}$/.test(id)||!/^gid:\/\/shopify\/OnlineStoreTheme\/\d+$/.test(theme?.id||'')||!Number.isFinite(Date.parse(theme.updated_at)))return {status:400,result:{error:'Verified theme identity required'}};
  let stores;try{stores=JSON.parse(env.SHOPIFY_STORES);}catch{return {status:503,result:{error:'Stored configuration unavailable'}};}
  if(!objectValue(stores)||!Object.hasOwn(stores,id))return {status:404,result:{error:'Store not found'}};
  const record=stores[id],confirmation={theme_id:theme.id,theme_updated_at:theme.updated_at,domain:record.domain,client_id:record.client_id,confirmed_at:new Date().toISOString()};
  const next={...stores,[id]:{...record,theme_confirmation:confirmation}};
  const saved=await writeShopifyPlainText(env,env.SHOPIFY_STORES,JSON.stringify(next),requestFetch);
  return saved.ok?{status:200,result:{success:true,theme_id:confirmation.theme_id,confirmed_at:confirmation.confirmed_at,verification:'merchant_attestation'}}:{status:saved.status,result:saved.result};
}
export function credentialWriteReady(env) {
  if(env.MANAGER_STORAGE_MODE==='d1') return !!env.MANAGER_DB && Number.isSafeInteger(env.MANAGER_CREDENTIAL_REVISION) && (!env.MANAGER_CREDENTIAL_KEY || /^[0-9a-f]{64}$/i.test(env.MANAGER_CREDENTIAL_KEY));
  return typeof env.CLOUDFLARE_MANAGEMENT_TOKEN==='string' && env.CLOUDFLARE_MANAGEMENT_TOKEN.length>30 &&
    /^[0-9a-f]{32}$/.test(env.CLOUDFLARE_ACCOUNT_ID||'');
}
// Single-environment account deletion. Never cascade into a Shopify binding.
export async function deleteCredentialProfile(env,body,requestFetch=fetch) {
  if(!credentialWriteReady(env))return {status:503,result:{error:'Secure credential editing not configured'}};
  const kind=String(body?.kind||''),id=String(body?.id||'');
  if(!Object.hasOwn(SAFE_KIND,kind)||!/^[A-Za-z0-9_-]{1,64}$/.test(id)||
     body?.confirm!==id||body?.acknowledge!=='DELETE '+id)
    return {status:400,result:{error:'Explicit deletion confirmation required'}};
  let profiles,stores;
  try {
    profiles=JSON.parse(env[SAFE_KIND[kind]]);
    stores=JSON.parse(env.SHOPIFY_STORES);
  }catch{return {status:503,result:{error:'Stored configuration unavailable'}};}
  if(!objectValue(profiles)||!Object.hasOwn(profiles,id))
    return {status:404,result:{error:'Account not found'}};
  if(kind==='shopify'&&profiles[id]?.enabled!==false)
    return {status:409,result:{error:'Disable this profile before deleting it'}};
  if(kind==='whop' && (!objectValue(stores)||Object.values(stores).some(s=>s?.whop_profile===id)))
    return {status:409,result:{error:'A Shopify store still references this Whop account; rebind it first'}};
  const next={...profiles};
  delete next[id];
  const secret=SAFE_KIND[kind];
  if(env.MANAGER_STORAGE_MODE==='d1') {
    const saved=await persistCredentialInventory(env,kind,next);
    return {status:saved.status,result:saved.ok?{...saved.result,deleted:true,id,kind}:saved.result};
  }
  if(kind==='shopify'){
    const updated=await writeShopifyPlainText(env,env.SHOPIFY_STORES,
      JSON.stringify(next),requestFetch);
    return updated.ok?
      {status:200,result:{...updated.result,deleted:true,id,kind}}:
      {status:updated.status,result:updated.result};
  }
  let response;
  try{
    response=await requestFetch('https://api.cloudflare.com/client/v4/accounts/'+env.CLOUDFLARE_ACCOUNT_ID+
      '/workers/scripts/whop-to-shopify/secrets',{
      method:'PUT',signal:AbortSignal.timeout(15000),
      headers:{Authorization:'Bearer '+env.CLOUDFLARE_MANAGEMENT_TOKEN,'Content-Type':'application/json'},
      body:JSON.stringify({name:secret,text:JSON.stringify(next),type:'secret_text'})
    });
  }catch{return {status:502,result:{error:'Cloudflare deletion request failed'}};}
  let data;
  try{data=await response.json();}catch{data=null;}
  if(!response.ok||data?.success!==true)
    return {status:502,result:safeCloudflareFailure(response,data)};
  return {status:200,result:{success:true,deleted:true,id,kind,secret,
    note:'Refresh inventory after the Cloudflare secret update'}};
}

export async function updateCredential(env,body,requestFetch=fetch) {
  if(!credentialWriteReady(env)) return {ok:false,status:503,result:{error:'Secure credential editing not configured; use Cloudflare Secrets'}};
  const kind=String(body?.kind||'');
  const id=String(body?.id||'');
  const patch=body?.patch;
  if(!Object.hasOwn(SAFE_KIND,kind)||!/^[A-Za-z0-9_-]{1,64}$/.test(id)||
    body?.confirm!==id || !objectValue(patch) || Object.keys(patch).length===0 ||
    Object.keys(patch).some(k=>!FIELDS[kind].includes(k)))
    return {ok:false,status:400,result:{error:'Invalid credential patch or confirmation'}};
  const existing=JSON.parse(env[SAFE_KIND[kind]]);
  // Sandbox is retired. Never convert a historical sandbox account in place.
  if(kind==='whop'&&(patch.sandbox===true||existing[id]?.sandbox===true||(body?.create===true&&patch.sandbox!==false)))
    return {ok:false,status:409,result:{error:'Sandbox accounts are retired; delete the old account and create a separate production account'}};
  if(body?.create===true && Object.hasOwn(existing,id))
    return {ok:false,status:409,result:{error:'Profile ID already exists; use field update instead'}};
  if(body?.create===true) {
    const required=kind==='whop'?
      ['name','account_id','product_id','api_key','webhook_secret','sandbox','enabled']:
      ['name','domain','client_id','client_secret','whop_profile','enabled'];
    if(required.some(k=>!Object.hasOwn(patch,k)) || !String(patch.name||'').trim() ||
       typeof patch.enabled!=='boolean' || (kind==='whop' && typeof patch.sandbox!=='boolean'))
      return {ok:false,status:400,result:{error:'请完整填写账户必填信息及启用状态'}};
  }
  if(Object.hasOwn(patch,'official_payment_element')&&typeof patch.official_payment_element!=='boolean')return {ok:false,status:400,result:{error:'Invalid payment component preference'}};
  const other=JSON.parse(env[SAFE_KIND[kind==='shopify'?'whop':'shopify']]);
  if(!objectValue(existing)||!objectValue(other))return {ok:false,status:503,result:{error:'Stored configuration unavailable'}};
  if(Object.hasOwn(patch,'production_express_enabled')){
    if(kind!=='shopify'||env.MANAGER_STORAGE_MODE!=='d1'||Object.keys(patch).length!==1||!Object.hasOwn(existing,id)||typeof patch.production_express_enabled!=='boolean')
      return {ok:false,status:400,result:{error:'Express setting requires an existing D1 store and boolean value'}};
    const revision=await credentialRecordRevision(env,kind,id,existing[id]);
    if(!revision||body.expected_revision!==revision)return {ok:false,status:409,result:{error:'Account configuration changed; refresh before saving'}};
    const record={...existing[id],production_express_enabled:patch.production_express_enabled};
    const saved=await persistCredentialInventory(env,kind,{...existing,[id]:record});
    return saved.ok?{...saved,result:{...saved.result,id,expected_revision:await credentialRecordRevision(env,kind,id,record),fields_updated:['production_express_enabled']}}:saved;
  }
  if(Object.hasOwn(patch,'checkout_logo')){
    const logo=patch.checkout_logo;
    if(kind!=='shopify'||env.MANAGER_STORAGE_MODE!=='d1'||Object.keys(patch).length!==1||!Object.hasOwn(existing,id))
      return {ok:false,status:400,result:{error:'Logo requires an existing D1 store'}};
    const isRemote=typeof logo==='string'&&logo.startsWith('https://');
    let remoteValid=false;
    if(isRemote){try{const u=new URL(logo);remoteValid=logo.length<=2048&&u.protocol==='https:'&&!u.username&&!u.password&&!u.hash&&!/[\s<>"']/.test(logo)&&u.hostname.includes('.')&&!/^(?:localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2\d|3[01])\.)/i.test(u.hostname)&&!u.hostname.endsWith('.local');}catch{}}
    if(typeof logo!=='string'||logo.length>100000|| (logo!==''&&!remoteValid&&!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(logo)))
      return {ok:false,status:400,result:{error:'Invalid logo image'}};
    if(logo&&!remoteValid){
      try{const raw=atob(logo.split(',')[1]);if(raw.slice(0,8)!=='\x89PNG\r\n\x1a\n'||raw.slice(12,16)!=='IHDR'||raw.length<33)throw Error('PNG');const dim=i=>((raw.charCodeAt(i)*16777216)+(raw.charCodeAt(i+1)<<16)+(raw.charCodeAt(i+2)<<8)+raw.charCodeAt(i+3));if(dim(16)<1||dim(20)<1||dim(16)>512||dim(20)>512)throw Error('dimensions');}catch{return {ok:false,status:400,result:{error:'Invalid PNG logo'}};}
    }
    const revision=await credentialRecordRevision(env,kind,id,existing[id]);
    if(!revision||body.expected_revision!==revision)return {ok:false,status:409,result:{error:'Account configuration changed; refresh before saving'}};
    const record={...existing[id]};
    if(logo)record.checkout_logo=logo;else delete record.checkout_logo;
    const saved=await persistCredentialInventory(env,kind,{...existing,[id]:record});
    return saved.ok?{...saved,result:{...saved.result,id,expected_revision:await credentialRecordRevision(env,kind,id,record),fields_updated:['checkout_logo']}}:saved;
  }
  const mapping=patch.variant_mapping;
  if(Object.hasOwn(patch,'variant_mapping')){
    if(kind!=='shopify'||!objectValue(mapping) ||
       Object.keys(mapping).length>100 ||
       Object.entries(mapping).some(([key,value])=>
         !/^(plan|prod|var)_[A-Za-z0-9]{1,100}$/.test(key) ||
         typeof value!=='string'|| !/^[0-9]{1,20}$/.test(value)))
      return {ok:false,status:400,result:{error:'Invalid Whop-to-Shopify variant mapping'}};
  }
  if(Object.entries(patch).some(([key,v])=>key!=='variant_mapping' &&
     (v===null||typeof v==='object'||(typeof v==='string'&&v.length>500))))
    return {ok:false,status:400,result:{error:'Unsupported value'}};
  if(Object.hasOwn(patch,'note') && (typeof patch.note!=='string'||patch.note.length>160))
    return {ok:false,status:400,result:{error:'Account note must be 160 characters or fewer'}};
  let enableWhopId=null;
  // A Shopify/Whop relationship is a compound configuration, not just an ID.
  // Resolve the selected Whop plan server-side so a previous merchant's Plan
  // can never take precedence over the newly bound merchant.
  if(kind==='shopify' && Object.hasOwn(patch,'whop_profile')){
    const unbound=patch.whop_profile==='';
    if(unbound){
      if(body.create===true&&patch.enabled===true)return {ok:false,status:400,result:{error:'未关联 Whop 的新店铺不能启用'}};
      patch.enabled=false;patch.whop_embed_test_enabled=false;patch.whop_embed_test_plan_id='';
      patch.enable_webhook_order_sync=false;patch.enable_order_import=false;
    }else{
    const target=other[patch.whop_profile];
    if(!target)return {ok:false,status:400,
      result:{error:'Selected Whop profile does not exist'}};
    if(target.sandbox===true)return {ok:false,status:409,result:{error:'只能关联正式 Whop 账户'}};
    const boundPlan=String(target.template_plan_id||target.embed_test_plan_id||'');
    if(boundPlan && !/^plan_[A-Za-z0-9]+$/.test(boundPlan))
      return {ok:false,status:400,
        result:{error:'Selected Whop profile has an invalid Sandbox Plan ID'}};
    // The plan ID is copied as configuration only; the checkout still verifies
    // remote ownership, product, one-time billing and final payable amount.
    patch.whop_embed_test_plan_id=boundPlan;
    const changing=existing[id]?.whop_profile!==patch.whop_profile;
    if(changing){
      // New associations activate both accounts, without releasing payment
      // or carrying forward order-sync authorization.
      patch.enabled=true;
      if(target.enabled!==true){
        if(env.MANAGER_STORAGE_MODE!=='d1')return {ok:false,status:409,result:{error:'需要先启用 D1 账户存储，才能原子保存并启用双方账户。',reason:'ATOMIC_BINDING_REQUIRES_D1'}};
        enableWhopId=patch.whop_profile;
      }
      // Never carry an existing merchant's order-sync authorization forward.
      patch.enable_webhook_order_sync=false;
      patch.enable_order_import=false;
      if(target.sandbox!==true)patch.whop_embed_test_enabled=false;
    }
    }
  }
  if(kind==='whop'&&['template_product_id','template_plan_id'].some(k=>Object.hasOwn(patch,k))){
    const current=existing[id];
    if(!current||Object.keys(patch).sort().join(',')!=='template_plan_id,template_product_id'||
       !/^prod_[A-Za-z0-9]{1,100}$/.test(patch.template_product_id||'')||
       !/^plan_[A-Za-z0-9]{1,100}$/.test(patch.template_plan_id||''))
      return {ok:false,status:400,result:{error:'Invalid template selection'}};
    const revision=await credentialRecordRevision(env,kind,id,current);
    if(!revision||body.expected_revision!==revision)
      return {ok:false,status:409,result:{error:'Account configuration changed; refresh before saving'}};
    const verified=await discoverProductionTemplates(current,patch.template_product_id,requestFetch);
    if(verified.status!==200||!verified.result.plans?.some(p=>p.id===patch.template_plan_id))
      return {ok:false,status:409,result:{error:'Template ownership or availability verification failed'}};
  }
  const next={...existing,[id]:{...(existing[id]||{}),...patch}};
  // Preserve all other accounts and secrets, and validate all associations.
  const validString=s=>typeof s==='string'&&s.length>0&&s.length<501;
  if(kind==='shopify') {
    const s=next[id];
    if(!/^[a-z0-9-]+\.myshopify\.com$/.test(s.domain||'') ||
      !validString(s.client_id)||!validString(s.client_secret)||
      !(Object.hasOwn(other,s.whop_profile)||(s.whop_profile===''&&s.enabled===false&&s.whop_embed_test_enabled!==true&&s.enable_order_import!==true&&s.enable_webhook_order_sync!==true))||typeof s.enabled!=='boolean')
      return {ok:false,status:400,result:{error:'Missing Shopify fields or invalid Whop association'}};
    for(const flag of ['enable_order_import','enable_webhook_order_sync'])
      if(Object.hasOwn(s,flag)&&typeof s[flag]!=='boolean')
        return {ok:false,status:400,result:{error:'Order sync flags must be boolean'}};
    // A released production checkout uses per-cart Plan/intent receipts.
    // Do not require a legacy fixed test Plan merely to save the store opt-in.
    // Unreleased and legacy import paths retain the fixed-Plan requirement.
    // This configuration write never grants release or starts order execution.
    const profile=other[s.whop_profile];
    const dynamicProductionReady=checkoutReleaseState(profile,s,env).production_checkout_enabled===true &&
      typeof profile?.webhook_secret==='string' && profile.webhook_secret.length>0 &&
      typeof env.WHOP_ORDER_QUEUE?.send==='function';
    if(s.enable_webhook_order_sync===true && !dynamicProductionReady &&
       !/^plan_[A-Za-z0-9]+$/.test(String(
         s.whop_embed_test_plan_id||profile?.embed_test_plan_id||'')))
      return {ok:false,status:400,
        result:{error:'Bind a Whop checkout plan before enabling webhook order sync',reason:'SYNC_PLAN_OR_PRODUCTION_RELEASE_REQUIRED'}};
    for(const [k,v] of Object.entries(next)) if(k!==id&&v.domain===s.domain)
      return {ok:false,status:400,result:{error:'Shopify domain already in use'}};
  } else {
    const w=next[id];
    if(Object.hasOwn(w,'sandbox')&&typeof w.sandbox!=='boolean')
      return {ok:false,status:400,result:{error:'Whop sandbox flag must be boolean'}};
    if(!/^biz_[A-Za-z0-9]+$/.test(w.account_id||'')||
      !/^prod_[A-Za-z0-9]+$/.test(w.product_id||'')||
      !validString(w.api_key)||!validString(w.webhook_secret)||typeof w.enabled!=='boolean')
      return {ok:false,status:400,result:{error:'Missing or invalid Whop account fields'}};
    for(const [otherId,otherProfile] of Object.entries(next))
      if(otherId!==id && otherProfile.account_id===w.account_id && otherProfile.sandbox===w.sandbox &&
         otherProfile.product_id===w.product_id && otherProfile.api_key===w.api_key &&
         otherProfile.webhook_secret===w.webhook_secret && (otherProfile.embed_test_plan_id||'')===(w.embed_test_plan_id||''))
        return {ok:false,status:409,result:{error:'已存在完全相同的 Whop 配置，请使用现有配置或更换凭证/产品。'}};
  }
  const name=SAFE_KIND[kind];
  const expected_revision=await credentialRecordRevision(env,kind,id,next[id]);
  if(env.MANAGER_STORAGE_MODE==='d1') {
    if(enableWhopId){
      const whop={...other,[enableWhopId]:{...other[enableWhopId],enabled:true}};
      const saved=await writeCredentialSnapshot(env,env.MANAGER_CREDENTIAL_REVISION,{shopify:next,whop});
      if(!saved.ok)return {ok:false,status:409,result:{error:'Account configuration changed; refresh and retry'}};
      return {ok:true,status:200,result:{success:true,storage:'d1',revision:saved.revision,id,fields_updated:Object.keys(patch),expected_revision,enabled_whop_id:enableWhopId,enabled_whop_revision:await credentialRecordRevision(env,'whop',enableWhopId,whop[enableWhopId])}};
    }
    const saved=await persistCredentialInventory(env,kind,next);
    return saved.ok?{...saved,result:{...saved.result,id,fields_updated:Object.keys(patch),expected_revision}}:saved;
  }
  if(kind==='shopify'){
    const updated=await writeShopifyPlainText(env,env.SHOPIFY_STORES,JSON.stringify(next),requestFetch);
    if(!updated.ok)return updated;
    return {ok:true,status:200,result:{...updated.result,id,
      fields_updated:Object.keys(patch),expected_revision}};
  }
  let response;
  try {
    response=await requestFetch('https://api.cloudflare.com/client/v4/accounts/'+env.CLOUDFLARE_ACCOUNT_ID+
      '/workers/scripts/whop-to-shopify/secrets',{
      method:'PUT',signal:AbortSignal.timeout(15000),
      headers:{'Authorization':'Bearer '+env.CLOUDFLARE_MANAGEMENT_TOKEN,'Content-Type':'application/json'},
      body:JSON.stringify({name,text:JSON.stringify(next),type:'secret_text'})
    });
  }catch{
    return {ok:false,status:502,result:{error:'Cloudflare credential update request failed'}};
  }
  let result;
  try{result=await response.json();}catch{result=null;}
  if(!response.ok || result?.success!==true)
    return {ok:false,status:502,result:safeCloudflareFailure(response,result)};
  return {ok:true,status:200,result:{success:true,secret:name,id,fields_updated:Object.keys(patch),expected_revision,
    note:'Cloudflare saved encrypted secret; refresh configuration after deployment'}};
}



// A safe diagnostic contract: never expose upstream raw bodies, URLs, headers,
// tokens, exception messages or binding values. Distinguish transport from HTTP.
async function releaseSettingsRequest(env,method,requestFetch,body){
  const stage=method==='GET'?'settings_lookup':'settings_update';
  const fail=(reason,error,http=null,codes=[],extra={})=>({ok:false,status:502,result:{
    ok:false,error,reason,cloudflare_stage:stage,cloudflare_method:method,
    cloudflare_http_status:http,cloudflare_error_codes:codes,
    payment_attempted:false,order_created:false,...extra}});
  const url='https://api.cloudflare.com/client/v4/accounts/'+env.CLOUDFLARE_ACCOUNT_ID+
    '/workers/scripts/whop-to-shopify/settings';
  let response;
  try{
    response=await requestFetch(url,{method,headers:{Authorization:'Bearer '+env.CLOUDFLARE_MANAGEMENT_TOKEN,Accept:'application/json'},
      ...(body?{body}:{}),redirect:'manual',signal:AbortSignal.timeout(15000)});
  }catch(e){
    const type=['TimeoutError','AbortError'].includes(e?.name)?'timeout':'network';
    return fail(type==='timeout'?'CLOUDFLARE_REQUEST_TIMEOUT':'CLOUDFLARE_NETWORK_ERROR',
      type==='timeout'?'Cloudflare request timed out':'Cloudflare network request failed',null,[],{transport_error:type});
  }
  const http=response.status;
  const type=String(response.headers?.get('content-type')||'').toLowerCase();
  const content=type.includes('json')?'json':type.includes('html')?'html':type?'other':'unspecified';
  if(http>=300&&http<400)return fail('CLOUDFLARE_UNEXPECTED_REDIRECT','Cloudflare returned an unexpected redirect',http,[],{response_format:content});
  let data;
  try{data=await response.json();}
  catch{
    const reason=http===401?'CLOUDFLARE_TOKEN_AUTH_FAILED':http===403?'CLOUDFLARE_PERMISSION_DENIED':http===404?'CLOUDFLARE_ACCOUNT_OR_WORKER_NOT_FOUND':http===429?'CLOUDFLARE_RATE_LIMIT':'CLOUDFLARE_RESPONSE_NOT_JSON';
    return fail(reason,'Cloudflare response could not be parsed as JSON',http,[],{response_format:content});
  }
  if(!response.ok||data?.success!==true){
    const safe=safeCloudflareFailure(response,data);
    return fail(safe.reason,method==='GET'?'Cloudflare settings lookup rejected':'Cloudflare settings update rejected',http,safe.cloudflare_error_codes,{response_format:content});
  }
  return {ok:true,data,http,content};
}
export function releaseSettingsReady(env){
  return env.CLOUDFLARE_ACCOUNT_ID==='4fb098ca6faefc298da361917385a1be' &&
    typeof env.CLOUDFLARE_MANAGEMENT_TOKEN==='string' && env.CLOUDFLARE_MANAGEMENT_TOKEN.length>30;
}
export async function inspectProductionReleaseSettings(env,requestFetch=fetch){
  if(!releaseSettingsReady(env))return {status:503,result:{ok:false,read_only:true,error:'Secure configuration editing unavailable',reason:'CLOUDFLARE_CONFIGURATION_MISSING',cloudflare_http_status:null,payment_attempted:false,order_created:false}};
  const result=await releaseSettingsRequest(env,'GET',requestFetch);
  if(!result.ok)return {status:result.status,result:{...result.result,read_only:true}};
  const bindings=result.data.result?.bindings;
  const valid=Array.isArray(bindings)&&bindings.length>0&&bindings.length<=100&&
    bindings.every(b=>b&&typeof b.name==='string'&&/^[A-Za-z_][A-Za-z0-9_]*$/.test(b.name))&&
    new Set(bindings.map(b=>b.name)).size===bindings.length;
  const types={};
  for(const name of ['WHOP_PRODUCTION_RELEASE','WHOP_PRODUCTION_ORDER_WRITE_ENABLED']){
    const b=valid?bindings.find(x=>x.name===name):null;
    types[name]=!b?'absent':b.type==='plain_text'?'plain_text':b.type==='secret_text'?'secret_text':'other';
  }
  return {status:valid?200:502,result:{ok:valid,read_only:true,reason:valid?'CLOUDFLARE_SETTINGS_READ_OK':'CLOUDFLARE_BINDING_INVENTORY_INVALID',
    ...(valid?{}:{error:'Cloudflare binding inventory unavailable'}),
    cloudflare_stage:'settings_lookup',cloudflare_method:'GET',cloudflare_http_status:result.http,
    response_format:result.content,cloudflare_error_codes:[],release_binding_types:types,
    payment_attempted:false,order_created:false}};
}

// Merchant-controlled release configuration. This records the merchant's
// attestation only; neither this endpoint nor Cloudflare verifies Shopify approval.
// Updating settings inherits every unrelated binding. Never write a payment/order.
export async function configureProductionRelease(env,{store,profile,body},requestFetch=fetch){
  const deny=(status,error)=>({status,result:{ok:false,error,payment_attempted:false,order_created:false}});
  if(!releaseSettingsReady(env))return deny(503,'旧版 Cloudflare 账户或管理令牌未配置');
  if(!body||typeof body.enabled!=='boolean'||body.confirm!==store?.domain||
     Object.keys(body).some(k=>!['store_id','enabled','confirm','approval_reference','merchant_attestation','reapply'].includes(k)))
    return deny(400,'Explicit store confirmation required');
  if(!store||!profile||profile.sandbox!==false)return deny(409,'Explicit Production profile required');
  let previous,registry;
  try{
    previous=JSON.parse(env.WHOP_PRODUCTION_RELEASE||'null');
    registry=JSON.parse(env.WHOP_PRODUCTION_RELEASES||'{}');
    if(!registry||typeof registry!=='object'||Array.isArray(registry))throw Error('Invalid registry');
  }catch{return deny(409,'Invalid existing release configuration');}
  const saved=previous?.shop===store.domain?previous:registry[store.domain];
  if(body.reapply===true){
    if(body.enabled!==true||saved?.enabled!==true||saved.shop!==store.domain||saved.profile!==store.whop_profile||
       saved.account_id!==profile.account_id||saved.product_id!==profile.product_id||saved.merchant_attestation!==true)
      return deny(409,'当前店铺关联与已保存的商户确认不匹配，请重新填写发布确认。');
    body={...body,merchant_attestation:true,approval_reference:saved.approval_reference};
  }
  if(body.enabled){
    const blockers=[];
    if(store.enabled!==true)blockers.push('Shopify 店铺未启用');
    if(profile.enabled!==true)blockers.push('关联 Whop 账户未启用');
    if(typeof env.WHOP_ORDER_QUEUE?.send!=='function')blockers.push('Cloudflare 订单队列未绑定');
    if(typeof profile.webhook_secret!=='string'||!profile.webhook_secret)blockers.push('Webhook 签名密钥未配置');
    if(body.merchant_attestation!==true)blockers.push('尚未确认商户正式发布授权');
    if(typeof body.approval_reference!=='string'||body.approval_reference.trim().length<8||body.approval_reference.trim().length>160||/[\r\n]/.test(body.approval_reference))blockers.push('授权参考编号格式不符合要求');
    if(blockers.length)return deny(409,'正式发布条件未满足：'+blockers.join('；'));
  }
  const next={enabled:body.enabled,shop:store.domain,profile:store.whop_profile,
    account_id:profile.account_id,product_id:profile.product_id,
    ...(body.enabled?{approval_reference:body.approval_reference.trim(),merchant_attestation:true}:{})};
  const useLegacy=previous?.shop===store.domain||(!previous?.shop&&!Object.keys(registry).length);
  const desired={};
  const reopening=body.enabled&&env.WHOP_PRODUCTION_ORDER_WRITE_ENABLED!=='true';
  if(reopening){
    // Restore only the selected store. Preserve the stopped state of every peer,
    // including legacy records created before per-store write gates existed.
    desired.WHOP_PRODUCTION_ORDER_WRITE_ENABLED='true';
    if(!useLegacy&&previous?.shop)desired.WHOP_PRODUCTION_RELEASE=JSON.stringify({...previous,order_write_enabled:false});
    if(Object.keys(registry).length){
      registry=Object.fromEntries(Object.entries(registry).map(([shop,r])=>[shop,{...r,order_write_enabled:false}]));
      desired.WHOP_PRODUCTION_RELEASES=JSON.stringify(registry);
    }
  }
  next.order_write_enabled=body.enabled;
  if(useLegacy)desired.WHOP_PRODUCTION_RELEASE=JSON.stringify(next);
  else desired.WHOP_PRODUCTION_RELEASES=JSON.stringify({...registry,[store.domain]:next});
  const lookup=await releaseSettingsRequest(env,'GET',requestFetch);
  if(!lookup.ok)return {status:lookup.status,result:lookup.result};
  const bindings=lookup.data.result?.bindings;
  if(!Array.isArray(bindings)||!bindings.length||bindings.length>100||
     bindings.some(b=>!b||typeof b.name!=='string'||!/^[A-Za-z_][A-Za-z0-9_]*$/.test(b.name))||
     new Set(bindings.map(b=>b.name)).size!==bindings.length)return deny(409,'Binding inventory unavailable');
  for(const name of new Set([...Object.keys(desired),'WHOP_PRODUCTION_RELEASE','WHOP_PRODUCTION_ORDER_WRITE_ENABLED','WHOP_PRODUCTION_RELEASES'])){
    const live=bindings.find(b=>b.name===name);
    if(live&&(live.type!=='plain_text'||typeof live.text!=='string'||live.text!==env[name]))
      return deny(409,'Release binding changed or is not a plain-text setting; use Cloudflare settings');
    if(!live&&typeof env[name]==='string'&&env[name]!=='')return deny(409,'Release binding snapshot is stale');
  }
  const changed=bindings.map(b=>Object.hasOwn(desired,b.name)?
    {name:b.name,type:'plain_text',text:desired[b.name]}:{name:b.name,type:'inherit'});
  for(const [name,value] of Object.entries(desired))if(!bindings.some(b=>b.name===name))changed.push({name,type:'plain_text',text:value});
  const form=new FormData();
  form.append('settings',new Blob([JSON.stringify({bindings:changed})],{type:'application/json'}),'settings.json');
  const update=await releaseSettingsRequest(env,'PATCH',requestFetch,form);
  if(!update.ok)return {status:update.status,result:{...update.result,update_outcome_unconfirmed:true}};
  // A successful PATCH is not proof that the requested settings persisted.
  const verify=await releaseSettingsRequest(env,'GET',requestFetch);
  const persisted=verify.ok&&Array.isArray(verify.data.result?.bindings)&&
    Object.entries(desired).every(([name,value])=>verify.data.result.bindings.some(b=>b.name===name&&b.type==='plain_text'&&b.text===value));
  if(!persisted)return {status:503,result:{ok:false,error:'Release configuration persistence not confirmed',configuration_update_accepted:true,update_outcome_unconfirmed:true,payment_attempted:false,order_created:false}};
  return {status:200,result:{ok:true,configuration_update_accepted:true,configuration_persistence_verified:true,requested_enabled:body.enabled,
    formal_payment_authorization:'not_verified',merchant_attestation_recorded:body.enabled,
    payment_attempted:false,order_created:false}};
}
