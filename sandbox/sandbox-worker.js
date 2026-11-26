// Whop Sandbox-only Worker. Deploy ONLY to wild-cake-990a.
// Public /health exposes booleans only. Other endpoints require a separate secret.
// Never send the Sandbox API key to the browser or production Shopify Worker.
const reply=(data,status=200)=>Response.json(data,{status,headers:{
  'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer'
}});
const tokenValid=x=>typeof x==='string'&&x.length>=32&&x.length<=512;
const businessValid=x=>typeof x==='string'&&/^biz_[A-Za-z0-9]+$/.test(x);
const idValid=(x,prefix)=>typeof x==='string'&&
  new RegExp('^'+prefix+'_[A-Za-z0-9]{3,100}$').test(x);
const base='https://sandbox-api.whop.com/api/v1/';
function safeCatalogItem(raw,kind,expectedBusiness){
  if(!raw||typeof raw!=='object')return null;
  const account=raw.account?.id??raw.company?.id??raw.account_id??raw.company_id;
  if(account!==expectedBusiness)return null; // avoid mixing merchants
  if(kind==='product'){
    if(!idValid(raw.id,'prod'))return null;
    return {id:raw.id,title:typeof raw.title==='string'?raw.title.slice(0,120):null,
      visibility:raw.visibility??null,
      default_plan_id:idValid(raw.default_variant?.id,'plan')?raw.default_variant.id:null};
  }
  if(!idValid(raw.id,'plan'))return null;
  return {id:raw.id,title:typeof raw.title==='string'?raw.title.slice(0,120):null,
    product_id:idValid(raw.product?.id,'prod')?raw.product.id:null,
    visibility:raw.visibility??null,plan_type:raw.billing_type??raw.plan_type??null,
    billing_period:raw.billing_period??null,currency:raw.currency??null,
    initial_price:typeof raw.initial_price==='number'?raw.initial_price:null,
    renewal_price:typeof raw.renewal_price==='number'?raw.renewal_price:null};
}
export function summarizeCatalog({endpoint,result,status,companyId}){
  if(!result?.ok)return {endpoint,ok:false,http_status:status,
    reason:status===403?'insufficient_permissions':
      status===401?'invalid_credentials':
      status===400?'invalid_query_or_api_version':'upstream_error',items:[]};
  const nodes=Array.isArray(result.body?.data)?result.body.data:[];
  const kind=endpoint==='products'?'product':'plan';
  const items=nodes.map(x=>safeCatalogItem(x,kind,companyId)).filter(Boolean);
  return {endpoint,ok:true,http_status:status,items,
    returned_count:nodes.length,company_matches:items.length,
    more_available:result.body?.page_info?.has_next_page===true};
}
async function callSandbox(env,resource,extra={},fetchImpl=fetch){
  const u=new URL(resource,base);
  u.searchParams.set('first','10');
  u.searchParams.set('account_id',env.WHOP_SANDBOX_COMPANY_ID);
  for(const [key,value] of Object.entries(extra))u.searchParams.set(key,value);
  try{
    const resp=await fetchImpl(u,{method:'GET',redirect:'manual',
      signal:AbortSignal.timeout(10000),
      headers:{Authorization:'Bearer '+env.WHOP_SANDBOX_API_KEY,
        Accept:'application/json'}});
    if(!resp.ok){
      // Do not relay raw provider error bodies: they can contain sensitive data.
      // HTTP 400 is classified separately from permission or token failure.
      return {ok:false,status:resp.status};
    }
    if(resource==='payments')return {ok:true,status:resp.status};
    const body=await resp.json();
    return {ok:true,status:resp.status,body};
  }catch{return {ok:false,status:502};}
}
// Standalone authenticated diagnostics UI. No token persistence, no third-party assets.
const PANEL = String.raw`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Whop Sandbox · 连通性检查</title>
<style>
:root{font-family:system-ui,Arial,sans-serif;color:#182333;background:#f5f7fb}
body{max-width:800px;margin:40px auto;padding:0 18px}
main{background:white;border:1px solid #e3e8ee;border-radius:14px;padding:24px}
h1{font-size:23px;margin-top:0}p{line-height:1.6}
label{display:block;font-weight:650;margin:20px 0 8px}
input{box-sizing:border-box;width:100%;padding:13px;border:1px solid #b8c4d2;border-radius:8px}
button{padding:11px 16px;border:0;border-radius:8px;background:#155cb0;color:white;cursor:pointer;margin:10px 8px 0 0}
button:disabled{opacity:.45;cursor:wait}
pre{background:#f3f6fa;border:1px solid #dae1ea;border-radius:8px;padding:14px;
white-space:pre-wrap;overflow-wrap:anywhere;max-height:650px;overflow:auto}
small{color:#617083} .warn{color:#aa5100}
</style></head><body><main><h1>Whop Sandbox · 安全诊断</h1>
<p>独立测试 Worker：只读、不创建付款或 Shopify 订单、不使用 D1。</p>
<label for="token">SANDBOX_CHECK_TOKEN（仅用于本次请求）</label>
<input type="password" id="token" autocomplete="off" placeholder="粘贴你保存的测试令牌">
<div><button id="health">查看配置</button><button id="connection">测试 API 连接</button>
<button id="catalog">检查商品及 Plan</button><button id="recent">查找最近 Sandbox 测试付款</button></div>
<p class="warn">页面不会保存令牌，也不会显示 Whop API Key。不要使用真实银行卡。</p>
<small>如看到 400，请复制下方返回的 HTTP 状态，不要添加 Full access 权限。</small>
<pre id="result" role="status">准备就绪。建议先点击“查看配置”。</pre></main>
<script>
(()=>{
'use strict';
const el=id=>document.getElementById(id),out=el('result');
const buttons=['health','connection','catalog','recent'];
const run=async(path)=>{
const token=el('token').value;
if(path!=='health'&&token.length<32){out.textContent='请输入至少 32 字符的 SANDBOX_CHECK_TOKEN';return;}
buttons.forEach(id=>el(id).disabled=true);
out.textContent='正在查询…';
try{
const response=await fetch(path==='health'?'/health':'/'+path,{
method:'GET',cache:'no-store',
headers:path==='health'?{}:{'X-Sandbox-Check-Token':token}
});
const data=await response.json();
out.textContent=JSON.stringify({http_status:response.status,...data},null,2);
}catch{out.textContent='网络错误。请检查 Worker 是否已经部署。';}
finally{buttons.forEach(id=>el(id).disabled=false);}
};
el('health').addEventListener('click',()=>run('health'));
el('connection').addEventListener('click',()=>run('api-check'));
el('catalog').addEventListener('click',()=>run('catalog'));
el('recent').addEventListener('click',()=>run('recent-payments'));
})();
</script></body></html>`;
const SANDBOX_BUILD='v26-signed-metadata-diagnostics';
const EMBED_PLAN='plan_qPTerllrdvJsJ';
const EMBED_PRODUCT='prod_MLz3uYzYkWZ3w';
const EMBED_COMPANY='biz_ukZR6ReoaEcKAE';
export function sandboxPlanReady(catalog) {
  const products=catalog?.products,plans=catalog?.plans;
  const product=products?.items?.find(x=>x.id===EMBED_PRODUCT);
  const plan=plans?.items?.find(x=>x.id===EMBED_PLAN);
  return products?.ok===true && plans?.ok===true &&
    catalog?.company_id===EMBED_COMPANY && product?.visibility==='visible' &&
    product?.default_plan_id===EMBED_PLAN &&
    plan?.product_id===EMBED_PRODUCT && plan?.visibility==='visible' &&
    plan?.plan_type==='one_time' && plan?.currency==='usd' &&
    Number(plan?.initial_price)===1 && Number(plan?.renewal_price)===0 &&
    plan?.billing_period===null;
}
// The official Whop non-React Elements SDK must explicitly use sandbox.
// No token or customer data is inserted into source code or HTML.
const EMBED_HTML=String.raw`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Whop Sandbox · Elements 嵌入测试</title>
<style>
:root{font-family:system-ui,sans-serif;color:#152334;background:#f4f7fb}
body{max-width:850px;margin:28px auto;padding:0 15px}
main{background:white;padding:24px;border:1px solid #dce4ee;border-radius:14px}
h1{font-size:23px}p{line-height:1.6}
input{box-sizing:border-box;padding:13px;width:100%;border:1px solid #abbdd0;border-radius:8px}
button{background:#155caa;color:white;border:0;border-radius:8px;padding:13px 18px;
font-weight:650;margin-top:12px;cursor:pointer}
button:disabled{opacity:.5}
#checkout{margin:20px 0;min-height:480px}
#log{padding:12px;background:#f3f6fa;border-radius:8px;
white-space:pre-wrap;overflow-wrap:anywhere}
.note{color:#9c5608}.price{font-weight:700}
</style></head><body><main>
<h1>Whop 官方 Elements · Sandbox 测试</h1>
<p><strong>测试版本：v26-signed-metadata-diagnostics</strong></p>
<p>商户 Bright Loom · Shopify Checkout Test · <span class="price">$1.00 USD / One-time</span></p>
<p class="note">这里仅测试 Whop Sandbox，不会自动创建 Shopify 订单。
请勿输入真实银行卡。确认要进行模拟付款后，才操作组件中的测试支付。</p>
<label for="token">SANDBOX_CHECK_TOKEN（仅验证测试 Plan，页面不保存）</label>
<input id="token" type="password" autocomplete="off" placeholder="粘贴测试令牌">
<button id="start" type="button">验证 Plan 并加载 Whop Sandbox 组件</button>
<div id="log" role="status">尚未加载支付组件。</div>
<div id="checkout"></div>
<p><a href="/panel">返回 Sandbox 诊断面板</a></p></main>
<script>
(()=>{
'use strict';
const button=document.getElementById('start'),log=document.getElementById('log');
const target=document.getElementById('checkout');
button.addEventListener('click',async()=>{
 const token=document.getElementById('token').value;
 if(token.length<32){log.textContent='请输入 SANDBOX_CHECK_TOKEN';return;}
 button.disabled=true;log.textContent='正在通过 Sandbox API 核对测试商品和价格…';
 try{
  const response=await fetch('/embed-check',{headers:{'X-Sandbox-Check-Token':token},
   cache:'no-store'});
  const r=await response.json();
  if(!response.ok || r.ready!==true ||
     r.build!=='v26-signed-metadata-diagnostics' ||
     typeof r.sandbox_checkout_reference!=='string'){
   log.textContent='当前浏览器代码与 Worker 后端版本不一致，请刷新后重新验证。';
   button.disabled=false;return;
  }
  if(!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(r.sandbox_checkout_reference)){
   log.textContent='签名交易标识格式异常，拒绝启动付款。';
   button.disabled=false;return;
  }
  if(false){
   log.textContent='验证未通过：'+(r.reason||'unknown')+' / HTTP '+response.status;
   button.disabled=false;return;
  }
  document.getElementById('token').value='';
  log.textContent='价格及商户验证通过。正在载入官方 Whop Elements…';
  const script=document.createElement('script');
  script.src='https://cdn.whop.com/elements/amber/elements.js';
  script.setAttribute('data-whop-elements','');
  script.async=true;
  script.onerror=()=>{log.textContent='官方 Elements 脚本加载失败，请检查网络或浏览器控制台。';button.disabled=false;};
  script.onload=()=>{
    try{
      if(typeof window.WhopElements!=='function')throw Error('Elements SDK unavailable');
      const sdk=window.WhopElements({environment:'sandbox'});
      const checkout=sdk.checkout.create({
        plan:'plan_qPTerllrdvJsJ',
        returnUrl:location.origin+'/embed-complete',
        metadata:{sandbox_checkout_reference:r.sandbox_checkout_reference}
      });
      checkout.create('checkout').mount('#checkout');
      log.textContent='已调用 Whop Elements Sandbox 嵌入接口。请检查下面是否完整显示付款表单；这不是已完成支付的证明。';
    }catch{log.textContent='Elements 初始化失败。请截图并检查浏览器控制台。';button.disabled=false;}
  };
  document.head.append(script);
 }catch{log.textContent='验证请求失败，请检查 Worker 或网络。';button.disabled=false;}
});
})();
</script></body></html>`;

