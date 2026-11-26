// Sandbox-only Elements checkout. Client never receives Whop API keys.
// The returned payment ID is a hint; the Worker independently verifies it.
export const SANDBOX_ELEMENTS_CLIENT = String.raw`<script>
(() => {
  'use strict';
  const test = document.getElementById('whop-sandbox-elements');
  if (!test) return;
  const plan = test.dataset.plan || '';
  const status = document.getElementById('whop-sandbox-elements-status');
  const say = (message, error=false) => {
    if (status) { status.textContent = message; status.style.color = error ? '#a51b22' : '#2c526d'; }
  };
  if (!/^plan_[A-Za-z0-9]+$/.test(plan)) { say('Invalid Sandbox Plan ID',true); return; }
  let completed = false;
  const onComplete = async result => {
    if (result?.result !== 'payment' || completed) return;
    const paymentId = String(result.paymentId || '');
    if (!/^pay_[A-Za-z0-9]{1,100}$/.test(paymentId)) {
      say('Whop returned an invalid payment receipt.',true); return;
    }
    completed = true;
    say('Whop returned a payment receipt. Verifying independently...');
    try {
      const signedReceiptUrl = new URL(location.href);
      signedReceiptUrl.pathname = '/a/checkouts/proxy/sandbox-receipt';
      // Preserve signed App Proxy query parameters without exposing credentials.
      const response = await fetch(signedReceiptUrl.pathname + signedReceiptUrl.search, {
        method:'POST', cache:'no-store', credentials:'same-origin',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({payment_id:paymentId})
      });
      const result = await response.json();
      if (response.ok && result.paid === true && result.sandbox === true) {
        say('Sandbox payment verified: ' + paymentId + '. Shopify order not created (separate $1 test Plan).');
        test.setAttribute('data-payment-verified','true');
      } else {
        say('Receipt requires review: ' + paymentId + ' (' + String(result.reason || result.error || response.status) + '). No Shopify order created.',true);
        completed=false;
      }
    } catch {
      say('Payment verification is unavailable. Keep receipt ' + paymentId + ' and verify from dashboard. Do not retry blindly.',true);
    }
  };
  const start = () => {
    try {
      if (typeof window.WhopElements !== 'function') throw Error('Elements library unavailable');
      const checkout = window.WhopElements({environment:'sandbox'}).checkout.create({plan,onComplete});
      checkout.create('checkout').mount('#whop-sandbox-elements');
      say('Whop Sandbox Elements initialized. Waiting for provider payment fields…');
      let observed=false;
      const checkMounted=()=>{
        if (test.querySelector('iframe, input, [data-whop-element], form')) {
          observed=true;
          say('Whop Sandbox payment fields detected. Use Sandbox test card only. This is a separate $1 test, not payment for Shopify items.');
        }
      };
      const observer=new MutationObserver(checkMounted);
      observer.observe(test,{childList:true,subtree:true});
      checkMounted();
      setTimeout(()=>{
        observer.disconnect();
        if(!observed && test.getAttribute('data-payment-verified')!=='true')
          say('Whop SDK initialized but payment fields have not appeared. Inspect Console and Network for blocked Whop resources or a rejected checkout Plan.',true);
      },12000);
    } catch (e) {
      say('Whop Elements initialization failed: ' + String(e?.message || 'unknown'),true);
    }
  };
  const loader = document.createElement('script');
  loader.src = 'https://cdn.whop.com/elements/amber/elements.js';
  loader.setAttribute('data-whop-elements','');
  loader.onload=start;
  loader.onerror=()=>say('Unable to load Whop Elements script. Check browser restrictions or CSP.',true);
  document.head.append(loader);
})();
</script>`;
