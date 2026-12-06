// Isolated, display-only official card tile. No confirmation or charge path.
// Keep the already verified CardElement checkout intact until browser acceptance.
import React,{useState} from 'react';
import {WhopElements,Payments,PaymentElement,BrandingElement} from '@whop/elements-react';
import {loadWhop} from '@whop/elements';
const elements=loadWhop();
const appearance={classes:{
  'whop-PaymentMethods':{borderRadius:'12px'},
  'whop-PaymentMethodRowSelected':{backgroundColor:'#f2f3fc'},
  'whop-PaymentMethodDetail':{backgroundColor:'#f3f3f3'},
  'whop-PaymentMethodLabel':{fontSize:'14px'},
  'whop-CardNumberField':{borderRadius:'12px'},
  'whop-CardExpiryField':{borderRadius:'12px'},
  'whop-CardCvcField':{borderRadius:'12px'}
}};
export function OfficialCardTilePreview({accountId,amount}){
  const [state,setState]=useState('loading');
  if(!/^biz_[A-Za-z0-9]+$/.test(accountId||'')||
     !Number.isSafeInteger(amount)||amount<100)return null;
  return <div data-official-card-tile-state={state} className="official-card-tile">
    <WhopElements elements={elements} environment="sandbox">
      <Payments accountId={accountId} currency="usd" amount={amount}
        paymentMethodConfiguration={{enabled:['card'],include_platform_defaults:false}}
        appearance={appearance}>
        <PaymentElement layout="accordion" order={['card']} autoSelect={true}
          wallets={{applePay:'never',googlePay:'never',payPal:'never'}}
          fields={{billingDetails:'never',phone:'never'}}
          onReady={()=>setState('ready')} onError={()=>setState('error')}/>
        <BrandingElement/>
      </Payments>
    </WhopElements>
    <button type="button" className="pay" disabled>Pay now</button>
    <p className="status">Official card artwork preview — no payment will be submitted.</p>
  </div>;
}

// Production wallet rendering QA only. Let Whop decide device and merchant
// availability. No checkout session, confirmation token, or charge callback.
export function OfficialWalletPreview({accountId,amount}){
  const [state,setState]=useState('loading');
  if(!/^biz_[A-Za-z0-9]+$/.test(accountId||'')||
     !Number.isSafeInteger(amount)||amount<100)return null;
  return <div data-official-wallet-preview-state={state} className="official-card-tile">
    <div inert="" style={{pointerEvents:'none'}}>
      <WhopElements elements={elements} environment="production">
        <Payments accountId={accountId} currency="usd" amount={amount} appearance={appearance}>
          <PaymentElement layout="accordion" fields={{billingDetails:'never',phone:'never'}}
            onReady={()=>setState('ready')} onError={()=>setState('error')}/>
          <BrandingElement/>
        </Payments>
      </WhopElements>
    </div>
    <button type="button" className="pay" disabled>Pay now</button>
    <p role="status">Whop payment method display only. No payment will be submitted.</p>
  </div>;
}
