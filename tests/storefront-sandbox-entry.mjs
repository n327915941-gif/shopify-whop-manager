import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script,createContext} from 'node:vm';
const source=readFileSync(new URL('../extensions/storefront-extension/assets/storefront.js',import.meta.url),'utf8');
const flush=()=>new Promise(resolve=>setTimeout(resolve,0));
function simulation({requested=true,ready=true,cartOk=true,production=false,qa=false,merchant=false,merchantValid=true,fragment=false,storageBlocked=false,productionNavigation=true,diagnosticOk=true}={}){
  const handlers={},navigations=[],notices=[],requests=[];
  const ticket='mp1.1234567890.'+'a'.repeat(32)+'.'+'b'.repeat(64);
  let resolveDiagnostic;
  const diagnostic=new Promise(resolve=>{resolveDiagnostic=resolve;});
  class E {}
  const element={dataset:{shop:'test.myshopify.com',checkoutPreview:String(requested),debug:'false'}};
  const makeNode=()=>({style:{},setAttribute(){},addEventListener(){},replaceChildren(){},append(...x){this.children=x;}});
  const document={readyState:'complete',documentElement:{},
    body:{append:x=>notices.push(x),prepend:x=>notices.push(x)},
    addEventListener:(k,f)=>{(handlers[k]??=[]).push(f);},
    dispatchEvent(){},querySelectorAll:s=>s==='[data-storefront-manager]'?[element]:[],
    querySelector:()=>null,createElement:makeNode};
  const window={location:{assign:url=>navigations.push(url)},addEventListener:(k,f)=>{(handlers[k]??=[]).push(f);}};
  const fetch=async url=>{
    requests.push(url);
    if(url.includes('/diagnostic'))return diagnostic;
    if(url.startsWith('/a/checkouts/proxy/merchant-preview?preview_ticket='))return {ok:merchantValid,json:async()=>({merchant_preview_ready:merchantValid,payment_enabled:false})};
    assert.equal(url,'/cart.js');
    return {ok:cartOk,json:async()=>({currency:'USD',total_price:6499,items:[{variant_id:123,quantity:1}]})};
  };
  new Script(source).runInContext(createContext({document,window,location:{pathname:'/cart',hash:fragment?'#merchant-preview='+ticket:qa?'#production-checkout-qa':'',search:''},fetch,console,
    Element:E,HTMLAnchorElement:class{},HTMLFormElement:class{},MutationObserver:class{observe(){}},
    sessionStorage:{getItem:()=>{if(storageBlocked)throw Error('blocked');return merchant?ticket:null;},setItem(){if(storageBlocked)throw Error('blocked');},removeItem(){}},history:{replaceState(){}},
    requestAnimationFrame:f=>f(),CustomEvent:class{},AbortSignal,TextEncoder,btoa}));
  const click=(text='')=>{
    const button={textContent:text,name:text?'':'checkout',closest:()=>button};
    const event={target:button,preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;}};
    for(const handler of handlers.click||[])handler(event);
    return event;
  };
  const finish=()=>resolveDiagnostic({ok:diagnosticOk,headers:{get:()=> 'application/json'},text:async()=>JSON.stringify({
    proxy_verified:true,shop:'test.myshopify.com',sandbox_checkout_ready:ready,whop_binding_enabled:true,checkout_environment:production?'production':'sandbox',production_checkout_navigation_ready:production&&productionNavigation,production_checkout_enabled:false})});
  return {click,finish,navigations,notices,requests,restore:()=>{for(const f of handlers.pageshow||[])f({persisted:true});}};
}
const early=simulation({production:true});
assert.equal(early.click('CHECK OUT NOW').prevented,true,'quick click waits for readiness');
assert.equal(early.click().prevented,true,'repeat click cannot escape into native checkout');
assert.deepEqual(early.navigations,[]);
early.finish();await flush();await flush();
assert.equal(early.navigations.length,1);
assert.match(early.navigations[0],/^\/a\/checkouts\/proxy\/checkout\?data=/);
assert.equal(early.requests.filter(x=>x==='/cart.js').length,1);
for(const opts of [{ready:false},{production:true,cartOk:false}]){
  const x=simulation(opts);assert.equal(x.click().prevented,true);x.finish();await flush();await flush();
  assert.equal(x.navigations.length,0,'no silent redirect to native checkout');
  assert.equal(x.notices.length,1);
  if(opts.ready===false){assert.equal(x.click().prevented,true,'unavailable checkout never falls back to native checkout');await flush();}
}
const disabled=simulation({requested:false});disabled.finish();await flush();
assert.equal(disabled.click().prevented,true,'enabled embed blocks native checkout when Sandbox is unavailable');await flush();assert.equal(disabled.navigations.length,0);
console.log('PASS production storefront: immediate click, single navigation, signed readiness, explicit failure, disabled Sandbox');

for(const qa of [false,true]){
 const x=simulation({requested:false,ready:false,production:true,qa});
 x.finish();await flush();
 assert.equal(x.click().prevented,true);
 await flush();await flush();
 assert.equal(x.navigations.length,1);
 assert.match(x.navigations[0],/^\/a\/checkouts\/proxy\/checkout\?data=/);
}
console.log('PASS ordinary Production checkout uses the signed custom route regardless of obsolete QA fragment');

for(const merchantValid of [true,false]){
 const x=simulation({requested:false,ready:false,production:true,merchant:true,merchantValid,productionNavigation:false});
 x.finish();await flush();await flush();
 const event=x.click();await flush();await flush();
 assert.equal(!!event.prevented,true);
 assert.equal(x.navigations.length,merchantValid?1:0);
 if(merchantValid)assert.match(x.navigations[0],/^\/a\/checkouts\/proxy\/merchant-preview\?preview_ticket=mp1\./);
}
console.log('PASS merchant preview still requires a valid ticket and cannot fall back to native checkout');

const direct=simulation({requested:false,ready:false,production:true,fragment:true,storageBlocked:true});
direct.finish();await flush();await flush();
assert.equal(direct.click().prevented,true,'valid URL ticket works even when session storage is blocked');
await flush();await flush();
assert.match(direct.navigations[0],/^\/a\/checkouts\/proxy\/merchant-preview\?/);
direct.restore();direct.click();await flush();await flush();
assert.equal(direct.navigations.length,2,'back-forward cache does not retain the navigation lock');
const inconsistent=simulation({requested:true,ready:true,production:true,productionNavigation:false});
inconsistent.finish();await flush();
assert.equal(inconsistent.click().prevented,true,'Production never falls back to native checkout');await flush();assert.equal(inconsistent.navigations.length,0,'Production never follows a Sandbox readiness flag');
console.log('PASS Production merchant preview fragment, blocked storage, and back-button recovery');

const failed=simulation({production:true,diagnosticOk:false});
assert.equal(failed.click().prevented,true);failed.finish();await flush();await flush();
assert.equal(failed.navigations.length,0);assert.equal(failed.notices.length,1);
assert.equal(failed.notices[0].children.length,2,'error notice includes a cart recovery link');
assert.equal(failed.notices[0].children[1].href,'/cart','recovery must return to cart, never native checkout');
assert.equal(failed.notices[0].children[1].textContent,'Return to cart');
assert.equal(failed.navigations.length,0,'no automatic navigation after failure');
assert.equal(failed.click().prevented,true);await flush();
console.log('PASS failed connection keeps cart and never routes to Shopify native checkout');
