import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script,createContext} from 'node:vm';
const source=readFileSync(new URL('../extensions/storefront-extension/assets/product-buy-now.js',import.meta.url),'utf8');
const liquid=readFileSync(new URL('../extensions/storefront-extension/blocks/app-embed.liquid',import.meta.url),'utf8');
assert.match(liquid,/product-buy-now\.js/);
assert.doesNotMatch(source,/fetch\s*\(/);
const flush=()=>new Promise(r=>setTimeout(r,0));
async function simulate({id='123',quantity='2',ready=true,environment='production',available=true,currency='USD',property=false,merchant=false,composed=false}={}){
 const handlers={},navigations=[],notices=[];
 class F {
   action='https://example.myshopify.com/cart/add';
   closest(){return null;}checkValidity(){return true;}reportValidity(){}
   querySelector(){return {disabled:!available,getAttribute(){return null;}};}
 }
 const form=new F();
 class FD {
   getAll(key){return key==='id'?[id]:key==='quantity'?[quantity]:[];}
   *[Symbol.iterator](){yield ['id',id];yield ['quantity',quantity];if(property)yield ['properties[Engraving]','A'];}
 }
 const native={form,closest(s){if(s.includes('data-managed-product-buy-now')||s.includes('cart-drawer'))return null;return s.includes('.shopify-payment-button')?this:null;},parentElement:null};
 const document={readyState:'complete',documentElement:{},body:{append(x){notices.push(x);}},
   querySelector:s=>s==='[data-storefront-manager]'?{}:null,querySelectorAll:()=>[],
   createElement:()=>({setAttribute(){},style:{}}),
   addEventListener(k,f){(handlers[k]??=[]).push(f);},removeEventListener(){}};
 const window={StorefrontManager:{connection:'verified',checkoutPreviewReady:ready,checkoutEnvironment:environment,merchantPreviewReady:merchant},
   Shopify:{currency:{active:currency}},location:{assign:u=>navigations.push(u)},addEventListener(){}};
 new Script(source).runInContext(createContext({document,window,location:{href:'https://example.myshopify.com/products/example',origin:'https://example.myshopify.com'},HTMLFormElement:F,FormData:FD,URL,TextEncoder,btoa,MutationObserver:class{observe(){}},requestAnimationFrame:f=>f(),setTimeout,clearTimeout}));
 const click=()=>{const e={target:composed?{}:native,composedPath:()=>composed?[{},native]:[native],preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;}};for(const f of handlers.click||[])f(e);return e;};
 assert.equal(click().prevented,true);click();await flush();await flush();
 return {navigations,notices};
}
for(const environment of ['production']){
 const x=await simulate({environment});assert.equal(x.navigations.length,1);
 const u=new URL(x.navigations[0],'https://example.myshopify.com');
 assert.equal(u.pathname,'/a/checkouts/proxy/checkout');assert.equal(u.searchParams.get('buy_now'),'1');
 assert.deepEqual(JSON.parse(Buffer.from(u.searchParams.get('data'),'base64')),{currency:'USD',items:[{variant_id:'123',quantity:2}]});
}
assert.equal((await simulate({composed:true})).navigations.length,1);
for(const options of [{environment:'sandbox'},{ready:false},{quantity:'0'},{id:'bad'},{available:false},{currency:'EUR'},{property:true},{merchant:true}]){
 const x=await simulate(options);assert.equal(x.navigations.length,0);assert.ok(x.notices.length>0);
}
console.log('PASS product Buy it now uses selected variant and quantity only, no cart mutation, explicit readiness, no native fallback');
