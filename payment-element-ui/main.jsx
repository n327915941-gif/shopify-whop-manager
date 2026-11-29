import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {PaymentElementPilot} from './PaymentElementPilot.jsx';
import {OfficialCardTilePreview} from './OfficialCardTilePreview.jsx';
import {inspectBillingAcceptance,managerOrigin} from './billing-acceptance.js';

const params=new URLSearchParams(location.search);
const fromUrl=String(params.get('account')||'');
const starting=/^biz_[A-Za-z0-9]{3,160}$/.test(fromUrl)?fromUrl:'';
const initialAmount=Number(params.get('amount'));
// Explicit standalone Production SDK rendering test; never attach parent payment messaging.
const productionPreview=params.get('production_preview')==='1';
const embedded=!productionPreview&&params.get('embed')==='1';
const productionPayment=embedded&&params.get('production_payment')==='1';
const productionEmbedded=productionPreview&&params.get('embed')==='1';
const billingAcceptance=productionPreview&&params.get('billing_acceptance')==='1';
// Isolated visual QA only until the new field arrangement passes browser acceptance.
const separateFields=params.get('card_layout')==='separate';
const officialTilePreview=params.get('card_layout')==='official';
if(embedded||productionEmbedded)document.body.dataset.embed='true';
// The parent origin is supplied server-side from the bound Shopify store.
// Never accept buyer details from unrelated windows or persist them in a URL.
const allowedParentOrigin=(()=>{
  if(productionPreview)return null;
  try{
    const url=new URL(params.get('parent_origin')||'');
    return url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&
      /^[a-z0-9]+(?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/i.test(url.hostname)&&
      url.pathname==='/'&&url.search===''&&url.hash===''?
      url.origin:null;
  }catch{return null;}
})();
function App(){
  const [buyerDetails,setBuyerDetails]=useState(null);
  const [verifiedAmountCents,setVerifiedAmountCents]=useState(null);
  const [verifiedIntent,setVerifiedIntent]=useState(null);
  const [tokenSubmitted,setTokenSubmitted]=useState(false);
  const [settlement,setSettlement]=useState(null);
  const submittedIntent=React.useRef(null);
  const parentOwnsOutcome=React.useRef(false);
  React.useEffect(()=>{
    if(!billingAcceptance||window.parent===window)return;
    const receive=event=>{
      if(event.origin!==managerOrigin||event.source!==window.parent)return;
      const result=inspectBillingAcceptance(event.data);
      if(!result)return;
      // Do not pass QA addresses to Whop or attach a confirmation callback.
      window.parent.postMessage(result,managerOrigin);
    };
    window.addEventListener('message',receive);
    window.parent.postMessage({kind:'production-billing-acceptance-ready-v1'},managerOrigin);
    return ()=>window.removeEventListener('message',receive);
  },[]);
  React.useEffect(()=>{
    if(!embedded||!allowedParentOrigin||window.parent===window)return;
    const receive=event=>{
      if(event.origin!==allowedParentOrigin||
         event.source!==window.parent)return;
      if(event.data?.kind==='shopify-whop-verified-amount-reset-v1'){
        setVerifiedAmountCents(null);
        setVerifiedIntent(null);
        setTokenSubmitted(event.data.payment_locked===true);
        if(event.data.payment_locked!==true){submittedIntent.current=null;parentOwnsOutcome.current=false;}
        setStatus(event.data.payment_locked===true&&!parentOwnsOutcome.current?'Payment submitted; do not retry.':'');
        return;
      }
      if(event.data?.kind==='shopify-whop-verified-amount-v1'){
        const cents=event.data.amount_cents;
        if(!/^ci_[a-f0-9]{56}$/.test(String(event.data.intent_id||''))||
           !Number.isSafeInteger(cents)||cents<100||cents>10000000)return;
        setVerifiedAmountCents(cents);
        setVerifiedIntent(event.data.intent_id);
        setTokenSubmitted(event.data.payment_locked===true);
        setStatus(event.data.payment_locked===true&&!parentOwnsOutcome.current?'Payment submitted; do not retry.':'');
        return;
      }
      if(event.data?.kind==='shopify-whop-settlement-v1'){
        if(!submittedIntent.current||event.data.intent_id!==submittedIntent.current)return;
        if(event.data.state==='order_created'&&/^\d{1,20}$/.test(String(event.data.order_reference||''))&&
           Number.isSafeInteger(event.data.amount_cents)&&event.data.amount_cents>0){
          setSettlement({state:'order_created',orderReference:event.data.order_reference,
            amountCents:event.data.amount_cents});
          setStatus('');
        }else if(event.data.state==='payment_verified'){
          setStatus('Payment confirmed. Creating your order…');
        }else if(event.data.parent_outcome_visible===true&&['payment_failed','review_required','pending_timeout'].includes(event.data.state)){
          parentOwnsOutcome.current=true;setStatus('');
        }else if(event.data.state==='payment_failed'){
          setStatus('Whop reported that the payment was unsuccessful. No order has been confirmed. Contact the store before another attempt.');
        }else if(event.data.state==='review_required'){
          setStatus('Payment requires review. Do not submit another payment.');
        }else if(event.data.state==='pending_timeout'){
          setStatus('Payment confirmation is taking longer than expected. Do not pay again.');
        }
        return;
      }
      if(event.data?.kind==='shopify-whop-token-result-v1'){
        if(!submittedIntent.current||event.data.intent_id!==submittedIntent.current)return;
        if(event.data.parent_outcome_visible===true&&event.data.ok!==true){parentOwnsOutcome.current=true;setStatus('');return;}
        setStatus(event.data.ok===true?
          (productionPayment?'Payment submitted. Waiting for independent receipt verification.':'Sandbox payment submitted. Waiting for independent receipt verification.'):
          (productionPayment?'Payment outcome requires review. Do not retry this payment.':'Sandbox payment outcome requires review. Do not retry this payment.'));
        return;
      }
      if(event.data?.kind!=='shopify-whop-buyer-details-v1'||
         typeof event.data?.billingSameAsShipping!=='boolean')return;
      const raw=event.data.buyer;
      if(!raw||typeof raw!=='object')return;
      const read=value=>typeof value==='string'&&value.length<=250?
        value.trim():'';
      const address=raw.billingAddress;
      if(!address||typeof address!=='object')return;
      setBuyerDetails({
        email:read(raw.email),name:read(raw.name),
        billingAddress:{line1:read(address.line1),line2:read(address.line2),
          city:read(address.city),state:read(address.state),
          postalCode:read(address.postalCode),country:'US'},
        phone:read(raw.phone)
      });
    };
    // Same authenticated parent channel as the checkout messages. Send only
    // layout dimensions; never card data. Avoid the fixed-height empty area.
    let lastHeight=0;
    const resize=()=>{
      const height=Math.ceil(document.getElementById('root').getBoundingClientRect().height)+4;
      if(height<80||height>1000||height===lastHeight)return;
      lastHeight=height;
      window.parent.postMessage({kind:'whop-card-layout-height-v1',height},allowedParentOrigin);
    };
    const observer=new ResizeObserver(resize);
    observer.observe(document.getElementById('root'));
    resize();
    window.addEventListener('message',receive);
    window.parent.postMessage({kind:'whop-card-details-ready-v1'},allowedParentOrigin);
    return ()=>{observer.disconnect();window.removeEventListener('message',receive);};
  },[]);
  const [account,setAccount]=useState(starting);
  const [entry,setEntry]=useState(starting);
  const [status,setStatus]=useState('');
  const amount=Number.isSafeInteger(initialAmount)&&initialAmount>=100&&
    initialAmount<=10000000?initialAmount:5699;
  const valid=/^biz_[A-Za-z0-9]{3,160}$/.test(account);
  if(productionEmbedded)return <section className="embedded" data-production-card-preview="true">
    <p role="status" style={{fontSize:12,margin:'0 0 10px'}}>Payment is not available yet. Do not enter real card details.</p>
    {valid?<div inert="" style={{pointerEvents:'none'}}>
      <PaymentElementPilot accountId={account} estimatedAmountCents={amount}
        environment="production" disabledByParent={true} separateFields={separateFields}/>
    </div>:<p>Merchant payment configuration unavailable.</p>}
  </section>;
  if(productionPreview)return <main>
    <header><span>Shopify × Whop</span><span className="tag">PRODUCTION · DISPLAY ONLY</span></header>
    <section className="checkout">
      <h1>Whop secure card fields</h1>
      <p role="status">Production SDK rendering test only. Do not enter real card details. Payment and Shopify orders are disabled.</p>
      {valid?<PaymentElementPilot accountId={account} estimatedAmountCents={amount}
        environment="production" separateFields={separateFields} disabledByParent={true}
        onProviderState={()=>setStatus('Provider field event received; payment disabled.')}/>:<p>Verified merchant account ID required.</p>}
      <p className="status">{status}</p>
    </section>
  </main>;
  // Isolated display mode; never attach the confirmation-token callback.
  if(officialTilePreview&&valid)return <section className="embedded">
    <OfficialCardTilePreview accountId={account} amount={amount}/>
  </section>;
  if(embedded){
    return <section className="embedded">
      {settlement?.state==='order_created'?<div className="order-success" role="status" aria-live="polite">
        <span className="success-check" aria-hidden="true">✓</span>
        <h2>Thank you! Your order is confirmed.</h2>
        <p>Your payment of USD {(settlement.amountCents/100).toFixed(2)} was successful.</p>
        <p>Order reference: {settlement.orderReference}</p>
        {!productionPayment&&<p className="test-notice">Sandbox test order — no real charge or fulfillment.</p>}
      </div>:valid?<PaymentElementPilot accountId={account}
        environment={productionPayment?'production':'sandbox'}
        estimatedAmountCents={amount}
        verifiedAmountCents={verifiedAmountCents}
        separateFields={separateFields}
        checkoutBuyer={buyerDetails}
        disabledByParent={tokenSubmitted}
        onPaymentPreparation={state=>{
          if(!verifiedIntent||!allowedParentOrigin||window.parent===window)return;
          window.parent.postMessage({kind:'shopify-whop-payment-progress-v1',intent_id:verifiedIntent,state},allowedParentOrigin);
        }}
        onConfirmationToken={verifiedIntent?async token=>{
          if(tokenSubmitted)throw Error('Sandbox payment already submitted');
          submittedIntent.current=verifiedIntent;
          setTokenSubmitted(true);
          window.parent.postMessage({
            kind:'shopify-whop-confirmation-token-v1',
            intent_id:verifiedIntent,confirmation_token:token
          },allowedParentOrigin);
        }:null}
        onProviderState={()=>{}}/>:
        <p role="status">Sandbox merchant configuration unavailable.</p>}
      {!settlement&&(!valid||status)&&<p role="status" className="status">{valid?status:'Payment fields unavailable.'}</p>}
      <p className="foot">Card fields are securely hosted by Whop. Payment submission becomes available only after the Shopify order total is confirmed.</p>
    </section>;
  }
  return <main>
    <header><span>Shopify × Whop</span><span className="tag">SANDBOX · UI TEST</span></header>
    <section className="layout">
      <div className="checkout">
        <h1>Payment</h1>
        <p className="sub">This page tests genuine Whop-hosted card fields, not an image or a mock form.</p>
        {!valid?<div className="account">
          <label htmlFor="account-id">Whop Sandbox business ID</label>
          <div className="row"><input id="account-id" value={entry}
            placeholder="biz_…" onChange={e=>setEntry(e.target.value)}/>
          <button type="button" onClick={()=>setAccount(entry.trim())}>Load secure fields</button></div>
          <p>Enter your Sandbox business ID from the Whop manager. Never enter an API key.</p>
        </div>:
          <div className="provider" key={account}>
            <h2>Credit or debit card</h2>
            <PaymentElementPilot accountId={account}
              estimatedAmountCents={amount}
              separateFields={separateFields}
              onProviderState={e=>setStatus(e.complete?
                'Whop card fields are complete. Charging remains disabled in this UI test.':
                'Whop secure card fields are ready for input.')}/>
          </div>
        }
        <p role="status" className="status">{valid?status:'No Whop account selected yet.'}</p>
        <p className="foot">This is a hosted-field Sandbox compatibility test only. No payment, Shopify order or charge is submitted.</p>
      </div>
      <aside><h2>Order summary</h2><div className="sum"><span>Estimated cart subtotal</span>
        <strong>USD {(amount/100).toFixed(2)}</strong></div>
        <div className="sum"><span>Shipping</span><span>Calculated after address</span></div>
        <div className="sum"><span>Tax</span><span>Calculated after address</span></div>
        <div className="sum total"><b>Payable total</b><b>Not verified</b></div>
        <p className="foot">You may enter Sandbox card details in Whop-hosted fields; there is intentionally no charge action.</p>
      </aside>
    </section>
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);
