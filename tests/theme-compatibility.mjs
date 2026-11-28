import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {Script,createContext} from 'node:vm';
const source=readFileSync(new URL('../extensions/storefront-extension/assets/theme-compatibility.js',import.meta.url),'utf8');
const liquid=readFileSync(new URL('../extensions/storefront-extension/blocks/app-embed.liquid',import.meta.url),'utf8');
const schema=JSON.parse(liquid.split('{% schema %}')[1].split('{% endschema %}')[0]);
assert.equal(schema.target,'body');
assert.equal(schema.javascript,'storefront.js');
assert.equal(schema.name,'Storefront Manager');
assert.match(liquid,/data-storefront-theme-compatibility/);
assert.match(liquid,/'theme-compatibility\.js'\s*\|\s*asset_url/);
assert.equal(existsSync(new URL('../extensions/storefront-extension/blocks/theme-compatibility.liquid',import.meta.url)),false);
let mutate,dispatched=0,quick=false;
const marker={dataset:{themeId:'123',themeName:'Fixture',pageType:'index'},dispatchEvent(){dispatched++;}};
const express={closest:s=>s.includes('product-form')||(quick&&s.includes('[role="dialog"]'))};
const document={readyState:'complete',documentElement:{},querySelector:s=>s==='[data-storefront-theme-compatibility]'?marker:null,
  querySelectorAll(s){
    if(s.startsWith('shopify-accelerated-checkout'))return quick?[express]:[];
    if(s.startsWith('dialog,'))return quick?[{}]:[];
    if(s.startsWith('button[name="checkout"]'))return [{}];
    if(s.startsWith('button[name="add"]'))return [{}];
    return [];
  },addEventListener(){}};
const window={};
new Script(source).runInContext(createContext({document,window,CustomEvent:class{},console,
  MutationObserver:class{constructor(cb){mutate=cb;}observe(){}},requestAnimationFrame:fn=>fn()}));
assert.equal(window.StorefrontThemeCompatibility.theme_id,'123');
assert.equal(window.StorefrontThemeCompatibility.quick_view_accelerated_components,0);
quick=true;mutate();
assert.equal(window.StorefrontThemeCompatibility.quick_view_accelerated_components,1);
assert.equal(window.StorefrontThemeCompatibility.native_checkout_controls,1);
assert.equal(window.StorefrontThemeCompatibility.add_to_cart_controls,1);
assert.equal(window.StorefrontThemeCompatibility.read_only,true);
assert.equal(dispatched,2);
assert.doesNotMatch(source,/preventDefault|location\.assign|\.style\.|\.remove\(|fetch\(/);
console.log('PASS read-only theme compatibility detects asynchronously inserted quick-view controls without modifying checkout');
