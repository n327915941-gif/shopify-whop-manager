// Password login and recovery are independent of the original ADMIN_TOKEN.
// The original high-entropy token remains the emergency recovery credential.
import {credentialWriteReady} from './v27-secrets.js';
import {readTotpState,writeTotpState} from './manager-totp-storage.js';
import {beginTotpEnrollment,finishTotpEnrollment,beginTotpChallenge,completeTotpChallenge,disableTotp,useTrustedDevice,trustedDeviceStatus,changeTrustedDevices,revokeTrustedDevice} from './manager-totp-flow.js';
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
async function securityState(env){
 if(!env.MANAGER_DB){
  // Legacy non-D1 deployments cannot enroll. An activated D1 deployment
  // must fail closed if its security binding becomes unavailable.
  if(env.MANAGER_STORAGE_MODE==='d1'||env.MANAGER_TOTP_STORAGE_REQUIRED==='true')throw Error('Security database unavailable');
  return {enabled:false,generation:'initial'};
 }
 return (await readTotpState(env)).value;
}
export async function legacyManagerBearerAllowed(env){
 try{const s=await securityState(env);return !s.enabled&&(!s.generation||s.generation==='initial');}
 catch{return false;}
}
export async function verifyManagerSession(env,value){
 const saved=verifier(env);
 if(!rootReady(env)||!saved||typeof value!=='string')return false;
 try{
  const s=await securityState(env),g=s.generation||'initial';
  const legacy=/^mgr1\.(\d{1,12})\.([0-9a-f]{32})\.([0-9a-f]{64})$/.exec(value);
  if(legacy){
   const exp=Number(legacy[1]),time=now();
   return !s.enabled&&g==='initial'&&exp>time&&exp<=time+43200&&same(legacy[3],await mac(env,'manager-session:'+saved+':'+legacy[1]+':'+legacy[2]));
  }
  const bound=/^mgr3\.(\d{1,12})\.([0-9a-f]{32})\.([0-9a-f]{32})\.([0-9a-f]{32})\.([0-9a-f]{64})$/.exec(value);
  if(bound){
   const exp=Number(bound[1]),time=now();
   return s.enabled&&s.trustedEnabled===true&&g===bound[3]&&exp>time&&exp<=time+43200&&(s.trustedDevices||[]).some(d=>d.id===bound[4]&&d.expires>time)&&same(bound[5],await mac(env,'manager-session-v3:'+saved+':'+bound.slice(1,5).join(':')));
  }
  const match=/^mgr([24])\.(\d{1,12})\.([0-9a-f]{32})\.([0-9a-f]{32})\.([01])\.([0-9a-f]{64})$/.exec(value);
  if(!match||(s.trustedEnabled===true&&match[1]==='2'&&match[5]==='1')||g!==match[4]||(s.enabled?'1':'0')!==match[5])return false;
  const exp=Number(match[2]),time=now();
  return exp>time&&exp<=time+43200&&same(match[6],await mac(env,'manager-session-v'+match[1]+':'+saved+':'+match.slice(2,6).join(':')));
 }catch{return false;}
}
async function session(env,generation='initial',factor=false,deviceId=null){
 const saved=verifier(env),exp=String(now()+43200),nonce=random(16);
 if(generation==='initial'&&!factor)return 'mgr1.'+exp+'.'+nonce+'.'+await mac(env,'manager-session:'+saved+':'+exp+':'+nonce);
 if(deviceId){const parts=[exp,nonce,generation,deviceId];return 'mgr3.'+parts.join('.')+'.'+await mac(env,'manager-session-v3:'+saved+':'+parts.join(':'));}
 const flag=factor?'1':'0',parts=[exp,nonce,generation,flag];
 return 'mgr4.'+parts.join('.')+'.'+await mac(env,'manager-session-v4:'+saved+':'+parts.join(':'));
}
async function limited(req,env,scope='auth'){
 // Never allow short password attempts without a working rate limiter.
 if(typeof env.ADMIN_LOGIN_LIMITER?.limit!=='function')return 'AUTH_RATE_LIMIT_BINDING_MISSING';
 try{
   const ip=req.headers.get('CF-Connecting-IP')||'unknown';
   const [perIp,global]=await Promise.all([
    env.ADMIN_LOGIN_LIMITER.limit({key:'manager-'+scope+'-ip:'+ip}),
    env.ADMIN_LOGIN_LIMITER.limit({key:'manager-'+scope+'-global'})
   ]);
   if(typeof perIp?.success!=='boolean'||typeof global?.success!=='boolean')return 'AUTH_RATE_LIMIT_UNAVAILABLE';
   return perIp.success&&global.success?null:'AUTH_RATE_LIMIT_EXCEEDED';
 }catch{return 'AUTH_RATE_LIMIT_UNAVAILABLE';}
}
const deviceCookie='__Host-manager_trusted';
const readDevice=req=>{const values=(req.headers.get('Cookie')||'').split(';').map(v=>v.trim()).filter(v=>v.startsWith(deviceCookie+'='));return values.length===1?values[0].slice(deviceCookie.length+1):null;};
const cookie=(token,age)=>deviceCookie+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+age;
const response=(data,status=200,setCookie)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(setCookie?{'Set-Cookie':setCookie}:{})}});
export async function managerAuth(req,env,operation,requestFetch=fetch){
 if(!rootReady(env))return response({error:'Authentication unavailable'},503);
 if(req.method!=='POST')return response({error:'Method not allowed'},405);
 if(req.headers.get('Origin')&&req.headers.get('Origin')!==new URL(req.url).origin)return response({error:'Origin denied'},403);
 if(!String(req.headers.get('Content-Type')||'').toLowerCase().startsWith('application/json'))return response({error:'JSON required'},415);
 const readOnly=operation==='totp-status'||operation==='trusted-status'||operation==='session-status';
 const limitError=operation==='session-status'?null:await limited(req,env,readOnly?'status':'auth');
 if(limitError)return response({error:limitError==='AUTH_RATE_LIMIT_EXCEEDED'?'操作次数过多，请稍后重试':'登录限流服务暂不可用，请检查 Cloudflare 部署',reason:limitError},limitError==='AUTH_RATE_LIMIT_EXCEEDED'?429:503);
 let b;
 try{const raw=await req.text();if(raw.length>4096)throw Error('large');b=JSON.parse(raw);}catch{return response({error:'Invalid request'},400);}
 if(!b||typeof b!=='object'||Array.isArray(b))return response({error:'Invalid request'},400);
 if(operation==='login'){
   let matches;
   try{matches=await passwordMatches(env,b.password);}catch{return response({error:'密码校验暂不可用，请使用原恢复令牌重置日常密码',reason:'PASSWORD_KDF_UNAVAILABLE'},503);}
   if(!matches)return response({error:'密码错误或尚未设置日常密码'},401);
   try{
    const s=await securityState(env);
    if(s.enabled){
     const device=readDevice(req);
     if(device&&new URL(req.url).protocol==='https:'){
      const trusted=await useTrustedDevice(env,device,undefined,verifier(env));
      if(trusted.ok)return response({session_token:await session(env,trusted.generation,true,trusted.deviceId),expires_in:43200});
     }
     const challenge=await beginTotpChallenge(env,verifier(env));
     // A concurrent disable/enable requires a fresh password login.
     if(!challenge.ok||!challenge.required)return response({error:'安全配置已变化，请重新登录'},409);
     return response({totp_required:true,challenge:challenge.token,expires_in:300,trusted_enabled:s.trustedEnabled===true,trusted_days:[7,15,30,60,90].includes(s.trustedDays)?s.trustedDays:90});
    }
    return response({session_token:await session(env,s.generation||'initial'),expires_in:43200});
   }catch{return response({error:'双重验证存储暂不可用'},503);}
 }
 if(operation==='totp-verify'){
   try{
    const result=await completeTotpChallenge(env,{token:b.challenge,code:b.code,recoveryCode:b.recovery_code,passwordBinding:verifier(env),trustDevice:new URL(req.url).protocol==='https:',deviceName:req.headers.get('User-Agent')||''});
    if(!result.ok)return response({error:'验证码或登录挑战无效，请重试',reason:result.reason},result.reason==='STATE_CHANGED'?409:401);
    return response({session_token:await session(env,result.generation,true,result.deviceId),expires_in:43200},200,result.deviceToken?cookie(result.deviceToken,result.deviceExpiresIn):undefined);
   }catch{return response({error:'双重验证存储暂不可用'},503);}
 }
 if(['totp-status','totp-begin','totp-enable','totp-disable','trusted-status','trusted-change','trusted-revoke','session-status'].includes(operation)){
   const token=(req.headers.get('Authorization')||'').replace(/^Bearer /,'');
   if(!await verifyManagerSession(env,token))return response({error:'请先通过日常密码登录'},401);
   try{
    const s=await securityState(env);
    if(operation==='session-status')return response({ok:true});
    if(operation==='trusted-revoke'){const result=await revokeTrustedDevice(env,b.revoke_id);return result.ok?response({ok:true}):response({error:'撤销未完成',reason:result.reason},409);}
    if(operation==='trusted-status')return response(await trustedDeviceStatus(env,undefined,readDevice(req)));
    if(operation==='totp-status')return response({enabled:s.enabled,available:!!env.MANAGER_DB,recovery_codes_remaining:s.enabled?(s.recoveryHashes||[]).length:0});
    if(!env.MANAGER_DB)return response({error:'D1 安全存储未绑定'},503);
    if(operation!=='trusted-change'&&!await passwordMatches(env,b.password))return response({error:'当前密码错误'},401);
    // Recheck the same session after password verification, before mutation.
    if(!await verifyManagerSession(env,token))return response({error:'会话已失效'},401);
    if(operation==='trusted-change'){
     const changed=await changeTrustedDevices(env,{code:b.code,enabled:b.enabled,days:b.days,revokeId:b.revoke_id,revokeAll:b.revoke_all===true});
     return changed.ok?response({ok:true}):response({error:'设备设置未完成',reason:changed.reason},409);
    }
    const result=operation==='totp-begin'?await beginTotpEnrollment(env):operation==='totp-enable'?await finishTotpEnrollment(env,b.enrollment,b.code):await disableTotp(env,b.code);
    if(!result.ok)return response({error:'双重验证操作未完成',reason:result.reason},result.reason==='INVALID_CODE'?401:409);
    if(operation==='totp-begin'){
      const {default:qrcode}=await import('qrcode-generator');
      const qr=qrcode(0,'M');qr.addData(result.uri,'Byte');qr.make();
      return response({...result,qr_data_url:qr.createDataURL(5,20)});
    }
    return response({enabled:operation==='totp-enable',reauth_required:true,...(result.recoveryCodes?{recovery_codes:result.recoveryCodes}:{})});
   }catch{return response({error:'双重验证存储或密码校验暂不可用'},503);}
 }
 if(operation!=='change'&&operation!=='recover')return response({error:'Unknown operation'},404);
 if(!credentialWriteReady(env))return response({error:'Cloudflare 安全保存权限未配置'},503);
 let recovery=false,permitted=false;
 try{
   recovery=await isRecoveryToken(env,b.proof);
   // The root credential can reset the password through the dedicated
   // recovery route, but cannot issue an administrator session or disable 2FA.
   permitted=(recovery&&(operation==='recover'||await legacyManagerBearerAllowed(env)))||(operation==='change'&&await verifyManagerSession(env,(req.headers.get('Authorization')||'').replace(/^Bearer /,''))&&await passwordMatches(env,b.proof));
 }catch{return response({error:'当前密码校验暂不可用，请使用原恢复令牌',reason:'PASSWORD_KDF_UNAVAILABLE'},503);}
 if(!permitted)return response({error:'当前密码或恢复凭据错误'},401);
 // Password changes from a trusted-device session still require a fresh TOTP.
 // Dedicated root recovery remains password-only and cannot disable 2FA.
 if(operation==='change'&&!recovery){
  try{
   const snap=await securityState(env);
   if(snap.enabled){
    if(b.code===undefined||b.code==='')return response({totp_required:true},200);
    const checked=await changeTrustedDevices(env,{code:b.code,revokeAll:true});
    if(!checked.ok)return response({error:'修改密码需要新的六位验证码',reason:checked.reason},401);
   }
  }catch{return response({error:'安全验证暂不可用'},503);}
 }
 if(typeof b.new_password!=='string'||Array.from(b.new_password).length<6||b.new_password.length>128||!b.new_password.trim()||await isRecoveryToken(env,b.new_password))
   return response({error:'新密码至少 6 个字符，最多 128 个 UTF-16 代码单元，不可全为空白或使用恢复令牌'},400);
 let saved;
 try{const salt=random(16);saved='v2:'+salt+':'+await derive(env,b.new_password,salt);}
 catch{return response({error:'密码哈希生成失败，尚未提交 Cloudflare 保存',reason:'PASSWORD_KDF_UNAVAILABLE'},503);}
 // Revoke trusted credentials before attempting password rotation, including recovery.
 try{
  if(env.MANAGER_DB){
   const snap=await readTotpState(env);
   if(snap.value.enabled&&!await writeTotpState(env,snap.revision,{...snap.value,trustedDevices:[],challenges:[],generation:random(16)}))return response({error:'安全状态已变化，请重新登录'},409);
  }else await securityState(env);
 }catch{return response({error:'安全存储暂不可用，未提交密码更新'},503);}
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
