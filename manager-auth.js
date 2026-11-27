// Password login and recovery are independent of the original ADMIN_TOKEN.
// The original high-entropy token remains the emergency recovery credential.
import {credentialWriteReady} from './v27-secrets.js';
const enc=new TextEncoder();
const hex=bytes=>Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
const unhex=s=>Uint8Array.from(s.match(/../g)||[],v=>parseInt(v,16));
const now=()=>Math.floor(Date.now()/1000);
const random=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
const same=(a,b)=>{if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let v=0;for(let i=0;i<a.length;i++)v|=a.charCodeAt(i)^b.charCodeAt(i);return v===0;};
const rootReady=env=>typeof env.ADMIN_TOKEN==='string'&&env.ADMIN_TOKEN.length>=32;
const verifier=env=>typeof env.ADMIN_PASSWORD_VERIFIER==='string'&&/^v[12]:[0-9a-f]{32}:[0-9a-f]{64}$/.test(env.ADMIN_PASSWORD_VERIFIER)?env.ADMIN_PASSWORD_VERIFIER:null;
async function mac(env,message){
 const key=await crypto.subtle.importKey('raw',enc.encode(env.ADMIN_TOKEN),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return hex(await crypto.subtle.sign('HMAC',key,enc.encode(message)));
}
export async function isRecoveryToken(env,value){
 if(!rootReady(env)||typeof value!=='string'||value.length>512)return false;
 return same(await mac(env,'root:'+value),await mac(env,'root:'+env.ADMIN_TOKEN));
}
async function derive(env,password,salt,version='v2'){
 // Hosted Workers limit native PBKDF2 to 100k iterations. V2 also requires
 // the independent high-entropy recovery secret to verify a guessed password.
 // Retain V1 verification where supported; never silently reinterpret a hash.
 const input=version==='v2'?unhex(await mac(env,'manager-password-v2:'+password)):enc.encode(password);
 const key=await crypto.subtle.importKey('raw',input,'PBKDF2',false,['deriveBits']);
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:unhex(salt),iterations:version==='v2'?100000:600000},key,256));
}
async function passwordMatches(env,password){
 const saved=verifier(env);
 if(!saved||typeof password!=='string'||Array.from(password).length<6||password.length>128)return false;
 const [version,salt,hash]=saved.split(':');
 return same(await derive(env,password,salt,version),hash);
}
export async function verifyManagerSession(env,value){
 const saved=verifier(env);
 if(!rootReady(env)||!saved||typeof value!=='string')return false;
 const match=/^mgr1\.(\d{1,12})\.([0-9a-f]{32})\.([0-9a-f]{64})$/.exec(value);
 if(!match)return false;
 const exp=Number(match[1]),time=now();
 if(exp<=time||exp>time+43200)return false;
 return same(match[3],await mac(env,'manager-session:'+saved+':'+match[1]+':'+match[2]));
}
async function session(env){
 const saved=verifier(env),exp=String(now()+43200),nonce=random(16);
 return 'mgr1.'+exp+'.'+nonce+'.'+await mac(env,'manager-session:'+saved+':'+exp+':'+nonce);
}
async function limited(req,env){
 // Never allow short password attempts without a working rate limiter.
 if(typeof env.ADDRESS_LOOKUP_LIMITER?.limit!=='function')return 'AUTH_RATE_LIMIT_BINDING_MISSING';
 try{
   const ip=req.headers.get('CF-Connecting-IP')||'unknown';
   const [perIp,global]=await Promise.all([
    env.ADDRESS_LOOKUP_LIMITER.limit({key:'manager-auth-ip:'+ip}),
    env.ADDRESS_LOOKUP_LIMITER.limit({key:'manager-auth-global'})
   ]);
   if(typeof perIp?.success!=='boolean'||typeof global?.success!=='boolean')return 'AUTH_RATE_LIMIT_UNAVAILABLE';
   return perIp.success&&global.success?null:'AUTH_RATE_LIMIT_EXCEEDED';
 }catch{return 'AUTH_RATE_LIMIT_UNAVAILABLE';}
}
const response=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function managerAuth(req,env,operation,requestFetch=fetch){
 if(!rootReady(env))return response({error:'Authentication unavailable'},503);
 if(req.method!=='POST')return response({error:'Method not allowed'},405);
 if(req.headers.get('Origin')&&req.headers.get('Origin')!==new URL(req.url).origin)return response({error:'Origin denied'},403);
 if(!String(req.headers.get('Content-Type')||'').toLowerCase().startsWith('application/json'))return response({error:'JSON required'},415);
 const limitError=await limited(req,env);
 if(limitError)return response({error:limitError==='AUTH_RATE_LIMIT_EXCEEDED'?'操作次数过多，请稍后重试':'登录限流服务暂不可用，请检查 Cloudflare 部署',reason:limitError},limitError==='AUTH_RATE_LIMIT_EXCEEDED'?429:503);
 let b;
 try{const raw=await req.text();if(raw.length>4096)throw Error('large');b=JSON.parse(raw);}catch{return response({error:'Invalid request'},400);}
 if(!b||typeof b!=='object'||Array.isArray(b))return response({error:'Invalid request'},400);
 if(operation==='login'){
   let matches;
   try{matches=await passwordMatches(env,b.password);}catch{return response({error:'密码校验暂不可用，请使用原恢复令牌重置日常密码',reason:'PASSWORD_KDF_UNAVAILABLE'},503);}
   if(!matches)return response({error:'密码错误或尚未设置日常密码'},401);
   return response({session_token:await session(env),expires_in:43200});
 }
 if(operation!=='change'&&operation!=='recover')return response({error:'Unknown operation'},404);
 if(!credentialWriteReady(env))return response({error:'Cloudflare 安全保存权限未配置'},503);
 let recovery=false,permitted=false;
 try{
   recovery=await isRecoveryToken(env,b.proof);
   permitted=recovery||(operation==='change'&&await verifyManagerSession(env,(req.headers.get('Authorization')||'').replace(/^Bearer /,''))&&await passwordMatches(env,b.proof));
 }catch{return response({error:'当前密码校验暂不可用，请使用原恢复令牌',reason:'PASSWORD_KDF_UNAVAILABLE'},503);}
 if(!permitted)return response({error:'当前密码或恢复凭据错误'},401);
 if(typeof b.new_password!=='string'||Array.from(b.new_password).length<6||b.new_password.length>128||!b.new_password.trim()||await isRecoveryToken(env,b.new_password))
   return response({error:'新密码至少 6 个字符，最多 128 个 UTF-16 代码单元，不可全为空白或使用恢复令牌'},400);
 let saved;
 try{const salt=random(16);saved='v2:'+salt+':'+await derive(env,b.new_password,salt);}
 catch{return response({error:'密码哈希生成失败，尚未提交 Cloudflare 保存',reason:'PASSWORD_KDF_UNAVAILABLE'},503);}
 // A secret write creates and deploys a Worker version, which can take
 // longer than a regular API lookup. Never retry an ambiguous mutation.
 let r;
 try{
   r=await requestFetch('https://api.cloudflare.com/client/v4/accounts/'+env.CLOUDFLARE_ACCOUNT_ID+'/workers/scripts/whop-to-shopify/secrets',{
     method:'PUT',redirect:'manual',signal:AbortSignal.timeout(60000),
     headers:{Authorization:'Bearer '+env.CLOUDFLARE_MANAGEMENT_TOKEN,'Content-Type':'application/json'},
     body:JSON.stringify({name:'ADMIN_PASSWORD_VERIFIER',type:'secret_text',text:saved})
   });
 }catch(error){
   const timeout=['TimeoutError','AbortError'].includes(error?.name);
   return response({error:timeout?'Cloudflare 保存请求超时，请先验证新密码是否生效':'Cloudflare 保存请求发生网络异常，请先验证新密码是否生效',
     reason:timeout?'SECRET_WRITE_TIMEOUT':'SECRET_WRITE_NETWORK_ERROR',write_outcome_unknown:true},502);
 }
 if(r.status>=300&&r.status<400)return response({error:'Cloudflare 保存接口返回重定向，未自动转发凭据',reason:'SECRET_WRITE_REDIRECT',http_status:r.status,write_outcome_unknown:true},502);
 let result;
 try{result=await r.json();}catch{
   return response({error:'Cloudflare 保存接口返回非 JSON 响应，请先验证新密码',reason:'SECRET_WRITE_INVALID_RESPONSE',http_status:r.status,write_outcome_unknown:true},502);
 }
 if(!r.ok||result?.success!==true){
   const codes=Array.isArray(result?.errors)?result.errors.map(x=>Number(x?.code)).filter(Number.isSafeInteger).slice(0,5):[];
   return response({error:'Cloudflare 未确认密码更新',reason:'SECRET_WRITE_REJECTED',http_status:r.status,cloudflare_error_codes:codes,write_outcome_unknown:r.status>=500},502);
 }
 return response({accepted:true,propagation_verified:false,recovery_token_preserved:true});
}
