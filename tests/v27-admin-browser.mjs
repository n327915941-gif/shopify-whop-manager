import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {chromium} from 'playwright';
import {webcrypto} from 'node:crypto';
globalThis.crypto??=webcrypto;
const worker=(await import('../worker.js')).default;
const admin='test-admin-token-is-longer-than-32-chars';
const env={
 SHOPIFY_STORES:JSON.stringify({store_01:{
  name:'My Store',domain:'test-store.myshopify.com',client_id:'shopifyid',
  client_secret:'shopifysecret',whop_profile:'whop_01',enabled:true}}),
 WHOP_ACCOUNTS:JSON.stringify({whop_01:{
  name:'Whop Test',account_id:'biz_123456',product_id:'prod_123456',
  api_key:'whopkey',webhook_secret:'whophook',enabled:true}}),
 ADMIN_TOKEN:admin
};
const server=createServer(async(req,res)=>{
 try{
  const target='https://worker.test'+(req.url||'/');
  const request=new Request(target,{method:req.method,headers:req.headers});
  const answer=await worker.fetch(request,env);
  res.writeHead(answer.status,Object.fromEntries(answer.headers));
  res.end(Buffer.from(await answer.arrayBuffer()));
 }catch(e){res.writeHead(500);res.end('Server '+e.message);}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 // Isolated read-only release panel fixtures. Never submit any real configuration.
 let releaseReads=0, releaseWrites=0;
 await page.route('**/admin/production-release',route=>{releaseWrites++;return route.abort();});
 await page.route('**/admin/payment-sync/status',route=>{
   releaseReads++;
   return route.fulfill({json:{stores:[{id:'store_01',shop:'test-store.myshopify.com',whop_profile:'whop_01',checkout_environment:'production',production_checkout_enabled:false,production_release_configured:false,production_release_editable:true}]}});
 });
 await page.goto(base+'/dashboard',{waitUntil:'networkidle'});
 assert.equal(await page.locator('#v27-auth-section').isVisible(),true);
 assert.equal(await page.locator('#v27logout').isVisible(),false);
 await page.locator('#token').fill(admin);
 await page.locator('#login').click();
 await page.locator('body[data-v27-logged-in="true"]').waitFor({timeout:10000});
 assert.equal(await page.locator('#v27-auth-section').isVisible(),false,'hide login when authorized');
 assert.equal(await page.locator('#v27logout').isVisible(),true);
 const guideButton=page.locator('#managerSetupGuideButton'),guide=page.locator('#managerSetupGuide');
 assert.equal(await guideButton.isVisible(),true);
 await guideButton.click();
 assert.equal(await guide.isVisible(),true);
 assert.equal(await guide.locator('.setup-guide-step').count(),5);
 assert.match(await guide.textContent(),/Client Secret/);
 assert.match(await guide.textContent(),/Storefront Manager/);
 assert.match(await guide.textContent(),/Sandbox/);
 await guide.getByRole('button',{name:'我知道了',exact:true}).click();
 assert.equal(await guide.isVisible(),false);
 assert.equal(await guideButton.evaluate(el=>el===document.activeElement),true);
 assert.equal(releaseWrites,0);
 // Other read-only requests may still finish during login; no guide write.
 await guideButton.click();
 await page.keyboard.press('Escape');
 assert.equal(await guide.isVisible(),false);
 console.log('PASS configuration guide: five steps, close, Escape, focus restoration and no release write');
 assert.equal(await page.locator('#accounts').isVisible(),true);
 const releasePanel=page.locator('#productionReleasePanel');
 await releasePanel.waitFor({state:'visible'});
 const releaseSwitch=releasePanel.getByRole('switch',{name:'正式付款开关',exact:true});
 const releaseFold=releasePanel.locator('button[aria-controls="productionReleaseContent"]');
 await releaseFold.waitFor({state:'visible'});
 assert.equal(await releaseFold.getAttribute('aria-expanded'),'false');
 assert.equal(await releaseSwitch.isVisible(),false);
 await releaseFold.click();
 await releaseSwitch.waitFor({state:'visible'});
 assert.equal(await releaseFold.getAttribute('aria-expanded'),'true');
 await releaseFold.click();
 assert.equal(await releaseSwitch.isVisible(),false);
 await releaseFold.click();
 await releaseSwitch.waitFor({state:'visible'});
 assert.equal(await releaseSwitch.isChecked(),false);
 assert.equal(await releaseSwitch.isEnabled(),true);
 assert.equal(await page.locator('#accounts').evaluate(el=>el.firstElementChild.id),'productionReleasePanel');
 assert.equal(releaseWrites,0);
 assert.ok(releaseReads>0);
 console.log('PASS simple dashboard: release panel collapsed by default, expands and collapses without writes');
 assert.equal(await page.locator('#v108AccountRegistry').isVisible(),true);
 const sidebar=page.locator('#managerUiSidebar');
 assert.equal(await sidebar.isVisible(),true);
 assert.equal(await page.locator('#v110columns .v110column').count(),3);
 await sidebar.getByRole('button',{name:'店铺管理 / Stores',exact:true}).click();
 assert.equal(await page.locator('#v109credentialWorkspace').getAttribute('data-active-tab'),'accounts');
 assert.equal(await page.locator('#v108Reload').count(),0);
 const selfcheck=page.locator('#v110Shopify').getByRole('button',{name:'一键接入自检',exact:true});
 await selfcheck.waitFor({state:'visible'});
 await page.route('**/admin/onboarding-selfcheck?*',route=>{
   assert.equal(route.request().method(),'GET');
   assert.equal(new URL(route.request().url()).searchParams.get('id'),'store_01');
   return route.fulfill({json:{checks:[{key:'installation',state:'pass',detail:'configured'},{key:'storefront',state:'manual',detail:'not verified'}],webhook_url:'https://worker.test/webhook/whop_01'}});
 });
 await page.route('**/admin/theme-compatibility?*',route=>route.fulfill({json:{pages:[{available:false,http_status:403}]}}));
 await selfcheck.click();
 const selfDialog=page.locator('#v108OnboardingDialog');
 await selfDialog.getByText(/1\/3 项通过/).waitFor();
 assert.match(await selfDialog.textContent(),/需手动验证/);
 assert.match(await selfDialog.textContent(),/待确认/);
 await selfDialog.getByRole('button',{name:'重新自检'}).click();
 await selfDialog.getByText(/1\/3 项通过/).waitFor();
 await selfDialog.getByRole('button',{name:'关闭',exact:true}).click();
 assert.equal(await selfDialog.isVisible(),false);
 await page.unroute('**/admin/onboarding-selfcheck?*');
 await page.unroute('**/admin/theme-compatibility?*');
 await page.route('**/admin/whop-onboarding-selfcheck?*',route=>{
   assert.equal(route.request().method(),'GET');
   assert.equal(new URL(route.request().url()).searchParams.get('id'),'whop_01');
   return route.fulfill({json:{checks:[{key:'identity',state:'pass',detail:'已配置'},{key:'webhook',state:'manual',detail:'待验证'}],webhook_url:'https://worker.test/webhook/whop_01'}});
 });
 await page.locator('#v110Whop').getByRole('button',{name:'一键接入自检',exact:true}).click();
 await selfDialog.getByText(/1\/3 项通过/).waitFor();
 assert.match(await selfDialog.textContent(),/Whop API 权限核对/);
 assert.match(await selfDialog.textContent(),/Create plans/);
 assert.match(await selfDialog.textContent(),/Charge payments/);
 assert.match(await selfDialog.textContent(),/Whop 账户一键自检/);
 assert.doesNotMatch(await selfDialog.textContent(),/Shopify 应用安装/);
 await selfDialog.getByRole('button',{name:'关闭',exact:true}).click();
 await page.unroute('**/admin/whop-onboarding-selfcheck?*');
 assert.equal(await page.locator('#v110Shopify').getByRole('button',{name:'删除账户',exact:true}).count(),1);
 assert.equal(await page.locator('#v110Whop').getByRole('button',{name:'删除账户',exact:true}).count(),1);

 await page.getByRole('button',{name:'+ 添加店铺',exact:true}).click();
 assert.equal(await page.locator('#v108Kind').inputValue(),'shopify');
 assert.equal(await page.locator('#v108Inputs input[data-field="domain"]').isVisible(),true);
 assert.equal(await page.locator('#v108WhopBinding').isVisible(),true);
 assert.equal(await page.locator('#v108ShopifyDiscover').isVisible(),true);
 assert.equal(await page.locator('#v108Inputs input[data-field="deployment_token"]').getAttribute('type'),'password');
 const optionalToken=page.locator('#v108Inputs input[data-field="deployment_token"]');
 assert.equal(await optionalToken.isVisible(),true);
 assert.equal(await page.locator('#v108Inputs input[data-field="storefront_access_token"]').count(),0);
 assert.equal(await optionalToken.evaluate(el=>el.required),false);
 await optionalToken.fill('fixture-service-account-token');
 await page.locator('#v108Inputs input[data-field="domain"]').fill('fixture.myshopify.com');
 assert.equal(await optionalToken.inputValue(),'fixture-service-account-token');
 // Clear synthetic draft before switching account types; the UI protects unsaved credentials.
 await optionalToken.fill('');
 await page.locator('#v108Inputs input[data-field="domain"]').fill('');
 await page.getByRole('tab',{name:/账户管理/}).click();
 assert.equal(await page.locator('#v108AccountRegistry #v108Kind').count(),0);
 await page.getByRole('button',{name:'+ 添加 Whop',exact:true}).click();
 assert.equal(await page.locator('#v109credentialWorkspace').getAttribute('data-active-tab'),'add');
 assert.equal(await page.locator('#v108AddAccountPanel #v108Kind').count(),1);
 assert.equal(await page.locator('#v108Kind').inputValue(),'whop');
 assert.equal(await page.locator('#v108Inputs input[data-field="account_id"]').isVisible(),false);
 assert.equal(await page.locator('#v108WhopManual').isVisible(),true);
 assert.equal(await page.locator('#v108Inputs input[data-field="api_key"]').getAttribute('type'),'password');
 assert.equal(await page.locator('#v108Add').isDisabled(),true);
 assert.equal(await page.locator('#v108Environment').inputValue(),'production');
 await page.locator('#v108Environment').selectOption('sandbox');
 await page.route('**/admin/credentials/whop-discover',async route=>{
   const body=route.request().postDataJSON();
   assert.equal(body.environment,'sandbox');
   return route.fulfill({json:{ok:true,account:{id:'biz_123',title:'Discovery Test'},products:[{id:'prod_123',title:'Example'}]}});
 });
 await page.locator('#v108Inputs input[data-field="api_key"]').fill('apik_browser_fixture');
 await page.locator('#v108WhopDiscover').click();
 await page.waitForFunction(()=>document.querySelector('#v108Inputs input[data-field="product_id"]').value==='prod_123');
 assert.equal(await page.locator('#v108Inputs input[data-field="account_id"]').inputValue(),'biz_123');
 assert.equal(await page.locator('#v108Add').isDisabled(),true);
 await page.locator('#v108Environment').selectOption('production');
 assert.equal(await page.locator('#v108Inputs input[data-field="product_id"]').inputValue(),'');
 await page.locator('#v108Inputs input[data-field="api_key"]').fill('');
 assert.equal(await page.locator('#v108Name').inputValue(),'');
 assert.equal(await page.locator('#v108Id').inputValue(),'');
 await page.unroute('**/admin/credentials/whop-discover');
 await sidebar.getByRole('button',{name:'密钥与备注',exact:true}).click();
 assert.equal(await page.locator('#v27secrets').isVisible(),true);
 for(const width of [1280,390]){
   await page.setViewportSize({width,height:900});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),'dashboard must fit viewport '+width);
   assert.equal(await sidebar.isVisible(),true);
   assert.equal(await releaseSwitch.isVisible(),true);
 }
 await page.setViewportSize({width:1280,height:900});
 console.log('PASS responsive blue-white sidebar and existing add/credential controls; no configuration write');
 await page.getByRole('tab',{name:/密钥与备注/}).click();
 assert.equal(await page.locator('#v27secrets').isVisible(),true);
 assert.equal(await page.locator('#v27id').evaluate(el=>el.tagName),'SELECT');
 assert.equal(await page.locator('#v27save').isDisabled(),true);
 assert.equal(await page.locator('body').getAttribute('data-v27-mode'),'simple');
 await page.goto(base+'/manager',{waitUntil:'networkidle'});
 await page.locator('body[data-v27-logged-in="true"]').waitFor({timeout:10000});
 assert.equal(await page.locator('body').getAttribute('data-v27-mode'),'professional');
 assert.equal(await page.locator('.v108-onboarding-check').count(),0);
 await guideButton.click();
 assert.equal(await guide.isVisible(),true);
 await guide.getByRole('button',{name:'关闭配置引导'}).click();
 assert.equal(await guide.isVisible(),false);
 assert.equal(await page.locator('#v27-auth-section').isVisible(),false);
 assert.equal(await sidebar.isVisible(),true);
 assert.equal(await page.locator('#managerUiPageTitle').getAttribute('data-manager-view'),'v130-overview');
 assert.equal(await page.locator('#v130-overview').isVisible(),true);
 assert.equal(await page.locator('#v29paymentSync').isVisible(),false);
 assert.equal(await page.locator('#simulationCheck').isVisible(),false);
 await sidebar.getByRole('button',{name:'店铺管理 / Stores',exact:true}).click();
 assert.equal(await page.locator('#v110Shopify').isVisible(),true);
 assert.equal(await page.locator('#v110Whop').isVisible(),false);
 assert.equal(await releasePanel.isVisible(),false);
 await sidebar.getByRole('button',{name:'Whop 配置 / Profiles',exact:true}).click();
 assert.equal(await page.locator('#v110Whop').isVisible(),true);
 assert.equal(await page.locator('#v110Shopify').isVisible(),false);
 await sidebar.getByRole('button',{name:'店铺关联',exact:true}).click();
 assert.equal(await page.locator('#v110Associations').isVisible(),true);
 await sidebar.getByRole('button',{name:'主题兼容检测',exact:true}).click();
 assert.equal(await page.locator('#themeCompatibilityPanel').isVisible(),true);
 await sidebar.getByRole('button',{name:'首页 / 概览',exact:true}).click();
 assert.equal(await releasePanel.isVisible(),true);
 assert.equal(await sidebar.getByRole('button',{name:'正式付款开关',exact:true}).count(),1);
 for(const width of [1280,390]){
   await page.setViewportSize({width,height:900});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),'focused workspace width '+width);
 }
 await page.setViewportSize({width:1280,height:900});
 console.log('PASS focused workspace navigation, account columns, theme tools, release and responsive layout');
 assert.equal(await page.locator('#managerUiSidebar #v125quickNav').count(),1);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),'professional desktop width');
 await releasePanel.waitFor({state:'visible'});
 await releaseFold.waitFor({state:'visible'});
 assert.equal(await releaseFold.getAttribute('aria-expanded'),'false');
 await releaseFold.click();
 await releaseSwitch.waitFor({state:'visible'});
 assert.equal(await releaseSwitch.isChecked(),false);
 assert.equal(releaseWrites,0);
 console.log('PASS professional dashboard: release switch visible, no write');
 const productionShortcut=page.locator('#v125quickNav').getByRole('button',{name:'Production 结账测试',exact:true});
 assert.equal(await productionShortcut.count(),1,'final navigation retains Production QA shortcut');
 assert.equal(await productionShortcut.isVisible(),true);
 await page.route('**/admin/payment-sync/status',route=>route.fulfill({json:{stores:[{id:'store_01',shop:'test-store.myshopify.com',whop_profile:'whop_01',checkout_environment:'production',production_checkout_enabled:false}]}}));
 await productionShortcut.click();
 await page.getByRole('button',{name:'正式收款入口预检与预览',exact:true}).waitFor({state:'visible'});
 await page.unroute('**/admin/payment-sync/status');
 assert.equal(await page.locator('#v29paymentSync').isVisible(),true);
 assert.equal(await page.locator('#v130-overview').isVisible(),false);
 await sidebar.getByRole('button',{name:'全部功能',exact:true}).click();
 assert.equal(await page.locator('#simulationCheck').isVisible(),true);
 assert.equal(await page.locator('#v130-overview').isVisible(),true);
 assert.equal(await page.locator('#v110columns').getAttribute('data-manager-ui-column'),'all');

 // Test actual dynamic result nodes, copying full text rather than visible content.
 await page.evaluate(()=>{
   window.__copiedFixture=[];
   Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
     writeText:async value=>{window.__copiedFixture.push(value);}
   }});
   const parent=document.getElementById('accounts');
   const pre=document.createElement('pre');pre.id='copy-fixture-json';
   pre.textContent=JSON.stringify({ok:true,lines:Array.from({length:100},(_,i)=>'line '+i)},null,2)+'\n';
   parent.append(pre);
   const area=document.createElement('textarea');area.id='copy-fixture-editor';area.value='  abc\n123\n';
   parent.append(area);
   const sensitive=document.createElement('textarea');sensitive.id='copy-fixture-secret';sensitive.setAttribute('data-sensitive','');parent.append(sensitive);
   const blank=document.createElement('pre');blank.id='copy-fixture-blank';parent.append(blank);
 });
 const jsonBox=page.locator('.v136-copy-box').filter({has:page.locator('#copy-fixture-json')});
 await jsonBox.waitFor({state:'visible'});
 assert.equal(await jsonBox.locator('button').count(),2);
 const copyButton=jsonBox.getByRole('button',{name:'复制完整结果'});
 await copyButton.click();
 assert.equal(await copyButton.textContent(),'已复制 ✓');
 assert.equal(await page.evaluate(()=>window.__copiedFixture[0]),await page.locator('#copy-fixture-json').textContent());
 const editorBox=page.locator('.v136-copy-box').filter({has:page.locator('#copy-fixture-editor')});
 await editorBox.getByRole('button',{name:'复制文本内容'}).click();
 assert.equal(await page.evaluate(()=>window.__copiedFixture[1]),'  abc\n123\n');
 assert.equal(await page.locator('#copy-fixture-secret').getAttribute('data-v136-copy'),null);
 const blankBox=page.locator('.v136-copy-box').filter({has:page.locator('#copy-fixture-blank')});
 await blankBox.waitFor({state:'attached'});
 assert.equal(await blankBox.isVisible(),false);
 await page.locator('#copy-fixture-blank').evaluate(el=>{el.textContent='new result';});
 await blankBox.waitFor({state:'visible'});
 await blankBox.getByRole('button',{name:'复制完整结果'}).click();
 assert.equal(await page.evaluate(()=>window.__copiedFixture[2]),'new result');
 await page.locator('#copy-fixture-blank').evaluate(el=>{el.hidden=true;});
 await blankBox.waitFor({state:'hidden'});
 console.log('PASS dynamic JSON and multiline copy, exact whitespace, blank results and sensitive field exclusion');
 await page.locator('#v27logout').click();
 assert.equal(await releasePanel.isVisible(),false);
 assert.equal(await sidebar.isVisible(),false);
 assert.equal(releaseWrites,0);
 assert.equal(await page.locator('#v27-auth-section').isVisible(),true,'show login after logout');
 console.log('PASS: dashboard simple and professional views, login auto hidden, session preserved, logout, write disabled without separate token');
 // Emulate Cloudflare accepting a write before all Worker instances observe it.
 let mutationCount=0,readbacks=0;
 await page.route('**/admin/credentials/status',route=>route.fulfill({json:{write_enabled:true}}));
 await page.route('**/admin/credentials/inventory',async route=>{
   const response=await route.fetch(),data=await response.json();
   if(mutationCount&&++readbacks>=3){
     const entry=data.whops.find(x=>x.id==='whop_01');
     entry.fields.sandbox={configured:true,value:false};
     entry.revision='a'.repeat(64);
   }
   await route.fulfill({response,json:data});
 });
 await page.route('**/admin/credentials/upsert',async route=>{
   const body=route.request().postDataJSON();
   assert.equal(body.kind,'whop');assert.equal(body.id,'whop_01');
   assert.deepEqual(body.patch,{sandbox:false});
   mutationCount++;
   await route.fulfill({json:{success:true,id:'whop_01',expected_revision:'a'.repeat(64)}});
 });
 page.on('dialog',dialog=>dialog.accept());
 await page.locator('#token').fill(admin);
 await page.locator('#login').click();
 await page.locator('body[data-v27-logged-in="true"]').waitFor({timeout:10000});
 await sidebar.getByRole('button',{name:'密钥与备注',exact:true}).click();
 await page.getByRole('tab',{name:/账户密钥|密钥与备注/}).click();
 await page.locator('#v27kind').selectOption('whop');
 await page.locator('#v27id').selectOption('whop_01');
 await page.locator('#v27field').selectOption('sandbox');
 await page.locator('#v27keyvalue').fill('false');
 assert.equal(await page.locator('#v27confirm').evaluate(el=>el.tagName),'SELECT');
 assert.equal(await page.locator('#v27confirm').inputValue(),'');
 await page.locator('#v27confirm').selectOption('whop_01');
 const initialUrl=page.url();
 await page.locator('#v27save').click();
 await page.waitForFunction(()=>document.getElementById('v27message').textContent.includes('已确认新配置生效'),null,{timeout:15000});
 assert.equal(page.url(),initialUrl);
 assert.equal(mutationCount,1);
 assert.ok(readbacks>=3);
 const sandboxCard=page.locator('#v101fields > div').filter({has:page.getByText('sandbox',{exact:true})});
 assert.equal(await sandboxCard.count(),1);
 assert.match(await sandboxCard.textContent(),/当前值：false/);
 console.log('PASS delayed credential propagation: one write, repeated readback, exact confirmed revision and no reload');
 await page.close();
}finally{
 if(browser)await browser.close();
 await new Promise(resolve=>server.close(resolve));
}
