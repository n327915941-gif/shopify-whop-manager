import assert from 'node:assert/strict';
import {discoverWhopAccount} from '../whop-account-discovery.js';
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
