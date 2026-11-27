// Buyer-authorized, explicit Sandbox dynamic checkout mount. The original $1
// test plan is not payment for the Shopify cart. No automatic order creation.
export const DYNAMIC_SANDBOX_ELEMENTS_CLIENT = String.raw`<script id="sandbox-dynamic-cart-checkout">
(() => {
  'use strict';
  const payment=document.querySelector('.payment-slot');
  const embed=document.querySelector('.embed');
  if(!payment||!embed)return;
  const shell=document.createElement('section');
  shell.id='sandbox-dynamic-cart-control';
  shell.style.cssText='margin:16px 0;padding:13px;border:1px solid #c9dcea;background:#f4f9ff;border-radius:9px';
  const btn=document.createElement('button');
  btn.type='button';btn.textContent='Load Shopify cart Sandbox payment';
  btn.style.cssText='display:none;width:100%;border:0;border-radius:7px;background:#1b537c;color:white;padding:12px;cursor:pointer';
  const notice=document.createElement('div');
  notice.id='sandbox-dynamic-cart-status';
  notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');
  notice.style.cssText='font-size:12px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere';
  notice.textContent='The independent $1 Whop test is not payment for Shopify items.';
  shell.append(btn,notice);
  payment.insertBefore(shell,embed);
  let current=null,mounted=false;
  const clear=()=>{
    current=null;mounted=false;btn.disabled=false;btn.style.display='none';
    const active=embed.querySelector('#shopify-cart-dynamic-whop-elements');
    if(active)embed.replaceChildren();
    embed.style.display='';
    notice.textContent='Shopify details changed. Reverify final price and checkout intent.';
  };
  window.addEventListener('shopify-dynamic-quote-invalidated',clear);
  window.addEventListener('shopify-dynamic-intent-ready',event=>{
    const d=event.detail||{};
    clear();
    // New per-cart Plan flow is recognized without the deprecated ch_ ID.
    // Never mount a payment component until the receipt-to-intent contract is
    // completed and independently tested.
    if(d.state==='variant_created'){
      const valid=/^ci_[a-f0-9]{56}$/.test(d.intent_id||'')&&
        /^plan_[A-Za-z0-9]+$/.test(d.sandbox_variant_id||'')&&
        Number.isSafeInteger(d.amount_cents)&&d.amount_cents>0&&
        d.variant_amount_cents===d.amount_cents&&d.currency==='USD';
      if(valid){
        // Never display the old independent $1 test alongside this cart.
        embed.replaceChildren();
        embed.style.display='none';
        notice.textContent='Whop Sandbox Plan is saved for this Shopify cart: '+
          d.sandbox_variant_id+' (
       !/^plan_[A-Za-z0-9]+$/.test(d.sandbox_variant_id||'')||
       !/^ch_[A-Za-z0-9]+$/.test(d.checkout_id||'')||
       !Number.isSafeInteger(d.amount_cents)||d.amount_cents<=0||
       d.checkout_amount_cents!==d.amount_cents || d.currency!=='USD')return;
    current={intent:d.intent_id,plan:d.sandbox_variant_id,
      checkout:d.checkout_id,amount:d.amount_cents};
    btn.style.display='block';
    btn.textContent='Load $'+(d.amount_cents/100).toFixed(2)+' Sandbox payment (test only)';
    notice.textContent='Shopify-verified amount: $'+(d.amount_cents/100).toFixed(2)+
      ' USD. Whop configuration '+d.checkout_id+
      ' is associated with this cart. No Shopify paid order will be created.';
  });
  const library=()=>new Promise((resolve,reject)=>{
    if(typeof window.WhopElements==='function')return resolve();
    let script=document.querySelector('script[data-whop-elements-dynamic]');
    if(!script){
      script=document.createElement('script');
      script.src='https://cdn.whop.com/elements/amber/elements.js';
      script.setAttribute('data-whop-elements-dynamic','true');
      document.head.append(script);
    }
    script.addEventListener('load',()=>resolve(),{once:true});
    script.addEventListener('error',()=>reject(Error('Whop Elements SDK failed to load')),{once:true});
    setTimeout(()=>{
      if(typeof window.WhopElements==='function')resolve();
      else reject(Error('Whop Elements SDK did not initialize'));
    },15000);
  });
  btn.addEventListener('click',async()=>{
    if(!current||mounted)return;
    const d={...current};
    if(!confirm('Load a $'+(d.amount/100).toFixed(2)+
      ' USD Whop Sandbox checkout? Use Sandbox test methods ONLY. Successful payment will NOT create a Shopify order.'))return;
    mounted=true;btn.disabled=true;
    notice.textContent='Loading official Whop Sandbox Elements for this cart…';
    try{
      await library();
      if(current?.intent!==d.intent)throw Error('Checkout intent changed');
      // The initial fixed $1 Sandbox plan is removed from the view; never
      // leave two different payable checkouts visible at the same time.
      embed.removeAttribute('data-initial-sandbox-preview');
      embed.replaceChildren();
      embed.style.height='auto';
      const mount=document.createElement('div');
      mount.id='shopify-cart-dynamic-whop-elements';
      mount.style.cssText='width:100%;min-height:360px';
      embed.append(mount);
      let verifying=false;
      const onComplete=async result=>{
        if(result?.result!=='payment'||verifying)return;
        if(current?.intent!==d.intent){
          notice.textContent='Checkout changed after payment. Save the receipt and reconcile in /manager.';return;
        }
        const paymentId=String(result.paymentId||'');
        if(!/^pay_[A-Za-z0-9]{1,100}$/.test(paymentId)){
          notice.textContent='Whop returned an invalid payment ID. Do not retry blindly.';return;
        }
        verifying=true;
        notice.textContent='Sandbox payment receipt '+paymentId+' received. Checking amount and cart binding…';
        try{
          const url=new URL(location.href);
          url.pathname='/a/checkouts/proxy/dynamic-sandbox-receipt';
          const response=await fetch(url.pathname+url.search,{
            method:'POST',cache:'no-store',credentials:'same-origin',
            headers:{'Content-Type':'application/json'},
            body:JSON.stringify({intent_id:d.intent,payment_id:paymentId})
          });
          const detail=await response.json();
          if(response.ok&&detail.ok===true&&detail.verified===true){
            notice.textContent='Sandbox payment independently verified: '+paymentId+
              ' for $'+(detail.amount_cents/100).toFixed(2)+
              ' USD. Shopify order NOT created; automatic order sync remains disabled.';
          }else{
            notice.textContent='Receipt '+paymentId+' needs manual review ('+
              String(detail.reason||detail.error||response.status)+
              '). No Shopify order created; do not retry blindly.';
          }
        }catch{
          notice.textContent='Unable to verify payment receipt '+paymentId+
            '. Save it and check /manager. Do not retry payment.';
        }
      };
      const checkout=window.WhopElements({environment:'sandbox'}).checkout.create({
        plan:d.plan,onComplete
      });
      checkout.create('checkout').mount('#shopify-cart-dynamic-whop-elements');
      notice.textContent='Whop Sandbox Elements loaded for $'+(d.amount/100).toFixed(2)+
        ' USD; TEST payment only. Shopify order sync is disabled.';
    }catch(e){
      notice.textContent='Unable to load dynamic Sandbox checkout: '+String(e?.message||'unknown');
      mounted=false;btn.disabled=false;
    }
  });
})();
</script>`;
+(d.amount_cents/100).toFixed(2)+
          ' USD). Payment remains disabled until server-side receipt binding is verified.';
      }else{
        notice.textContent='Saved Sandbox Plan status could not be verified. Do not pay or retry Plan creation.';
      }
      return;
    }
    if(d.state!=='checkout_created'||!/^ci_[a-f0-9]{56}$/.test(d.intent_id||'')||
       !/^plan_[A-Za-z0-9]+$/.test(d.sandbox_variant_id||'')||
       !/^ch_[A-Za-z0-9]+$/.test(d.checkout_id||'')||
       !Number.isSafeInteger(d.amount_cents)||d.amount_cents<=0||
       d.checkout_amount_cents!==d.amount_cents || d.currency!=='USD')return;
    current={intent:d.intent_id,plan:d.sandbox_variant_id,
      checkout:d.checkout_id,amount:d.amount_cents};
    btn.style.display='block';
    btn.textContent='Load $'+(d.amount_cents/100).toFixed(2)+' Sandbox payment (test only)';
    notice.textContent='Shopify-verified amount: $'+(d.amount_cents/100).toFixed(2)+
      ' USD. Whop configuration '+d.checkout_id+
      ' is associated with this cart. No Shopify paid order will be created.';
  });
  const library=()=>new Promise((resolve,reject)=>{
    if(typeof window.WhopElements==='function')return resolve();
    let script=document.querySelector('script[data-whop-elements-dynamic]');
    if(!script){
      script=document.createElement('script');
      script.src='https://cdn.whop.com/elements/amber/elements.js';
      script.setAttribute('data-whop-elements-dynamic','true');
      document.head.append(script);
    }
    script.addEventListener('load',()=>resolve(),{once:true});
    script.addEventListener('error',()=>reject(Error('Whop Elements SDK failed to load')),{once:true});
    setTimeout(()=>{
      if(typeof window.WhopElements==='function')resolve();
      else reject(Error('Whop Elements SDK did not initialize'));
    },15000);
  });
  btn.addEventListener('click',async()=>{
    if(!current||mounted)return;
    const d={...current};
    if(!confirm('Load a $'+(d.amount/100).toFixed(2)+
      ' USD Whop Sandbox checkout? Use Sandbox test methods ONLY. Successful payment will NOT create a Shopify order.'))return;
    mounted=true;btn.disabled=true;
    notice.textContent='Loading official Whop Sandbox Elements for this cart…';
    try{
      await library();
      if(current?.intent!==d.intent)throw Error('Checkout intent changed');
      // The initial fixed $1 Sandbox plan is removed from the view; never
      // leave two different payable checkouts visible at the same time.
      embed.removeAttribute('data-initial-sandbox-preview');
      embed.replaceChildren();
      embed.style.height='auto';
      const mount=document.createElement('div');
      mount.id='shopify-cart-dynamic-whop-elements';
      mount.style.cssText='width:100%;min-height:360px';
      embed.append(mount);
      let verifying=false;
      const onComplete=async result=>{
        if(result?.result!=='payment'||verifying)return;
        if(current?.intent!==d.intent){
          notice.textContent='Checkout changed after payment. Save the receipt and reconcile in /manager.';return;
        }
        const paymentId=String(result.paymentId||'');
        if(!/^pay_[A-Za-z0-9]{1,100}$/.test(paymentId)){
          notice.textContent='Whop returned an invalid payment ID. Do not retry blindly.';return;
        }
        verifying=true;
        notice.textContent='Sandbox payment receipt '+paymentId+' received. Checking amount and cart binding…';
        try{
          const url=new URL(location.href);
          url.pathname='/a/checkouts/proxy/dynamic-sandbox-receipt';
          const response=await fetch(url.pathname+url.search,{
            method:'POST',cache:'no-store',credentials:'same-origin',
            headers:{'Content-Type':'application/json'},
            body:JSON.stringify({intent_id:d.intent,payment_id:paymentId})
          });
          const detail=await response.json();
          if(response.ok&&detail.ok===true&&detail.verified===true){
            notice.textContent='Sandbox payment independently verified: '+paymentId+
              ' for $'+(detail.amount_cents/100).toFixed(2)+
              ' USD. Shopify order NOT created; automatic order sync remains disabled.';
          }else{
            notice.textContent='Receipt '+paymentId+' needs manual review ('+
              String(detail.reason||detail.error||response.status)+
              '). No Shopify order created; do not retry blindly.';
          }
        }catch{
          notice.textContent='Unable to verify payment receipt '+paymentId+
            '. Save it and check /manager. Do not retry payment.';
        }
      };
      const checkout=window.WhopElements({environment:'sandbox'}).checkout.create({
        plan:d.plan,onComplete
      });
      checkout.create('checkout').mount('#shopify-cart-dynamic-whop-elements');
      notice.textContent='Whop Sandbox Elements loaded for $'+(d.amount/100).toFixed(2)+
        ' USD; TEST payment only. Shopify order sync is disabled.';
    }catch(e){
      notice.textContent='Unable to load dynamic Sandbox checkout: '+String(e?.message||'unknown');
      mounted=false;btn.disabled=false;
    }
  });
})();
</script>`;
