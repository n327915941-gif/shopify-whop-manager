// V97 — Cloudflare Access sign-in instead of entering a random admin token.
// Strict RS256 JWT verification with pinned Access AUD and issuer. No write routes.
import {v95Handler} from './v95-readonly-entrypoint.js';

const deny=(reason,status=401)=>Response.json({
 version:'v97-access-readonly',ok:false,reason,read_only:true,
 order_creation_allowed:false,automatic_order_sync:false
},{status,headers:{'Cache-Control':'no-store'}});

function bytes(base64url){
 if(typeof base64url!=='string'||!/^[A-Za-z0-9_-]+$/.test(base64url))
  throw Error('bad_base64url');
 const binary=atob(base64url.replace(/-/g,'+').replace(/_/g,'/')+
  '='.repeat((4-base64url.length%4)%4));
 return Uint8Array.from(binary,c=>c.charCodeAt(0));
}
function decode(base64url){
 return JSON.parse(new TextDecoder().decode(bytes(base64url)));
}
export async function verifyAccessJWT(request,env,jwksFetch=fetch){
 const domain=typeof env.ACCESS_TEAM_DOMAIN==='string'?
  env.ACCESS_TEAM_DOMAIN.trim().replace(/\/$/,''):'';
 const aud=env.ACCESS_POLICY_AUD;
 if(!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(domain)||
    typeof aud!=='string'||!/^[a-fA-F0-9]{32,64}$/.test(aud))
  return false;
 const raw=request.headers.get('Cf-Access-Jwt-Assertion');
 if(!raw||raw.length>10000||raw.split('.').length!==3)return false;
 try{
  const [head,body,sig]=raw.split('.');
  const header=decode(head),claims=decode(body);
  if(header.alg!=='RS256'||typeof header.kid!=='string'||!header.kid||
     header.kid.length>128||typeof claims.exp!=='number'||
     !Number.isFinite(claims.exp)||(claims.nbf!==undefined&&(!Number.isFinite(claims.nbf)||typeof claims.nbf!=='number')))return false;
  const now=Math.floor(Date.now()/1000);
  if(claims.exp<=now||(claims.nbf!==undefined&&claims.nbf>now+30)||
     claims.exp>now+2592000||claims.iss!==domain||
     !(Array.isArray(claims.aud)?claims.aud.includes(aud):claims.aud===aud))
   return false;
  const response=await jwksFetch(domain+'/cdn-cgi/access/certs',{
   method:'GET',redirect:'error',signal:AbortSignal.timeout(8000)});
  if(!response.ok)return false;
  const certs=await response.json();
  if(!Array.isArray(certs?.keys)||certs.keys.length>5)return false;
  const key=certs.keys.find(k=>k.kid===header.kid&&k.kty==='RSA'&&
   (!k.alg||k.alg==='RS256')&&(!k.use||k.use==='sig'));
  if(!key)return false;
  const publicKey=await crypto.subtle.importKey('jwk',key,
   {name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',publicKey,
   bytes(sig),new TextEncoder().encode(head+'.'+body));
 }catch{return false;}
}
const panel=`<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>Shopify 只读检查</title>
<style>
body{font:15px system-ui,"Microsoft YaHei",sans-serif;background:#f3f6fa;color:#172637;margin:0}
main{max-width:760px;margin:5vh auto;padding:22px;background:white;border-radius:14px}
button{background:#2164bc;color:white;border:0;border-radius:8px;padding:12px;cursor:pointer}
pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f3f6fa;padding:16px;border-radius:8px}
</style></head><body><main><h2>Shopify 订单读取检查</h2>
<p>Cloudflare Access 已保护此页面。无需重复输入管理员令牌。仅执行只读 Shopify Schema 检查。</p>
<button id="go">执行只读检查</button><pre id="out">尚未执行</pre>
<script>
document.getElementById('go').onclick=async()=>{
 const el=document.getElementById('out');el.textContent='正在检查…';
 try{const r=await fetch('/order-readback-schema-check',{
  method:'POST',cache:'no-store',credentials:'same-origin'});
  el.textContent=JSON.stringify({http_status:r.status,...await r.json()},null,2);
 }catch{el.textContent='检查失败，请确认 Cloudflare Access 登录状态';}
};
</script></main></body></html>`;

export async function v97Handler(request,env={},shopifyFetch=fetch,accessFetch=fetch){
 const allowed=new Map([
  ['/health','GET'],['/schema-panel','GET'],
  ['/order-readback-schema-panel','GET'],
  ['/schema-check','POST'],['/order-readback-schema-check','POST']
 ]);
 let u;
 try{u=new URL(request.url);}catch{return deny('invalid_url',400);}
 if(allowed.get(u.pathname)!==request.method)return deny('route_not_allowed',404);
 if(!await verifyAccessJWT(request,env,accessFetch))
  return deny('cloudflare_access_required');
 if(u.pathname==='/schema-panel'||u.pathname==='/order-readback-schema-panel'){
  return new Response(panel,{headers:{
   'Content-Type':'text/html; charset=utf-8',
   'Cache-Control':'no-store',
   'X-Content-Type-Options':'nosniff',
   'Referrer-Policy':'no-referrer',
   'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'"
  }});
 }
 // Backward compatible with V95 internal HMAC auth. The password is created
 // anew per verified request, is never persisted, and is never user-facing.
 const temporary=Array.from(crypto.getRandomValues(new Uint8Array(32)),
  b=>b.toString(16).padStart(2,'0')).join('');
 const headers=new Headers(request.headers);
 headers.set('Authorization','Bearer '+temporary);
 headers.delete('Cf-Access-Jwt-Assertion');
 const inner=new Request(request,{headers});
 return v95Handler(inner,{...env,SHOPIFY_TEST_ADMIN_TOKEN:temporary},shopifyFetch);
}
export default {fetch:v97Handler};
