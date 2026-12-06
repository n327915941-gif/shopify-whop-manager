import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {webcrypto} from 'node:crypto';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import worker from '../worker.js';
import {V26_CLIENT_SCRIPT} from '../v26-client.js';
import {Script} from 'node:vm';

globalThis.crypto ??= webcrypto;
const enc=new TextEncoder();
const store={domain:'test-store.myshopify.com',client_id:'client1',client_secret:'secret1',whop_profile:'whop_01',enabled:true,whop_embed_test_enabled:true};
const whop={account_id:'biz_Test123',product_id:'prod_Test123',api_key:'testKey',webhook_secret:'testHook',enabled:true,sandbox:true};
const env={SHOPIFY_STORES:JSON.stringify({store_01:store}),WHOP_ACCOUNTS:JSON.stringify({whop_01:whop}),ADMIN_TOKEN:'long-enough-admin-token-at-least-32-chars',WHOP_PAYMENT_COMPONENT_ORIGIN:'https://payment.example.com'};
const variant='gid://shopify/ProductVariant/123456789';

globalThis.fetch=async (url,options={})=>{
  const target=String(url);
  if(target.includes('/admin/oauth/access_token'))
    return Response.json({access_token:'admin-test-token'});
  if(target.includes('/admin/api/2026-10/graphql.json')) {
    const {variables}=JSON.parse(options.body);
    return Response.json({data:{shop:{currencyCode:'USD'},nodes:variables.ids.map(id=>({
      id,title:'Black II / 6',price:'56.99',
      product:{title:"Bearpaw Women's Esme Boots",status:'ACTIVE',featuredImage:{url:'https://example.org/boot.png'}}
    }))}});
  }
  if(target.includes('/api/2026-10/graphql.json')) {
    const {query,variables}=JSON.parse(options.body);
    const selected=query.includes('V26SelectShipping');
    const promo=selected?false:variables.input.discountCodes.includes('SAVE10');
    // Each selected-delivery mutation creates a new mock cart, preserve coupon
    // preference in this fixture via the latest cartCreate call.
    if(!selected){assert.deepEqual(variables.input.discountCodes,[],'Checkout must not submit a hidden discount');globalThis.__promo=promo;}
    const applies=globalThis.__promo===true;
    const handle=selected?variables.selectedDeliveryOptions[0].deliveryOptionHandle:null;
    const amount=(5699-(applies?1000:0)+(handle==='express'?1000:handle==='standard'?500:0))/100;
    const node={
      id:'gid://shopify/Cart/mock',totalQuantity:1,
      discountCodes:applies?[{code:'SAVE10',applicable:true}]:[],
      cost:{subtotalAmount:{amount:'56.99',currencyCode:'USD'},totalAmount:{amount:amount.toFixed(2),currencyCode:'USD'},totalAmountEstimated:false},
      lines:{edges:[{node:{quantity:1,merchandise:{id:variant}}}]},
      deliveryGroups:{edges:[{node:{
        id:'gid://shopify/CartDeliveryGroup/mock',groupType:'ONE_TIME_PURCHASE',
        deliveryOptions:[
          {handle:'standard',title:'Standard delivery',deliveryMethodType:'SHIPPING',estimatedCost:{amount:'5.00',currencyCode:'USD'}},
          {handle:'express',title:'Express delivery',deliveryMethodType:'SHIPPING',estimatedCost:{amount:'10.00',currencyCode:'USD'}}
        ],
        selectedDeliveryOption:selected?{handle:variables.selectedDeliveryOptions[0].deliveryOptionHandle}:null
      }}]}
    };
    return Response.json({data:selected?
      {cartSelectedDeliveryOptionsUpdate:{cart:node,userErrors:[]}}:
      {cartCreate:{cart:node,userErrors:[]}}});
  }
  throw Error('Unexpected API request '+target);
};

