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
 await page.goto(base+'/dashboard',{waitUntil:'networkidle'});
 assert.equal(await page.locator('#v27-auth-section').isVisible(),true);
 assert.equal(await page.locator('#v27logout').isVisible(),false);
 await page.locator('#token').fill(admin);
 await page.locator('#login').click();
 await page.locator('body[data-v27-logged-in="true"]').waitFor({timeout:10000});
 assert.equal(await page.locator('#v27-auth-section').isVisible(),false,'hide login when authorized');
 assert.equal(await page.locator('#v27logout').isVisible(),true);
 assert.equal(await page.locator('#accounts').isVisible(),true);
 assert.equal(await page.locator('#v108AccountRegistry').isVisible(),true);
 await page.getByRole('tab',{name:/密钥与备注/}).click();
 assert.equal(await page.locator('#v27secrets').isVisible(),true);
 assert.equal(await page.locator('#v27id').evaluate(el=>el.tagName),'SELECT');
 assert.equal(await page.locator('#v27save').isDisabled(),true);
 assert.equal(await page.locator('body').getAttribute('data-v27-mode'),'simple');
 await page.goto(base+'/manager',{waitUntil:'networkidle'});
 await page.locator('body[data-v27-logged-in="true"]').waitFor({timeout:10000});
 assert.equal(await page.locator('body').getAttribute('data-v27-mode'),'professional');
 assert.equal(await page.locator('#v27-auth-section').isVisible(),false);
 assert.equal(await page.locator('#simulationCheck').isVisible(),true);
 await page.locator('#v27logout').click();
 assert.equal(await page.locator('#v27-auth-section').isVisible(),true,'show login after logout');
 console.log('PASS: dashboard simple and professional views, login auto hidden, session preserved, logout, write disabled without separate token');
 await page.close();
}finally{
 if(browser)await browser.close();
 await new Promise(resolve=>server.close(resolve));
}
