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
 assert.match(await guide.innerText(),/App Proxy/);
 assert.match(await guide.innerText(),/payment\.succeeded/);
 assert.match(await guide.innerText(),/非扣款检查/);
 assert.doesNotMatch(await guide.innerText(),/固定测试 Plan|先使用 Sandbox/);
 assert.equal(await page.locator('#shopTemplate,#whopTemplate,#copyTemplate,#v130-aux-tools').count(),0,'obsolete manual JSON template panel removed');
 assert.equal(await page.getByRole('button',{name:'安装与配置指引',exact:true}).count(),0);
 assert.match(await guide.textContent(),/Client Secret/);
 assert.match(await guide.textContent(),/Storefront Manager/);
 assert.match(await guide.textContent(),/正式账户/);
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
 const restoreSidebar=page.locator('#managerUiSidebarRestore');
 assert.equal(await sidebar.isVisible(),false,'simple mode defaults to hidden sidebar');
 assert.equal(await restoreSidebar.isVisible(),true);
 await restoreSidebar.click();
 assert.equal(await sidebar.isVisible(),true);
 await page.locator('#managerUiSidebarToggle').click();
 assert.equal(await sidebar.isVisible(),false);
 await restoreSidebar.click();
 assert.equal(await sidebar.isVisible(),true);
 assert.equal(await page.locator('#v110columns .v110column').count(),3);
 await sidebar.getByRole('button',{name:'店铺管理 / Stores',exact:true}).click();
 assert.equal(await page.locator('#v109credentialWorkspace').getAttribute('data-active-tab'),'accounts');
 assert.equal(await page.locator('#v108Reload').count(),0);
 let d1Reads=0;
 await page.route('**/admin/credentials/status',route=>{d1Reads++;assert.equal(route.request().method(),'GET');return route.fulfill({json:{write_enabled:false,d1_active:true,d1_snapshot_readable:true,d1_revision:3,d1_counts:{shopify:1,whop:1},migration_available:false}});});
 await page.locator('#v108D1Refresh').click();
 await page.locator('#v108D1Status').getByText(/账户快照读取通过/).waitFor();
 assert.ok(d1Reads>0);
 assert.equal(await page.getByRole('button',{name:'一键迁移账户至 D1',exact:true}).isVisible(),false);
 assert.equal(await page.locator('#v108D1Refresh').isEnabled(),true);
 await page.unroute('**/admin/credentials/status');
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
 assert.equal(await page.locator('#v108Environment').count(),0);
 const scopeHelp=page.locator('#v108ScopesHelp');
 assert.equal(await scopeHelp.isVisible(),true);
 assert.equal(await scopeHelp.getAttribute('open'),null);
 await scopeHelp.locator('summary').click();
 assert.equal(await scopeHelp.locator('code').textContent(),'read_customers,read_orders,read_products,read_themes,unauthenticated_read_product_listings,unauthenticated_write_checkouts,write_app_proxy,write_customers,write_draft_orders,write_orders');
 await page.evaluate(()=>{window.__scopeCopy='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async v=>{window.__scopeCopy=v;}}});});
 await scopeHelp.getByRole('button',{name:'复制 scopes',exact:true}).click();
 assert.equal(await page.evaluate(()=>window.__scopeCopy),'read_customers,read_orders,read_products,read_themes,unauthenticated_read_product_listings,unauthenticated_write_checkouts,write_app_proxy,write_customers,write_draft_orders,write_orders');
 await scopeHelp.locator('summary').click();
 const identityWidth=()=>page.locator('#v108Id').evaluate(el=>el.getBoundingClientRect().width);
 const widthBefore=await identityWidth();
 const identityHelp=page.locator('#v108IdentityDetails .v108-identity-field details');
 assert.equal(await identityHelp.count(),1);
 await identityHelp.locator('summary').click();
 assert.ok(widthBefore>100&&Math.abs((await identityWidth())-widthBefore)<2,'expanded identity help must not compress input');
 await identityHelp.locator('summary').click();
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
 await page.getByRole('button',{name:'+ 添加 Whop',exact:true}).click();
 assert.equal(await page.locator('#v108Kind').inputValue(),'whop');
 assert.equal(await page.locator('#v108ScopesHelp').count(),0);
 assert.equal(await page.locator('#v108Inputs input[data-field="account_id"]').isVisible(),false);
 assert.equal(await page.locator('#v108WhopManual').isVisible(),false);
 assert.equal(await page.locator('#v108Inputs input[data-field="api_key"]').getAttribute('type'),'password');
 assert.equal(await page.locator('#v108Add').isDisabled(),true);
 assert.equal(await page.locator('#v108Environment').inputValue(),'production');
 assert.equal(await page.locator('#v108Environment').isVisible(),false);
 assert.deepEqual(await page.locator('#v108Environment option').evaluateAll(xs=>xs.map(x=>x.value)),['production']);
 // Verify actual desktop row geometry, not just presence of fields.
 const viewportBefore=page.viewportSize();
 await page.setViewportSize({width:1440,height:1000});
 // Measure all four controls in one layout snapshot: smooth scrolling and
 // responsive reflow can change viewport coordinates between separate calls.
 const measureForm=()=>page.evaluate(()=>{
   const ids=['#v108Kind','#v108Environment','#v108Inputs input[data-field="api_key"]','#v108Inputs input[data-field="webhook_secret"]'];
   return ids.map(selector=>{
     const el=document.querySelector(selector);
     if(!el||!el.getClientRects().length)return null;
     const r=el.getBoundingClientRect();
     return {x:r.x+window.scrollX,y:r.y+window.scrollY,width:r.width,height:r.height};
   });
 });
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const [kindBox,environmentBox,keyBox,webhookBox]=await measureForm();
 console.log('Whop desktop form geometry',JSON.stringify({kindBox,environmentBox,keyBox,webhookBox}));
 assert.ok(kindBox&&!environmentBox&&keyBox&&webhookBox);
 assert.ok(!environmentBox,'retired environment control must not occupy layout');
 assert.ok(Math.abs(keyBox.y-webhookBox.y)<3&&webhookBox.x>keyBox.x&&keyBox.y>kindBox.y,'credentials share second row');
 assert.equal(await page.locator('#v108IdentityDetails').evaluate(el=>el.tagName),'SECTION');
 assert.equal(await page.locator('#v108IdentityDetails summary').filter({hasText:'自动生成的名称和内部编号'}).count(),0);
 for(const id of ['v108Id','v108Name','v108Note'])assert.equal(await page.locator('#'+id).isVisible(),true);
 await page.setViewportSize({width:390,height:900});
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const [mobileKind,mobileEnv,mobileKey,mobileWebhook]=await measureForm();
 assert.ok(mobileKind&&!mobileEnv&&mobileKey&&mobileWebhook);
 console.log('Whop mobile form geometry',JSON.stringify({mobileKind,mobileEnv,mobileKey,mobileWebhook}));
 assert.ok(mobileKey.y>mobileKind.y&&mobileWebhook.y>mobileKey.y,'narrow screens stack controls');
 await page.setViewportSize(viewportBefore);
 console.log('PASS Whop add form: two paired desktop rows, responsive stacking, non-collapsible identity fields');

 await page.route('**/admin/credentials/whop-discover',async route=>{
   const body=route.request().postDataJSON();
   assert.equal(body.environment,'production');
   return route.fulfill({json:{ok:true,account:{id:'biz_123',title:'Discovery Test'},products:[{id:'prod_123',title:'Example'}]}});
 });
 await page.locator('#v108Inputs input[data-field="api_key"]').fill('apik_browser_fixture');
 await page.locator('#v108WhopDiscover').click();
 await page.waitForFunction(()=>document.querySelector('#v108Inputs input[data-field="product_id"]').value==='prod_123');
 assert.equal(await page.locator('#v108Inputs input[data-field="account_id"]').inputValue(),'biz_123');
 assert.equal(await page.locator('#v108Add').isDisabled(),true);
 await page.locator('#v108Inputs input[data-field="api_key"]').fill('');
 assert.equal(await page.locator('#v108Inputs input[data-field="product_id"]').inputValue(),'');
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
 await page.locator('#managerUiSidebarToggle').click();
 assert.equal(await sidebar.isVisible(),false);
 await page.goto(base+'/manager',{waitUntil:'networkidle'});
 await page.locator('body[data-v27-logged-in="true"]').waitFor({timeout:10000});
 assert.equal(await page.locator('body').getAttribute('data-v27-mode'),'professional');
 assert.equal(await sidebar.isVisible(),true,'professional sidebar defaults to visible independently of simple mode');
 // The retired Sandbox business lab is absent in both manager modes.
 assert.equal(await page.locator('#v100sandboxLab,#v100create,#v118intent').count(),0);
 assert.equal(await page.getByText('Whop Sandbox → Shopify 测试订单',{exact:true}).count(),0);
 assert.equal(await page.locator('#v125quickNav').getByRole('button',{name:'Sandbox 结账',exact:true}).count(),0);
 const recoveryShortcut=page.locator('#v125quickNav').getByRole('button',{name:'正式订单诊断',exact:true});
 assert.equal(await recoveryShortcut.count(),1);
 await recoveryShortcut.click();
 assert.equal(await page.locator('#v165productionRecovery').isVisible(),true);
 assert.equal(await page.locator('#v165recover').isDisabled(),true);
 await sidebar.getByRole('button',{name:'首页 / 概览',exact:true}).click();

 assert.equal(await page.locator('#v110Shopify .v108-onboarding-check,#v110Whop .v108-onboarding-check').count(),0);
 assert.equal(await page.locator('#v110Associations .v108-onboarding-check').count(),2,'association checks remain available in professional mode');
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
 const association=page.locator('#v110Associations article').first();
 await association.waitFor({state:'visible'});
 const geometry=await association.evaluate(el=>{
   const rect=s=>{const r=el.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};};
   return {choice:rect('.v110binding-controls select'),save:rect('.v110binding-save button'),left:rect('.v110binding-actions button:first-child'),right:rect('.v110binding-actions button:last-child')};
 });
 assert.ok(geometry.choice.y+geometry.choice.h<=geometry.save.y+1,'binding dropdown occupies its own row above actions');
 assert.ok(geometry.left.x+geometry.left.w<=geometry.save.x+1&&geometry.save.x+geometry.save.w<=geometry.right.x+1,'association change is between both checks');
 assert.ok(Math.abs(geometry.left.y+geometry.left.h/2-geometry.save.y-geometry.save.h/2)<3&&Math.abs(geometry.right.y+geometry.right.h/2-geometry.save.y-geometry.save.h/2)<3,'three actions share one row');
 assert.equal(await association.getByRole('button',{name:'关联账户检查',exact:true}).count(),1);
 assert.equal(await association.getByRole('button',{name:'完整接入自检',exact:true}).count(),1);
 assert.equal(await association.locator('.v110binding-tooltip').isVisible(),false);
 await association.locator('.v110binding-save').focus();
 assert.equal(await association.locator('.v110binding-tooltip').isVisible(),true);

 await sidebar.getByRole('button',{name:'主题兼容检测',exact:true}).click();
 assert.equal(await page.locator('#themeCompatibilityPanel').isVisible(),true);
 await sidebar.getByRole('button',{name:'首页 / 概览',exact:true}).click();
 assert.equal(await releasePanel.isVisible(),true);
 assert.equal(await sidebar.getByRole('button',{name:'正式付款开关',exact:true}).count(),1);
 assert.equal(await sidebar.getByRole('button',{name:'店铺关联',exact:true}).count(),1);
 assert.equal(await sidebar.getByRole('button',{name:'关联设置',exact:true}).count(),0);
 assert.equal(await page.locator('#v28associations,#v28bindingList').count(),0,'duplicate binding panel removed');
 assert.equal(await page.getByRole('tab',{name:'店铺与 Whop · 关联',exact:true}).count(),0);
 assert.equal(await page.locator('#v110Associations').count(),1,'canonical binding editor retained');
 assert.equal(await page.locator('#v27whopCheck,#v130-whop-plan').count(),0);
 assert.equal(await sidebar.getByRole('button',{name:'Whop Plan',exact:true}).count(),0);
 assert.match(await page.locator('#managerUiVersion').innerText(),/^管理中心版本 V\d+\.\d+\.\d+$/);
 assert.equal(await page.locator('#managerUiVersion').isVisible(),true);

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
 // Emulate a rejected write followed by delayed propagation of an accepted write.
 let mutationCount=0,readbacks=0,accepted=false;
 await page.route('**/admin/credentials/status',route=>route.fulfill({json:{write_enabled:true}}));
 await page.route('**/admin/credentials/inventory',async route=>{
   const response=await route.fetch(),data=await response.json();
   const entry=data.whops.find(x=>x.id==='whop_01');
   entry.fields.sandbox={configured:true,value:false};
   entry.fields.enabled={configured:true,value:true};
   if(accepted&&++readbacks>=3){
     entry.fields.enabled={configured:true,value:false};
     entry.revision='a'.repeat(64);
   }
   await route.fulfill({response,json:data});
 });
 await page.route('**/admin/credentials/upsert',async route=>{
   const body=route.request().postDataJSON();
   assert.equal(body.kind,'whop');assert.equal(body.id,'whop_01');
   assert.equal(body.confirm,'whop_01');
   assert.deepEqual(body.patch,{enabled:false});
   assert.equal(route.request().headers().authorization,'Bearer '+admin);
   mutationCount++;
   if(mutationCount===1)return route.fulfill({status:403,json:{success:false,error:'fixture rejection'}});
   accepted=true;
   await route.fulfill({json:{success:true,id:'whop_01',expected_revision:'a'.repeat(64)}});
 });
 page.on('dialog',dialog=>dialog.accept());
 await page.locator('#token').fill(admin);
 await page.locator('#login').click();
 await page.locator('body[data-v27-logged-in="true"]').waitFor({timeout:10000});
 await sidebar.getByRole('button',{name:'密钥与备注',exact:true}).click();
 await page.getByRole('tab',{name:/账户密钥|密钥与备注/}).click();
 await page.locator('#v27kind').selectOption('shopify');
 await page.locator('#v27id').selectOption('store_01');
 await page.locator('#v101fields [data-account-boolean-switch="enabled"]').waitFor();
 assert.equal(await page.locator('#v27field option[value="whop_embed_test_enabled"]').count(),0);
 assert.equal(await page.locator('#v27field option[value="whop_embed_test_plan_id"]').count(),0);
 assert.equal(await page.locator('#v101fields').getByText('whop_embed_test_enabled',{exact:true}).count(),0);
 assert.equal(await page.locator('#v101advancedFields').getByText('whop_embed_test_plan_id',{exact:true}).count(),0);
 assert.equal(await page.locator('#v101DeploymentTokenCard').count(),1);
 assert.equal(await page.locator('#v27field option[value="storefront_access_token"]').count(),1);
 await page.locator('#v27kind').selectOption('whop');
 await page.locator('#v27id').selectOption('whop_01');
 assert.equal(await page.locator('#v101fields [data-account-boolean-switch="sandbox"]').count(),0);
 assert.equal(await page.locator('#v101advancedFields').getByText('embed_test_plan_id',{exact:true}).count(),0);
 const sandboxSwitch=page.locator('#v101fields [data-account-boolean-switch="enabled"]');
 await sandboxSwitch.waitFor({state:'visible'});
 assert.equal(await sandboxSwitch.getAttribute('role'),'switch');
 assert.equal(await sandboxSwitch.getAttribute('aria-checked'),'true');
 assert.equal(await page.locator('#v27field option[value="sandbox"]').count(),0);
 const initialUrl=page.url();
 await sandboxSwitch.click();
 await page.waitForFunction(()=>{const el=document.querySelector('#v101fields [data-account-boolean-switch="enabled"]');return el&&!el.disabled&&el.getAttribute('aria-checked')==='true';});
 assert.equal(mutationCount,1);
 await sandboxSwitch.click();
 await page.waitForFunction(()=>document.getElementById('v27message').textContent.includes('已确认新配置生效'),null,{timeout:15000});
 assert.equal(page.url(),initialUrl);
 assert.equal(mutationCount,2);
 assert.ok(readbacks>=3);
 await page.waitForFunction(()=>{const el=document.querySelector('#v101fields [data-account-boolean-switch="enabled"]');return el&&!el.disabled&&el.getAttribute('aria-checked')==='false';});
 assert.match(await sandboxSwitch.textContent(),/已关闭/);
 // A previously rendered false value is not proof that refresh completed.
 // Wait for the new inventory response and the old card to be replaced.
 const previousSwitch=await sandboxSwitch.elementHandle();
 assert.ok(previousSwitch);
 const beforeRefresh=readbacks;
 const refreshedInventory=page.waitForResponse(response=>
   new URL(response.url()).pathname==='/admin/credentials/inventory' &&
   response.request().method()==='GET' && response.ok());
 await page.locator('#v101reload').click();
 await refreshedInventory;
 await page.waitForFunction(previous=>!previous.isConnected,previousSwitch);
 await page.waitForFunction(()=>document.querySelector('#v101fields [data-account-boolean-switch="enabled"]')?.getAttribute('aria-checked')==='false');
 assert.ok(readbacks>beforeRefresh);
 assert.equal(mutationCount,2);
 await previousSwitch.dispose();
 // Drain active interception handlers before destroying their response objects.
 await page.unrouteAll({behavior:'wait'});
 console.log('PASS account switches: retired fields hidden, both token types retained, rejection rollback, one accepted write, delayed revision and refresh');
 await page.close();
}finally{
 if(browser)await browser.close();
 await new Promise(resolve=>server.close(resolve));
}
