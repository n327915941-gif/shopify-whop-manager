import test from 'node:test';
import assert from 'node:assert/strict';
import {createSandboxHandler,summarizeCatalog} from '../sandbox/sandbox-worker.js';

const env={
  WHOP_SANDBOX_API_KEY:'test-only-sandbox-api-key',
  WHOP_SANDBOX_COMPANY_ID:'biz_test123',
  SANDBOX_CHECK_TOKEN:'x'.repeat(48)
};
const request=(path,token=env.SANDBOX_CHECK_TOKEN)=>
  new Request('https://sandbox.example.workers.dev'+path,{
    headers:token===null?{}:{'X-Sandbox-Check-Token':token}
  });
function fakeFetch({productStatus=200,planStatus=200}={}){
  const calls=[];
  const fn=async(url,options)=>{
    calls.push({url:String(url),options});
    const type=url.pathname.split('/').pop();
    assert.equal(url.host,'sandbox-api.whop.com');
    assert.equal(url.searchParams.get('account_id'),'biz_test123');
    assert.equal(url.searchParams.has('company_id'),false);
    assert.equal(options.method,'GET');
    assert.equal(options.headers.Authorization,'Bearer test-only-sandbox-api-key');
    if(type==='products'&&productStatus!==200)return {ok:false,status:productStatus};
    if(type==='variants'&&planStatus!==200)return {ok:false,status:planStatus};
    const data=type==='products'
      ?[{id:'prod_valid123',title:'Sandbox product',account:{id:'biz_test123'},
          default_variant:{id:'plan_valid123'},customer_email:'never-return-this'},
        {id:'prod_other123',title:'Different merchant',account:{id:'biz_other'}}]
      :[{id:'plan_valid123',title:'Test one-time',company:{id:'biz_test123'},
          product:{id:'prod_valid123'},plan_type:'one_time',
          initial_price:5.5,currency:'usd',billing_period:null,
          personal_info:'do-not-return'},
        {id:'plan_other123',company:{id:'biz_other'}}];
    return {ok:true,status:200,json:async()=>({data,page_info:{has_next_page:false}})};
  };
  return {fn,calls};
}
test('catalog only returns safe matching product/plan fields',async()=>{
  const m=fakeFetch();
  const response=await createSandboxHandler(m.fn)(request('/catalog'),env);
  const body=await response.json();
  assert.equal(response.status,200);
  assert.equal(body.products.items.length,1);
  assert.equal(body.plans.items.length,1);
  assert.equal(body.plans.items[0].id,'plan_valid123');
  assert.equal(body.products.items[0].default_plan_id,'plan_valid123');
  assert.equal(m.calls.length,2);
  assert.ok(!JSON.stringify(body).includes('customer_email'));
  assert.ok(!JSON.stringify(body).includes('never-return-this'));
  assert.ok(!JSON.stringify(body).includes('test-only-sandbox-api-key'));
  assert.equal(body.payment_enabled,false);
  assert.equal(body.database_required,false);
});
test('missing plan permission yields precise 403 and still reports products',async()=>{
  const m=fakeFetch({planStatus:403});
  const body=await (await createSandboxHandler(m.fn)(request('/catalog'),env)).json();
  assert.equal(body.products.ok,true);
  assert.equal(body.plans.ok,false);
  assert.equal(body.plans.reason,'insufficient_permissions');
  assert.equal(body.plans.http_status,403);
});
test('invalid key yields generic 401, never upstream content',async()=>{
  const m=fakeFetch({productStatus:401,planStatus:401});
  const body=await (await createSandboxHandler(m.fn)(request('/catalog'),env)).json();
  assert.equal(body.products.reason,'invalid_credentials');
  assert.equal(body.plans.reason,'invalid_credentials');
});
test('unauthorized callers cannot cause any Sandbox upstream request',async()=>{
  let invoked=0;
  const handler=createSandboxHandler(async()=>{invoked++;throw Error('must not call');});
  for(const token of [null,'bad']){
    const response=await handler(request('/catalog',token),env);
    assert.equal(response.status,401);
  }
  assert.equal(invoked,0);
});
test('health never exposes secrets and no new storage required',async()=>{
  const body=await (await createSandboxHandler()(request('/health',null),env)).json();
  assert.equal(body.api_key_configured,true);
  assert.equal(body.database_required,false);
  assert.ok(!JSON.stringify(body).includes(env.WHOP_SANDBOX_API_KEY));
});
test('rejects mutations and arbitrary paths',async()=>{
  let invoked=0;
  const h=createSandboxHandler(async()=>{invoked++;});
  assert.equal((await h(new Request('https://sandbox.example.workers.dev/catalog',
    {method:'POST'}),env)).status,405);
  assert.equal((await h(request('/anything'),env)).status,404);
  assert.equal(invoked,0);
});
test('missing company ID cannot reach Whop',async()=>{
  let invoked=0;
  const h=createSandboxHandler(async()=>{invoked++;});
  const resp=await h(request('/catalog'),{...env,WHOP_SANDBOX_COMPANY_ID:'invalid'});
  assert.equal(resp.status,503);
  assert.equal(invoked,0);
});
test('catalog response with no items is not fabricated',()=>{
  const result=summarizeCatalog({endpoint:'variants',
    result:{ok:true,body:{data:[],page_info:{has_next_page:false}}},
    status:200,companyId:'biz_test123'});
  assert.deepEqual(result.items,[]);
});

test('HTTP 400 is labeled invalid query and never interpreted as missing permissions',async()=>{
  const m=fakeFetch({productStatus:400,planStatus:400});
  const body=await (await createSandboxHandler(m.fn)(request('/catalog'),env)).json();
  for(const group of [body.products,body.plans]){
    assert.equal(group.ok,false);
    assert.equal(group.http_status,400);
    assert.equal(group.reason,'invalid_query_or_api_version');
  }
});

test('test panel is available without exposing secrets or payment actions',async()=>{
  const r=await createSandboxHandler()(request('/panel',null),env);
  const html=await r.text();
  assert.equal(r.status,200);
  assert.match(html,/Whop Sandbox/);
  assert.match(html,/SANDBOX_CHECK_TOKEN/);
  assert.match(html,/autocomplete="off"/);
  assert.match(html,/run\('catalog'\)/);
  assert.equal(html.includes(env.WHOP_SANDBOX_API_KEY),false);
  assert.equal(html.includes(env.SANDBOX_CHECK_TOKEN),false);
  assert.equal(r.headers.get('Cache-Control'),'no-store');
});
