// Optional, strictly scoped credential management. No secret reads or plaintext responses.
// Cloudflare token is never sent to the browser or persisted in GitHub.
const SAFE_KIND = {shopify:'SHOPIFY_STORES',whop:'WHOP_ACCOUNTS'};
const FIELDS = {
  shopify:['name','domain','client_id','client_secret','whop_profile','enabled','use_billing_as_shipping','whop_embed_test_enabled','whop_embed_test_plan_id','storefront_access_token'],
  whop:['name','account_id','product_id','api_key','webhook_secret','enabled','embed_test_plan_id']
};
const SENSITIVE=new Set(['client_secret','api_key','webhook_secret','client_id','storefront_access_token']);
function objectValue(v) {return v !== null && typeof v === 'object' && !Array.isArray(v);}
const UNSAFE_IDS=new Set(['__proto__','prototype','constructor']);
const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
export function credentialWriteReady(env) {
  return typeof env.CLOUDFLARE_MANAGEMENT_TOKEN==='string' && env.CLOUDFLARE_MANAGEMENT_TOKEN.length>30 &&
    /^[0-9a-f]{32}$/.test(env.CLOUDFLARE_ACCOUNT_ID||'');
}
export async function updateCredential(env,body,requestFetch=fetch) {
  if(!credentialWriteReady(env)) return {ok:false,status:503,result:{error:'Secure credential editing not configured; use Cloudflare Secrets'}};
  const kind=String(body?.kind||'');
  const id=String(body?.id||'');
  const patch=body?.patch;
  if(!own(SAFE_KIND,kind)||!/^[A-Za-z0-9_-]{1,64}$/.test(id)||UNSAFE_IDS.has(id)||
    body?.confirm!==id || !objectValue(patch) || Object.keys(patch).length===0 ||
    Object.keys(patch).some(k=>!FIELDS[kind].includes(k)))
    return {ok:false,status:400,result:{error:'Invalid credential patch or confirmation'}};
  let existing,other;
  try {
    existing=JSON.parse(env[SAFE_KIND[kind]]);
    other=JSON.parse(env[SAFE_KIND[kind==='shopify'?'whop':'shopify']]);
  } catch {
    return {ok:false,status:503,result:{error:'Stored configuration unavailable'}};
  }
  if(!objectValue(existing)||!objectValue(other))return {ok:false,status:503,result:{error:'Stored configuration unavailable'}};
  if(Object.values(patch).some(v=>v===null || typeof v==='object' || (typeof v==='string'&&v.length>500)))
    return {ok:false,status:400,result:{error:'Unsupported value'}};
  if (own(existing,id) && !objectValue(existing[id]))
    return {ok:false,status:400,result:{error:'Existing profile is invalid'}};
  const next={...existing,[id]:{...(own(existing,id)?existing[id]:{}),...patch}};
  // Preserve all other accounts and secrets, and validate all associations.
  const validString=s=>typeof s==='string'&&s.length>0&&s.length<501;
  if(kind==='shopify') {
    const s=next[id];
    if(!/^[a-z0-9-]+\.myshopify\.com$/.test(s.domain||'') ||
      !validString(s.client_id)||!validString(s.client_secret)||
      !own(other,s.whop_profile)||typeof s.enabled!=='boolean')
      return {ok:false,status:400,result:{error:'Missing Shopify fields or invalid Whop association'}};
    for(const [k,v] of Object.entries(next)) if(k!==id&&objectValue(v)&&v.domain===s.domain)
      return {ok:false,status:400,result:{error:'Shopify domain already in use'}};
  } else {
    const w=next[id];
    if(!/^biz_[A-Za-z0-9]+$/.test(w.account_id||'')||
      !/^prod_[A-Za-z0-9]+$/.test(w.product_id||'')||
      !validString(w.api_key)||!validString(w.webhook_secret)||typeof w.enabled!=='boolean')
      return {ok:false,status:400,result:{error:'Missing or invalid Whop account fields'}};
  }
  const name=SAFE_KIND[kind];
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
    return {ok:false,status:502,result:{error:'Cloudflare rejected the secret update. Check token scopes and deployment state'}};
  return {ok:true,status:200,result:{success:true,secret:name,id,fields_updated:Object.keys(patch),
    note:'Cloudflare saved encrypted secret; refresh configuration after deployment'}};
}
