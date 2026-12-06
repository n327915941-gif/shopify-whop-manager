import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import worker from '../worker.js';
globalThis.crypto??=webcrypto;
const admin='onboarding-test-admin-token-1234567890';
const shop={domain:'test-store.myshopify.com',client_id:'fixture-client-id',client_secret:'fixture-client-secret',storefront_access_token:'fixture-storefront-token',whop_profile:'whop_01',enabled:false};
const whop={account_id:'biz_Test123',product_id:'prod_Test123',api_key:'fixture-api-key',webhook_secret:'fixture-webhook-secret',enabled:false,sandbox:true};
const env={ADMIN_TOKEN:admin,SHOPIFY_STORES:JSON.stringify({store_01:shop}),WHOP_ACCOUNTS:JSON.stringify({whop_01:whop})};
const url='https://worker.test/admin/onboarding-selfcheck?id=store_01';
const orig=globalThis.fetch;
let calls=[],denied=false;
try{
 globalThis.fetch=async(input,opts={})=>{
   const u=String(input);calls.push(u);
   if(u.endsWith('/admin/oauth/access_token'))return Response.json({access_token:'fixture-admin-access'});
   if(u.includes('/admin/api/')){
     assert.match(JSON.parse(opts.body).query,/currentAppInstallation/);
     return Response.json({data:{shop:{myshopifyDomain:shop.domain},currentAppInstallation:{id:'gid://shopify/AppInstallation/1',accessScopes:['read_products','write_orders','write_draft_orders','write_app_proxy','read_themes'].map(handle=>({handle}))}}});
   }
   if(u.includes('/api/2026-10/graphql.json')){
     assert.match(JSON.parse(opts.body).query,/^query OnboardingStorefrontProbe/);
     return Response.json(denied?{errors:[{message:'denied'}]}:{data:{shop:{name:'Fixture'},products:{nodes:[]}}});
   }
   if(u.endsWith('/products/prod_Test123'))return Response.json({id:whop.product_id,account:{id:whop.account_id}});
   if(u.endsWith('/a/checkouts/proxy/diagnostic'))return Response.json({proxy_verified:false},{status:401});
   throw Error('Unexpected upstream request '+u);
 };
 const unauthorized=await worker.fetch(new Request(url),env);
 assert.equal(unauthorized.status,401);assert.equal(calls.length,0);
 const headers={Authorization:'Bearer '+admin};
 // Reach the actual POST handlers, not the global method guard. Invalid requests must not contact providers.
 for(const [path,body] of [['/admin/theme-compatibility?id=store_01',{confirm:false}],['/admin/onboarding-storefront-token',{store_id:'store_01',confirm:'wrong'}]]){
   const target='https://worker.test'+path;
   const options={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)};
   assert.equal((await worker.fetch(new Request(target,options),env)).status,401);
   const response=await worker.fetch(new Request(target,{...options,headers:{...options.headers,...headers}}),{...env,CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),CLOUDFLARE_MANAGEMENT_TOKEN:'fixture-management-token-'.repeat(2)});
   assert.equal(response.status,400);
 }
 assert.equal((await worker.fetch(new Request(url,{method:'POST',headers}),env)).status,405);
 assert.equal(calls.length,0);

 const missing=await worker.fetch(new Request(url.replace('store_01','missing'),{headers}),env);
 assert.equal(missing.status,404);assert.equal(calls.length,0);
 const check=async()=>{const res=await worker.fetch(new Request(url,{headers}),env);assert.equal(res.status,200);return res.json();};
 const result=await check(),status=Object.fromEntries(result.checks.map(x=>[x.key,x.state]));
 assert.equal(status.installation,'pass');assert.equal(status.scopes,'pass');assert.equal(status.storefront,'pass');
 assert.equal(status.proxy,'unknown');assert.equal(status.store_enabled,'pending');
 assert.deepEqual(Object.keys(status).sort(),['installation','proxy','scopes','store_enabled','storefront']);
 assert.ok(!calls.some(x=>x.includes('whop.com')),'Shopify self-check must not call Whop');
 const assocUrl=url.replace('/onboarding-selfcheck','/association-selfcheck');
 assert.equal((await worker.fetch(new Request(assocUrl),env)).status,401);
 const assocRes=await worker.fetch(new Request(assocUrl,{headers}),env);
 assert.equal(assocRes.status,200);
 const association=await assocRes.json(),aStatus=Object.fromEntries(association.checks.map(x=>[x.key,x.state]));
 assert.equal(aStatus.association,'pass');assert.equal(association.whop_id,'whop_01');assert.equal(aStatus.whop,'pass');
 assert.equal(aStatus.store_enabled,'pending');assert.equal(aStatus.whop_enabled,'pending');
 assert.equal(aStatus.environment,'pending');assert.equal(aStatus.queue,'pending');assert.equal(aStatus.webhook,'manual');
 assert.equal(aStatus.isolation,'manual');assert.equal(association.read_only,true);
 assert.equal(association.payment_attempted,false);assert.equal(association.order_created,false);
 for(const secret of [shop.client_secret,shop.storefront_access_token,whop.api_key,whop.webhook_secret])assert.ok(!JSON.stringify(association).includes(secret));
 assert.equal(result.read_only,true);assert.equal(result.payment_attempted,false);assert.equal(result.order_created,false);
 assert.ok(calls.some(x=>x.endsWith('/a/checkouts/proxy/diagnostic')));
 for(const secret of [shop.client_secret,shop.storefront_access_token,whop.api_key,whop.webhook_secret,'fixture-admin-access'])assert.ok(!JSON.stringify(result).includes(secret));
 denied=true;assert.equal((await check()).checks.find(x=>x.key==='storefront').state,'unknown');
 console.log('PASS onboarding self-check: authenticated, disabled store supported, no false completion, secrets redacted, read-only');
}finally{globalThis.fetch=orig;}

 // Actual administrator endpoint: fake GitHub responses and isolated component
 // binding only. No public Worker fetch, provider requests or actual dispatch.
 {
 const repo='propensityvchristie6027-ux/shopify-whop-manager';
 const token='fixture-github-token';
 const origin='https://whop-payment-element-preview.fixture.workers.dev';
 const target='https://worker.test/admin/payment-component-deploy';
 const headers={Authorization:'Bearer '+admin};
 const githubCalls=[],assetCalls=[];
 let assetMode='ok',readiness='true',dispatchStatus=204,active=false;
 const config={...env,GITHUB_REPOSITORY:repo,GITHUB_DEPLOY_TOKEN:token,
 WORKER_BASE_URL:'https://whop-to-shopify.fixture.workers.dev',
 WHOP_PAYMENT_COMPONENT_ORIGIN:origin,
 WHOP_COMPONENT_HEALTH:{async fetch(request){
   const u=new URL(request.url);assert.equal(u.origin,origin);
   assert.equal(request.method,'GET');assert.equal(request.headers.has('Authorization'),false);
   assetCalls.push(u.pathname);
   if(u.pathname==='/')return new Response(assetMode==='placeholder'?'Hello World!':'<div id="root"></div><script src="/main.js"></script>',{headers:{'Content-Type':'text/html'}});
   if(u.pathname==='/main.js')return new Response(assetMode==='empty'?'':'console.log("fixture");',{status:assetMode==='missing'?404:200,headers:{'Content-Type':'application/javascript'}});
   throw Error('unexpected asset path');
 }}};
 try{
 globalThis.fetch=async request=>{
   const u=new URL(request.url);assert.equal(u.origin,'https://api.github.com');assert.equal(request.headers.get('Authorization'),'Bearer '+token);
   githubCalls.push({method:request.method,path:u.pathname});
   if(u.pathname.endsWith('/runs'))return Response.json({workflow_runs:[{id:123,head_branch:'main',event:'workflow_dispatch',status:active?'in_progress':'completed',conclusion:active?null:'success'}]});
   if(u.pathname.endsWith('/jobs'))return Response.json({jobs:[{name:'preview',conclusion:'success'}]});
   if(u.pathname.endsWith('/variables/PORTABLE_DEPLOY_READY'))return Response.json({value:readiness});
   if(u.pathname.endsWith('/dispatches')){const d=await request.json();assert.equal(d.ref,'main');assert.ok(d.inputs.request_id);return new Response(null,{status:dispatchStatus});}
   throw Error('unexpected upstream path');
 };
 const call=async(method='GET',e=config)=>(await worker.fetch(new Request(target,{method,headers}),e));
 assert.equal((await worker.fetch(new Request(target),config)).status,401);
 assert.equal((await worker.fetch(new Request(target,{method:'POST'}),config)).status,401);
 assert.equal((await worker.fetch(new Request(target+'-unknown',{method:'POST',headers}),config)).status,405);
 assert.equal((await worker.fetch(new Request(target,{method:'DELETE',headers}),config)).status,405);
 assert.equal(githubCalls.length,0);
 assert.equal((await call('GET',{...config,GITHUB_REPOSITORY:'other/repo'})).status,503);assert.equal(githubCalls.length,0);
 let d=await (await call()).json();
 assert.equal(d.state,'deployed');assert.equal(d.health,'html_available');assert.equal(d.health_transport,'service_binding');
 assert.deepEqual(assetCalls,['/','/main.js']);assert.deepEqual(d.health_paths,{root:200,javascript:200});
 for(const [mode,reason] of [['placeholder','placeholder_html'],['missing','asset_unavailable'],['empty','asset_empty']]){
   assetMode=mode;d=await (await call()).json();assert.equal(d.health,'failed');assert.equal(d.health_reason,reason);
 }
 d=await (await call('GET',{...config,WHOP_COMPONENT_HEALTH:undefined})).json();assert.equal(d.health,'failed');assert.equal(d.health_reason,'service_binding');
 d=await (await call('GET',{...config,WHOP_PAYMENT_COMPONENT_ORIGIN:'https://whop-payment-element-preview.other.workers.dev'})).json();assert.equal(d.health_reason,'origin_config');
 assert.equal(githubCalls.filter(x=>x.method==='POST').length,0);
 readiness='false';assert.equal((await call('POST')).status,409);
 readiness='true';active=true;d=await (await call('POST')).json();assert.equal(d.state,'running');assert.equal(githubCalls.filter(x=>x.method==='POST').length,0);
 active=false;dispatchStatus=403;d=await (await call('POST')).json();assert.equal(d.reason,'GITHUB_DISPATCH_PERMISSION_OR_WORKFLOW_UNAVAILABLE');assert.equal(d.http_status,403);
 dispatchStatus=204;d=await (await call('POST')).json();assert.equal(d.state,'pending');assert.ok(d.request_id);
 assert.ok(!JSON.stringify(d).includes(token));
 console.log('PASS component health service binding, invalid assets, authentication, readiness, active-run guard and mocked GitHub dispatch');
 }finally{globalThis.fetch=orig;}
 }

 // Read-only production Whop configuration and historical receiver evidence.
 {
 const profile={...whop,sandbox:false,enabled:true};
 const cfg={...env,WHOP_ACCOUNTS:JSON.stringify({whop_01:profile})};
 const endpoint='https://worker.test/admin/whop-onboarding-selfcheck?id=whop_01';
 const headers={Authorization:'Bearer '+admin};
 const at='2026-12-01T12:00:00.000Z';
 const hook={id:'hook_Fixture123',resource_id:profile.account_id,url:'https://worker.test/webhook/whop_01',enabled:true,events:['payment.succeeded'],webhook_secret:'provider-secret-never-return'};
 let mode='ok',calls=[];
 try{
 globalThis.fetch=async(input,options={})=>{
   const u=new URL(String(input));assert.equal(u.origin,'https://api.whop.com');assert.equal(options.method||'GET','GET');assert.equal(options.headers.Authorization,'Bearer '+profile.api_key);
   calls.push(u.pathname);
   if(u.pathname.endsWith('/products/'+profile.product_id))return Response.json({id:profile.product_id,account:{id:mode==='wrong_owner'?'biz_Other':profile.account_id}});
   if(u.pathname.endsWith('/webhooks')){
     assert.equal(u.searchParams.get('account_id'),profile.account_id);
     if(mode==='denied')return Response.json({error:'private'}, {status:403});
     return Response.json({data:[{...hook,...(mode==='disabled'?{enabled:false}:mode==='wrong_url'?{url:'https://other.test/webhook'}:mode==='event_missing'?{events:[]}:mode==='wrong_account'?{resource_id:'biz_Other'}:{})}],page_info:{has_next_page:mode==='wrong_url'}});
   }
   if(u.pathname.endsWith('/webhooks/hook_Fixture123/deliveries'))return Response.json({data:mode==='empty'?[]:[{success:true,response_code:200,sent_at:at,response_body:{success:true,verified:mode!=='unverified',private:'provider-private'},request_body:{customer:'private-customer'}}]});
   if(/\/(variants|payments)$/.test(u.pathname))return Response.json({data:[]});
   throw Error('unexpected probe');
 };
 const read=async()=>{const res=await worker.fetch(new Request(endpoint,{headers}),cfg);assert.equal(res.status,200);const d=await res.json();for(const value of [profile.api_key,profile.webhook_secret,'provider-secret-never-return','provider-private','private-customer'])assert.ok(!JSON.stringify(d).includes(value));assert.equal(d.payment_attempted,false);assert.equal(d.order_created,false);return d;};
 assert.equal((await worker.fetch(new Request(endpoint),cfg)).status,401);assert.equal(calls.length,0);
 let d=await read();assert.equal(d.webhook_evidence.configuration,'matched');assert.equal(d.webhook_evidence.delivery,'latest_success');assert.equal(d.webhook_evidence.signature,'historical_receiver_ack');
 assert.equal(d.checks.find(x=>x.key==='webhook').state,'manual');
 for(const [m,expected] of [['denied','permission_denied'],['disabled','disabled'],['event_missing','required_event_missing'],['wrong_account','not_found'],['wrong_url','incomplete_listing'],['wrong_owner','unverified']]){
   mode=m;calls=[];d=await read();assert.equal(d.webhook_evidence.configuration,expected);assert.equal(d.webhook_evidence.signature,'unverified');assert.ok(!calls.some(x=>x.endsWith('/deliveries')));
 }
 mode='unverified';d=await read();assert.equal(d.webhook_evidence.signature,'unverified');
 mode='empty';d=await read();assert.equal(d.webhook_evidence.delivery,'no_recent_delivery');
 console.log('PASS production Whop webhook read-only scope, endpoint and event matching, historical acknowledgement, permission denial and redaction');
 }finally{globalThis.fetch=orig;}
 }
