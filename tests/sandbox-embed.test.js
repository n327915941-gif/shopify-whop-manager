import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createSandboxHandler,sandboxPlanReady} from '../sandbox/sandbox-worker.js';
const env={WHOP_SANDBOX_API_KEY:'sandbox-test-only',
  WHOP_SANDBOX_COMPANY_ID:'biz_ukZR6ReoaEcKAE',
  SANDBOX_CHECK_TOKEN:'x'.repeat(48)};
const product={id:'prod_MLz3uYzYkWZ3w',title:'Shopify Checkout Test',
  visibility:'visible',account:{id:env.WHOP_SANDBOX_COMPANY_ID},
  default_variant:{id:'plan_qPTerllrdvJsJ'}};
const plan={id:'plan_qPTerllrdvJsJ',company:{id:env.WHOP_SANDBOX_COMPANY_ID},
  product:{id:product.id},visibility:'visible',billing_type:'one_time',
  currency:'usd',initial_price:1,renewal_price:0,billing_period:null};
function handler(prod=product,variant=plan){
 return createSandboxHandler(async u=>{
   const resource=u.pathname.split('/').pop();
   assert.equal(u.host,'sandbox-api.whop.com');
   return {ok:true,status:200,json:async()=>({data:[resource==='products'?prod:variant]})};
 });
}
const request=(path,token=env.SANDBOX_CHECK_TOKEN)=>new Request('https://sandbox.example.workers.dev'+path,
 {headers:token?{'X-Sandbox-Check-Token':token}:{}});
test('expected sandbox merchant, exact product, plan and USD one-time dollar pass',async()=>{
 const resp=await handler()(request('/embed-check'),env),data=await resp.json();
 assert.equal(resp.status,200);assert.equal(data.ready,true);
 assert.equal(data.plan_id,'plan_qPTerllrdvJsJ');
 assert.equal(data.amount_usd,'1.00');
 assert.equal(data.automatic_order_sync,false);
});
for(const [label,p,variant] of [
 ['wrong product',{...product,id:'prod_wrong'},plan],
 ['wrong plan',product,{...plan,id:'plan_wrong'}],
 ['wrong merchant',{...product,account:{id:'biz_other'}},plan],
 ['wrong amount',product,{...plan,initial_price:2}],
 ['wrong currency',product,{...plan,currency:'eur'}],
 ['recurring plan',product,{...plan,billing_type:'renewal',billing_period:30}],
 ['hidden plan',product,{...plan,visibility:'hidden'}],
]){
 test('blocks '+label,async()=>{
   const r=await handler(p,variant)(request('/embed-check'),env);
   assert.equal(r.status,409);
   assert.equal((await r.json()).ready,false);
 });
}
test('rejects unauthorized embed-check before any upstream call',async()=>{
 let calls=0;
 const h=createSandboxHandler(async()=>{calls++;throw Error('network should not run');});
 const r=await h(request('/embed-check',null),env);
 assert.equal(r.status,401);assert.equal(calls,0);
});
test('rejects wrong configured sandbox business',async()=>{
 let calls=0;
 const h=createSandboxHandler(async()=>{calls++;});
 const r=await h(request('/embed-check'),{...env,WHOP_SANDBOX_COMPANY_ID:'biz_other'});
 assert.equal(r.status,409);assert.equal(calls,0);
});
test('browser page uses official Elements and explicitly chooses sandbox',async()=>{
 const r=await handler()(request('/embed',null),env);
 const html=await r.text();
 assert.equal(r.status,200);
 assert.match(html,/cdn\.whop\.com\/elements\/amber\/elements\.js/);
 assert.match(html,/WhopElements\(\{environment:'sandbox'\}\)/);
 assert.match(html,/checkout\.create\('checkout'\)\.mount\('#checkout'\)/);
 assert.match(html,/\/embed-check/);
 assert.match(html,/SANDBOX_CHECK_TOKEN/);
 assert.equal(html.includes(env.SANDBOX_CHECK_TOKEN),false);
 assert.equal(html.includes(env.WHOP_SANDBOX_API_KEY),false);
 assert.equal(r.headers.get('Cache-Control'),'no-store');
 const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
 assert.ok(script);
 assert.doesNotThrow(()=>new vm.Script(script));
});
test('checkout return page never claims paid or Shopify order created',async()=>{
 const r=await handler()(request('/embed-complete',null),env);
 const result=await r.json();
 assert.equal(result.shopify_order_created,false);
});
test('strict plan validation rejects missing checkout product matching',()=>{
 const x={company_id:'biz_ukZR6ReoaEcKAE',
 products:{ok:true,items:[{id:product.id,visibility:'visible',default_plan_id:'plan_wrong'}]},
 plans:{ok:true,items:[{id:plan.id,product_id:product.id,visibility:'visible',
 plan_type:'one_time',currency:'usd',initial_price:1,renewal_price:0,billing_period:null}]}};
 assert.equal(sandboxPlanReady(x),false);
});
