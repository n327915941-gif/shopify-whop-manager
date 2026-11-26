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
<button id="catalog">检查商品及 Plan</button></div>
<p class="warn">页面不会保存令牌，也不会显示 Whop API Key。不要使用真实银行卡。</p>
<small>如看到 400，请复制下方返回的 HTTP 状态，不要添加 Full access 权限。</small>
<pre id="result" role="status">准备就绪。建议先点击“查看配置”。</pre></main>
<script>
(()=>{
'use strict';
const el=id=>document.getElementById(id),out=el('result');
const buttons=['health','connection','catalog'];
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
})();
</script></body></html>`;
export function createSandboxHandler(fetchImpl=fetch){
  return async function handler(request,env){
    const url=new URL(request.url);
    if(request.method!=='GET')return reply({error:'Method not allowed'},405);
    if(url.pathname==='/' || url.pathname==='/panel')return new Response(PANEL,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'"}});
    if(url.pathname==='/health')return reply({
      mode:'sandbox',read_only:true,payments_enabled:false,order_sync:false,
      database_required:false,
      api_key_configured:typeof env.WHOP_SANDBOX_API_KEY==='string'&&
        env.WHOP_SANDBOX_API_KEY.length>0,
      company_id_configured:businessValid(env.WHOP_SANDBOX_COMPANY_ID),
      check_token_configured:tokenValid(env.SANDBOX_CHECK_TOKEN)
    });
    if(!['/api-check','/catalog'].includes(url.pathname))return reply({error:'Not found'},404);
    if(!tokenValid(env.SANDBOX_CHECK_TOKEN)||
      request.headers.get('X-Sandbox-Check-Token')!==env.SANDBOX_CHECK_TOKEN)
      return reply({error:'Unauthorized'},401);
    if(!env.WHOP_SANDBOX_API_KEY||!businessValid(env.WHOP_SANDBOX_COMPANY_ID))
      return reply({error:'Missing sandbox key or company ID'},503);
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
