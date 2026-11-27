import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {PaymentElementPilot} from './PaymentElementPilot.jsx';

const params=new URLSearchParams(location.search);
const fromUrl=String(params.get('account')||'');
const starting=/^biz_[A-Za-z0-9]{3,160}$/.test(fromUrl)?fromUrl:'';
const initialAmount=Number(params.get('amount'));
const embedded=params.get('embed')==='1';
if(embedded)document.body.dataset.embed='true';
function App(){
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
        <button className="pay" type="button" disabled>Pay now — disabled until verified Shopify total and server confirmation</button>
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