// Sandbox-only signed checkout proof; never authorizes production orders.
const utf8=new TextEncoder();
const url64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function decode64(value){
  if(typeof value!=='string'||!value||value.length>2048||!/^[A-Za-z0-9_-]+$/.test(value))
    throw Error('Bad encoding');
  const base=value.replace(/-/g,'+').replace(/_/g,'/');
  return Uint8Array.from(atob(base.padEnd(Math.ceil(base.length/4)*4,'=')),x=>x.charCodeAt(0));
}
async function sandboxProofKey(token){
  if(!tokenValid(token))throw Error('Sandbox secret missing');
  const digest=await crypto.subtle.digest('SHA-256',utf8.encode('sandbox-proof:v1:'+token));
  return crypto.subtle.importKey('raw',digest,{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}
export async function issueSandboxReference(token,now=Date.now()){
  const claims={v:1,id:crypto.randomUUID(),company:EMBED_COMPANY,
    product:EMBED_PRODUCT,plan:EMBED_PLAN,currency:'usd',cents:100,
    issued:now,expires:now+10800000};
  const payload=url64(utf8.encode(JSON.stringify(claims)));
  const signature=url64(new Uint8Array(await crypto.subtle.sign(
    'HMAC',await sandboxProofKey(token),utf8.encode(payload))));
  return payload+'.'+signature;
}
export async function verifySandboxReference(token,proof,now=Date.now()){
  try {
    if(typeof proof!=='string'||proof.length>2900)return {verified:false,reason:'reference_missing'};
    const parts=proof.split('.');
    if(parts.length!==2)return {verified:false,reason:'reference_malformed'};
    const sig=decode64(parts[1]);
    if(sig.length!==32||!await crypto.subtle.verify('HMAC',
      await sandboxProofKey(token),sig,utf8.encode(parts[0])))
      return {verified:false,reason:'reference_signature_invalid'};
    const claims=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decode64(parts[0])));
    if(!claims||claims.v!==1||typeof claims.id!=='string'||
      !/^[0-9a-f-]{36}$/.test(claims.id)||claims.company!==EMBED_COMPANY||
      claims.product!==EMBED_PRODUCT||claims.plan!==EMBED_PLAN||
      claims.currency!=='usd'||claims.cents!==100||
      !Number.isSafeInteger(claims.issued)||!Number.isSafeInteger(claims.expires)||
      claims.expires-claims.issued!==10800000||
      now<claims.issued-60000||now>claims.expires)
      return {verified:false,reason:'reference_claims_or_expiry_invalid'};
    return {verified:true,reason:'signed_sandbox_checkout_matched',
      checkout_id:claims.id,order_creation_allowed:false};
  } catch{return {verified:false,reason:'reference_invalid'};}
}
export async function sandboxCorrelation(payment,token){
  const reference=payment?.metadata?.sandbox_checkout_reference;
  if(typeof reference!=='string')return {verified:false,
    reason:'sandbox_checkout_reference_not_in_payment'};
  return verifySandboxReference(token,reference);
}

