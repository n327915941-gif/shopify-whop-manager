import {CARD_NETWORK_ART_CLIENT} from './card-network-art.js';
// Runs only on verified Shopify App Proxy checkout pages. No card data collection.
export const V26_CLIENT_SCRIPT = String.raw`<script>
(() => {
  'use strict';
  const q = s => document.querySelector(s);
  const val = s => (q(s)?.value || '').trim();
  const payment = q('.payment-slot');
  const shipping = q('#v26-shipping');
  if (!shipping) return;
  const quoteOnly=document.documentElement.dataset.checkoutMode==='production-quote-only';
  const productionLive=document.documentElement.dataset.checkoutMode==='production-payment';
  const initialTotal=q('.grand span:last-child')?.textContent;
  // Read the published storefront header without importing arbitrary theme JS or CSS
  // into the payment document. Rebuild only approved navigation and branding nodes.
  // Title discovery is independent of the optional reconstructed header.
  const publishShopName=name=>{
    name=String(name||'').trim().slice(0,160);
    if(!name)return;
    document.title='Checkout · '+name;
    if(window.parent!==window)window.parent.postMessage({kind:'native-checkout-shop-name-v1',name},location.origin);
  };
  const themeHeader=q('header.top');
  if(!themeHeader)void (async()=>{
    try{
      const response=await fetch('/',{credentials:'same-origin',redirect:'error',cache:'no-cache',signal:AbortSignal.timeout(6000)});
      if(!response.ok||!response.headers.get('content-type')?.includes('text/html'))return;
      const markup=await response.text();if(markup.length>3000000)return;
      const template=document.createElement('template');template.innerHTML=markup;
      publishShopName(template.content.querySelector('meta[property="og:site_name"]')?.content||template.content.querySelector('header img[class*="logo"]')?.alt);
    }catch{}
  })();
  if(themeHeader){
    const customLogo=themeHeader.dataset.checkoutLogo||'';
    const validCustomLogo=/^(?:data:image\/png;base64,[A-Za-z0-9+/]+={0,2}|https:\/\/[^\s<>"']+)$/.test(customLogo)&&customLogo.length<=100000?customLogo:'';
    q('.v27-steps')?.remove();
    const enhanceHeader=async()=>{
      try{
        const response=await fetch('/',{credentials:'same-origin',redirect:'error',cache:'no-cache',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6000)});
        if(!response.ok||!response.headers.get('content-type')?.includes('text/html'))return;
        const markup=await response.text();
        if(markup.length>3000000)return;
        const template=document.createElement('template');
        template.innerHTML=markup;
        const doc=template.content;
        const header=doc.querySelector('.shopify-section-group-header-group header,header.header,header.site-header,#shopify-section-header header,header[role="banner"],header')||doc.querySelector('header-component,.shopify-section-group-header-group,.header-wrapper');
        publishShopName(doc.querySelector('meta[property="og:site_name"]')?.content);
        if(!header||header.closest('main'))return;
        const safeUrl=(value,asset=false)=>{
          if(typeof value!=='string'||!value.trim())return null;
          try{
            const u=new URL(value,location.origin);
            if(u.protocol!=='https:'||u.username||u.password)return null;
            if(asset)return u.origin===location.origin||u.hostname==='cdn.shopify.com'?u.href:null;
            if(u.origin!==location.origin||!/^\/(?:$|collections(?:\/|$)|products(?:\/|$)|pages(?:\/|$)|blogs(?:\/|$)|search(?:\/|$)|account(?:\/|$)|cart(?:\/|$))/.test(u.pathname))return null;
            return u.pathname+u.search;
          }catch{return null;}
        };
        const logo=header.querySelector('img.header__heading-logo,img.site-header__logo-image,img[class*="logo"],a[href="/"] img,.header-logo img');
        const defaultLogo=logo&&(safeUrl(logo.getAttribute('src'),true)||safeUrl(logo.getAttribute('data-src'),true));
        const logoSrc=validCustomLogo||defaultLogo;
        const shopName=(doc.querySelector('meta[property="og:site_name"]')?.content||logo?.alt||header.querySelector('a[href="/"]')?.textContent||'').trim().slice(0,100);
        const links=[];
        const seen=new Set();
        for(const a of header.querySelectorAll('nav a[href],.header__inline-menu a[href],.site-nav a[href]')){
          const href=safeUrl(a.getAttribute('href')),label=(a.textContent||'').trim().replace(/\s+/g,' ').slice(0,70);
          if(!href||!label||seen.has(href))continue;
          seen.add(href);links.push({href,label});if(links.length>=10)break;
        }
        if(!logoSrc&&!shopName&&!links.length)return;
        if(shopName)publishShopName(shopName);
        const create=(tag,text,parent)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(parent)parent.append(el);return el;};
        const row=create('div',null);row.className='checkout-theme-header-row';
        const icons={
          search:'<circle cx="10.8" cy="10.8" r="6.2"/><path d="m15.5 15.5 4.3 4.3"/>',
          account:'<circle cx="12" cy="7.4" r="3.2"/><path d="M4.7 21v-1.6a7.3 7.3 0 0 1 14.6 0V21Z"/>',
          cart:'<path d="M5 7.5h14l1.3 13H3.7L5 7.5Z"/><path d="M8.5 8V5a3.5 3.5 0 0 1 7 0v3"/>'
        };
        const iconLink=(name,href,key,parent)=>{
          const link=create('a',null,parent);link.href=href;link.className='checkout-theme-icon checkout-theme-'+key;
          link.setAttribute('aria-label',name);
          const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
          svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');
          svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.45');
          svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');
          svg.innerHTML=icons[key];link.append(svg);return link;
        };
        iconLink('Search','/search','search',row);
        const home=create('a',null,row);home.href='/';home.className='checkout-theme-brand';
        home.setAttribute('aria-label',shopName||'Store home');
        if(logoSrc){const img=create('img',null,home);img.alt=shopName||'Store logo';img.referrerPolicy='no-referrer';img.addEventListener('error',()=>{if(defaultLogo&&img.getAttribute('src')!==defaultLogo)img.src=defaultLogo;else home.textContent=shopName||'Store';});img.src=logoSrc;}
        else home.textContent=shopName||themeHeader.querySelector('.brand')?.textContent?.split('·')[0]?.trim()||'Store';
        const actions=create('div',null,row);actions.className='checkout-theme-actions';
        iconLink('Account','/account','account',actions);
        const cart=iconLink('Cart','/cart','cart',actions);
        // Counts come from the server-verified checkout line quantities, not a fixed value.
        const liveCount=document.documentElement.dataset.checkoutCartCount;
        const count=liveCount!==undefined?Number(liveCount):[...document.querySelectorAll('.shell .items .qty')].reduce((sum,node)=>{
          const n=Number(node.textContent.trim());return sum+(Number.isSafeInteger(n)&&n>0?n:0);
        },0);
        if(count>0){const badge=create('span',String(count),cart);badge.className='checkout-theme-cart-count';badge.setAttribute('aria-hidden','true');cart.setAttribute('aria-label','Cart, '+count+' items');}
        const nav=create('nav',null,row);nav.setAttribute('aria-label','Store navigation');
        for(const item of links){const link=create('a',item.label,nav);link.href=item.href;}
        // Preserve the active announcement text without importing theme scripts.
        const announcement=doc.querySelector('.shopify-section-group-header-group .announcement-bar__message,.announcement-bar__message,.announcement-bar__announcement');
        const announcementText=(announcement?.textContent||'').trim().replace(/\s+/g,' ').slice(0,300);
        const banner=announcementText?create('div',announcementText):null;
        if(banner)banner.className='checkout-theme-announcement';
        const style=create('style',null,document.head);
        style.textContent='header.top.checkout-theme-header{height:auto!important;min-height:0;display:block!important;padding:0;background:white;color:#292929;border-bottom:1px solid #e3e1df}.checkout-theme-header-row{display:grid;grid-template-columns:1fr minmax(0,auto) 1fr;grid-template-rows:minmax(58px,auto) minmax(36px,auto);align-items:center;margin:auto;padding:0;max-width:1040px;box-sizing:border-box;padding:0 22px;column-gap:16px}.checkout-theme-header-row a{color:inherit;text-decoration:none}.checkout-theme-header-row a:hover{text-decoration:underline}.checkout-theme-brand{grid-column:2;grid-row:1;text-align:center;font-family:Georgia,serif;font-size:16px!important;font-weight:700;letter-spacing:0}.checkout-theme-brand img{display:block;max-width:min(220px,42vw);max-height:48px;width:auto;height:auto;object-fit:contain}.checkout-theme-search{grid-column:1;grid-row:1;justify-self:start;margin-left:24px}.checkout-theme-actions{grid-column:3;grid-row:1;justify-self:end;display:flex;align-items:center;gap:18px;margin-right:34px}.checkout-theme-icon{display:inline-flex;position:relative;align-items:center;justify-content:center;width:28px;height:36px}.checkout-theme-icon svg{width:19px;height:19px;display:block}.checkout-theme-cart-count{position:absolute;right:-5px;top:1px;min-width:17px;height:17px;border-radius:50%;padding:0 3px;display:grid;place-items:center;background:#444;color:#fff;font:10px/1 system-ui,sans-serif}.checkout-theme-header-row nav{grid-column:1/-1;grid-row:2;border-top:1px solid #e3e1df;display:flex;align-items:center;justify-content:center;gap:22px;min-height:36px;padding:7px 18px;overflow-x:auto;white-space:nowrap;font:14px/1.4 Georgia,serif}.checkout-theme-announcement{text-align:center;padding:8px 12px;background:#f2f2f2;color:#242424;font-size:12px}@media(max-width:700px){.checkout-theme-header-row{column-gap:6px;grid-template-rows:minmax(54px,auto) minmax(36px,auto)}.checkout-theme-search{margin-left:12px}.checkout-theme-actions{margin-right:14px;gap:8px}.checkout-theme-brand img{max-width:140px;max-height:42px}.checkout-theme-header-row nav{gap:18px;justify-content:safe center}}';
        themeHeader.classList.remove('checkout-theme-pending');
        themeHeader.removeAttribute('aria-hidden');
        themeHeader.classList.add('checkout-theme-header');
        themeHeader.replaceChildren(...(banner?[banner,row]:[row]));
        if(validCustomLogo){row.style.gridTemplateColumns='minmax(0,1fr) auto';row.style.gridTemplateRows='minmax(64px,auto)';home.style.cssText='grid-column:1;justify-self:start;text-align:left';actions.style.cssText='grid-column:2;margin:0';row.querySelector('.checkout-theme-search')?.remove();actions.querySelector('.checkout-theme-account')?.remove();nav.remove();banner?.remove();}
        // Reuse only declared theme behavior and safe literal colors. Never load
        // storefront scripts or copy arbitrary CSS into the checkout document.
        const stickySource=header.closest('sticky-header,header-component,[data-sticky-type],[sticky]')||header.querySelector('sticky-header,header-component,[data-sticky-type],[sticky]')||header;
        const stickyMode=String(stickySource.getAttribute('data-sticky-type')||stickySource.getAttribute('sticky')||'').toLowerCase();
        const literalColor=value=>typeof value==='string'&&/^(?:#[0-9a-f]{3,8}|rgba?\([\d.,%\s]+\)|hsla?\([\d.,%\s]+\)|white|black|transparent)$/i.test(value.trim())&&CSS.supports('color',value)?value.trim():'';
        const bg=literalColor(header.style.backgroundColor),fg=literalColor(header.style.color);
        // Honor explicit theme color declarations only; do not execute theme code.
        const topBg=literalColor(stickySource.getAttribute('data-transparent-background'))||bg;
        const topFg=literalColor(stickySource.getAttribute('data-transparent-color'))||fg;
        const scrolledBg=literalColor(stickySource.getAttribute('data-sticky-background'))||bg;
        const scrolledFg=literalColor(stickySource.getAttribute('data-sticky-color'))||fg;
        const syncHeaderColors=()=>{
          const scrolled=window.scrollY>8;
          themeHeader.dataset.themeScrolled=String(scrolled);
          themeHeader.style.backgroundColor=(scrolled?scrolledBg:topBg)||'';
          themeHeader.style.color=(scrolled?scrolledFg:topFg)||'';
        };
        syncHeaderColors();
        window.addEventListener('scroll',syncHeaderColors,{passive:true});
        if(['always','reduce-logo-size','on-scroll-up','scroll-up'].includes(stickyMode)){
          themeHeader.style.position='sticky';themeHeader.style.top='0';themeHeader.style.zIndex='20';
          themeHeader.dataset.themeStickyMode=stickyMode;
          if(['on-scroll-up','scroll-up'].includes(stickyMode)){
            let previousY=Math.max(0,window.scrollY);
            window.addEventListener('scroll',()=>{
              const y=Math.max(0,window.scrollY);
              themeHeader.style.transform=y>previousY&&y>themeHeader.offsetHeight&&!themeHeader.contains(document.activeElement)?'translateY(-100%)':'';
              previousY=y;
            },{passive:true});
            themeHeader.addEventListener('focusin',()=>{themeHeader.style.transform='';});
          }
        }
      }catch{/* The standalone checkout remains available if theme reading fails. */}
    };
    void enhanceHeader().finally(()=>{
      if(!themeHeader.classList.contains('checkout-theme-pending'))return;
      const name=document.title.replace(/^Checkout · /,'').trim()||location.hostname;
      const home=document.createElement('a');
      home.href='/';home.className='brand';home.textContent=name;
      if(validCustomLogo){const img=document.createElement('img');img.src=validCustomLogo;img.alt=name;img.referrerPolicy='no-referrer';img.style.cssText='display:block;max-width:min(220px,42vw);max-height:48px;width:auto;height:auto;object-fit:contain';home.replaceChildren(img);img.addEventListener('error',()=>{home.textContent=name;},{once:true});}
      home.style.cssText='color:inherit;text-decoration:none';
      const cart=document.createElement('a');
      cart.href='/cart';cart.setAttribute('aria-label','Cart');cart.style.cssText='color:inherit;text-decoration:none;display:inline-flex;align-items:center;gap:6px';
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width','22');svg.setAttribute('height','22');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.5');svg.setAttribute('aria-hidden','true');
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','M5 7.5h14l1.3 13H3.7L5 7.5Z M8.5 8V5a3.5 3.5 0 0 1 7 0v3');svg.append(path);cart.append(svg);
      themeHeader.replaceChildren(home,cart);
      themeHeader.style.justifyContent='space-between';themeHeader.style.maxWidth='1040px';themeHeader.style.margin='0 auto';themeHeader.style.padding='0 22px';themeHeader.style.boxSizing='border-box';
      themeHeader.classList.remove('checkout-theme-pending');
      themeHeader.removeAttribute('aria-hidden');
      themeHeader.hidden=false;
    });
  }
  // A visual US dialing prefix belongs outside the input value. Phone data
  // stays in the existing form field; no payment data is ever collected here.
  const phoneInput=q('input[placeholder="+1"]');
  if(phoneInput && !phoneInput.closest('.phone-composite')){
    const holder=document.createElement('div');
    holder.className='phone-composite';
    const prefix=document.createElement('span');
    prefix.className='phone-prefix';
    prefix.textContent='US +1';
    prefix.setAttribute('aria-hidden','true');
    phoneInput.parentNode.insertBefore(holder,phoneInput);
    holder.append(prefix,phoneInput);
    phoneInput.placeholder='Phone';
    phoneInput.setAttribute('aria-label','Phone number (United States +1)');
    phoneInput.setAttribute('autocomplete','tel-national');
    phoneInput.setAttribute('inputmode','tel');
  }
  const status = document.createElement('p');
  status.style.cssText = 'font-size:12px;color:#666;margin:8px 0';
  status.id='v102-checkout-status';
  status.setAttribute('role','status');
  status.setAttribute('aria-live','polite');
  status.dataset.state='waiting';
  status.style.display='none';
  shipping.after(status);
  const calculate=document.createElement('button');
  calculate.type='button';
  calculate.id='v27-calculate-shipping';
  calculate.textContent='Calculate shipping';
  calculate.setAttribute('aria-label','Calculate shipping options for the entered address');
  calculate.style.cssText='margin:10px 0;padding:12px 16px;background:#155a91;border-radius:6px;color:white;font-weight:600;cursor:pointer';
  status.before(calculate);
  const prepare=document.createElement('button');
  prepare.type='button';
  prepare.id='v115-prepare-checkout';
  prepare.textContent='Verify Shopify checkout intent (no payment)';
  prepare.disabled=true;
  // The verified-intent action is automatic. Keep the internal button for
  // programmatic invocation but do not ask the buyer to submit a second form.
  prepare.style.cssText='display:none!important';
  calculate.after(prepare);
  // Shipping and totals recalculate automatically; no manual submit button.
  calculate.remove();
  const prepareInfo=document.createElement('p');
  prepareInfo.id='v115-prepare-status';
  prepareInfo.setAttribute('role','status');
  prepareInfo.style.cssText='display:none;font-size:12px;line-height:1.55;color:#536579;overflow-wrap:anywhere;margin:8px 0';
  prepare.after(prepareInfo);
  const zipHint=document.createElement('p');
  zipHint.id='v27-zip-hint';
  zipHint.style.cssText='font-size:12px;color:#64748b;margin:6px 0';
  q('input[placeholder="ZIP code"]')?.closest('.row-three')?.after(zipHint);

  const paymentHint=document.createElement('div');
  paymentHint.id='v102-payment-hint';
  paymentHint.setAttribute('role','status');
  paymentHint.textContent='';
  paymentHint.style.display='none';
  const hostedPaymentCard=q('#shopify-early-provider-card');
  if(hostedPaymentCard)hostedPaymentCard.after(paymentHint);else payment?.before(paymentHint);
  const setStatus=(message,state='waiting')=>{
    if(paymentOutcomeVisible)message='';
    status.textContent=message;
    status.dataset.state=state;
    status.style.display=message?'block':'none';
  };
  const setPaymentHint=(message,state='waiting')=>{
    if(paymentOutcomeVisible)message='';
    paymentHint.textContent=message;
    paymentHint.dataset.state=state;
    paymentHint.style.display=message?'block':'none';
  };
  const methods = new Map();
  let shippingHandles = [];
  let busy = false;
  let paymentAttemptLocked=false;
  let paymentOutcomeVisible=false;
  let presentExistingPayment=()=>{
    setStatus('An existing payment needs verification. Do not pay again.','error');
    setPaymentHint('Please contact the store to confirm the previous payment.','error');
  };
  let pendingQuote = false;
  let lastQuote = null;
  let quoteSequence = 0;
  let autoShippingAttempt = '';
  let autoQuoteTimer = null;
  let lastAutoPreparedQuoteKey = null;
  let intentPreparationInFlight=false;
  let pendingIntentPreparation=false;
  let whopNode = q('.embed[data-initial-sandbox-preview="true"] .whop-checkout-embed');
  let whopLoader = null;
  let whopMountKey = whopNode ? 'sandbox-preview' : null;
  let whopLoadSequence = 0;
  // A payment surface is rendered only by the verified, cart-specific Whop flow.
  const originalEmbed='';
  if(whopNode) {
    // A provider-owned Sandbox preview was rendered on the server.
    // Its Plan is deliberately unrelated to the Shopify cart total.
    const hint=q('#v102-payment-hint');
    if(hint) hint.textContent='Whop Sandbox payment methods are available for testing only. This does not pay the Shopify order.';
  }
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
    phone:val('input[aria-label="Phone number (United States +1)"]')
  });
  // Default to reusing delivery details; show distinct billing fields only on opt-out.
  const billingPanel=document.createElement('div');
  billingPanel.id='checkout-billing-address';
  billingPanel.style.cssText='margin:18px 0 12px';
  billingPanel.innerHTML=
    '<label class="check" style="display:flex;align-items:center;gap:10px;cursor:pointer">'+
    '<input id="billing-same-as-shipping" type="checkbox" checked '+
    'style="width:18px;height:18px;flex:none;accent-color:#155a91">'+
    '<span>Billing address is the same as shipping address</span></label>'+
    '<div id="billing-address-fields" hidden style="margin-top:14px">'+
    '<h3 style="font-size:16px;margin:0 0 12px">Billing address</h3>'+
    '<label class="field"><span>Full name</span><input id="billing-name" autocomplete="billing name" placeholder="Full name"></label>'+
    '<label class="field"><span>Address</span><input id="billing-line1" autocomplete="billing address-line1" placeholder="Billing address"></label>'+
    '<label class="field"><span>Apartment, suite, etc. (optional)</span><input id="billing-line2" autocomplete="billing address-line2" placeholder="Apartment, suite, etc."></label>'+
    '<div class="row-three">'+
    '<label class="field"><span>City</span><input id="billing-city" autocomplete="billing address-level2" placeholder="City"></label>'+
    '<label class="field"><span>State</span><select id="billing-state" aria-label="Billing state" autocomplete="billing address-level1"></select></label>'+
    '<label class="field"><span>ZIP code</span><input id="billing-zip" autocomplete="billing postal-code" placeholder="Billing ZIP code"></label>'+
    '</div></div>';
  const firstPaymentSurface=q('#shopify-early-provider-card')||q('#shopify-production-provider-card')||payment;
  firstPaymentSurface?.before(billingPanel);
  // Compact card-network indicators; informational only, not payment controls.
  // Real availability and card acceptance remain owned by Whop.
  ${CARD_NETWORK_ART_CLIENT}
  const cardBrands=document.createElement('div');
  cardBrands.id='whop-card-brands';
  cardBrands.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:12px 0 8px';
  const cardLabel=document.createElement('span');
  cardLabel.style.cssText='font-size:14px;font-weight:600;color:#252c35';
  cardLabel.textContent='Credit card';
  const brandStrip=document.createElement('span');
  brandStrip.className='official-network-strip';
  brandStrip.setAttribute('aria-label','Whop card brands');
  cardBrands.append(cardLabel,brandStrip);
  if(firstPaymentSurface?.id==='shopify-early-provider-card'||firstPaymentSurface?.id==='shopify-production-provider-card'){
    cardBrands.classList.add('reference-card-heading');
    const dot=document.createElement('span');
    dot.className='reference-selected-dot';dot.setAttribute('aria-hidden','true');
    cardLabel.prepend(dot);
    void showOfficialCardNetworkArt(cardBrands,firstPaymentSurface);
  }
  firstPaymentSurface?.before(cardBrands);
  if(document.documentElement.dataset.officialPaymentUi==='true'){
    cardBrands.style.setProperty('display','none','important');
    cardBrands.setAttribute('aria-hidden','true');
  }

  const sameBilling=q('#billing-same-as-shipping');
  const billingFields=q('#billing-address-fields');
  const billingState=q('#billing-state');
  const shippingState=q('select[aria-label="State"]');
  if(billingState&&shippingState)billingState.innerHTML=shippingState.innerHTML;
  sameBilling?.addEventListener('change',()=>{
    billingFields.hidden=sameBilling.checked;
    for(const el of billingFields.querySelectorAll('input,select'))el.required=!sameBilling.checked;
    if(!quoteOnly&&lastQuote?.payment_reconciliation_ready)prepare.disabled=false;
    sendWhopBilling();
    scheduleBillingIntent();
  });
  billingFields?.addEventListener('input',scheduleBillingIntent);
  billingFields?.addEventListener('change',scheduleBillingIntent);
  const explicitBilling=()=>({
    line1:val('#billing-line1').slice(0,250),
    line2:val('#billing-line2').slice(0,250),
    city:val('#billing-city').slice(0,250),
    state:val('#billing-state').slice(0,250),
    postalCode:val('#billing-zip').slice(0,250),
    country:'US'
  });
  const billingSnapshot=()=>sameBilling?.checked!==false?
    {billingSameAsShipping:true}:
    {billingSameAsShipping:false,billingName:val('#billing-name'),
      billingAddress1:val('#billing-line1'),billingAddress2:val('#billing-line2'),
      billingCity:val('#billing-city'),billingProvinceCode:val('#billing-state'),
      billingZip:val('#billing-zip')};
  const billingComplete=()=>{
    if(sameBilling?.checked!==false)return true;
    return !!(val('#billing-name')&&val('#billing-line1')&&
      val('#billing-city')&&val('#billing-state')&&
      /^\d{5}(?:-\d{4})?$/.test(val('#billing-zip')));
  };
  let billingPrepareTimer=null;
  let billingRevision=0;
  function scheduleBillingIntent(){
    if(quoteOnly||paymentAttemptLocked)return;
    // A changed billing address changes the immutable ci_ identity even when
    // shipping and taxes are unchanged. Never keep an older payable plan open.
    billingRevision++;
    window.dispatchEvent(new Event('shopify-dynamic-quote-invalidated'));
    clearTimeout(billingPrepareTimer);
    lastAutoPreparedQuoteKey=null;
    prepareInfo.textContent='Billing details changed. Verifying a new checkout identity before payment.';
    billingPrepareTimer=setTimeout(()=>{
      if(productionLive&&intentPreparationInFlight){pendingIntentPreparation=true;return;}
      if(lastQuote?.payment_reconciliation_ready===true &&
         lastQuote?.total_estimated===false && billingComplete() &&
         !prepare.disabled)prepare.click();
    },900);
  }
  function complete(f) {
    return f.email.includes('@') && f.lastName && f.address1 && f.city && f.provinceCode && f.zip.length >= 3;
  }
  // Synchronize the existing Shopify checkout contact/address fields with
  // the Whop hosted-card iframe. No PII in iframe URLs, storage or logs.
  const whopFrame=q('#shopify-early-provider-card iframe');
  // The server supplies the trusted HTTPS origin; never derive trust from an incoming message.
  const whopFrameOrigin=(()=>{
    try{
      const configured=q('#shopify-early-provider-card')?.dataset.paymentComponentOrigin;
      if(!configured)return null;
      const origin=new URL(configured),frame=new URL(whopFrame?.getAttribute('src')||'');
      return origin.protocol==='https:'&&origin.origin===configured&&frame.origin===configured?configured:null;
    }catch{return null;}
  })();
  const billingFromShipping=()=>{
    const f=fieldData();
    const clean=k=>String(f[k]||'').trim().slice(0,250);
    const same=sameBilling?.checked!==false;
    return {email:clean('email').toLowerCase(),
      name:same?[clean('firstName'),clean('lastName')].filter(Boolean).join(' '):
        (val('#billing-name').slice(0,250)||[clean('firstName'),clean('lastName')].filter(Boolean).join(' ')),
      billingAddress:same?{line1:clean('address1'),line2:clean('address2'),
        city:clean('city'),state:clean('provinceCode'),
        postalCode:clean('zip'),country:'US'}:explicitBilling(),
      phone:clean('phone')};
  };
  let lastSentBuyerDetails=null;
  const sendWhopBilling=(force=false)=>{
    if(quoteOnly||!whopFrameOrigin||!whopFrame?.contentWindow)return;
    const message={kind:'shopify-whop-buyer-details-v1',buyer:billingFromShipping(),billingSameAsShipping:sameBilling?.checked!==false};
    const serialized=JSON.stringify(message);
    if(force!==true&&serialized===lastSentBuyerDetails)return;
    whopFrame.contentWindow.postMessage(message,whopFrameOrigin);
    lastSentBuyerDetails=serialized;
  };
  if(whopFrame&&whopFrameOrigin){
    const sendTemplateDisplayPolicy=()=>{
      const host=q('#shopify-early-provider-card');
      if(host?.dataset.productionTokenPayEnabled!=='true')return;
      const status=host.dataset.templatePolicyStatus;
      let configuration=null;
      try{if(status==='verified')configuration=JSON.parse(host.dataset.templatePolicy);}catch{return;}
      whopFrame.contentWindow?.postMessage({kind:'shopify-whop-template-display-v1',
        status:status==='verified'?'verified':status==='unavailable'?'unavailable':'not_configured',configuration},whopFrameOrigin);
    };
    window.addEventListener('message',event=>{
      if(event.origin!==whopFrameOrigin||event.source!==whopFrame.contentWindow||
         event.data?.kind!=='whop-card-layout-height-v1')return;
      const h=event.data.height;
      if(Number.isSafeInteger(h)&&h>=80&&h<=1000)whopFrame.style.height=h+'px';
    });
    whopFrame.addEventListener('load',()=>sendWhopBilling(true));
    document.addEventListener('input',event=>{
      if(event.target?.matches('input,select'))sendWhopBilling();
    },true);
    document.addEventListener('change',event=>{
      if(event.target?.matches('input,select'))sendWhopBilling();
    },true);
    window.addEventListener('message',event=>{
      if(event.origin!==whopFrameOrigin||
         event.source!==whopFrame.contentWindow||
         event.data?.kind!=='whop-card-details-ready-v1')return;
      sendWhopBilling(true);sendTemplateDisplayPolicy();
    });
  }


  // Optional explicit Sandbox token-payment channel. Only enabled by the
  // Worker after global + exact-store opt-in; no browser flag can enable
  // the server charge by itself.
  if(!quoteOnly && whopFrame && whopFrameOrigin && (q('#shopify-early-provider-card')?.dataset.sandboxTokenPayEnabled==='true'||q('#shopify-early-provider-card')?.dataset.productionTokenPayEnabled==='true')){
    let verifiedTokenPlan=null;
    const productionToken=q('#shopify-early-provider-card')?.dataset.productionTokenPayEnabled==='true';
    let tokenAttempted=false;
    let tokenInFlight=false;
    const frozenFields=new Set();
    const freezeBuyerFields=()=>{
      for(const el of document.querySelectorAll('.shell .left input,.shell .left select,.shell .discount input,.shell .discount button')){
        if(!el.disabled){frozenFields.add(el);el.disabled=true;}
      }
    };
    const restoreBuyerFields=()=>{
      for(const el of frozenFields)if(el.isConnected)el.disabled=false;
      frozenFields.clear();
    };
    // Reconcile only purchased storefront lines, after verified payment AND order.
    const directBuyNow=new URLSearchParams(location.search).get('buy_now')==='1';
    // Capture line keys before payment, never blindly clear a changed cart.
    const purchasedMap=items=>{
      if(!Array.isArray(items)||!items.length||items.length>100)return null;
      const map=new Map();
      for(const item of items){
        const id=String(item.variant_id||''),n=Number(item.quantity);
        if(!/^\d{1,20}$/.test(id)||!Number.isSafeInteger(n)||n<1||n>10000)return null;
        map.set(id,(map.get(id)||0)+n);
      }
      return map;
    };
    const equalPurchased=(a,b)=>!!a&&!!b&&a.size===b.size&&[...a].every(([id,n])=>b.get(id)===n);
    const readCart=async()=>{
      const response=await fetch('/cart.js',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(5000)});
      if(!response.ok)throw Error('Cart read failed');
      const cart=await response.json();
      if(typeof cart.token!=='string'||!cart.token||!Array.isArray(cart.items))throw Error('Cart identity unavailable');
      return cart;
    };
    const expectedCart=purchasedMap([...document.querySelectorAll('.shell [data-purchased-variant]')].map(el=>({
      variant_id:el.dataset.purchasedVariant,quantity:Number(el.dataset.purchasedQuantity)
    })));
    let cartBeforePayment=null;
    let cartCleanupAttempted=false;
    const captureCart=async()=>{
      if(directBuyNow||!expectedCart)return null;
      try{
        const cart=await readCart();
        if(!equalPurchased(expectedCart,purchasedMap(cart.items)))return null;
        if(cart.items.some(x=>typeof x.key!=='string'||!x.key)||new Set(cart.items.map(x=>x.key)).size!==cart.items.length)return null;
        return cart;
      }catch{return null;}
    };
    const refreshCartBadge=count=>{
      if(!Number.isSafeInteger(count)||count<0)return;
      document.documentElement.dataset.checkoutCartCount=String(count);
      // Notify the native Shopify layout only after the real cart mutation succeeds.
      if(window.parent!==window&&new URLSearchParams(location.search).get('checkout_frame')==='1')
        window.parent.postMessage({kind:'native-checkout-cart-updated-v1'},location.origin);
      const cart=q('.checkout-theme-cart');
      if(!cart)return;
      cart.querySelector('.checkout-theme-cart-count')?.remove();
      cart.setAttribute('aria-label',count?'Cart, '+count+' items':'Cart, empty');
      if(count){
        const badge=document.createElement('span');badge.className='checkout-theme-cart-count';
        badge.textContent=String(count);badge.setAttribute('aria-hidden','true');cart.append(badge);
      }
    };
    const reconcilePaidCart=async result=>{
      if(directBuyNow||cartCleanupAttempted||result.state!=='order_created'||result.shopify_order_created!==true||result.payment_verified!==true)return false;
      cartCleanupAttempted=true;
      if(!equalPurchased(expectedCart,purchasedMap(result.purchased_items)))return false;
      try{
        const before=await cartBeforePayment;
        if(!before)return false;
        const current=await readCart();
        if(current.token!==before.token)return false;
        const byKey=new Map(current.items.map(item=>[item.key,item]));
        const updates=Object.create(null);
        for(const old of before.items){
          const item=byKey.get(old.key);
          if(!item||String(item.variant_id)!==String(old.variant_id)||!Number.isSafeInteger(item.quantity)||item.quantity<old.quantity)return false;
          updates[old.key]=item.quantity-old.quantity;
        }
        const response=await fetch('/cart/update.js',{method:'POST',credentials:'same-origin',cache:'no-store',
          signal:AbortSignal.timeout(5000),headers:{'Content-Type':'application/json'},body:JSON.stringify({updates})});
        if(!response.ok)return false;
        const updated=await response.json();
        if(!Number.isSafeInteger(updated.item_count)||updated.item_count<0)return false;
        refreshCartBadge(updated.item_count);
        return true;
      }catch{return false;}
    };

    // UI only. The existing verified token and settlement gates remain unchanged.
    const progress=document.createElement('div');
    progress.id='whop-payment-progress';
    progress.setAttribute('role','status');
    progress.setAttribute('aria-live','polite');
    progress.style.cssText='position:fixed;inset:0;z-index:2147483000;display:none;place-items:center;padding:20px;background:#172b3e44;pointer-events:none;box-sizing:border-box';
    progress.innerHTML='<div style="box-sizing:border-box;background:white;color:#172b3e;border-radius:16px;padding:28px;width:min(100%,360px);text-align:center;box-shadow:0 12px 48px #172b3e33;font:14px/1.5 system-ui,sans-serif"><div class="whop-progress-spinner" aria-hidden="true"></div><div data-success-check hidden style="color:#16834e;font-size:36px;font-weight:700" aria-hidden="true">✓</div><h2 data-progress-title style="font-size:20px;margin:16px 0 8px">Processing your payment</h2><p data-stage style="font-weight:600;color:#155a91"></p><p>Please keep this page open. Do not refresh or submit another payment.</p><small>Secure payment powered by Whop</small></div>';
    const style=document.createElement('style');
    style.textContent='.whop-progress-spinner{width:42px;height:42px;border:4px solid #e4ebf3;border-top-color:#155a91;border-radius:50%;margin:auto;animation:whop-progress-spin .9s linear infinite}@keyframes whop-progress-spin{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){.whop-progress-spinner{animation:none}}';
    document.head.append(style);document.body.append(progress);
    // Center within the visible portion of a full-height native-theme frame.
    const positionProgress=()=>{
      if(window.parent===window||new URLSearchParams(location.search).get('checkout_frame')!=='1')return;
      try{
        const r=window.frameElement.getBoundingClientRect();
        const top=Math.max(0,-r.top),bottom=Math.min(window.innerHeight,window.parent.innerHeight-r.top);
        if(bottom<=top)return;
        progress.style.paddingTop=Math.max(20,top)+'px';
        progress.style.paddingBottom=Math.max(20,window.innerHeight-bottom)+'px';
      }catch{}
    };
    if(window.parent!==window&&new URLSearchParams(location.search).get('checkout_frame')==='1'){
      try{window.parent.addEventListener('scroll',positionProgress,{passive:true});window.parent.addEventListener('resize',positionProgress);}catch{}
    }
    const showProgress=(stage,verified=false)=>{progress.querySelector('[data-stage]').textContent=stage;progress.querySelector('[data-progress-title]').textContent=verified?'Payment successful!':'Processing your payment';progress.querySelector('[data-success-check]').hidden=!verified;progress.style.pointerEvents=verified?'auto':'none';positionProgress();progress.style.display='grid';};
    let preparationTimer=null;
    const hideProgress=()=>{clearTimeout(preparationTimer);progress.style.display='none';};
    window.addEventListener('message',event=>{
      if(event.origin!==whopFrameOrigin||event.source!==whopFrame.contentWindow||
         event.data?.kind!=='shopify-whop-payment-progress-v1'||
         !verifiedTokenPlan||event.data.intent_id!==verifiedTokenPlan.intent||tokenAttempted)return;
      if(event.data.state==='preparing'){
        clearTimeout(preparationTimer);
        showProgress('Preparing secure payment…');
        // Yield to any interactive provider authentication challenge.
        preparationTimer=setTimeout(()=>{if(!tokenAttempted)hideProgress();},5000);
      }else if(event.data.state==='preparation_finished')hideProgress();
    });
    // Render verified buyer-scoped data using textContent, never raw HTML.
    const showReceipt=result=>{
      if(result.shopify_order_created!==true||result.payment_verified!==true||
         !/^\d{1,20}$/.test(String(result.order_reference||'')))return;
      const shell=q('.shell');
      if(!shell)return;
      const receipt=result.receipt;
      const make=(tag,value,parent)=>{
        const node=document.createElement(tag);
        if(value!==null&&value!==undefined)node.textContent=String(value);
        if(parent)parent.append(node);return node;
      };
      const price=c=>Number.isSafeInteger(c)?(c<0?'−':'')+'USD $'+(Math.abs(c)/100).toFixed(2):'Not available';
      const root=make('main');root.id='whop-order-confirmation';root.tabIndex=-1;
      root.style.cssText='max-width:1040px;margin:32px auto;padding:0 22px 48px;color:#172b3e;font:14px/1.55 system-ui,sans-serif';
      const success=make('section',null,root);success.setAttribute('aria-label','Order confirmed');
      success.style.cssText='display:flex;align-items:flex-start;gap:16px;padding:22px;background:#f1faf5;border:1px solid #cfe9d9;border-radius:14px';
      const check=make('span','✓',success);check.setAttribute('aria-hidden','true');check.style.cssText='display:grid;place-items:center;width:48px;height:48px;flex:0 0 48px;background:#16834e;border-radius:50%;color:#fff;font-size:27px;font-weight:700';
      const headline=make('div',null,success);headline.style.cssText='min-width:0;flex:1';
      const reference=make('p','Order '+(receipt?.order_name||result.order_reference),headline);reference.style.cssText='font-size:13px;color:#39634a;margin:0 0 4px';
      const heading=make('h1','Thank you for your order!',headline);heading.style.cssText='font-size:clamp(21px,3vw,27px);line-height:1.25;margin:0 0 8px;color:#134c32';
      make('p','Your payment is verified and your order is confirmed.',headline).style.margin='0';
      if(result.sandbox!==false)make('p','Sandbox test order — no real charge or fulfillment.',root).style.cssText='font-size:12px;color:#626262;margin:12px 0';
      if(result.direct_buy_now===true)make('p','Your existing shopping cart has not been changed.',root);
      else if(result.cart_updated===false)make('p','Your order is confirmed. Your cart could not be updated automatically; please review it before ordering again.',root);
      const grid=make('div',null,root);grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));align-items:start;gap:20px;margin:24px 0';
      const panel=title=>{const el=make('section',null,grid);el.style.cssText='border:1px solid #d9e2ea;border-radius:12px;padding:20px;min-width:0';make('h2',title,el).style.fontSize='18px';return el;};
      const details=panel('Order details');
      const address=(title,a)=>{make('h3',title,details);if(!a){make('p','Not available',details);return;}[a.name,a.address1,a.address2,[a.city,a.province,a.zip].filter(Boolean).join(', '),a.country].filter(Boolean).forEach(line=>make('div',line,details));};
      if(receipt){
        make('h3','Contact information',details);make('p',receipt.email||'Not available',details);
        address('Shipping address',receipt.shipping_address);address('Billing address',receipt.billing_address);
        make('h3','Shipping method',details);make('p',receipt.shipping_methods?.join(', ')||'Not available',details);
      }else make('p','Additional order details are currently unavailable. Your order is confirmed.',details);
      make('h3','Payment method',details);
      const card=receipt?.card;
      make('p',(result.payment_channel==='whop_express'?'Express checkout':'Credit card')+(card?.brand?' · '+String(card.brand).toUpperCase():'')+(/^\d{4}$/.test(card?.last4||'')?' •••• '+card.last4:''),details);
      const summary=panel('Order summary');
      if(Array.isArray(receipt?.items))for(const item of receipt.items){
        const row=make('div',null,summary);row.style.cssText='display:flex;gap:12px;align-items:center;border-bottom:1px solid #e5e7eb;padding:12px 0';
        if(typeof item.image==='string'&&item.image.startsWith('https://cdn.shopify.com/')){const img=make('img',null,row);img.src=item.image;img.alt='';img.width=56;img.height=56;img.style.objectFit='contain';}
        const info=make('div',null,row);info.style.flex='1';make('strong',item.title,info);make('div',item.variant,info);make('small','Quantity: '+(item.quantity??'—'),info);make('span',price(item.total_cents),row);
      }
      const line=(label,c,grand=false)=>{const row=make('div',null,summary);row.style.cssText='display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:12px 0'+(grand?';border-top:1px solid #d9e2ea;padding-top:16px;font-size:20px;font-weight:700':'');make('span',label,row);make('strong',price(c),row);};
      if(receipt){line('Subtotal',receipt.subtotal_cents);line('Shipping',receipt.shipping_cents);line('Taxes',receipt.tax_cents);if(receipt.discount_cents>0)line('Discounts included',-receipt.discount_cents);}
      line('Total paid',result.amount_cents,true);
      const back=make('a','Continue shopping',root);back.href='/';back.style.cssText='display:inline-block;background:#155a91;color:white;padding:13px 22px;border-radius:7px;text-decoration:none';
      make('p','Payment securely processed by Whop.',root);
      if(window.parent!==window&&new URLSearchParams(location.search).get('checkout_frame')==='1')back.target='_top';
      shell.replaceWith(root);root.focus();
    };
    // Restore editable buyer details after an unresolved or unsuccessful outcome.
    // The separate payment lock remains in force until verified non-collection.
    const showPaymentOutcome=(state,failure,retryAllowed=false)=>{
      hideProgress();
      paymentOutcomeVisible=true;
      setStatus('');setPaymentHint('');
      if(['payment_failed','review_required','pending_timeout'].includes(state))restoreBuyerFields();
      const messages={
        payment_verified:['Payment successful','Your payment has been confirmed. Your order is being processed. Do not pay again.'],
        payment_failed:['Payment unsuccessful','Whop reported that this payment was unsuccessful. No order has been confirmed. You may edit your delivery and billing details. Contact the store to verify the payment before making another attempt.'],
        review_required:['Payment needs review','We could not confirm the payment outcome. You may edit your delivery and billing details. Please contact the store before submitting another payment.'],
        pending_timeout:['Payment confirmation pending','Your payment may still be processing. You may edit your details. Please contact the store to check its status before paying again.']
      };
      const declines={
        insufficient_funds:['Insufficient funds','Your card does not have sufficient funds for this purchase.'],
        expired_card:['Card expired','Your card has expired.'],
        invalid_card_number:['Invalid card number','Please check your card number.'],
        invalid_cvc:['Invalid security code','Please check your card security code.'],
        invalid_cvc_or_expiration:['Invalid card details','Please check the card expiry date and security code.'],
        card_not_supported:['Card not supported','This payment method is not supported.'],
        generic_decline:['Card declined','Your card was declined.'],
        card_declined_by_issuer:['Card declined','Your card issuer declined the payment.'],
        bank_declined:['Card declined','Your bank declined the payment.'],
        contact_issuer:['Contact your bank','Your card issuer could not approve this payment.'],
        processing_error:['Payment processing error','The payment could not be processed.']
      };
      let [title,body]=messages[state]||messages.review_required;
      if(state==='payment_failed'&&Object.hasOwn(declines,failure?.decline_code)){
        const [specificTitle,specificBody]=declines[failure.decline_code];
        title=specificTitle;body=specificBody+' No order has been confirmed. You may change your delivery or billing details. Contact the store to verify the payment before making another attempt.';
      }
      if(retryAllowed)body='This payment was not collected. You can change your card and pay again without re-entering your address.';
      let banner=q('#checkout-payment-outcome');
      if(!banner){
        banner=document.createElement('div');banner.id='checkout-payment-outcome';banner.setAttribute('role','alert');banner.tabIndex=-1;
        q('#whop-card-brands')?.before(banner);
        if(!banner.isConnected)whopFrame.parentElement.before(banner);
      }
      const palette=state==='payment_verified'?'border:1px solid #15803d;border-left:4px solid #15803d;background:#f0fdf4;color:#166534':'border:1px solid #d92d20;border-left:4px solid #b42318;background:#fff3f2;color:#842029';
      banner.style.cssText='box-sizing:border-box;'+palette+';border-radius:8px;padding:14px 16px;margin:12px 0 16px;font:14px/1.55 system-ui,sans-serif;overflow-wrap:anywhere';
      const heading=document.createElement('strong');heading.style.cssText='display:block;font-size:16px;margin:0 0 5px';heading.textContent=title;
      const detail=document.createElement('div');detail.textContent=body;
      banner.replaceChildren(heading,detail);
      const safeCode=value=>typeof value==='string'&&/^[a-zA-Z][a-zA-Z0-9_-]{1,95}$/.test(value)?value:null;
      const reference=[safeCode(failure?.stage),safeCode(failure?.reason),
        Number.isInteger(failure?.provider_status)&&failure.provider_status>=400&&failure.provider_status<=599?'Whop HTTP '+failure.provider_status:safeCode(failure?.provider_status),
        safeCode(failure?.provider_substatus),safeCode(failure?.provider_error_code),safeCode(failure?.decline_code)].filter(Boolean);
      if(reference.length){const ref=document.createElement('small');ref.style.cssText='display:block;margin-top:8px;overflow-wrap:anywhere';ref.textContent='Support reference: '+reference.join(' / ');banner.append(ref);}
      banner.focus({preventScroll:true});
      banner.scrollIntoView({block:'nearest',behavior:'smooth'});
    };
    // Status polling is read-only and never retries a payment POST.
    const pollSettlement=async (plan,{express=false}={})=>{
      const foregroundDeadline=Date.now()+120000;
      const deadline=foregroundDeadline+(productionToken?480000:0);
      let paymentVerified=false, pendingShown=false;
      while(Date.now()<deadline){
        if(Date.now()>=foregroundDeadline&&!pendingShown&&!paymentVerified){
          pendingShown=true;
          showPaymentOutcome('pending_timeout');
          messageFrame({kind:'shopify-whop-settlement-v1',intent_id:plan.intent,state:'pending_timeout',parent_outcome_visible:true});
        }
        try{
          const url=new URL(location.href);
          url.pathname='/a/checkouts/proxy/sandbox-payment-status';
          if(productionToken)url.pathname='/a/checkouts/proxy/production-payment-status';
          const response=await fetch(url.pathname+url.search,{
            method:'POST',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(Math.max(1,Math.min(25000,deadline-Date.now()))),
            headers:{'Content-Type':'application/json'},
            body:JSON.stringify({intent_id:plan.intent,quote_proof:plan.proof})
          });
          const result=await response.json();
          if(response.ok&&result.ok===true&&result.intent_id===plan.intent&&
             result.amount_cents===plan.amount){
            messageFrame({kind:'shopify-whop-settlement-v1',intent_id:plan.intent,
              state:result.state,amount_cents:result.amount_cents,order_reference:result.order_reference||null,
              parent_outcome_visible:['review_required','payment_failed'].includes(result.state)});
            if(['order_created','review_required','payment_failed'].includes(result.state)){
              if(result.state==='order_created'){
                showProgress('Order confirmed. Updating your cart…',true);
                const cartUpdated=directBuyNow?null:await reconcilePaidCart(result);
                showReceipt({...result,cart_updated:cartUpdated,direct_buy_now:directBuyNow});
              }
              if(result.state==='order_created')hideProgress();
              else {
                const retryAllowed=!express&&productionToken&&result.state==='payment_failed'&&result.failure?.terminal_uncollected===true&&result.payment_verified===false&&result.shopify_order_created===false;
                showPaymentOutcome(result.state,result.failure,retryAllowed);
                if(retryAllowed){
                  tokenAttempted=false;tokenInFlight=false;paymentAttemptLocked=false;
                  verifiedTokenPlan=null;lastAutoPreparedQuoteKey=null;
                  messageFrame({kind:'shopify-whop-verified-amount-reset-v1',payment_locked:false});
                  sendWhopBilling(true);
                  invalidateQuote();void quote();
                }
              }
              return;
            }
            if(result.state==='payment_verified'&&result.payment_verified===true&&!paymentVerified){paymentVerified=true;showProgress('Finalizing your order… You will be redirected automatically.',true);}
          }else if(response.status===401)break;
        }catch{}
        await new Promise(resolve=>setTimeout(resolve,Date.now()>=foregroundDeadline?10000:3000));
      }
      if(paymentVerified){
        hideProgress();
        showPaymentOutcome('payment_verified');
        messageFrame({kind:'shopify-whop-settlement-v1',intent_id:plan.intent,state:'payment_verified'});
        return;
      }
      if(!pendingShown){
        showPaymentOutcome('pending_timeout');
        messageFrame({kind:'shopify-whop-settlement-v1',intent_id:plan.intent,state:'pending_timeout',parent_outcome_visible:true});
      }
    };
    const messageFrame=data=>whopFrame.contentWindow?.postMessage(data,whopFrameOrigin);
    // Wallets tokenize only. Both wallet and card tokens enter the same
    // server-side CAS executor below; a canceled sheet never locks the order.
    let walletFrame=null,walletRevision=0,hideWallets=()=>{},regionalPreparing=false;
    const walletDiagnostic=(code,details={})=>{
      document.documentElement.dataset.whopWalletStatus=code;
      console.info('[Whop express]',code,details);
    };
    walletDiagnostic(productionToken?(q('#shopify-early-provider-card')?.dataset.expressPilot==='true'?'FRAME_STARTING':'EXPRESS_DISABLED'):'PRODUCTION_TOKEN_UNAVAILABLE');
    if(productionToken&&q('#shopify-early-provider-card')?.dataset.expressPilot==='true'){
      const contact=[...document.querySelectorAll('.left section')].find(el=>el.querySelector('.between h2')?.textContent.trim()==='Contact');
      if(contact){
        const panel=document.createElement('section');panel.id='shopify-express-pilot';panel.hidden=true;
        const heading=document.createElement('div');heading.textContent='Express checkout';heading.className='express-label';
        const frame=document.createElement('iframe');walletFrame=frame;
        frame.title='Whop official wallets';frame.setAttribute('allow','payment *');frame.referrerPolicy='no-referrer';
        frame.style.cssText='width:100%;border:0;display:block;height:48px';
        const separator=document.createElement('div');separator.textContent='OR';
        separator.style.cssText='text-align:center;color:#68727e;font-size:12px;margin:12px 0';
        const walletNotice=document.createElement('p');walletNotice.hidden=true;walletNotice.setAttribute('role','status');walletNotice.style.cssText='font-size:13px;line-height:1.4;color:#9f2929;margin:8px 0;text-align:left';
        panel.append(heading,frame,walletNotice,separator);contact.before(panel);
        const source=new URL(whopFrame.src);
        source.searchParams.set('express_checkout','1');source.searchParams.set('parent_origin',location.origin);
        let ready=false,mode=null,boot=null,bootRequest=null,regionalAbort=null,regionSerial=0;
        const frameTimeout=setTimeout(()=>{if(!ready)walletDiagnostic('FRAME_READY_TIMEOUT');},15000);
        const send=data=>frame.contentWindow?.postMessage(data,whopFrameOrigin);
        const postQuote=async(body,signal)=>{
          const response=await fetch(location.pathname+location.search,{
            method:'POST',credentials:'same-origin',cache:'no-store',signal,
            headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
          const data=await response.json();
          return {ok:response.ok,data};
        };
        const loadBoot=()=>{
          if(boot)return Promise.resolve(boot);
          if(!bootRequest)bootRequest=postQuote({wallet_bootstrap:true},AbortSignal.timeout(35000)).then(({ok,data})=>{
            if(!ok||data?.ok!==true){walletDiagnostic(['WALLET_BOOTSTRAP_DISABLED','WALLET_BOOTSTRAP_UNAVAILABLE','WALLET_TEMPLATE_UNAVAILABLE','WALLET_CART_UNAVAILABLE'].includes(data?.reason)?data.reason:'BOOTSTRAP_REJECTED');return null;}
            if(data.payment_enabled!==false||!Array.isArray(data.methods)||
              data.methods.length>2||new Set(data.methods).size!==data.methods.length||
              data.methods.some(m=>m!=='apple_pay'&&m!=='google_pay')){walletDiagnostic('BOOTSTRAP_INVALID');return null;}
            if(data.methods.length&&(!Number.isSafeInteger(data.initial_amount_cents)||data.initial_amount_cents<1||
              data.account_id!==source.searchParams.get('account')||data.currency!=='USD'||data.total_estimated!==true)){walletDiagnostic('BOOTSTRAP_QUOTE_INVALID');return null;}
            walletDiagnostic(data.methods.length?'BOOTSTRAP_READY':'TEMPLATE_NO_WALLETS',{methods:data.methods});
            boot=data;return boot;
          }).catch(()=>{walletDiagnostic('BOOTSTRAP_NETWORK_FAILED');return null;}).finally(()=>{bootRequest=null;});
          return bootRequest;
        };
        hideWallets=()=>{
          walletRevision++;mode=null;regionSerial=0;regionalAbort?.abort();walletNotice.hidden=true;panel.hidden=true;
          send({kind:'shopify-whop-verified-amount-reset-v1',payment_locked:tokenAttempted});
        };
        const idle=()=>!tokenAttempted&&!tokenInFlight&&!paymentAttemptLocked&&!regionalPreparing;
        const sync=async()=>{
          hideWallets();
          const rev=walletRevision,plan=verifiedTokenPlan;
          if(!ready||!idle())return;
          if(plan?.walletPolicy?.express_methods?.length){
            const email=billingFromShipping()?.email;
            if(typeof email!=='string'||!email.includes('@'))return;
            mode='verified';
            send({kind:'shopify-whop-wallet-quote-v1',revision:rev,intent_id:plan.intent,
              amount_cents:plan.amount,methods:plan.walletPolicy.express_methods,email});
            return;
          }
          if(complete(fieldData()))return;
          const data=await loadBoot();
          if(rev!==walletRevision||!ready||!idle()||complete(fieldData())||!data?.methods?.length)return;
          mode='regional';
          send({kind:'shopify-whop-wallet-bootstrap-v1',revision:rev,account_id:data.account_id,
            amount_cents:data.initial_amount_cents,methods:data.methods});
        };
        const applyWalletForm=form=>{
          const selectors={email:'input[placeholder="Email"]',firstName:'input[placeholder="First name"]',
            lastName:'input[placeholder="Last name"]',address1:'input[placeholder="Address"]',
            address2:'input[placeholder="Apartment, suite, etc."]',city:'input[placeholder="City"]',
            provinceCode:'select[aria-label="State"]',zip:'input[placeholder="ZIP code"]',
            phone:'input[aria-label="Phone number (United States +1)"]'};
          const billingSelectors={billingName:'#billing-name',billingAddress1:'#billing-line1',
            billingAddress2:'#billing-line2',billingCity:'#billing-city',billingProvinceCode:'#billing-state',billingZip:'#billing-zip'};
          const pairs=Object.entries({...selectors,...(form.billingSameAsShipping===false?billingSelectors:{})});
          for(const [key,selector] of pairs){
            const el=q(selector);
            if(!el||typeof form[key]!=='string'||form[key].length>250||
              (el.tagName==='SELECT'&&![...el.options].some(o=>o.value===form[key])))throw Error('WALLET_FORM_INVALID');
          }
          if(typeof form.billingSameAsShipping!=='boolean'||!sameBilling||!billingFields)throw Error('WALLET_BILLING_INVALID');
          for(const [key,selector] of pairs)q(selector).value=form[key];
          sameBilling.checked=form.billingSameAsShipping;billingFields.hidden=sameBilling.checked;
          for(const el of billingFields.querySelectorAll('input,select'))el.required=!sameBilling.checked;
          if(!complete(fieldData())||!billingComplete()||pairs.some(([key,selector])=>val(selector)!==form[key]))
            throw Error('WALLET_FORM_INCOMPLETE');
          shippingHandles=[...form.shippingHandles];methods.clear();methods.set(0,shippingHandles[0]);
          sendWhopBilling(true);
        };
        const settleCandidate=async m=>{
          const form=m.form,token=String(m.confirmation_token||'');
          if(!idle()||busy||intentPreparationInFlight||!boot?.methods.includes(form?.wallet_type)||
            form.wallet_final_quote!==true||!Number.isSafeInteger(form.wallet_amount_cents)||form.wallet_amount_cents<1||
            !Array.isArray(form.shippingHandles)||form.shippingHandles.length!==1||
            typeof form.shippingHandles[0]!=='string'||!form.shippingHandles[0]||
            form.shippingHandles[0].length>512||!/^ctok_[A-Za-z0-9]{1,160}$/.test(token))return;
          regionalPreparing=true;busy=true;intentPreparationInFlight=true;
          let submitted=false,existing=false;
          clearTimeout(autoQuoteTimer);clearTimeout(billingPrepareTimer);
          try{
            invalidateQuote();verifiedTokenPlan=null;hideWallets();applyWalletForm(form);
            const seq=quoteSequence,billRev=billingRevision;
            const current=()=>seq===quoteSequence&&billRev===billingRevision&&!paymentAttemptLocked&&!tokenAttempted;
            const payload={...fieldData(),...billingSnapshot(),shippingHandles:[...shippingHandles],discountCode:'',
              wallet_final_quote:true,wallet_type:form.wallet_type,wallet_amount_cents:form.wallet_amount_cents};
            freezeBuyerFields();showProgress('Verifying final shipping, tax and payment amount…');
            const first=await postQuote(payload,AbortSignal.timeout(60000)),quoted=first.data;
            if(!current()||!first.ok||quoted?.ready!==true||quoted.payment_reconciliation_ready!==true||
              quoted.total_estimated!==false||quoted.total_cents!==payload.wallet_amount_cents||
              !Array.isArray(quoted.quote_blockers)||quoted.quote_blockers.length||
              quoted.shipping_groups?.length!==1||quoted.shipping_groups[0].selected_handle!==payload.shippingHandles[0])
              throw Error('WALLET_FINAL_QUOTE_CHANGED');
            renderQuote(quoted);prepare.disabled=true;freezeBuyerFields();
            const second=await postQuote({...payload,prepare_intent:true},AbortSignal.timeout(60000)),plan=second.data;
            if(plan?.reason==='EXISTING_PAYMENT_REQUIRES_RECONCILIATION'){existing=true;throw Error('EXISTING_PAYMENT');}
            if(!current()||!second.ok||plan?.ok!==true||plan.production_payment_ready!==true||
              plan.currency!=='USD'||plan.amount_cents!==payload.wallet_amount_cents||
              !/^ci_[a-f0-9]{56}$/.test(plan.intent_id||'')||!/^\d{10,12}\.[a-f0-9]{64}$/.test(plan.quote_proof||'')||
              plan.wallet_policy?.verified!==true||!Array.isArray(plan.wallet_policy.express_methods)||
              !plan.wallet_policy.express_methods.includes(payload.wallet_type))throw Error('WALLET_FINAL_PLAN_CHANGED');
            verifiedTokenPlan={intent:plan.intent_id,amount:plan.amount_cents,proof:plan.quote_proof,walletPolicy:plan.wallet_policy};
            submitted=submitVerifiedToken(verifiedTokenPlan,token,true)===true;
          }catch{
            // A rejected candidate was never sent to the payment executor.
          }finally{
            regionalPreparing=false;busy=false;intentPreparationInFlight=false;
            pendingQuote=false;pendingIntentPreparation=false;
            if(!submitted&&!tokenAttempted){
              restoreBuyerFields();hideProgress();invalidateQuote();
              if(existing){paymentAttemptLocked=true;presentExistingPayment();}
              else{
                setStatus('Wallet payment was not submitted. Review the final amount and authorize again.','error');
                setPaymentHint('Wallet payment was not submitted. Review delivery details before paying.','error');
                if(complete(fieldData()))void quote();else void sync();
              }
            }
          }
        };
        window.addEventListener('shopify-whop-token-plan-ready',()=>queueMicrotask(sync));
        window.addEventListener('shopify-whop-token-plan-invalidated',()=>{
          hideWallets();if(!regionalPreparing)queueMicrotask(sync);
        });
        window.addEventListener('message',event=>{
          if(event.source!==frame.contentWindow||event.origin!==whopFrameOrigin)return;
          const m=event.data;
          if(m?.kind==='shopify-whop-wallet-frame-ready-v1'){ready=true;clearTimeout(frameTimeout);walletDiagnostic('FRAME_READY');void sync();return;}
          if(m?.revision!==walletRevision||!idle())return;
          if(m.kind==='shopify-whop-wallet-diagnostic-v1'&&mode){
            if(m.code==='WALLET_CONTEXT'){
              const c=m.context||{};
              walletDiagnostic('WALLET_CONTEXT',{secure:c.secure===true,embedded:c.embedded===true,
                payment_permission:['allowed','blocked','unknown'].includes(c.payment_permission)?c.payment_permission:'unknown',
                payment_request:c.payment_request===true,apple_pay_session:c.apple_pay_session===true});
              return;
            }
            const launchCodes=['WALLET_LAUNCH_STARTED','WALLET_LAUNCH_PENDING','WALLET_LAUNCH_CANCELLED','WALLET_LAUNCH_FAILED','WALLET_TOKEN_HANDED_OFF'];
            if(launchCodes.includes(m.code)&&['apple_pay','google_pay'].includes(m.method)){
              const reasons=['AbortError','NotAllowedError','NotSupportedError','SecurityError','InvalidStateError','TypeError','WALLET_NOT_AVAILABLE','WALLET_CANDIDATE_UNVERIFIED','WALLET_FINAL_ADDRESS_CHANGED','WALLET_TOKEN_INVALID_OR_STALE','SDK_REJECTED'];
              const reason=reasons.includes(m.reason)?m.reason:'unknown';
              walletDiagnostic(m.code,{method:m.method,reason,activation:m.activation===true});
              const name=m.method==='apple_pay'?'Apple Pay':'Google Pay';
              const messages={WALLET_LAUNCH_PENDING:'Waiting for '+name+'…',WALLET_LAUNCH_FAILED:'Unable to continue with '+name+'. Please try again or choose another payment method.',WALLET_LAUNCH_CANCELLED:'Payment cancelled.'};
              walletNotice.style.color=m.code==='WALLET_LAUNCH_FAILED'?'#9f2929':'#68727e';
              walletNotice.textContent=messages[m.code]||'';walletNotice.hidden=!walletNotice.textContent;return;
            }
            const codes=['SDK_NOT_READY','SDK_READY','WALLETS_AVAILABLE','NO_DEVICE_WALLETS','SHIPPING_CALLBACKS_UNAVAILABLE','WALLET_OPTIONS_INVALID','SDK_INITIALIZATION_FAILED','WALLET_ART_FAILED'];
            const filter=a=>Array.isArray(a)?a.filter(t=>t==='apple_pay'||t==='google_pay').slice(0,2):[];
            if(codes.includes(m.code))walletDiagnostic(m.code,{available:filter(m.available),art_available:filter(m.art_available)});
            return;
          }
          if(mode==='regional'&&m.kind==='shopify-whop-wallet-region-request-v1'){
            if(!Number.isSafeInteger(m.request_id)||m.request_id<=regionSerial||m.request_id>10000)return;
            regionSerial=m.request_id;regionalAbort?.abort();const ac=new AbortController();regionalAbort=ac;
            const a=m.region||{},rev=walletRevision,id=m.request_id;
            void (async()=>{
              let result={ok:false};
              try{
                result=await postQuote({wallet_regional_quote:true,country:a.country,city:a.city,state:a.state,
                  postal_code:a.postal_code,shipping_option:a.shipping_option},ac.signal);
              }catch{}
              if(!ac.signal.aborted&&mode==='regional'&&rev===walletRevision&&idle())
                send({kind:'shopify-whop-wallet-region-result-v1',revision:rev,request_id:id,
                  ok:result.ok&&result.data?.ok===true,quote:result.data});
            })();return;
          }
          if(mode==='regional'&&m.kind==='shopify-whop-wallet-final-candidate-v1'){void settleCandidate(m);return;}
          if(m.kind!=='shopify-whop-wallet-layout-v1'||
            (mode==='verified'&&m.intent_id!==verifiedTokenPlan?.intent)||
            (mode==='regional'&&m.intent_id!=null)||!mode)return;
          if(m.height!==0&&m.height!==48)return;
          panel.hidden=m.height===0;
          if(m.height===48)walletDiagnostic('WALLET_VISIBLE');
        });
        frame.src=source.href;
      }else walletDiagnostic('CONTACT_SECTION_NOT_FOUND');
    }

    presentExistingPayment=()=>{
      restoreBuyerFields();
      showPaymentOutcome('review_required');
      messageFrame({kind:'shopify-whop-verified-amount-reset-v1',payment_locked:true});
    };
    window.addEventListener('shopify-whop-token-plan-invalidated',()=>{
      verifiedTokenPlan=null;
      messageFrame({kind:'shopify-whop-verified-amount-reset-v1',
        payment_locked:tokenAttempted});
    });
    window.addEventListener('message',event=>{
      if(event.origin!==whopFrameOrigin||
         event.source!==whopFrame.contentWindow||
         event.data?.kind!=='whop-card-details-ready-v1'||
         !verifiedTokenPlan)return;
      messageFrame({kind:'shopify-whop-verified-amount-v1',
        intent_id:verifiedTokenPlan.intent,
        amount_cents:verifiedTokenPlan.amount,
        wallet_policy:verifiedTokenPlan.walletPolicy,
        payment_locked:tokenAttempted});
    });
    window.addEventListener('shopify-whop-token-plan-ready',event=>{
      const d=event.detail||{};
      if(!/^ci_[a-f0-9]{56}$/.test(String(d.intent_id||''))||
         !Number.isSafeInteger(d.amount_cents)||d.amount_cents<=0||
         !/^\d{10,12}\.[a-f0-9]{64}$/.test(String(d.quote_proof||'')))
        return;
      verifiedTokenPlan={intent:d.intent_id,amount:d.amount_cents,
        proof:d.quote_proof,walletPolicy:d.wallet_policy?.verified===true?{...d.wallet_policy,express_methods:['google_pay'].filter(method=>Array.isArray(d.wallet_policy.express_methods)&&d.wallet_policy.express_methods.includes(method))}:null};
      // A submitted token locks this page against a second charge, even
      // after an address edit creates another ci_. Manual reconciliation
      // or a fresh page is required instead of silent retry.
      sendWhopBilling();
      messageFrame({kind:'shopify-whop-verified-amount-v1',
        intent_id:d.intent_id,amount_cents:d.amount_cents,
        wallet_policy:verifiedTokenPlan.walletPolicy,
        payment_locked:tokenAttempted});
      if(!tokenAttempted){setStatus('');setPaymentHint('');}
    });
    const submitVerifiedToken=(plan,token,walletSource)=>{
      if(!plan||!/^ctok_[A-Za-z0-9]{1,160}$/.test(token)||tokenAttempted||tokenInFlight||paymentAttemptLocked)return false;
      tokenAttempted=true;tokenInFlight=true;paymentAttemptLocked=true;
      hideWallets();
      if(walletSource)messageFrame({kind:'shopify-whop-verified-amount-reset-v1',payment_locked:true});
      cartBeforePayment=captureCart();
      clearTimeout(preparationTimer);
      showProgress('Submitting your payment…');
      // Freeze the submitted customer and shipping form; its immutable ledger owns the receipt.
      freezeBuyerFields();
      // Token is ephemeral and used once. Do not log, store, or retry it.
      void (async()=>{
        let result;
        try{
          const url=new URL(location.href);
          url.pathname='/a/checkouts/proxy/sandbox-payment-token';
          if(productionToken)url.pathname='/a/checkouts/proxy/production-payment-token';
          const response=await fetch(url.pathname+url.search,{
            method:'POST',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(60000),
            headers:{'Content-Type':'application/json'},
            body:JSON.stringify({intent_id:plan.intent,
              quote_proof:plan.proof,confirmation_token:token})
          });
          result=await response.json();
          if(!response.ok||result.ok!==true)
            result={ok:false,reason:String(result.reason||'PAYMENT_OUTCOME_REQUIRES_REVIEW'),stage:result.stage,provider_status:result.provider_status,provider_error_code:result.provider_error_code};
        }catch{
          result={ok:false,reason:'PAYMENT_OUTCOME_UNKNOWN_DO_NOT_RETRY'};
        }finally{
          tokenInFlight=false;
          messageFrame({kind:'shopify-whop-token-result-v1',
            intent_id:plan.intent,ok:result?.ok===true,
            reason:result?.reason||null,parent_outcome_visible:result?.ok!==true&&result?.reason!=='PAYMENT_OUTCOME_UNKNOWN_DO_NOT_RETRY',
            payment_id:result?.ok===true?result.payment_id||null:null});
          if(result?.ok===true){showProgress('Verifying your payment…');void pollSettlement(plan);}
          else if(result?.reason==='PAYMENT_OUTCOME_UNKNOWN_DO_NOT_RETRY'){
            showProgress('Checking your payment status…');void pollSettlement(plan);
          }else showPaymentOutcome('review_required',result);
        }
      })();
      return true;
    };
    window.addEventListener('message',event=>{
      const walletSource=!!walletFrame&&event.source===walletFrame.contentWindow;
      if(event.origin!==whopFrameOrigin||
         (!walletSource&&event.source!==whopFrame.contentWindow)||
         event.data?.kind!=='shopify-whop-confirmation-token-v1')return;
      const plan=verifiedTokenPlan;
      if(walletSource&&(!productionToken||event.data.revision!==walletRevision||
        event.data.amount_cents!==plan?.amount||!plan?.walletPolicy?.express_methods?.length))return;
      const token=String(event.data.confirmation_token||'');
      if(!plan||event.data.intent_id!==plan.intent||
         !/^ctok_[A-Za-z0-9]{1,160}$/.test(token)||
         tokenAttempted||tokenInFlight||regionalPreparing)return;
      submitVerifiedToken(plan,token,walletSource);
    });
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
      h.textContent = groups.length > 1 ? 'Shipment ' + (group.group_index + 1) : '';
      if(groups.length===1)h.hidden=true;
      h.style.cssText = 'font-weight:600;margin-bottom:9px';
      wrapper.append(h);
      if(!Array.isArray(group.options)||!group.options.length){
        const noMethods=document.createElement('p');
        noMethods.textContent='Shopify has no available delivery methods for this shipment and address.';
        wrapper.append(noMethods);shipping.append(wrapper);continue;
      }
      const chosen=group.options.some(o=>o.handle===methods.get(group.group_index))?
        methods.get(group.group_index):
        group.options.some(o=>o.handle===group.selected_handle)?
          group.selected_handle:
          (group.options.length===1?group.options[0].handle:null);
      for (const option of group.options) {
        const label = document.createElement('label');
        label.className='reference-shipping-option';
        label.style.cssText = 'display:flex;gap:13px;align-items:center;padding:16px 14px;cursor:pointer';
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'v26-shipping-' + group.group_index;
        radio.value = option.handle;
        radio.checked = chosen === option.handle;
        radio.disabled = paymentAttemptLocked;
        radio.addEventListener('change', () => {
          if(paymentAttemptLocked){showShipping(groups);return;}
          invalidateQuote();
          methods.set(group.group_index, option.handle);
          const ordered = groups.map(g=>{
            const previous=methods.get(g.group_index);
            return g.options.some(o=>o.handle===previous) ? previous :
              g.options.some(o=>o.handle===g.selected_handle)?g.selected_handle:
              (g.options.length===1?g.options[0].handle:'');
          });
          shippingHandles=ordered;
          if(ordered.every(Boolean))quote();
          else setStatus('Select a delivery method for each shipment to verify the final amount.');
        });
        const name = document.createElement('span');
        name.textContent = option.title;
        name.style.flex = '1';
        const price = document.createElement('span');
        price.textContent = 'USD '+money(option.price_cents);
        label.append(radio,name,price);
        wrapper.append(label);
      }
      shipping.append(wrapper);
    }
  }
  if(productionLive)window.addEventListener('shopify-dynamic-quote-invalidated',()=>window.dispatchEvent(new Event('shopify-whop-token-plan-invalidated')));
  function clearWhop() {
    if(productionLive)return;
    // The independent $1 Sandbox Elements receipt test must survive Shopify address/quote changes.
    if (q('.embed[data-initial-sandbox-preview="true"] #whop-sandbox-elements')) return;
    whopLoadSequence++;
    whopMountKey = null;
    if (whopNode) {whopNode.remove();whopNode = null;}
    const previewShell=q('.embed[data-initial-sandbox-preview="true"]');
    if(previewShell) previewShell.removeAttribute('data-initial-sandbox-preview');
    if (whopLoader) {
      whopLoader.onload = null;
      whopLoader.onerror = null;
      whopLoader.remove();
      whopLoader = null;
    }
    const target = q('.embed');
    if (target) {
      target.replaceChildren();
      target.style.height = '';
      target.style.display = 'none';
      target.removeAttribute('data-provider-mounted');
    }
    if (payment) for (const selector of ['.payment-choice','.secondary-choice']) {
      const el = payment.querySelector(selector);
      if (el) el.hidden = false;
    }
    const express=q('.express');
    if (express) express.hidden = productionLive;
    const pay=q('.pay');
    if (pay) pay.hidden = false; // Remains disabled (not a real payment button).
  }
  function mountWhop(data) {
    if (q('.embed[data-initial-sandbox-preview="true"] #whop-sandbox-elements')) return;
    const plan=String(data.whop_test_plan_id||'');
    if (!data.ready || !data.payment_reconciliation_ready ||
      !data.whop_payment_ready || data.whop_test_environment!=='sandbox' ||
      data.total_estimated || !/^plan_[A-Za-z0-9]+$/.test(plan)) return;
    const fields=fieldData();
    const mountKey=[plan,String(data.total_cents),fields.email,
      fields.firstName,fields.lastName].join('|');
    if (whopNode && whopNode.isConnected && whopMountKey===mountKey) return;
    clearWhop();
    const target=q('.embed');
    if (!target) return;
    const sequence=whopLoadSequence;
    whopMountKey=mountKey;
    const node=document.createElement('div');
    node.className='whop-checkout-embed';
    node.setAttribute('data-whop-checkout-plan-id',plan);
    node.setAttribute('data-whop-checkout-theme','light');
    node.setAttribute('data-whop-checkout-environment','sandbox');
    node.setAttribute('data-whop-checkout-prefill-email',fields.email);
    node.setAttribute('data-whop-checkout-prefill-name',
      [fields.firstName,fields.lastName].filter(Boolean).join(' '));
    node.style.cssText='width:100%;min-height:410px';
    target.replaceChildren(node);
    target.style.height='auto';
    target.setAttribute('data-provider-mounted','true');
    whopNode=node;
    if (payment) for (const selector of ['.payment-choice','.secondary-choice']) {
      const el=payment.querySelector(selector);
      if (el) el.hidden=true;
    }
    const express=q('.express');
    if (express) express.hidden=true;
    const pay=q('.pay');
    if (pay) pay.hidden=true;
    setStatus('Whop Sandbox plan verified. Loading official payment component...','verified');
    setPaymentHint('Loading official Whop Sandbox checkout. Use sandbox test methods only.','verified');
    const script=document.createElement('script');
    script.src='https://js.whop.com/static/checkout/loader.js';
    script.async=true;
    script.defer=true;
    script.onload=()=>{
      if(sequence!==whopLoadSequence || whopNode!==node) return;
      setStatus('Whop SDK script loaded. Waiting for the provider checkout to become available; payment readiness is not yet confirmed.','waiting');
      setPaymentHint('Whop controls the payment form. If it says checkout unavailable, verify the Sandbox Plan status in /dashboard.','waiting');
    };
    script.onerror=()=>{
      if(sequence!==whopLoadSequence || whopNode!==node) return;
      clearWhop();
      setStatus('Whop payment SDK could not load. Check browser extensions or content security restrictions.','error');
      setPaymentHint('The official Whop component failed to load. No payment was attempted.','error');
    };
    whopLoader=script;
    document.head.append(script);
  }
  function invalidateQuote() {
    if(quoteOnly){
      quoteSequence++;lastQuote=null;prepare.disabled=true;
      const rows=[...document.querySelectorAll('.totalrow')];
      for(const [label,value] of [['Shipping','Select a method'],['Estimated taxes','Not calculated']]){const row=rows.find(r=>r.textContent.trim().startsWith(label));if(row)row.lastElementChild.textContent=value;}
      const total=q('.grand span:last-child');if(total)total.textContent=initialTotal;
      q('#v27-verified-discount')?.remove();setStatus('');setPaymentHint('');return;
    }
    window.dispatchEvent(new Event('shopify-dynamic-quote-invalidated'));
    if(productionLive){lastQuote=null;lastAutoPreparedQuoteKey=null;pendingIntentPreparation=false;}
    prepare.disabled=true;
    prepareInfo.textContent='Updating Shopify final amount automatically; checkout intent temporarily unavailable.';
    quoteSequence++;
    clearWhop();
    if (payment) payment.setAttribute('data-quote-verified','false');
    setStatus('Details changed. Shopify will recalculate the final amount automatically.');
    setPaymentHint('Payment is paused until Shopify confirms the new shipping, tax and discount total.');
  }
  function renderQuote(data) {
    lastQuote = data;
    prepare.disabled=quoteOnly||!(data.ready===true && data.payment_reconciliation_ready===true &&
      data.total_estimated===false && !(data.quote_blockers||[]).length);
    prepareInfo.textContent=prepare.disabled ?
      'Checkout intent unavailable until Shopify has verified shipping, tax, discounts and final amount.' :
      'Final Shopify amount verified. You may prepare a durable checkout intent; no payment is charged.';
    if (!data.shipping_groups) return;
    for (const group of data.shipping_groups) {
      const valid=group.options.some(o=>o.handle===methods.get(group.group_index));
      const selected=group.options.find(o=>o.handle===group.selected_handle);
      if(!valid){
        if(selected)methods.set(group.group_index,selected.handle);
        else if(group.options.length===1)methods.set(group.group_index,group.options[0].handle);
        else methods.delete(group.group_index);
      }
    }
    showShipping(data.shipping_groups);
    // A Shopify-selected delivery option can appear checked even though it has
    // not been included in our next quote request. Submit it explicitly once.
    // If no option was selected, auto-select only an unambiguous single option.
    const wanted = data.shipping_groups.map(group => {
      const selected = group.options.some(o => o.handle === group.selected_handle)
        ? group.selected_handle : null;
      const choice=methods.get(group.group_index);
      return group.options.some(o=>o.handle===choice)?choice:
        selected || (group.options.length === 1 ? group.options[0].handle : '');
    });
    const requestKey = JSON.stringify({
      address: fieldData(), discount: '', handles: wanted
    });
    if (wanted.length && wanted.every(Boolean) &&
      JSON.stringify(wanted) !== JSON.stringify(shippingHandles) &&
      requestKey !== autoShippingAttempt) {
      autoShippingAttempt = requestKey;
      prepare.disabled=true;
      lastQuote=null;
      shippingHandles = wanted;
      setStatus('Confirming selected delivery method and final Shopify total...');
      quote();
      return;
    }
    const rows = [...document.querySelectorAll('.totalrow')];
    const shipRow = rows.find(r => r.textContent.trim().startsWith('Shipping'));
    const taxRow = rows.find(r => r.textContent.trim().startsWith('Estimated taxes'));
    if (shipRow) shipRow.lastElementChild.textContent =
      data.shipping_cents === null ? 'Select a method' : money(data.shipping_cents);
    if (taxRow) taxRow.lastElementChild.textContent =
      data.tax_amount_verified && Number.isSafeInteger(data.tax_cents)
        ? money(data.tax_cents) : 'Calculated by Shopify (unverified)';
    const discountRow=q('#v27-verified-discount');
    if (discountRow) discountRow.remove();
    if(data.discount_amount_verified && data.discount_cents>0){
      const totalRows=q('.totals');
      const newRow=document.createElement('div');
      newRow.id='v27-verified-discount';
      newRow.className='totalrow';
      const caption=document.createElement('span');
      caption.textContent='Discounts';
      const amount=document.createElement('span');
      amount.textContent='-'+money(data.discount_cents);
      newRow.append(caption,amount);
      totalRows?.insertBefore(newRow,totalRows.querySelector('.grand'));
    }
    const total = q('.grand span:last-child');
    if (total && Number.isSafeInteger(data.total_cents)) total.textContent = 'USD ' + money(data.total_cents) + (data.total_estimated ? ' (estimated)' : '');

    if(quoteOnly){
      setStatus(data.total_estimated?'Shopify total is estimated.':data.payment_reconciliation_ready?'':'Shopify quote is not fully verified.',data.payment_reconciliation_ready?'verified':'waiting');
      return;
    }
    if(paymentAttemptLocked){prepare.disabled=true;setStatus('');setPaymentHint('');return;}
    if(productionLive){
      setStatus(data.payment_reconciliation_ready?'Preparing secure payment…':'Waiting for the verified Shopify final amount.');
      return;
    }
    status.dataset.state=data.payment_reconciliation_ready?'verified':'waiting';
    status.textContent = data.total_estimated ?
      'Shopify total is estimated. Payment unavailable.' :
      data.payment_reconciliation_ready ?
        'Shopify shipping, tax and discounts reconciled. Whop plan still requires exact match.' :
        'Shopify quote received. Tax/discount breakdown is not fully verified; paid order import remains disabled.';
    if (payment) payment.setAttribute('data-quote-verified',data.ready ? 'true' : 'false');
    if (data.whop_test_plan_id && data.payment_reconciliation_ready &&
        data.whop_payment_ready && data.whop_test_environment==='sandbox')
      mountWhop(data);
    else {
      clearWhop();
      if (data.total_estimated) {
        const reasons=Array.isArray(data.quote_blockers) ? data.quote_blockers : [];
        const details=[
          reasons.includes('SHIPPING_SELECTION_UNCONFIRMED') ? 'shipping is not confirmed' : '',
          reasons.includes('SHOPIFY_TAX_UNVERIFIED') ? 'tax is unverified' : '',
          reasons.includes('SHOPIFY_DUTIES_UNVERIFIED') ? 'duties are unverified' : '',
          reasons.includes('SHOPIFY_DISCOUNTS_UNVERIFIED') ? 'discount breakdown is unverified' : '',
          reasons.includes('CART_AMOUNT_EQUATION_MISMATCH') ? 'amounts do not reconcile' : '',
          reasons.includes('DRAFT_CALCULATION_REQUIRES_WRITE_DRAFT_ORDERS') ? 'Shopify app must be granted write_draft_orders access' : '',
          reasons.includes('DRAFT_FINANCIAL_RECONCILIATION_FAILED') ? 'Shopify independent calculation disagrees with the cart' : '',
          reasons.includes('DRAFT_CALCULATION_REJECTED') ? 'Shopify declined independent tax calculation' : ''
        ].filter(Boolean);
        status.textContent='Shopify still marks the total as estimated' +
          (details.length ? ' ('+details.join('; ')+')' : '') +
          '. Whop payment stays disabled until Shopify confirms the final amount.';
      }
      else if (!data.payment_reconciliation_ready)
        status.textContent='Shopify shipping, tax, duties or discounts have not reconciled; payment remains unavailable.';
      else if(data.whop_test_reason==='CHECKOUT_REQUIRES_EXACT_SAVED_INTENT')
        status.textContent='Preparing secure payment…';
      else if(data.whop_test_reason==='WHOP_EMBED_TEST_DISABLED')
        status.textContent='Whop Sandbox checkout is disabled for this store. Enable the embed test in /dashboard.';
      else if(data.whop_test_reason==='WHOP_PROFILE_DISABLED')
        status.textContent='Linked Whop profile is not enabled in /dashboard.';
      else if(data.whop_test_reason==='TEST_ONLY_REQUIRES_WHOP_SANDBOX_ACCOUNT')
        status.textContent='Payment test is sandbox-only. The linked Whop profile must use genuine Sandbox credentials and a matching plan in /dashboard.';
      else if(data.whop_test_reason)
        status.textContent='Whop checkout unavailable: '+data.whop_test_reason;
      else if(data.ready && !data.payment_reconciliation_ready)
        status.textContent='Whop checkout locked: shipping, tax or discounts do not yet reconcile.';
      else if(data.ready)
        status.textContent='Whop checkout waiting for a matching configured plan.';
      setPaymentHint(data.total_estimated ?
        'Waiting for Shopify price verification. Complete the Shopify draft calculation and Whop Sandbox configuration if needed.' :
        !data.payment_reconciliation_ready ? 'Shipping, tax, duty and discount totals must reconcile before payment.' :
        data.ready ? '' :
        'Choose a shipping method. Shopify will update the verified total automatically.');
    }

  }
  async function quote() {
    if (busy) {pendingQuote=true;return;}
    const f = fieldData();
    sendWhopBilling();
    if (!complete(f)) {
      const missing=[['email',f.email.includes('@')],['last name',f.lastName],['street address',f.address1],['city',f.city],['state',f.provinceCode],['ZIP code',f.zip.length>=3]].filter(x=>!x[1]).map(x=>x[0]);
      setStatus('Complete delivery details: '+missing.join(', ')+'.','error');
      if(productionLive)setPaymentHint('Complete delivery details: '+missing.join(', ')+'.','error');
      // Auto-requote must never steal focus while customers are typing.
      return;
    }
    busy = true;
    const requestSequence=++quoteSequence;
    setStatus('Checking shipping and tax with Shopify...');
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),60000);
    try {
      const body = {...f,shippingHandles,discountCode:''};
      const response = await fetch(window.location.pathname + window.location.search,{
        method:'POST',credentials:'same-origin',cache:'no-store',signal:controller.signal,
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify(body)
      });
      let data;
      try{data=await response.json();}catch(e){if(e?.name==='AbortError')throw e;if(requestSequence===quoteSequence)setStatus('Delivery quote returned an invalid response (HTTP '+response.status+'). Edit your address to retry.','error');return;}
      if (requestSequence !== quoteSequence) return; // Avoid outdated payment plans.
      if (!response.ok) {
        setStatus(data.reason || data.error || 'Unable to calculate shipping.','error');
        return;
      }
      renderQuote(data);
      // Verified quotes automatically prepare their one-time Shopify ci_.
      // No charge occurs here; only the separately verified Whop plan can
      // mount genuine provider card fields. Never auto-retry unknown outcomes.
      if(!quoteOnly && !paymentAttemptLocked && !prepare.disabled && billingComplete() && data.payment_reconciliation_ready===true &&
         data.total_estimated===false && !(data.quote_blockers||[]).length){
        const verifiedKey=JSON.stringify({total:data.total_cents,
          buyer:{...fieldData(),...billingSnapshot()},shippingHandles:[...shippingHandles],
          discount:''});
        if(intentPreparationInFlight){pendingIntentPreparation=true;}
        else if(lastAutoPreparedQuoteKey!==verifiedKey){
          lastAutoPreparedQuoteKey=verifiedKey;
          queueMicrotask(()=>{
            if(lastQuote===data && !prepare.disabled &&
               lastAutoPreparedQuoteKey===verifiedKey)
              prepare.click();
          });
        }
      }
    } catch(e) {
      if(requestSequence===quoteSequence)setStatus(e?.name==='AbortError'?'Delivery quote timed out. Edit your address to retry.':'Unable to reach the Shopify delivery quote service. Edit your address to retry.','error');
    } finally {
      clearTimeout(timeout);
      busy = false;
      if(pendingQuote){pendingQuote=false;quote();}
    }
  }
  prepare.addEventListener('click',async()=>{
    if(quoteOnly || paymentAttemptLocked || prepare.disabled || !lastQuote?.payment_reconciliation_ready)return;
    if(intentPreparationInFlight){pendingIntentPreparation=true;return;}
    if(!billingComplete()){
      prepareInfo.textContent='Complete the separate billing address before continuing.';
      q('#billing-address-fields input:invalid')?.focus();return;
    }
    intentPreparationInFlight=true;pendingIntentPreparation=false;
    prepare.disabled=true;
    if(productionLive)setPaymentHint('Verifying the updated payment amount…');
    const preparedBillingRevision=billingRevision,preparedQuoteSequence=quoteSequence;
    prepareInfo.textContent='Saving verified checkout intent in Shopify (no Whop payment)...';
    try {
      const body={...fieldData(),...billingSnapshot(),shippingHandles,
        discountCode:'',prepare_intent:true};
      const resp=await fetch(window.location.pathname+window.location.search,{
        method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
      });
      const result=await resp.json();
      if(paymentAttemptLocked||preparedBillingRevision!==billingRevision||(productionLive&&preparedQuoteSequence!==quoteSequence)){
        prepareInfo.textContent='Checkout details changed while preparing. The old checkout will not be used.';
        if(productionLive&&!paymentAttemptLocked){
          // A superseded preparation must not suppress the latest verified quote.
          lastAutoPreparedQuoteKey=null;
          pendingIntentPreparation=true;
        }
        return;
      }
      if(productionLive){
        if(resp.ok&&result.ok===true&&result.production_payment_ready===true&&result.currency==='USD'&&result.amount_cents===lastQuote?.total_cents&&/^ci_[a-f0-9]{56}$/.test(result.intent_id||'')&&/^\d{10,12}\.[a-f0-9]{64}$/.test(result.quote_proof||'')){
          window.dispatchEvent(new CustomEvent('shopify-whop-token-plan-ready',{detail:{intent_id:result.intent_id,amount_cents:result.amount_cents,quote_proof:result.quote_proof,wallet_policy:result.wallet_policy}}));
        }else{
          const reason=typeof result.reason==='string'&&/^[A-Z][A-Z0-9_]{2,95}$/.test(result.reason)?result.reason:
            !resp.ok?'PREPARATION_HTTP_'+resp.status:
            result.amount_cents!==lastQuote?.total_cents?'QUOTE_AMOUNT_MISMATCH':'PAYMENT_READINESS_UNCONFIRMED';
          const stage=['intent','plan','readiness','release'].includes(result.stage)?result.stage:'preparation';
          if(reason==='EXISTING_PAYMENT_REQUIRES_RECONCILIATION'){
            paymentAttemptLocked=true;
            presentExistingPayment();
          }else{
            setStatus('Secure payment not available for this quote. Reference: '+stage+' / '+reason,'error');
            setPaymentHint('Payment is unavailable for the updated amount. Reference: '+stage+' / '+reason,'error');
          }
        }
        return;
      }
      if(resp.ok && result.ok===true && result.intent_id){
        const planReady=result.state==='variant_created'&&
          /^plan_[A-Za-z0-9]+$/.test(result.sandbox_variant_id||'')&&
          result.variant_amount_cents===result.amount_cents;
        prepareInfo.textContent=planReady?
          'Shopify checkout intent verified: '+result.intent_id+
          ' · '+money(result.amount_cents)+' USD · Sandbox Plan '+result.sandbox_variant_id+
          ' already linked. Payment is not enabled.' :
          'Shopify checkout intent verified: '+result.intent_id+
          ' · '+money(result.amount_cents)+' USD · Preparing its own matching Whop Sandbox Plan automatically. No payment has been attempted.';
        window.dispatchEvent(new CustomEvent('shopify-dynamic-intent-ready',{
          detail:{
            intent_id:result.intent_id,state:result.state||'quoted',
            buyer:fieldData(),shippingHandles:[...shippingHandles],
            quote_proof:result.quote_proof||null,
            sandbox_variant_id:result.sandbox_variant_id||null,
            variant_amount_cents:result.variant_amount_cents??null,
            checkout_id:result.checkout_id||null,
            amount_cents:result.amount_cents,
            checkout_amount_cents:result.checkout_amount_cents||null,
            currency:result.currency
          }
        }));
      }else{
        prepareInfo.textContent='Unable to prepare checkout intent: '+
          String(result.reason||result.error||resp.status);
      }
    }catch{
      prepareInfo.textContent='Checkout intent state is uncertain. Do not retry payment; refresh status first.';
      if(productionLive)setPaymentHint('Unable to verify the updated payment amount. No new payment was submitted. Refresh the checkout if the problem persists.','error');
    }finally{
      intentPreparationInFlight=false;
      prepare.disabled=paymentAttemptLocked||!(lastQuote?.ready && lastQuote.payment_reconciliation_ready &&
        lastQuote.total_estimated===false && !(lastQuote.quote_blockers||[]).length);
      // Only prepare the latest verified quote once the older preparation has settled.
      // Never retry a charge, and never auto-repeat an uncertain unchanged intent.
      if(productionLive&&pendingIntentPreparation&&!busy&&!pendingQuote&&!prepare.disabled&&billingComplete()&&!paymentAttemptLocked){
        pendingIntentPreparation=false;
        if(preparedQuoteSequence!==quoteSequence||preparedBillingRevision!==billingRevision){
          lastAutoPreparedQuoteKey=JSON.stringify({total:lastQuote.total_cents,buyer:{...fieldData(),...billingSnapshot()},shippingHandles:[...shippingHandles],discount:''});
          const resumeQuote=lastQuote,resumeSequence=quoteSequence,resumeBilling=billingRevision;
           queueMicrotask(()=>{if(lastQuote===resumeQuote&&quoteSequence===resumeSequence&&billingRevision===resumeBilling&&!prepare.disabled&&!intentPreparationInFlight&&!paymentAttemptLocked)prepare.click();});
        }
      }
      // If billing changed during an in-flight server write, the old response
      // was discarded. The new ci_ needs a fresh confirmation cycle.
      if(preparedBillingRevision!==billingRevision && billingComplete())
        scheduleBillingIntent();
    }
  });
  function scheduleAutoQuote() {
    clearTimeout(autoQuoteTimer);
    autoQuoteTimer = setTimeout(() => {
      if(quoteOnly){prepare.hidden=true;prepareInfo.hidden=true;paymentHint.hidden=true;}
  if (complete(fieldData())) quote();
    }, 650);
  }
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
        sendWhopBilling();
        invalidateQuote();
        shippingHandles = [];
        methods.clear();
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
  // Address paste suggestions work without a paid address provider.
  function parseFullUSAddress(value){
    const raw=String(value||'').trim().replace(/\s+/g,' ');
    const end=raw.match(/(?:,\s*|\s+)([A-Za-z]{2})\s+(\d{5}(?:-\d{4})?)(?:\s*,?\s*(?:USA|US|United States))?$/i);
    if(!end)return null;
    const state=end[1].toUpperCase(),zip=end[2];
    if(!/^(AL|AK|AZ|AR|CA|CO|CT|DE|DC|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)$/.test(state))return null;
    const head=raw.slice(0,end.index).replace(/,\s*$/,'').trim();
    let street='',city='',unit='';
    const comma=head.lastIndexOf(',');
    if(comma>0){street=head.slice(0,comma).trim();city=head.slice(comma+1).trim();}
    else{
      const m=head.match(/^(.+?\b(?:street|st|road|rd|avenue|ave|boulevard|blvd|drive|dr|lane|ln|court|ct|way|place|pl|terrace|ter|circle|cir|parkway|pkwy|highway|hwy|trail|trl|loop|square|sq|crossing|xing)\.?(?:\s+(?:NE|NW|SE|SW|N|S|E|W))?)(?:\s+((?:apt|suite|ste|unit|#)\s*[\w-]+))?\s+([A-Za-z][A-Za-z .'-]*)$/i);
      if(!m)return null;street=m[1];unit=m[2]||'';city=m[3];
    }
    const u=street.match(/(?:,\s*|\s+)((?:apt|suite|ste|unit|#)\s*[\w-]+)$/i);
    if(u){unit=u[1];street=street.slice(0,u.index).trim();}
    if(!/^\d+[A-Za-z]?(?:[-/]\d+)?\s+\S/.test(street)||!city||city.length>100)return null;
    return {street,city,state,zip,unit};
  }
  const addressInput=q('input[placeholder="Address"]');
  if(addressInput&&zipInput){
    const wrap=addressInput.closest('label')||addressInput.parentElement;
    wrap.style.position='relative';
    const menu=document.createElement('div');
    menu.id='checkout-address-suggestions';menu.hidden=true;
    menu.setAttribute('role','listbox');menu.setAttribute('aria-label','Address suggestions');
    menu.style.cssText='position:absolute;top:100%;left:0;right:0;z-index:30;background:white;color:#172b3e;border:1px solid #d5dbe2;border-radius:8px;box-shadow:0 5px 18px #172b3e22;padding:4px;max-height:260px;overflow:auto';
    wrap.append(menu);
    addressInput.setAttribute('role','combobox');addressInput.setAttribute('aria-autocomplete','list');
    addressInput.setAttribute('aria-controls',menu.id);addressInput.setAttribute('aria-expanded','false');
    let addressTimer=null,addressRevision=0,choices=[],active=-1,addressController=null,providerEnabled=true;
    const addressStatus=document.createElement('span');
    addressStatus.setAttribute('role','status');addressStatus.setAttribute('aria-live','polite');
    const setAddressStatus=value=>{addressStatus.textContent=value;};
    const cancelLookup=()=>{++addressRevision;clearTimeout(addressTimer);addressController?.abort();addressController=null;};
    const close=()=>{menu.hidden=true;menu.replaceChildren();choices=[];active=-1;addressInput.setAttribute('aria-expanded','false');addressInput.removeAttribute('aria-activedescendant');};
    const selectAddress=entry=>{
      const a=entry.address;
      const city=q('input[placeholder="City"]'),state=q('select[aria-label="State"]'),unit=q('.left input[placeholder="Apartment, suite, etc."]');
      if(!a||!city||!state||![...state.options].some(o=>o.value===a.state))return;
      cancelLookup();clearTimeout(zipTimer);setAddressStatus('');
      addressInput.value=a.street;city.value=a.city;city.dataset.v27Autofilled='false';
      state.value=a.state;zipInput.value=a.zip;zipLast=a.zip;
      if(unit&&a.unit&&!unit.value.trim())unit.value=a.unit;
      close();zipHint.textContent=entry.source?'Address suggested by map data; confirm street and ZIP.':'Address split from your entry; verify street and ZIP.';
      sendWhopBilling();
      invalidateQuote();shippingHandles=[];methods.clear();scheduleAutoQuote();
    };
    const render=entries=>{
      close();choices=entries;
      if(!entries.length)return;
      for(const [i,entry] of entries.entries()){
        const option=document.createElement('div');option.id='checkout-address-option-'+i;option.setAttribute('role','option');option.setAttribute('aria-selected','false');
        option.style.cssText='padding:10px 12px;cursor:pointer;font-size:13px;line-height:1.4;border-radius:5px';
        const label=document.createElement('strong');label.textContent=entry.label;
        const hint=document.createElement('div');hint.style.cssText='font-size:11px;color:#64748b';hint.textContent=entry.source?'Map address suggestion · confirm before ordering':'Use entered address · not verified';
        option.append(label,hint);option.addEventListener('pointerdown',e=>e.preventDefault());option.addEventListener('click',()=>selectAddress(entry));menu.append(option);
      }
      const attribution=document.createElement('div');
      attribution.style.cssText='padding:5px 12px;color:#64748b;font-size:11px';
      attribution.textContent=entries.some(e=>e.source==='geoapify')?'Address data: Geoapify / OpenStreetMap contributors':entries.some(e=>e.source==='photon')?'Address data: Photon / OpenStreetMap contributors':'Confirm your address before ordering';
      if(entries.some(e=>e.source==='geoapify')){
        const geoLink=document.createElement('a');geoLink.href='https://www.geoapify.com/';geoLink.textContent=' · Geoapify';geoLink.target='_blank';geoLink.rel='noopener noreferrer';attribution.append(geoLink);
      }
      if(entries.some(e=>e.source)){
        const link=document.createElement('a');link.href='https://www.openstreetmap.org/copyright';link.textContent=' · Attribution';link.target='_blank';link.rel='noopener noreferrer';attribution.append(link);
      }
      menu.append(attribution);
      menu.hidden=false;addressInput.setAttribute('aria-expanded','true');
    };
    const localEntry=()=>{const a=parseFullUSAddress(addressInput.value);return a?[{address:a,label:[a.street,a.unit,a.city,a.state+' '+a.zip].filter(Boolean).join(', ')}]:[];};
    const searchAddress=()=>{
      cancelLookup();
      const input=addressInput.value.trim(),local=localEntry(),rev=addressRevision;
      render(local);setAddressStatus('');
      if(local.length||!providerEnabled||input.length<5||input.length>160||!/^\d+[A-Za-z]?(?:[-/]\d+)?\s+\S/.test(input)||/[@\r\n]/.test(input))return;
      addressTimer=setTimeout(async()=>{
        const controller=new AbortController();addressController=controller;
        setAddressStatus('Searching addresses…');
        const timer=setTimeout(()=>controller.abort(),6500);
        try{
          const response=await fetch('/a/checkouts/proxy/address-suggestions',{
            method:'POST',credentials:'same-origin',cache:'no-store',signal:controller.signal,
            headers:{'Content-Type':'application/json'},body:JSON.stringify({input})
          });
          if(rev!==addressRevision||addressInput.value.trim()!==input||document.activeElement!==addressInput)return;
          if(!response.ok){setAddressStatus('Address suggestions temporarily unavailable. Enter address manually.');return;}
          const data=await response.json();
          if(rev!==addressRevision||addressInput.value.trim()!==input||document.activeElement!==addressInput)return;
          if(data.enabled===false){providerEnabled=false;setAddressStatus('Address lookup unavailable. Enter address manually.');return;}
          const entries=(Array.isArray(data.suggestions)?data.suggestions:[]).filter(e=>e?.address&&typeof e.label==='string'&&['photon','geoapify'].includes(e.source)).slice(0,5);
          render(entries);setAddressStatus(entries.length?'':'No matching addresses. Continue typing or enter manually.');
        }catch{if(rev===addressRevision&&document.activeElement===addressInput)setAddressStatus('Address suggestions temporarily unavailable. Enter address manually.');}finally{clearTimeout(timer);if(addressController===controller)addressController=null;}
      },850);
    };
    const disclosure=document.createElement('div');
    disclosure.style.cssText='font-size:11px;color:#64748b;margin:-7px 0 9px';
    disclosure.textContent='Address suggestions use third-party map data. You can also enter your address manually.';
    addressStatus.style.cssText='display:block;font-size:11px;color:#64748b';
    disclosure.append(addressStatus);wrap.after(disclosure);
    addressInput.addEventListener('input',searchAddress);
    addressInput.addEventListener('focus',searchAddress);
    addressInput.addEventListener('keydown',e=>{
      if(e.key==='Escape'){cancelLookup();close();return;}
      if(menu.hidden||!choices.length)return;
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault();active=(active+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length;
        [...menu.querySelectorAll('[role="option"]')].forEach((el,i)=>{el.style.background=i===active?'#eef5ff':'';el.setAttribute('aria-selected',String(i===active));});
        addressInput.setAttribute('aria-activedescendant',menu.children[active].id);
      }else if(e.key==='Enter'){e.preventDefault();selectAddress(choices[Math.max(0,active)]);}
    });
    addressInput.addEventListener('blur',()=>{cancelLookup();setAddressStatus('');setTimeout(()=>{if(document.activeElement!==addressInput)close();},150);});
    document.addEventListener('pointerdown',e=>{if(!wrap.contains(e.target)){cancelLookup();close();}});
  }
  // End address autocomplete. Discount codes are disabled for this checkout.
  for (const selector of ['input[placeholder="ZIP code"]','select[aria-label="State"]']) {
    q(selector)?.addEventListener('change',() => {invalidateQuote();shippingHandles=[];methods.clear();quote();});
  }
  for (const input of document.querySelectorAll('.left input, .left select')) {
    if (input.closest('.payment-slot') || input.closest('#checkout-billing-address')) continue;
    input.addEventListener('input',() => {
      invalidateQuote();
      shippingHandles = [];
      methods.clear();
      if (input !== zipInput) scheduleAutoQuote();
    });
  }
  if (complete(fieldData())) quote();
})();
</script>`;