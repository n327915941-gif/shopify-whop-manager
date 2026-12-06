const STATUS = Object.freeze({mode:'management_preview',read_only:true,payment_enabled:false,order_sync_enabled:false,account_management_enabled:false});
const headers = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>管理中心 · 隔离预览</title><style>body{font:16px system-ui,sans-serif;background:#f4f6f8;color:#17212b;margin:0;padding:32px}main{max-width:720px;margin:auto;background:white;border:1px solid #dde3e8;border-radius:12px;padding:28px}h1{font-size:26px}dt{font-weight:600}dd{margin:4px 0 16px;color:#52616f}</style><main><h1>管理中心 · 隔离预览</h1><p>此页面仅用于独立环境的访问验证，不展示账户资料或密钥。</p><dl><dt>管理中心</dt><dd>只读预览</dd><dt>正式付款</dt><dd>未启用</dd><dt>订单同步</dt><dd>未启用</dd><dt>账户管理</dt><dd>尚未接入</dd></dl></main></html>`;
function reply(body,status,type){return new Response(body,{status,headers:{...headers,'Content-Type':type}});}
export default {fetch(request){
  const url=new URL(request.url);
  if(request.method!=='GET')return reply('Method not allowed',405,'text/plain; charset=utf-8');
  if(url.search)return reply('Not found',404,'text/plain; charset=utf-8');
  if(url.pathname==='/health')return reply(JSON.stringify(STATUS),200,'application/json; charset=utf-8');
  if(['/','/dashboard','/manager'].includes(url.pathname))return reply(html,200,'text/html; charset=utf-8');
  return reply('Not found',404,'text/plain; charset=utf-8');
}};
