// Runs only on verified Shopify App Proxy checkout pages. No card data collection.
export const V26_CLIENT_SCRIPT = String.raw`<script>
(() => {
  'use strict';
  const q = s => document.querySelector(s);
  const val = s => (q(s)?.value || '').trim();
  const payment = q('.payment-slot');
  const shipping = q('#v26-shipping');
  const discountInput = q('input[placeholder="Discount code"]');
  const apply = q('#v26-apply');
  if (!shipping || !discountInput || !apply) return;
  const status = document.createElement('p');
  status.style.cssText = 'font-size:12px;color:#666;margin:8px 0';
  shipping.after(status);
  const methods = new Map();
  let shippingHandles = [];
  let busy = false;
  let lastQuote = null;
  const money = cents => '$' + (cents / 100).toFixed(2);
  const fieldData = () => ({
    email:val('input[placeholder="Email"]'),
    firstName:val('input[placeholder="First name"]'),
    lastName:val('input[placeholder="Last name"]'),
    address1:val('input[placeholder="Address"]'),
    address2:val('input[placeholder="Apartment, suite, etc."]'),
    city:val('input[placeholder="City"]'),
    provinceCode:val('select[aria-label="State"]'),
    zip:val('input[placeholder="ZIP code"]'),
    phone:val('input[placeholder="+1"]')
  });
  function complete(f) {
    return f.email.includes('@') && f.lastName && f.address1 && f.city && f.provinceCode && f.zip.length >= 3;
  }
  function showShipping(groups) {
    shipping.replaceChildren();
    if (!groups.length) {
      shipping.textContent = 'No delivery methods returned for this address.';
      return;
    }
    for (const group of groups) {
      const wrapper = document.createElement('div');
      wrapper.style.marginBottom = '8px';
      const h = document.createElement('div');
      h.textContent = groups.length > 1 ? 'Shipment ' + (group.group_index + 1) : 'Select shipping method';
      h.style.cssText = 'font-weight:600;margin-bottom:9px';
      wrapper.append(h);
      for (const option of group.options) {
        const label = document.createElement('label');
        label.style.cssText = 'display:flex;gap:10px;align-items:center;padding:10px 0;cursor:pointer';
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'v26-shipping-' + group.group_index;
        radio.value = option.handle;
        radio.checked = group.selected_handle === option.handle;
        radio.addEventListener('change', () => {
          methods.set(group.group_index, option.handle);
          const ordered = groups.map(g => methods.get(g.group_index) || '');
          if (ordered.every(Boolean)) {
            shippingHandles = ordered;
            quote();
          }
        });
        const name = document.createElement('span');
        name.textContent = option.title;
        name.style.flex = '1';
        const price = document.createElement('span');
        price.textContent = money(option.price_cents);
        label.append(radio,name,price);
        wrapper.append(label);
      }
      shipping.append(wrapper);
    }
  }
  function renderQuote(data) {
    lastQuote = data;
    if (!data.shipping_groups) return;
    for (const group of data.shipping_groups) {
      if (group.selected_handle) methods.set(group.group_index, group.selected_handle);
    }
    showShipping(data.shipping_groups);
    const rows = [...document.querySelectorAll('.totalrow')];
    const shipRow = rows.find(r => r.textContent.trim().startsWith('Shipping'));
    const taxRow = rows.find(r => r.textContent.trim().startsWith('Estimated taxes'));
    if (shipRow) shipRow.lastElementChild.textContent =
      data.shipping_cents === null ? 'Select a method' : money(data.shipping_cents);
    if (taxRow) taxRow.lastElementChild.textContent = 'Calculated by Shopify';
    const total = q('.grand span:last-child');
    if (total && Number.isSafeInteger(data.total_cents)) total.textContent = 'USD ' + money(data.total_cents) + (data.total_estimated ? ' (estimated)' : '');
    if (data.discount?.status === 'applied') status.textContent = 'Discount code ' + data.discount.code + ' applied by Shopify.';
    else if (data.discount?.status === 'invalid_or_inapplicable') status.textContent = 'Discount code not valid for this cart.';
    else status.textContent = data.total_estimated ? 'Shopify total is estimated. Payment unavailable.' : 'Shipping quote from Shopify. Payment remains disabled.';
    if (payment) payment.setAttribute('data-quote-verified',data.ready ? 'true' : 'false');
  }
  async function quote() {
    if (busy) return;
    const f = fieldData();
    if (!complete(f)) {
      status.textContent = 'Enter email, shipping address, city, state and ZIP to calculate shipping.';
      return;
    }
    busy = true;
    status.textContent = 'Checking shipping and discount with Shopify...';
    apply.disabled = true;
    try {
      const body = {...f,shippingHandles,discountCode:discountInput.value.trim()};
      const response = await fetch(window.location.pathname + window.location.search,{
        method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify(body)
      });
      const data = await response.json();
      if (!response.ok) {
        status.textContent = data.error || data.reason || 'Unable to calculate shipping.';
        return;
      }
      if (data.reason === 'storefront_token_not_configured') {
        shipping.textContent = 'Live shipping quotes require a Shopify Storefront API token.';
        status.textContent = 'Storefront quote not configured. No payment will be collected.';
        return;
      }
      renderQuote(data);
    } catch {
      status.textContent = 'Unable to reach the Shopify delivery quote service.';
    } finally {
      busy = false;
      apply.disabled = false;
    }
  }
  apply.addEventListener('click', () => {shippingHandles=[];methods.clear();quote();});
  for (const selector of ['input[placeholder="ZIP code"]','select[aria-label="State"]']) {
    q(selector)?.addEventListener('change',() => {shippingHandles=[];methods.clear();quote();});
  }
  if (complete(fieldData())) quote();
})();
</script>`;