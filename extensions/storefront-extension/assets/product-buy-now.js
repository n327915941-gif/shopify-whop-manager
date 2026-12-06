/* Direct product purchase: independent of the existing cart Checkout handler. */
(function(){
  'use strict';
  if(window.__managedProductBuyNow)return;
  window.__managedProductBuyNow=true;
  const MANAGER='[data-storefront-manager]';
  const NATIVE='.shopify-payment-button,shopify-accelerated-checkout,.shopify-payment-button__button,.dynamic-checkout,[data-testid="accelerated-checkout"]';
  const SCOPE='product-form,product-form-component,.product-form,[data-product-form],buy-buttons-component,.product__info-container,product-info,product-information';
  const EXCLUDED='cart-drawer,cart-drawer-component,[data-cart-drawer],.cart-drawer,quick-add-modal,quick-view-modal,dialog';
  const BUTTON='[data-managed-product-buy-now]';
  let navigating=false,scheduled=false,observer;
  function validForm(form){
    if(!(form instanceof HTMLFormElement))return false;
    try{const url=new URL(form.action,location.href);
      return url.origin===location.origin&&/\/cart\/add(?:\.js)?\/?$/.test(url.pathname)&&!form.closest(EXCLUDED);
    }catch{return false;}
  }
  function formFor(el){
    if(!el||el.closest(EXCLUDED))return null;
    const direct=el.form||el.closest('form');
    if(validForm(direct))return direct;
    // Accelerated checkout may wrap a button associated with an external form.
    const associated=[...new Set(Array.from(el.querySelectorAll?.('button[form],input[form]')||[],control=>control.form).filter(validForm))];
    if(associated.length===1)return associated[0];
    if(associated.length>1)return null;
    for(let scope=el.closest(SCOPE);scope;scope=scope.parentElement?.closest(SCOPE)){
      const forms=[...scope.querySelectorAll('form')].filter(validForm);
      if(forms.length===1)return forms[0];
      if(forms.length>1)return null;
    }
    return null;
  }
  const isTextButton=el=>/^(buy it now|buy now)$/i.test(String(el.textContent||el.value||'').trim().replace(/\s+/g,' '));
  function nativeControl(el){
    if(!el?.closest||el.closest(BUTTON)||el.closest(EXCLUDED))return null;
    const button=el.closest('button,input[type="submit"],a');
    const native=el.closest(NATIVE)||(button&&isTextButton(button)?button:null);
    if(!native)return null;
    let outer=native;
    for(let parent=outer.parentElement?.closest(NATIVE);parent;parent=parent.parentElement?.closest(NATIVE))outer=parent;
    return outer;
  }
  function purchaseFor(event){
    const path=typeof event.composedPath==='function'?event.composedPath():[event.target];
    for(const node of path){
      const source=nativeControl(node);
      if(source)return {source,form:formFor(node)||formFor(source)};
    }
    return null;
  }
  function selection(form){
    if(!validForm(form))throw Error('Select a product first.');
    if(!form.checkValidity()){form.reportValidity();throw Error('Complete the required product options.');}
    const data=new FormData(form),ids=data.getAll('id'),quantities=data.getAll('quantity');
    if(ids.length!==1||!/^\d{1,20}$/.test(String(ids[0]||''))||quantities.length>1)throw Error('Select an available product option.');
    const quantity=quantities.length?Number(quantities[0]):1;
    if(!Number.isSafeInteger(quantity)||quantity<1||quantity>99)throw Error('Choose a quantity from 1 to 99.');
    if([...data].some(([key,value])=>(key==='selling_plan'||key.startsWith('properties['))&&String(value||'').trim()))
      throw Error('This product option requires the regular Add to cart process.');
    const add=form.querySelector('button[name="add"],input[name="add"],button[type="submit"]:not([name="checkout"])');
    if(add?.disabled||add?.getAttribute('aria-disabled')==='true')throw Error('This product option is unavailable.');
    const currency=String(window.Shopify?.currency?.active||'USD').toUpperCase();
    if(currency!=='USD')throw Error('This checkout currently supports USD only.');
    return {currency,items:[{variant_id:String(ids[0]),quantity}]};
  }
  function ready(){
    const config=window.StorefrontManager;
    return config?.connection==='verified'&&config.checkoutPreviewReady===true&&
      config.merchantPreviewReady!==true&&['production','sandbox'].includes(config.checkoutEnvironment);
  }
  async function awaitReady(){
    if(ready())return true;
    return await new Promise(resolve=>{
      let timer;
      const finish=value=>{clearTimeout(timer);document.removeEventListener('storefront-manager:ready',changed);resolve(value);};
      const changed=()=>finish(ready());
      document.addEventListener('storefront-manager:ready',changed);
      timer=setTimeout(()=>finish(ready()),11000);
      if(['failed','verified'].includes(window.StorefrontManager?.connection))finish(ready());
    });
  }
  function notice(text){
    let el=document.querySelector('#managed-product-buy-now-notice');
    if(!el){el=document.createElement('div');el.id='managed-product-buy-now-notice';el.setAttribute('role','alert');
      el.style.cssText='position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:99999;background:white;color:#222;border:1px solid #d0d5dc;border-radius:8px;box-shadow:0 4px 20px #0002;padding:15px;max-width:90vw;width:440px';document.body.append(el);}
    el.textContent=text;
  }
  async function go(form,button){
    if(navigating)return;
    navigating=true;if(button)button.setAttribute('aria-busy','true');
    try{
      const payload=selection(form);
      if(!await awaitReady())throw Error('Checkout is currently unavailable. Your shopping cart has not changed.');
      if(JSON.stringify(selection(form))!==JSON.stringify(payload))throw Error('Product options changed. Please select Buy it now again.');
      const bytes=new TextEncoder().encode(JSON.stringify(payload));
      let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);
      window.location.assign('/a/checkouts/proxy/checkout?buy_now=1&data='+encodeURIComponent(btoa(binary)));
    }catch(error){
      navigating=false;if(button)button.removeAttribute('aria-busy');
      notice(String(error?.message||'Checkout unavailable. No payment has been taken.'));
    }
  }
  function mount(){
    if(!document.querySelector(MANAGER))return;
    for(const b of document.querySelectorAll(BUTTON)){
      if(!b.__source?.isConnected||!b.__form?.isConnected)b.remove();
    }
    const seen=new Set();
    for(const el of document.querySelectorAll(NATIVE+',button,input[type="submit"],a')){
      const source=nativeControl(el);
      if(!source||seen.has(source))continue;seen.add(source);
      const form=formFor(source);
      if(!form)continue;
      if(source.nextElementSibling?.matches(BUTTON)&&source.nextElementSibling.__form===form)continue;
      const b=document.createElement('button');b.type='button';
      b.setAttribute('data-managed-product-buy-now','1.0.0');b.textContent='Buy it now';
      b.style.cssText='display:block;width:100%;min-height:44px;padding:12px 16px;background:var(--color-button-background,#454545);color:var(--color-button-text,#fff);border:1px solid transparent;border-radius:var(--style-border-radius-buttons-primary,0px);font:inherit;text-align:center;cursor:pointer;margin:0';
      b.__source=source;b.__form=form;
      source.after(b);source.style.setProperty('display','none','important');
      source.setAttribute('data-managed-native-buy-now','true');
      b.addEventListener('click',event=>{event.preventDefault();event.stopImmediatePropagation();void go(form,b);});
    }
  }
  function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;mount();});}
  function init(){
    if(!document.querySelector(MANAGER)||observer)return;
    document.addEventListener('click',event=>{
      const purchase=purchaseFor(event);
      if(!purchase)return;
      event.preventDefault();event.stopImmediatePropagation();
      if(!purchase.form){notice('Select an available product option before checking out.');return;}
      void go(purchase.form,null);
    },true);
    document.addEventListener('submit',event=>{
      if(!nativeControl(event.submitter)||!validForm(event.target))return;
      event.preventDefault();event.stopImmediatePropagation();void go(event.target,null);
    },true);
    mount();observer=new MutationObserver(schedule);observer.observe(document.documentElement,{childList:true,subtree:true});
    document.addEventListener('shopify:section:load',schedule);
    document.addEventListener('storefront-manager:ready',schedule);
    window.addEventListener('pageshow',event=>{if(event.persisted){navigating=false;for(const b of document.querySelectorAll(BUTTON))b.removeAttribute('aria-busy');schedule();}});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
