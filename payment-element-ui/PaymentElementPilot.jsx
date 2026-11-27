// Experimental isolated Whop PaymentElement pilot. NOT used by the live
// checkout until sandbox provider integration and server confirmation pass.
// All card inputs are Whop-hosted; this application must never read PAN/CVC.
import React from 'react';
import {WhopElements,Payments,PaymentElement,BrandingElement}
  from '@whop/elements-react';
import {loadWhop} from '@whop/elements';

const elements=loadWhop();
export function PaymentElementPilot({
  accountId,estimatedAmountCents,verifiedAmountCents=null,
  onProviderState=()=>{}
}){
  const amount=Number.isSafeInteger(verifiedAmountCents)&&
    verifiedAmountCents>0?verifiedAmountCents:
    estimatedAmountCents;
  if(!/^biz_[A-Za-z0-9]+$/.test(String(accountId||''))||
     !Number.isSafeInteger(amount)||amount<=0)
    return <p role="status">Payment methods are unavailable.</p>;
  const finalVerified=verifiedAmountCents===amount;
  return (
    <WhopElements elements={elements} environment="sandbox">
      <Payments accountId={accountId} currency="usd" amount={amount}>
        <PaymentElement onChange={(event)=>onProviderState({
          complete:event?.complete===true,
          payable:finalVerified
        })}/>
        <BrandingElement/>
      </Payments>
      {!finalVerified&&<p role="status">
        Shipping and tax are being calculated. Card details are securely
        collected by Whop; payment confirmation is disabled until the
        final Shopify total is verified.
      </p>}
    </WhopElements>
  );
}
