import {whopApiBase} from './checkout-environment.js';

// Discovery is read-only. No credentials or provider response bodies leave this module.
export async function discoverWhopAccount(body,requestFetch=fetch){
  const environment=body?.environment;
  const key=typeof body?.api_key==='string'?body.api_key.trim():'';
  if(!['sandbox','production'].includes(environment)||!/^apik_[A-Za-z0-9_-]{1,495}$/.test(key))
    return {status:400,result:{error:'Invalid environment or Account API Key'}};
  const base=whopApiBase({sandbox:environment==='sandbox'},environment);
  const headers={Authorization:'Bearer '+key,Accept:'application/json','Api-Version-Date':'2026-11-25'};
  let stage='account', reason='unexpected_response';
  const fail=(status,providerStatus)=>({status,result:{error:'Whop discovery failed',stage,provider_http_status:providerStatus||null,reason}});
  const get=async path=>{
    const response=await requestFetch(base+path,{method:'GET',headers,redirect:'manual',signal:AbortSignal.timeout(12000)});
    if(response.status>=300&&response.status<400){reason='upstream_redirect';throw {providerStatus:response.status};}
    if(!response.ok){reason='provider_http_error';throw {providerStatus:response.status};}
    try{return await response.json();}catch{reason='invalid_json';throw new Error('Invalid provider JSON');}
  };
  try{
    const accounts=new Map(),accountCursors=new Set();
    let accountCursor='';
    for(let i=0;i<10;i++){
      const q=new URLSearchParams({first:'50'});if(accountCursor)q.set('after',accountCursor);
      const page=await get('/accounts?'+q);
      if(!Array.isArray(page?.data)||typeof page.page_info?.has_next_page!=='boolean')return fail(502);
      for(const a of page.data){if(!/^biz_[A-Za-z0-9]{1,100}$/.test(a?.id||''))return fail(502);accounts.set(a.id,a);}
      if(!page.page_info.has_next_page){accountCursor='';break;}
      accountCursor=page.page_info.end_cursor;if(typeof accountCursor!=='string'||!accountCursor||accountCursors.has(accountCursor))return fail(502);accountCursors.add(accountCursor);
    }
    if(accountCursor){reason='account_list_limit';return fail(422);}
    const requested=typeof body?.account_id==='string'?body.account_id:'';
    if(requested&&!accounts.has(requested)){reason='account_identity_missing';return fail(422);}
    if(!requested&&accounts.size!==1){
      reason=accounts.size?'multiple_accounts_require_selection':'account_identity_missing';
      if(!accounts.size)return fail(422);
      return {status:422,result:{error:'Select an authorized Whop account',stage,reason,accounts:[...accounts.values()].map(a=>({id:a.id,title:String(a.title||a.name||'').slice(0,160)}))}};
    }
    const account=requested?accounts.get(requested):[...accounts.values()][0];
    if(!/^biz_[A-Za-z0-9]{1,100}$/.test(account?.id||'')){reason='account_identity_missing';return fail(502);}
    const safeTitle=x=>typeof x==='string'?x.slice(0,160):'';
    const products=new Map(),seen=new Set();
    let cursor='';
    stage='products';
    for(let i=0;i<10;i++){
      const q=new URLSearchParams({account_id:account.id,first:'50'});
      if(cursor)q.set('after',cursor);
      const data=await get('/products?'+q);
      if(!Array.isArray(data?.data)||typeof data.page_info?.has_next_page!=='boolean')return fail(502);
      for(const p of data.data){
        if(!/^prod_[A-Za-z0-9]{1,100}$/.test(p?.id||'')||p.account?.id!==account.id)return fail(502);
        products.set(p.id,{id:p.id,title:safeTitle(p.title)});
      }
      if(!data.page_info.has_next_page)return {status:200,result:{ok:true,environment,account:{id:account.id,title:safeTitle(account.title||account.name)},products:[...products.values()]}};
      cursor=data.page_info.end_cursor;
      if(typeof cursor!=='string'||!cursor||seen.has(cursor))return fail(502);
      seen.add(cursor);
    }
    return {status:422,result:{error:'Product list exceeds discovery limit; use manual entry',stage}};
  }catch(e){
    const status=Number(e?.providerStatus)||0;
    if(!status&&reason==='unexpected_response')reason=['TimeoutError','AbortError'].includes(e?.name)?'timeout':'network_error';
    return fail([401,403,429].includes(status)?status:502,status);
  }
}

