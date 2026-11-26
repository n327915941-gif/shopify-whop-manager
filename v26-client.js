// Runs only on verified Shopify App Proxy checkout pages. No card data collection.
export const V26_CLIENT_SCRIPT = String.raw`<script>
(() => {
  'use strict';
  const q = s => document.querySelector(s);
  const val = s => (q(s)?.value || '').trim();
  const payment = q('.payment-slot');
  const shipping = q('#v26-shipping');
  const discountInput = q('input[placeholder="Discount code"]');
  const apply = q('#v26-apply');
  if (!shipping || !discountInput || !apply) return;
  const status = document.createElement('p');
  status.style.cssText = 'font-size:12px;color:#666;margin:8px 0';
  shipping.after(status);
  const calculate=document.createElement('button');
  calculate.type='button';
  calculate.id='v27-calculate-shipping';
  calculate.textContent='Calculate shipping';
  calculate.setAttribute('aria-label','Calculate shipping options for the entered address');
  calculate.style.cssText='margin:10px 0;padding:12px 16px;background:#155a91;border-radius:6px;color:white;font-weight:600;cursor:pointer';
  status.before(calculate);
  const zipHint=document.createElement('p');
  zipHint.id='v27-zip-hint';
  zipHint.style.cssText='font-size:12px;color:#64748b;margin:6px 0';
  q('input[placeholder="ZIP code"]')?.closest('label')?.after(zipHint);
  const discountStatus=document.createElement('p');
  discountStatus.style.cssText='font-size:12px;color:#666;margin:8px 0';
  q('.discount')?.after(discountStatus);
  const methods = new Map();
  let shippingHandles = [];
  let busy = false;
  let pendingQuote = false;
  let lastQuote = null;
  let quoteSequence = 0;
  let whopNode = null;
  let whopLoader = null;
  const originalEmbed = q('.embed')?.innerHTML || '';
  const money = cents => '$' + (cents / 100).toFixed(2);
  const fieldData = () => ({
    email:val('input[placeholder="Email"]'),
    firstName:val('input[placeholder="First name"]'),
    lastName:val('input[placeholder="Last name"]'),
    address1:val('input[placeholder="Address"]'),
    address2:val('input[placeholder="Apartment, suite, etc."]'),
    city:val('input[placeholder="City"]'),
    provinceCode:val('select[aria-label="State"]'),
    zip:val('input[placeholder="ZIP code"]'),
    phone:val('input[placeholder="+1"]')
  });
  function complete(f) {
    return f.email.includes('@') && f.lastName && f.address1 && f.city && f.provinceCode && f.zip.length >= 3;
  }
  function showShipping(groups) {
    shipping.replaceChildren();
    if (!groups.length) {
      shipping.textContent = 'No delivery methods returned for this address.';
      return;
    }
    for (const group of groups) {
      const wrapper = document.createElement('div');
      wrapper.style.marginBottom = '8px';
      const h = document.createElement('div');
      h.textContent = groups.length > 1 ? 'Shipment ' + (group.group_index + 1) : 'Select shipping method';
      h.style.cssText = 'font-weight:600;margin-bottom:9px';
      wrapper.append(h);
      for (const option of group.options) {
        const label = document.createElement('label');
        label.style.cssText = 'display:flex;gap:10px;align-items:center;padding:10px 0;cursor:pointer';
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'v26-shipping-' + group.group_index;
        radio.value = option.handle;
        radio.checked = group.selected_handle === option.handle;
        radio.addEventListener('change', () => {
          invalidateQuote();
          methods.set(group.group_index, option.handle);
          const ordered = groups.map(g => methods.get(g.group_index) || '');
          if (ordered.every(Boolean)) {
            shippingHandles = ordered;
            quote();
          }
        });
        const name = document.createElement('span');
        name.textContent = option.title;
        name.style.flex = '1';
        const price = document.createElement('span');
        price.textContent = money(option.price_cents);
        label.append(radio,name,price);
        wrapper.append(label);
      }
      shipping.append(wrapper);
    }
  }
  function clearWhop() {
    if (!whopNode) return;
    whopNode.remove();
    q('.v40-elements-test-status')?.remove();
    whopNode = null;
    if (whopLoader) {whopLoader.remove();whopLoader = null;}
    const target = q('.embed');
    if (target) {target.innerHTML = originalEmbed;target.style.height = '';}
    if (payment) for (const selector of ['.payment-choice','.secondary-choice']) {
      const el = payment.querySelector(selector);
      if (el) el.hidden = false;
    }
    const express=q('.express');
    if (express) express.hidden = false;
    const pay=q('.pay');
    if (pay) pay.hidden = false; // Remains disabled (not a real payment button).
  }
  function mountWhop(data) {
    const plan=String(data.whop_test_plan_id||'');
    if (!data.ready || data.total_estimated || !/^plan_[A-Za-z0-9]+$/.test(plan)) return;
    clearWhop();
    const target=q('.embed');
    if (!target) return;
    // V35 trial requires BOTH the verified backend switch and a signed reference.
    // The previous legacy loader remains the default when either is missing.
    const reference=String(data.checkout_reference||'');
    const elementsRequested=data.whop_elements_metadata_test_requested===true;
    const elementsTrial=data.whop_elements_metadata_test_enabled===true &&
      /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(reference) &&
      reference.length<6000;
    if(elementsRequested && !elementsTrial){
      status.textContent='Whop Elements metadata test blocked: signed Shopify quote unavailable or invalid. Recalculate quote; no fallback payment checkout was loaded.';
      return;
    }
    const node=document.createElement('div');
    node.className=elementsTrial?'whop-elements-mount':'whop-checkout-embed';
    if(!elementsTrial) {
      node.setAttribute('data-whop-checkout-plan-id',plan);
      node.setAttribute('data-whop-checkout-theme','light');
      node.setAttribute('data-whop-checkout-prefill-email',fieldData().email);
      node.setAttribute('data-whop-checkout-prefill-name',
        [fieldData().firstName,fieldData().lastName].filter(Boolean).join(' '));
    }
    node.style.cssText='width:100%;min-height:410px';
    target.replaceChildren(node);
    target.style.height='auto';
    whopNode=node;
    if (payment) for (const selector of ['.payment-choice','.secondary-choice']) {
      const el=payment.querySelector(selector);
      if (el) el.hidden=true;
    }
    const express=q('.express');
    if (express) express.hidden=true;
    const pay=q('.pay');
    if (pay) pay.hidden=true;
    status.textContent='WHOP LIVE TEST: payment may charge real money. No Shopify order is created by this test.';
    if(elementsTrial) {
      const trialStatus=document.createElement('p');
      trialStatus.className='v40-elements-test-status';
      trialStatus.setAttribute('role','status');
      trialStatus.style.cssText='font-size:12px;color:#825012;line-height:1.5;margin:8px 0';
      trialStatus.textContent='Whop Elements metadata trial: loading official checkout. A real payment may be charged, but Shopify order sync is NOT active.';
      node.before(trialStatus);
      const script=document.createElement('script');
      script.src='https://cdn.whop.com/elements/amber/elements.js';
      script.setAttribute('data-whop-elements','');
      script.async=true;
      script.onerror=()=>{
        if(whopNode===node)trialStatus.textContent='Whop Elements failed to load. Check blocked scripts, browser console and CSP.';
      };
      script.onload=()=>{
        if(whopNode!==node)return;
        try {
          const factory=window.WhopElements;
          if(typeof factory!=='function')throw Error('WhopElements unavailable');
          // Official non-React API: checkout.create(options).create('checkout').mount(target).
          const checkout=factory().checkout.create({
            plan,
            metadata:{shopify_checkout_reference:reference}
          });
          checkout.create('checkout').mount(node);
          trialStatus.textContent='Whop Elements mounted with signed Shopify reference. Payment metadata echo and Shopify order creation remain UNVERIFIED.';
        } catch {
          trialStatus.textContent='Whop Elements could not mount. Check compatible SDK version and browser logs.';
        }
      };
      document.head.append(script);
      whopLoader=script;
      return;
    }
    const script=document.createElement('script');
    script.src='https://js.whop.com/static/checkout/loader.js';
    script.async=true;
    script.defer=true;
    document.head.append(script);
    whopLoader=script;
  }
  function invalidateQuote() {
    quoteSequence++;
    clearWhop();
    if (payment) payment.setAttribute('data-quote-verified','false');
    status.textContent='Details changed. Recalculate shipping and discount before payment.';
  }
  function renderQuote(data) {
    lastQuote = data;
    if (!data.shipping_groups) return;
    for (const group of data.shipping_groups) {
      if (group.selected_handle) methods.set(group.group_index, group.selected_handle);
    }
    showShipping(data.shipping_groups);
    const rows = [...document.querySelectorAll('.totalrow')];
    const shipRow = rows.find(r => r.textContent.trim().startsWith('Shipping'));
    const taxRow = rows.find(r => r.textContent.trim().startsWith('Estimated taxes'));
    if (shipRow) shipRow.lastElementChild.textContent =
      data.shipping_cents === null ? 'Select a method' : money(data.shipping_cents);
    if (taxRow) taxRow.lastElementChild.textContent = 'Calculated by Shopify';
    const total = q('.grand span:last-child');
    if (total && Number.isSafeInteger(data.total_cents)) total.textContent = 'USD ' + money(data.total_cents) + (data.total_estimated ? ' (estimated)' : '');
    if (data.discount?.status === 'applied') discountStatus.textContent = 'Discount code ' + data.discount.code + ' applied by Shopify.';
    else if (data.discount?.status === 'invalid_or_inapplicable') discountStatus.textContent = 'Discount code not valid for this cart.';
    else discountStatus.textContent = '';
    status.textContent = data.total_estimated ? 'Shopify total is estimated. Payment unavailable.' : 'Shipping quote from Shopify. Payment remains disabled.';
    if (payment) payment.setAttribute('data-quote-verified',data.ready ? 'true' : 'false');
    if (data.whop_test_plan_id) mountWhop(data);
    else if (data.whop_test_reason) status.textContent = 'Whop test payment unavailable: ' + data.whop_test_reason;

  }
  async function quote() {
    if (busy) {pendingQuote=true;return;}
    const f = fieldData();
    if (!complete(f)) {
      status.textContent = 'Enter email, shipping address, city, state and ZIP to calculate shipping.';
      return;
    }
    busy = true;
    const requestSequence=++quoteSequence;
    status.textContent = 'Checking shipping and discount with Shopify...';
    apply.disabled = true;
    try {
      const body = {...f,shippingHandles,discountCode:discountInput.value.trim()};
      const response = await fetch(window.location.pathname + window.location.search,{
        method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify(body)
      });
      const data = await response.json();
      if (requestSequence !== quoteSequence) return; // Avoid outdated payment plans.
      if (!response.ok) {
        status.textContent = data.reason || data.error || 'Unable to calculate shipping.';
        return;
      }
      renderQuote(data);
    } catch {
      status.textContent = 'Unable to reach the Shopify delivery quote service.';
    } finally {
      busy = false;
      apply.disabled = false;
      if(pendingQuote){pendingQuote=false;quote();}
    }
  }
  calculate.addEventListener('click',()=>{invalidateQuote();quote();});
  let zipTimer=null;
  let zipLast='';
  const zipInput=q('input[placeholder="ZIP code"]');
  async function lookUpZip() {
    const zip=zipInput?.value.trim();
    if(!/^\d{5}$/.test(zip||'')||zip===zipLast) return;
    zipLast=zip;
    zipHint.textContent='Looking up city and state from ZIP…';
    try {
      const response=await fetch('/a/checkouts/proxy/zip?zip='+encodeURIComponent(zip),{cache:'no-store',credentials:'same-origin'});
      if(!response.ok)throw Error('ZIP not found');
      const data=await response.json();
      if(zipInput.value.trim()!==zip)return;
      if(data.city && data.state){
        const city=q('input[placeholder="City"]'),state=q('select[aria-label="State"]');
        if(city && (!city.value.trim() || city.dataset.v27Autofilled==='true')){
          city.value=data.city;
          city.dataset.v27Autofilled='true';
        }
        if(state && [...state.options].some(o=>o.value===data.state))
          state.value=data.state;
        zipHint.textContent='ZIP matched: '+data.city+', '+data.state+' (verify street address manually)';
        invalidateQuote();
        quote();
      }
    }catch{zipHint.textContent='ZIP lookup unavailable; enter city/state manually.';}
  }
  if(zipInput){
    zipInput.addEventListener('input',()=>{
      clearTimeout(zipTimer);
      zipLast='';
      zipTimer=setTimeout(lookUpZip,380);
    });
    zipInput.addEventListener('blur',lookUpZip);
  }
  apply.addEventListener('click', () => {invalidateQuote();shippingHandles=[];methods.clear();quote();});
  for (const selector of ['input[placeholder="ZIP code"]','select[aria-label="State"]']) {
    q(selector)?.addEventListener('change',() => {invalidateQuote();shippingHandles=[];methods.clear();quote();});
  }
  for (const input of document.querySelectorAll('.left input, .left select')) {
    if (input.closest('.payment-slot')) continue;
    input.addEventListener('input',invalidateQuote);
  }
  if (complete(fieldData())) quote();
})();
</script>`;