// V22: inspect only exact sandbox payment, never expose card/customer details.
// Parse major-unit money exactly, never using floating-point comparison.
function amountIsOneUSD(money,defaultCurrency=null) {
  const raw=money&&typeof money==='object'&&!Array.isArray(money)
    ?money.amount:money;
  const code=money&&typeof money==='object'&&!Array.isArray(money)
    ?money.currency:defaultCurrency;
  return typeof code==='string'&&code.toLowerCase()==='usd'&&
    (typeof raw==='number'||typeof raw==='string')&&
    /^1(?:\.0{1,2})?$/.test(String(raw));
}
const moneyInfo=(money,fallback=null)=>{
  const value=money&&typeof money==='object'&&!Array.isArray(money)
    ?money.amount:money;
  const currency=money&&typeof money==='object'&&!Array.isArray(money)
    ?money.currency:fallback;
  return {amount:(typeof value==='string'||typeof value==='number')?
    String(value).slice(0,32):null,
    currency:typeof currency==='string'?currency.toLowerCase():null};
};
export function summarizeSandboxReceipt(payment,expectedId,companyId) {
  const fail=(reason)=>({verified:false,reason,
    order_creation_allowed:false,automatic_order_sync:false});
  if(!payment||typeof payment!=='object'||Array.isArray(payment)||
     payment.id!==expectedId)return fail('payment_id_mismatch');
  // Current Whop API returns account_id, variant_id and Money objects.
  const owner=payment.account_id??payment.company?.id??
    payment.account?.id??payment.company_id??null;
  if(owner!==companyId)return fail('company_mismatch');
  const planId=payment.variant_id??payment.plan?.id??
    payment.plan_id??payment.variant?.id??null;
  const productId=payment.product_id??payment.product?.id??null;
  const rawMetadata=payment.metadata;
  const metadata=rawMetadata&&typeof rawMetadata==='object'&&!Array.isArray(rawMetadata)
    ?rawMetadata:null;
  const status=typeof payment.status==='string'?payment.status.slice(0,40):null;
  const substatus=typeof payment.substatus==='string'?payment.substatus.slice(0,40):null;
  const total=moneyInfo(payment.total??payment.amount,payment.currency);
  const charged=moneyInfo(payment.amount_charged??payment.amount,payment.currency);
  // total excludes buyer fees; amount_charged includes buyer fees. Match the
  // merchant's $1.00 quote to total, but display charged separately for review.
  const paid=status==='paid'&&substatus==='succeeded'&&
    (typeof payment.paid_at==='undefined'||payment.paid_at!==null);
  const exact=amountIsOneUSD(payment.total??payment.amount,payment.currency);
  const refunded=payment.auto_refunded===true||payment.refunded_at!=null||
    payment.dispute_created_at!=null||
    (payment.refunded_amount&&
      !/^(?:0|0\.0{1,2})$/.test(String(payment.refunded_amount.amount??'')));
  const reason=!paid?'payment_not_confirmed':
    refunded?'payment_refunded_or_disputed':
    !exact?'payment_amount_or_currency_mismatch':
    planId!==EMBED_PLAN?'plan_not_matched':
    productId!==null&&productId!==EMBED_PRODUCT?'product_not_matched':
    'sandbox_payment_status_amount_and_plan_matched';
  return {
    verified:reason==='sandbox_payment_status_amount_and_plan_matched',
    reason,payment_id:expectedId,status,substatus,
    currency:total.currency,amount:total.amount,
    charged_currency:charged.currency,charged_amount:charged.amount,
    amount_source:payment.total!=null?'total':payment.amount!=null?
      'legacy_amount':'missing',
    plan_id:typeof planId==='string'?planId:null,
    product_id:typeof productId==='string'?productId:null,
    metadata_present:metadata!==null,
    metadata_keys:metadata?Object.keys(metadata).filter(
      k=>/^[A-Za-z0-9_]{1,100}$/.test(k)).slice(0,20):[],
    metadata_value_exposed:false,
    order_creation_allowed:false,automatic_order_sync:false
  };
}
// List up to 10 newest payments, then re-fetch each matching candidate by ID.
// Never disclose buyers, card details, raw metadata, or raw upstream errors.
// Absence of matches is inconclusive; this is NOT a global payment search.
export async function findRecentSandboxPayments(env,fetchImpl=fetch) {
  let page;
  try {
    const url=new URL('payments',base);
    url.searchParams.set('first','10');
    url.searchParams.set('account_id',env.WHOP_SANDBOX_COMPANY_ID);
    const resp=await fetchImpl(url,{method:'GET',redirect:'manual',
      signal:AbortSignal.timeout(10000),
      headers:{Authorization:'Bearer '+env.WHOP_SANDBOX_API_KEY,Accept:'application/json'}});
    if(!resp.ok)return {ok:false,reason:'payment_list_data_unavailable',
      upstream_status:resp.status,checked:0,matches:[],
      manual_review_required:true,automatic_order_sync:false};
    page=await resp.json();
  }catch{return {ok:false,reason:'payment_list_data_unavailable',
    checked:0,matches:[],manual_review_required:true,automatic_order_sync:false};}
  if(!Array.isArray(page?.data))return {ok:false,reason:'unexpected_payment_list_format',
    checked:0,matches:[],manual_review_required:true,automatic_order_sync:false};
  const ids=[...new Set(page.data.map(p=>p?.id).filter(id=>
    typeof id==='string'&&/^pay_[A-Za-z0-9]{3,100}$/.test(id)))].slice(0,10);
  const outcomes=await Promise.all(ids.map(async id=>{
    try{
      const resp=await fetchImpl(new URL('payments/'+encodeURIComponent(id),base),{
        method:'GET',redirect:'manual',signal:AbortSignal.timeout(10000),
        headers:{Authorization:'Bearer '+env.WHOP_SANDBOX_API_KEY,Accept:'application/json'}});
      if(!resp.ok)return {checked:false};
      const payment=await resp.json();
      const receipt=summarizeSandboxReceipt(payment,id,env.WHOP_SANDBOX_COMPANY_ID);
      if(receipt.reason==='company_mismatch'||receipt.reason==='payment_id_mismatch')
        return {checked:true,receipt:null};
      const correlation=await sandboxCorrelation(payment,env.SANDBOX_CHECK_TOKEN);
      const audited={...receipt,checkout_correlation:correlation};
      return {checked:true,match:audited.verified===true?audited:null,
        receipt:audited.verified===true?null:audited};
    }catch{return {checked:false};}
  }));
  const matches=outcomes.filter(o=>o.match?.verified===true).map(o=>o.match);
  const candidates=outcomes.filter(o=>o.receipt&&o.receipt.verified!==true)
    .map(o=>o.receipt).slice(0,10);
  const failures=outcomes.filter(o=>!o.checked).length;
  return {ok:failures===0,checked:ids.length,details_failed:failures,
    matches,candidates,more_available:page.page_info?.has_next_page===true,
    no_match_is_not_proof_of_no_payment:true,
    manual_review_required:true,automatic_order_sync:false,
    database_required:false};
}

