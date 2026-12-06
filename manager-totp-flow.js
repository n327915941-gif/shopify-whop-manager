// Internal 2FA transitions; route layer MUST verify the current password/session
// and enforce rate limits before invoking these helpers. No HTTP entry points here.
import {newTotpSecret,matchTotp,totpUri} from './manager-totp.js';
import {readTotpState,writeTotpState} from './manager-totp-storage.js';
const enc=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const random=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
const hash=async(s)=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
const epoch=()=>Math.floor(Date.now()/1000);
const validTime=n=>Number.isSafeInteger(n)&&n>=0;
const failure=reason=>({ok:false,reason});
const validToken=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const validRecovery=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
const active=(c,t)=>c&&validTime(c.expires)&&c.expires>t;
const generation=s=>s.generation||'initial';

export async function beginTotpEnrollment(env,now=epoch()){
 if(!validTime(now))return failure('INVALID_TIME');
 const snap=await readTotpState(env);
 if(snap.value.enabled)return failure('ALREADY_ENABLED');
 const secret=newTotpSecret(),token=random(32);
 const pending={secret,hash:await hash('enroll:'+token),expires:now+300};
 if(!await writeTotpState(env,snap.revision,{...snap.value,pending}))return failure('STATE_CHANGED');
 return {ok:true,token,secret,uri:totpUri(secret),expires_in:300};
}
export async function finishTotpEnrollment(env,token,code,now=epoch()){
 if(!validToken(token)||!validTime(now))return failure('INVALID_ENROLLMENT');
 const snap=await readTotpState(env),p=snap.value.pending;
 if(snap.value.enabled||!active(p,now)||p.hash!==await hash('enroll:'+token))return failure('INVALID_ENROLLMENT');
 const counter=await matchTotp(p.secret,code,now);
 if(counter===null)return failure('INVALID_CODE');
 const recoveryCodes=Array.from({length:10},()=>random(16));
 const recoveryHashes=await Promise.all(recoveryCodes.map(c=>hash('recovery:'+c)));
 const next={enabled:true,secret:p.secret,lastCounter:counter,generation:random(16),recoveryHashes,challenges:[]};
 if(!await writeTotpState(env,snap.revision,next))return failure('STATE_CHANGED');
 return {ok:true,recoveryCodes,generation:next.generation};
}
// Only after successful password verification. Each challenge is opaque, hashed,
// expires in five minutes and is bound to the currently verified password version.
export async function beginTotpChallenge(env,passwordBinding,now=epoch()){
 if(typeof passwordBinding!=='string'||!passwordBinding||passwordBinding.length>256||!validTime(now))return failure('INVALID_CHALLENGE');
 const snap=await readTotpState(env),s=snap.value;
 if(!s.enabled)return {ok:true,required:false,generation:generation(s)};
 const token=random(32),binding=await hash('password:'+passwordBinding);
 const challenges=(s.challenges||[]).filter(c=>active(c,now));
 if(challenges.length>=20)return failure('TOO_MANY_CHALLENGES');
 challenges.push({hash:await hash('challenge:'+token),binding,expires:now+300});
 if(!await writeTotpState(env,snap.revision,{...s,challenges}))return failure('STATE_CHANGED');
 return {ok:true,required:true,token,expires_in:300};
}
export async function completeTotpChallenge(env,{token,code,recoveryCode,passwordBinding,trustDevice=false,deviceName=''},now=epoch()){
 if(!validToken(token)||typeof passwordBinding!=='string'||!passwordBinding||passwordBinding.length>256||!validTime(now))return failure('INVALID_CHALLENGE');
 const snap=await readTotpState(env),s=snap.value;
 if(!s.enabled)return failure('INVALID_CHALLENGE');
 const tokenHash=await hash('challenge:'+token),binding=await hash('password:'+passwordBinding);
 const challenges=(s.challenges||[]).filter(c=>active(c,now));
 if(!challenges.some(c=>c.hash===tokenHash&&c.binding===binding))return failure('INVALID_CHALLENGE');
 let next={...s,challenges:challenges.filter(c=>c.hash!==tokenHash)};
 if(validRecovery(recoveryCode)&&code===undefined){
  const digest=await hash('recovery:'+recoveryCode);
  if(!s.recoveryHashes?.includes(digest))return failure('INVALID_CODE');
  next.recoveryHashes=s.recoveryHashes.filter(h=>h!==digest);
 }else{
  if(recoveryCode!==undefined)return failure('INVALID_CODE');
  const counter=await matchTotp(s.secret,code,now);
  if(counter===null||counter<=(s.lastCounter??-1))return failure('INVALID_CODE');
  next.lastCounter=counter;
 }
 let deviceToken,deviceId;
 if(trustDevice===true&&recoveryCode===undefined&&s.trustedEnabled===true&&trustedDays.includes(s.trustedDays)){
  const devices=liveDevices(s,now);
  if(devices.length<50){
   deviceToken=random(32);
   deviceId=random(16);
   devices.push({id:deviceId,hash:await hash('trusted:'+deviceToken),binding,name:cleanDeviceName(deviceName),created:now,lastUsed:now,expires:now+s.trustedDays*86400});
   next.trustedDevices=devices;
  }
 }
 if(!await writeTotpState(env,snap.revision,next))return failure('STATE_CHANGED');
 return {ok:true,generation:generation(s),...(deviceToken?{deviceToken,deviceId,deviceExpiresIn:s.trustedDays*86400}:{})};
}
// Requires an authenticated second-factor session plus fresh password in route.
export async function disableTotp(env,code,now=epoch()){
 if(!validTime(now))return failure('INVALID_TIME');
 const snap=await readTotpState(env),s=snap.value;
 if(!s.enabled)return failure('NOT_ENABLED');
 const counter=await matchTotp(s.secret,code,now);
 if(counter===null||counter<=(s.lastCounter??-1))return failure('INVALID_CODE');
 const next={enabled:false,generation:random(16)};
 if(!await writeTotpState(env,snap.revision,next))return failure('STATE_CHANGED');
 return {ok:true,generation:next.generation};
}

