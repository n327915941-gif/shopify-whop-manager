// Real browser smoke test of the merchant's Sandbox storefront. No payment,
// customer details, persistent order, fulfillment, or provider mutation.
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
const host='https://jxm0cd-e8.myshopify.com';
const fail=reason=>{throw Error(reason)};
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:1280,height:900}});
let stage='cart';
try{
  stage='isolated_receipt_fixture';
  // Exercise the real receipt renderer in a blank browser with synthetic data.
  // No payment endpoint, provider frame, or merchant order is used.
  const source=readFileSync(new URL('../v26-client.js',import.meta.url),'utf8');
  const start=source.indexOf('    const showReceipt=result=>{');
  const end=source.indexOf('    // Status polling',start);
  if(start<0||end<=start)fail('RECEIPT_RENDERER_MISSING');
  const receiptPage=await context.newPage();
  await receiptPage.route('**/*',route=>route.abort());
  await receiptPage.setContent('<div class="shell"><input aria-label="Original checkout"></div>');
  const fixture={shopify_order_created:true,payment_verified:true,order_reference:'1001',amount_cents:6499,
    receipt:{order_name:'#1001',email:'buyer@example.com',shipping_address:{name:'Test Buyer',address1:'123 Test Street',city:'Test City',province:'California',zip:'90001',country:'United States'},
      billing_address:{name:'Test Buyer',address1:'123 Test Street'},shipping_methods:['Express'],subtotal_cents:4999,shipping_cents:1500,tax_cents:0,discount_cents:0,
      card:{brand:'visa',last4:'4242'},items:[{title:'Example product',variant:'Blue',quantity:2,total_cents:4999}]}};
  const render=async result=>receiptPage.evaluate(({code,result})=>{
    const q=s=>document.querySelector(s);
    new Function('q','result',code+';showReceipt(result);')(q,result);
  },{code:source.slice(start,end),result});
  await render({...fixture,payment_verified:false});
  if(await receiptPage.locator('#whop-order-confirmation').count())fail('UNVERIFIED_RECEIPT_RENDERED');
  await render(fixture);
  const confirmation=receiptPage.locator('#whop-order-confirmation');
  const receiptText=await confirmation.innerText();
  for(const expected of ['#1001','buyer@example.com','123 Test Street','Express','VISA','4242','Example product','Blue','Quantity: 2','$64.99']){
    if(!receiptText.includes(expected))fail('RECEIPT_DETAIL_MISSING');
  }
  if(await receiptPage.locator('.shell').count())fail('CHECKOUT_NOT_REPLACED');
  await receiptPage.setViewportSize({width:390,height:844});
  if(await receiptPage.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2))fail('RECEIPT_MOBILE_OVERFLOW');
  await receiptPage.close();
  console.log('isolated_verified_receipt_renderer_passed: true');
  stage='isolated_cart_reconciliation';
  const cartCodeStart=source.indexOf('    // Reconcile only purchased storefront lines');
  const cartCodeEnd=source.indexOf('    // UI only.',cartCodeStart);
  if(cartCodeStart<0||cartCodeEnd<=cartCodeStart)fail('CART_RECONCILIATION_CODE_MISSING');
  const cartPage=await context.newPage();
  await cartPage.route('**/*',route=>route.abort());
  const scenarios=await cartPage.evaluate(async code=>{
    const line=(variant_id,quantity,key)=>({variant_id,quantity,key});
    const a=line(101,1,'101:a'),b=line(102,2,'102:b'),extra=line(103,1,'103:c');
    const expected={state:'order_created',shopify_order_created:true,payment_verified:true,
      purchased_items:[{variant_id:'101',quantity:1},{variant_id:'102',quantity:2}]};
    const run=async(current,result=expected,before=[a,b],token='same')=>{
      document.body.innerHTML='<div class="shell"><div data-purchased-variant="101" data-purchased-quantity="1"></div><div data-purchased-variant="102" data-purchased-quantity="2"></div></div><a class="checkout-theme-cart"><span class="checkout-theme-cart-count">3</span></a>';
      delete document.documentElement.dataset.checkoutCartCount;
      const q=s=>document.querySelector(s);let reads=0;const writes=[];
      const fake=async(url,options)=>{
        if(url==='/cart.js')return {ok:true,json:async()=>reads++===0?{token:'same',items:before}:{token,items:current}};
        if(url!=='/cart/update.js')throw Error('Unexpected request');
        const updates=JSON.parse(options.body).updates;writes.push(updates);
        const count=current.reduce((n,x)=>n+(updates[x.key]??x.quantity),0);
        return {ok:true,json:async()=>({item_count:count})};
      };
      const fn=new Function('q','fetch','result',code+';return (async()=>{cartBeforePayment=captureCart();const ok=await reconcilePaidCart(result);await reconcilePaidCart(result);return ok;})();');
      const ok=await fn(q,fake,result);
      return {ok,writes,count:q('.checkout-theme-cart-count')?.textContent||'0'};
    };
    return [
      await run([a,b]),
      await run([a,{...b,quantity:3},extra]),
      await run([a,b],{...expected,payment_verified:false}),
      await run([a,b],expected,[a,b],'different'),
      await run([a],expected),
      await run([a,b],{...expected,purchased_items:[{variant_id:'101',quantity:1}]})
    ];
  },source.slice(cartCodeStart,cartCodeEnd));
  await cartPage.close();
  if(!scenarios[0].ok||scenarios[0].count!=='0'||scenarios[0].writes.length!==1||
     scenarios[0].writes[0]['101:a']!==0||scenarios[0].writes[0]['102:b']!==0)fail('PAID_CART_NOT_CLEARED');
  if(!scenarios[1].ok||scenarios[1].count!=='2'||scenarios[1].writes[0]['102:b']!==1||
     Object.hasOwn(scenarios[1].writes[0],'103:c'))fail('UNPURCHASED_CART_ITEMS_NOT_PRESERVED');
  if(scenarios.slice(2).some(x=>x.ok||x.writes.length))fail('UNVERIFIED_OR_CHANGED_CART_MUTATED');
  console.log('isolated_paid_cart_reconciliation_passed: true');
  stage='isolated_payment_progress';
  // Run the actual parent checkout listener with an isolated frame, intercepted
  // network, and deterministic simulated provider responses. No real token or charge.
  const progressPage=await context.newPage();
  await progressPage.route('**/*',route=>route.request().isNavigationRequest()?
    route.fulfill({contentType:'text/html',body:'<div class="shell"><div class="left"><input></div></div><iframe src="about:blank"></iframe>'}):route.abort());
  await progressPage.goto('https://checkout.invalid/');
  const blockStart=source.indexOf('    let verifiedTokenPlan=null;');
  const blockEnd=source.indexOf('\n  }\n\n  function showShipping',blockStart);
  if(blockStart<0||blockEnd<=blockStart)fail('PAYMENT_PROGRESS_CODE_MISSING');
  const initializeProgress=async()=>progressPage.evaluate(code=>{
    const iframe=document.querySelector('iframe'),origin='https://provider.invalid';
    const pending=[];
    const mockFetch=(url,options)=>new Promise((resolve,reject)=>pending.push({url,options,resolve,reject}));
    const q=s=>document.querySelector(s),noop=()=>{};
    new Function('whopFrame','whopFrameOrigin','q','fetch','sendWhopBilling','setStatus','setPaymentHint',code)(iframe,origin,q,mockFetch,noop,noop,noop);
    const intent='ci_'+'a'.repeat(56);
    window.testProgress={
      ready:()=>window.dispatchEvent(new CustomEvent('shopify-whop-token-plan-ready',{detail:{intent_id:intent,amount_cents:6499,quote_proof:'1795780045.'+'b'.repeat(64)}})),
      send:(kind,state,wrong=false)=>window.dispatchEvent(new MessageEvent('message',{origin:wrong?'https://wrong.invalid':origin,source:iframe.contentWindow,data:{kind,intent_id:intent,state,confirmation_token:'ctok_FixtureOnly'}})),
      count:()=>pending.length,
      paths:()=>pending.map(p=>new URL(p.url,location.origin).pathname),
      reject:index=>pending[index].reject(new Error('Fixture connection lost')),
      reply:(index,value)=>pending[index].resolve({ok:true,status:200,json:async()=>value})
    };
    window.testProgress.ready();
  },source.slice(blockStart,blockEnd));
  await initializeProgress();
  const overlay=progressPage.locator('#whop-payment-progress');
  const prep=()=>progressPage.evaluate(()=>window.testProgress.send('shopify-whop-payment-progress-v1','preparing'));
  await progressPage.evaluate(()=>window.testProgress.send('shopify-whop-payment-progress-v1','preparing',true));
  if(await overlay.isVisible())fail('UNTRUSTED_PROGRESS_MESSAGE_ACCEPTED');
  await prep();await overlay.waitFor({state:'visible'});
  if(!await overlay.innerText().then(t=>t.includes('Preparing secure payment')))fail('PREPARING_PROGRESS_MISSING');
  await progressPage.evaluate(()=>window.testProgress.send('shopify-whop-payment-progress-v1','preparation_finished'));
  await overlay.waitFor({state:'hidden'});
  await prep();
  await progressPage.evaluate(()=>{window.testProgress.send('shopify-whop-confirmation-token-v1');window.testProgress.send('shopify-whop-confirmation-token-v1');});
  if(await progressPage.evaluate(()=>window.testProgress.count())!==1)fail('DUPLICATE_PAYMENT_REQUEST');
  if(!await overlay.innerText().then(t=>t.includes('Submitting your payment')))fail('SUBMIT_PROGRESS_MISSING');
  await progressPage.evaluate(()=>window.testProgress.reply(0,{ok:true,payment_id:'pay_FixtureOnly'}));
  await progressPage.waitForFunction(()=>window.testProgress.count()===2);
  if(!await overlay.innerText().then(t=>t.includes('Verifying your payment')))fail('VERIFY_PROGRESS_MISSING');
  await progressPage.evaluate(()=>window.testProgress.reply(1,{ok:true,intent_id:'ci_'+'a'.repeat(56),amount_cents:6499,state:'payment_verified'}));
  await progressPage.waitForFunction(()=>document.querySelector('#whop-payment-progress')?.textContent.includes('Confirming your order'));
  await progressPage.waitForFunction(()=>window.testProgress.count()===3);
  await progressPage.evaluate(f=>window.testProgress.reply(2,{...f,ok:true,intent_id:'ci_'+'a'.repeat(56),state:'order_created'}),fixture);
  await overlay.waitFor({state:'hidden'});
  await progressPage.locator('#whop-order-confirmation').waitFor();
  if(!await progressPage.locator('#whop-order-confirmation').innerText().then(t=>t.includes('4242')))fail('MASKED_CARD_NOT_DISPLAYED');
  if(!await progressPage.locator('#whop-order-confirmation [aria-label="Order confirmed"]').isVisible())fail('CONFIRMED_ORDER_BANNER_MISSING');
  await progressPage.reload({waitUntil:'domcontentloaded'});
  await initializeProgress();
  await prep();
  await progressPage.evaluate(()=>window.testProgress.send('shopify-whop-confirmation-token-v1'));
  await progressPage.waitForFunction(()=>window.testProgress.count()===1);
  await progressPage.evaluate(()=>window.testProgress.reject(0));
  await progressPage.waitForFunction(()=>window.testProgress.count()===2);
  if(!await overlay.innerText().then(t=>t.includes('Checking your payment status')))fail('UNKNOWN_PAYMENT_RECOVERY_PROGRESS_MISSING');
  await progressPage.evaluate(()=>window.testProgress.send('shopify-whop-confirmation-token-v1'));
  const paths=await progressPage.evaluate(()=>window.testProgress.paths());
  if(paths.filter(p=>p.endsWith('/sandbox-payment-token')).length!==1||!paths[1].endsWith('/sandbox-payment-status'))fail('UNKNOWN_PAYMENT_RETRIED_CHARGE');
  await progressPage.evaluate(()=>window.testProgress.reply(1,{ok:true,intent_id:'ci_'+'a'.repeat(56),amount_cents:6499,state:'review_required'}));
  await overlay.waitFor({state:'hidden'});
  if(await progressPage.locator('#whop-order-confirmation').count())fail('UNKNOWN_PAYMENT_FALSE_SUCCESS');
  if(!await progressPage.locator('.left input').isDisabled())fail('UNKNOWN_PAYMENT_UNLOCKED');
  await progressPage.close();
  console.log('isolated_payment_progress_and_duplicate_prevention_passed: true');
  console.log('isolated_unknown_payment_read_only_recovery_passed: true');
  stage='isolated_address_autocomplete';
  const addrPage=await context.newPage();
  await addrPage.route('**/*',route=>route.abort());
  await addrPage.setContent('<div class="left"><label><input placeholder="Address"></label><input placeholder="Apartment, suite, etc."><input placeholder="City"><select aria-label="State"><option value="">Select</option><option value="NM">NM</option><option value="CA">CA</option></select><input placeholder="ZIP code"><p id="hint"></p></div>');
  const addrStart=source.indexOf('  // Address paste suggestions');
  const addrEnd=source.indexOf('  // End address autocomplete.',addrStart);
  if(addrStart<0||addrEnd<=addrStart)fail('ADDRESS_UI_MISSING');
  await addrPage.evaluate(code=>{
    const q=s=>document.querySelector(s),zipInput=q('[placeholder="ZIP code"]'),zipHint=q('#hint');
    let zipTimer=null,zipLast='',shippingHandles=[],methods=new Map();
    let quotes=0,requests=0;
    const invalidateQuote=()=>{},scheduleAutoQuote=()=>quotes++;
    const mock=async(url,opts)=>{requests++;if(url!=='/a/checkouts/proxy/address-suggestions')throw Error('wrong route');
      return {ok:true,json:async()=>({enabled:true,suggestions:[{source:'photon',label:'200 North Spring Street, Los Angeles, CA 90012',address:{street:'200 North Spring Street',city:'Los Angeles',state:'CA',zip:'90012',unit:''}}]})};};
    new Function('q','zipInput','zipHint','fetch','invalidateQuote','scheduleAutoQuote','methods','shippingHandles','zipTimer','zipLast',code)(q,zipInput,zipHint,mock,invalidateQuote,scheduleAutoQuote,methods,shippingHandles,zipTimer,zipLast);
    window.addressStats=()=>({quotes,requests});
  },source.slice(addrStart,addrEnd));
  const address=addrPage.locator('[placeholder="Address"]');
  await address.fill('123 Example Road   Rio Rancho NM 87124');
  await addrPage.getByRole('option').first().click();
  if(await address.inputValue()!=='123 Example Road'||await addrPage.locator('[placeholder="City"]').inputValue()!=='Rio Rancho'||await addrPage.locator('[aria-label="State"]').inputValue()!=='NM'||await addrPage.locator('[placeholder="ZIP code"]').inputValue()!=='87124')fail('FULL_ADDRESS_SPLIT_FAILED');
  if((await addrPage.evaluate(()=>window.addressStats())).requests!==0)fail('FULL_ADDRESS_SENT_TO_PROVIDER');
  await address.fill('200 North Spring');
  await addrPage.getByRole('option').first().waitFor();
  await address.press('ArrowDown');await address.press('Enter');
  if(await address.inputValue()!=='200 North Spring Street'||await addrPage.locator('[placeholder="ZIP code"]').inputValue()!=='90012')fail('STREET_SUGGESTION_SELECTION_FAILED');
  if((await addrPage.evaluate(()=>window.addressStats())).quotes!==2)fail('ADDRESS_QUOTE_NOT_REFRESHED');
  await addrPage.close();
  console.log('isolated_address_autocomplete_passed: true');
  stage='cart';
  const page=await context.newPage();
  const products=await context.request.get(host+'/products.json?limit=12');
  if(!products.ok())fail('PUBLIC_PRODUCT_LIST_UNAVAILABLE');
  const available=(await products.json()).products?.flatMap(p=>p.variants||[]).filter(v=>v.available===true);
  if(!available||available.length<2)fail('TWO_TEST_VARIANTS_UNAVAILABLE');
  const variants=[...new Map(available.map(v=>[String(v.id),v])).values()].slice(0,2);
  if(variants.length<2)fail('TWO_DISTINCT_VARIANTS_UNAVAILABLE');
  const response=await context.request.post(host+'/cart/add.js',{data:{items:[
    {id:variants[0].id,quantity:2},{id:variants[1].id,quantity:1}]}});
  if(!response.ok())fail('TEST_CART_ADD_FAILED');
  const cart=await (await context.request.get(host+'/cart.js')).json();
  if(cart.item_count!==3)fail('TEST_CART_QUANTITY_MISMATCH');
  stage='signed_preview';
  // Use the same public cart payload and signed app proxy as the released theme
  // extension. This independent UI test does not depend on theme click timing.
  const payload={currency:cart.currency,totalCents:cart.total_price,
    items:cart.items.map(x=>({variant_id:String(x.variant_id),quantity:x.quantity}))};
  const data=Buffer.from(JSON.stringify(payload)).toString('base64');
  await page.goto(host+'/a/checkouts/proxy/checkout?data='+encodeURIComponent(data),{waitUntil:'domcontentloaded'});
  if(new URL(page.url()).pathname!=='/a/checkouts/proxy/checkout')fail('SIGNED_PREVIEW_UNAVAILABLE');
  if(await page.locator('input[placeholder="Discount code"],#v26-apply,.shell .discount').count())fail('DISABLED_COUPON_CONTROLS_PRESENT');
  const couponAttempt=await context.request.post(page.url(),{data:{discountCode:'QA_DISABLED',prepare_intent:true}});
  if(couponAttempt.status()!==422||(await couponAttempt.json()).reason!=='DISCOUNT_CODES_DISABLED')fail('DISABLED_COUPON_NOT_REJECTED');
  console.log('checkout_coupon_disabled_verified: true');
  await page.locator('#shopify-early-provider-card iframe').waitFor({timeout:30000});
  const frameSrc=await page.locator('#shopify-early-provider-card iframe').getAttribute('src');
  const preview=new URL(frameSrc);
  if(preview.hostname!=='whop-payment-element-preview.n327915941.workers.dev'||
     !/^biz_[A-Za-z0-9]+$/.test(preview.searchParams.get('account')||''))fail('EXPECTED_SANDBOX_CARD_FRAME_MISSING');
  stage='storefront_theme_header';
  await page.locator('header.top.checkout-theme-header .checkout-theme-brand').waitFor({timeout:20000});
  if(await page.locator('.v27-steps').count())fail('CUSTOM_CHECKOUT_STEPS_NOT_REMOVED');
  if(!await page.locator('.checkout-theme-header-row nav a').count())fail('THEME_NAVIGATION_NOT_AVAILABLE');
  if(await page.locator('.checkout-theme-header-row a[href="/cart"]').count()!==1)fail('THEME_CART_LINK_NOT_AVAILABLE');
  if(await page.locator('.checkout-theme-cart-count').textContent()!=='3')fail('THEME_CART_COUNT_MISMATCH');
  if(await page.locator('.checkout-theme-header-row .checkout-theme-icon svg').count()!==3)fail('THEME_ACTION_ICONS_MISSING');
  const brandBox=await page.locator('.checkout-theme-brand').boundingBox();
  const searchBox=await page.locator('.checkout-theme-search').boundingBox();
  const actionsBox=await page.locator('.checkout-theme-actions').boundingBox();
  const navBox=await page.locator('.checkout-theme-header-row nav').boundingBox();
  if(!brandBox||!searchBox||!actionsBox||!navBox||
     Math.abs(brandBox.x+brandBox.width/2-640)>15||
     searchBox.x>=brandBox.x||actionsBox.x<=brandBox.x||
     navBox.y<brandBox.y+brandBox.height)fail('THEME_TWO_ROW_LAYOUT_MISMATCH');

  await page.screenshot({path:'checkout-theme-header-desktop.png'});
  await page.setViewportSize({width:390,height:844});
  if(!await page.locator('.checkout-theme-brand').isVisible())fail('MOBILE_THEME_BRAND_NOT_VISIBLE');
  if(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+2))fail('MOBILE_CHECKOUT_HORIZONTAL_OVERFLOW');
  await page.screenshot({path:'checkout-theme-header-mobile.png'});
  await page.setViewportSize({width:1280,height:900});
  console.log('actual_theme_header_desktop_mobile_verified: true');
  stage='native_liquid_theme';
  const storefront=await context.newPage();
  await storefront.goto(host+'/collections/all',{waitUntil:'domcontentloaded'});
  const nativeHeaderSelector='.shopify-section-group-header-group';
  await storefront.locator(nativeHeaderSelector).first().waitFor({timeout:20000});
  const headerSnapshot=async p=>p.locator(nativeHeaderSelector).evaluateAll(nodes=>nodes.map(n=>({
    id:n.id, text:n.innerText.trim().replace(/\s+/g,' '),
    links:[...n.querySelectorAll('a[href]')].map(a=>[a.getAttribute('href'),a.textContent.trim().replace(/\s+/g,' ')]),
    background:getComputedStyle(n).backgroundColor,
    colors:[...n.querySelectorAll('a, p, span')].slice(0,60).map(a=>[getComputedStyle(a).color,getComputedStyle(a).fontFamily,getComputedStyle(a).backgroundColor])
  })));
  const original=await headerSnapshot(storefront);
  if(!original.length)fail('STOREFRONT_NATIVE_HEADER_MISSING');
  const native=await context.newPage();
  const nativeUrl=host+'/a/checkouts/proxy/checkout?native_theme=1&data='+encodeURIComponent(data);
  for(let retry=0;retry<4;retry++){
    await native.goto(nativeUrl,{waitUntil:'domcontentloaded'});
    if(await native.locator('#native-shopify-checkout-frame').count())break;
    if(retry===3)fail('NATIVE_LIQUID_THEME_NOT_DEPLOYED');
    await new Promise(r=>setTimeout(r,15000));
  }
  await native.locator(nativeHeaderSelector).first().waitFor({timeout:20000});
  const inherited=await headerSnapshot(native);
  if(JSON.stringify(inherited)!==JSON.stringify(original))fail('NATIVE_THEME_HEADER_DOES_NOT_MATCH_STOREFRONT');
  if(await native.locator('.checkout-theme-header,.checkout-theme-pending').count())fail('CUSTOM_HEADER_STILL_PRESENT');
  const nativeFrame=native.frameLocator('#native-shopify-checkout-frame');
  await nativeFrame.locator('#v26-shipping').waitFor({timeout:30000});
  await nativeFrame.locator('#shopify-early-provider-card iframe').waitFor({timeout:30000});
  await nativeFrame.locator('#whop-card-brands img.official-network-icon').first().waitFor({timeout:30000});
  if(await nativeFrame.locator('header.top').count())fail('CUSTOM_HEADER_IN_CHECKOUT_FRAME');
  if(await nativeFrame.locator('.shell .discount').count())fail('DISABLED_COUPON_IN_NATIVE_FRAME');
  await native.waitForFunction(()=>document.querySelector('#native-shopify-checkout-frame')?.style.height!=='1250px');
  await native.screenshot({path:'checkout-native-theme-desktop.png'});
  await native.setViewportSize({width:390,height:844});
  await nativeFrame.locator('#v26-shipping').waitFor({timeout:15000});
  if(await native.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2))fail('NATIVE_THEME_MOBILE_OVERFLOW');
  await native.screenshot({path:'checkout-native-theme-mobile.png'});
  await native.close();await storefront.close();
  console.log('actual_native_liquid_theme_header_matches_storefront: true');
  console.log('native_theme_isolated_whop_card_verified: true');
  stage='official_card_header';
  const header=page.locator('#whop-card-brands .official-network-strip');
  await header.locator('img.official-network-icon').first().waitFor({timeout:30000});
  await page.waitForFunction(()=>document.querySelector('#whop-card-brands .official-network-strip')?.dataset.artSource==='whop_sandbox_catalog');
  const catalog=await page.evaluate(async account=>{
    const url=new URL('https://sandbox-api.whop.com/api/v1/payment_method_types/card');
    url.searchParams.set('account_id',account);
    const response=await fetch(url,{credentials:'omit'});
    if(!response.ok)return [];
    const j=await response.json();
    return (Array.isArray(j.card?.networks)?j.card.networks:[]).map(n=>n.brand);
  },preview.searchParams.get('account'));
  const count=Number(await header.getAttribute('data-network-count'));
  if(count!==new Set(catalog).size||count<6)fail('OFFICIAL_HEADER_CATALOG_MISMATCH');
  const shown=await header.locator(':scope > img').evaluateAll(nodes=>nodes.map(n=>n.alt));
  if(JSON.stringify(shown)!==JSON.stringify(['Visa','JCB','Mastercard','American Express']))fail('REFERENCE_CARD_ORDER_MISMATCH');
  const more=header.locator('.official-network-more');
  if(await more.textContent()!=='+'+(count-4))fail('OVERFLOW_COUNT_MISMATCH');
  const pop=header.locator('.official-network-overflow');
  await more.hover();
  if(!await pop.isVisible()||await pop.locator('img').count()!==count-4)fail('OVERFLOW_HOVER_FAILED');
  await page.waitForFunction(()=>[...document.querySelectorAll('#whop-card-brands img')].every(img=>img.complete&&img.naturalWidth>0));
  await page.locator('#whop-card-brands').scrollIntoViewIfNeeded();
  await page.screenshot({path:'official-card-header-overflow.png'});
  await more.click();
  await more.press('Escape');
  if(await pop.isVisible())fail('OVERFLOW_ESCAPE_FAILED');
  await more.click();
  if(!await pop.isVisible())fail('OVERFLOW_CLICK_FAILED');
  await page.locator('body').click({position:{x:5,y:5}});
  if(await pop.isVisible())fail('OVERFLOW_OUTSIDE_DISMISS_FAILED');
  console.log('actual_official_top_card_art_verified: true');
  console.log('actual_official_card_network_count:',count);
  console.log('actual_official_card_overflow_count:',count-4);
  console.log('actual_official_card_overflow_hover_click_keyboard_verified: true');
  console.log('actual_signed_cart_preview_verified: true');
  console.log('actual_cart_two_variants_three_units: true');
  stage='official_card_tile';
  // This mode deliberately has no token callback and a disabled Pay button.
  preview.searchParams.set('card_layout','official');
  preview.searchParams.delete('parent_origin');
  const ui=await context.newPage();
  await ui.goto(preview.toString(),{waitUntil:'domcontentloaded'});
  await ui.locator('[data-official-card-tile-state="ready"]').waitFor({timeout:60000});
  if(!await ui.locator('button.pay').isDisabled())fail('OFFICIAL_PREVIEW_MUST_NOT_CHARGE');
  const frames=ui.frames();
  let cardArt=0,methodTiles=0;
  for(const frame of frames){
    try{
      cardArt+=await frame.locator('img[src*="content.whop.com"],img[alt*="Visa" i],img[alt*="Mastercard" i]').count();
      methodTiles+=await frame.locator('.whop-PaymentMethodRow,.whop-PaymentMethodIcon').count();
    }catch{}
  }
  console.log('actual_official_card_tile_ready: true');
  console.log('official_art_image_count:',cardArt);
  console.log('official_method_tile_count:',methodTiles);
  console.log('payment_attempted: false');
  await ui.screenshot({path:'official-card-tile.png',fullPage:true});
  stage='separate_card_fields';
  preview.searchParams.set('card_layout','separate');
  const separate=await context.newPage();
  await separate.setViewportSize({width:480,height:600});
  const networkArt=new Map();
  // Inspect only the documented public card-network artwork response, not
  // tokens, payment requests, headers, card data, or customer information.
  const publicArtUrl=v=>{
    try{const u=new URL(v);return u.protocol==='https:'&&u.hostname==='content.whop.com'&&
      u.pathname.startsWith('/payment_methods/')&&!u.search&&!u.hash&&/\.svg$/.test(u.pathname)?u.href:null;}catch{return null;}
  };
  const knownBrands=['visa','mastercard','amex','discover','jcb','diners','unionpay','elo','maestro'];
  const endpoints=new Set(),observedArt=new Set(),pending=[];let catalogReplayed=false;
  separate.on('response',res=>{
    pending.push((async()=>{
      try{
        const url=new URL(res.url());
        if(!/(^|\.)whop\.com$/.test(url.hostname)||!res.ok())return;
        const art=publicArtUrl(url.href);
        if(art){observedArt.add(art);return;}
        const type=res.headers()['content-type']||'';
        if(!type.includes('json')||!(/payment|elements|checkout|graphql|card|matrix/.test(url.pathname)))return;
        // Store no body, no headers, no query values and no account identifiers.
        endpoints.add(url.hostname+url.pathname.replace(/(?:biz|plan|pay|ctok)_[A-Za-z0-9]+/g,'[id]').slice(0,150));
        const body=await res.json();
        if(url.pathname==='/api/v1/payment_method_types/card'){
          const safeKeys=[...url.searchParams.keys()];
          console.log('card_catalog_contract:',JSON.stringify({method:res.request().method(),
            query_keys:safeKeys,body_keys:Object.keys(body),cors:res.headers()['access-control-allow-origin']||null}));
          // Only replay a public, read-only catalog request with no credentials.
          if(!catalogReplayed&&res.request().method()==='GET'&&safeKeys.every(k=>['account_id','currency','amount','mode','plan_id','country','locale','environment','api_version','payment_method_configuration','include_platform_defaults'].includes(k))){
            catalogReplayed=true;
            const catalog=await separate.evaluate(async u=>{
              try{const r=await fetch(u,{credentials:'omit'});const j=await r.json();
                const list=Array.isArray(j.networks)?j.networks:Array.isArray(j.data?.networks)?j.data.networks:[];
                return {status:r.status,network_count:list.length,root_keys:Object.keys(j),data_keys:Object.keys(j.data||{})};
              }catch{return {unavailable:true};}
            },url.href);
            console.log('public_card_catalog_replay:',JSON.stringify(catalog));
          }
        }
        let visited=0;
        const visit=(v,depth=0)=>{
          if(!v||typeof v!=='object'||depth>10||++visited>15000)return;
          if(knownBrands.includes(v.brand)){
            const link=publicArtUrl(v.icons?.square?.light?.svg);
            if(link)networkArt.set(v.brand,link);
          }
          for(const x of Object.values(v))visit(x,depth+1);
        };
        visit(body);
      }catch{}
    })());
  });
  await separate.goto(preview.toString(),{waitUntil:'domcontentloaded'});
  await separate.locator('[data-card-layout="separate"]').waitFor({timeout:30000});
  const locate=async selector=>{
    const deadline=Date.now()+25000;
    while(Date.now()<deadline){
      for(const frame of separate.frames()){
        const el=frame.locator(selector).first();
        if(await el.isVisible().catch(()=>false))return el;
      }
      await new Promise(r=>setTimeout(r,400));
    }
    fail('SEPARATE_HOSTED_FIELD_NOT_READY');
  };
  const num=await locate('input[autocomplete="cc-number"],input[placeholder*="1234"]');
  const exp=await locate('input[autocomplete="cc-exp"],input[placeholder*="MM"]');
  const cvc=await locate('input[autocomplete="cc-csc"],input[placeholder="CVC"]');
  const [n,e,c]=await Promise.all([num.boundingBox(),exp.boundingBox(),cvc.boundingBox()]);
  if(!n||!e||!c||e.y<=n.y||Math.abs(e.y-c.y)>10||c.x<=e.x)fail('SEPARATE_FIELD_LAYOUT_INVALID');
  await separate.screenshot({path:'official-separate-card-fields.png',fullPage:true});
  await num.fill('4242424242424242');
  await exp.fill('12/32');
  await cvc.fill('123');
  await separate.locator('[data-card-complete="true"]').waitFor({timeout:20000});
  if(!await separate.locator('button.pay').isDisabled())fail('UNVERIFIED_PREVIEW_MUST_NOT_CHARGE');
  console.log('actual_separate_hosted_fields_verified: true');
  console.log('actual_separate_card_completeness_verified: true');
  await Promise.allSettled(pending);
  for(const f of separate.frames()){
    try{
      for(const v of await f.locator('img').evaluateAll(nodes=>nodes.map(n=>n.src))){
        const art=publicArtUrl(v);if(art)observedArt.add(art);
      }
    }catch{}
  }
  console.log('official_art_observed:',JSON.stringify([...observedArt]));
  console.log('public_sdk_response_paths:',JSON.stringify([...endpoints]));
  console.log('official_network_art:',JSON.stringify([...networkArt]));
  console.log('payment_attempted: false');
}catch(error){
  console.error('browser_qa_failure_stage:',stage);
  const reason=String(error?.message||'');
  if(/^[A-Z_]{3,100}$/.test(reason))console.error('browser_qa_reason:',reason);
  process.exitCode=1;
}finally{await browser.close();}