// Only report recognized wallet/card identifiers; never echo arbitrary provider payloads.
// Missing or malformed configuration is unknown, not evidence that a wallet is enabled.
function templatePaymentMethodSummary(plan){
  const config=plan.payment_method_configuration;
  if(!Object.hasOwn(plan,'payment_method_configuration'))return {status:'unknown'};
  if(config===null)return {status:'platform_defaults'};
  if(!config||typeof config!=='object'||!Array.isArray(config.enabled)||
     !Array.isArray(config.disabled)||typeof config.include_platform_defaults!=='boolean'||
     ![...config.enabled,...config.disabled].every(method=>typeof method==='string'))
    return {status:'unknown'};
  const recognized=new Set(['card','apple_pay','google_pay']);
  const filter=methods=>[...new Set(methods.filter(method=>recognized.has(method)))];
  return {status:'explicit',enabled:filter(config.enabled),disabled:filter(config.disabled),
    include_platform_defaults:config.include_platform_defaults};
}

/** Read-only list of one-time pricing templates, scoped to the saved merchant and selected product. */
export async function discoverProductionTemplates(profile,productId,requestFetch=fetch){
  const fail=(status,error)=>({status,result:{error}});
  if(profile?.sandbox!==false||!/^biz_[A-Za-z0-9]+$/.test(profile.account_id||'')||
    !/^prod_[A-Za-z0-9]+$/.test(productId||'')||!profile.api_key)return fail(400,'Invalid production template identity');
  const discovery=await discoverWhopAccount({environment:'production',api_key:profile.api_key,account_id:profile.account_id},requestFetch);
  if(discovery.status!==200||discovery.result.account?.id!==profile.account_id||
     !discovery.result.products?.some(p=>p.id===productId))return fail(403,'Product ownership could not be verified');
  const base=whopApiBase(profile,'production');
  const headers={Authorization:'Bearer '+profile.api_key,Accept:'application/json','Api-Version-Date':'2026-11-25'};
  const plans=new Map(),seen=new Set();
  let cursor='';
  try{
    for(let i=0;i<10;i++){
      const query=new URLSearchParams({account_id:profile.account_id,product_ids:productId,first:'50'});
      if(cursor)query.set('after',cursor);
      const response=await requestFetch(base+'/variants?'+query,{headers,redirect:'manual',signal:AbortSignal.timeout(12000)});
      if(!response.ok)return fail(502,'Whop plan lookup failed');
      const page=await response.json();
      if(!Array.isArray(page?.data)||typeof page.page_info?.has_next_page!=='boolean')return fail(502,'Invalid Whop plan response');
      for(const plan of page.data){
        if(plan?.account?.id!==profile.account_id||plan?.product?.id!==productId||!/^plan_[A-Za-z0-9]+$/.test(plan?.id||''))continue;
        if(plan.billing_type!=='one_time'||String(plan.currency||'').toLowerCase()!=='usd'||plan.visibility==='archived'||plan.active===false||plan.available===false)continue;
        if(plan.metadata?.shopify_intent_id||plan.metadata?.shopify_quote_digest)continue;
        plans.set(plan.id,{id:plan.id,billing_type:plan.billing_type,currency:plan.currency||null,initial_price:plan.initial_price??null,payment_method_summary:templatePaymentMethodSummary(plan)});
      }
      if(!page.page_info.has_next_page)return {status:200,result:{ok:true,product_id:productId,plans:[...plans.values()]}};
      cursor=page.page_info.end_cursor;
      if(typeof cursor!=='string'||!cursor||seen.has(cursor))return fail(502,'Invalid Whop pagination');
      seen.add(cursor);
    }
    return fail(422,'Whop plan list exceeds lookup limit');
  }catch{return fail(502,'Whop plan lookup unavailable');}
}
