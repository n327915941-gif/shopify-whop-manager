// Standalone Whop Sandbox Worker. Deploy ONLY to wild-cake-990a.
// Never import the production worker or send sandbox credentials to production.
const response=(body,status=200)=>Response.json(body,{status,headers:{
  'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'
}});
const safeToken=x=>typeof x==='string'&&x.length>=32&&x.length<=512;
const bizId=x=>typeof x==='string'&&/^biz_[A-Za-z0-9]+$/.test(x);
export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    if(request.method!=='GET')return response({error:'Method not allowed'},405);
    if(url.pathname==='/health')return response({
      mode:'sandbox',read_only:true,payments_enabled:false,order_sync:false,
      database_required:false,
      api_key_configured:typeof env.WHOP_SANDBOX_API_KEY==='string'&&
        env.WHOP_SANDBOX_API_KEY.length>0,
      company_id_configured:bizId(env.WHOP_SANDBOX_COMPANY_ID),
      check_token_configured:safeToken(env.SANDBOX_CHECK_TOKEN)
    });
    if(url.pathname!=='/api-check')return response({error:'Not found'},404);
    if(!safeToken(env.SANDBOX_CHECK_TOKEN)||
      request.headers.get('X-Sandbox-Check-Token')!==env.SANDBOX_CHECK_TOKEN)
      return response({error:'Unauthorized'},401);
    if(!env.WHOP_SANDBOX_API_KEY||!bizId(env.WHOP_SANDBOX_COMPANY_ID))
      return response({error:'Missing sandbox key or company ID'},503);
    try {
      const upstream=new URL('https://sandbox-api.whop.com/api/v1/payments');
      upstream.searchParams.set('first','1');
      upstream.searchParams.set('account_id',env.WHOP_SANDBOX_COMPANY_ID);
      const result=await fetch(upstream,{method:'GET',redirect:'manual',
        signal:AbortSignal.timeout(10000),
        headers:{Authorization:'Bearer '+env.WHOP_SANDBOX_API_KEY,
          Accept:'application/json'}
      });
      // Never expose any payment/customer data or upstream response content.
      return response({mode:'sandbox',read_only:true,
        api_host:'sandbox-api.whop.com',upstream_status:result.status,
        connection_ok:result.ok,order_sync:false,database_required:false});
    } catch {
      return response({mode:'sandbox',read_only:true,
        connection_ok:false,error:'Sandbox API unavailable'},502);
    }
  }
};
