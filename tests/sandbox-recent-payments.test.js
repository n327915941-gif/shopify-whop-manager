import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {
  createSandboxHandler,findRecentSandboxPayments,summarizeSandboxReceipt
} from '../sandbox/sandbox-worker.js';

const company='biz_ukZR6ReoaEcKAE';
const env={WHOP_SANDBOX_COMPANY_ID:company,
  WHOP_SANDBOX_API_KEY:'sandbox-secret-for-tests',
  SANDBOX_CHECK_TOKEN:'c'.repeat(48)};
const sample=(id='pay_test123')=>({
 id,company:{id:company},status:'paid',substatus:'succeeded',
 amount:1.00,currency:'usd',
 plan:{id:'plan_qPTerllrdvJsJ'},product:{id:'prod_MLz3uYzYkWZ3w'},
 metadata:{sandbox_test:'shopify_whop_embed_preview'},
 customer:{email:'private@example.com'}
});
const fake=(list,details={})=>{
 const requests=[];
 const fn=async(url,options)=>{
   const u=new URL(url);
   requests.push(u);
   assert.equal(u.host,'sandbox-api.whop.com');
   assert.equal(options.method,'GET');
   assert.equal(options.headers.Authorization,'Bearer '+env.WHOP_SANDBOX_API_KEY);
   if(u.pathname.endsWith('/payments')){
     assert.equal(u.searchParams.get('account_id'),company);
     assert.equal(u.searchParams.get('first'),'10');
     return {ok:true,status:200,json:async()=>({
       data:list,page_info:{has_next_page:false}})};
   }
   const id=u.pathname.split('/').pop();
   const record=details[id];
   return record?{ok:true,status:200,json:async()=>record}:{ok:false,status:404};
 };
 return {fn,requests};
};
const req=(path,token=env.SANDBOX_CHECK_TOKEN)=>
 new Request('https://sandbox.example.workers.dev'+path,
 {headers:token===null?{}:{'X-Sandbox-Check-Token':token}});
test('discovers verified sandbox payment from recent payment list without manual pay ID',async()=>{
 const m=fake([{id:'pay_test123'}],{pay_test123:sample()});
 const result=await findRecentSandboxPayments(env,m.fn);
 assert.equal(result.ok,true);
 assert.equal(result.checked,1);
 assert.equal(result.matches.length,1);
 assert.equal(result.matches[0].verified,true);
 assert.equal(result.matches[0].amount,'1');
 assert.equal(result.matches[0].plan_id,'plan_qPTerllrdvJsJ');
 assert.equal(result.matches[0].metadata_present,true);
 assert.equal(result.automatic_order_sync,false);
 const serialized=JSON.stringify(result);
 assert.equal(serialized.includes('private@example.com'),false);
 assert.equal(serialized.includes('shopify_whop_embed_preview'),false);
 assert.equal(m.requests.length,2);
});
test('nonmatching recent payments are not exposed',async()=>{
 const other=sample('pay_other123');other.amount=9;
 const m=fake([{id:'pay_other123'}],{pay_other123:other});
 const r=await findRecentSandboxPayments(env,m.fn);
 assert.deepEqual(r.matches,[]);
 assert.equal(r.no_match_is_not_proof_of_no_payment,true);
});
test('malformed items never generate upstream requests or IDs',async()=>{
 const m=fake([{id:'x'},{id:'pay_2'},{id:'pay_valid111'},{foo:123}]);
 const r=await findRecentSandboxPayments(env,m.fn);
 assert.equal(r.checked,1);
 assert.equal(m.requests.length,2);
 assert.equal(r.details_failed,1);
 assert.equal(r.ok,false);
});
test('account mismatch never allows payment exposure',async()=>{
 const p=sample();p.company.id='biz_other';
 const m=fake([{id:'pay_test123'}],{pay_test123:p});
 const r=await findRecentSandboxPayments(env,m.fn);
 assert.deepEqual(r.matches,[]);
});
test('non-list responses fail closed',async()=>{
 const r=await findRecentSandboxPayments(env,async()=>({ok:true,status:200,
   json:async()=>({error:'unexpected'})}));
 assert.equal(r.ok,false);
 assert.equal(r.reason,'unexpected_payment_list_format');
});
test('receipt comparison accepts decimal $1.00, rejects $1.01 and $10.00',()=>{
 for(const amount of [1,'1','1.0','1.00'])
   assert.equal(summarizeSandboxReceipt({...sample(),amount},'pay_test123',company).verified,true);
 for(const amount of ['1.01','10.00',0,'0.99'])
   assert.equal(summarizeSandboxReceipt({...sample(),amount},'pay_test123',company).verified,false);
});
test('recent-payment endpoint requires private token before API fetch',async()=>{
 let requests=0;
 const h=createSandboxHandler(async()=>{requests++;throw Error('should not run');});
 const r=await h(req('/recent-payments',null),env);
 assert.equal(r.status,401);assert.equal(requests,0);
});
test('recent-payment dashboard button is present without embedded secrets',async()=>{
 const h=createSandboxHandler();
 const res=await h(req('/panel',null),env),page=await res.text();
 assert.match(page,/id="recent"/);
 assert.match(page,/run\('recent-payments'\)/);
 assert.equal(page.includes(env.WHOP_SANDBOX_API_KEY),false);
 assert.equal(page.includes(env.SANDBOX_CHECK_TOKEN),false);
 const js=page.match(/<script>([\s\S]*?)<\/script>/)?.[1];
 assert.ok(js);assert.doesNotThrow(()=>new vm.Script(js));
});
test('company mismatch prevents recent scan',async()=>{
 let requests=0;
 const h=createSandboxHandler(async()=>{requests++;throw Error('should not run');});
 const res=await h(req('/recent-payments'),
 {...env,WHOP_SANDBOX_COMPANY_ID:'biz_other'});
 assert.equal(res.status,409);assert.equal(requests,0);
});
