// Progressive enhancement of existing legacy manager and dashboard, preserving all API functions.
const EXTRA_CSS=String.raw`<style id="v27-style">
:root{color-scheme:light}
body{background:#f5f7fb}
main{max-width:1160px!important;margin:24px auto!important}
#v27top{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:16px 20px;border:1px solid #dce3ed;border-radius:14px;background:#fff;box-shadow:0 4px 18px #0a224610}
#v27top h2{margin:0;font-size:19px}
#v27top p{margin:4px 0 0;color:#667085;font-size:13px}
#v27links{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
#v27links a{display:inline-block;padding:9px 13px;border:1px solid #d6deea;border-radius:8px;color:#334155;text-decoration:none;font-size:13px;font-weight:600}
#v27links a[aria-current="page"]{background:#1e4774;color:white;border-color:#1e4774}
#v27pill{font-size:12px;color:#667085}
#v27logout{display:none;background:white;border:1px solid #cbd5e1;color:#334155;font-size:13px}
#v27secrets{border:1px solid #dce3ed;background:#fff;border-radius:12px}
#v27secrets .v27row{display:flex;gap:10px;align-items:end;flex-wrap:wrap;margin:12px 0}
#v27secrets label{display:grid;gap:5px;font-size:13px;font-weight:600;flex:1;min-width:150px}
#v27secrets input,#v27secrets select{width:100%;padding:11px 10px;background:white;color:#172333}
#v27secrets small{display:block;margin:8px 0}
#v27secrets button{font-size:13px}
#v27keyvalue{max-width:100%}
#v27secrets [data-sensitive]{font-variant-numeric:tabular-nums}
#v27modebadge{display:inline-block;margin-top:12px;padding:5px 10px;background:#eaf2fc;color:#194c83;border-radius:16px;font-size:12px}
body[data-v27-mode="simple"] #accounts>section{display:none!important}
body[data-v27-mode="simple"] #accounts>h2{font-size:17px}
body[data-v27-mode="simple"] #accounts>section#v27secrets{display:block!important}
body[data-v27-mode="simple"] #accounts #batchOut,
body[data-v27-mode="simple"] #accounts #visualResults+details{display:none!important}
body[data-v27-mode="simple"] #accounts pre{display:none!important}
body[data-v27-mode="simple"] #accounts #stores article button,
body[data-v27-mode="simple"] #accounts #whops article button{display:none}
body[data-v27-mode="simple"] #accounts #stores article button:first-of-type,
body[data-v27-mode="simple"] #accounts #whops article button:first-of-type{display:inline-block}
body[data-v27-logged-in="true"] #v27logout{display:inline-block}
body[data-v27-logged-in="true"] #v27pill{color:#12805c}
body[data-v27-logged-in="true"] #v27-auth-section{display:none!important}
body[data-v27-logged-in="false"] #v27-auth-section{display:block}
body[data-v27-mode="simple"] #accounts>p>small{font-size:12px}
@media(max-width:640px){#v27top{padding:14px}main{padding:12px!important}#v27links{width:100%}#v27links a{flex:1;text-align:center}}
</style>`;
const EXTRA_JS=String.raw`<script id="v27-admin">
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const professional=location.pathname==='/manager';
 const mode=professional?'professional':'simple';
 document.body.dataset.v27Mode=mode;
 document.body.dataset.v27LoggedIn='false';
 const main=document.querySelector('main');
 const existingNav=main.querySelector('nav');
 if(existingNav)existingNav.hidden=true;
 const head=document.createElement('div');
 head.id='v27top';
 head.innerHTML='<div><h2>Shopify × Whop 管理中心</h2><p>多店铺关联 · 结账诊断 · 安全凭证管理</p><span id="v27modebadge">'+
   (professional?'专业调试模式 · JSON 可见':'精简管理模式 · 重点信息')+
   '</span></div><div id="v27links"><a href="/dashboard"'+
   (!professional?' aria-current="page"':'')+'>精简管理</a><a href="/manager"'+
   (professional?' aria-current="page"':'')+'>专业调试</a><span id="v27pill">尚未登录</span>'+
   '<button id="v27logout" type="button">退出登录</button></div>';
 main.prepend(head);
 const loginSection=$('token')?.closest('section');
 if(loginSection)loginSection.id='v27-auth-section';
 $('v27logout').addEventListener('click',()=>{document.getElementById('logout').click();syncAuth();});
 function syncAuth(){
   const logged=!$('accounts').hidden;
   document.body.dataset.v27LoggedIn=logged?'true':'false';
   $('v27pill').textContent=logged?'已登录':'尚未登录';
   if(!logged && loginSection)loginSection.hidden=false;
 }
 if(loginSection) {
   new MutationObserver(syncAuth).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
   syncAuth();
 }
 const container=document.createElement('section');
 container.id='v27secrets';
 container.innerHTML='<h2>Cloudflare 安全密钥管理</h2>'+
   '<p>按账户修改一个字段。原密钥不会回显；其他店铺、Whop 账户及已有字段保持原样。<strong>只有配置独立的管理权限后才允许写入。</strong></p>'+
   '<div id="v27writeReady">检测写入权限中…</div>'+
   '<div class="v27row"><label>账户类型<select id="v27kind"><option value="shopify">Shopify 店铺</option><option value="whop">Whop 收款账户</option></select></label>'+
   '<label>账户 ID<input id="v27id" placeholder="store_01 / whop_01" autocomplete="off" spellcheck="false"></label></div>'+
   '<div class="v27row"><label>修改字段<select id="v27field"></select></label>'+
   '<label>新值（旧值不会显示）<input id="v27keyvalue" type="password" autocomplete="off" spellcheck="false"></label></div>'+
   '<div class="v27row"><label>确认账户 ID<input id="v27confirm" placeholder="再次输入账户 ID" autocomplete="off" spellcheck="false"></label>'+
   '<button id="v27save" type="button" disabled>安全保存至 Cloudflare</button></div>'+
   '<p id="v27message" role="status" aria-live="polite"></p>'+
   '<small>敏感字段输入仅用于当前请求；成功、失败或关闭页面后都不会保存到浏览器。建议先保持测试付款关闭，检查绑定关系后再启用。</small>'+
   '<p><a href="https://dash.cloudflare.com/" target="_blank" rel="noopener noreferrer">在 Cloudflare 后台管理 Secrets</a></p>';
 $('accounts').append(container);
 const whopSection=document.createElement('div');
 whopSection.innerHTML='<h3>当前店铺 Whop 嵌入排查</h3>'+
   '<p>检查所选 Shopify 店铺的 Whop Plan、账户归属、产品和一次性价格。不发起付款。</p>'+
   '<button id="v27whopCheck" type="button">检查所选店铺的 Whop Plan</button>'+
   '<div id="v27whopOut" role="status" style="white-space:pre-wrap;overflow-wrap:anywhere;margin:12px 0"></div>';
 container.append(whopSection);
 $('v27whopCheck').addEventListener('click',async()=>{
   const id=$('healthStore')?.value;
   if(!id){$('v27whopOut').textContent='请选择店铺';return;}
   $('v27whopOut').textContent='检查中…';
   try{
     const resp=await fetch('/admin/whop-plan-check?id='+encodeURIComponent(id),{
       cache:'no-store',headers:{Authorization:'Bearer '+getToken()}
     });
     const x=await resp.json();
     if(!resp.ok){$('v27whopOut').textContent=x.error||'Whop 检测失败';return;}
     $('v27whopOut').textContent=!x.configured?'尚未配置 Whop Test Plan':
       ('账户归属 '+(x.account_match?'通过':'不匹配')+
        ' · 商品归属 '+(x.product_match?'通过':'不匹配')+
        ' · 一次性收款 '+(x.one_time?'是':'否')+
        ' · '+String(x.base_price??'?')+' '+String(x.currency||'')+
        ' · 测试开关 '+(x.test_enabled?'开启':'关闭')+
        (professional?'\\n'+JSON.stringify(x,null,2):''));
   }catch{$('v27whopOut').textContent='请求失败，请查看专业调试模式';}
 });
 const keys={
   shopify:['name','domain','client_id','client_secret','whop_profile','enabled','use_billing_as_shipping','whop_embed_test_enabled','whop_embed_test_plan_id','storefront_access_token'],
   whop:['name','account_id','product_id','api_key','webhook_secret','enabled','embed_test_plan_id']
 };
 function setupFields(){
   const field=$('v27field');
   field.replaceChildren();
   for(const key of keys[$('v27kind').value]){
     const option=document.createElement('option');
     option.value=key;option.textContent=key;
     field.append(option);
   }
   field.value=$('v27kind').value==='shopify'?'whop_embed_test_enabled':'name';
   changeField();
 }
 function changeField(){
   const key=$('v27field').value;
   const input=$('v27keyvalue');
   input.value='';
   const hidden=/secret|api_key|token|client_id/.test(key);
   input.type=hidden?'password':'text';
   input.placeholder=key==='enabled'||key.endsWith('_enabled')||key==='use_billing_as_shipping'?'true 或 false':'输入新的 '+key;
 }
 $('v27kind').addEventListener('change',setupFields);
 $('v27field').addEventListener('change',changeField);
 setupFields();
 const getToken=()=>{try{return sessionStorage.getItem('shopify-whop-admin-session')||'';}catch{return '';}};
 async function checkWrite(){
   if($('accounts').hidden)return;
   try {
     const result=await fetch('/admin/credentials/status',{cache:'no-store',headers:{Authorization:'Bearer '+getToken()}});
     const data=await result.json();
     const ready=result.ok && data.write_enabled===true;
     $('v27save').disabled=!ready;
     $('v27writeReady').textContent=ready?'加密保存通道已启用':'仅查看模式：需在 Cloudflare 配置独立的管理 API 令牌才可在线保存。';
   }catch{
     $('v27writeReady').textContent='未能验证在线保存权限。可以继续使用 Cloudflare 后台。';
   }
 }
 $('v27save').addEventListener('click',async()=>{
   const id=$('v27id').value.trim(),confirm=$('v27confirm').value.trim(),key=$('v27field').value;
   let value=$('v27keyvalue').value;
   if(!id||id!==confirm){$('v27message').textContent='两次账户 ID 不一致';return;}
   if(value===''){ $('v27message').textContent='新值不能留空';return;}
   if(['enabled','use_billing_as_shipping','whop_embed_test_enabled'].includes(key)){
     if(value!=='true'&&value!=='false'){$('v27message').textContent='布尔值只能是 true 或 false';return;}
     value=value==='true';
   }
   if(!window.confirm('确定修改 '+id+' 的 '+key+'？这会更新 Cloudflare 加密 Secret。'))return;
   $('v27save').disabled=true;
   $('v27message').textContent='保存中…';
   try{
     const response=await fetch('/admin/credentials/upsert',{
       method:'POST',headers:{Authorization:'Bearer '+getToken(),'Content-Type':'application/json'},
       cache:'no-store',body:JSON.stringify({kind:$('v27kind').value,id,confirm,patch:{[key]:value}})
     });
     const data=await response.json();
     $('v27message').textContent=response.ok?'保存请求成功。请重新测试对应店铺连接。':(data.error||'保存失败');
   }catch{
     $('v27message').textContent='网络异常，无法确认是否保存，请先在 Cloudflare 后台核查，勿反复提交。';
   }finally{
     $('v27keyvalue').value='';
     $('v27confirm').value='';
     await checkWrite();
   }
 });
 if(loginSection) new MutationObserver(()=>{if(!$('accounts').hidden)checkWrite();}).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
 if(!$('accounts').hidden)checkWrite();
})();
</script>`;
export function enhanceAdminHtml(html) {
  // Callbacks avoid JS String.replace interpreting $&, $' and $$ in embedded scripts.
  return html.replace('</head>',()=>EXTRA_CSS+'</head>')
    .replace('</body>',()=>EXTRA_JS+'</body>');
}
