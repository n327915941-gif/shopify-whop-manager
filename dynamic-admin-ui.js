// Independent dashboard UI for the Shopify intent -> Whop checkout read-only preflight.
// It reads the same sessionStorage auth already used by the manager.
export const DYNAMIC_CHECKOUT_ADMIN_UI = String.raw`<script id="dynamic-checkout-preflight-ui">
(() => {
  'use strict';
  const lab=document.getElementById('v100sandboxLab');
  const stores=document.getElementById('v100store');
  if(!lab||!stores)return;
  const panel=document.createElement('details');
  panel.style.cssText='padding:12px;margin:12px 0;border:1px solid #dae3ed;border-radius:9px;background:#f9fbff';
  const summary=document.createElement('summary');
  summary.textContent='动态 Shopify → Whop 结账预检（不付款）';
  const hint=document.createElement('p');
  hint.textContent='先在 Shopify Checkout 计算最终金额并生成 ci_ 意图，再在此验证 Sandbox 动态收款配置。';
  const input=document.createElement('input');
  input.placeholder='ci_...';input.setAttribute('aria-label','Shopify checkout intent');
  input.style.cssText='width:min(100%,400px);margin:4px';
  const button=document.createElement('button');
  button.type='button';button.textContent='检查结账配置';
  const result=document.createElement('pre');
  result.setAttribute('role','status');
  result.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px';
  panel.append(summary,hint,input,button,result);
  result.style.cssText+=';display:block;min-height:24px;padding:8px 0;color:#1d4f78';
  lab.append(panel);
  const scopesPanel=document.createElement('div');
  scopesPanel.style.cssText='margin:10px 0;padding:10px;border-top:1px solid #dce3ed';
  const scopeButton=document.createElement('button');
  scopeButton.type='button';
  scopeButton.textContent='检查 Shopify 实际授权权限';
  const scopeStatus=document.createElement('p');
  scopeStatus.setAttribute('role','status');
  scopeStatus.style.cssText='font-size:12px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere';
  scopesPanel.append(scopeButton,scopeStatus);
  panel.append(scopesPanel);
  scopeButton.addEventListener('click',async()=>{
    if(!stores.value){scopeStatus.textContent='请先选择店铺。';return;}
    scopeButton.disabled=true;scopeStatus.textContent='正在查询 Shopify 已授权权限…';
    try{
      const token=sessionStorage.getItem('shopify-whop-admin-session')||'';
      const response=await fetch('/admin/shopify-scope-diagnostic',{
        method:'POST',cache:'no-store',headers:{
          Authorization:'Bearer '+token,'Content-Type':'application/json'
        },body:JSON.stringify({store_id:stores.value})
      });
      const data=await response.json();
      if(response.ok&&data.ok){
        scopeStatus.textContent=data.missing_scopes.length?
          '未获批权限：'+data.missing_scopes.join(', ')+
          '\n请在 Shopify 审批更新后的 App 权限，再重新计算报价。':
          '必要权限均已获批。若仍无法核价，需继续检查 draftOrderCalculate 的具体 API 错误。';
      }else{
        scopeStatus.textContent='检查失败：'+String(data.reason||data.error||response.status);
      }
    }catch{scopeStatus.textContent='网络错误，无法检查权限。';}
    finally{scopeButton.disabled=false;}
  });
  button.addEventListener('click',async()=>{
    if(!/^ci_[a-f0-9]{56}$/.test(input.value.trim())||!stores.value){
      result.textContent='请选择 Sandbox 店铺并填写有效的 ci_ 意图。';return;
    }
    button.disabled=true;result.textContent='正在从 Shopify 核对意图，请勿重复点击…';
    try{
      const token=sessionStorage.getItem('shopify-whop-admin-session')||'';
      const controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),20000);
      let response;
      try{response=await fetch('/admin/dynamic-checkout-preflight',{
        method:'POST',cache:'no-store',signal:controller.signal,headers:{
          Authorization:'Bearer '+token,'Content-Type':'application/json'
        },body:JSON.stringify({store_id:stores.value,intent_id:input.value.trim()})
      });}finally{clearTimeout(timeout);}
      const data=await response.json().catch(()=>({reason:'非 JSON 响应，请检查 Worker 部署'}));
      result.textContent=response.ok&&data.ok?
        'Shopify 已验证：$'+(data.amount_cents/100).toFixed(2)+' '+
        data.currency+'；商品行数 '+data.items+
        '；Whop 配置可预览，尚未创建也未付款。':
        '预检未通过：'+String(data.reason||data.error||response.status);
    }catch(error){
      result.textContent=error?.name==='AbortError'?'预检超时（20 秒），请检查 Shopify API 连接。':
        '网络异常：'+String(error?.message||'无法确认预检状态');
    }finally{button.disabled=false;}
  });
})();
</script>`;
