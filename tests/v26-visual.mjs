import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import previewWorker from '../preview-worker.js';

await mkdir('artifacts/v26-visual',{recursive:true});
const server=createServer(async(req,res)=>{
  const result=await previewWorker.fetch(new Request('https://preview.test'+(req.url||'/')));
  res.writeHead(result.status,Object.fromEntries(result.headers));
  res.end(Buffer.from(await result.arrayBuffer()));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const address=server.address();
let browser;
try {
  browser=await chromium.launch({headless:true});
  for(const [label,width,height] of [['desktop',1440,1080],['mobile',390,844]]){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
    await page.goto('http://127.0.0.1:'+address.port+'/checkout-preview',{waitUntil:'networkidle'});
    await page.screenshot({path:'artifacts/v26-visual/'+label+'.png',fullPage:true,animations:'disabled'});
    assert.equal(await page.locator('.left').count(),1);
    assert.equal(await page.locator('.right').count(),1);
    assert.equal(await page.getByRole('button',{name:'Pay now'}).isDisabled(),true);
    assert.equal(await page.getByRole('button',{name:/Pay$/}).isDisabled(),true);
    assert.equal(await page.locator('.item').count(),2);
    const size=await page.evaluate(()=>({scrollWidth:document.documentElement.scrollWidth,innerWidth:window.innerWidth}));
    assert.ok(size.scrollWidth<=size.innerWidth+2,label+' horizontal overflow '+JSON.stringify(size));
    const bounds=await page.evaluate(()=>({
      left:document.querySelector('.left').getBoundingClientRect().toJSON(),
      right:document.querySelector('.right').getBoundingClientRect().toJSON()
    }));
    if(label==='desktop')assert.ok(bounds.left.right<=bounds.right.left+1,'Expected side by side columns');
    else assert.ok(bounds.right.bottom<=bounds.left.top+1,'Expected stacked summary and form');
    console.log('PASS '+label+' screenshot, layout, no overflow, payment disabled');
    await page.close();
  }
}finally {
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
