// Browser acceptance for the actual Production storefront, without any card submission.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const host='https://jxm0cd-e8.myshopify.com';
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:1280,height:900}});
let stage='proxy',blockedWrites=0;
try{
  const d=await context.request.get(host+'/a/checkouts/proxy/diagnostic');
  assert.equal(d.status(),200);
  const diag=await d.json();
  assert.equal(diag.proxy_verified,true);
  assert.equal(diag.checkout_environment,'production');
  assert.equal(diag.production_checkout_navigation_ready,true);
  assert.equal(diag.production_checkout_enabled,false);
  // Create a new browser-local test cart; do not modify any existing customer cart.
  stage='catalog';
  const products=await context.request.get(host+'/products.json?limit=12');
  assert.equal(products.status(),200);
  const variant=(await products.json()).products?.flatMap(p=>p.variants||[]).find(v=>v.available===true&&Number.isSafeInteger(v.id));
  assert.ok(variant,'published product required');
  assert.ok((await context.request.post(host+'/cart/add.js',{data:{items:[{id:variant.id,quantity:1}]}})).ok());
  const cart=await (await context.request.get(host+'/cart.js')).json();
  assert.equal(cart.item_count,1);
  const payload={currency:cart.currency,totalCents:cart.total_price,items:cart.items.map(x=>({variant_id:String(x.variant_id),quantity:x.quantity}))};
  const data=Buffer.from(JSON.stringify(payload)).toString('base64');
  const page=await context.newPage();
  // Browser QA never submits a payment or provider confirmation token.
  await page.route('**/*',route=>{
    const req=route.request(),u=new URL(req.url());
    if(req.method()!=='GET'&&req.method()!=='HEAD'&&(
      /\/proxy\/(?:sandbox-payment-token|production-payment-token|sandbox-variant-ensure)/.test(u.pathname)||
      ((u.hostname==='api.whop.com'||u.hostname==='sandbox-api.whop.com')&&/\/(?:payments|confirmation_tokens|checkout_configurations)\/?$/.test(u.pathname)))){
      blockedWrites++;return route.abort();
    }
    return route.continue();
  });
  stage='shared_checkout';
  await page.goto(host+'/a/checkouts/proxy/checkout?data='+encodeURIComponent(data),{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('html').getAttribute('data-checkout-mode'),'production-quote-only');
  await page.locator('#checkout-billing-address').waitFor();
  await page.locator('header.top.checkout-theme-header').waitFor({timeout:20000});
  const frameSelector='#shopify-production-provider-card iframe';
  await page.locator(frameSelector).waitFor({timeout:30000});
  const src=new URL(await page.locator(frameSelector).getAttribute('src'));
  assert.equal(src.origin,'https://whop-payment-element-preview.n327915941.workers.dev');
  assert.equal(src.searchParams.get('production_preview'),'1');
  assert.equal(src.searchParams.get('embed'),'1');
  assert.match(src.searchParams.get('account'),/^biz_[A-Za-z0-9]+$/);
  assert.equal(await page.locator('#shopify-early-provider-card').count(),0);
  assert.notEqual(await page.locator(frameSelector).getAttribute('inert'),null);
  stage='provider_component';
  const frame=page.frameLocator(frameSelector);
  await frame.locator('[data-production-card-preview="true"]').waitFor({timeout:30000});
  await frame.locator('[data-card-layout="combined"]').waitFor({timeout:30000});
  assert.equal(await frame.locator('button.pay').isDisabled(),true);
  // Verify actual provider-hosted field visibility, not merely the wrapper.
  const find=async selector=>{
    const deadline=Date.now()+25000;
    while(Date.now()<deadline){
      const outer=await page.locator(frameSelector).elementHandle();
      const root=await outer?.contentFrame();
      const walk=f=>f?[f,...f.childFrames().flatMap(walk)]:[];
      for(const f of walk(root)){
        if(await f.locator(selector).first().isVisible().catch(()=>false))return true;
      }
      await new Promise(r=>setTimeout(r,500));
    }
    return false;
  };
  const cardNumber=await find('input[autocomplete="cc-number"],input[placeholder*="1234"]');
  assert.equal(cardNumber,true,'official hosted number field did not become visible');
  console.log(JSON.stringify({production_hosted_card_field_visible:true,shared_checkout_ui:true,card_submission_disabled:true,payment_attempted:false,order_created:false}));
  await page.screenshot({path:'production-card-preview.png',fullPage:true});
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
  await page.screenshot({path:'production-card-preview-mobile.png',fullPage:true});
  assert.equal(blockedWrites,0,'unexpected payment write attempt');
  console.log('PASS Production browser component and desktop/mobile UI');
}catch(e){console.error('production_browser_failure_stage:',stage);console.error(String(e.message||'check failed').slice(0,200));process.exitCode=1;}
finally{await browser.close();}
