import assert from 'node:assert/strict';
import {discoverWhopAccount,discoverProductionTemplates} from '../whop-account-discovery.js';
const key='apik_test_secret';
const requests=[];
const mock=async(url,opts)=>{
  requests.push([url,opts.method]);
  assert.equal(opts.headers.Authorization,'Bearer '+key);
  assert.equal(opts.redirect,'manual');
  assert.equal(new URL(url).searchParams.get('first'),'50');
  if(url.includes('/accounts?'))return Response.json({data:[{id:'biz_123',title:'Example',secret:key}],page_info:{has_next_page:false}});
  const q=new URL(url).searchParams;
  assert.equal(q.get('account_id'),'biz_123');
  return Response.json({data:[{id:q.has('after')?'prod_2':'prod_1',title:'Example',account:{id:'biz_123'},private:key}],page_info:{has_next_page:!q.has('after'),end_cursor:'next'}});
};
const found=await discoverWhopAccount({environment:'sandbox',api_key:key},mock);
assert.equal(found.status,200);
assert.equal(found.result.products.length,2);
assert.ok(requests.every(([url,method])=>url.startsWith('https://sandbox-api.whop.com/api/v1/')&&method==='GET'));
assert.ok(!JSON.stringify(found).includes(key));
assert.equal((await discoverWhopAccount({environment:'unknown',api_key:key},mock)).status,400);
assert.equal((await discoverWhopAccount({environment:'production',api_key:key},async url=>{assert.ok(url.startsWith('https://api.whop.com/'));return Response.json({error:key},{status:403});})).status,403);
const mismatch=await discoverWhopAccount({environment:'production',api_key:key},async url=>url.includes('/accounts?')?Response.json({data:[{id:'biz_123'}],page_info:{has_next_page:false}}):Response.json({data:[{id:'prod_1',account:{id:'biz_999'}}],page_info:{has_next_page:false}}));
assert.equal(mismatch.status,502);
console.log('PASS Whop account discovery: read-only, pagination, environment, permission failure, ownership and no credential response');

const ambiguous=await discoverWhopAccount({environment:'production',api_key:key},async()=>Response.json({data:[{id:'biz_123'},{id:'biz_456'}],page_info:{has_next_page:false}}));
assert.equal(ambiguous.status,422);assert.equal(ambiguous.result.reason,'multiple_accounts_require_selection');

const redirected=await discoverWhopAccount({environment:'production',api_key:key},async()=>new Response(null,{status:307,headers:{Location:'https://example.com/'}}));
assert.equal(redirected.status,502);assert.equal(redirected.result.reason,'upstream_redirect');assert.equal(redirected.result.provider_http_status,307);
const offline=await discoverWhopAccount({environment:'production',api_key:key},async()=>{throw new TypeError('fetch failed');});
assert.equal(offline.result.reason,'network_error');assert.equal(offline.result.provider_http_status,null);

const multi=async(url)=>{
 if(url.includes('/accounts?'))return Response.json({data:[{id:'biz_123',title:'One',secret:key},{id:'biz_456',title:'Two'}],page_info:{has_next_page:false}});
 assert.equal(new URL(url).searchParams.get('account_id'),'biz_456');
 return Response.json({data:[{id:'prod_2',account:{id:'biz_456'}}],page_info:{has_next_page:false}});
};
const choices=await discoverWhopAccount({environment:'production',api_key:key},multi);
assert.equal(choices.status,422);assert.equal(choices.result.accounts.length,2);assert.ok(!JSON.stringify(choices).includes(key));
const chosen=await discoverWhopAccount({environment:'production',api_key:key,account_id:'biz_456'},multi);
assert.equal(chosen.status,200);assert.equal(chosen.result.account.id,'biz_456');
assert.equal(chosen.result.products[0].id,'prod_2');
const deniedAccount=await discoverWhopAccount({environment:'production',api_key:key,account_id:'biz_999'},multi);
assert.equal(deniedAccount.status,422);assert.equal(deniedAccount.result.reason,'account_identity_missing');
console.log('PASS explicit merchant selection stays inside authorized inventory');

const profile={sandbox:false,api_key:key,account_id:'biz_456'};
const validPlan={id:'plan_123',account:{id:'biz_456'},product:{id:'prod_2'},billing_type:'one_time',currency:'usd',initial_price:1};
const templateFetch=async(url,opts)=>{
 assert.equal(opts.headers.Authorization,'Bearer '+key);
 assert.ok(url.startsWith('https://api.whop.com/api/v1/'));
 if(!url.includes('/variants?'))return multi(url);
 const q=new URL(url).searchParams;
 assert.equal(q.get('account_id'),'biz_456');
 assert.equal(q.get('product_ids'),'prod_2');
 return Response.json({data:[validPlan,{...validPlan,id:'plan_wrong',account:{id:'biz_123'}},{...validPlan,id:'plan_recurring',billing_type:'recurring'},{...validPlan,id:'plan_archived',visibility:'archived'},{...validPlan,id:'plan_eur',currency:'eur'},{...validPlan,id:'plan_other',product:{id:'prod_3'}},{...validPlan,id:'plan_inactive',active:false},{...validPlan,id:'plan_generated',metadata:{shopify_intent_id:'ci_example'}}],page_info:{has_next_page:false}});
};
const templates=await discoverProductionTemplates(profile,'prod_2',templateFetch);
assert.equal(templates.status,200);
assert.deepEqual(templates.result.plans.map(p=>p.id),['plan_123']);
assert.ok(!JSON.stringify(templates).includes(key));
assert.equal((await discoverProductionTemplates(profile,'prod_3',templateFetch)).status,403);
assert.equal((await discoverProductionTemplates({...profile,sandbox:true},'prod_2',templateFetch)).status,400);
console.log('PASS production templates: exact saved merchant, product, one-time USD availability and secret isolation');

const methodLookup=async(config,omit=false)=>discoverProductionTemplates(profile,'prod_2',async(url,opts)=>{
 if(!url.includes('/variants?'))return multi(url);
 const plan={...validPlan};
 if(!omit)plan.payment_method_configuration=config;
 return Response.json({data:[plan],page_info:{has_next_page:false}});
});
assert.deepEqual((await methodLookup({enabled:['card','apple_pay','google_pay','google_pay','private_value'],disabled:['apple_pay'],include_platform_defaults:false})).result.plans[0].payment_method_summary,
 {status:'explicit',enabled:['card','apple_pay','google_pay'],disabled:['apple_pay'],include_platform_defaults:false});
assert.deepEqual((await methodLookup(null)).result.plans[0].payment_method_summary,{status:'platform_defaults'});
assert.deepEqual((await methodLookup(null,true)).result.plans[0].payment_method_summary,{status:'unknown'});
assert.deepEqual((await methodLookup({enabled:['card'],disabled:[],include_platform_defaults:'true'})).result.plans[0].payment_method_summary,{status:'unknown'});
console.log('PASS template payment method summary: explicit, defaults, missing and malformed configuration');
