// GitHub sealed-box format: ephemeral X25519 public key || NaCl box.
// BLAKE2b-24(ephemeral public key || recipient public key) derives the nonce.
// Libraries are pinned; the test fixture was generated and opened by native libsodium.
const enc=new TextEncoder();
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
const sha=async s=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s))));
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const WF='/actions/workflows/shopify-isolated-verify.yml';
const originalApp="d5953d88bbd19de108cdc22d1ca37810";
export async function sealGitHubSecret(value,key,ephemeral=crypto.getRandomValues(new Uint8Array(32))){
  const [{default:nacl},{default:blake}]=await Promise.all([import('tweetnacl'),import('blakejs')]);
  if(typeof key!=='string'||!/^[A-Za-z0-9+/]{43}=$/.test(key))throw Error('Invalid recipient key');
  const pk=Uint8Array.from(atob(key),c=>c.charCodeAt(0));
  if(pk.length!==32||ephemeral.length!==32)throw Error('Invalid key length');
  const pair=nacl.box.keyPair.fromSecretKey(ephemeral);
  const material=new Uint8Array(64);material.set(pair.publicKey);material.set(pk,32);
  const nonce=blake.blake2b(material,null,24);
  const box=nacl.box(enc.encode(value),nonce,pk,pair.secretKey);
  const result=new Uint8Array(32+box.length);result.set(pair.publicKey);result.set(box,32);
  pair.secretKey.fill(0);
  return btoa(String.fromCharCode(...result));
}
export async function shopifyVerification({env={},store,id,body,requestFetch=fetch}={}){
  const fail=(reason,stage,http=null,extra={})=>({status:502,result:{ok:false,reason,stage,provider_http_status:http,...extra}});
  const repository=String(env.GITHUB_REPOSITORY||'').trim().toLowerCase();
  if(repository!=='n327915941-gif/shopify-whop-manager')return {status:503,result:{ok:false,reason:'INDEPENDENT_GITHUB_REPOSITORY_INVALID',authorization_verified:false,publication_verified:false,secret_written:false}};
  const BASE='https://api.github.com/repos/'+repository;
  const app=String(store?.client_id||'');
  if(!/^[A-Za-z0-9_-]{16,128}$/.test(app)||app===originalApp)return {status:400,result:{ok:false,reason:'ISOLATED_APP_REQUIRED'}};
  if(body?.confirm!==id||!['start','status'].includes(body?.action))return {status:400,result:{ok:false,reason:'INVALID_CONFIRMATION'}};
  const appSecret='SHOPIFY_DEPLOY_'+(await sha(app)).toUpperCase();
  const credential=env[appSecret],github=env.GITHUB_DEPLOY_TOKEN;
  if(typeof credential!=='string'||!credential||typeof github!=='string'||!github||typeof env.ADMIN_TOKEN!=='string'||!env.ADMIN_TOKEN)return {status:409,result:{ok:false,reason:'DEPLOYMENT_CREDENTIALS_MISSING'}};
  const headers={Authorization:'Bearer '+github.trim(),Accept:'application/vnd.github+json','Content-Type':'application/json','User-Agent':'Shopify-Whop-Manager','X-GitHub-Api-Version':'2022-11-28'};
  const call=async(path,method='GET',payload)=>{try{const r=await requestFetch(BASE+path,{method,headers,cache:'no-store',redirect:'manual',signal:AbortSignal.timeout(18000),...(payload===undefined?{}:{body:JSON.stringify(payload)})});let data=null;if(r.status!==204)try{data=await r.json();}catch{}return {ok:r.ok,http:r.status,data};}catch(e){return {ok:false,http:null,reason:['TimeoutError','AbortError'].includes(e?.name)?'REQUEST_TIMEOUT':'NETWORK_ERROR'};}};
  const mode=body.mode==='publish'?'publish':'verify';
  const request=body.action==='start'?crypto.randomUUID():body.request_id;
  if(typeof request!=='string'||!uuid.test(request))return {status:400,result:{ok:false,reason:'INVALID_REQUEST_ID'}};
  const secretName='SHOPIFY_VERIFY_'+(await sha(app+':'+request)).toUpperCase();
  const signKey=await crypto.subtle.importKey('raw',enc.encode(env.ADMIN_TOKEN),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
  const message=enc.encode(JSON.stringify(['shopify-verify-v1',id,app,request,credential,mode]));
  const ticket=hex(new Uint8Array(await crypto.subtle.sign('HMAC',signKey,message)));
  if(body.action==='status'){
    if(typeof body.ticket!=='string'||!/^[a-f0-9]{64}$/.test(body.ticket)||!await crypto.subtle.verify('HMAC',signKey,Uint8Array.from(body.ticket.match(/../g),x=>parseInt(x,16)),message))return {status:403,result:{ok:false,reason:'VERIFICATION_REQUEST_INVALIDATED'}};
    const list=await call(WF+'/runs?per_page=100');
    if(!list.ok)return fail(list.reason||'GITHUB_RUN_LOOKUP_FAILED','status',list.http);
    const runs=Array.isArray(list.data?.workflow_runs)?list.data.workflow_runs:[];
    const run=runs.find(x=>x.display_title==='Shopify '+mode+' '+request&&x.event==='workflow_dispatch'&&x.head_branch==='deploy/legacy-manager-backup');
    if(!run)return {status:200,result:{ok:true,state:'pending',request_id:request,lookup_count:runs.length,authorization_verified:false,publication_verified:false}};
    if(run.status!=='completed')return {status:200,result:{ok:true,state:'running',run_id:run.id,request_id:request,authorization_verified:false,publication_verified:false}};
    // The unique temporary repository secret is no longer needed by this completed run.
    const removed=await call('/actions/secrets/'+secretName,'DELETE');
    const passed=run.conclusion==='success';
    return {status:200,result:{ok:true,state:passed?(mode==='publish'?'published':'read_verified'):'failed',authorization_verified:passed,publication_verified:passed&&mode==='publish',run_id:run.id,cleanup_confirmed:removed.ok||removed.http===404}};
  }
  const workflow=await call(WF);
  if(!workflow.ok||workflow.data?.state!=='active')return fail(workflow.reason||'GITHUB_WORKFLOW_UNAVAILABLE','workflow',workflow.http);
  const key=await call('/actions/secrets/public-key');
  if(!key.ok||typeof key.data?.key_id!=='string'||typeof key.data?.key!=='string')return fail(key.reason||'GITHUB_PUBLIC_KEY_UNAVAILABLE','public_key',key.http);
  let sealed;try{sealed=await sealGitHubSecret(credential,key.data.key);}catch{return fail('GITHUB_SEAL_FAILED','encryption');}
  const saved=await call('/actions/secrets/'+secretName,'PUT',{encrypted_value:sealed,key_id:key.data.key_id});
  if(!saved.ok)return fail(saved.reason||'GITHUB_SECRET_WRITE_FAILED','secret_write',saved.http,{request_id:request,ticket});
  const dispatch=await call(WF+'/dispatches','POST',{ref:'deploy/legacy-manager-backup',inputs:{client_id:app,request_id:request,mode}});
  if(!dispatch.ok){
    if([400,401,403,404,422].includes(dispatch.http)){const removed=await call('/actions/secrets/'+secretName,'DELETE');return fail('GITHUB_DISPATCH_REJECTED','dispatch',dispatch.http,{cleanup_confirmed:removed.ok||removed.http===404,request_id:request,ticket});}
    return fail(dispatch.reason||'GITHUB_DISPATCH_UNCONFIRMED','dispatch',dispatch.http,{secret_written:true,request_id:request,ticket});
  }
  return {status:200,result:{ok:true,state:'pending',secret_written:true,request_id:request,ticket,authorization_verified:false,publication_verified:false}};
}