export function createSandboxHandler(fetchImpl=fetch){
  return async function handler(request,env){
    const url=new URL(request.url);
    if(request.method!=='GET')return reply({error:'Method not allowed'},405);
    if(url.pathname==='/' || url.pathname==='/panel')return new Response(PANEL,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'"}});
    if(url.pathname==='/embed')return new Response(EMBED_HTML,{headers:{
      'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
      'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
      'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline' https://cdn.whop.com; style-src 'unsafe-inline'; connect-src 'self' https:; frame-src https:; img-src https: data:; font-src https: data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    }});
    if(url.pathname==='/embed-complete')return reply({mode:'sandbox',
      message:'Checkout returned. Confirm payment independently from Whop Sandbox dashboard.',
      shopify_order_created:false});
    if(url.pathname==='/build-check')return reply({
      mode:'sandbox',build:SANDBOX_BUILD,
      signed_checkout_metadata_enabled:true,
      checkout_metadata_key:'sandbox_checkout_reference',
      payment_capture_from_worker:false,order_creation_allowed:false,
      production_worker_untouched:true,database_required:false
    });
    if(url.pathname==='/health')return reply({
      mode:'sandbox',read_only:true,payments_enabled:false,order_sync:false,
      database_required:false,
      api_key_configured:typeof env.WHOP_SANDBOX_API_KEY==='string'&&
        env.WHOP_SANDBOX_API_KEY.length>0,
      company_id_configured:businessValid(env.WHOP_SANDBOX_COMPANY_ID),
      check_token_configured:tokenValid(env.SANDBOX_CHECK_TOKEN)
    });
    if(!['/api-check','/catalog','/embed-check','/receipt-check','/recent-payments'].includes(url.pathname))return reply({error:'Not found'},404);
    if(!tokenValid(env.SANDBOX_CHECK_TOKEN)||
      request.headers.get('X-Sandbox-Check-Token')!==env.SANDBOX_CHECK_TOKEN)
      return reply({error:'Unauthorized'},401);
    if(!env.WHOP_SANDBOX_API_KEY||!businessValid(env.WHOP_SANDBOX_COMPANY_ID))
      return reply({error:'Missing sandbox key or company ID'},503);
    if(url.pathname==='/recent-payments'){
      if(env.WHOP_SANDBOX_COMPANY_ID!==EMBED_COMPANY)
        return reply({error:'Wrong sandbox company'},409);
      return reply({mode:'sandbox',read_only:true,
        ...await findRecentSandboxPayments(env,fetchImpl)});
    }
    if(url.pathname==='/receipt-check') {
      const id=url.searchParams.get('payment_id');
      if(!/^pay_[A-Za-z0-9]{3,100}$/.test(id||''))
        return reply({error:'Valid sandbox payment ID required'},400);
      let api;
      try {
        api=await fetchImpl(new URL('payments/'+encodeURIComponent(id),base),{
          method:'GET',redirect:'manual',signal:AbortSignal.timeout(10000),
          headers:{Authorization:'Bearer '+env.WHOP_SANDBOX_API_KEY,
            Accept:'application/json'}
        });
      }catch{return reply({error:'Sandbox payment lookup unavailable'},502);}
      if(!api.ok)return reply({verified:false,reason:'payment_lookup_failed',
        upstream_status:api.status,order_creation_allowed:false},502);
      let payment;
      try{payment=await api.json();}
      catch{return reply({verified:false,reason:'invalid_payment_response'},502);}
      const receipt=summarizeSandboxReceipt(payment,id,env.WHOP_SANDBOX_COMPANY_ID);
      const correlation=await sandboxCorrelation(payment,env.SANDBOX_CHECK_TOKEN);
      return reply({mode:'sandbox',read_only:true,...receipt,
        checkout_correlation:correlation,automatic_order_sync:false,order_creation_allowed:false});
    }
    if(url.pathname==='/embed-check') {
      if(env.WHOP_SANDBOX_COMPANY_ID!==EMBED_COMPANY)
        return reply({ready:false,reason:'wrong_sandbox_business'},409);
      const [products,variants]=await Promise.all([
        callSandbox(env,'products',{},fetchImpl),
        callSandbox(env,'variants',{},fetchImpl)
      ]);
      const catalog={company_id:env.WHOP_SANDBOX_COMPANY_ID,
        products:summarizeCatalog({endpoint:'products',result:products,
          status:products.status,companyId:env.WHOP_SANDBOX_COMPANY_ID}),
        plans:summarizeCatalog({endpoint:'variants',result:variants,
          status:variants.status,companyId:env.WHOP_SANDBOX_COMPANY_ID})};
      const ready=sandboxPlanReady(catalog);
      const sandbox_checkout_reference=ready?await issueSandboxReference(env.SANDBOX_CHECK_TOKEN):null;
      return reply({mode:'sandbox',build:SANDBOX_BUILD,ready,sandbox_checkout_reference,reason:ready?'verified_sandbox_plan':'plan_or_price_mismatch',
        plan_id:ready?EMBED_PLAN:null,amount_usd:ready?'1.00':null,
        payments_are_sandbox_only:true,automatic_order_sync:false},ready?200:409);
    }
    if(url.pathname==='/api-check'){
      const result=await callSandbox(env,'payments',{},fetchImpl);
      return reply({mode:'sandbox',read_only:true,api_host:'sandbox-api.whop.com',
        upstream_status:result.status,connection_ok:result.ok,order_sync:false,
        database_required:false});
    }
    const [products,plans]=await Promise.all([
      callSandbox(env,'products',{},fetchImpl),
      callSandbox(env,'variants',{},fetchImpl)
    ]);
    return reply({mode:'sandbox',read_only:true,database_required:false,
      company_id:env.WHOP_SANDBOX_COMPANY_ID,
      products:summarizeCatalog({endpoint:'products',result:products,status:products.status,
        companyId:env.WHOP_SANDBOX_COMPANY_ID}),
      plans:summarizeCatalog({endpoint:'variants',result:plans,status:plans.status,
        companyId:env.WHOP_SANDBOX_COMPANY_ID}),
      next_step:'Use a validated one-time USD plan; no checkout is enabled by this diagnostic',
      payment_enabled:false,automatic_order_sync:false});
  };
}
export default {fetch:createSandboxHandler()};
