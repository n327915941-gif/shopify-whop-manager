/* Read-only storefront compatibility inventory. No customer data or checkout changes. */
(function () {
  'use strict';
  const ROOT='[data-storefront-theme-compatibility]';
  const PRODUCT='product-form,.product-form,[data-product-form],form[action$="/cart/add"],form[action*="/cart/add?"]';
  const QUICK='dialog,[role="dialog"],quick-add-modal,quick-view,quick-view-modal,[data-quick-view],[data-quick-add]';
  const CART='cart-drawer,cart-drawer-component,[data-cart-drawer],#CartDrawer,#cart-drawer,.cart-drawer,form[action$="/cart"]';
  const EXPRESS='shopify-accelerated-checkout,.shopify-payment-button,shopify-accelerated-checkout-cart';
  const CHECKOUT='button[name="checkout"],input[name="checkout"],a[href="/checkout"]';
  const ADD='button[name="add"],input[name="add"],form[action$="/cart/add"] button[type="submit"]';
  let observer=null,scheduled=false;
  function inspect(){
    const root=document.querySelector(ROOT);if(!root)return;
    const count=s=>document.querySelectorAll(s).length;
    const inContext=(selector,context)=>Array.from(document.querySelectorAll(selector)).filter(el=>el.closest(context)).length;
    const report=Object.freeze({
      version:'1.0.0',
      page_type:root.dataset.pageType||'unknown',
      theme_id:root.dataset.themeId||null,
      theme_name:root.dataset.themeName||null,
      theme_editor:root.dataset.designMode==='true',
      product_forms:count(PRODUCT),quick_view_containers:count(QUICK),cart_containers:count(CART),
      accelerated_checkout_components:count(EXPRESS),
      product_accelerated_components:inContext(EXPRESS,PRODUCT),
      quick_view_accelerated_components:inContext(EXPRESS,QUICK),
      cart_accelerated_components:inContext(EXPRESS,CART),
      native_checkout_controls:count(CHECKOUT),
      add_to_cart_controls:count(ADD),
      coverage:'known_semantic_markers_only',
      read_only:true
    });
    window.StorefrontThemeCompatibility=report;
    root.dispatchEvent(new CustomEvent('storefront-theme-compatibility:updated',{detail:report,bubbles:true}));
    if(root.dataset.debug==='true')console.info('[Theme compatibility]',report);
  }
  function schedule(){
    if(scheduled)return;scheduled=true;
    requestAnimationFrame(()=>{scheduled=false;inspect();});
  }
  function initialize(){
    if(!document.querySelector(ROOT))return;
    inspect();
    if(observer)return;
    observer=new MutationObserver(schedule);
    observer.observe(document.documentElement,{childList:true,subtree:true});
    document.addEventListener('shopify:section:load',schedule);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});
  else initialize();
})();