// Trusted devices share the encrypted, revision-checked D1 authentication state.
// Route layer must enforce fresh password and TOTP for configuration/revocation.
const trustedDays=[7,15,30,60,90];
const cleanDeviceName=value=>typeof value==='string'?value.replace(/[\x00-\x1f\x7f]/g,'').slice(0,120):'';
const liveDevices=(s,now)=>(Array.isArray(s.trustedDevices)?s.trustedDevices:[]).filter(d=>active(d,now));
export async function trustedDeviceStatus(env,now=epoch(),token=null){
 const {value:s}=await readTotpState(env);
 const digest=validToken(token)?await hash('trusted:'+token):null;
 return {enabled:s.enabled&&s.trustedEnabled===true,days:trustedDays.includes(s.trustedDays)?s.trustedDays:90,devices:liveDevices(s,now).map(({id,name,created,lastUsed,expires,hash})=>({id,name,created,lastUsed,expires,current:digest!==null&&hash===digest}))};
}
export async function useTrustedDevice(env,token,now=epoch(),passwordBinding=null){
 if(!validToken(token)||!validTime(now))return failure('INVALID_DEVICE');
 const snap=await readTotpState(env),s=snap.value;
 if(!s.enabled||s.trustedEnabled!==true)return failure('INVALID_DEVICE');
 const digest=await hash('trusted:'+token),devices=liveDevices(s,now),binding=typeof passwordBinding==='string'?await hash('password:'+passwordBinding):null,device=devices.find(d=>d.hash===digest&&binding!==null&&d.binding===binding);
 if(!device)return failure('INVALID_DEVICE');
 const next={...s,trustedDevices:devices.map(d=>d.id===device.id?{...d,lastUsed:now}:d)};
 if(!await writeTotpState(env,snap.revision,next))return failure('STATE_CHANGED');
 return {ok:true,generation:generation(s),deviceId:device.id};
}
export async function revokeTrustedDevice(env,id,now=epoch()){
 if(!validRecovery(id))return failure('INVALID_DEVICE');
 const snap=await readTotpState(env),s=snap.value;
 if(!s.enabled)return failure('NOT_ENABLED');
 const devices=liveDevices(s,now);
 if(!await writeTotpState(env,snap.revision,{...s,trustedDevices:devices.filter(d=>d.id!==id)}))return failure('STATE_CHANGED');
 return {ok:true};
}
export async function changeTrustedDevices(env,{code,enabled,days,revokeId,revokeAll=false},now=epoch()){
 if(!validTime(now))return failure('INVALID_TIME');
 if(enabled!==undefined&&typeof enabled!=='boolean'||days!==undefined&&!trustedDays.includes(days)||revokeId!==undefined&&(typeof revokeId!=='string'||!/^[a-f0-9]{32}$/.test(revokeId)))return failure('INVALID_SETTINGS');
 const snap=await readTotpState(env),s=snap.value;
 if(!s.enabled)return failure('NOT_ENABLED');
 const counter=await matchTotp(s.secret,code,now);
 if(counter===null||counter<=(s.lastCounter??-1))return failure('INVALID_CODE');
 const next={...s,lastCounter:counter,trustedEnabled:enabled??(s.trustedEnabled===true),trustedDays:days??s.trustedDays??90,trustedDevices:liveDevices(s,now)};
 if(!next.trustedEnabled||revokeAll===true)next.trustedDevices=[];
 else if(revokeId!==undefined)next.trustedDevices=next.trustedDevices.filter(d=>d.id!==revokeId);
 if(!await writeTotpState(env,snap.revision,next))return failure('STATE_CHANGED');
 return {ok:true};
}
