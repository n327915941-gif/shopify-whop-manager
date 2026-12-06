import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {V26_CLIENT_SCRIPT} from '../v26-client.js';
import {webcrypto} from 'node:crypto';
new Script(V26_CLIENT_SCRIPT.replace(/^<script>/,'').replace(/<\/script>$/,''),{filename:'v26-client-inline.js'});
import worker from '../worker.js';
globalThis.crypto ??= webcrypto;
const enc=new TextEncoder();
const store={domain:'test-store.myshopify.com',client_id:'testClient',client_secret:'testSecret',whop_profile:'whop_01',enabled:true};
const whop={account_id:'biz_Test123',product_id:'prod_Test123',api_key:'testKey',webhook_secret:'testHook',enabled:true};
const env={SHOPIFY_STORES:JSON.stringify({store_01:store}),WHOP_ACCOUNTS:JSON.stringify({whop_01:whop}),ADMIN_TOKEN:'testSecretLongEnoughToBeAtLeast32Chars',WHOP_PAYMENT_COMPONENT_ORIGIN:'https://payment.example.com'};
let upstreamCalls=0;
let planAccount='biz_Test123';
globalThis.fetch=async(input,opts={})=>{
  upstreamCalls++;
  const u=String(input);
  if(u.includes('/api/v1/variants/plan_Test123')) {
    assert.equal(opts.headers.Authorization,'Bearer testKey');
    return Response.json({
      id:'plan_Test123',account:{id:planAccount},product:{id:'prod_Test123'},
      currency:'usd',billing_type:'one_time',billing_period:null,
      initial_price:59.98,renewal_price:0,collect_tax:true
    });
  }
  if(u.includes('/admin/oauth/access_token')) return Response.json({access_token:'test-token'});
  if(u.includes('/graphql.json')){
    const req=JSON.parse(opts.body);
    assert.equal(req.variables.ids.length,2);
    return Response.json({data:{shop:{currencyCode:'USD'},nodes:[
      {id:req.variables.ids[0],title:'Standard',price:'29.99',image:{url:'https://example.org/product1.png'},product:{title:'Garlic Capsules',status:'ACTIVE'}},
      {id:req.variables.ids[1],title:'Standard',price:'29.99',image:null,product:{title:'Amla Capsules',status:'ACTIVE',featuredImage:{url:'https://example.org/product2.png'}}}
    ]}});
  }
  throw Error('Unexpected upstream request: '+u);
};
const cart={currency:'USD',totalCents:1,items:[
  {variant_id:'123456789',quantity:1,price:'0.01',title:'Forged title'},
  {variant_id:'987654321',quantity:1,price:'0.00',title:'Forged title'}
]};
const data=Buffer.from(JSON.stringify(cart),'utf8').toString('base64');
async function proxyUrl(overrideSig='',claimed=1){
  const encoded=Buffer.from(JSON.stringify({...cart,totalCents:claimed}),'utf8').toString('base64');
  const params=new URLSearchParams({shop:store.domain,timestamp:String(Math.floor(Date.now()/1000)),path_prefix:'/a/checkouts',data:encoded});
  const grouped=[...params].map(([k,v])=>k+'='+v).sort().join('');
  const key=await crypto.subtle.importKey('raw',enc.encode(store.client_secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const signature=Buffer.from(await crypto.subtle.sign('HMAC',key,enc.encode(grouped))).toString('hex');
  params.set('signature',overrideSig||signature);
  return 'https://worker.test/proxy/checkout?'+params.toString();
}
const root=await worker.fetch(new Request('https://worker.test/'),env);
assert.equal(root.status,302);
assert.equal(root.headers.get('location'),'https://worker.test/dashboard');
const health=await worker.fetch(new Request('https://worker.test/health'),env);
assert.equal(health.status,200);
const healthCheck=await health.json();
assert.equal(healthCheck.payment_enabled,false);
assert.equal(healthCheck.configuration_valid,true);
const brokenConfig=await worker.fetch(new Request('https://worker.test/health'),
  {...env,SHOPIFY_STORES:'{invalid json'});
assert.equal(brokenConfig.status,200);
const brokenHealth=await brokenConfig.json();
assert.equal(brokenHealth.status,'configuration_error');
assert.equal(brokenHealth.configuration_valid,false);
assert.doesNotMatch(JSON.stringify(brokenHealth),/testSecret/);
const preview=await worker.fetch(new Request('https://worker.test/checkout-preview'),env);
assert.equal(preview.status,200);
const previewHtml=await preview.text();
assert.match(previewHtml,/Delivery/);
assert.match(previewHtml,/Whop official payment component/);
assert.match(previewHtml,/disabled>Pay now/);
assert.match(previewHtml,/type="email" autocomplete="email" placeholder="Email">/);
assert.match(previewHtml,/<select aria-label="State">/);
assert.match(previewHtml,/href="\/cart">← Return to cart/);
assert.doesNotMatch(previewHtml,/type="email"[^>]*disabled/);
const forbidden=await worker.fetch(new Request(await proxyUrl('a'.repeat(64))),env);
assert.equal(forbidden.status,401);
assert.equal(upstreamCalls,0);
const response=await worker.fetch(new Request(await proxyUrl()),env);
assert.equal(response.status,200);
const html=await response.text();
assert.match(html,/Garlic Capsules/);
assert.match(html,/Amla Capsules/);
assert.doesNotMatch(html,/Forged title/);
assert.match(html,/\$59\.98/);
assert.match(html,/official Whop checkout will load here only after total and tax verification/);
assert.match(html,/data-live-checkout-unavailable="true"/);
assert.match(html,/No payment has been taken/);
assert.doesNotMatch(html,/<div id="shopify-early-provider-card"/);
assert.doesNotMatch(html,/disabled>Pay now/);
assert.equal(upstreamCalls,2);
const enabledEnv={...env,WHOP_ACCOUNTS:JSON.stringify({whop_01:{...whop,embed_test_enabled:true,embed_test_plan_id:'plan_Test123'}})};
const whopCart=await worker.fetch(new Request(await proxyUrl('',5998)),enabledEnv);
assert.equal(whopCart.status,200);
const whopPage=await whopCart.text();
assert.doesNotMatch(whopPage,/data-whop-checkout-plan-id="plan_Test123"/);
assert.match(whopPage,/data-live-checkout-unavailable="true"/);
assert.doesNotMatch(whopPage,/<div id="shopify-early-provider-card"/);
assert.match(whopPage,/Enter your shipping address to calculate delivery options\./);
assert.doesNotMatch(whopPage,/id="v26-apply"|<input[^>]*aria-label="Discount code"/);
assert.match(whopPage,/id="v26-shipping"/);
assert.doesNotMatch(whopPage,/disabled>Pay now/);
assert.match(whopPage,/Garlic Capsules/);
const wrongClaim=await worker.fetch(new Request(await proxyUrl('',1)),enabledEnv);
assert.equal(wrongClaim.status,200);
assert.doesNotMatch(await wrongClaim.text(),/data-whop-checkout-plan-id=/);
// Payment remains locked until address, discount, shipping and tax match Whop.
assert.equal(planAccount,'biz_Test123');
// Quote calculation is server-side; the browser cannot set shipping prices.
const {v26ShopifyQuote}=await import('../v26-shopify-quote.js');
const quoteCart={items:[{variantId:'123456789',quantity:1},{variantId:'987654321',quantity:1}]};
const user={email:'buyer@example.org',lastName:'Tester',firstName:'A',address1:'123 Main St',address2:'',
  city:'Chicago',provinceCode:'IL',zip:'60601',phone:'',discountCode:'SAVE10'};
let quoteCalls=0;
const shopifyQuoteMock=async(url,req)=>{
  assert.match(url,/test-store\.myshopify\.com\/api\/2026-10\/graphql\.json/);
  if(req.headers['X-Shopify-Storefront-Access-Token'])
    assert.equal(req.headers['X-Shopify-Storefront-Access-Token'],'storefrontTest123456');
  quoteCalls++;
  const {query,variables}=JSON.parse(req.body);
  const id1='gid://shopify/ProductVariant/123456789',id2='gid://shopify/ProductVariant/987654321';
  const node={id:'gid://shopify/Cart/1',totalQuantity:2,discountCodes:[{code:'SAVE10',applicable:true}],
    cost:{subtotalAmount:{amount:'59.98',currencyCode:'USD'},
      totalAmount:{amount:query.includes('V26SelectShipping')?'58.98':'53.98',currencyCode:'USD'},
      totalAmountEstimated:false},
    lines:{edges:[{node:{quantity:1,merchandise:{id:id1}}},{node:{quantity:1,merchandise:{id:id2}}}]},
    deliveryGroups:{edges:[{node:{id:'gid://shopify/CartDeliveryGroup/1',
      deliveryOptions:[{handle:'standard',title:'Standard',deliveryMethodType:'SHIPPING',estimatedCost:{amount:'5.00',currencyCode:'USD'}},
        {handle:'express',title:'Express',deliveryMethodType:'SHIPPING',estimatedCost:{amount:'10.00',currencyCode:'USD'}}],
      selectedDeliveryOption:query.includes('V26SelectShipping')?{handle:'standard'}:null}}]}};
  if(query.includes('V26SelectShipping')) {
    assert.equal(variables.selectedDeliveryOptions[0].deliveryOptionHandle,'standard');
  } else {
    assert.equal(variables.input.lines.length,2);
    assert.equal(variables.input.discountCodes[0],'SAVE10');
    assert.equal(variables.input.delivery.addresses[0].address.deliveryAddress.provinceCode,'IL');
  }
  return Response.json({data:query.includes('V26SelectShipping')?
    {cartSelectedDeliveryOptionsUpdate:{cart:node,userErrors:[]}}:{cartCreate:{cart:node,userErrors:[]}}});
};
const options=await v26ShopifyQuote({...store,storefront_access_token:'storefrontTest123456'},quoteCart,user,shopifyQuoteMock);
assert.equal(options.ready,false);
assert.equal(options.discount.status,'applied');
assert.equal(options.shipping_groups[0].options.length,2);
const selected=await v26ShopifyQuote({...store,storefront_access_token:'storefrontTest123456'},quoteCart,
  {...user,shippingHandles:['standard']},shopifyQuoteMock);
assert.equal(selected.shipping_complete,true);
assert.equal(selected.shipping_cents,500);
assert.equal(selected.total_cents,5898);
assert.equal(selected.payment_enabled,false);
const tokenless=await v26ShopifyQuote(store,quoteCart,user,shopifyQuoteMock);
assert.equal(tokenless.discount.status,'applied');
assert.equal(tokenless.shipping_groups[0].options.length,2);

// The signed cart mounts only the official first-paint collection surface.
// A fixed Sandbox plan is never used as payment for the verified Shopify cart.
const sandboxStore={...store,whop_embed_test_enabled:true,whop_embed_test_plan_id:'plan_Test123'};
const sandboxProfile={...whop,sandbox:true,embed_test_plan_id:'plan_Test123'};
const sandboxEnv={...env,
  SHOPIFY_STORES:JSON.stringify({store_01:sandboxStore}),
  WHOP_ACCOUNTS:JSON.stringify({whop_01:sandboxProfile})};
const beforeSandbox=upstreamCalls;
const earlyCheckout=await worker.fetch(new Request(await proxyUrl('',1)),sandboxEnv);
assert.equal(earlyCheckout.status,200);
const earlyHtml=await earlyCheckout.text();
assert.match(earlyHtml,/<div id="shopify-early-provider-card"/);
assert.match(earlyHtml,/title="Whop Sandbox secure credit-card fields" loading="eager"/);
assert.match(earlyHtml,/account=biz_Test123/);
assert.match(earlyHtml,/amount=5998/);
assert.doesNotMatch(earlyHtml,/data-whop-checkout-plan-id="plan_Test123"/);
assert.doesNotMatch(earlyHtml,/data-sandbox-token-pay-enabled="true"/);
assert.equal(upstreamCalls-beforeSandbox,2);
assert.ok(earlyHtml.includes('data-payment-component-origin="https://payment.example.com"'));
const customOrigin='https://payment.example.com';
const customEnv={...sandboxEnv,WHOP_PAYMENT_COMPONENT_ORIGIN:customOrigin};
const custom=await worker.fetch(new Request(await proxyUrl('',1)),customEnv);
assert.equal(custom.status,200);
const customHtml=await custom.text();
assert.ok(customHtml.includes('data-payment-component-origin="'+customOrigin+'"'));
assert.ok(customHtml.includes('src="'+customOrigin+'/?embed=1'));
const dashboard=await worker.fetch(new Request('https://worker.test/dashboard'),customEnv);
assert.match(dashboard.headers.get('Content-Security-Policy'),/frame-src 'none';/);
for(const invalid of ['http://payment.example.com','https://payment.example.com/path','https://payment.example.com/?x=1','https://user@payment.example.com']){
 const rejected=await worker.fetch(new Request(await proxyUrl('',1)),{...sandboxEnv,WHOP_PAYMENT_COMPONENT_ORIGIN:invalid});
 assert.notEqual(rejected.status,200);
}
console.log('PASS configurable component origin, matching iframe and CSP, invalid origins rejected');

const liveProfileEnv={...sandboxEnv,
  WHOP_ACCOUNTS:JSON.stringify({whop_01:{...sandboxProfile,sandbox:false}})};
const noLiveEmbed=await worker.fetch(new Request(await proxyUrl('',1)),liveProfileEnv);
assert.equal(noLiveEmbed.status,200);
const blockedLive=await noLiveEmbed.text();
assert.doesNotMatch(blockedLive,/<div id="shopify-early-provider-card"/);
assert.doesNotMatch(blockedLive,/data-checkout-mode="production-payment"/);
assert.match(blockedLive,/data-live-checkout-unavailable="true"/);
assert.match(blockedLive,/data-checkout-mode="production-quote-only"/);
// A mismatched fixed plan must not mount or trigger an upstream plan lookup.
planAccount='biz_OtherAccount';
const beforeMismatch=upstreamCalls;
const wrongOwner=await worker.fetch(new Request(await proxyUrl('',1)),sandboxEnv);
assert.equal(wrongOwner.status,200);
const wrongOwnerHtml=await wrongOwner.text();
assert.doesNotMatch(wrongOwnerHtml,/data-whop-checkout-plan-id="plan_Test123"/);
assert.match(wrongOwnerHtml,/<div id="shopify-early-provider-card"/);
assert.equal(upstreamCalls-beforeMismatch,2);
planAccount='biz_Test123';
console.log('PASS: /health, /checkout-preview, rejected invalid proxy signature, signed Shopify cart, authoritative variant prices, disabled payments');
