(function () {
  'use strict';
  const VERSION = '26.3.0';
  let previewInstalled = false;
  let redirecting = false;
  let sandboxReadiness = Promise.resolve(false);
  let sandboxReady = null;
  const checkoutButton = el => {
  if (!el || el.hasAttribute?.('data-native-checkout-fallback')) return false;
  if (el.name === 'checkout' || el.getAttribute?.('name') === 'checkout') return true;
  if (el instanceof HTMLAnchorElement && /^\/checkout(?:[?#]|$)/.test(el.getAttribute('href') || '')) return true;
  return /^(checkout|check out)$/i.test((el.textContent || el.value || '').replace(/\s+/g,' ').trim());
  };
  const CART_CONTAINERS = [
  'form[action*="/cart"]',
  'cart-drawer',
  'cart-drawer-component',
  '#CartDrawer',
  '#cart-drawer',
  '.cart-drawer',
  '[data-cart-drawer]',
  '[id*="cart-drawer"]',
  '[class*="cart-drawer"]'
  ].join(', ');
  const inCart = el =>
  /^\/cart(?:\/|$)/.test(location.pathname) ||
  !!el.closest(CART_CONTAINERS) || !!el.form?.closest(CART_CONTAINERS);
  let paymentObserver = null;
  const QUICK_PAY = [
  'shopify-accelerated-checkout-cart',
  '.additional-checkout-buttons',
  '.cart__dynamic-checkout-buttons',
  '.dynamic-checkout__content',
  '.accelerated-checkout',
  '.cart-drawer__accelerated-checkout',
  '.cart-drawer__dynamic-checkout-buttons',
  '[data-testid="accelerated-checkout"]',
  '#dynamic-checkout-cart'
  ].join(',');
  const INSTALLMENTS = [
  'shopify-payment-terms', '.shopify-payment-terms',
  '[data-shopify="payment-terms"]',
  '.shop-pay-installments', '.shop-pay-installments-message'
  ].join(',');
  function hideCartAcceleratedButtons() {
  const cartPage = /^\/cart(?:\/|$)/.test(location.pathname);
  const roots = cartPage ? [document] : Array.from(
    document.querySelectorAll(CART_CONTAINERS)
  );
  for (const root of roots) {
    if (root instanceof Element &&
        root.closest('product-form, .product-form, [data-product-form]')) continue;
    for (const element of root.querySelectorAll(QUICK_PAY)) {
      if (element.closest('product-form, .product-form, [data-product-form]')) continue;
      if (element.querySelector('button[name="checkout"], input[name="checkout"], a[href="/checkout"]')) continue;
      element.style.setProperty('display','none','important');
      element.setAttribute('data-v26-hidden-quickpay','true');
    }
    for (const term of root.querySelectorAll(INSTALLMENTS)) {
      if (term.closest('product-form, .product-form, [data-product-form]')) continue;
      term.style.setProperty('display','none','important');
      term.setAttribute('data-v26-hidden-installments','true');
    }
  }
  if (/^\/products(?:\/|$)/.test(location.pathname)) {
    const prod = [
      '.product__info-container .shopify-payment-button',
      'product-form .shopify-payment-button',
      '.product-form .shopify-payment-button',
      '[data-product-form] .shopify-payment-button',
      '.product__info-container shopify-accelerated-checkout',
      '.product__info-container shopify-payment-terms',
      '.product__info-container .shop-pay-installments',
      '.product__info-container .shop-pay-installments-message'
    ].join(',');
    for (const element of document.querySelectorAll(prod)) {
      element.style.setProperty('display','none','important');
      element.setAttribute('data-v26-hidden-product-wallet','true');
    }
  }
  }
  function enableCartQuickpayHiding() {
  if (paymentObserver) return;
  hideCartAcceleratedButtons();
  let updating = false;
  paymentObserver = new MutationObserver(() => {
    if (updating) return;
    updating = true;
    requestAnimationFrame(() => {
      updating = false;
      hideCartAcceleratedButtons();
    });
  });
  paymentObserver.observe(document.documentElement,{subtree:true,childList:true});
  document.addEventListener('shopify:section:load',hideCartAcceleratedButtons);
  }
  async function goToPreview() {
  if (redirecting) return;
  redirecting = true;
  try {
    if (!await sandboxReadiness) throw Error('Sandbox checkout is not available');
    const res = await fetch('/cart.js', {credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(10000)});
    if (!res.ok) throw Error('Cart unavailable');
    const cart = await res.json();
    if (!Array.isArray(cart.items) || !cart.items.length) throw Error('Empty cart');
    if (cart.items.length > 20) throw Error('Too many items');
    const payload = {
      currency:cart.currency,
      totalCents:cart.total_price,
      items:cart.items.map(item=>({
        variant_id:String(item.variant_id),
        quantity:item.quantity
      }))
    };
    const bytes=new TextEncoder().encode(JSON.stringify(payload));
    let binary='';
    for(const byte of bytes) binary+=String.fromCharCode(byte);
    const data=btoa(binary);
    window.location.assign('/a/checkouts/proxy/checkout?data='+encodeURIComponent(data));
  } catch (error) {
    redirecting=false;
    let notice=document.querySelector('#storefront-sandbox-checkout-error');
    if(!notice){
      notice=document.createElement('div');notice.id='storefront-sandbox-checkout-error';
      notice.setAttribute('role','alert');
      notice.style.cssText='position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:99999;background:#fff;border:1px solid #cfd5dd;border-radius:10px;box-shadow:0 4px 20px #0002;padding:16px;max-width:90vw;width:440px;color:#222';
      document.body.append(notice);
    }
    notice.replaceChildren();
    const message=document.createElement('p');message.textContent='Sandbox checkout could not be opened. Your cart is unchanged. Please try again.';
    const native=document.createElement('a');native.href='/checkout';native.setAttribute('data-native-checkout-fallback','true');native.textContent='Use standard Shopify checkout instead';
    native.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();window.location.assign('/checkout');});
    notice.append(message,native);
  }
  }
  function enableCheckoutPreview() {
  if (previewInstalled) return;
  previewInstalled = true;
  document.addEventListener('click', event => {
    if(sandboxReady===false)return;
    const button=event.target?.closest?.('button, input[type="submit"], a');
    if (!button || !checkoutButton(button) || !inCart(button)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!redirecting) void goToPreview();
  }, true);
  document.addEventListener('submit', event => {
    if(sandboxReady===false)return;
    const form=event.target;
    const button=event.submitter;
    if (!(form instanceof HTMLFormElement)) return;
    if (!checkoutButton(button) && !/\/checkout(?:[?#]|$)/.test(form.action || '')) return;
    if (!inCart(form)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    goToPreview();
  }, true);
  }
  // Explicit browser-local QA opt-in. No customer-facing payment replacement.
  // The fragment is not sent to Shopify or used as a payment authorization.
  let productionQaInstalled=false;
  function installProductionCartQa(){
    if(productionQaInstalled)return;
    productionQaInstalled=true;
    const banner=document.createElement('div');
    banner.setAttribute('role','status');
    banner.style.cssText='padding:12px;background:#fff4d9;color:#5b4214;text-align:center;font:14px system-ui';
    banner.textContent='Merchant checkout QA: clicking Check out opens a read-only test. No payment. Remove #production-checkout-qa from the cart URL and reload to exit.';
    document.body.prepend(banner);
    const active=()=>location.hash==='#production-checkout-qa'&&/^\/cart\/?$/.test(location.pathname);
    async function navigate(){
      if(redirecting)return;
      redirecting=true;
      try{
        const r=await fetch('/cart.js',{credentials:'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
        if(!r.ok)throw Error('Cart unavailable');
        const c=await r.json();
        if(!Array.isArray(c.items)||!c.items.length||c.items.length>20)throw Error('Cart must contain 1–20 items');
        const data=btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({currency:c.currency,totalCents:c.total_price,items:c.items.map(i=>({variant_id:String(i.variant_id),quantity:i.quantity}))}))));
        window.location.assign('/a/checkouts/proxy/checkout?production_qa=1&data='+encodeURIComponent(data));
      }catch{
        redirecting=false;banner.textContent='Checkout QA could not read the cart. No payment or order was attempted. Retry or remove the QA fragment and reload.';
      }
    }
    document.addEventListener('click',event=>{
      if(!active())return;
      const button=event.target?.closest?.('button,input[type="submit"],a');
      if(!checkoutButton(button)||!inCart(button))return;
      event.preventDefault();event.stopImmediatePropagation();void navigate();
    },true);
    document.addEventListener('submit',event=>{
      if(!active()||!(event.target instanceof HTMLFormElement)||!inCart(event.target))return;
      if(!checkoutButton(event.submitter)&&!/\/checkout(?:[?#]|$)/.test(event.target.action||''))return;
      event.preventDefault();event.stopImmediatePropagation();void navigate();
    },true);
  }
  async function initialize() {
  for (const element of document.querySelectorAll('[data-storefront-manager]')) {
    if (element.dataset.initialized === 'true') continue;
    element.dataset.initialized = 'true';
    const config = {
      version: VERSION,
      shop: element.dataset.shop || '',
      debug: element.dataset.debug === 'true',
      checkoutPreviewRequested: element.dataset.checkoutPreview === 'true',
      enabled: true,
      initialized: true,
      connection: 'checking'
    };
    window.StorefrontManager = Object.freeze({...config});
    let resolveReadiness;
    if (config.checkoutPreviewRequested) {
      sandboxReadiness=new Promise(resolve=>{resolveReadiness=resolve;});
      enableCheckoutPreview();
    }
    try {
      const response = await fetch('/a/checkouts/proxy/diagnostic', {
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(10000)
      });
      const type = response.headers.get('content-type') || '';
      const raw = await response.text();
      let result;
      try { result = JSON.parse(raw); }
      catch {
        throw new Error(
          'Shopify App Proxy diagnostic returned non-JSON (HTTP ' +
          response.status + ', ' + (type || 'unknown content type') +
          '). Check Worker /health configuration_valid and app proxy URL.'
        );
      }
      if (!response.ok) {
        throw new Error('Proxy diagnostic HTTP ' + response.status +
          ': ' + String(result.error || result.reason || 'request failed'));
      }
      if (result.proxy_verified !== true || result.shop !== config.shop) {
        throw new Error('Proxy verification failed: ' +
          String(result.error || result.reason || 'shop/signature mismatch'));
      }
      if(location.hash==='#production-checkout-qa'&&/^\/cart\/?$/.test(location.pathname)&&
         result.checkout_environment==='production'&&result.production_checkout_enabled===false)
        installProductionCartQa();
      Object.assign(config, {
        connection: 'verified',
        workerVersion: result.version,
        bindingEnabled: result.whop_binding_enabled === true,
        paymentEnabled: false,
        checkoutPreviewReady: config.checkoutPreviewRequested === true && result.sandbox_checkout_ready === true
      });
    } catch (error) {
      config.connection = 'failed';
      config.error = error.message;
    }
    sandboxReady=config.connection==='verified'&&config.checkoutPreviewReady===true;
    resolveReadiness?.(sandboxReady);
    window.StorefrontManager = Object.freeze({...config});
    if (sandboxReady) {
      document.querySelectorAll('style[data-sandbox-checkout-style]').forEach(style=>{style.media='all';});
      enableCartQuickpayHiding();
    }
    if (config.connection === 'verified' && config.checkoutPreviewReady) {
      enableCheckoutPreview();
    }
    if (config.debug) {
      console.info('[Storefront Manager]', window.StorefrontManager);
    }
    document.dispatchEvent(
      new CustomEvent('storefront-manager:ready', {
        detail: window.StorefrontManager
      })
    );
  }
  }
  if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize, {
    once: true
  });
  } else {
  initialize();
  }
  document.addEventListener('shopify:section:load', initialize);
})();
