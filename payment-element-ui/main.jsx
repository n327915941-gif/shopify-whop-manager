import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {PaymentElementPilot} from './PaymentElementPilot.jsx';
import ExpressCheckout from './ExpressCheckout.jsx';
import WalletTokenFrame from './WalletTokenFrame.jsx';
import {OfficialCardTilePreview,OfficialWalletPreview} from './OfficialCardTilePreview.jsx';
import {inspectBillingAcceptance,managerOrigin} from './billing-acceptance.js';

const params=new URLSearchParams(location.search);
const fromUrl=String(params.get('account')||'');
const starting=/^biz_[A-Za-z0-9]{3,160}$/.test(fromUrl)?fromUrl:'';
const initialAmount=Number(params.get('amount'));
// Explicit standalone Production SDK rendering test; never attach parent payment messaging.
const productionPreview=params.get('production_preview')==='1';
const embedded=!productionPreview&&params.get('embed')==='1';
const productionPayment=embedded&&params.get('production_payment')==='1';
const expressEmbedded=productionPayment&&params.get('express_checkout')==='1';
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
// Dedicated express frame: no card confirmation token path. The Worker/parent
// must first obtain a CAS claim and send it over the existing origin-bound channel.
// The plan is never read from the URL. This mode has no live parent route yet.
function ExpressFrame(){
  const [claimed,setClaimed]=useState(null);
  const [settled,setSettled]=useState(false);
  const active=React.useRef(null);
  const quote=React.useRef(null);
  React.useEffect(()=>{
    if(!allowedParentOrigin||window.parent===window)return;
    const receive=event=>{
      if(event.source!==window.parent||event.origin!==allowedParentOrigin)return;
      const m=event.data;
      if(m?.kind==='shopify-whop-verified-amount-reset-v1'){
        quote.current=null;
        // Never discard a claim and permit a second one in this frame.
        if(active.current){setClaimed(null);setSettled(true);}
        return;
      }
      if(m?.kind==='shopify-whop-verified-amount-v1'&&!active.current&&
        /^ci_[a-f0-9]{56}$/.test(m.intent_id||'')&&Number.isSafeInteger(m.amount_cents)&&
        m.amount_cents>0&&m.payment_locked!==true&&m.wallet_policy?.verified===true){
        const methods=m.wallet_policy.express_methods;
        if(!Array.isArray(methods)||!methods.length||methods.length>2||
          new Set(methods).size!==methods.length||methods.some(v=>v!=='apple_pay'&&v!=='google_pay'))return;
        quote.current={intent_id:m.intent_id,amount_cents:m.amount_cents,express_methods:[...methods].sort()};
        return;
      }
      if(m?.kind!=='shopify-whop-express-claimed-v1'||active.current||!quote.current)return;
      const c=m.session;
      if(c?.ok!==true||c.state!=='express_checkout_claimed'||c.payment_channel!=='whop_express'||
        c.intent_id!==quote.current.intent_id||c.amount_cents!==quote.current.amount_cents||
        c.currency!=='USD'||!/^plan_[A-Za-z0-9]+$/.test(c.plan_id||'')||
        !Array.isArray(c.express_methods)||JSON.stringify([...c.express_methods].sort())!==JSON.stringify(quote.current.express_methods))return;
      let target;
      try{target=new URL(m.return_url);}catch{return;}
      if(target.origin!==allowedParentOrigin||target.username||target.password)return;
      active.current={session:c,returnUrl:target.href};
      setClaimed(active.current);
    };
    window.addEventListener('message',receive);
    window.parent.postMessage({kind:'shopify-whop-express-frame-ready-v1'},allowedParentOrigin);
    return ()=>window.removeEventListener('message',receive);
  },[]);
  if(settled)return <p role="status">Payment requires verification. Do not pay again.</p>;
  if(!claimed)return null;
  return <section className="embedded" data-express-claimed="true">
    <ExpressCheckout session={claimed.session} returnUrl={claimed.returnUrl} onLayout={({height})=>{
      if(active.current)window.parent.postMessage({kind:'shopify-whop-express-layout-v1',intent_id:active.current.session.intent_id,height},allowedParentOrigin);
    }} onUnavailable={()=>{
      if(active.current)window.parent.postMessage({kind:'shopify-whop-express-unavailable-v1',intent_id:active.current.session.intent_id},allowedParentOrigin);
    }} onReceipt={async receipt=>{
      if(!active.current||receipt.intent_id!==active.current.session.intent_id)throw Error('Express intent changed');
      window.parent.postMessage({kind:'shopify-whop-express-receipt-v1',...receipt},allowedParentOrigin);
    }}/>
  </section>;
}
function App(){
  const [buyerDetails,setBuyerDetails]=useState(null);
  const [verifiedAmountCents,setVerifiedAmountCents]=useState(null);
  const [verifiedIntent,setVerifiedIntent]=useState(null);
  const [walletPolicy,setWalletPolicy]=useState(null);
  const [displayPolicy,setDisplayPolicy]=useState(null);
  const [displayPolicyStatus,setDisplayPolicyStatus]=useState('loading');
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
      if(event.data?.kind==='shopify-whop-template-display-v1'&&productionPayment){
        const m=event.data,c=m.configuration;
        const validList=items=>Array.isArray(items)&&items.length<=100&&items.every(v=>typeof v==='string'&&/^[a-z][a-z0-9_]{0,79}$/.test(v));
        const valid=c===null||(c&&typeof c.include_platform_defaults==='boolean'&&validList(c.enabled)&&validList(c.disabled));
        if(m.status==='verified'&&valid){setDisplayPolicy({verified:true,configuration:c});setDisplayPolicyStatus('verified');}
        else{setDisplayPolicy(null);setDisplayPolicyStatus(m.status==='not_configured'?'not_configured':'unavailable');}
        return;
      }
      if(event.data?.kind==='shopify-whop-verified-amount-reset-v1'){
        setVerifiedAmountCents(null);
        setVerifiedIntent(null);
        setWalletPolicy(null);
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
        const policy=event.data.wallet_policy;
        const config=policy?.configuration;
        const validList=items=>Array.isArray(items)&&items.length<=100&&items.every(v=>typeof v==='string'&&/^[a-z][a-z0-9_]{0,79}$/.test(v));
        setWalletPolicy(productionPayment&&policy?.verified===true&&
          (config===null||(config&&typeof config.include_platform_defaults==='boolean'&&validList(config.enabled)&&validList(config.disabled)))?
          {verified:true,configuration:config}:null);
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
  const account=starting;
  const [status,setStatus]=useState('');
  const amount=Number.isSafeInteger(initialAmount)&&initialAmount>=100&&
    initialAmount<=10000000?initialAmount:5699;
  const valid=/^biz_[A-Za-z0-9]{3,160}$/.test(account);
  if(productionPreview&&params.get('wallet_preview')==='1')return <section className="embedded" data-production-wallet-preview="true">
    <p role="status">Production wallet availability preview — payment and orders disabled.</p>
    {valid?<OfficialWalletPreview accountId={account} amount={amount}/>:<p>Verified merchant account ID required.</p>}
  </section>;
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
        preferOfficialMethods={params.get('official_methods')!=='0'}
        walletPolicy={walletPolicy}
        templateDisplayPolicy={displayPolicy}
        verifiedIntent={verifiedIntent}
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
      {productionPayment&&!settlement&&displayPolicyStatus==='unavailable'&&<p role="status">The selected payment template could not be loaded. Additional payment methods may be unavailable.</p>}
      {!settlement&&(!valid||status)&&<p role="status" className="status">{valid?status:'Payment fields unavailable.'}</p>}
      <p className="foot">Card fields are securely hosted by Whop. Payment submission becomes available only after the Shopify order total is confirmed.</p>
    </section>;
  }
  return <main>
    <header><span>Shopify × Whop</span><span className="tag">PRODUCTION · COMPONENT STATUS</span></header>
    <section className="checkout">
      <h1>Whop production payment component</h1>
      <p role="status">Component application loaded. Merchant payment readiness is not verified here.</p>
      <p>Open the linked merchant's production checkout or authenticated manager diagnostics to verify payment fields. This standalone page cannot submit payments or create orders.</p>
    </section>
  </main>;
}
createRoot(document.getElementById('root')).render(expressEmbedded?<WalletTokenFrame accountId={starting} origin={allowedParentOrigin}/>:<App/>);
