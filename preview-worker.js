import {checkoutPreviewHtml} from './checkout-v26.js';

export default {
  fetch(request, env = {}) {
    const url=new URL(request.url);
    if(request.method!=='GET') return new Response('Method Not Allowed',{status:405});
    if(url.pathname==='/health') return Response.json({
      status:'ok',version:'V26.0.0-preview',mode:'layout_only',
      payment_enabled:false,shopify_connected:false,whop_connected:false
    },{headers:{'Cache-Control':'no-store'}});
    if(url.pathname!=='/'&&url.pathname!=='/checkout-preview'&&url.pathname!=='/whop-embed-test')
      return new Response('Not Found',{status:404});
    const embed = url.pathname === '/whop-embed-test';
    // Each test store resolves its own Whop profile and plan. No global plan fallback.
    let plan='';
    let storeLabel='';
    if (embed) {
      const storeId=url.searchParams.get('store');
      let stores,accounts;
      try {
        stores=JSON.parse(env.SHOPIFY_STORES || '{}');
        accounts=JSON.parse(env.WHOP_ACCOUNTS || '{}');
      } catch {
        return new Response('Invalid store/account configuration',{status:503});
      }
      if (!storeId || !Object.prototype.hasOwnProperty.call(stores,storeId))
        return new Response('Unknown Shopify store',{status:404});
      const shop=stores[storeId];
      const profile=shop?.whop_profile;
      const account=accounts[profile];
      if (!shop?.enabled || !account?.enabled)
        return new Response('Shopify/Whop binding unavailable',{status:503});
      plan=String(account.test_plan_id || '');
      if (!/^plan_[A-Za-z0-9]+$/.test(plan))
        return new Response('Bound Whop test plan not configured',{status:503});
      storeLabel=storeId+' / '+profile;
    }
    return new Response(checkoutPreviewHtml(embed ? {planId:plan,storeLabel} : {}),{headers:{
      'Content-Type':'text/html; charset=utf-8',
      'Cache-Control':'no-store',
      'X-Content-Type-Options':'nosniff',
      'Referrer-Policy':'no-referrer',
      'X-Robots-Tag':'noindex, nofollow',
      'Content-Security-Policy':embed
        ? "default-src 'none'; script-src https://js.whop.com; style-src 'unsafe-inline' https:; img-src https: data:; frame-src https:; connect-src https:; frame-ancestors 'none'; base-uri 'none'; form-action https:"
        : "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
    }});
  }
};
