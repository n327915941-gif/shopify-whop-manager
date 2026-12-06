// Read-only checks for the remaining Google Pay integration.
export async function walletDomainChecks({origin,profile,readTemplate,fetcher=fetch}){
 const checks=[],add=(key,state,detail)=>checks.push({key,state,detail});let host=null,url=null;
 try{const u=new URL(origin);if(u.protocol!=='https:'||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash||!u.hostname.includes('.'))throw Error();host=u.hostname;url=u.origin;}catch{}
 add('wallet_domain',host?'pass':'pending',host?'当前共用付款组件域名：'+host:'付款组件 HTTPS 域名未配置或无效');
 let root='unknown';
 if(url){try{const r=await fetcher(url+'/',{method:'GET',redirect:'manual',signal:AbortSignal.timeout(6000),headers:{'Cache-Control':'no-cache'}});root=r.ok?'pass':'pending';await r.body?.cancel();}catch{}}
 add('wallet_https',root,root==='pass'?'付款组件 HTTPS 可访问':'付款组件访问未确认');
 const biz=/^biz_[A-Za-z0-9]+$/.test(profile?.account_id||'')?profile.account_id:null;
 let policy=null;
 if(profile?.sandbox===false&&biz){try{const t=await readTemplate(profile);if(t?.configured&&t.policy&&Array.isArray(t.policy.enabled)&&Array.isArray(t.policy.disabled))policy=t.policy;}catch{}}
 const enabled=policy&&policy.enabled.includes('google_pay')&&!policy.disabled.includes('google_pay');
 add('wallet_google_pay',policy?(enabled?'pass':'pending'):'unknown','Google Pay：'+(policy?(enabled?'当前模板明确启用':'当前模板未明确启用'):'模板配置未核实')+'；设备资格及实际付款仍需独立验证。');
 return {hostname:host,checks};
}
