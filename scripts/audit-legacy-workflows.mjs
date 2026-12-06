// Read-only inventory of the twelve known original-instance workflows.
// This deliberately fails while any listed workflow lacks an unconditional
// job-level false gate. It neither runs nor modifies workflows.
import {readFileSync} from 'node:fs';
const expected = [
 ['inspect-sandbox-payment-ledger','inspect'],
 ['release-cart-navigation-qa','release'],
 ['release-sandbox-cart-entry','release'],
 ['verify-existing-sandbox-card-receipt','verify'],
 ['verify-production-cart-acceptance','verify'],
 ['verify-production-live-readiness','verify'],
 ['verify-sandbox-financial-quote','quote'],
 ['verify-sandbox-order-1001','verify'],
 ['inspect-storefront-and-card-ui','inspect'],
 ['release-native-checkout-recovery','recovery'],
 ['verify-free-address-lookup','verify'],
 ['verify-live-cart-and-card','browser'],
];
let passed=0;
for(const [name,job] of expected){
  const path=new URL('../.github/workflows/'+name+'.yml',import.meta.url);
  let isolated=false;
  try {
    const source=readFileSync(path,'utf8').replace(/\r\n/g,'\n');
    const start=source.indexOf('\njobs:\n');
    if(start>=0){
      const body=source.slice(start+7);
      const jobs=[...body.matchAll(/^  ([\w-]+):[ \t]*$/gm)];
      isolated=jobs.length===1&&jobs[0][1]===job&&
        /^    if: \$\{\{[ \t]*false[ \t]*\}\}[ \t]*$/m.test(body);
    }
  }catch{}
  if(isolated)passed++;
  console.log((isolated?'ISOLATED':'REVIEW REQUIRED')+' '+name);
}
console.log('Known legacy workflows isolated: '+passed+'/'+expected.length);
if(passed!==expected.length)process.exitCode=1;
// Scope: known workflow files and expected formatting only; not a complete
// YAML parser, dependency audit, or production deployment approval.
