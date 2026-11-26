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
    visibility:raw.visibility??null,plan_type:raw.plan_type??null,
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
  u.searchParams.set('company_id',env.WHOP_SANDBOX_COMPANY_ID);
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
export function createSandboxHandler(fetchImpl=fetch){
  return async function handler(request,env){
    const url=new URL(request.url);
    if(request.method!=='GET')return reply({error:'Method not allowed'},405);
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
      const result=await callSandbox(env,'payments',{account_id:env.WHOP_SANDBOX_COMPANY_ID},fetchImpl);
      return reply({mode:'sandbox',read_only:true,api_host:'sandbox-api.whop.com',
        upstream_status:result.status,connection_ok:result.ok,order_sync:false,
        database_required:false});
    }
    const [products,plans]=await Promise.all([
      callSandbox(env,'products',{},fetchImpl),
      callSandbox(env,'plans',{},fetchImpl)
    ]);
    return reply({mode:'sandbox',read_only:true,database_required:false,
      company_id:env.WHOP_SANDBOX_COMPANY_ID,
      products:summarizeCatalog({endpoint:'products',result:products,status:products.status,
        companyId:env.WHOP_SANDBOX_COMPANY_ID}),
      plans:summarizeCatalog({endpoint:'plans',result:plans,status:plans.status,
        companyId:env.WHOP_SANDBOX_COMPANY_ID}),
      next_step:'Use a validated one-time USD plan; no checkout is enabled by this diagnostic',
      payment_enabled:false,automatic_order_sync:false});
  };
}
export default {fetch:createSandboxHandler()};
