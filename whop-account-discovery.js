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
