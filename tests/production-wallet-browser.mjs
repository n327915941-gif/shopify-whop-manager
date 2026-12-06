// Browser fixture for the actual WalletTokenFrame. The provider is mocked:
 // no Whop traffic, real wallet authorizations, charges, or orders.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {chromium} from 'playwright';
const require=createRequire(new URL('../payment-element-ui/package.json',import.meta.url));
const {build}=require('esbuild');
const entry=new URL('../payment-element-ui/',import.meta.url);
const mock=`
import React from 'react';
export function loadWhop(){return {};}
export function WhopElements({children}){return children;}
const art='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="60" height="24"><rect width="60" height="24" fill="black"/></svg>');
const whop={payments:{paymentRequest:{create(options){
  window.__options=options;
  return {onShippingAddressChange(fn){window.__address=fn;return ()=>{};},onShippingOptionChange(fn){window.__option=fn;return ()=>{};},async canMakePayment({types}){
    if(types.includes('google_pay')&&!options.paymentMethodConfiguration.enabled.includes('card'))throw Error('Missing Google Pay parent card method');
    const both=window.__both;
    const wallets={};
    for(const t of types)wallets[t]={button:{light:{color:'#111111',image:art}}};
    return {applePay:!window.__none&&both&&types.includes('apple_pay'),googlePay:!window.__none&&types.includes('google_pay'),wallets};
  },show(type){
    window.__opens=(window.__opens||0)+1;
    return new Promise((resolve,reject)=>{window.__finish=(extra={})=>resolve({type,ctok:'ctok_MockOnly',...extra});window.__cancel=()=>reject(Error('Canceled'));});
  }};
}}}};
export function useWhop(){return whop;}
`;
const compiled=await build({stdin:{contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import WalletTokenFrame from './WalletTokenFrame.jsx';
createRoot(document.getElementById('root')).render(<WalletTokenFrame accountId="biz_Test" origin={new URLSearchParams(location.search).get('parent')}/>);
`,resolveDir:decodeURIComponent(entry.pathname),loader:'jsx'},bundle:true,write:false,
  platform:'browser',format:'iife',plugins:[{name:'offline-wallet-sdk',setup(b){
    b.onResolve({filter:/^@whop\/elements(-react)?$/},()=>({path:'sdk',namespace:'mock'}));
    b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:mock,loader:'jsx',resolveDir:decodeURIComponent(entry.pathname)}));
  }}]});
const listen=async handler=>{const server=createServer(handler);await new Promise(r=>server.listen(0,'127.0.0.1',r));return server;};
const address=s=>'http://127.0.0.1:'+s.address().port;
const child=await listen((req,res)=>{
  if(req.url==='/bundle.js'){res.setHeader('Content-Type','text/javascript');res.end(compiled.outputFiles[0].text);return;}
  res.setHeader('Content-Type','text/html');res.end('<!doctype html><body style="margin:0"><div id="root"></div><script>window.__both=true</script><script src="/bundle.js"></script></body>');
});
const parent=await listen((req,res)=>{
  res.setHeader('Content-Type','text/html');
  res.end('<!doctype html><section id="panel" hidden><iframe width="400" height="48" allow="payment *" src="'+address(child)+'/?parent='+encodeURIComponent(address(parent))+'"></iframe><div>OR</div></section><script>window.messages=[];window.addEventListener("message",e=>{if(e.origin!=='+JSON.stringify(address(child))+'||e.source!==document.querySelector("iframe").contentWindow)return;messages.push(e.data);if(e.data.kind==="shopify-whop-wallet-layout-v1")document.querySelector("#panel").hidden=!e.data.height;});window.send=m=>document.querySelector("iframe").contentWindow.postMessage(m,'+JSON.stringify(address(child))+');</script>');
});
let browser;
try{
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage();
  await page.route('**/*',r=>r.request().url().startsWith(address(parent))||r.request().url().startsWith(address(child))?r.continue():r.abort());
  await page.goto(address(parent));
  await page.waitForFunction(()=>messages.some(m=>m.kind==='shopify-whop-wallet-frame-ready-v1'));
  const frame=page.frames().find(f=>f.url().startsWith(address(child)));
  const quote={kind:'shopify-whop-wallet-quote-v1',revision:1,intent_id:'ci_'+'a'.repeat(56),amount_cents:1720,methods:['apple_pay','google_pay'],email:'buyer@example.invalid'};
  await page.evaluate(q=>send(q),quote);
  await page.waitForFunction(()=>messages.some(m=>m.kind==='shopify-whop-wallet-diagnostic-v1'&&m.code==='WALLETS_AVAILABLE'&&m.available.length===1&&m.available[0]==='google_pay'));
  await frame.getByRole('button',{name:'Google Pay'}).waitFor();
  assert.equal(await frame.locator('button[aria-label="Apple Pay"]').count(),0);
  assert.ok((await frame.getByRole('button',{name:'Google Pay'}).boundingBox()).width>380);
  assert.deepEqual(await frame.evaluate(()=>window.__options.paymentMethodConfiguration.enabled),['card','google_pay']);
  assert.ok(await page.locator('#panel').isVisible());
  await frame.getByRole('button',{name:'Google Pay'}).click();
  await frame.waitForFunction(()=>typeof __cancel==='function');
  await frame.evaluate(()=>__cancel());
  await frame.waitForFunction(()=>document.querySelector('button[aria-label="Google Pay"]')?.disabled===false);
  assert.equal(await page.evaluate(()=>messages.filter(m=>m.confirmation_token).length),0);
  await frame.getByRole('button',{name:'Google Pay'}).click();
  await frame.waitForFunction(()=>__opens===2);
  await frame.evaluate(()=>__finish());
  await page.waitForFunction(()=>messages.some(m=>m.confirmation_token==='ctok_MockOnly'));
  // A handed-off wallet token must not reopen the same quote before parent revocation.
  await frame.waitForFunction(()=>Array.from(document.querySelectorAll('button')).every(b=>b.disabled));
  await frame.evaluate(()=>{for(const b of document.querySelectorAll('button'))b.click();});
  assert.equal(await frame.evaluate(()=>window.__opens),2,'wallet must remain locked after token handoff');
  assert.equal(await page.evaluate(()=>messages.filter(m=>m.confirmation_token).length),1);
  const token=await page.evaluate(()=>messages.find(m=>m.confirmation_token));
  assert.equal(token.revision,1);assert.equal(token.amount_cents,1720);assert.equal(token.intent_id,quote.intent_id);
  await page.evaluate(q=>send({...q,revision:2,methods:['google_pay']}),quote);
  await frame.getByRole('button',{name:'Apple Pay'}).waitFor({state:'detached'});
  await frame.getByRole('button',{name:'Google Pay'}).waitFor();
  assert.ok((await frame.getByRole('button',{name:'Google Pay'}).boundingBox()).width>380);
  await frame.getByRole('button',{name:'Google Pay'}).click();
  await frame.waitForFunction(()=>__opens===3);
  await page.evaluate(()=>{document.querySelector('#panel').hidden=true;send({kind:'shopify-whop-verified-amount-reset-v1'});});
  // Hidden ancestor removes accessible roles before the child processes reset.
  // Wait for the actual revocation acknowledgment, not accessibility visibility.
  await page.waitForFunction(()=>messages.some(m=>m.kind==='shopify-whop-wallet-reset-ack-v1'&&m.revision===2));
  await frame.locator('button[aria-label="Google Pay"]').waitFor({state:'detached'});
  await frame.evaluate(async parentOrigin=>{
    __finish();
    // Drain the token promise continuations, then enqueue a same-source message.
    await new Promise(resolve=>setTimeout(resolve,0));
    window.parent.postMessage({kind:'test-late-result-drained'},parentOrigin);
  },address(parent));
  await page.waitForFunction(()=>messages.some(m=>m.kind==='test-late-result-drained'));
  await page.evaluate(q=>send({...q,revision:3,methods:[]}),quote);
  assert.equal(await frame.locator('button').count(),0);
  assert.equal(await page.locator('#panel').isVisible(),false);
  assert.equal(await page.evaluate(()=>messages.filter(m=>m.confirmation_token).length),1);
  // A template can allow both wallets while the device exposes only one or none.
  await frame.evaluate(()=>{window.__both=false;});
  await page.evaluate(q=>send({...q,revision:4}),quote);
  await frame.getByRole('button',{name:'Google Pay'}).waitFor();
  assert.equal(await frame.getByRole('button',{name:'Apple Pay'}).count(),0);
  assert.ok((await frame.getByRole('button',{name:'Google Pay'}).boundingBox()).width>380);
  await frame.evaluate(()=>{window.__none=true;});
  await page.evaluate(q=>send({...q,revision:5}),quote);
  await frame.locator('button[aria-label="Google Pay"]').waitFor({state:'detached'});
  await page.waitForFunction(()=>messages.some(m=>m.kind==='shopify-whop-wallet-layout-v1'&&m.revision===5&&m.height===0));
  assert.equal(await page.locator('#panel').isVisible(),false);
  await page.waitForFunction(()=>messages.some(m=>m.kind==='shopify-whop-wallet-diagnostic-v1'&&m.revision===5&&m.code==='NO_DEVICE_WALLETS'));
  assert.equal(await page.evaluate(()=>messages.filter(m=>m.confirmation_token).length),1);

  // Pre-address flow: no ci_ or email at bootstrap, only a nonpayable estimate.
  await frame.evaluate(()=>{window.__none=false;});
  await page.evaluate(()=>send({kind:'shopify-whop-wallet-bootstrap-v1',revision:6,account_id:'biz_Test',
    amount_cents:1700,methods:['google_pay']}));
  await frame.getByRole('button',{name:'Google Pay'}).waitFor();
  await frame.getByRole('button',{name:'Google Pay'}).click();
  await frame.waitForFunction(()=>__opens===4);
  await frame.evaluate(()=>{void __address({address:{city:'Boston',state:'MA',postal_code:'02108',country:'US'},
    updateWith:v=>{window.__regionalAnswer=v;}});});
  await page.waitForFunction(()=>messages.some(m=>m.kind==='shopify-whop-wallet-region-request-v1'&&m.revision===6));
  const request=await page.evaluate(()=>messages.find(m=>m.kind==='shopify-whop-wallet-region-request-v1'&&m.revision===6));
  assert.deepEqual(request.region,{country:'US',city:'Boston',state:'MA',postal_code:'02108',shipping_option:''});
  await page.evaluate(id=>send({kind:'shopify-whop-wallet-region-result-v1',revision:6,request_id:id,ok:true,
    quote:{ok:true,currency:'USD',total_estimated:true,payment_reconciliation_ready:false,payment_enabled:false,
      total_cents:2200,selected_shipping_option:'express',shipping_options:[{id:'express',label:'Express',amount:500}]}}),request.request_id);
  await frame.waitForFunction(()=>__regionalAnswer?.amount===2200);
  await frame.evaluate(()=>{
    const contact={name:'Example Buyer',line1:'1 Test Street',city:'Boston',state:'MA',postal_code:'02108',country:'US'};
    __finish({shipping:{address:contact,option:{id:'express'}},billing:{address:contact},payer:{email:'buyer@example.invalid'}});
  });
  await page.waitForFunction(()=>messages.some(m=>m.kind==='shopify-whop-wallet-final-candidate-v1'));
  const candidate=await page.evaluate(()=>messages.find(m=>m.kind==='shopify-whop-wallet-final-candidate-v1'));
  assert.equal(candidate.form.wallet_amount_cents,2200);
  assert.equal(candidate.form.address1,'1 Test Street');
  assert.deepEqual(candidate.form.shippingHandles,['express']);
  assert.equal(candidate.intent_id,undefined);
  assert.equal(await page.evaluate(()=>messages.filter(m=>m.kind==='shopify-whop-confirmation-token-v1').length),1,
    'regional candidate must not use the ordinary signed token message before final quote');
  await page.evaluate(q=>send({...q,revision:7,methods:['apple_pay']}),quote);
  await frame.locator('button').waitFor({state:'detached'});
  assert.equal(await frame.locator('button').count(),0,'Apple-only template must not expose a wallet');
  assert.equal(await frame.evaluate(()=>window.__opens),4);
  console.log('PASS: actual wallet frame with offline SDK: Apple Pay excluded, Google Pay full-width, cancel, token handoff, stale quote reset and no wallet opt-in');
}finally{if(browser)await browser.close();await Promise.all([parent,child].map(s=>new Promise(r=>s.close(r))));}
