import React,{useEffect,useRef,useState} from 'react';
import {WhopElements,useWhop} from '@whop/elements-react';
import {loadWhop} from '@whop/elements';
import {prepareWalletTokenRequest} from './wallet-token-request.js';
import {prepareRegionalWalletRequest} from './regional-wallet-request.js';
import {walletCandidateForm} from './regional-wallet-form.js';
const elements=loadWhop();
function artFor(request,type){
  const art=request.art?.[type]?.button?.light;
  if(typeof art?.image!=='string'||typeof art.color!=='string')return null;
  if(!/^(https:\/\/|data:image\/(?:svg\+xml|png|webp)(?:;[a-z0-9=._+-]+)*,)/i.test(art.image))return null;
  return art;
}
function Buttons({accountId,origin,quote,liveQuote}){
  const whop=useWhop();
  const [request,setRequest]=useState(null);
  const [loaded,setLoaded]=useState({});
  const [busy,setBusy]=useState(false);
  const active=useRef(null);
  const attempt=useRef(false);
  const isCurrent=()=>liveQuote.current===quote;
  const send=(kind,data={})=>{
    if(isCurrent())window.parent.postMessage({kind,revision:quote.revision,intent_id:quote.intent_id,...data},origin);
  };
  useEffect(()=>{
    let alive=true,resource=null;
    if(typeof whop?.payments?.paymentRequest?.create!=='function'){
      send('shopify-whop-wallet-diagnostic-v1',{code:'SDK_NOT_READY'});return;
    }
    // Read-only capability diagnostics: no wallet account information or buyer data.
    const policy=document.permissionsPolicy||document.featurePolicy;
    let paymentPermission='unknown';
    try{if(typeof policy?.allowsFeature==='function')paymentPermission=policy.allowsFeature('payment')?'allowed':'blocked';}catch{}
    send('shopify-whop-wallet-diagnostic-v1',{code:'WALLET_CONTEXT',context:{
      secure:window.isSecureContext===true,embedded:window.parent!==window,
      payment_permission:paymentPermission,payment_request:typeof window.PaymentRequest==='function',
      apple_pay_session:typeof window.ApplePaySession!=='undefined'
    }});
    send('shopify-whop-wallet-diagnostic-v1',{code:'SDK_READY'});
    const pending=new Map();let serial=0;
    const quoteRegion=(region,signal)=>new Promise((resolve,reject)=>{
      if(!alive||!isCurrent()||signal.aborted){reject(Error('WALLET_QUOTE_REVOKED'));return;}
      const request_id=++serial;
      const finish=(ok,value)=>{
        pending.delete(request_id);signal.removeEventListener('abort',abort);
        if(ok)resolve(value);else reject(Error('WALLET_REGION_UNAVAILABLE'));
      };
      const abort=()=>finish(false);
      pending.set(request_id,finish);signal.addEventListener('abort',abort,{once:true});
      send('shopify-whop-wallet-region-request-v1',{request_id,region});
    });
    const receive=e=>{
      const m=e.data;
      if(e.source!==window.parent||e.origin!==origin||!isCurrent()||
         m?.kind!=='shopify-whop-wallet-region-result-v1'||m.revision!==quote.revision)return;
      pending.get(m.request_id)?.(m.ok===true,m.quote);
    };
    if(quote.regional)window.addEventListener('message',receive);
    const create=o=>whop.payments.paymentRequest.create(o);
    const task=quote.regional?
      prepareRegionalWalletRequest({create,accountId,initialAmount:quote.amount_cents,methods:quote.methods,quoteRegion}):
      prepareWalletTokenRequest({create,accountId,amountCents:quote.amount_cents,intentId:quote.intent_id,methods:quote.methods});
    task.then(x=>{
        resource=x;if(!alive||!isCurrent()){x.invalidate();return;}
        active.current=x;setRequest(x);
        send('shopify-whop-wallet-diagnostic-v1',{code:x.available.length?'WALLETS_AVAILABLE':'NO_DEVICE_WALLETS',available:x.available.filter(t=>t==='apple_pay'||t==='google_pay'),art_available:x.available.filter(t=>Boolean(artFor(x,t)))});
      }).catch(error=>{if(alive){
        const code=error?.message==='WALLET_SHIPPING_CALLBACKS_UNAVAILABLE'?'SHIPPING_CALLBACKS_UNAVAILABLE':error?.message==='WALLET_REGIONAL_OPTIONS_INVALID'||error?.message==='WALLET_QUOTE_INVALID'?'WALLET_OPTIONS_INVALID':'SDK_INITIALIZATION_FAILED';
        send('shopify-whop-wallet-diagnostic-v1',{code});send('shopify-whop-wallet-layout-v1',{height:0});
      }});
    return ()=>{alive=false;resource?.invalidate();active.current=null;
      window.removeEventListener('message',receive);for(const finish of pending.values())finish(false);};
  },[whop,accountId,quote]);
  const methods=request?.available.filter(type=>artFor(request,type))||[];
  const visible=methods.filter(type=>loaded[type]===true);
  useEffect(()=>{send('shopify-whop-wallet-layout-v1',{height:visible.length?48:0});},[visible.join(',')]);
  const open=async type=>{
    if(attempt.current||busy||!isCurrent()||!active.current||!visible.includes(type))return;
    attempt.current=true;
    const current=active.current;
    let handedOff=false;
    setBusy(true);
    const reportLaunch=(code,extra={})=>send('shopify-whop-wallet-diagnostic-v1',{code,method:type,...extra});
    reportLaunch('WALLET_LAUNCH_STARTED',{activation:navigator.userActivation?.isActive===true});
    const timer=setTimeout(()=>{if(!handedOff&&active.current===current)reportLaunch('WALLET_LAUNCH_PENDING');},8000);
    try{
      // show() is reached within the original click stack. No provider charge here.
      if(quote.regional){
        const candidate=await current.collect(type);
        const form=walletCandidateForm(candidate);
        if(isCurrent()&&active.current===current){
          handedOff=true;
          send('shopify-whop-wallet-final-candidate-v1',{form,confirmation_token:candidate.confirmation_token});
        }
      }else{
        const token=await current.tokenize(type,quote.email);
        if(isCurrent()&&active.current===current){handedOff=true;send('shopify-whop-confirmation-token-v1',token);}
      }
    }catch(error){
      // Never emit raw provider error strings, tokens, addresses or payer data.
      const name=String(error?.name||''),message=String(error?.message||'');
      const reason=['AbortError','NotAllowedError','NotSupportedError','SecurityError','InvalidStateError','TypeError'].includes(name)?name:
        ['WALLET_NOT_AVAILABLE','WALLET_CANDIDATE_UNVERIFIED','WALLET_FINAL_ADDRESS_CHANGED','WALLET_TOKEN_INVALID_OR_STALE'].includes(message)?message:'SDK_REJECTED';
      reportLaunch(reason==='AbortError'?'WALLET_LAUNCH_CANCELLED':'WALLET_LAUNCH_FAILED',{reason});
    }
    // Cancellation permits retry; a handed-off token stays locked until the parent revokes this quote.
    finally{clearTimeout(timer);if(!handedOff){attempt.current=false;setBusy(false);}else reportLaunch('WALLET_TOKEN_HANDED_OFF');}
  };
  return <div style={{display:'flex',gap:10,width:'100%',height:visible.length?48:0,overflow:'hidden'}}>
    {methods.map(type=>{const art=artFor(request,type);return <button key={type} type="button"
      aria-label={type==='apple_pay'?'Apple Pay':'Google Pay'} disabled={busy||!loaded[type]}
      onClick={()=>void open(type)} style={{display:loaded[type]?'flex':'none',flex:'1 1 0',minWidth:0,
        alignItems:'center',justifyContent:'center',height:48,border:0,borderRadius:6,backgroundColor:art.color,cursor:'pointer',overflow:'hidden'}}>
      <img src={art.image} alt="" onLoad={()=>setLoaded(old=>({...old,[type]:true}))}
        onError={()=>{setLoaded(old=>({...old,[type]:false}));send('shopify-whop-wallet-diagnostic-v1',{code:'WALLET_ART_FAILED',method:type});}} style={{width:'auto',height:30,maxWidth:'45%',objectFit:'contain',transform:'scale(2)',transformOrigin:'center',pointerEvents:'none'}}/>
    </button>})}
  </div>;
}
export default function WalletTokenFrame({accountId,origin}){
  const [quote,setQuote]=useState(null);
  const liveQuote=useRef(null);
  useEffect(()=>{
    if(!origin||window.parent===window)return;
    const receive=e=>{
      if(e.source!==window.parent||e.origin!==origin)return;
      const m=e.data;
      // Revoke synchronously before React renders or runs passive cleanup.
      if(m?.kind==='shopify-whop-verified-amount-reset-v1'){
        const revoked=liveQuote.current;
        liveQuote.current=null;setQuote(null);
        window.parent.postMessage({kind:'shopify-whop-wallet-reset-ack-v1',
          revision:revoked?.revision??null,intent_id:revoked?.intent_id??null},origin);
        return;
      }
      const regional=m?.kind==='shopify-whop-wallet-bootstrap-v1';
      if((!regional&&m?.kind!=='shopify-whop-wallet-quote-v1')||
        (!regional&&!/^ci_[a-f0-9]{56}$/.test(m.intent_id||''))||
        (regional&&(m.account_id!==accountId||m.intent_id!=null))||
        !Number.isSafeInteger(m.revision)||!Number.isSafeInteger(m.amount_cents)||m.amount_cents<1||
        !Array.isArray(m.methods)||!m.methods.length||m.methods.some(t=>t!=='apple_pay'&&t!=='google_pay')||
        (!regional&&(typeof m.email!=='string'||!m.email.includes('@'))))return;
      const methods=m.methods.filter(t=>t==='google_pay');
      if(!methods.length){liveQuote.current=null;setQuote(null);return;}
      const next={...m,methods,regional};
      liveQuote.current=next;
      setQuote(next);
    };
    window.addEventListener('message',receive);
    window.parent.postMessage({kind:'shopify-whop-wallet-frame-ready-v1'},origin);
    return ()=>{liveQuote.current=null;window.removeEventListener('message',receive);};
  },[origin,accountId]);
  if(!quote)return null;
  return <WhopElements elements={elements} environment="production">
    <Buttons key={quote.revision} accountId={accountId} origin={origin} quote={quote} liveQuote={liveQuote}/>
  </WhopElements>;
}
