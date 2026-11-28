// Shared Whop-hosted card fields. Current deployed callers remain Sandbox-only. Card numbers and CVC never enter app JS.
// A submission is disabled unless the Shopify server has authenticated
// the exact final amount and supplied a protected confirmation callback.
import React,{useState} from 'react';
import {WhopElements,Payments,CardElement,
  BrandingElement,usePayments,CardFields,CardNumberElement,CardExpiryElement,CardCvcElement} from '@whop/elements-react';
import {loadWhop} from '@whop/elements';

const elements=loadWhop();
const referenceAppearance={
  theme:{appearance:'light',accentColor:'blue',grayColor:'gray'},
  variables:{'--radius':'12px'},
  classes:{
    'whop-CardFieldInput':{backgroundColor:'#ffffff',borderColor:'#d9d9d9',borderRadius:'12px',minHeight:'48px',boxShadow:'none'},
    'whop-CardFieldInputFocused':{borderColor:'#005bd3'},
    'whop-CardField':{fontSize:'14px'}
  }
};
class CardRenderBoundary extends React.Component{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){
    if(this.state.failed)return <p role="alert">Whop secure card fields could not be loaded. Reload the page or check the merchant payment configuration.</p>;
    return this.props.children;
  }
}
function Fields({onProviderState,onConfirmationToken,finalVerified,amount,checkoutBuyer,disabledByParent=false,separateFields=false,onPaymentPreparation=()=>{}}){
  const payments=usePayments();
  const [complete,setComplete]=useState(false);
  const submitLock=React.useRef(false);
  const currentGate=React.useRef(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [cardReady,setCardReady]=useState(false);
  const [cardLoadSlow,setCardLoadSlow]=useState(false);
  React.useEffect(()=>{
    if(separateFields||cardReady)return;
    const timer=setTimeout(()=>setCardLoadSlow(true),12000);
    return ()=>clearTimeout(timer);
  },[separateFields,cardReady]);
  // Whop's CardElement owns PAN/CVC; buyer identity is reused from the
  // upper Shopify form rather than asking for it inside the payment panel.
  const buyerReady=!!checkoutBuyer&&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(checkoutBuyer.email||'')&&
    !!checkoutBuyer.name?.trim()&&
    !!checkoutBuyer.billingAddress?.line1&&
    !!checkoutBuyer.billingAddress?.city&&
    !!checkoutBuyer.billingAddress?.state&&
    !!checkoutBuyer.billingAddress?.postalCode;
  const payEnabled=finalVerified&&buyerReady&&complete&&!!payments&&
    typeof onConfirmationToken==='function'&&!busy&&!disabledByParent;
  currentGate.current={payEnabled,amount,onConfirmationToken,checkoutBuyer};
  async function submit(){
    if(submitLock.current||busy||disabledByParent)return;
    if(!buyerReady){setError('Complete your contact and billing address details.');return;}
    if(!finalVerified||typeof onConfirmationToken!=='function'){setError('Waiting for the final order total to be verified.');return;}
    if(!payments||!complete){setError('Complete your secure card details.');return;}
    if(!payEnabled)return;
    const snapshot=currentGate.current;
    submitLock.current=true;
    setBusy(true);setError('');
    onPaymentPreparation('preparing');
    try{
      const address=checkoutBuyer.billingAddress;
      // SDK 1.9.0 expects billingDetails and snake_case postal_code.
      // CardElement does not collect identity. Reuse the Shopify buyer form.
      const result=await payments.createConfirmationToken({
        billingDetails:{email:checkoutBuyer.email,name:checkoutBuyer.name,
          ...(checkoutBuyer.phone?{phone:checkoutBuyer.phone}:{}),
          address:{country:address.country||'US',line1:address.line1,
            ...(address.line2?{line2:address.line2}:{}),
            city:address.city,state:address.state,postal_code:address.postalCode}}
      });
      const token=String(result?.confirmationToken||'');
      if(!/^ctok_[A-Za-z0-9]{1,160}$/.test(token))
        throw Error('Whop could not confirm this payment method.');
      // Token is passed directly to a caller, never written to logs or DOM.
      if(!currentGate.current?.payEnabled&&currentGate.current?.amount!==snapshot.amount)throw Error('Order total changed');
      if(currentGate.current?.onConfirmationToken!==snapshot.onConfirmationToken||currentGate.current?.checkoutBuyer!==snapshot.checkoutBuyer)throw Error('Checkout changed');
      await onConfirmationToken(token,checkoutBuyer);
    }catch(error){
      const code=String(error?.code||'');
      // Only safe machine-readable error codes; never print payment token or card data.
      const suffix=/^[a-z_]{3,70}$/i.test(code)?' ('+code+')':'';
      setError('Unable to confirm this payment method'+suffix+'. No automatic retry.');
    }finally{submitLock.current=false;setBusy(false);onPaymentPreparation('preparation_finished');}
  }
  return <>
    <div className="card-panel" data-card-layout={separateFields?'separate':'combined'} data-card-complete={complete?'true':'false'}>
    {separateFields?<CardFields onChange={event=>{
      const valid=event?.complete===true;
      setComplete(valid);setError('');
      onProviderState({complete:valid,payable:finalVerified});
    }}>
      <div className="official-card-number"><CardNumberElement/></div>
      <div className="official-card-split"><CardExpiryElement/><CardCvcElement/></div>
    </CardFields>:<CardElement onReady={()=>{setCardReady(true);setCardLoadSlow(false);onProviderState({complete:false,payable:false});}} onError={()=>setError('Secure card fields are unavailable. Please reload the page.')} onChange={event=>{
      const valid=event?.complete===true;
      setComplete(valid);
      setError('');
      onProviderState({complete:valid,payable:finalVerified});
    }}/>}

    <BrandingElement/>
    </div>
    {!separateFields&&!cardReady&&cardLoadSlow&&!error&&<p role="status">Whop card fields have not reported ready. Check the linked merchant's card payment method or reload. No payment has been attempted.</p>}
    <button className="pay" type="button" disabled={!payEnabled}
      onClick={()=>void submit()}>
      {busy?'Processing payment…':disabledByParent?'Payment unavailable':'Pay now'}
    </button>
    {error&&<p role="alert">{error}</p>}
  </>;
}
export function PaymentElementPilot({
  accountId,estimatedAmountCents,verifiedAmountCents=null,environment='sandbox',
  checkoutBuyer=null,disabledByParent=false,
  onProviderState=()=>{},onConfirmationToken=null,separateFields=false,onPaymentPreparation=()=>{}
}){
  const amount=Number.isSafeInteger(verifiedAmountCents)&&
    verifiedAmountCents>0?verifiedAmountCents:estimatedAmountCents;
  if(!['sandbox','production'].includes(environment)||!/^biz_[A-Za-z0-9]+$/.test(String(accountId||''))||
     !Number.isSafeInteger(amount)||amount<=0)
    return <p role="status">Payment methods are unavailable.</p>;
  // Production token submission is deliberately not connected to any public route.
  const finalVerified=verifiedAmountCents===amount&&typeof onConfirmationToken==='function';
  return <CardRenderBoundary key={environment+':'+accountId+':'+amount}><WhopElements elements={elements} environment={environment}>
    <Payments key={environment+':'+accountId+':'+amount} accountId={accountId}
      currency="usd" amount={amount} appearance={referenceAppearance}>
      <Fields finalVerified={finalVerified} amount={amount} separateFields={separateFields}
        checkoutBuyer={checkoutBuyer} disabledByParent={disabledByParent}
        onProviderState={onProviderState} onPaymentPreparation={onPaymentPreparation}
        onConfirmationToken={onConfirmationToken}/>
    </Payments>

  </WhopElements></CardRenderBoundary>
}
