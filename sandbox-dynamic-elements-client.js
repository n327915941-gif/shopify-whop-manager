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
  let current=null,mounted=false,readinessGeneration=0;
  const clear=()=>{
    readinessGeneration++;
    current=null;mounted=false;btn.disabled=false;btn.style.display='none';
    const active=embed.querySelector('#shopify-cart-dynamic-whop-elements');
    if(active)embed.replaceChildren();
    embed.style.display='';
    notice.textContent='Shopify details changed. Reverify final price and checkout intent.';
  };
  window.addEventListener('shopify-dynamic-quote-invalidated',clear);
  window.addEventListener('shopify-dynamic-intent-ready',async event=>{
    const d=event.detail||{};
    clear();
    if(d.state==='quoted'){
      // New buyer details produce a new ci_. Create only its own one-time
      // Sandbox Plan using the fresh server-issued signed quote proof.
      // This never charges and never retries an ambiguous claim.
      const valid=/^ci_[a-f0-9]{56}$/.test(d.intent_id||'')&&
        Number.isSafeInteger(d.amount_cents)&&d.amount_cents>0&&
        d.currency==='USD'&&typeof d.quote_proof==='string'&&
        /^\\d{10,12}\\.[a-f0-9]{64}$/.test(d.quote_proof);
      if(!valid){
        notice.textContent='Shopify quote proof is unavailable. Cannot safely create this cart Plan.';
        return;
      }
      const generation=readinessGeneration;
      notice.textContent='Creating the exact 
      // Never trust browser event data as payment authorization.
      // Re-read the Shopify ledger and Whop Plan using signed App Proxy.
      embed.replaceChildren();
      embed.style.display='none';
      const generation=readinessGeneration;
      const identityValid=/^ci_[a-f0-9]{56}$/.test(d.intent_id||'')&&
        /^plan_[A-Za-z0-9]+$/.test(d.sandbox_variant_id||'')&&
        Number.isSafeInteger(d.amount_cents)&&d.amount_cents>0&&
        d.variant_amount_cents===d.amount_cents&&d.currency==='USD';
      if(!identityValid||!d.buyer||!Array.isArray(d.shippingHandles)){
        notice.textContent='Saved Sandbox Plan cannot be matched to current checkout. Do not pay or recreate.';
        return;
      }
      notice.textContent='Checking this exact Shopify cart, buyer, shipping choice and Whop Sandbox Plan…';
      try{
        const url=new URL(location.href);
        url.pathname='/a/checkouts/proxy/sandbox-variant-ready';
        const response=await fetch(url.pathname+url.search,{
          method:'POST',cache:'no-store',credentials:'same-origin',
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({intent_id:d.intent_id,
            quote_proof:d.quote_proof||'',
            buyer:{...d.buyer,shippingHandles:d.shippingHandles}})
        });
        const result=await response.json();
        if(generation!==readinessGeneration)return;
        if(!response.ok||result.ok!==true||result.sandbox!==true||
           result.plan_id!==d.sandbox_variant_id||
           result.amount_cents!==d.amount_cents||result.currency!=='USD'){
          notice.textContent='Sandbox payment unavailable: '+
            String(result.reason||result.error||response.status)+
            '. No payment attempted; do not reuse a Plan from a different ci_.';
          return;
        }
        current={intent:result.intent_id,plan:result.plan_id,
          checkout:null,amount:result.amount_cents};
        embed.style.display='';
        btn.style.display='block';
        btn.textContent='Load $'+(result.amount_cents/100).toFixed(2)+
          ' Whop Sandbox checkout (test only)';
        notice.textContent='Shopify cart, buyer and $'+
          (result.amount_cents/100).toFixed(2)+
          ' USD Whop Sandbox Plan verified. You may load the official test payment form. Shopify order creation is disabled.';
      }catch{
        if(generation===readinessGeneration)
          notice.textContent='Unable to independently verify Sandbox Plan. No payment attempted.';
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
          url.pathname=d.checkout?
            '/a/checkouts/proxy/dynamic-sandbox-receipt':
            '/a/checkouts/proxy/sandbox-variant-receipt';
          const response=await fetch(url.pathname+url.search,{
            method:'POST',cache:'no-store',credentials:'same-origin',
            headers:{'Content-Type':'application/json'},
            body:JSON.stringify({intent_id:d.intent,payment_id:paymentId})
          });
          const detail=await response.json();
          if(response.ok&&detail.ok===true&&
             (detail.verified===true||detail.receipt_recorded===true||
              detail.reused===true)){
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
        ' Whop Sandbox Plan for this Shopify checkout (no payment)…';
      try{
        const url=new URL(location.href);
        url.pathname='/a/checkouts/proxy/sandbox-variant-ensure';
        const response=await fetch(url.pathname+url.search,{
          method:'POST',cache:'no-store',credentials:'same-origin',
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({intent_id:d.intent_id,
            quote_proof:d.quote_proof})
        });
        const result=await response.json();
        if(generation!==readinessGeneration)return;
        if(!response.ok||result.ok!==true||
           result.intent_id!==d.intent_id||
           !/^plan_[A-Za-z0-9]+$/.test(result.variant_id||'')||
           result.amount_cents!==d.amount_cents){
          notice.textContent='Sandbox Plan creation not confirmed: '+
            String(result.reason||result.error||response.status)+
            '. Do not retry this ci_ if the result is uncertain.';
          return;
        }
        // Only server persistence + separate buyer readback can enable
        // the actual card checkout. No payment occurs in this transition.
        window.dispatchEvent(new CustomEvent('shopify-dynamic-intent-ready',{
          detail:{...d,state:'variant_created',
            sandbox_variant_id:result.variant_id,
            variant_amount_cents:result.amount_cents}
        }));
      }catch{
        if(generation===readinessGeneration)
          notice.textContent='Plan creation outcome is uncertain. Do not repeat this ci_; check /manager.';
      }
      return;
    }
    if(d.state==='variant_created'){
      // Never trust browser event data as payment authorization.
      // Re-read the Shopify ledger and Whop Plan using signed App Proxy.
      embed.replaceChildren();
      embed.style.display='none';
      const generation=readinessGeneration;
      const identityValid=/^ci_[a-f0-9]{56}$/.test(d.intent_id||'')&&
        /^plan_[A-Za-z0-9]+$/.test(d.sandbox_variant_id||'')&&
        Number.isSafeInteger(d.amount_cents)&&d.amount_cents>0&&
        d.variant_amount_cents===d.amount_cents&&d.currency==='USD';
      if(!identityValid||!d.buyer||!Array.isArray(d.shippingHandles)){
        notice.textContent='Saved Sandbox Plan cannot be matched to current checkout. Do not pay or recreate.';
        return;
      }
      notice.textContent='Checking this exact Shopify cart, buyer, shipping choice and Whop Sandbox Plan…';
      try{
        const url=new URL(location.href);
        url.pathname='/a/checkouts/proxy/sandbox-variant-ready';
        const response=await fetch(url.pathname+url.search,{
          method:'POST',cache:'no-store',credentials:'same-origin',
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({intent_id:d.intent_id,
            quote_proof:d.quote_proof||'',
            buyer:{...d.buyer,shippingHandles:d.shippingHandles}})
        });
        const result=await response.json();
        if(generation!==readinessGeneration)return;
        if(!response.ok||result.ok!==true||result.sandbox!==true||
           result.plan_id!==d.sandbox_variant_id||
           result.amount_cents!==d.amount_cents||result.currency!=='USD'){
          notice.textContent='Sandbox payment unavailable: '+
            String(result.reason||result.error||response.status)+
            '. No payment attempted; do not reuse a Plan from a different ci_.';
          return;
        }
        current={intent:result.intent_id,plan:result.plan_id,
          checkout:null,amount:result.amount_cents};
        embed.style.display='';
        btn.style.display='block';
        btn.textContent='Load $'+(result.amount_cents/100).toFixed(2)+
          ' Whop Sandbox checkout (test only)';
        notice.textContent='Shopify cart, buyer and $'+
          (result.amount_cents/100).toFixed(2)+
          ' USD Whop Sandbox Plan verified. You may load the official test payment form. Shopify order creation is disabled.';
      }catch{
        if(generation===readinessGeneration)
          notice.textContent='Unable to independently verify Sandbox Plan. No payment attempted.';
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
          url.pathname=d.checkout?
            '/a/checkouts/proxy/dynamic-sandbox-receipt':
            '/a/checkouts/proxy/sandbox-variant-receipt';
          const response=await fetch(url.pathname+url.search,{
            method:'POST',cache:'no-store',credentials:'same-origin',
            headers:{'Content-Type':'application/json'},
            body:JSON.stringify({intent_id:d.intent,payment_id:paymentId})
          });
          const detail=await response.json();
          if(response.ok&&detail.ok===true&&
             (detail.verified===true||detail.receipt_recorded===true||
              detail.reused===true)){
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
