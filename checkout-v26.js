// V26: isolated checkout layout preview, intentionally not a payment integration.
export function checkoutPreviewHtml(options = {}) {
  const html = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Checkout layout preview · V26</title>
<style>
:root{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;color:#242424;font-size:14px}
*{box-sizing:border-box}
body{margin:0;background:#fff}
.top{height:78px;border-bottom:1px solid #e5e5e5;display:flex;justify-content:center;align-items:center}
.brand{font-weight:750;letter-spacing:.02em;font-size:30px}
.preview{background:#fff5df;color:#705114;text-align:center;padding:11px 16px;font-size:12px;border-bottom:1px solid #f0dbad}
.shell{display:grid;grid-template-columns:minmax(0,576px) minmax(0,464px);justify-content:center;min-height:calc(100vh - 118px)}
.left{padding:28px 48px 46px 18px}
.right{background:#f6f6f6;border-left:1px solid #e4e4e4;padding:33px 16px 46px 40px}
h2{font-size:21px;font-weight:650;letter-spacing:-.025em;margin:28px 0 15px}
h2:first-child{margin-top:0}
p{margin:8px 0;line-height:1.5}
.express{margin-bottom:22px}
.express-label{text-align:center;color:#555;font-size:12px;margin-bottom:10px}
.wallet{width:100%;height:48px;border:0;border-radius:6px;background:#101010;color:#fff;font-size:18px;font-weight:650;cursor:not-allowed}
.wallet small{font-size:11px;font-weight:500}
.split{display:flex;align-items:center;gap:15px;color:#656565;font-size:12px;margin:22px 0}
.split:before,.split:after{content:"";height:1px;background:#dedede;flex:1}
.row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.row-three{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}
.field{display:block;position:relative;margin:0 0 12px}
.field span{display:block;font-size:12px;color:#626262;margin-bottom:6px}
.field input,.field select{width:100%;height:51px;background:#fff;border:1px solid #b7b7b7;border-radius:5px;padding:11px 13px;font:inherit;color:#252525;outline-color:#1773b0}
.field input::placeholder{color:#777}
.check{display:flex;align-items:center;gap:9px;margin:9px 0;font-size:13px}
.check input{width:17px;height:17px;accent-color:#1773b0}
.between{display:flex;align-items:center;justify-content:space-between;gap:15px}
.between a{color:#1773b0;font-size:12px;text-decoration:none}
.ship{padding:17px 15px;border:1px solid #d5d5d5;background:#f8f8f8;color:#737373;border-radius:5px;font-size:13px}
.desc{color:#717171;font-size:13px;margin-top:-5px}
.payment-slot{border:1px solid #d3d3d3;border-radius:6px;overflow:hidden;margin-top:13px}
.payment-choice{background:#f1f6fa;padding:16px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #c9d9e4}
.payment-choice label{font-weight:550}
.payment-choice input{accent-color:#1773b0}
.brands{font-size:11px;color:#555}
.embed{height:184px;background:#fafafa;display:flex;align-items:center;justify-content:center;padding:20px;text-align:center;color:#666}
.embed strong{display:block;color:#333;font-size:15px;margin-bottom:8px}
.embed small{display:block;line-height:1.6}
.secondary-choice{padding:15px 16px;border-top:1px solid #dedede}
.secondary-choice label{display:flex;align-items:center;gap:9px}
.secondary-choice input{accent-color:#1773b0}
.pay{width:100%;height:56px;margin-top:18px;border:0;border-radius:6px;background:#1773b0;color:white;font-size:17px;font-weight:650;opacity:.55;cursor:not-allowed}
.terms{font-size:11px;text-align:center;color:#737373;margin:12px 0 0}
.footer{display:flex;flex-wrap:wrap;justify-content:space-between;gap:14px;font-size:12px;margin-top:26px}
.footer a{color:#1773b0}
.cartlink{display:inline-block;margin-top:20px;color:#1773b0;text-decoration:none;font-size:13px}
.items{display:flex;flex-direction:column;gap:19px;margin-bottom:26px}
.item{display:grid;grid-template-columns:64px 1fr auto;align-items:center;gap:13px}
.thumb{position:relative;width:64px;height:64px;background:#fff;border:1px solid #dedede;border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:23px}
.qty{position:absolute;right:-9px;top:-10px;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;background:#777;color:white;font-size:11px}
.itemname{font-size:13px;font-weight:600}
.variant{color:#777;font-size:12px;margin-top:5px}
.price{white-space:nowrap;font-size:13px}
.discount{display:flex;gap:10px}
.discount input{height:49px;padding:10px;border:1px solid #b7b7b7;border-radius:5px;min-width:0;flex:1;font:inherit;background:white}
.discount button{border:1px solid #d8d8d8;background:#ededed;color:#8b8b8b;padding:0 18px;border-radius:5px;font-weight:600}
.totals{margin-top:24px;border-top:1px solid #dedede;padding-top:16px}
.totalrow{display:flex;justify-content:space-between;gap:10px;margin:14px 0}
.muted{color:#666}
.grand{font-size:21px;font-weight:700;border-top:1px solid #dedede;padding-top:20px;margin-top:18px}
.currency{font-size:12px;color:#777;font-weight:400;margin-right:9px}
@media(max-width:900px){.shell{grid-template-columns:minmax(0,1fr)}.top{height:68px}.left{padding:25px 20px 38px;max-width:640px;margin:auto;width:100%}.right{grid-row:1;border-left:0;border-bottom:1px solid #e1e1e1;padding:25px 20px}.right>*{max-width:640px;margin-left:auto;margin-right:auto}}
@media(max-width:440px){.brand{font-size:25px}.row-three{grid-template-columns:1fr 1fr}.item{grid-template-columns:58px 1fr auto}.thumb{width:58px;height:58px}.itemname{font-size:12px}}
</style>
</head>
<body>
<header class="top"><div class="brand">Your store</div></header>
<div class="preview"><strong>V26 layout preview only.</strong> Example products and amounts below are not connected to a cart. Payment and order creation are disabled.</div>
<div class="shell">
<main class="left">
<section class="express">
<div class="express-label">Express checkout</div>
<button class="wallet" type="button" disabled>G <small>Pay</small></button>
<div class="split">Or continue below</div>
</section>
<section>
<div class="between"><h2>Contact</h2><a href="#" onclick="return false">Log in</a></div>
<label class="field"><span>Email</span><input type="email" autocomplete="email" placeholder="Email" disabled></label>
<label class="check"><input type="checkbox" disabled> Email me with news and offers</label>
</section>
<section>
<h2>Delivery</h2>
<label class="field"><span>Country/Region</span><select disabled><option>United States</option></select></label>
<div class="row">
<label class="field"><span>First name (optional)</span><input placeholder="First name" disabled></label>
<label class="field"><span>Last name</span><input placeholder="Last name" disabled></label>
</div>
<label class="field"><span>Address</span><input placeholder="Address" disabled></label>
<label class="field"><span>Apartment, suite, etc. (optional)</span><input placeholder="Apartment, suite, etc." disabled></label>
<div class="row-three">
<label class="field"><span>City</span><input placeholder="City" disabled></label>
<label class="field"><span>State</span><select disabled><option>Select</option></select></label>
<label class="field"><span>ZIP code</span><input placeholder="ZIP code" disabled></label>
</div>
<label class="field"><span>Phone</span><input placeholder="+1" disabled></label>
</section>
<section><h2>Shipping method</h2><div class="ship">Enter a shipping address to view available shipping methods.</div></section>
<section>
<h2>Payment</h2><p class="desc">All transactions are secure and encrypted.</p>
<div class="payment-slot">
<div class="payment-choice"><label><input type="radio" checked disabled> Credit card</label><div class="brands">VISA · Mastercard · AMEX</div></div>
<div class="embed"><div><strong>Whop official payment component</strong><small>Reserved embed region. No card information is collected on this preview.<br>Activation requires a valid Whop plan and verified order total.</small></div></div>
<div class="secondary-choice"><label><input type="radio" disabled> Google Pay</label></div>
</div>
<button type="button" class="pay" disabled>Pay now</button>
<p class="terms">Payment powered by Whop (integration pending verification)</p>
</section>
<div class="footer"><a href="#" onclick="return false">Refund policy</a><a href="#" onclick="return false">Privacy policy</a><a href="#" onclick="return false">Terms of service</a></div>
<a class="cartlink" href="#" onclick="return false">← Return to cart</a>
</main>
<aside class="right">
<div class="items">
<div class="item"><div class="thumb">▣<span class="qty">1</span></div><div><div class="itemname">Odorless Garlic Extract Capsules</div><div class="variant">Example item</div></div><div class="price">$29.99</div></div>
<div class="item"><div class="thumb">▣<span class="qty">1</span></div><div><div class="itemname">Amla Superfruit Capsules</div><div class="variant">Example item</div></div><div class="price">$29.99</div></div>
</div>
<div class="discount"><input aria-label="Discount code" placeholder="Discount code" disabled><button disabled>Apply</button></div>
<div class="totals">
<div class="totalrow"><span>Subtotal · 2 items</span><span>$59.98</span></div>
<div class="totalrow"><span>Shipping</span><span class="muted">Enter shipping address</span></div>
<div class="totalrow"><span>Estimated taxes</span><span>$0.00</span></div>
<div class="totalrow grand"><span>Total</span><span><span class="currency">USD</span>$59.98</span></div>
</div>
</aside>
</div>
</body>
</html>`;
  const plan=String(options.planId || '');
  const storeLabel=String(options.storeLabel || '').replace(/[^A-Za-z0-9 _/-]/g,'').slice(0,90);
  if (!/^plan_[A-Za-z0-9]+$/.test(plan)) return html;
  // One official Whop checkout instance owns all methods. Never render or collect card fields ourselves.
  const whopNode='<div class="whop-checkout-embed" data-whop-checkout-plan-id="'+plan+'" data-whop-color-scheme="light" style="min-height:360px;width:100%"></div>';
  return html
    .replace('</head>', '<script async defer src="https://js.whop.com/static/checkout/loader.js"></script></head>')
    .replace('<div class="preview"><strong>V26 layout preview only.</strong> Example products and amounts below are not connected to a cart. Payment and order creation are disabled.</div>',
      '<div class="preview"><strong>WHOP LIVE EMBED TEST</strong> — The payment widget may charge real money. Bound test store: '+storeLabel+'. This page is NOT connected to the sample Shopify cart and will NOT create a Shopify order. Whop controls the actual plan price and taxes.</div>')
    .replace('<section class="express">','<section class="express" hidden>')
    .replace('<div class="payment-slot">','<div class="payment-slot">')
    .replace('<div class="payment-choice"><label><input type="radio" checked disabled> Credit card</label><div class="brands">VISA · Mastercard · AMEX</div></div>','')
    .replace('<div class="embed"><div><strong>Whop official payment component</strong><small>Reserved embed region. No card information is collected on this preview.<br>Activation requires a valid Whop plan and verified order total.</small></div></div>',whopNode)
    .replace('<div class="secondary-choice"><label><input type="radio" disabled> Google Pay</label></div>','')
    .replace('<button type="button" class="pay" disabled>Pay now</button>','')
    .replace('<p class="terms">Payment powered by Whop (integration pending verification)</p>','<p class="terms">Payment form provided and secured by Whop. The test page does not create Shopify orders.</p>')
    .replace('<aside class="right">','<aside class="right" hidden>');
}
