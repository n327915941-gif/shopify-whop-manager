
(function () {
  'use strict';
  const VERSION = '26.2.0';

  let previewInstalled = false;
  let redirecting = false;
  const checkoutButton = el => {
    if (!el) return false;
    if (el.name === 'checkout') return true;
    if (el instanceof HTMLAnchorElement && /^\/checkout(?:[?#]|$)/.test(el.getAttribute('href') || '')) return true;
    return /^(checkout|check out)$/i.test((el.textContent || el.value || '').replace(/\s+/g,' ').trim());
  };
  // Only the Shopify cart page or the cart drawer may redirect.
  // Keep the standard cart Checkout button; suppress only alternative wallet entries in cart.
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
    !!el.closest(CART_CONTAINERS);

  // Dwell may render accelerated buttons inside custom elements or replace the
  // cart drawer after Ajax requests. Hide only recognized checkout accelerators.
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
    // Shopify cart wallet hosts often render in the cart footer OUTSIDE
    // form[action="/cart"]. Searching only inside forms misses them.
    const cartPage = /^\/cart(?:\/|$)/.test(location.pathname);
    const roots = cartPage ? [document] : Array.from(
      document.querySelectorAll(CART_CONTAINERS)
    );
    for (const root of roots) {
      if (root instanceof Element &&
          root.closest('product-form, .product-form, [data-product-form]')) continue;
      for (const element of root.querySelectorAll(QUICK_PAY)) {
        // Do not touch product-page express checkout or primary checkout.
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
    // Product-page accelerated wallet shortcut: "Buy with Shop".
    // Never hide the normal Add to cart or product variant selector.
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
    paymentObserver.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','open']});
    document.addEventListener('shopify:section:load',hideCartAcceleratedButtons);
  }

  async function goToPreview() {
    if (redirecting) return;
    redirecting = true;
    try {
      const res = await fetch('/cart.js', {credentials:'same-origin',cache:'no-store'});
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
      console.error('[V26] Preview checkout unavailable; restoring native checkout.',error);
      window.location.assign('/checkout');
    }
  }

  function enableCheckoutPreview() {
    if (previewInstalled) return;
    previewInstalled = true;

    document.addEventListener('click', event => {
      if (redirecting) return;
      const button=event.target.closest('button, input[type="submit"], a');
      if (!button || !checkoutButton(button) || !inCart(button)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      goToPreview();
    }, true);

    document.addEventListener('submit', event => {
      if (redirecting) return;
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

        Object.assign(config, {
          connection: 'verified',
          workerVersion: result.version,
          bindingEnabled: result.whop_binding_enabled === true,
          paymentEnabled: false,
          checkoutPreviewReady: config.checkoutPreviewRequested === true
        });

      } catch (error) {
        config.connection = 'failed';
        config.error = error.message;
      }

      window.StorefrontManager = Object.freeze({...config});

      if (config.checkoutPreviewRequested) {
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
