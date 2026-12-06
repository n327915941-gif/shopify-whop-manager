import React,{useRef,useState,useEffect} from 'react';
import {loadWhop} from '@whop/elements';
import {WhopElements,Checkout,ExpressCheckoutElement} from '@whop/elements-react';
import {officialExpressWalletOptions} from './express-wallet-options.js';

const elements=loadWhop();

// Render only after the server has won the shared checkout claim.
// A completion is a receipt hint, not proof of payment or order creation.
// Host must bind the claim and return URL to the active signed buyer intent.
export default function ExpressCheckout({session,returnUrl,onReceipt,onUnavailable,onLayout}){
  const sent=useRef(false);
  const surface=useRef(null);
  const [painted,setPainted]=useState(false);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState(false);
  const wallets=officialExpressWalletOptions(session?.express_methods);
  const ready=wallets!==null&&session?.ok===true&&session.state==='express_checkout_claimed'&&
    session.payment_channel==='whop_express'&&/^ci_[a-f0-9]{56}$/.test(session.intent_id||'')&&
    /^plan_[A-Za-z0-9]+$/.test(session.plan_id||'')&&session.currency==='USD'&&
    Number.isSafeInteger(session.amount_cents)&&session.amount_cents>0&&
    typeof onReceipt==='function';
  useEffect(()=>{
    if(!ready||!painted||!surface.current||typeof onLayout!=='function')return;
    const node=surface.current;
    let last=-1;
    const report=()=>{
      const height=Math.ceil(node.getBoundingClientRect().height);
      if(!Number.isFinite(height)||height<0||height>2000||height===last)return;
      last=height;onLayout({height});
    };
    const observer=new ResizeObserver(report);
    observer.observe(node);
    const frame=requestAnimationFrame(report);
    return ()=>{observer.disconnect();cancelAnimationFrame(frame);};
  },[ready,painted,onLayout]);
  let target;
  try{target=new URL(returnUrl);}catch{return null;}
  if(!ready||target.protocol!=='https:'||target.username||target.password)return null;
  const unavailable=()=>{
    if(sent.current)return;
    sent.current=true;setError(true);
    if(typeof onUnavailable==='function')onUnavailable();
  };
  const complete=async result=>{
    if(sent.current||result?.result!=='payment'||!/^pay_[A-Za-z0-9]{1,100}$/.test(result.paymentId||''))return;
    sent.current=true;setPending(true);
    try{await onReceipt({intent_id:session.intent_id,payment_id:result.paymentId});}
    catch{setError(true);}
    finally{setPending(false);}
  };
  return <div aria-live="polite">
    {sent.current?(pending?'Confirming payment…':error?'Payment requires verification. Do not pay again.':'Payment received for verification.'):
      <WhopElements elements={elements} environment="production">
        <Checkout plan={session.plan_id} returnUrl={target.href} onComplete={complete} fallback={null}>
          <div ref={surface}><ExpressCheckoutElement wallets={wallets} layout="horizontal" onReady={()=>setPainted(true)} onError={unavailable}/></div>
        </Checkout>
      </WhopElements>}
  </div>;
}
