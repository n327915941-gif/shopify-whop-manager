import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeSandboxReceipt,findRecentSandboxPayments} from '../sandbox/sandbox-worker.js';

const company='biz_ukZR6ReoaEcKAE';
const env={WHOP_SANDBOX_COMPANY_ID:company,WHOP_SANDBOX_API_KEY:'test_secret'};
const current=(id='pay_sample001')=>({
 id,account_id:company,status:'paid',substatus:'succeeded',
 paid_at:'2026-11-26T12:30:00.000Z',
 total:{amount:'1.00',currency:'usd',decimals:2},
 amount_charged:{amount:'1.10',currency:'usd',decimals:2},
 refunded_amount:{amount:'0.00',currency:'usd'},
 auto_refunded:false,refunded_at:null,dispute_created_at:null,
 variant_id:'plan_qPTerllrdvJsJ',product_id:'prod_MLz3uYzYkWZ3w',
 metadata:{sandbox_test:'shopify_whop_embed_preview'},
 customer_email:'private@example.com',
 payment_instrument:{card:{last4:'9999'}}
});
test('Whop current payment schema matches exact merchant-side USD 1.00 and variant',()=>{
 const s=summarizeSandboxReceipt(current(),'pay_sample001',company);
 assert.equal(s.verified,true);
 assert.equal(s.amount_source,'total');
 assert.equal(s.amount,'1.00');
 assert.equal(s.charged_amount,'1.10');
 assert.equal(s.plan_id,'plan_qPTerllrdvJsJ');
 assert.equal(s.metadata_present,true);
 assert.deepEqual(s.metadata_keys,['sandbox_test']);
 assert.equal(s.order_creation_allowed,false);
 const json=JSON.stringify(s);
 for(const sensitive of ['private@example.com','9999','shopify_whop_embed_preview'])
   assert.ok(!json.includes(sensitive));
});
for(const [label,change,expected] of [
 ['wrong merchant',p=>p.account_id='biz_other','company_mismatch'],
 ['unpaid',p=>p.status='pending','payment_not_confirmed'],
 ['missing paid timestamp',p=>p.paid_at=null,'payment_not_confirmed'],
 ['refund',p=>p.refunded_amount.amount='0.50','payment_refunded_or_disputed'],
 ['chargeback',p=>p.dispute_created_at='2026-11-26T12:31:00Z','payment_refunded_or_disputed'],
 ['wrong total',p=>p.total.amount='1.01','payment_amount_or_currency_mismatch'],
 ['wrong currency',p=>p.total.currency='eur','payment_amount_or_currency_mismatch'],
 ['wrong variant',p=>p.variant_id='plan_wrong','plan_not_matched'],
 ['wrong product',p=>p.product_id='prod_wrong','product_not_matched'],
 ['missing total',p=>{delete p.total;delete p.amount;},'payment_amount_or_currency_mismatch'],
]){
 test('current schema rejects '+label,()=>{
   const p=current();change(p);
   const r=summarizeSandboxReceipt(p,'pay_sample001',company);
   assert.equal(r.verified,false);
   assert.equal(r.reason,expected);
   assert.equal(r.order_creation_allowed,false);
 });
}
test('recent finder displays sanitized mismatch reasons instead of empty unexplained matches',async()=>{
 const p=current();p.variant_id='plan_wrong';
 const queries=[];
 const requestFetch=async(url,opts)=>{
   const path=new URL(url).pathname;
   queries.push(path);
   if(path.endsWith('/payments'))return {ok:true,status:200,json:async()=>({
     data:[{id:'pay_sample001'}],page_info:{has_next_page:false}})};
   return {ok:true,status:200,json:async()=>p};
 };
 const r=await findRecentSandboxPayments(env,requestFetch);
 assert.equal(r.ok,true);
 assert.equal(r.matches.length,0);
 assert.equal(r.candidates.length,1);
 assert.equal(r.candidates[0].reason,'plan_not_matched');
 assert.equal(r.candidates[0].variant_id,undefined);
 assert.equal(JSON.stringify(r).includes('private@example.com'),false);
 assert.equal(queries.length,2);
});
test('foreign merchant payments excluded from diagnostics',async()=>{
 const p=current();p.account_id='biz_wrong';
 const requestFetch=async(url)=>new URL(url).pathname.endsWith('/payments')
   ?{ok:true,status:200,json:async()=>({data:[{id:p.id}]})}
   :{ok:true,status:200,json:async()=>p};
 const r=await findRecentSandboxPayments(env,requestFetch);
 assert.deepEqual(r.matches,[]);
 assert.deepEqual(r.candidates,[]);
});
