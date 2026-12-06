import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const s=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const parse=s.slice(s.indexOf('const own = (o, k)'),s.indexOf('// One source of truth for Sandbox storefront routing'));
const config=s.slice(s.indexOf('function config(env) {'),s.indexOf('// 管理员授权\nasync function mappedVariantSnapshot'));
const read=runInNewContext(parse+config+'\nconfig');
const base={SHOPIFY_STORES:'{}',WHOP_ACCOUNTS:'{}'};
assert.equal(JSON.stringify(read(base)),JSON.stringify({stores:{},whops:{}}));
console.log('PASS two empty registries');
for (const key of Object.keys(base)) for (const value of [undefined,'','null','[]','invalid']) {
  assert.throws(()=>read({...base,[key]:value}));
  console.log('PASS reject',key,JSON.stringify(value));
}
