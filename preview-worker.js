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
    const plan = String(env.WHOP_TEST_PLAN_ID || '');
    if (embed && !/^plan_[A-Za-z0-9]+$/.test(plan))
      return new Response('Whop test plan not configured',{status:503});
    return new Response(checkoutPreviewHtml(embed ? {planId:plan} : {}),{headers:{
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
