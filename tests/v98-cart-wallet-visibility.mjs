import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script,createContext} from 'node:vm';

const source=readFileSync(new URL('../extensions/storefront-extension/assets/storefront.js',import.meta.url),'utf8');
const liquid=readFileSync(new URL('../extensions/storefront-extension/blocks/app-embed.liquid',import.meta.url),'utf8');
new Script(source,{filename:'storefront.js'});
assert.ok(source.includes(String.raw`const cartPage = /^\/cart`));
assert.match(liquid,/{% if request\.page_type == 'cart' %}/);
assert.match(liquid,/shopify-accelerated-checkout-cart/);
assert.match(liquid,/shopify-payment-terms/);

async function simulate(pathname,enabled=true,ready=true,production=false) {
 const hidden=[];
 const element=(name)=>({
  name,
  style:{setProperty:(prop,value,priority)=>hidden.push({name,prop,value,priority})},
  setAttribute:()=>{},
  closest:()=>null,
  querySelector:()=>null
 });
 const wallet=element('wallet');
 const installment=element('installment');
 const checkout=element('checkout');
 const embed={dataset:{initialized:'false',shop:'test.myshopify.com',
   checkoutPreview:enabled?'true':'false',debug:'false'}};
 class E {}
 class Observer {observe(){}}
 const document={
  readyState:'complete',documentElement:{},
  addEventListener(){},dispatchEvent(){},
  querySelectorAll(sel){
   if(sel==='[data-storefront-manager]')return [embed];
   if(sel.includes('shopify-accelerated-checkout-cart') || sel.includes('.shopify-payment-button'))return [wallet];
   if(sel.includes('shopify-payment-terms'))return [installment];
   if(sel.includes('form[action*="/cart"]'))return [];
   return [];
  }
 };
 const ctx=createContext({
  document,window:{},location:{pathname},
  MutationObserver:Observer,
  Element:E,HTMLAnchorElement:class{},HTMLFormElement:class{},
  CustomEvent:class{},AbortSignal,
  requestAnimationFrame:fn=>fn(),
  fetch:async()=>({ok:true,status:200,headers:{get:()=> 'application/json'},
   text:async()=>JSON.stringify({proxy_verified:true,shop:'test.myshopify.com',
    version:'test',whop_binding_enabled:true,checkout_environment:production?'production':'sandbox',production_checkout_navigation_ready:production,sandbox_checkout_ready:!production&&ready})}),
  console
 });
 new Script(source).runInContext(ctx);
 await new Promise(resolve=>setTimeout(resolve,0));
 return {hidden,wallet,installment,checkout};
}
let state=await simulate('/cart',true,true,true);
assert.equal(state.hidden.filter(x=>x.name==='wallet').length,1);
assert.equal(state.hidden.filter(x=>x.name==='installment').length,1);
assert.equal(state.hidden.filter(x=>x.name==='checkout').length,0);
state=await simulate('/cart',false);
assert.equal(state.hidden.length,0);
state=await simulate('/cart',true,false);
assert.equal(state.hidden.length,0,'unavailable sandbox must not hide native controls');
state=await simulate('/products/shoes',true,true,true);
assert.equal(state.hidden.filter(x=>x.name==='wallet').length,1);
assert.equal(state.hidden.filter(x=>x.name==='checkout').length,0);
console.log('PASS: cart wallets and financing banner hidden, native Checkout kept and product express wallets suppressed');

state=await simulate('/cart',false,false,true);
assert.equal(state.hidden.filter(x=>x.name==='wallet').length,1,'Production hides express wallets independently of the Sandbox toggle');
assert.equal(state.hidden.filter(x=>x.name==='checkout').length,0);
console.log('PASS Production wallet controls preserve the primary Checkout button');