const cart={currency:'USD',totalCents:5699,items:[{variant_id:'123456789',quantity:1}]};
const params=new URLSearchParams({
  shop:store.domain,timestamp:String(Math.floor(Date.now()/1000)),
  path_prefix:'/a/checkouts',data:Buffer.from(JSON.stringify(cart)).toString('base64')
});
const message=[...params].map(([k,v])=>k+'='+v).sort().join('');
const key=await crypto.subtle.importKey('raw',enc.encode(store.client_secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
params.set('signature',Buffer.from(await crypto.subtle.sign('HMAC',key,enc.encode(message))).toString('hex'));
const url='/a/checkouts/proxy/checkout?'+params.toString();

await mkdir('artifacts/v26-visual',{recursive:true});
const server=createServer(async(req,res)=>{
  try{
    const chunks=[];
    for await(const x of req)chunks.push(x);
    const body=chunks.length?Buffer.concat(chunks):undefined;
    const internal=(req.url||'/').replace(/^\/a\/checkouts/,'');
    const request=new Request('https://worker.test'+internal,{
      method:req.method,headers:req.headers,body:req.method==='GET'?undefined:body
    });
    const result=await worker.fetch(request,env);
    res.writeHead(result.status,Object.fromEntries(result.headers));
    res.end(Buffer.from(await result.arrayBuffer()));
  }catch(e){res.writeHead(500);res.end('Test server failure '+e.message);}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  page.on('pageerror',e=>console.log('[BROWSER ERROR]',e.stack));
  page.on('console',msg=>console.log('[BROWSER CONSOLE]',msg.type(),msg.text()));
  await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:')?route.continue():route.abort());
  await page.goto('http://127.0.0.1:'+server.address().port+url,{waitUntil:'networkidle'});
  const actualScript=await page.locator('script').first().textContent();
  const expectedScript=V26_CLIENT_SCRIPT.slice('<script>'.length,-'</script>'.length);
  let firstDiff=0;
  while(firstDiff<Math.min(actualScript.length,expectedScript.length) && actualScript[firstDiff]===expectedScript[firstDiff]) firstDiff++;
  console.log('INLINE SCRIPT COMPARISON',JSON.stringify({
    actualLength:actualScript.length,expectedLength:expectedScript.length,
    firstDiff,actualContext:actualScript.slice(Math.max(0,firstDiff-80),firstDiff+160),
    expectedContext:expectedScript.slice(Math.max(0,firstDiff-80),firstDiff+160)
  }));
  try{new Script(actualScript,{filename:'browser-inline-actual.js'});}
  catch(error){console.log('ACTUAL SCRIPT SYNTAX',error.stack);throw error;}
  assert.equal(await page.locator('input[placeholder="Email"]').isEnabled(),true);
  assert.equal(await page.locator('#v26-shipping').count(),1,'Shipping widget was not mounted');
  assert.equal(await page.locator('#v26-apply').count(),0,'Discount button must remain hidden');
  assert.equal(await page.locator('input[placeholder="Discount code"]').count(),0);
  assert.equal(await page.locator('#billing-same-as-shipping').isChecked(),true);
  assert.equal(await page.locator('#billing-address-fields').isVisible(),false);
  await page.locator('#billing-same-as-shipping').uncheck();
  assert.equal(await page.locator('#billing-address-fields').isVisible(),true);
  assert.equal(await page.locator('#billing-city').count(),1);
  await page.locator('#billing-same-as-shipping').check();
  assert.equal(await page.locator('#billing-address-fields').isVisible(),false);
  await page.locator('input[placeholder="Email"]').fill('test@example.org');
  await page.locator('input[placeholder="Last name"]').fill('Tester');
  await page.locator('input[autocomplete="address-line1"]').fill('123 Main Street');
  await page.locator('input[autocomplete="address-level2"]').fill('Chicago');
  await page.locator('select[autocomplete="address-level1"]').selectOption('IL');
  await page.locator('input[autocomplete="postal-code"]').fill('60601');
  await page.locator('input[autocomplete="postal-code"]').press('Tab');
  try {await page.getByText('Standard delivery').waitFor({timeout:10000});}
  catch(e){
    console.log('[QUOTE DIAGNOSTIC]',await page.evaluate(()=>({
      shipping:document.querySelector('#v26-shipping')?.textContent,
      status:document.querySelector('#v26-shipping')?.nextElementSibling?.textContent,
      apply:document.querySelector('#v26-apply')?.outerHTML,
      scripts:[...document.scripts].map(x=>({length:x.textContent.length,first:x.textContent.slice(0,120),last:x.textContent.slice(-700)})),
      syntax:(()=>{try{new Function(document.scripts[0]?.textContent||'');return 'ok';}catch(e){return String(e.stack)}})()
    })));
    throw e;
  }
  await page.locator('input[name="v26-shipping-0"][value="standard"]').check();
  await page.getByText('USD $61.99',{exact:false}).waitFor({timeout:10000});
  await page.locator('input[name="v26-shipping-0"][value="express"]').check();
  await page.getByText('USD $66.99',{exact:false}).waitFor({timeout:10000});
  assert.equal(await page.locator('button.pay').count(),0,
    'Live checkout must not render a fake payment button');
  await page.screenshot({path:'artifacts/v26-visual/discount-shipping-interactive.png',fullPage:true,animations:'disabled'});
  console.log('PASS: hidden discount, automatic shipping quote, Standard and Express selection, right-hand total, no fake payment');
  await page.close();
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
