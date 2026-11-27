import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script,createContext} from 'node:vm';
const source=readFileSync(new URL('../extensions/storefront-extension/assets/storefront.js',import.meta.url),'utf8');
const flush=()=>new Promise(resolve=>setTimeout(resolve,0));
function simulation({requested=true,ready=true,cartOk=true,production=false,qa=false}={}){
  const handlers={},navigations=[],notices=[],requests=[];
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
  const window={location:{assign:url=>navigations.push(url)}};
  const fetch=async url=>{
    requests.push(url);
    if(url.includes('/diagnostic'))return diagnostic;
    assert.equal(url,'/cart.js');
    return {ok:cartOk,json:async()=>({currency:'USD',total_price:6499,items:[{variant_id:123,quantity:1}]})};
  };
  new Script(source).runInContext(createContext({document,window,location:{pathname:'/cart',hash:qa?'#production-checkout-qa':''},fetch,console,
    Element:E,HTMLAnchorElement:class{},HTMLFormElement:class{},MutationObserver:class{observe(){}},
    requestAnimationFrame:f=>f(),CustomEvent:class{},AbortSignal,TextEncoder,btoa}));
  const click=()=>{
    const button={name:'checkout',closest:()=>button};
    const event={target:button,preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;}};
    for(const handler of handlers.click||[])handler(event);
    return event;
  };
  const finish=()=>resolveDiagnostic({ok:true,headers:{get:()=> 'application/json'},text:async()=>JSON.stringify({
    proxy_verified:true,shop:'test.myshopify.com',sandbox_checkout_ready:ready,whop_binding_enabled:true,checkout_environment:production?'production':'sandbox',production_checkout_enabled:false})});
  return {click,finish,navigations,notices,requests};
}
const early=simulation();
assert.equal(early.click().prevented,true,'quick click waits for readiness');
assert.equal(early.click().prevented,true,'repeat click cannot escape into native checkout');
assert.deepEqual(early.navigations,[]);
early.finish();await flush();await flush();
assert.equal(early.navigations.length,1);
assert.match(early.navigations[0],/^\/a\/checkouts\/proxy\/checkout\?data=/);
assert.equal(early.requests.filter(x=>x==='/cart.js').length,1);
for(const opts of [{ready:false},{cartOk:false}]){
  const x=simulation(opts);assert.equal(x.click().prevented,true);x.finish();await flush();await flush();
  assert.equal(x.navigations.length,0,'no silent redirect to native checkout');
  assert.equal(x.notices.length,1);
  if(opts.ready===false)assert.notEqual(x.click().prevented,true,'unavailable sandbox leaves subsequent native checkout alone');
}
const disabled=simulation({requested:false});disabled.finish();await flush();
assert.notEqual(disabled.click().prevented,true,'merchant opt-out leaves native checkout alone');
console.log('PASS sandbox storefront: immediate click, single navigation, signed readiness, explicit failure, disabled embed');

const prodQa=simulation({requested:false,ready:false,production:true,qa:true});
prodQa.finish();await flush();await flush();
assert.equal(prodQa.click().prevented,true);await flush();await flush();
assert.equal(prodQa.navigations.length,1);
assert.match(prodQa.navigations[0],/^\/a\/checkouts\/proxy\/checkout\?production_qa=1&data=/);
assert.equal(prodQa.requests.filter(x=>x==='/cart.js').length,1);
const ordinaryProd=simulation({requested:false,ready:false,production:true});
ordinaryProd.finish();await flush();
assert.notEqual(ordinaryProd.click().prevented,true);assert.equal(ordinaryProd.navigations.length,0);
const wrongEnvironment=simulation({requested:false,ready:false,qa:true});
wrongEnvironment.finish();await flush();
assert.notEqual(wrongEnvironment.click().prevented,true);
console.log('PASS explicit Production cart QA mode is nonpayable and normal checkout remains unchanged');
