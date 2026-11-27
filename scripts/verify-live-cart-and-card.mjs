// Real browser smoke test of the merchant's Sandbox storefront. No payment,
// customer details, persistent order, fulfillment, or provider mutation.
import {chromium} from 'playwright';
const host='https://jxm0cd-e8.myshopify.com';
const fail=reason=>{throw Error(reason)};
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:1280,height:900}});
let stage='cart';
try{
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
  stage='entry_click';
  await page.route('**/a/checkouts/proxy/diagnostic',async route=>{
    await new Promise(r=>setTimeout(r,2500));
    await route.continue();
  });
  await page.goto(host+'/cart',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.StorefrontManager?.version==='26.3.0',{},{timeout:30000});
  const button=page.locator('button[name="checkout"]:visible,input[name="checkout"]:visible,a[href="/checkout"]:visible').first();
  await button.waitFor({state:'visible',timeout:10000});
  await button.click({timeout:10000});
  await page.waitForURL(u=>u.pathname==='/a/checkouts/proxy/checkout',{timeout:30000});
  await page.locator('#shopify-early-provider-card iframe').waitFor({timeout:30000});
  const frameSrc=await page.locator('#shopify-early-provider-card iframe').getAttribute('src');
  const preview=new URL(frameSrc);
  if(preview.hostname!=='whop-payment-element-preview.n327915941.workers.dev'||
     !/^biz_[A-Za-z0-9]+$/.test(preview.searchParams.get('account')||''))fail('EXPECTED_SANDBOX_CARD_FRAME_MISSING');
  console.log('actual_cart_checkout_route_verified: true');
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
  separate.on('response',async res=>{
    try{
      const url=new URL(res.url());
      if(!/(^|\.)whop\.com$/.test(url.hostname)||res.request().method()!=='GET'||
         !/matrix|payment.methods|card.network/.test(url.pathname)||!res.ok())return;
      const body=await res.json();
      const visit=(v,depth=0)=>{
        if(!v||typeof v!=='object'||depth>8)return;
        if(['visa','mastercard','amex','discover','jcb','diners','unionpay','elo','maestro'].includes(v.brand)&&
           typeof v.icons?.square?.light?.svg==='string'){
          const value=v.icons.square.light.svg;
          if(/^https:\/\//.test(value)){
            const u=new URL(value);
            if(/(^|\.)whop\.com$/.test(u.hostname)&&!u.search&&!u.hash)networkArt.set(v.brand,u.href);
          }else if(value.startsWith('<svg'))networkArt.set(v.brand,'inline_svg');
        }
        for(const k of ['data','methods','payment_methods','networks','card','matrix','results'])visit(v[k],depth+1);
        if(Array.isArray(v))v.forEach(x=>visit(x,depth+1));
      };
      visit(body);
    }catch{}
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
  console.log('official_network_art:',JSON.stringify([...networkArt]));
  console.log('payment_attempted: false');
}catch(error){
  console.error('browser_qa_failure_stage:',stage);
  const reason=String(error?.message||'');
  if(/^[A-Z_]{3,100}$/.test(reason))console.error('browser_qa_reason:',reason);
  process.exitCode=1;
}finally{await browser.close();}
