import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {PaymentElementPilot} from './PaymentElementPilot.jsx';

const params=new URLSearchParams(location.search);
const fromUrl=String(params.get('account')||'');
const starting=/^biz_[A-Za-z0-9]{3,160}$/.test(fromUrl)?fromUrl:'';
const initialAmount=Number(params.get('amount'));
const embedded=params.get('embed')==='1';
if(embedded)document.body.dataset.embed='true';
// The parent origin is supplied server-side from the bound Shopify store.
// Never accept buyer details from unrelated windows or persist them in a URL.
const allowedParentOrigin=(()=>{
  try{
    const url=new URL(params.get('parent_origin')||'');
    return url.protocol==='https:'&&
      /^[a-z0-9-]+\.myshopify\.com$/i.test(url.hostname)&&
      url.pathname==='/'&&url.search===''&&url.hash===''?
      url.origin:null;
  }catch{return null;}
})();
function App(){
  const [buyerDetails,setBuyerDetails]=useState(null);
  React.useEffect(()=>{
    if(!embedded||!allowedParentOrigin||window.parent===window)return;
    const receive=event=>{
      if(event.origin!==allowedParentOrigin||
         event.source!==window.parent||
         event.data?.kind!=='shopify-whop-buyer-details-v1'||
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
    window.addEventListener('message',receive);
    window.parent.postMessage({kind:'whop-card-details-ready-v1'},allowedParentOrigin);
    return ()=>window.removeEventListener('message',receive);
  },[]);
  const [account,setAccount]=useState(starting);
  const [entry,setEntry]=useState(starting);
  const [status,setStatus]=useState('Initializing Whop hosted payment fields…');
  const amount=Number.isSafeInteger(initialAmount)&&initialAmount>=100&&
    initialAmount<=10000000?initialAmount:5699;
  const valid=/^biz_[A-Za-z0-9]{3,160}$/.test(account);
  if(embedded){
    return <section className="embedded">
      {valid?<PaymentElementPilot accountId={account}
        estimatedAmountCents={amount}
        checkoutBuyer={buyerDetails}
        onProviderState={e=>setStatus(e.complete?
          'Whop card details are complete. Final Shopify total is not yet confirmed.':
          'Secure Whop card fields are ready for input.')}/>:
        <p role="status">Sandbox merchant configuration unavailable.</p>}
      <p role="status" className="status">{valid?status:'Payment fields unavailable.'}</p>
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
