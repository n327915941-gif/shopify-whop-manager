import {checkoutPreviewHtml} from './checkout-v26.js';

export default {
  fetch(request) {
    const url=new URL(request.url);
    if(request.method!=='GET') return new Response('Method Not Allowed',{status:405});
    if(url.pathname==='/health') return Response.json({
      status:'ok',version:'V26.0.0-preview',mode:'layout_only',
      payment_enabled:false,shopify_connected:false,whop_connected:false
    },{headers:{'Cache-Control':'no-store'}});
    if(url.pathname!=='/'&&url.pathname!=='/checkout-preview')
      return new Response('Not Found',{status:404});
    return new Response(checkoutPreviewHtml(),{headers:{
      'Content-Type':'text/html; charset=utf-8',
      'Cache-Control':'no-store',
      'X-Content-Type-Options':'nosniff',
      'Referrer-Policy':'no-referrer',
      'X-Robots-Tag':'noindex, nofollow',
      'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
    }});
  }
};
