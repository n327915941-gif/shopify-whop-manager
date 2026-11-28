// Progressive enhancement of existing legacy manager and dashboard, preserving all API functions.
const EXTRA_CSS=String.raw`<style id="v27-style">
:root{color-scheme:light}
body{background:#f5f7fb}
main{max-width:1160px!important;margin:24px auto!important}
#v27top{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:16px 20px;border:1px solid #dce3ed;border-radius:14px;background:#fff;box-shadow:0 4px 18px #0a224610}
#v27top h2{margin:0;font-size:19px}
#v27top p{margin:4px 0 0;color:#667085;font-size:13px}
#v27links{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
#v27links a{display:inline-block;padding:9px 13px;border:1px solid #d6deea;border-radius:8px;color:#334155;text-decoration:none;font-size:13px;font-weight:600}
#v27links a[aria-current="page"]{background:#1e4774;color:white;border-color:#1e4774}
#v27pill{font-size:12px;color:#667085}
#v27logout{display:none;background:white;border:1px solid #cbd5e1;color:#334155;font-size:13px}
#v27secrets{border:1px solid #dce3ed;background:#fff;border-radius:12px}
#v27secrets .v27row{display:flex;gap:10px;align-items:end;flex-wrap:wrap;margin:12px 0}
#v27secrets label{display:grid;gap:5px;font-size:13px;font-weight:600;flex:1;min-width:150px}
#v27secrets input,#v27secrets select{width:100%;padding:11px 10px;background:white;color:#172333}
#v27secrets small{display:block;margin:8px 0}
#v27secrets button{font-size:13px}
#v27keyvalue{max-width:100%}
#v108AccountRegistry .v110columns{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:16px 0}
#v108AccountRegistry .v110column{min-width:0;border:1px solid #dce5ef;background:#f8fafc;border-radius:12px;padding:12px}
#v108AccountRegistry .v110column h3{font-size:15px;margin:0 0 10px}
#v108AccountRegistry .v110stack{display:grid;gap:10px}
#v108AccountRegistry .v110column article{min-width:0;overflow-wrap:anywhere}
#v108AccountRegistry .v110binding{display:grid;gap:8px;font-size:12px}
#v108AccountRegistry .v110binding label{display:grid;gap:6px;font-size:12px;font-weight:650}
#v108AccountRegistry .v110binding select{width:100%;min-width:0;max-width:100%;padding:10px;border-radius:8px;border:1px solid #ccd6e2;background:#fff}
#v108AccountRegistry .v110binding button{width:100%;margin-top:3px}
#v108AccountRegistry .v110muted{color:#64748b;font-size:12px;line-height:1.5}
@media(max-width:1050px){#v108AccountRegistry .v110columns{grid-template-columns:repeat(2,minmax(0,1fr))}#v108AccountRegistry .v110column:last-child{grid-column:1/-1}}
@media(max-width:650px){#v108AccountRegistry .v110columns{grid-template-columns:minmax(0,1fr)}#v108AccountRegistry .v110column:last-child{grid-column:auto}}

#v108AccountRegistry details{margin-top:16px;border:1px solid #e0e6ee;border-radius:10px;padding:16px}
#v108AccountRegistry details summary{list-style-position:inside}
#v108AccountRegistry .v27row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;gap:16px;margin:16px 0}
#v108AccountRegistry .v27row label{display:flex;flex-direction:column;align-items:stretch;min-width:0;width:100%;gap:7px;font-size:13px;font-weight:600;line-height:1.45;overflow-wrap:anywhere}
#v108AccountRegistry .v27row input,
#v108AccountRegistry .v27row select{display:block;width:100%;min-width:0;max-width:100%;box-sizing:border-box;height:43px;margin:0;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#172333;font:inherit;font-weight:400}
#v108AccountRegistry .v27row input:focus,
#v108AccountRegistry .v27row select:focus{outline:2px solid #3778b5;outline-offset:1px}
#v108AccountRegistry #v108Inputs [hidden]{display:none!important}
#v108AccountRegistry #v108Inputs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
#v108AccountRegistry #v108Inputs label{min-width:0!important}
#v108AccountRegistry #v108Add{margin-top:8px}
@media(max-width:700px){#v108AccountRegistry .v27row,#v108AccountRegistry #v108Inputs{grid-template-columns:minmax(0,1fr)}}

#v27secrets [data-sensitive]{font-variant-numeric:tabular-nums}
#v28associations{border:1px solid #dce3ed;background:#fff;border-radius:12px;padding:14px;margin:12px 0}
#v28associations .v28bindingRow{display:grid;grid-template-columns:minmax(200px,1fr) minmax(130px,1fr) auto;gap:10px;align-items:center}
#v28associations .v28bindingRow div{min-width:0;overflow-wrap:anywhere}
#v28associations select{min-width:0;width:100%;padding:10px}
@media(max-width:720px){#v28associations .v28bindingRow{grid-template-columns:1fr}}
#v27modebadge{display:inline-block;margin-top:12px;padding:5px 10px;background:#eaf2fc;color:#194c83;border-radius:16px;font-size:12px}
body[data-v27-mode="simple"] #accounts>section{display:none!important}
body[data-v27-mode="simple"] #accounts>h2{font-size:17px}
body[data-v27-mode="simple"] #accounts>section#v27secrets{display:block!important}
body[data-v27-mode="simple"] #accounts>section#v100sandboxLab{display:block!important}
body[data-v27-mode="simple"] #accounts>section#v108AccountRegistry{display:block!important}
body[data-v27-mode="simple"] #accounts #batchOut,
body[data-v27-mode="simple"] #accounts #visualResults+details{display:none!important}
body[data-v27-mode="simple"] #accounts pre{display:none!important}
body[data-v27-mode="simple"] #accounts #stores article button,
body[data-v27-mode="simple"] #accounts #whops article button{display:none}
body[data-v27-mode="simple"] #accounts #stores article button:first-of-type,
body[data-v27-mode="simple"] #accounts #whops article button:first-of-type{display:inline-block}
body[data-v27-logged-in="true"] #v27logout{display:inline-block}
body[data-v27-logged-in="true"] #v27pill{color:#12805c}
body[data-v27-logged-in="true"] #v27-auth-section{display:none!important}
body[data-v27-logged-in="false"] #v27-auth-section{display:block}
body[data-v27-mode="simple"] #accounts>p>small{font-size:12px}
@media(max-width:640px){#v27top{padding:14px}main{padding:12px!important}#v27links{width:100%}#v27links a{flex:1;text-align:center}}

/* Management view stays concise; full diagnostics live in /manager only. */
body[data-v27-mode="simple"] #v100sandboxLab,
body[data-v27-mode="simple"] #accounts > section:not(#v109credentialWorkspace):not(#productionReleasePanel):not(#paymentAttemptHistory),
body[data-v27-mode="simple"] #accounts > h2,
body[data-v27-mode="simple"] #accounts > p,
body[data-v27-mode="simple"] #accounts > #summary,
body[data-v27-mode="simple"] #accounts > #links,
body[data-v27-mode="simple"] #accounts > #batch,
body[data-v27-mode="simple"] #accounts > #batchOut,
body[data-v27-mode="simple"] #accounts > #visualResults,
body[data-v27-mode="simple"] #accounts > #stores,
body[data-v27-mode="simple"] #accounts > #whops{display:none!important}
/* Explicit exception to legacy simple-mode section hiding. */
body[data-v27-mode="simple"] #accounts>section#productionReleasePanel{display:block!important}
#productionReleasePanel input[type="checkbox"]{width:auto!important;min-width:18px;flex:0 0 auto;accent-color:#1e4774}
#productionReleasePanel input[type="text"]{box-sizing:border-box;width:100%;max-width:560px}

/* Professional diagnostics: concise, grouped, responsive; keep all DOM IDs. */
body[data-v27-mode="professional"] main > h1,
body[data-v27-mode="professional"] main > p,
body[data-v27-mode="professional"] main > small{display:none!important}
body[data-v27-mode="professional"] #accounts>h2:first-child{margin:0 0 8px;font-size:18px}
body[data-v27-mode="professional"] #accounts>section.v125-diagnostic-zone{margin-top:12px;padding:14px;background:#f8fafc}
.v125-diagnostic-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:14px}
.v125-tool-card{min-width:0;border:1px solid #dbe5f1;border-radius:12px;background:#fff;padding:14px;display:flex;align-content:start;align-items:center;flex-wrap:wrap;gap:9px}
.v125-tool-card h2{flex:1 0 100%;font-size:15px;margin:0!important}
.v125-tool-card p{flex:1 0 100%;font-size:12px;color:#53647a;line-height:1.55;margin:0!important}
.v125-tool-card select{max-width:100%;min-width:130px}
.v125-tool-card button{font-size:12px!important;padding:9px 12px!important;min-height:36px}
.v125-tool-card textarea,.v125-tool-card input{min-width:0;max-width:100%;width:100%;font-size:13px}
.v125-tool-card pre,.v125-tool-card [role="status"]{flex:1 0 100%;margin:0;max-height:360px;overflow:auto}
.v125-help{font-size:12px;line-height:1.5;color:#334155;border:1px solid #dbe5f1;border-radius:8px;background:#f8fbff;padding:8px 10px;margin:8px 0}
.v125-help summary{cursor:pointer;font-weight:650;color:#20537c;list-style:revert}
.v125-help p{margin:7px 0 0;line-height:1.6}
.v125-help code{font-size:12px;overflow-wrap:anywhere}
.v125-help a{color:#155a91;text-decoration:underline}
#v100sandboxLab button,#v100sandboxLab input,#v100sandboxLab select{max-width:100%}
#v100sandboxLab button{margin:3px 5px 3px 0;font-size:13px}
#v100sandboxLab .v125-sandbox-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
#v100sandboxLab .v125-sandbox-actions button{margin:0;flex:0 1 auto}
#v100sandboxLab #v100payment,#v100sandboxLab #v118intent{width:min(100%,420px)}
#v100sandboxLab #v100result{max-height:280px;overflow:auto}
@media(max-width:850px){.v125-diagnostic-grid{grid-template-columns:1fr}.v125-tool-card{padding:12px}#v100sandboxLab .v125-sandbox-actions button{flex:1 1 160px}}

/* v130: page-wide professional workspace, keeping all existing actions */
body[data-v27-mode="professional"]{--pro-border:#dce5f0;--pro-ink:#162c43;--pro-muted:#66788c}
body[data-v27-mode="professional"] main{max-width:1400px!important;padding:0 18px!important}
body[data-v27-mode="professional"] #v27top{position:relative;z-index:2;margin-bottom:12px}
body[data-v27-mode="professional"] #v125quickNav{position:sticky;top:0;z-index:15;background:#f5f7fbeb;backdrop-filter:blur(8px);padding:10px 4px;border-bottom:1px solid var(--pro-border)}
body[data-v27-mode="professional"] #accounts{display:grid;gap:18px;min-width:0}
body[data-v27-mode="professional"] #accounts[hidden]{display:none!important}
body[data-v27-mode="professional"] #accounts>.v130-section,
body[data-v27-mode="professional"] #accounts>.v125-diagnostic-zone,
body[data-v27-mode="professional"] #accounts>#v100sandboxLab,
body[data-v27-mode="professional"] #accounts>#v109credentialWorkspace{min-width:0;margin:0!important;padding:20px!important;border:1px solid var(--pro-border);border-radius:14px;background:#fff;box-shadow:0 2px 12px #1a416308}
body[data-v27-mode="professional"] #accounts>.v130-section>h2{font-size:19px;margin:0 0 14px}
body[data-v27-mode="professional"] #accounts .v130-overview-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
body[data-v27-mode="professional"] #accounts .v130-metric{border:1px solid var(--pro-border);border-radius:10px;padding:12px;background:#f7faff;overflow-wrap:anywhere}
body[data-v27-mode="professional"] #accounts .v130-metric strong{display:block;margin-bottom:6px;font-size:12px;color:var(--pro-muted)}
body[data-v27-mode="professional"] #accounts #links{min-width:0;overflow-wrap:anywhere;font-size:13px;line-height:1.7}
body[data-v27-mode="professional"] #accounts #links article{padding:8px 0;border-bottom:1px solid #e6edf4}
body[data-v27-mode="professional"] #accounts #links article:last-child{border:0}
body[data-v27-mode="professional"] #accounts>.v125-diagnostic-zone{background:#f8fafc!important}
body[data-v27-mode="professional"] #accounts>.v125-diagnostic-zone>.v125-diagnostic-grid{margin:0}
body[data-v27-mode="professional"] .v125-tool-card{display:flex;flex-direction:column;align-items:stretch;gap:10px;padding:18px;border-radius:12px}
body[data-v27-mode="professional"] .v125-tool-card h2{font-size:16px!important;margin:0!important;flex:none}
body[data-v27-mode="professional"] .v125-tool-card button{width:max-content;max-width:100%;text-align:center}
body[data-v27-mode="professional"] .v125-tool-card pre{width:100%;max-width:100%;max-height:300px;box-sizing:border-box}
body[data-v27-mode="professional"] .v130-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;width:100%}
body[data-v27-mode="professional"] .v130-actions button{margin:0!important;flex:0 1 auto}
body[data-v27-mode="professional"] .v130-section details{border:1px solid var(--pro-border);border-radius:10px;padding:12px 14px;background:#f9fbfd}
body[data-v27-mode="professional"] .v130-section details>summary{cursor:pointer;font-weight:650;color:#215176}
body[data-v27-mode="professional"] .v130-section details[open]>summary{margin-bottom:12px}
body[data-v27-mode="professional"] .v130-section button,
body[data-v27-mode="professional"] #v109credentialWorkspace button,
body[data-v27-mode="professional"] #v100sandboxLab button{border-radius:8px;min-height:36px;max-width:100%;white-space:normal}
body[data-v27-mode="professional"] .v130-section input,
body[data-v27-mode="professional"] .v130-section select,
body[data-v27-mode="professional"] .v130-section textarea,
body[data-v27-mode="professional"] #v100sandboxLab input,
body[data-v27-mode="professional"] #v100sandboxLab select{box-sizing:border-box;min-width:0;max-width:100%;padding:9px 10px;border-radius:8px;border:1px solid #cbd7e5}
body[data-v27-mode="professional"] .v130-section pre,
body[data-v27-mode="professional"] #accounts pre{white-space:pre-wrap;overflow-wrap:anywhere;overflow:auto;max-height:360px;min-width:0;padding:12px;background:#f3f6fa;border:1px solid #dce5ee;border-radius:9px;font-size:12px;line-height:1.55}
body[data-v27-mode="professional"] #accounts pre[hidden]{display:none!important}
body[data-v27-mode="professional"] #accounts .v130-actions:has(+ pre[hidden]){display:none}
body[data-v27-mode="professional"] #accounts .v130-actions button{white-space:normal}
body[data-v27-mode="professional"] #accounts details:focus-within{outline-color:#8abde8;outline-offset:2px}
body[data-v27-mode="professional"] #v125quickNav button{border-radius:999px;padding:8px 13px;border:1px solid #cfddec;background:white;color:#174b78;font-weight:600;cursor:pointer}
body[data-v27-mode="professional"] #v125quickNav button:hover{background:#e9f2fc}

body[data-v27-mode="professional"] #v109credentialWorkspace{background:#fff}
body[data-v27-mode="professional"] #v109credentialWorkspace [role="tablist"]{display:flex!important;flex-wrap:wrap;gap:8px;border-bottom:1px solid #e3eaf2;padding:0 0 12px;margin-bottom:16px}
body[data-v27-mode="professional"] #v109credentialWorkspace [role="tab"]{border-radius:9px!important;font-weight:600}
body[data-v27-mode="professional"] #v109credentialWorkspace #v27secrets,
body[data-v27-mode="professional"] #v109credentialWorkspace #v108AccountRegistry,
body[data-v27-mode="professional"] #v109credentialWorkspace #v28associations{border:0!important;padding:0!important;box-shadow:none!important}
body[data-v27-mode="professional"] #v100sandboxLab>h2{font-size:19px;margin:0 0 12px}
body[data-v27-mode="professional"] #v100sandboxLab>p{max-width:85ch;line-height:1.6;font-size:13px;color:#596b80}
body[data-v27-mode="professional"] #v100sandboxLab>label{display:inline-flex;flex-direction:column;gap:6px;margin:8px 10px 8px 0;font-size:13px;font-weight:600;vertical-align:top;max-width:100%}
body[data-v27-mode="professional"] #v100sandboxLab>details{margin-top:16px;border:1px solid var(--pro-border);background:#f7faff;padding:14px;border-radius:11px}
body[data-v27-mode="professional"] #v100sandboxLab>details>summary{font-size:15px;font-weight:650;cursor:pointer}
body[data-v27-mode="professional"] #v100sandboxLab .v125-help{max-width:75ch}
body[data-v27-mode="professional"] #v130-whop-plan-card h3{margin:0 0 8px}
body[data-v27-mode="professional"] #v130-whop-plan-card{padding:18px;border:1px solid var(--pro-border);border-radius:12px;background:#fff}
body[data-v27-mode="professional"] #v130-whop-plan-card>div[role="status"]{white-space:pre-wrap;overflow-wrap:anywhere}
body[data-v27-mode="professional"] #v130-aux-tools>section{margin:12px 0 0}
body[data-v27-mode="professional"] #v130-aux-tools button{margin:3px 6px 3px 0}
@media(min-width:1100px){body[data-v27-mode="professional"] #accounts>.v125-diagnostic-zone>.v125-diagnostic-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:900px){body[data-v27-mode="professional"] #accounts .v130-overview-grid{grid-template-columns:1fr 1fr}}
@media(max-width:720px){body[data-v27-mode="professional"] main{padding:0 10px!important}body[data-v27-mode="professional"] #accounts .v130-overview-grid{grid-template-columns:1fr}body[data-v27-mode="professional"] #accounts>.v130-section,body[data-v27-mode="professional"] #accounts>.v125-diagnostic-zone,body[data-v27-mode="professional"] #accounts>#v100sandboxLab,body[data-v27-mode="professional"] #accounts>#v109credentialWorkspace{padding:14px!important}body[data-v27-mode="professional"] .v130-actions button{flex:1 1 160px}}

/* v131 FIX: no flex-basis:100% on vertical cards. This caused giant cards,
   sideways text and horizontal overflow in the v130 screenshot. */
body[data-v27-mode="professional"] #accounts,
body[data-v27-mode="professional"] #accounts *{min-width:0}
body[data-v27-mode="professional"] #accounts{overflow-x:clip}
body[data-v27-mode="professional"] #accounts>.v125-diagnostic-zone>.v125-diagnostic-grid{
  display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;
  align-items:start!important;gap:14px!important
}
body[data-v27-mode="professional"] #accounts .v125-tool-card{
  display:block!important;box-sizing:border-box;width:100%;height:auto!important;
  min-height:0!important;align-self:start!important;overflow:hidden;
  padding:18px!important;line-height:1.5!important
}
body[data-v27-mode="professional"] #accounts .v125-tool-card>h2,
body[data-v27-mode="professional"] #accounts .v125-tool-card>p,
body[data-v27-mode="professional"] #accounts .v125-tool-card>pre,
body[data-v27-mode="professional"] #accounts .v125-tool-card>[role="status"],
body[data-v27-mode="professional"] #accounts .v125-tool-card>.v125-help{
  flex:none!important;flex-basis:auto!important;min-height:0!important;
  width:100%!important;max-width:100%!important;
  box-sizing:border-box;overflow-wrap:anywhere;white-space:normal
}
body[data-v27-mode="professional"] #accounts .v125-tool-card>h2{
  font-size:15px!important;line-height:1.45!important;
  margin:0 0 8px!important;overflow-wrap:anywhere
}
body[data-v27-mode="professional"] #accounts .v125-tool-card>p{
  margin:6px 0 12px!important;font-size:12px!important;
  line-height:1.6!important;color:#5b6c7e!important
}
body[data-v27-mode="professional"] #accounts .v125-tool-card>.v125-help{
  margin:10px 0!important;overflow:hidden
}
body[data-v27-mode="professional"] #accounts .v125-tool-card>pre{
  margin:10px 0!important;white-space:pre-wrap!important;overflow:auto!important
}
body[data-v27-mode="professional"] #accounts .v125-tool-card>input,
body[data-v27-mode="professional"] #accounts .v125-tool-card>textarea,
body[data-v27-mode="professional"] #accounts .v125-tool-card>select{
  box-sizing:border-box!important;display:block!important;
  width:100%!important;max-width:100%!important;margin:6px 0!important
}
body[data-v27-mode="professional"] #accounts .v125-tool-card>.v130-actions{
  display:flex!important;flex-wrap:wrap!important;gap:8px!important;
  margin:10px 0!important;min-width:0!important
}
body[data-v27-mode="professional"] #accounts .v125-tool-card>.v130-actions button{
  width:auto!important;max-width:100%!important;flex:0 1 auto!important;
  overflow-wrap:anywhere!important;white-space:normal!important
}
body[data-v27-mode="professional"] #accounts .v130-overview-grid{
  grid-template-columns:repeat(2,minmax(0,1fr));align-items:start
}
body[data-v27-mode="professional"] #accounts .v130-metric{
  min-width:0;overflow:hidden;overflow-wrap:anywhere
}
body[data-v27-mode="professional"] #accounts .v130-metric:nth-child(3){
  grid-column:1/-1
}
body[data-v27-mode="professional"] #accounts #v100sandboxLab{
  min-width:0;overflow-wrap:anywhere
}
@media(max-width:900px){
 body[data-v27-mode="professional"] #accounts>.v125-diagnostic-zone>.v125-diagnostic-grid{
  grid-template-columns:minmax(0,1fr)!important
 }
}
@media(max-width:640px){
 body[data-v27-mode="professional"] #accounts .v130-overview-grid{
  grid-template-columns:minmax(0,1fr)
 }
 body[data-v27-mode="professional"] #accounts .v130-metric:nth-child(3){grid-column:auto}
}

/* v132: one selected account per connection type, no static account list */
body[data-v27-mode="professional"] #v130-connections{
  display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start
}
body[data-v27-mode="professional"] #v130-connections>h2,
body[data-v27-mode="professional"] #v130-connections>p{grid-column:1/-1;margin:0}
body[data-v27-mode="professional"] #v130-connections .v132-connection-picker{
  box-sizing:border-box;min-width:0;padding:16px;border:1px solid #dce5f0;border-radius:12px;background:#f8fbff
}
body[data-v27-mode="professional"] #v130-connections .v132-connection-picker h3{
  font-size:15px;margin:0 0 12px
}
body[data-v27-mode="professional"] #v130-connections .v132-connection-picker>label{
  display:grid;gap:6px;font-weight:600;font-size:12px;color:#526378;margin-bottom:14px
}
body[data-v27-mode="professional"] #v130-connections select{
  display:block;width:100%;min-width:0;max-width:100%;padding:10px 12px;
  border:1px solid #cbd7e5;background:#fff;border-radius:8px;font-size:13px;color:#182d44
}
body[data-v27-mode="professional"] #v130-connections article{
  border:0;background:transparent;padding:0;margin:0;min-width:0;overflow-wrap:anywhere
}
body[data-v27-mode="professional"] #v130-connections article[hidden]{display:none!important}
body[data-v27-mode="professional"] #v130-connections article>p{font-size:13px;line-height:1.65;overflow-wrap:anywhere}
body[data-v27-mode="professional"] #v130-connections article>button{
  display:inline-flex;margin:4px 7px 4px 0;max-width:100%;white-space:normal
}
body[data-v27-mode="professional"] #v130-connections article>pre{
  margin:10px 0;max-height:300px;overflow:auto;overflow-wrap:anywhere
}
body[data-v27-mode="professional"] #v130-connections .v132-empty{margin:6px 0;color:#64748b;font-size:13px}
@media(max-width:850px){
 body[data-v27-mode="professional"] #v130-connections{grid-template-columns:minmax(0,1fr)}
}

/* v133: masonry-flow diagnostic cards. Independent vertical stacking removes
   the blank row under short cards without stretching cards to match neighbors. */
body[data-v27-mode="professional"] #accounts>.v125-diagnostic-zone>.v125-diagnostic-grid{
  display:block!important;column-count:2;column-gap:14px;
  grid-template-columns:none!important;align-items:initial!important
}
body[data-v27-mode="professional"] #accounts>.v125-diagnostic-zone .v125-tool-card{
  display:inline-block!important;vertical-align:top!important;
  width:100%!important;max-width:100%!important;break-inside:avoid;
  page-break-inside:avoid;min-height:0!important;height:auto!important;
  margin:0 0 14px!important;box-sizing:border-box
}
body[data-v27-mode="professional"] #accounts .v130-viewer-toolbar[hidden]{display:none!important}
@media(max-width:900px){
  body[data-v27-mode="professional"] #accounts>.v125-diagnostic-zone>.v125-diagnostic-grid{
    column-count:1!important
  }
}

/* v135: hide legacy duplicate title, static demo and stale status in both modes */
main>h1,main>p:has(>a[href="/checkout-preview"]),main>small:first-of-type{display:none!important}
#v108Inputs .v135-help{grid-column:1/-1;margin:0 0 8px}
.v135-help{border:1px solid #dce7f4;border-radius:8px;background:#f6faff;padding:8px 10px;font-size:12px;color:#415876;line-height:1.55}
.v135-help>summary{cursor:pointer;font-weight:600;color:#215682}
.v135-help p{margin:6px 0 3px!important;font-size:12px!important;color:#415876}
.v135-help a{color:#165a91}
.v135-flow{display:grid;gap:8px;padding:12px 14px;margin:12px 0;background:#f7fafc;border:1px solid #dce7f4;border-radius:10px}
.v135-flow strong{font-size:13px}
.v135-flow ol{margin:0;padding-left:21px;line-height:1.65;font-size:12px;color:#526378}
.v135-flow [role="status"]{white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px;color:#1d5074}

/* One corner copy control for every multiline editor and output, including dynamic results. */
#accounts .v136-copy-box{position:relative;display:block;min-width:0;max-width:100%;width:100%;box-sizing:border-box;margin:8px 0}
#accounts .v136-copy-box[hidden]{display:none!important}
body[data-v27-mode="simple"] #accounts .v136-copy-box:has(>pre){display:none!important}
#accounts .v136-copy-box>pre,#accounts .v136-copy-box>textarea{display:block;box-sizing:border-box;width:100%;max-width:100%;min-width:0;margin:0!important;padding-top:43px!important}
#accounts .v136-copy-box>[data-v136-multiline-status]{box-sizing:border-box;white-space:pre-wrap;overflow-wrap:anywhere;padding:42px 10px 10px!important;margin:0!important;background:#f3f6fa;border:1px solid #dce5ee;border-radius:9px}
#accounts .v136-copy-actions{position:absolute;top:6px;right:17px;z-index:1;display:flex;gap:6px;align-items:center;max-width:calc(100% - 28px)}
#accounts .v136-copy-actions>button{display:inline-flex;align-items:center;justify-content:center;flex:none!important;width:auto!important;min-height:28px!important;margin:0!important;padding:4px 9px!important;border:1px solid #b7c8da;border-radius:6px;background:#fff;color:#245481;font-size:12px;line-height:1.4;white-space:nowrap!important;cursor:pointer}
#accounts .v136-copy-actions>button:hover{background:#e8f0fa}
#accounts .v136-copy-actions>button:focus-visible{outline:2px solid #3677ae;outline-offset:1px}
#accounts .v136-copy-box>pre[hidden],#accounts .v136-copy-box>textarea[hidden]{display:none!important}
#accounts:has(#template[data-v136-copy]) #copyTemplate{display:none!important}

/* Blue-white workspace refresh: presentation only. Existing controls and IDs stay intact. */
body[data-v27-mode]{--ui-blue:#0865d9;--ui-ink:#172c49;--ui-muted:#62758d;--ui-border:#dae5f1;--ui-surface:#f3f7fc;background:#f2f6fb;color:var(--ui-ink);font:14px/1.55 system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif}
body[data-v27-mode] main{max-width:1520px!important;margin:0 auto!important;padding:24px 28px 40px!important;min-width:0}
body[data-v27-mode] #v27top{border:1px solid #dce7f4;border-radius:14px;padding:20px 24px;box-shadow:0 4px 20px #153f7410;background:linear-gradient(110deg,#fff 56%,#eef6ff);margin:0 0 18px}
#v27top h2{color:#173253;font-size:23px;font-weight:750;letter-spacing:-.035em}
#v27top p{color:var(--ui-muted)}
#v27modebadge{margin-top:8px;border-radius:7px;padding:4px 8px;background:#e5efff;color:#0756b6}
#v27links a{border-color:#d7e4f3;color:#37516f;background:#fff;border-radius:8px;padding:9px 12px}
#v27links a[aria-current="page"]{background:#0965da;border-color:#0965da;color:#fff}
#v27pill{padding:6px 8px;font-weight:600}
body[data-v27-mode] #accounts{background:transparent;border:0;box-shadow:none;padding:0;margin:0;min-width:0}
body[data-v27-mode] #accounts[hidden]{display:none!important}
body[data-v27-mode] #accounts>section:not([hidden]),body[data-v27-mode] #accounts>#v109credentialWorkspace{border-color:var(--ui-border)!important;border-radius:13px!important;box-shadow:0 3px 15px #20477209;margin-bottom:16px!important}
body[data-v27-mode] #accounts h2{color:#173253;font-weight:720;letter-spacing:-.015em}
body[data-v27-mode] #accounts h3{color:#253c57}
body[data-v27-mode] #accounts p{line-height:1.65}
body[data-v27-mode] button{font-size:13px;border-radius:8px;transition:background .15s,border-color .15s;line-height:1.4}
body[data-v27-mode] button:focus-visible,body[data-v27-mode] a:focus-visible,body[data-v27-mode] input:focus-visible,body[data-v27-mode] select:focus-visible{outline:2px solid #2577d7;outline-offset:2px}
body[data-v27-mode] #accounts button:not(:disabled):hover{filter:brightness(.96)}
body[data-v27-mode] #accounts input:not([type=checkbox]):not([type=radio]),body[data-v27-mode] #accounts select,body[data-v27-mode] #accounts textarea{max-width:100%;min-width:0;border-color:#cbd9e9;border-radius:8px;background:#fff;color:#1e334e}
body[data-v27-mode] #accounts input[type=checkbox],body[data-v27-mode] #accounts input[type=radio]{width:auto;min-width:16px;accent-color:#0865d9}
body[data-v27-mode] #accounts pre{background:#f4f8fd;border-color:#dce5ef;border-radius:9px}
body[data-v27-mode] #v27-auth-section{max-width:530px;margin:42px auto;padding:28px;border:1px solid var(--ui-border);border-radius:16px;box-shadow:0 14px 45px #153c7010}
#v27-auth-section #token{width:100%;margin-bottom:10px}
#v27-auth-section #login{background:#0865d9;border-color:#0865d9}
#managerUiSidebar{display:none}
body[data-v27-logged-in="true"] #managerUiSidebar{display:flex;flex-direction:column}
#managerUiSidebar{position:fixed;inset:0 auto 0 0;width:238px;z-index:25;background:linear-gradient(180deg,#f0f7ff 0,#fff 190px);border-right:1px solid #d8e4f2;padding:20px 14px;overflow-y:auto;gap:12px;box-shadow:4px 0 20px #18385f06}
.manager-ui-brand{display:flex;align-items:center;gap:10px;padding:7px 7px 17px;border-bottom:1px solid #dce7f4}
.manager-ui-mark{display:grid;place-items:center;width:38px;height:38px;flex:none;border-radius:11px;background:linear-gradient(150deg,#2985ef,#0758c8);color:white;box-shadow:0 3px 10px #0965da25}
.manager-ui-brand strong{display:block;font-size:14px;white-space:nowrap;color:#163455}
.manager-ui-brand small{font-size:11px;color:#6b7e95}
.manager-ui-nav{display:grid;gap:4px}
.manager-ui-caption{padding:7px 9px 3px;font-size:11px;font-weight:700;letter-spacing:.06em;color:#7589a2}
#managerUiSidebar .manager-ui-link,#managerUiSidebar #v125quickNav button{display:flex;align-items:center;gap:10px;width:100%;min-height:39px;text-align:left;white-space:normal;border:1px solid transparent;border-radius:8px;background:transparent;color:#344f70;padding:9px 10px;font-size:13px;font-weight:600;cursor:pointer;text-decoration:none;box-shadow:none}
#managerUiSidebar .manager-ui-link:hover,#managerUiSidebar #v125quickNav button:hover{background:#edf5ff;color:#075ac2}
#managerUiSidebar .manager-ui-link[aria-current="location"],#managerUiSidebar #v125quickNav button[aria-current="location"]{background:#dcecff;border-color:#cce2ff;color:#075ac2}
.manager-ui-link svg,.manager-ui-mark svg{width:19px;height:19px;flex:none}
#managerUiSidebar #v125quickNav{position:static!important;display:grid!important;gap:4px!important;padding:0!important;margin:0!important;backdrop-filter:none!important;background:transparent!important;border:0!important}
.manager-ui-footer{margin-top:auto;padding:12px 9px 2px;color:#71849c;border-top:1px solid #e1eaf4;font-size:11px}
body[data-v27-logged-in="true"]{padding-left:238px}
#managerUiSidebarToggle{display:none}
body[data-v27-logged-in="true"] #managerUiSidebarToggle{display:inline-flex;align-items:center;gap:6px;margin:0 0 12px;padding:7px 11px;border:1px solid #cbdced;background:#fff;color:#245b97;border-radius:8px;font-size:12px;cursor:pointer}
body[data-v27-logged-in="true"][data-manager-sidebar-collapsed="true"] #managerUiSidebar{display:none}
body[data-v27-logged-in="true"][data-manager-sidebar-collapsed="true"]{padding-left:0}
body[data-v27-logged-in="true"][data-manager-sidebar-collapsed="true"] main{max-width:none!important;width:100%;box-sizing:border-box}
#managerUiSidebarToggle svg{width:16px;height:16px;flex:none}
#managerUiSidebarRestore{display:none}
body[data-v27-logged-in="true"][data-manager-sidebar-collapsed="true"] #managerUiSidebarRestore{display:block;position:fixed;top:12px;left:12px;z-index:26;background:#fff;color:#245b97;border:1px solid #cbdced;border-radius:8px;padding:8px 12px;cursor:pointer}
body[data-v27-logged-in="true"][data-manager-sidebar-collapsed="true"] main{padding-top:58px!important}
@media(min-width:901px) and (max-width:1200px){body[data-manager-sidebar-collapsed="true"] #v108AccountRegistry .v110columns{grid-template-columns:repeat(3,minmax(0,1fr))}body[data-manager-sidebar-collapsed="true"] #v108AccountRegistry .v110column:last-child{grid-column:auto}}
#accounts [id]{scroll-margin-top:20px}
#v109credentialWorkspace{padding:18px!important;border-color:var(--ui-border)!important}
#v109credentialWorkspace [role=tablist]{gap:6px!important;background:#f1f6fd;border:1px solid #e0eaf5!important;padding:5px!important;border-radius:10px;margin-bottom:16px!important}
#v109credentialWorkspace [role=tab]{border:1px solid transparent!important;border-radius:7px!important;padding:10px 14px!important}
#v109credentialWorkspace [role=tab][aria-selected=true]{background:#0865d9!important;color:#fff!important;box-shadow:0 2px 6px #0865d921}
#v109credentialWorkspace [role=tab][aria-selected=false]{background:transparent!important;color:#3c5775!important}
#v108AccountRegistry,#v27secrets,#v28associations{padding:0!important;margin:0!important;border:0!important;box-shadow:none!important}
#v108AccountRegistry>h2{font-size:20px;margin:8px 0 6px}
#v113LayoutBuild{display:inline-block;background:#edf4ff;border-radius:5px;padding:2px 6px;margin-left:4px}
#v108Reload{background:white;color:#1763ba;border:1px solid #bcd5f3}
#v108AccountRegistry .v110columns{align-items:start;gap:14px;grid-template-columns:repeat(3,minmax(0,1fr))}
#v108AccountRegistry .v110column{padding:0!important;background:#fff;border:1px solid #cfdff1;border-radius:11px;overflow:hidden;box-shadow:0 3px 12px #20477208;margin:0}
.manager-ui-column-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:13px 12px;border-bottom:1px solid #d8e6f5;background:linear-gradient(135deg,#e4efff,#f6faff)}
#v108AccountRegistry .manager-ui-column-head h3{margin:0;font-size:14px;font-weight:750;display:flex;align-items:center;gap:7px}
.manager-ui-column-head h3 svg{width:18px;height:18px;color:#0b65d4}
#v108AccountRegistry .manager-ui-add{background:#0865d9;color:#fff;border:1px solid #0865d9;font-size:12px;padding:7px 9px;min-height:32px;margin:0;white-space:nowrap}
#v108AccountRegistry .v110stack{padding:11px;gap:9px;font-size:13px;color:#65788e}
#v108AccountRegistry .v110stack>article{background:white!important;border:1px solid #dce7f3!important;padding:12px!important;border-radius:9px!important;box-shadow:0 1px 4px #173a6307}
#v108AccountRegistry .v110stack>article>strong{display:block;color:#16395d;font-size:13px;font-weight:720;margin-bottom:7px;overflow-wrap:anywhere}
#v108AccountRegistry .v110stack>article>div{color:#536b86!important}
#v108AccountRegistry .v110stack article button{font-size:12px;padding:7px 9px;max-width:100%}
#v108AccountRegistry .v110binding{gap:10px}
#v108AccountRegistry .v110binding button{width:100%;margin:0}
#v108AccountRegistry>details{background:#f7faff;border-color:#d7e5f4}
#v108AccountRegistry>details>summary{color:#175ba7}
#productionReleasePanel{background:#fff!important}
#productionReleasePanel>h2{display:flex;align-items:center;gap:9px}
#productionReleasePanel>h2:before{content:"";display:inline-block;width:9px;height:9px;border-radius:50%;background:#0865d9;box-shadow:0 0 0 5px #e1eeff;flex:none}
#productionReleasePanel article{border-color:#dce7f3;padding:14px 0}
#productionReleasePanel button,#v108Add,#v27save{background:#0865d9;border-color:#0865d9;color:#fff}
#accounts .v136-copy-actions>button{background:white;color:#245481;border-color:#b7c8da}
@media(max-width:1200px) and (min-width:901px){#v108AccountRegistry .v110columns{grid-template-columns:repeat(2,minmax(0,1fr))}#v108AccountRegistry .v110column:last-child{grid-column:1/-1}}
@media(max-width:1050px){body[data-v27-mode] main{padding:16px!important}}
@media(max-width:900px){
 body[data-v27-logged-in="true"]{padding-left:0}
 #managerUiSidebar{position:static;width:auto;inset:auto;padding:12px 14px;gap:8px;border-right:0;border-bottom:1px solid #dce7f4;box-shadow:none}
 .manager-ui-brand{padding:0 0 9px}
 .manager-ui-nav,#managerUiSidebar #v125quickNav{display:flex!important;flex-wrap:wrap;gap:4px!important}
 .manager-ui-caption{flex:0 0 100%;padding:4px}
 #managerUiSidebar .manager-ui-link,#managerUiSidebar #v125quickNav button{width:auto;min-height:34px;padding:7px 10px}
 .manager-ui-footer{display:none}
 body[data-v27-mode] #v27top{padding:16px}
 body[data-v27-mode] #accounts>.v125-diagnostic-zone>.v125-diagnostic-grid{column-count:1!important}
 #v108AccountRegistry .v110columns{grid-template-columns:repeat(2,minmax(0,1fr))}
 #v108AccountRegistry .v110column:last-child{grid-column:1/-1}
}
@media(max-width:580px){body[data-v27-mode] main{padding:10px!important}#v27top h2{font-size:19px}#v109credentialWorkspace{padding:12px!important}#v108AccountRegistry .v110columns{grid-template-columns:minmax(0,1fr)}#v108AccountRegistry .v110column:last-child{grid-column:auto}#managerUiSidebar .manager-ui-link,#managerUiSidebar #v125quickNav button{font-size:12px}}
@media(prefers-reduced-motion:reduce){body[data-v27-mode] button{transition:none}}


/* Section workspaces: keep all original DOM, data, event handlers and modes. */
#managerUiSidebar .manager-ui-duplicate{display:none!important}
#managerUiSidebar .manager-ui-link,#managerUiSidebar #v125quickNav button{font-weight:550;min-height:36px;padding:7px 10px}
#managerUiSidebar #v125quickNav button svg{width:17px;height:17px;flex:none}
#managerUiSidebar .manager-ui-caption{margin-top:4px}
#managerUiPageTitle{display:none}
body[data-v27-logged-in="true"][data-v27-mode="professional"] #managerUiPageTitle{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 14px}
#managerUiPageTitle h1{font-size:22px;color:#172f4e;line-height:1.35;margin:0;font-weight:730}
#managerUiPageTitle p{margin:4px 0 0;font-size:12px;color:#637b96}
#managerUiPageTitle .manager-ui-view-all{border:1px solid #cbdced;background:white;color:#245b97;font-size:12px}
body[data-v27-mode="professional"] #accounts>[data-manager-ui-off="true"]{display:none!important}
body[data-v27-mode="professional"] #accounts{gap:12px}
body[data-v27-mode="professional"] #accounts>section:not([hidden]),body[data-v27-mode="professional"] #accounts>#v109credentialWorkspace{margin:0!important}
body[data-v27-mode="professional"] #accounts>#v29paymentSync,body[data-v27-mode="professional"] #accounts>#themeCompatibilityPanel{padding:20px;border:1px solid #dce5f0;border-radius:13px}
body[data-v27-mode="professional"] #v29syncOutput>article{padding:16px;margin:12px 0;border:1px solid #dce7f4;border-radius:10px;background:#f8fbff}
body[data-v27-mode="professional"] #v29syncOutput>article>strong{display:block;color:#18395c;font-size:15px;margin-bottom:8px}
body[data-v27-mode="professional"] #v29syncOutput>article>p{margin:6px 0;font-size:13px}
body[data-v27-mode="professional"] #v29syncOutput>article>details{padding:10px 12px;margin:9px 0;border:1px solid #dce7f4;border-radius:8px;background:white}
body[data-v27-mode="professional"] #v29syncOutput>article>details>summary{cursor:pointer;font-weight:650;color:#235b94}
body[data-v27-mode="professional"] #v29syncOutput>article>button{margin:4px 6px 4px 0}
body[data-v27-mode="professional"] #v29syncOutput>article>ul:empty{display:none}
body[data-v27-mode="professional"] #v110columns[data-manager-ui-column]:not([data-manager-ui-column="all"]){grid-template-columns:minmax(0,1fr)!important}
body[data-v27-mode="professional"] #v110columns[data-manager-ui-column]:not([data-manager-ui-column="all"])>.v110column{grid-column:auto!important}
body[data-v27-mode="professional"] #v110columns[data-manager-ui-column="shopify"]>.v110column:not(:has(#v110Shopify)),
body[data-v27-mode="professional"] #v110columns[data-manager-ui-column="whop"]>.v110column:not(:has(#v110Whop)),
body[data-v27-mode="professional"] #v110columns[data-manager-ui-column="binding"]>.v110column:not(:has(#v110Associations)){display:none!important}
body[data-v27-mode="professional"] #v110columns[data-manager-ui-column="shopify"] #v110Shopify,
body[data-v27-mode="professional"] #v110columns[data-manager-ui-column="whop"] #v110Whop{grid-template-columns:repeat(2,minmax(0,1fr))}
body[data-v27-mode="professional"] #v110columns[data-manager-ui-column="shopify"] #v110Shopify:has(>article:only-child),
body[data-v27-mode="professional"] #v110columns[data-manager-ui-column="whop"] #v110Whop:has(>article:only-child){grid-template-columns:minmax(0,1fr)}
@media(max-width:650px){body[data-v27-mode="professional"] #v110columns[data-manager-ui-column] .v110stack{grid-template-columns:minmax(0,1fr)!important}}


/* Configuration walkthrough: standalone, read-only help in the existing header. */
#managerSetupGuideButton{display:inline-flex;align-items:center;gap:7px;border:1px solid #a8c8ef;background:#eaf3ff;color:#075bbd;padding:9px 12px;white-space:nowrap;font-weight:650}
#managerSetupGuideButton svg{width:17px;height:17px;flex:none}
#managerSetupGuide{width:min(760px,calc(100vw - 28px));max-height:min(86vh,900px);margin:auto;padding:0;border:1px solid #c8daef;border-radius:15px;box-shadow:0 22px 75px #16385d40;background:#fff;color:#19324e;overflow:auto}
#managerSetupGuide::backdrop{background:#172c4966}
#managerSetupGuide .setup-guide-head{position:sticky;top:0;z-index:1;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:19px 23px;background:linear-gradient(110deg,#e8f2ff,#fff);border-bottom:1px solid #d9e6f5}
#managerSetupGuide h2{margin:0;font-size:21px;font-weight:730}
#managerSetupGuide .setup-guide-head p{margin:4px 0 0;color:#536d8b;font-size:12px}
#managerSetupGuide .setup-guide-close{border:1px solid #d0dfef;background:white;color:#315677;flex:none;padding:8px 12px}
#managerSetupGuide .setup-guide-body{padding:18px 23px}
#managerSetupGuide .setup-guide-flow{background:#f1f7ff;border:1px solid #dceafb;border-radius:9px;padding:11px 13px;color:#175ba7;font-weight:650;font-size:13px;margin-bottom:16px;line-height:1.7}
#managerSetupGuide .setup-guide-step{margin:0 0 12px;padding:13px 15px;background:#fff;border:1px solid #dce7f4;border-radius:10px}
#managerSetupGuide .setup-guide-step h3{display:flex;align-items:center;gap:9px;margin:0 0 7px;color:#183c65;font-size:15px}
#managerSetupGuide .setup-guide-number{display:grid;place-items:center;width:27px;height:27px;border-radius:8px;background:#0865d9;color:#fff;flex:none;font-size:13px}
#managerSetupGuide ol{padding-left:22px;margin:0;color:#354e6b;line-height:1.75;font-size:13px}
#managerSetupGuide li{padding:2px 0;overflow-wrap:anywhere}
#managerSetupGuide code{background:#edf3fb;border-radius:4px;padding:2px 4px;overflow-wrap:anywhere}
#managerSetupGuide .setup-guide-note{font-size:12px;background:#fff8e8;border:1px solid #f0dfb7;color:#73521b;border-radius:9px;padding:11px 13px;margin:0}
#managerSetupGuide .setup-guide-footer{display:flex;justify-content:flex-end;padding:12px 23px;border-top:1px solid #dce7f4;background:#fff}
#managerSetupGuide .setup-guide-done{background:#0865d9;border-color:#0865d9;color:white}
@media(max-width:580px){#managerSetupGuide .setup-guide-head,#managerSetupGuide .setup-guide-body,#managerSetupGuide .setup-guide-footer{padding:12px 14px}#managerSetupGuide h2{font-size:18px}#managerSetupGuideButton{font-size:12px}}

</style>`;
const EXTRA_JS=String.raw`<script id="v27-admin">
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const professional=location.pathname==='/manager';
 const mode=professional?'professional':'simple';
 document.body.dataset.v27Mode=mode;
 document.body.dataset.v27LoggedIn='false';
 const main=document.querySelector('main');
 const existingNav=main.querySelector('nav');
 if(existingNav)existingNav.hidden=true;
 const head=document.createElement('div');
 head.id='v27top';
 head.innerHTML='<div><h2>Shopify × Whop 管理中心</h2><p>多店铺关联 · 结账诊断 · 安全凭证管理</p><span id="v27modebadge">'+
   (professional?'专业调试模式 · JSON 可见':'精简管理模式 · 重点信息')+
   '</span></div><div id="v27links"><a href="/dashboard"'+
   (!professional?' aria-current="page"':'')+'>精简管理</a><a href="/manager"'+
   (professional?' aria-current="page"':'')+'>专业调试</a><span id="v27pill">尚未登录</span>'+
   '<button id="v27logout" type="button">退出登录</button></div>';
 main.prepend(head);

 // Read-only onboarding guide, using the actual current field names and
 // deployed extension / proxy. Never change any saved configuration.
 const setupGuideButton=document.createElement('button');
 setupGuideButton.type='button';setupGuideButton.id='managerSetupGuideButton';
 setupGuideButton.setAttribute('aria-haspopup','dialog');
 setupGuideButton.setAttribute('aria-controls','managerSetupGuide');
 setupGuideButton.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 3h13a3 3 0 0 1 3 3v15H6a2 2 0 0 1-2-2zM4 17h16M8 7h8M8 11h6"/></svg>配置引导';
 $('v27links').prepend(setupGuideButton);
 const setupGuide=document.createElement('dialog');setupGuide.id='managerSetupGuide';
 setupGuide.setAttribute('aria-labelledby','managerSetupGuideTitle');
 setupGuide.innerHTML='<div class="setup-guide-head"><div><h2 id="managerSetupGuideTitle">Shopify × Whop 配置引导</h2><p>新店铺从零接入 · 按顺序完成即可</p></div><button type="button" class="setup-guide-close" aria-label="关闭配置引导">关闭 ×</button></div>'+
 '<div class="setup-guide-body">'+
 '<div class="setup-guide-flow">准备 Shopify 应用 → 添加 Whop → 添加店铺 → 绑定与检测 → 前台测试</div>'+
 '<section class="setup-guide-step"><h3><span class="setup-guide-number">一</span>准备 Shopify 应用</h3><ol>'+
 '<li>进入 Shopify Dev Dashboard → Apps，创建或选择与目标店铺匹配的应用。</li>'+
 '<li>在 Settings / Credentials 复制 Client ID 与 Client Secret，安装应用并批准所需权限。</li>'+
 '<li>核对当前应用版本权限：<code>read_products</code>、<code>read_orders</code>、<code>write_orders</code>、<code>write_draft_orders</code>、<code>write_app_proxy</code>；按现有项目需要批准客户相关权限。</li>'+
 '<li>新安装时按当前项目配置 App Proxy：前缀 <code>a</code>，子路径 <code>checkouts</code>，目标为本管理中心的 Worker 根地址（不含 /dashboard 或 /manager）。已有正常代理不要重复修改。</li></ol></section>'+
 '<section class="setup-guide-step"><h3><span class="setup-guide-number">二</span>添加 Whop 账户</h3><ol>'+
 '<li>进入 Whop 对应环境，先选择 Sandbox 测试公司；正式账户与测试账户分开配置。</li>'+
 '<li>在 Developer → Account API Keys 创建密钥，保留现有支付权限并开启 <code>company:basic:read</code>、<code>access_pass:basic:read</code>（固定测试 Plan 查询可选 <code>plan:basic:read</code>）。</li>'+
 '<li>在 Webhooks 配置对应账户的接收端点，取得 Signing Secret；端点、事件和签名要求以项目的实际部署配置为准。固定测试 Plan（<code>plan_</code>）可选，不作为动态购物车报价。</li>'+
 '<li>管理中心 → Whop 配置 → 添加 Whop；选择环境，填写 API Key，点击自动获取账户及产品；单个产品自动选中，多产品下拉选择。填写 Webhook Secret 后保存，内部编号自动生成。新增 Whop 账户默认启用；查询失败请检查权限后重新获取。</li></ol></section>'+
 '<section class="setup-guide-step"><h3><span class="setup-guide-number">三</span>添加 Shopify 店铺</h3><ol>'+
 '<li>Shopify 后台 → Settings → Domains，复制永久 <code>xxx.myshopify.com</code> 域名。</li>'+
 '<li>管理中心 → 店铺管理 → 添加店铺，仅填写域名、Client ID、Client Secret，点击自动读取店铺资料。Storefront API 令牌在首次接入时优先复用当前应用唯一匹配的已有令牌；无法获取则在首次配置表单中补填，不需要重复配置。</li>'+
 '<li>从下拉列表选择已有 Whop 账户，保存；已关联 Whop 的新增店铺默认启用；未关联店铺暂时停用。</li>'+
 '<li>在店铺关联与密钥管理中核对目标账户，完成检查后按实际需要启用。</li></ol></section>'+
 '<section class="setup-guide-step"><h3><span class="setup-guide-number">四</span>Shopify 主题接入与连接检测</h3><ol>'+
 '<li>确认本项目的 Shopify 应用和主题扩展已发布并安装到目标店铺。</li>'+
 '<li>Shopify 后台 → Online Store → Themes → Customize → App embeds，启用 Storefront Manager 并保存。</li>'+
 '<li>进入专业调试，运行连接检测、主题兼容检测及 Shopify 权限预检，确认 App Proxy 与账户关联正确。</li>'+
 '<li>从店铺前台购物车 Checkout、商品页 Buy it now 分别验证跳转，保留已正常工作的配置。</li></ol></section>'+
 '<section class="setup-guide-step"><h3><span class="setup-guide-number">五</span>测试与正式使用</h3><ol>'+
 '<li>先使用 Sandbox 测试地址、配送方式、商品价格、税费及成功/失败付款反馈。</li>'+
 '<li>核对 Whop 付款结果和 Shopify 测试订单的金额、规格、数量、地址及重复建单保护。</li>'+
 '<li>取得必要的正式收款及替代结账授权后，绑定正确的正式 Whop 账户，再通过正式付款开关确认发布配置。</li>'+
 '<li>正式验收时核对 Whop 实际付款与 Shopify 订单；付款结果未知时不要重复提交。</li></ol></section>'+
 '<p class="setup-guide-note">注意：API Key、Client Secret、Webhook Secret 只填写在管理中心安全表单中。此引导仅提供说明，不会自动修改店铺、账户、付款开关或结账跳转。</p></div>'+
 '<div class="setup-guide-footer"><button type="button" class="setup-guide-done">我知道了</button></div>';
 document.body.append(setupGuide);
 setupGuideButton.addEventListener('click',()=>{if(!setupGuide.open){setupGuide.showModal();setupGuide.scrollTop=0;}});
 for(const close of setupGuide.querySelectorAll('.setup-guide-close,.setup-guide-done'))close.addEventListener('click',()=>setupGuide.close());
 setupGuide.addEventListener('close',()=>setupGuideButton.focus());


 // Original page has a second title and a static preview warning. Both are
 // redundant after the persistent manager header; keep the preview URL unchanged.
 if(professional){
   const oldTitle=main.querySelector(':scope > h1');
   if(oldTitle)oldTitle.hidden=true;
 }
 // Move existing elements into compact cards, preserving their IDs, state,
 // event listeners, result fields and execution behavior.
 if(professional){
   const legacy=$('accounts')?.querySelector(':scope > section');
   if(legacy){
     legacy.classList.add('v125-diagnostic-zone');
     const blocks=document.createElement('div');
     blocks.className='v125-diagnostic-grid';
     const original=[...legacy.children];
     let card=null;
     for(const el of original){
       if(el.tagName==='H2'){
         card=document.createElement('section');
         card.className='v125-tool-card';
         blocks.append(card);
       }
       if(card)card.append(el);
     }
     legacy.append(blocks);
     const help=(target,title,lines)=>{
       if(!target)return;
       const d=document.createElement('details');
       d.className='v125-help';
       const summary=document.createElement('summary');
       summary.textContent=title;
       const body=document.createElement('p');
       // Lines are controlled UI copy; no remote HTML or credentials.
       body.textContent=lines;
       d.append(summary,body);
       target.after(d);
     };
     help($('cartInput'),'如何获取 Shopify Variant ID？',
       'Shopify 管理后台 → Products（产品）→ 打开商品 → Variants（规格）→ 打开具体规格。从浏览器地址末尾 /variants/ 后复制纯数字 ID，例如 12345678901234；每行输入「Variant ID,数量」，例如 12345678901234,1。这里不是 Product ID。');
     help($('paymentInput'),'如何获取 Whop pay_ 支付 ID？',
       'Whop Sandbox → Bright Loom → Payments → 点击已经完成的测试支付 → 详情右侧 Payment ID，复制 pay_ 开头的完整编号。不要填写订单号、会员 ID 或银行卡尾号。');
   }
 }
 if(professional){
   const quick=document.createElement('nav');
   quick.id='v125quickNav';
   quick.setAttribute('aria-label','专业调试功能导航');
   quick.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:12px 0';
   const destinations=[
     ['综合检测','healthStore'],['商品与库存','cartInput'],
     ['Whop 支付','paymentInput'],['Sandbox 结账','v100sandboxLab'],
     ['Production 结账测试','v29paymentSync'],['账户管理','v108AccountRegistry']
   ];
   for(const [label,id] of destinations){
     const link=document.createElement('button');
     link.type='button';
     link.textContent=label;
     link.style.cssText='padding:8px 12px;background:white;color:#1e4774;border:1px solid #ced9e6;border-radius:999px;font-size:12px';
     link.addEventListener('click',()=>{
       const target=$(id);
       if(!target)return;
       const details=target.closest('details');
       if(details)details.open=true;
       target.scrollIntoView({behavior:'smooth',block:'start'});
       if(id==='v29paymentSync'&&!$('accounts').hidden)$('v29checkSync')?.click();
     });
     quick.append(link);
   }
   head.after(quick);
 }
 if(!professional){
   const hint=document.createElement('p');
   hint.textContent='连接测试、付款诊断、订单预检已集中到「专业调试」页面。';
   hint.style.cssText='font-size:13px;color:#64748b;margin:10px 0';
   head.after(hint);
 }
 const loginSection=$('token')?.closest('section');
 if(loginSection)loginSection.id='v27-auth-section';
 $('v27logout').addEventListener('click',()=>{document.getElementById('logout').click();syncAuth();});
 function syncAuth(){
   const logged=!$('accounts').hidden;
   document.body.dataset.v27LoggedIn=logged?'true':'false';
   $('v27pill').textContent=logged?'已登录':'尚未登录';
   if(!logged && loginSection)loginSection.hidden=false;
 }
 if(loginSection) {
   new MutationObserver(syncAuth).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
   syncAuth();
 }
 const container=document.createElement('section');
 container.id='v27secrets';
 container.innerHTML='<h2>Cloudflare 安全密钥管理</h2>'+
   '<p>按账户修改一个字段。原密钥不会回显；其他店铺、Whop 账户及已有字段保持原样。<strong>只有配置独立的管理权限后才允许写入。</strong></p>'+
   '<p><small>付款自动同步属于高级开关：必须先完成 Whop Webhook、Cloudflare Queue、Shopify 建单测试。开启字段并不代表已验证真实付款。</small></p>'+
   '<div id="v27writeReady">检测写入权限中…</div>'+
   '<div class="v27row"><label>账户类型<select id="v27kind"><option value="shopify">Shopify 店铺</option><option value="whop">Whop 收款账户</option></select></label>'+
   '<label>已存在账户<select id="v27id" aria-label="选择已保存账户"><option value="">登录后读取账户</option></select></label></div>'+
   '<div class="v27row"><label>修改字段<select id="v27field"></select></label>'+
   '<label>新值（旧值不会显示）<input id="v27keyvalue" type="password" autocomplete="off" spellcheck="false"></label></div>'+
   '<div class="v27row"><label>确认账户 ID<select id="v27confirm" aria-label="确认账户 ID"><option value="">请选择要确认的账户</option></select></label>'+
   '<button id="v27save" type="button" disabled>安全保存至 Cloudflare</button></div>'+
   '<p id="v27message" role="status" aria-live="polite"></p>'+
   '<small>敏感字段输入仅用于当前请求；成功、失败或关闭页面后都不会保存到浏览器。建议先保持测试付款关闭，检查绑定关系后再启用。</small>'+
   '<p><a href="https://dash.cloudflare.com/" target="_blank" rel="noopener noreferrer">在 Cloudflare 后台管理 Secrets</a></p>';
 $('accounts').append(container);
 const whopSection=document.createElement('div');
 whopSection.innerHTML='<h3>当前店铺 Whop 嵌入排查</h3>'+
   '<p>检查所选 Shopify 店铺的 Whop Plan、账户归属、产品和一次性价格。不发起付款。</p>'+
   '<button id="v27whopCheck" type="button">检查所选店铺的 Whop Plan</button>'+
   '<div id="v27whopOut" role="status" style="white-space:pre-wrap;overflow-wrap:anywhere;margin:12px 0"></div>';
 container.append(whopSection);
 $('v27whopCheck').addEventListener('click',async()=>{
   const id=$('healthStore')?.value;
   if(!id){$('v27whopOut').textContent='请选择店铺';return;}
   $('v27whopOut').textContent='检查中…';
   try{
     const resp=await fetch('/admin/whop-plan-check?id='+encodeURIComponent(id),{
       cache:'no-store',headers:{Authorization:'Bearer '+getToken()}
     });
     const x=await resp.json();
     if(!resp.ok){$('v27whopOut').textContent=x.error||'Whop 检测失败';return;}
     if(x.connected===false){
       const candidates=Array.isArray(x.candidate_plans)?x.candidate_plans:[];
       $('v27whopOut').textContent='Whop Plan 查询失败 · HTTP '+String(x.http_status||'?')+
         ' · '+String(x.reason||x.error||'未知')+
         '\\n已保存 Plan：'+String(x.saved_plan_id||'未配置')+
         '\\nSandbox 同账户/商品候选 Plan：'+
         (candidates.length?candidates.map(p=>p.id+' ('+String(p.billing_type||'?')+
           ', '+String(p.initial_price??'?')+' '+String(p.currency||'?')+')').join('；'):'未找到或无法列出')+
         '\\n候选查询：'+String(x.candidates_check||'未执行')+
         '\\n注意：候选 Plan 仅供诊断，不能自动替换配置或跳过金额与归属验证。'+
         (professional?'\\n'+JSON.stringify(x,null,2):'');
       return;
     }
     $('v27whopOut').textContent=!x.configured?'尚未配置 Whop Test Plan':
       ('账户归属 '+(x.account_match?'通过':'不匹配')+
        ' · 商品归属 '+(x.product_match?'通过':'不匹配')+
        ' · 一次性收款 '+(x.one_time?'是':'否')+
        ' · '+String(x.base_price??'?')+' '+String(x.currency||'')+
        ' · 测试开关 '+(x.test_enabled?'开启':'关闭')+
        ' · Whop 状态 '+(x.provider_variant_status||'未返回')+
        ' · 可用标志 '+(x.provider_variant_available===null?'未返回':String(x.provider_variant_available))+
        ' · 启用标志 '+(x.provider_variant_active===null?'未返回':String(x.provider_variant_active))+
        ' · 可购买链接 '+(x.provider_purchase_url_available?'存在':'未返回')+
        ' · 发布方式 '+(x.provider_release_method||'未返回')+
        ' · 库存 '+(x.provider_stock_available===null?'未返回':x.provider_stock_available?'可用':'不可用')+
        (professional?'\\n'+JSON.stringify(x,null,2):''));
   }catch{$('v27whopOut').textContent='请求失败，请查看专业调试模式';}
 });
 const keys={
   shopify:['name','note','domain','client_id','client_secret','whop_profile','enabled','use_billing_as_shipping','whop_embed_test_enabled','whop_embed_test_plan_id','storefront_access_token','enable_order_import','enable_webhook_order_sync','variant_mapping'],
   whop:['name','note','account_id','product_id','api_key','webhook_secret','enabled','embed_test_plan_id','sandbox']
 };
 const fieldHelp={
   name:['账户名称','管理后台显示的名称，用于区分不同店铺或 Whop 账户。'],
   note:['备注','记录账户用途、所属店铺或测试环境等信息。'],
   domain:['Shopify 店铺域名','填写店铺原始 myshopify.com 域名，不是自定义商城域名。'],
   client_id:['Shopify 应用 Client ID','Shopify 应用的客户端 ID，用于 API 身份验证。'],
   client_secret:['Shopify 应用 Client Secret','Shopify 应用的私密密钥，用于获取 Admin API 访问令牌。'],
   storefront_access_token:['Storefront API 访问令牌','用于需要 Storefront API 的前台商品、购物车等接口；是否必填取决于所用流程。'],
   whop_profile:['关联 Whop 收款账户','选择店铺使用的 Whop 账户；whop_sandbox_01 为已命名的沙盒账户，whop_01 为正式账户。实际环境以账户 sandbox 配置为准。'],
   enabled:['账户启用状态','true 表示启用，false 表示停用；不会单独开启付款。'],
   use_billing_as_shipping:['账单地址作为收货地址','允许在缺少收货地址时使用账单地址作为候选，仍需按流程确认。'],
   whop_embed_test_enabled:['沙盒结账入口开关','true 启用店铺的 Whop 沙盒结账入口；false 关闭。还需绑定沙盒账户并满足其他运行条件。'],
   whop_embed_test_plan_id:['店铺专用沙盒 Plan ID','可选的店铺级测试 Plan（plan_ 开头）；未配置时使用关联 Whop 账户的默认测试 Plan。'],
   enable_order_import:['订单导入开关','控制允许的 Whop 订单导入流程；开启不代表付款或建单已验证。'],
   enable_webhook_order_sync:['Webhook 自动订单同步开关','控制对应的订单同步流程；仍需签名验证、队列和其他运行条件。'],
   variant_mapping:['商品规格映射','将 Whop Plan ID 对应到 Shopify Variant ID，以便订单关联实际商品。'],
   account_id:['Whop 商户账户 ID','Whop 商户标识，通常以 biz_ 开头。'],
   product_id:['Whop 商品 ID','关联的 Whop 商品标识，通常以 prod_ 开头，须属于对应账户及环境。'],
   api_key:['Whop API 密钥','用于访问对应 Sandbox 或正式环境的 Whop API，请勿公开。'],
   webhook_secret:['Whop Webhook 签名密钥','用于验证 Whop 回调事件的签名；已配置不代表已验证实际回调。'],
   embed_test_plan_id:['Whop 默认沙盒 Plan ID','默认测试 Plan（plan_ 开头）；店铺未单独配置时使用。'],
   sandbox:['Whop 沙盒环境开关','true 使用 Sandbox 测试环境，false 使用正式环境；不等同于店铺结账入口开关。']
 };
 function fieldInfo(key){return Object.hasOwn(fieldHelp,key)?fieldHelp[key]:[key,'暂无中文说明'];}
 const selectedHelp=document.createElement('div');
 selectedHelp.id='v27fieldHelp';
 selectedHelp.style.cssText='margin:4px 0 12px;padding:9px 12px;border:1px solid #dce3ed;border-radius:7px;background:#f8fafc;color:#475569;font-size:12px;line-height:1.55;overflow-wrap:anywhere';
 $('v27field').closest('.v27row').after(selectedHelp);
 function setupFields(){
   const field=$('v27field');
   field.replaceChildren();
   for(const key of keys[$('v27kind').value]){
     const option=document.createElement('option');
     option.value=key;option.textContent=fieldInfo(key)[0]+' · '+key;
     field.append(option);
   }
   field.value=$('v27kind').value==='shopify'?'whop_embed_test_enabled':'name';
   changeField();
 }
 function changeField(){
   const key=$('v27field').value;
   const info=fieldInfo(key);
   selectedHelp.textContent=info[0]+'：'+info[1];
   const input=$('v27keyvalue');
   input.value='';
   const hidden=/secret|api_key|token|client_id/.test(key);
   input.type=hidden?'password':'text';
   input.placeholder=key==='variant_mapping'?'{"plan_ABC123":"12345678901234"}':key==='enabled'||key.endsWith('_enabled')||key==='use_billing_as_shipping'||key==='enable_order_import'||key==='enable_webhook_order_sync'||key==='sandbox'?'true 或 false':'输入新的 '+key;
 }
 $('v27kind').addEventListener('change',setupFields);
 $('v27field').addEventListener('change',changeField);
 setupFields();
 const getToken=()=>{try{return sessionStorage.getItem('shopify-whop-admin-session')||'';}catch{return '';}};
 // Password changes use the established administrator session or emergency recovery token.
 function passwordPanel(recovery){
   const root=document.createElement('details');
   root.id=recovery?'v28recoverPassword':'v28changePassword';
   root.style.cssText='padding:16px;border:1px solid #dce5ef;border-radius:10px;background:#f8fafc;box-sizing:border-box';
   const summary=document.createElement('summary');summary.textContent=recovery?'忘记密码 / 恢复密码':'设置 / 修改后台登录密码';
   root.append(summary);
   const note=document.createElement('p');note.textContent=recovery?'使用原来的 ADMIN_TOKEN 恢复密码。系统不会显示旧密码。若恢复令牌也丢失，请通过 Cloudflare 后台安全重置。':'首次设置可使用当前已登录的原 ADMIN_TOKEN；以后修改需输入当前密码。设置后可使用自己的密码登录，无须每次输入长令牌。';
   note.style.cssText='line-height:1.65;margin:12px 0;color:#475569;font-size:13px';root.append(note);
   const fields=document.createElement('div');fields.style.cssText='display:grid;grid-template-columns:minmax(0,1fr);gap:14px;width:100%;max-width:480px;margin:16px 0';root.append(fields);
   const field=(label,autocomplete)=>{
     const l=document.createElement('label');l.style.cssText='display:flex;flex-direction:column;align-items:stretch;gap:6px;min-width:0;margin:0;font-weight:600;font-size:13px';
     const title=document.createElement('span');title.textContent=label;
     const input=document.createElement('input');input.type='password';input.autocomplete=autocomplete;input.setAttribute('data-sensitive','');input.setAttribute('aria-label',label);input.maxLength=512;
     input.style.cssText='display:block;width:100%;max-width:none;min-width:0;height:42px;margin:0;box-sizing:border-box;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff';
     l.append(title,input);fields.append(l);return input;
   };
   const proof=field(recovery?'原 ADMIN_TOKEN 恢复令牌':'当前密码 / 原 ADMIN_TOKEN','current-password');
   const password=field('新密码（至少6个字符）','new-password');password.minLength=6;password.maxLength=128;password.placeholder='数字、字母、中文或符号均可';
   const confirm=field('再次输入新密码','new-password');confirm.maxLength=128;confirm.placeholder='再次输入相同密码';
   proof.placeholder=recovery?'输入原 ADMIN_TOKEN':'输入当前密码，首次设置可留空';
   const guidance=document.createElement('p');guidance.style.cssText='font-size:12px;color:#64748b;margin:0;line-height:1.5';guidance.textContent='不要求大小写或特殊符号。建议使用更长且不重复的密码，避免常见数字组合。';fields.append(guidance);
   const visibility=document.createElement('label');visibility.style.cssText='display:flex;align-items:center;gap:8px;cursor:pointer;font-size:13px';
   const show=document.createElement('input');show.type='checkbox';show.style.cssText='width:16px;height:16px;margin:0;flex:none';show.setAttribute('aria-label','显示密码');
   show.addEventListener('change',()=>{for(const input of [proof,password,confirm])input.type=show.checked?'text':'password';});visibility.append(show,document.createTextNode('显示密码'));fields.append(visibility);
   const save=document.createElement('button');save.type='button';save.textContent=recovery?'重置密码':'保存新密码';
   const feedback=document.createElement('p');feedback.setAttribute('role','status');
   save.addEventListener('click',async()=>{
     if(Array.from(password.value).length<6||password.value.length>128||!password.value.trim()||password.value!==confirm.value){feedback.textContent='请输入至少6个字符的相同新密码，不能全为空白。';return;}
     const t=getToken(),value=proof.value||(!recovery&&!t.startsWith('mgr1.')?t:'');
     if(!value){feedback.textContent='请输入当前密码或原恢复令牌。';return;}
     save.disabled=true;feedback.textContent='正在安全保存密码校验值…';
     try{
       const r=await fetch('/admin/auth/'+(recovery?'recover':'change'),{method:'POST',cache:'no-store',redirect:'error',
         headers:{'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:{})},
         body:JSON.stringify({proof:value,new_password:password.value})});
       let result;
       try{result=await r.json();}catch{feedback.textContent='密码接口返回异常（HTTP '+r.status+'），保存结果未确认，请先核对新密码。';return;}
       if(r.ok&&result.accepted===true){
         feedback.textContent='Cloudflare 已接受密码更新，尚需部署生效。可使用新密码登录；原 ADMIN_TOKEN 仍可用于紧急恢复。';
         proof.value='';password.value='';confirm.value='';show.checked=false;for(const input of [proof,password,confirm])input.type='password';
       }else feedback.textContent=[String(result.error||'保存失败'),result.reason,Number.isInteger(result.http_status)?'HTTP '+result.http_status:'',Array.isArray(result.cloudflare_error_codes)&&result.cloudflare_error_codes.length?'Cloudflare '+result.cloudflare_error_codes.join(', '):''].filter(Boolean).join(' · ');
     }catch{feedback.textContent='保存请求未收到响应，请点击验证新密码，不要重复保存。';}
     finally{save.disabled=false;}
   });
   save.style.cssText='margin:0;min-width:140px;padding:10px 18px;border-radius:8px';feedback.style.cssText='margin:10px 0 0;line-height:1.5;overflow-wrap:anywhere';
   const verify=document.createElement('button');verify.type='button';verify.textContent='验证新密码';verify.style.cssText='margin:0 0 0 8px;padding:10px 18px;border-radius:8px';
   verify.addEventListener('click',async()=>{
     if(Array.from(password.value).length<6||password.value.length>128){feedback.textContent='请在新密码框输入要验证的密码。';return;}
     verify.disabled=true;save.disabled=true;feedback.textContent='正在检查当前线上密码是否已生效…';
     try{
       const r=await fetch('/admin/auth/login',{method:'POST',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:password.value})});
       const result=await r.json();
       if(r.ok&&typeof result.session_token==='string'){
         feedback.textContent='新密码已确认生效，可以正常登录。当前会话保持不变。';
         proof.value='';password.value='';confirm.value='';show.checked=false;for(const input of [proof,password,confirm])input.type='password';
       }else feedback.textContent=r.status===401?'当前线上密码尚不匹配；若刚保存，请先确认部署生效。':String(result.error||'无法确认密码')+' · HTTP '+r.status;
     }catch{feedback.textContent='无法连接密码验证接口；当前登录状态未改变。';}
     finally{verify.disabled=false;save.disabled=false;}
   });
   root.append(save,verify,feedback);return root;
 }
 if(loginSection)loginSection.append(passwordPanel(true));
 const passwordSettings=document.createElement('section');passwordSettings.id='v28passwordSettings';passwordSettings.className='v130-section';
 const passwordHeading=document.createElement('h2');passwordHeading.textContent='后台登录安全';
 passwordSettings.append(passwordHeading,passwordPanel(false));$('accounts').prepend(passwordSettings);
 $('token').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('login').click();}});
 new MutationObserver(()=>{if($('accounts').hidden){for(const input of passwordSettings.querySelectorAll('input'))input.value='';}}).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
 // Safe, authenticated credential metadata. Never prefill secret values.
 const registry=document.createElement('div');
 registry.id='v101credentialRegistry';
 registry.style.cssText='padding:12px;border:1px solid #dce3ed;border-radius:10px;margin:12px 0;background:#f8fafc';
 registry.innerHTML='<h3>现有账户与密钥识别</h3>'+
   '<p>选择账户查看各字段的保存状态。密钥只显示「已配置」与辨识码；不会返回原值、末尾字符或复制密钥。</p>'+
   '<label>已配置账户 <select id="v101account"></select></label> '+
   '<button type="button" id="v101reload">刷新已保存配置</button>'+
   '<div id="v101status" role="status">登录后读取配置</div>'+
   '<div style="margin:8px 0"><button type="button" id="v101discover">自动读取官方资料（只读）</button><div id="v101discoverOut" role="status" style="white-space:pre-wrap;overflow-wrap:anywhere"></div></div>'+
   '<div id="v101fields" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;margin-top:10px"></div>'+
   '<details id="v101advanced" style="margin-top:12px"><summary>高级配置（按需展开）</summary><div id="v101advancedFields" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;margin-top:10px"></div></details>';
 container.insertBefore(registry,container.firstElementChild?.nextSibling||null);
 let inventory=null;
 const accountSelect=$('v101account'),fieldOutput=$('v101fields'),
   registryStatus=$('v101status');
 function refreshConfirmAccounts(entries=[]){
   const select=$('v27confirm');
   select.replaceChildren();
   const placeholder=document.createElement('option');
   placeholder.value='';placeholder.textContent='请选择要确认的账户';
   select.append(placeholder);
   for(const entry of entries){
     const option=document.createElement('option');
     option.value=entry.id;option.textContent=(entry.name||entry.id)+' · '+entry.id;
     select.append(option);
   }
   select.value='';
 }
 function displayInventory(){
   fieldOutput.replaceChildren();$('v101advancedFields').replaceChildren();$('v101advanced').open=false;$('v101discoverOut').replaceChildren();$('v101discover').disabled=true;
   const kind=$('v27kind').value;
   const entries=kind==='shopify'?inventory?.stores:inventory?.whops;
   refreshConfirmAccounts(entries||[]);
   const chosen=entries?.find(x=>x.id===accountSelect.value);
   if(!chosen){registryStatus.textContent='请选择已配置的账户';return;}
   registryStatus.textContent='账户 '+chosen.id+' · '+(chosen.name||chosen.id)+
     ' · 只显示字段状态，不显示原始密钥';
   $('v27id').value=chosen.id;
   $('v27confirm').value='';$('v101discover').disabled=false;
   for(const [field,state] of Object.entries(chosen.fields||{})){
     const row=document.createElement('div');
     row.style.cssText='padding:10px;border:1px solid #e2e8f0;background:white;border-radius:7px;display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-width:0';
     const info=fieldInfo(field);
     const title=document.createElement('strong');title.textContent=info[0];
     title.style.cssText='font-size:14px;color:#172333;overflow-wrap:anywhere';
     const fieldName=document.createElement('div');fieldName.textContent=field;
     fieldName.style.cssText='font-size:12px;color:#64748b;overflow-wrap:anywhere;max-width:100%';
     const description=document.createElement('div');description.textContent=info[1];
     description.style.cssText='font-size:12px;color:#475569;line-height:1.55;overflow-wrap:anywhere;flex:1';
     const detail=document.createElement('div');
     detail.style.cssText='font-size:12px;color:#536579;overflow-wrap:anywhere';
     if(state.fingerprint)detail.textContent='已配置 · 识别码 '+state.fingerprint;
     else if(!state.configured)detail.textContent='未配置';
     else if(field==='variant_mapping')detail.textContent=
       '已配置 · '+(state.count||0)+' 项映射';
     else detail.textContent='当前值：'+String(state.value);
     const use=document.createElement('button');
     use.type='button';use.textContent='更新此字段';
     use.style.cssText='margin-top:5px;font-size:12px;align-self:flex-start';
     use.addEventListener('click',()=>{
       $('v27field').value=field;changeField();
       $('v27message').textContent='准备更新 '+chosen.id+' 的 '+field+
         '。已保存密钥不会预填；请在下方输入新值。';
       $('v27keyvalue').focus();
     });
     row.append(title,fieldName,description,detail,use);
     const advanced=['storefront_access_token','whop_embed_test_plan_id','embed_test_plan_id','variant_mapping','use_billing_as_shipping'].includes(field);
     (advanced?$('v101advancedFields'):fieldOutput).append(row);
   }
   if(kind==='shopify'){
     const card=document.createElement('div');card.id='v101DeploymentTokenCard';
     card.style.cssText='padding:10px;border:1px solid #e2e8f0;background:white;border-radius:7px;display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-width:0';
     const title=document.createElement('strong');title.textContent='Shopify 部署 Access Token';
     const desc=document.createElement('div');desc.style.cssText='font-size:12px;color:#475569;flex:1';desc.textContent='Service Account Token，用于应用及主题扩展发布。到期后可单独更新；不是 Storefront API Token。相同应用的店铺共享此部署凭证。';
     const status=document.createElement('div');status.setAttribute('role','status');status.textContent='正在检查配置…';
     const edit=document.createElement('button');edit.type='button';edit.textContent='更新此字段';
     const input=document.createElement('input');input.type='password';input.autocomplete='off';input.maxLength=3000;input.placeholder='输入新的 Service Account Token';input.setAttribute('aria-label','新的 Shopify 部署 Access Token');input.hidden=true;
     const save=document.createElement('button');save.type='button';save.textContent='安全保存';save.hidden=true;
     const cancel=document.createElement('button');cancel.type='button';cancel.textContent='取消';cancel.hidden=true;
     const session=getToken(),active=()=>card.isConnected&&!$('accounts').hidden&&accountSelect.value===chosen.id&&$('v27kind').value==='shopify'&&getToken()===session;
     const url='/admin/shopify-deployment-token?id='+encodeURIComponent(chosen.id);
     const read=async()=>{try{const response=await fetch(url,{cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+session},signal:AbortSignal.timeout(10000)});const data=await response.json();if(active())status.textContent=response.ok?(data.configured?'已配置（有效期及授权需另行验证）':'未配置'):'状态读取失败 HTTP '+response.status;}catch{if(active())status.textContent='无法确认配置状态';}};
     const close=()=>{input.value='';input.hidden=save.hidden=cancel.hidden=true;edit.hidden=false;};
     edit.addEventListener('click',()=>{if(!active())return;edit.hidden=true;input.hidden=save.hidden=cancel.hidden=false;input.focus();});
     cancel.addEventListener('click',close);
     save.addEventListener('click',async()=>{if(!active())return;const value=input.value.trim();if(value.length<20||value.length>3000||/\s/.test(value)){status.textContent='请输入有效的新部署 Token';return;}if(!window.confirm('确认更新 '+chosen.id+' 对应 Shopify 应用的部署 Token？同一应用共享此凭证，不会修改付款或 Storefront Token。'))return;save.disabled=true;try{const response=await fetch(url,{method:'POST',cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+session,'Content-Type':'application/json'},body:JSON.stringify({confirm:chosen.id,token:value}),signal:AbortSignal.timeout(60000)});const data=await response.json();if(!active())return;if(response.ok&&data.success){close();status.textContent='保存请求已接受；请刷新状态并在自检验证发布授权。';}else status.textContent='保存未确认 HTTP '+response.status+'；请核对配置后再操作。';}catch{if(active())status.textContent='保存结果未知，请刷新状态确认，勿重复提交。';}finally{save.disabled=false;}});
     card.append(title,desc,status,edit,input,save,cancel);fieldOutput.append(card);void read();
   }
 }
 function updateAccountOptions(){
   const kind=$('v27kind').value;
   const entries=kind==='shopify'?inventory?.stores:inventory?.whops;
   const preferred=accountSelect.value||$('v27id').value;
   accountSelect.replaceChildren();
   for(const item of entries||[]){
     const option=document.createElement('option');
     option.value=item.id;
     option.textContent=(item.name||item.id)+' ('+item.id+')';
     accountSelect.append(option);
   }
   if((entries||[]).some(x=>x.id===preferred))accountSelect.value=preferred;
   const accountIdSelect=$('v27id');
   const savedId=accountIdSelect.value;
   accountIdSelect.replaceChildren();
   const placeholder=document.createElement('option');
   placeholder.value='';placeholder.textContent='选择现有账户';
   accountIdSelect.append(placeholder);
   for(const entry of entries||[]){
     const option=document.createElement('option');
     option.value=entry.id;
     option.textContent=(entry.name||entry.id)+' · '+entry.id;
     accountIdSelect.append(option);
   }
   if((entries||[]).some(x=>x.id===savedId)) accountIdSelect.value=savedId;
   else if((entries||[]).length===1) accountIdSelect.value=entries[0].id;
   displayInventory();
 }
 async function refreshCredentialInventory(snapshot=null){
   if($('accounts').hidden)return;
   registryStatus.textContent='正在读取已配置字段…';
   try {
     if(Array.isArray(snapshot?.stores)&&Array.isArray(snapshot?.whops))inventory=snapshot;
     else {
       const res=await fetch('/admin/credentials/inventory',{
         cache:'no-store',headers:{Authorization:'Bearer '+getToken()}});
       if(!res.ok)throw Error('Unauthorized');
       inventory=await res.json();
     }
     updateAccountOptions();
     const pick=$('v108WhopBinding');if(pick){const selected=pick.value;pick.replaceChildren();const blank=document.createElement('option');blank.value='';blank.textContent='暂不绑定（可稍后关联）';pick.append(blank);for(const entry of inventory.whops||[]){const o=document.createElement('option');o.value=entry.id;o.textContent=(entry.name||entry.id)+' · '+entry.id;pick.append(o);}pick.value=selected;const bound=$('v108Inputs').querySelector('input[data-field="whop_profile"]');if(bound)bound.value=pick.value;}
   }catch{
     inventory=null;accountSelect.replaceChildren();fieldOutput.replaceChildren();refreshConfirmAccounts();
     registryStatus.textContent='无法读取密钥状态，请确认管理员已登录';
   }
 }
 // After a write, confirm the exact deployed revision, not merely HTTP 200
 // from Cloudflare. Read-only polling never repeats a mutation.
 let credentialSyncActive=false;
 async function syncCredentialViews(kind,id,result,notify){
   credentialSyncActive=true;
   try{
     const delays=[0,300,700,1200,2000,3000,4000,5000,6000,8000];
     let confirmed=null;
     for(const delay of delays){
       if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
       if($('accounts').hidden||!getToken())return false;
       notify('Cloudflare 已接受操作，正在自动确认新配置…');
       try{
         const r=await fetch('/admin/credentials/inventory',{cache:'no-store',
           headers:{Authorization:'Bearer '+getToken()},signal:AbortSignal.timeout(5000)});
         if(r.status===401||r.status===403)break;
         if(!r.ok)continue;
         const data=await r.json();
         const entries=kind==='shopify'?data.stores:data.whops;
         if(!Array.isArray(entries))continue;
         const entry=entries.find(x=>x.id===id);
         if(result.deleted===true?!entry:!!entry&&typeof result.expected_revision==='string'&&entry.revision===result.expected_revision){
           confirmed=data;break;
         }
       }catch{}
     }
     if(!confirmed){
       notify('Cloudflare 已接受操作，但尚未确认新配置生效。请稍后刷新配置核对，勿重复提交。');
       v114Toast('配置尚未确认生效，请勿重复提交','warning');
       return false;
     }
     // All configuration-derived views share the same verified snapshot.
     const asConfig=entries=>entries.map(e=>({id:e.id,name:e.name,...Object.fromEntries(
       Object.entries(e.fields||{}).filter(([,v])=>Object.hasOwn(v,'value')).map(([k,v])=>[k,v.value]))}));
     const configSnapshot={stores:asConfig(confirmed.stores),whops:asConfig(confirmed.whops)};
     document.dispatchEvent(new CustomEvent('v27-config-confirmed',{detail:configSnapshot}));
     await refreshCredentialInventory(confirmed);
     await Promise.all([v108Load(confirmed),refreshBindings(configSnapshot),loadThemeStores(configSnapshot),loadSandboxStores(configSnapshot)]);
     const syncOutput=$('v29syncOutput');
     if(syncOutput?.textContent.trim()){
       syncOutput.textContent='账户配置已更新，正在重新读取付款接入状态…';
       $('v29checkSync').click();
     }
     notify('已确认新配置生效，账户与关联列表已自动更新。');
     v114Toast('配置已生效，页面已同步','success');
     if(result.deleted!==true){window.alert('保存成功！新配置已确认生效，账户及关联列表已自动刷新。');}
     return true;
   }finally{credentialSyncActive=false;}
 }
 $('v27id').addEventListener('change',()=>{
   accountSelect.value=$('v27id').value;
   $('v27confirm').value='';
   displayInventory();
 });
 accountSelect.addEventListener('change',displayInventory);
 $('v101discover').addEventListener('click',async()=>{
   const kind=$('v27kind').value,id=accountSelect.value,token=getToken(),button=$('v101discover'),out=$('v101discoverOut');
   if(!id||!token)return;
   const active=()=>$('v27kind').value===kind&&accountSelect.value===id&&getToken()===token&&!$('accounts').hidden;
   button.disabled=true;out.textContent='正在读取官方资料…';
   try{
     const r=await fetch('/admin/credentials/'+(kind==='whop'?'whop-discover':'shopify-discover'),{method:'POST',cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({saved_id:id})});
     const data=await r.json();if(!active())return;
     if(!r.ok||data.ok!==true){out.textContent='读取失败 HTTP '+r.status+'。检查保存的凭证、环境及读取权限；原配置未修改。';return;}
     const name=kind==='whop'?data.account.title:data.shop.name;
     const current=(kind==='whop'?inventory?.whops:inventory?.stores)?.find(x=>x.id===id);
     const match=kind!=='whop'||current?.fields?.account_id?.value===data.account.id;
     out.textContent=kind==='whop'?'官方账户：'+name+' · '+data.account.id+'。'+(match?'账户归属一致。':'账户 ID 不匹配，请核对密钥，不要覆盖原绑定。'):'官方店铺：'+name+' · '+data.shop.domain;
     if(match&&name){
       const nameButton=document.createElement('button');nameButton.type='button';nameButton.textContent='使用官方名称';
       nameButton.addEventListener('click',()=>{if(!active())return;$('v27field').value='name';changeField();$('v27keyvalue').value=name;$('v27message').textContent='已填充官方名称，确认账户后手动保存。';});
       out.append(document.createElement('br'),nameButton);
     }
     if(kind==='whop'&&match){
       const label=document.createElement('label');label.textContent='官方产品列表（仅核对）';
       const pick=document.createElement('select');
       for(const p of data.products){const option=document.createElement('option');option.value=p.id;option.textContent=(p.title||'未命名产品')+' · '+p.id;pick.append(option);}
       const saved=current?.fields?.product_id?.value;
       if(data.products.some(p=>p.id===saved))pick.value=saved;
       label.append(pick);out.append(label,document.createTextNode(data.products.some(p=>p.id===saved)?' 已保存产品存在于列表。':' 已保存产品不在列表中，请人工核对。'));
     }
   }catch{if(active())out.textContent='读取失败，原配置未修改。';}
   finally{if(active())button.disabled=false;}
 });
 $('v27kind').addEventListener('change',updateAccountOptions);
 $('v101reload').addEventListener('click',refreshCredentialInventory);
 if(loginSection)new MutationObserver(()=>{
   if(!$('accounts').hidden)refreshCredentialInventory();
   else{inventory=null;fieldOutput.replaceChildren();accountSelect.replaceChildren();refreshConfirmAccounts();}
 }).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
 if(!$('accounts').hidden)refreshCredentialInventory();
 async function checkWrite(){
   if($('accounts').hidden)return;
   try {
     const result=await fetch('/admin/credentials/status',{cache:'no-store',headers:{Authorization:'Bearer '+getToken()}});
     const data=await result.json();
     const ready=result.ok && data.write_enabled===true;
     $('v27save').disabled=!ready;
     $('v27writeReady').textContent=ready?'加密保存通道已启用':'仅查看模式：需在 Cloudflare 配置独立的管理 API 令牌才可在线保存。';
   }catch{
     $('v27writeReady').textContent='未能验证在线保存权限。可以继续使用 Cloudflare 后台。';
   }
 }
 $('v27save').addEventListener('click',async()=>{
   if(credentialSyncActive)return;
   const kind=$('v27kind').value,id=$('v27id').value.trim(),confirm=$('v27confirm').value.trim(),key=$('v27field').value;
   let value=$('v27keyvalue').value;
   if(!id||id!==confirm){$('v27message').textContent='请选择与上方一致的确认账户 ID';v114Toast($('v27message').textContent,'error');return;}
   if(value===''){ $('v27message').textContent='新值不能留空';v114Toast($('v27message').textContent,'error');return;}
   if(key==='variant_mapping'){
     try{
       const parsed=JSON.parse(value);
       if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))
         throw Error('not an object');
       value=parsed;
     }catch{
       $('v27message').textContent='商品映射必须是 JSON 对象，例如 {"plan_ABC123":"12345678901234"}';v114Toast($('v27message').textContent,'error');
       return;
     }
   }
   if(['enabled','use_billing_as_shipping','whop_embed_test_enabled','enable_order_import','enable_webhook_order_sync','sandbox'].includes(key)){
     if(value!=='true'&&value!=='false'){$('v27message').textContent='布尔值只能是 true 或 false';v114Toast($('v27message').textContent,'error');return;}
     value=value==='true';
   }
   if(!window.confirm('确定修改 '+id+' 的 '+key+'？这会更新 Cloudflare 加密 Secret。'))return;
   credentialSyncActive=true;
   $('v27save').disabled=true;
   $('v27message').textContent='保存中…';
   try{
     const response=await fetch('/admin/credentials/upsert',{
       method:'POST',headers:{Authorization:'Bearer '+getToken(),'Content-Type':'application/json'},
       cache:'no-store',body:JSON.stringify({kind,id,confirm,patch:{[key]:value}})
     });
     const data=await response.json();
     if(response.ok&&data.success===true){
       await syncCredentialViews(kind,id,data,message=>{$('v27message').textContent=message;});
     }else{
       $('v27message').textContent=data.error||'保存失败';
       v114Toast('修改保存失败：'+(data.error||'请求失败'),'error');
     }
   }catch{
     $('v27message').textContent='网络异常，无法确认是否保存，请先在 Cloudflare 后台核查，勿反复提交。';v114Toast($('v27message').textContent,'warning');
   }finally{
     credentialSyncActive=false;
     $('v27keyvalue').value='';
     $('v27confirm').value='';
     await checkWrite();
   }
 });

 // V108 unified Shopify + Whop account registry.
 const accountsPanel=document.createElement('section');
 accountsPanel.id='v108AccountRegistry';
 accountsPanel.style.cssText='padding:18px;background:#fff;border:1px solid #dce3ed;border-radius:12px;margin:14px 0';
 accountsPanel.innerHTML='<h2>Shopify / Whop 多账户管理 <small id="v113LayoutBuild" style="font-size:11px;color:#64748b;font-weight:400">三列界面 v113 · 2026-11-27</small></h2>'+
  '<p>区分内部编号与官方账户标识。每个账户都支持备注，已有密钥绝不会回显。</p>'+
  
  '<div class="v110columns" id="v110columns" data-layout-version="v113-three-column">'+
  '<section class="v110column"><h3>Shopify 店铺</h3><div id="v110Shopify" class="v110stack"></div></section>'+
  '<section class="v110column"><h3>Whop 账户</h3><div id="v110Whop" class="v110stack"></div></section>'+
  '<section class="v110column"><h3>店铺关联</h3><div id="v110Associations" class="v110stack"></div></section>'+
  '</div>'+
  '<details><summary style="cursor:pointer;font-weight:650">添加 Shopify 店铺或 Whop 收款账户</summary>'+
  '<p>新增 Whop 及已关联 Whop 的 Shopify 店铺默认启用；未关联店铺暂时停用。启用账户不等于开启正式付款。</p>'+
  '<div class="v27row"><label>账户类型<select id="v108Kind"><option value="whop">Whop</option><option value="shopify">Shopify</option></select></label>'+
  '</div>'+
  '<div id="v108Inputs" class="v27row"></div>'+
  '<details id="v108IdentityDetails"><summary>自动生成的名称和内部编号 / 可选备注</summary><div class="v27row"><label>内部编号<input id="v108Id" placeholder="自动生成，可修改" autocomplete="off"></label><label>显示名称<input id="v108Name" placeholder="自动读取，可修改"></label></div><div class="v27row"><label>备注（可选，最多160字）<input id="v108Note" maxlength="160" placeholder="用途 / 所属店铺 / 负责人"></label></div></details>'+
  '<p><button type="button" id="v108Add" disabled>安全新增</button></p>'+
  '<p id="v108Feedback" role="status" aria-live="polite"></p></details>';
 $('accounts').insertBefore(accountsPanel,$('v27secrets'));
 // Operation feedback popups.
 const v114Toasts=document.createElement('div');
 v114Toasts.style.cssText='position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:2147483647;display:grid;justify-items:center;gap:12px;width:min(460px,calc(100vw - 32px));pointer-events:none';
 v114Toasts.setAttribute('aria-live','polite');document.body.append(v114Toasts);
 function v114Toast(message,type='success'){
   const node=document.createElement('div');node.setAttribute('role',type==='error'?'alert':'status');
   node.style.cssText='pointer-events:auto;display:flex;align-items:start;gap:10px;width:100%;padding:17px 20px;border:1px solid '+(type==='error'?'#e9a5a5':type==='warning'?'#edcf93':'#a9dabc')+';border-radius:12px;background:white;color:#203149;box-shadow:0 14px 45px #10243a40;font-size:15px;line-height:1.6;overflow-wrap:anywhere';
   const text=document.createElement('span');text.textContent=(type==='error'?'✕ ':type==='warning'?'! ':'✓ ')+String(message);
   const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','关闭提示');
   close.style.cssText='margin-left:auto;background:none;border:0;padding:0;color:#64748b;font-size:18px;cursor:pointer';
   close.addEventListener('click',()=>node.remove());node.append(text,close);v114Toasts.prepend(node);
   while(v114Toasts.children.length>4)v114Toasts.lastElementChild.remove();
   setTimeout(()=>node.remove(),type==='error'?7000:4500);
 }
 function v111CloudflareError(result) {
   const error=String(result?.error||'保存失败');
   if(!result?.reason)return error;
   const hints={
     CLOUDFLARE_TOKEN_AUTH_FAILED:'Cloudflare Token 无法认证。检查 Worker 的管理 Token 是否为完整有效值。',
     CLOUDFLARE_PERMISSION_DENIED:'Cloudflare Token 无权修改 Worker Secrets。检查账户与 Workers Scripts 编辑权限。',
     CLOUDFLARE_ACCOUNT_OR_WORKER_NOT_FOUND:'Cloudflare 账户 ID 或 Worker 名称不匹配，或 Token 无法访问该 Worker。',
     CLOUDFLARE_SECRET_REQUEST_INVALID:'Cloudflare 拒绝了请求格式，请检查部署版本。',
     CLOUDFLARE_RATE_LIMIT:'Cloudflare 请求过于频繁，请稍后手动重试。',
     CLOUDFLARE_WRITE_REJECTED:'Cloudflare 拒绝更新，请查看下方安全错误码。'
   };
   return (hints[result.reason]||error)+' HTTP '+String(result.cloudflare_http_status||'?')+
     '；Cloudflare 错误码 '+(Array.isArray(result.cloudflare_error_codes)?
       result.cloudflare_error_codes.join(','):'未知')+'。';
 }
 const v108Fields={
   whop:[['api_key','Sandbox / 正式 API Key'],['webhook_secret','Webhook Signing Secret'],['account_id','Whop 官方 Account ID (自动获取)'],['product_id','Product ID (自动获取)'],
     ['embed_test_plan_id','测试 Plan（可选）']],
   shopify:[['domain','myshopify.com 域名'],['client_id','Shopify Client ID'],
     ['client_secret','Client Secret'],['deployment_token','Shopify 部署 Token（Service Account Token，可选）'],['whop_profile','绑定的 Whop 收款账户']]
 };
 const whopPermissionGroups=[['Checkout configurations',['Read checkout configurations','Create checkout configurations']],['Company',['Read company balance','Read business information']],['Members',['Read members']],['Payments',['Read payments','Charge payments','Read changes to payments']],['Plans',['Read plans','Create plans']],['Products',['Read products','Create products','Update products']]];
 function whopPermissionGuide(){
   const d=document.createElement('details');d.className='v135-help';d.style.gridColumn='1/-1';
   const h=document.createElement('summary');h.textContent='Whop API 权限清单（13 项已联测参考）';
   const p=document.createElement('p');p.textContent='请在 Whop Developer → API Keys 核对。此为成功联测的权限组合，不代表逐项验证的最低权限。Create plans 和 Charge payments 尤其关键；只读自检不能证明写入权限。';d.append(h,p);
   for(const [group,permissions] of whopPermissionGroups){const label=document.createElement('strong');label.textContent=group;d.append(label);const list=document.createElement('ul');for(const permission of permissions){const item=document.createElement('li');item.textContent=permission;if(['Create plans','Charge payments'].includes(permission))item.style.fontWeight='700';list.append(item);}d.append(list);}
   const copy=document.createElement('button');copy.type='button';copy.textContent='复制 13 项权限清单';copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(whopPermissionGroups.flatMap(x=>x[1]).join(String.fromCharCode(10)));v114Toast('权限清单已复制');}catch{v114Toast('复制失败，请手动复制','error');}});d.append(copy);return d;
 }
 const v135Help={
    deployment_token:['部署 Token 从哪里获取？','Shopify Settings → Security → Organization service account → Access token。用于应用及主题扩展发布；可留空，之后在自检补充。Storefront Token 由程序自动处理。'],
   id:['内部编号从哪里来？','这是你自己创建的管理编号，不需要在 Shopify 或 Whop 查找。Whop 可用 whop_sandbox_02，Shopify 可用 store_02；同类型不能重复。'],
   account_id:['如何获取 Whop biz_ Account ID？','进入对应环境的 Whop 后台（Sandbox 与正式环境分开）→ 切换正确公司 → Developer / API 设置或公司详情，找到 Company / Account ID（以 biz_ 开头）。必须与创建 API Key 的公司一致。'],
   product_id:['如何获取 Whop Product ID？','Whop 对应环境 → Products → 进入要用于结账的产品 → 查找 Product ID（prod_ 开头）。不要把 Plan ID（plan_）填在这里。'],
   api_key:['Sandbox / 正式 API Key 在哪里创建？','Whop 对应环境 → Developer → API Keys，创建该公司所属的密钥，请核对 13 项已联测参考权限，尤其是 Create plans 和 Charge payments。Sandbox 密钥只能用于 Sandbox；密钥只填写在本页面，不要发在聊天或截图中。'],
   webhook_secret:['Webhook Secret 在哪里获取？','Whop 对应环境 → Developer → Webhooks → 创建或打开对应 Endpoint → Signing Secret。不要把 API Key 或 Webhook URL 填入此字段。未配置签名校验前，不启用自动订单同步。'],
   embed_test_plan_id:['测试 Plan ID（可选）从哪里获取？','Whop 对应环境 → Products → 当前产品 → Plans / Variants，复制 plan_ 开头的 ID。这是固定金额的测试 Plan，动态购物车总金额不应直接复用 $1 Plan。'],
   domain:['Shopify 域名从哪里获取？','Shopify 管理后台 → Settings → Domains，复制以 .myshopify.com 结尾的店铺永久域名，不包含 https:// 或 /admin。'],
   client_id:['Shopify Client ID 在哪里获取？','Shopify Dev Dashboard → Apps → 当前 App → Settings / Credentials，复制 Client ID。它不是店铺域名或 App Proxy ID。'],
   client_secret:['Shopify Client Secret 在哪里获取？','Shopify Dev Dashboard → Apps → 当前 App → Settings / Credentials，查看或生成 Client Secret。只在此页面安全填写，切勿提交到 GitHub。'],
   storefront_access_token:['如何获取 Storefront API 令牌？','首次接入时自动检测当前应用是否有唯一具备商品及购物车权限的令牌；若无法自动获取，在 Shopify 后台对应应用或 Headless 销售渠道取得 Storefront API access token 并在此填写。不要填写 Admin API token。'],
   whop_profile:['绑定哪个 Whop 账户？','可暂不绑定，保存后在店铺关联页面选择。']
 };
 const v135InsertHelp=(input,key)=>{
   const detail=v135Help[key];
   if(!input||!detail||input.closest('label')?.nextElementSibling?.classList.contains('v135-help'))return;
   const d=document.createElement('details');d.className='v135-help';
   const title=document.createElement('summary');title.textContent=detail[0];
   const explanation=document.createElement('p');explanation.textContent=detail[1];
   d.append(title,explanation);
   input.closest('label')?.after(d);
 };
 for(const [id,key] of [['v108Id','id']])v135InsertHelp($(id),key);
 function v108Required(label,control,required=true){
   if(!label||!control)return;
   let star=label.querySelector('[data-v108-required]');
   if(!star){star=document.createElement('span');star.dataset.v108Required='true';star.textContent=' *';star.style.cssText='color:#c62828;font-weight:700;margin-left:3px';star.setAttribute('aria-hidden','true');label.insertBefore(star,label.querySelector('input,select'));}
   star.hidden=!required;control.required=required;control.setAttribute('aria-required',String(required));
 }
 function v108Draw(){
   const root=$('v108Inputs');root.replaceChildren();root.dataset.storefrontAuto='';
   for(const [key,title] of v108Fields[$('v108Kind').value]){
     const label=document.createElement('label');
     label.textContent=title;
     const input=document.createElement('input');
     input.dataset.field=key;
     input.type=/secret|key|client_id|token/.test(key)?'password':'text';
     input.autocomplete='off';
     label.append(input);root.append(label);
     if(['api_key','webhook_secret','domain','client_id','client_secret'].includes(key))v108Required(label,input);
     v135InsertHelp(input,key);
   }
   if($('v108Kind').value==='shopify'){
     const domain=root.querySelector('input[data-field="domain"]'),client=root.querySelector('input[data-field="client_id"]'),secret=root.querySelector('input[data-field="client_secret"]');
     const bound=root.querySelector('input[data-field="whop_profile"]');
     const storefront=root.querySelector('input[data-field="deployment_token"]');
     const tokenLabel=storefront.closest('label');
     const tokenHelp=tokenLabel.nextElementSibling;
     const tokenNote=document.createElement('p');tokenNote.id='v108StorefrontStatus';tokenNote.style.gridColumn='1/-1';tokenNote.textContent='Storefront API 令牌由程序自动获取或创建，无需手动填写。';tokenLabel.before(tokenNote);tokenLabel.hidden=false;storefront.placeholder='可选：填写 Service Account Access Token';v108Required(tokenLabel,storefront,false);
     const pick=document.createElement('select');pick.id='v108WhopBinding';pick.setAttribute('aria-label','选择已有 Whop 账户');
     const populate=()=>{const selected=bound.value;pick.replaceChildren();const blank=document.createElement('option');blank.value='';blank.textContent='暂不绑定（可稍后关联）';pick.append(blank);for(const entry of inventory?.whops||[]){const o=document.createElement('option');o.value=entry.id;o.textContent=(entry.name||entry.id)+' · '+entry.id;pick.append(o);}pick.value=selected;bound.value=pick.value;};
     populate();bound.type='hidden';bound.before(pick);v108Required(bound.closest('label'),pick,false);pick.addEventListener('change',()=>{bound.value=pick.value;});
     const area=document.createElement('div');area.style.gridColumn='1/-1';const button=document.createElement('button');button.type='button';button.id='v108ShopifyDiscover';button.textContent='自动读取店铺资料';const status=document.createElement('p');status.setAttribute('role','status');area.append(button,status);root.append(area);
     let rev=0,autoName='',autoId='';for(const input of [domain,client,secret])input.addEventListener('input',()=>{rev++;button.disabled=false;status.textContent='';tokenLabel.hidden=false;v108Required(tokenLabel,storefront,false);tokenNote.textContent='Storefront API 令牌由程序自动获取或创建，无需手动填写。';root.dataset.storefrontAuto='';if($('v108Name').value===autoName)$('v108Name').value='';if($('v108Id').value===autoId)$('v108Id').value='';autoName='';autoId='';});
     button.addEventListener('click',async()=>{const current=++rev,token=getToken(),payload={domain:domain.value.trim().toLowerCase().replace(/^https?:\/\//,'').replace(/\/+$/,''),client_id:client.value.trim(),client_secret:secret.value.trim()};domain.value=payload.domain;if(!payload.domain||!payload.client_id||!payload.client_secret){status.textContent='请填写域名及应用凭证';return;}button.disabled=true;status.textContent='正在读取店铺资料…';const active=()=>current===rev&&button.isConnected&&token===getToken()&&!$('accounts').hidden;try{const r=await fetch('/admin/credentials/shopify-discover',{method:'POST',cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(payload)});const d=await r.json();if(!active())return;if(!r.ok||!d.ok){status.textContent='读取失败 HTTP '+r.status+'；'+(d.error==='Unauthorized'?'请重新登录管理后台。':'请检查应用安装及认证，'+(d.provider_http_status?'Shopify HTTP '+d.provider_http_status:'未取得上游状态')+'。');return;}if(!$('v108Name').value.trim())$('v108Name').value=autoName=d.shop.name;if(!$('v108Id').value.trim())$('v108Id').value=autoId='store_'+d.shop.domain.split('.')[0].slice(0,50);const available=['available','creation_available'].includes(d.storefront_status);root.dataset.storefrontAuto=available?'true':'';tokenLabel.hidden=false;v108Required(tokenLabel,storefront,false);tokenNote.textContent=available?(d.storefront_status==='creation_available'?'Storefront API 令牌：保存时自动尝试创建。':'Storefront API 令牌：已找到匹配令牌，将在首次保存时从服务端重新读取并保存（不回显）。'):'Storefront API 令牌：待自动处理；若权限不足，请在自检中修复。';status.textContent='店铺已识别：'+d.shop.name+' · '+$('v108Id').value+'。请确认后保存。';}catch{if(active())status.textContent='读取失败，可手动填写。';}finally{if(active())button.disabled=false;}});
   }
   if($('v108Kind').value==='whop'){
     const label=document.createElement('label');
     label.textContent='运行环境';
     const select=document.createElement('select');
     select.id='v108Environment';
     for(const [value,title] of [['sandbox','Sandbox 测试'],['production','正式账户']]){
       const opt=document.createElement('option');opt.value=value;opt.textContent=title;select.append(opt);
     }
     label.append(select);root.append(label);v108Required(label,select);
     const envNote=document.createElement('p');
     envNote.className='v135-help';envNote.textContent='选择 Sandbox 时，biz_、prod_、plan_、API Key 都必须来自 Whop Sandbox；正式账户使用正式环境的对应凭证。';
     root.prepend(label);
     root.append(envNote,whopPermissionGuide());
     const key=root.querySelector('input[data-field="api_key"]');
     const account=root.querySelector('input[data-field="account_id"]');
     const product=root.querySelector('input[data-field="product_id"]');
     const plan=root.querySelector('input[data-field="embed_test_plan_id"]');
     const area=document.createElement('div');area.style.gridColumn='1/-1';
     const button=document.createElement('button');button.type='button';button.id='v108WhopDiscover';button.textContent='自动获取账户及产品';
     const feedback=document.createElement('p');feedback.id='v108WhopDiscoveryStatus';feedback.setAttribute('role','status');
     const pickLabel=document.createElement('label');pickLabel.textContent='选择 Whop 产品';
     const pick=document.createElement('select');pick.id='v108WhopProductSelect';pickLabel.hidden=true;pickLabel.append(pick);
     area.append(button,feedback,pickLabel);
     const webhookLabel=root.querySelector('input[data-field="webhook_secret"]').closest('label');
     (webhookLabel.nextElementSibling?.classList.contains('v135-help')?webhookLabel.nextElementSibling:webhookLabel).after(area);
     const advanced=document.createElement('details');advanced.id='v108WhopManual';advanced.style.gridColumn='1/-1';const summary=document.createElement('summary');summary.textContent='固定测试 Plan（可选）';advanced.append(summary);for(const input of [account,product]){const l=input.closest('label'),help=l.nextElementSibling;input.type='hidden';root.append(input);l.remove();if(help?.classList.contains('v135-help'))help.remove();}for(const input of [plan]){const l=input.closest('label'),help=l.nextElementSibling;advanced.append(l);if(help?.classList.contains('v135-help'))advanced.append(help);}root.append(advanced);
     let revision=0,discovered=false,autoName='',autoId='';
     const reset=()=>{
       revision++;button.disabled=false;pick.replaceChildren();pickLabel.hidden=true;
       if(discovered){account.value='';product.value='';plan.value='';discovered=false;}
       if($('v108Name').value===autoName)$('v108Name').value='';if($('v108Id').value===autoId)$('v108Id').value='';autoName='';autoId='';
       feedback.textContent='';account.readOnly=true;product.readOnly=true;
     };
     key.addEventListener('input',reset);select.addEventListener('change',reset);
     pick.addEventListener('change',()=>{product.value=pick.value;plan.value='';});
     button.addEventListener('click',async()=>{
       const apiKey=key.value.trim(),environment=select.value,token=getToken();
       if(!apiKey){feedback.textContent='请先填写 Account API Key';return;}
       const current=++revision;
       button.disabled=true;feedback.textContent='正在读取 Whop 账户及产品…';
       const active=()=>current===revision&&button.isConnected&&!$('accounts').hidden&&token===getToken()&&apiKey===key.value.trim()&&environment===select.value;
       try{
         const res=await fetch('/admin/credentials/whop-discover',{method:'POST',cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({environment,api_key:apiKey})});
         const data=await res.json();
         if(!active())return;
         if(!res.ok||data.ok!==true){
           feedback.textContent='自动查询失败（HTTP '+res.status+'，'+(data.stage==='products'?'产品':'账户')+'；Whop HTTP '+(data.provider_http_status||'未返回')+'；'+({provider_http_error:'上游接口拒绝请求',account_identity_missing:'未找到可访问的账户',multiple_accounts_require_selection:'密钥可访问多个账户，暂需独立选择账户，未自动绑定',account_list_limit:'账户分页超出安全查询限制',invalid_json:'上游响应不是 JSON',timeout:'请求超时',network_or_redirect_error:'网络或重定向异常',upstream_redirect:'上游返回重定向（未转发密钥）',network_error:'网络连接异常',unexpected_response:'响应格式不匹配'}[data.reason]||'未知原因')+'）。检查环境、密钥和读取权限。';return;
         }
         discovered=true;account.value=data.account.id;account.readOnly=true;product.value='';plan.value='';
         if(!$('v108Name').value.trim())$('v108Name').value=autoName=data.account.title||data.account.id;
         if(!$('v108Id').value.trim())$('v108Id').value=autoId='whop_'+(environment==='sandbox'?'sandbox_':'')+crypto.randomUUID().replace(/-/g,'').slice(0,20);
         pick.replaceChildren();
         const blank=document.createElement('option');blank.value='';blank.textContent='请选择产品';pick.append(blank);
         for(const p of data.products){const o=document.createElement('option');o.value=p.id;o.textContent=(p.title||'未命名产品');pick.append(o);}
         pickLabel.hidden=data.products.length<=1;product.readOnly=true;v108Required(pickLabel,pick,data.products.length>1);
         if(data.products.length===1){pick.value=data.products[0].id;product.value=pick.value;}
         feedback.textContent='账户 '+(data.account.title||'')+' · '+data.account.id+'。'+(data.products.length===0?'暂无产品，请先在 Whop 创建产品后重新获取。':'找到 '+data.products.length+' 个产品。');
       }catch{if(active())feedback.textContent='查询失败，请检查连接和读取权限后重试。';}
       finally{if(active())button.disabled=false;}
     });
   }
 }
 $('v108Kind').addEventListener('change',()=>{for(const id of ['v108Id','v108Name','v108Note'])$(id).value='';v108Draw();});v108Draw();
 let v108Writable=false;
 // Read-only onboarding summary belongs only to the simple dashboard.
 let onboardingDialog=null,onboardingReport,onboardingRetry,onboardingId='',onboardingKind='shopify',onboardingRevision=0;
 const onboardingLabels={credentials:'五项核心凭证',identity:'Whop 账户与产品自动识别',installation:'Shopify 应用安装',scopes:'Shopify 应用权限',storefront:'Storefront Token 读取验证',whop:'Whop API 连接及归属',proxy:'App Proxy 配置',theme:'Storefront Manager 主题启用',binding:'店铺与 Whop 关联及启用',store_enabled:'Shopify 店铺启用状态',whop_enabled:'关联 Whop 账户启用状态',environment:'付款环境及运行设置',webhook:'Whop Webhook 接收配置',association:'店铺绑定关系',plan:'产品及 Plan 归属',queue:'订单处理队列',routing:'Checkout 跳转配置',sync:'订单同步配置',isolation:'订单归属隔离'};
 function onboardingUI(){
   if(onboardingDialog)return;
   onboardingDialog=document.createElement('dialog');onboardingDialog.id='v108OnboardingDialog';
   onboardingDialog.style.cssText='width:min(680px,90vw);max-height:85vh;overflow:auto;border:1px solid #cbd9ec;border-radius:14px;padding:20px;color:#223b56;background:white;box-sizing:border-box';
   const heading=document.createElement('h2');heading.id='v108OnboardingHeading';heading.textContent='账户一键自检';
   onboardingReport=document.createElement('div');onboardingReport.setAttribute('role','status');onboardingReport.setAttribute('aria-live','polite');
   onboardingRetry=document.createElement('button');onboardingRetry.type='button';onboardingRetry.textContent='重新自检';onboardingRetry.addEventListener('click',()=>runOnboarding(onboardingId,onboardingKind));
   const close=document.createElement('button');close.type='button';close.textContent='关闭';close.style.marginLeft='8px';close.addEventListener('click',()=>onboardingDialog.close());
   onboardingDialog.addEventListener('close',()=>{onboardingRevision++;});
   onboardingDialog.append(heading,onboardingReport,onboardingRetry,close);document.body.append(onboardingDialog);
 }
 async function runOnboarding(id,kind='shopify'){
   if(document.body.dataset.v27Mode!=='simple'||$('accounts').hidden)return;
   onboardingUI();onboardingId=id;onboardingKind=kind;$('v108OnboardingHeading').textContent=kind==='whop'?'Whop 账户一键自检':kind==='association'?'店铺关联独立检查':'Shopify 店铺一键自检';const rev=++onboardingRevision,token=getToken();
   if(!onboardingDialog.open)onboardingDialog.showModal();
   onboardingReport.textContent='正在检查 '+id+' …';onboardingRetry.disabled=true;
   const active=()=>rev===onboardingRevision&&token===getToken()&&!$('accounts').hidden&&onboardingDialog.open;
   const get=async path=>{try{const r=await fetch(path,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(45000),headers:{Authorization:'Bearer '+token}});return r.ok?await r.json():null;}catch{return null;}};
   try{
     const query='?id='+encodeURIComponent(id);
     const [report,theme]=await Promise.all([get((kind==='whop'?'/admin/whop-onboarding-selfcheck':kind==='association'?'/admin/association-selfcheck':'/admin/onboarding-selfcheck')+query),kind==='shopify'?get('/admin/theme-compatibility'+query):Promise.resolve(null)]);
     if(!active())return;
     if(!Array.isArray(report?.checks)){onboardingReport.textContent='自检接口不可用，请确认新版已部署或重新登录。';return;}
     const pages=Array.isArray(theme?.pages)?theme.pages:[];
     const hasEmbed=pages.some(p=>p.available===true&&p.app_embed_present===true);
     const allReadable=pages.length>0&&pages.every(p=>p.available===true);
     const checks=kind==='whop'?[...report.checks,{key:'api_permission_review',state:'manual',detail:'原有自检验证账户及产品读取；创建 Plan、扣款等权限需人工核对，不执行真实扣款。'}]:kind!=='shopify'?report.checks:report.checks.filter(x=>['installation','scopes','storefront','proxy','store_enabled'].includes(x.key)).concat([{key:'theme',state:theme?.theme_embed_state==='pass'?'pass':theme?.theme_embed_state==='pending'?'pending':theme?.theme_manual_confirmed?'manual_confirmed':'unknown',detail:theme?.theme_embed_state==='pass'?'已检测到组件启用；未验证浏览器实际跳转':theme?.theme_embed_state==='pending'?'主题配置显示组件未启用':theme?.theme_manual_confirmed?'运营人员已确认，服务端已保存；未通过 API 独立验证':('自动检测无法确认：'+(theme?.admin_theme_check?.status||'主题接口未返回')+' / '+(theme?.admin_theme_check?.configuration?.status||'配置未读取')+'；请在主题编辑器检查')}]);
     const passed=checks.filter(x=>x.state==='pass'||x.state==='manual_confirmed').length;
     onboardingReport.replaceChildren();
     const summary=document.createElement('p');summary.style.fontWeight='700';summary.textContent=id+' · '+passed+'/'+checks.length+' 项通过 · '+(checks.length-passed)+' 项待完成或确认';
     const progress=document.createElement('progress');progress.max=checks.length;progress.value=passed;progress.style.width='100%';onboardingReport.append(summary,progress);
     const statusNames={pass:'已通过',pending:'待配置',unknown:'待确认',manual:'需手动验证',manual_confirmed:'人工已确认'};
     for(const c of checks){
       const item=document.createElement('div');item.style.cssText='padding:9px 0;border-bottom:1px solid #e5ebf3';
       const title=document.createElement('strong');title.textContent=kind==='whop'&&c.key==='api_permission_review'?'Whop API 权限核对':kind==='whop'&&c.key==='credentials'?'Whop 核心凭证':kind==='whop'&&c.key==='binding'?'Whop 账户启用状态':onboardingLabels[c.key]||c.key;
       const status=document.createElement('span');status.style.cssText='margin-left:8px;font-weight:650;color:'+((c.state==='pass'||c.state==='manual_confirmed')?'#167343':'#a35a12');status.textContent=statusNames[c.state]||'待确认';
       const detail=document.createElement('div');detail.style.cssText='font-size:12px;color:#536579;overflow-wrap:anywhere';detail.textContent=c.detail||'';item.append(title,status,detail);onboardingReport.append(item);if(kind==='whop'&&c.key==='api_permission_review')item.append(whopPermissionGuide());if(kind==='association'&&c.key==='environment'&&c.state!=='pass'){
 const guide=document.createElement('p');guide.textContent='请检查当前店铺的 Whop 环境及启用状态。Production：前往正式付款开关，选择当前店铺 '+id+'，核对发布条件和授权后保存；返回重新自检。不会自动开启付款。';
 const jump=document.createElement('button');jump.type='button';jump.textContent='前往正式付款开关';jump.addEventListener('click',()=>{onboardingDialog.close();document.getElementById('productionReleasePanel')?.scrollIntoView({behavior:'smooth',block:'start'});});item.append(guide,jump);
 }
       if(kind==='shopify'&&['installation','scopes','storefront'].includes(c.key)&&c.state!=='pass'){
         const approval=document.createElement('div');approval.style.cssText='font-size:12px;line-height:1.6;margin-top:6px';
         const domain=theme?.shop;
         const link=document.createElement('a');link.href=/^[a-z0-9][a-z0-9-]*[.]myshopify[.]com$/.test(domain||'')?'https://'+domain+'/admin/settings/apps':'https://admin.shopify.com/';
         link.target='_blank';link.rel='noopener noreferrer';link.textContent='前往当前 Shopify 店铺批准应用权限';
         const hint=document.createElement('div');hint.textContent='打开 new-Whop Checkout 应用（如有 Open app 请点击），若出现 Update data access，请核对权限后点击 Update，再返回重新自检。';
         approval.append(link,hint);item.append(approval);
       }
       if(kind==='shopify'&&c.key==='storefront'){
         const actions=document.createElement('div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px';
         const repair=document.createElement('button');repair.type='button';repair.textContent=c.state==='pass'?'验证购物车接口 / 必要时修复':'自动获取 Token 并验证购物车';
         const manual=document.createElement('details');const label=document.createElement('summary');label.textContent='手动配置 / 权限引导';manual.append(label);
         const info=document.createElement('p');info.textContent='优先在当前店铺批准新版应用权限，再返回自动获取 Token。只有开发者尚未配置所需权限时，才需要到 Dev Dashboard 更新 scopes 并发布版本；已配置的权限无需重复添加。';manual.append(info);
         const scopes='unauthenticated_read_product_listings,unauthenticated_write_checkouts';
         const scopeText=document.createElement('code');scopeText.textContent=scopes;scopeText.style.cssText='display:block;overflow-wrap:anywhere;white-space:normal;margin:8px 0';manual.append(scopeText);
         const copy=document.createElement('button');copy.type='button';copy.textContent='复制权限';copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(scopes);copy.textContent='已复制';}catch{copy.textContent='复制失败，请手动复制';}});manual.append(copy);
         for(const [label,url] of [['前往 Shopify 应用权限设置','https://dev.shopify.com/dashboard'],['查看官方 Storefront API 权限说明','https://shopify.dev/docs/api/usage/access-scopes#unauthenticated-access-scopes']]){
           const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=label;link.style.cssText='display:block;margin:8px 0;overflow-wrap:anywhere';manual.append(link);
         }
         const feedback=document.createElement('div');feedback.setAttribute('role','status');feedback.style.cssText='font-size:12px;overflow-wrap:anywhere';
         actions.append(repair,manual);item.append(actions,feedback);
         repair.addEventListener('click',async()=>{if(!active()||!window.confirm('为当前店铺 '+id+' 验证 Storefront Token 和独立空购物车接口，仅在确认认证失败时尝试修复？'))return;repair.disabled=true;feedback.textContent='正在获取、验证并保存…';try{
           const response=await fetch('/admin/onboarding-storefront-token',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({store_id:id,confirm:id}),signal:AbortSignal.timeout(90000)});
           const result=await response.json();if(!active())return;
           if(!response.ok||!result.success){const stages={token:'Admin API 令牌获取',shop:'店铺身份验证',storefront_inventory:'Storefront 令牌查询',storefront_create:'Storefront 令牌创建',storefront_verify:'Storefront API 最终读取验证'};
           const reasons={access_token_missing:'Shopify 响应缺少访问令牌',timeout:'请求超时',network_or_response_error:'网络或响应异常',provider_http_error:'Shopify HTTP 请求失败',shop_identity_unverified:'店铺身份无法确认',invalid_probe_input:'验证参数无效',storefront_redirect:'Shopify 返回重定向；未转发令牌',storefront_html_response:'返回 HTML 页面而非 API 数据，请检查店铺访问限制',storefront_invalid_json:'Shopify 返回无法解析的 JSON',storefront_graphql_error:'Shopify GraphQL 查询返回错误',storefront_unexpected_response:'Shopify 返回结构不符合预期',storefront_access_denied:'Storefront API 拒绝访问',storefront_rate_limited:'Shopify 请求频率受限'};
           const states={missing_scopes:'应用尚未获得所需权限',multiple_tokens:'存在多个符合条件的令牌',no_compatible_token:'现有令牌权限不匹配',creation_failed:'创建令牌被拒绝',creation_unknown:'创建结果未确认',inventory_http_error:'令牌列表请求失败',inventory_request_failed:'无法读取令牌列表',manual_required:'未能确定可用令牌'};
           const missing=Array.isArray(result.missing_storefront_scopes)?result.missing_storefront_scopes:[];
           feedback.textContent='获取失败：'+(result.error||response.status)+' · '+[stages[result.stage]||result.stage,states[result.storefront_status]||result.storefront_status,reasons[result.reason]||result.reason,result.provider_http_status?'Shopify HTTP '+result.provider_http_status:null,missing.length?'缺少权限：'+missing.join(', '):null].filter(Boolean).join(' · ');manual.open=true;repair.disabled=false;return;}
           feedback.textContent=result.storefront_status==='existing_verified'?'商品读取及独立空购物车接口均已验证，现有 Token 保持不变。':'新令牌及独立空购物车接口已验证，保存请求已接受；请重新自检确认配置生效。';repair.disabled=false;
         }catch{if(active()){feedback.textContent='请求失败或超时，请先重新自检再重试。';repair.disabled=false;}}});
       }
       if(c.key==='theme'&&!['pass','manual_confirmed'].includes(c.state)){
         const guide=document.createElement('details');guide.style.marginTop='8px';
         const label=document.createElement('summary');label.textContent='操作引导';guide.append(label);
         const steps=document.createElement('ol');
         for(const instruction of ['登录 Shopify 后台，进入 在线商店 → 主题。','在当前发布主题点击编辑主题。','选择左侧 应用嵌入（App embeds），找到 Storefront Manager。','打开应用嵌入开关，确认 Enable Storefront Manager 已勾选。','点击保存，返回此处重新自检。']){const li=document.createElement('li');li.textContent=instruction;steps.append(li);}
         guide.append(steps);
         if(/^[a-z0-9][a-z0-9-]*[.]myshopify[.]com$/.test(theme?.shop||'')){const link=document.createElement('a');link.href='https://'+theme.shop+'/admin/themes/current/editor?context=apps';link.target='_blank';link.rel='noopener noreferrer';link.textContent='前往主题编辑器';guide.append(link);}
         if(c.state==='unknown'){
           const msg=document.createElement('p');msg.textContent='自动检测无法确认时，可人工确认；记录保存于服务端，主题变更后重新检查。';guide.append(msg);
           const box=document.createElement('input');box.type='checkbox';const checkLabel=document.createElement('label');checkLabel.style.cssText='display:flex;align-items:flex-start;justify-content:flex-start;gap:8px;line-height:1.5;margin:8px 0;text-align:left';box.style.cssText='width:16px;min-width:16px;height:16px;margin:2px 0 0;flex:0 0 16px';checkLabel.append(box,document.createTextNode(' 我已确认当前发布主题中的 Storefront Manager 已开启并保存。'));guide.append(checkLabel);
           const confirm=document.createElement('button');confirm.type='button';confirm.textContent='确认已启用';confirm.disabled=true;box.addEventListener('change',()=>{confirm.disabled=!box.checked;});guide.append(confirm);
           confirm.addEventListener('click',async()=>{if(!active()||!box.checked)return;confirm.disabled=true;try{const response=await fetch('/admin/theme-compatibility'+query,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({confirm:true}),signal:AbortSignal.timeout(60000)});const result=await response.json();if(!active())return;if(!response.ok||!result.success){msg.textContent='保存失败：'+(result.error||response.status);confirm.disabled=false;return;}msg.textContent='服务端已接受保存，请重新自检验证配置生效。';box.disabled=true;confirm.textContent='已提交确认';}catch{if(active()){msg.textContent='请求失败，请重新自检后重试。';confirm.disabled=false;}}});
         }
         const repair=document.createElement('button');repair.type='button';repair.textContent='修复主题扩展';repair.style.marginTop='8px';repair.addEventListener('click',()=>{guide.open=true;guide.scrollIntoView({block:'nearest'});});item.append(repair);
         const deploy=document.createElement('p');deploy.textContent='如果应用嵌入列表没有 Storefront Manager，请先向当前店铺安装的应用发布主题扩展。发布需要该应用的独立 Shopify CLI 部署授权；不能使用其他应用的配置覆盖。';guide.prepend(deploy);
         const dev=document.createElement('a');dev.href='https://dev.shopify.com/dashboard';dev.target='_blank';dev.rel='noopener noreferrer';dev.textContent='前往应用版本与扩展发布';guide.append(dev);
         item.append(guide);
       }
       if(kind==='shopify'&&c.key==='proxy'&&c.state!=='pass'){
         const browserProbe=document.createElement('a');browserProbe.href='https://'+(theme?.shop||'')+'/a/checkouts/proxy/diagnostic?onboarding_evidence=1';browserProbe.target='_blank';browserProbe.rel='noopener noreferrer';browserProbe.textContent='浏览器验证 App Proxy';
         const evidenceInput=document.createElement('textarea');evidenceInput.placeholder='将浏览器验证结果的完整 JSON 粘贴到此处';evidenceInput.rows=3;
         const evidenceSave=document.createElement('button');evidenceSave.type='button';evidenceSave.textContent='核实并保存浏览器验证';
         const evidenceStatus=document.createElement('p');evidenceStatus.setAttribute('role','status');
         evidenceSave.addEventListener('click',async()=>{if(!active())return;try{const data=JSON.parse(evidenceInput.value);if(typeof data.evidence!=='string')throw Error('missing evidence');evidenceSave.disabled=true;const res=await fetch('/admin/shopify-onboarding-evidence'+query,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({confirm:id,evidence:data.evidence}),signal:AbortSignal.timeout(60000)});const d=await res.json();if(!active())return;evidenceStatus.textContent=res.ok&&d.success?'签名证据已核实，保存请求已接受。请重新自检确认。':'保存未确认：'+(d.error||res.status);if(res.ok&&d.success)evidenceInput.value='';}catch{if(active())evidenceStatus.textContent='请粘贴刚刚取得的完整验证 JSON；保存结果未知时请重新自检。';}finally{if(active())evidenceSave.disabled=false;}});
         if(/^[a-z0-9-]+[.]myshopify[.]com$/.test(theme?.shop||''))item.append(browserProbe,evidenceInput,evidenceSave,evidenceStatus);
         const proxy=document.createElement('details');const summary=document.createElement('summary');summary.textContent='App Proxy 修复引导';proxy.append(summary);
         const info=document.createElement('p');info.textContent='在当前 Shopify 应用的 Versions 中检查 App proxy：prefix=a，subpath=checkouts，URL='+location.origin+'。发布后重新自检。此入口不会开启店铺付款。';proxy.append(info);
         const link=document.createElement('a');link.href='https://dev.shopify.com/dashboard';link.target='_blank';link.rel='noopener noreferrer';link.textContent='前往应用代理配置';proxy.append(link);item.append(proxy);
       }
     }
     if(kind==='shopify'){
       const item=document.createElement('div');item.style.cssText='padding:12px 0;border-bottom:1px solid #e5ebf3';
       const heading=document.createElement('strong');heading.textContent='Shopify 部署凭证（独立配置）';item.append(heading);
         const authorization=document.createElement('button');authorization.type='button';authorization.textContent='检测部署授权';
         const authStatus=document.createElement('p');authStatus.setAttribute('role','status');
         authorization.addEventListener('click',async()=>{if(!active())return;authorization.disabled=true;authStatus.textContent='正在检查 GitHub 部署连接…';try{const r=await fetch('/admin/shopify-deployment-authorization'+query,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(50000)});const d=await r.json();if(!active())return;authStatus.textContent=d.ok?'GitHub Actions 及 Secrets 公钥读取成功；Shopify CLI 授权验证工作流已准备，仍需确认工作流可用、加密凭证传输及实际授权。':('部署连接未通过：'+(d.reason||('Actions '+(d.actions_read?.http_status?'HTTP '+d.actions_read.http_status:(d.actions_read?.reason||'未知'))+'；Secrets '+(d.secrets_public_key_read?.http_status?'HTTP '+d.secrets_public_key_read.http_status:(d.secrets_public_key_read?.reason||'未知')))));}catch{if(active())authStatus.textContent='部署连接检测失败。';}finally{if(active())authorization.disabled=false;}});
         const deployBox=document.createElement('div');deployBox.hidden=false;deployBox.style.cssText='display:grid;gap:8px;margin:12px 0;padding:12px;border:1px solid #cbd9ec;border-radius:8px';
         const tokenLabel=document.createElement('label');tokenLabel.textContent='Shopify 部署 Token（Service Account Token）';
         const deployToken=document.createElement('input');deployToken.type='password';deployToken.style.cssText='display:block!important;width:100%;box-sizing:border-box';deployToken.autocomplete='off';deployToken.maxLength=3000;deployToken.placeholder='粘贴当前 Shopify 应用的部署令牌';tokenLabel.append(deployToken);
         const saveToken=document.createElement('button');saveToken.type='button';saveToken.textContent='安全保存部署 Token';
         const tokenStatus=document.createElement('p');tokenStatus.setAttribute('role','status');tokenStatus.textContent='正在检查保存状态…';
         const readSaved=async()=>{try{const response=await fetch('/admin/shopify-deployment-token'+query,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(10000)});const d=await response.json();if(!active())return false;if(!response.ok){tokenStatus.textContent='无法确认保存状态 HTTP '+response.status;return false;}tokenLabel.style.display=d.configured?'none':'';saveToken.style.display=d.configured?'none':'';tokenStatus.textContent=d.configured?'已配置加密部署 Token；直接使用已保存凭证进行授权验证。':'尚未配置部署 Token。';return d.configured===true;}catch{if(active())tokenStatus.textContent='无法读取部署 Token 状态。';return false;}};
         saveToken.addEventListener('click',async()=>{if(!active())return;const value=deployToken.value.trim();if(!value){tokenStatus.textContent='请填写部署 Token。';return;}if(!window.confirm('为当前店铺对应的 Shopify 应用保存或更新部署 Token？不会自动发布应用。'))return;saveToken.disabled=true;tokenStatus.textContent='正在加密保存…';try{const response=await fetch('/admin/shopify-deployment-token'+query,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({confirm:id,token:value}),signal:AbortSignal.timeout(60000)});const d=await response.json();if(!active())return;if(!response.ok||!d.success){tokenStatus.textContent='保存未确认：'+(d.error||response.status)+(d.reason?' ['+d.reason+']':'')+(d.provider_http_status?' HTTP '+d.provider_http_status:'')+(d.provider_error_codes?.length?'；Cloudflare 错误码 '+d.provider_error_codes.join(', '):'');return;}deployToken.value='';tokenStatus.textContent='Cloudflare 已接受加密保存，等待配置生效。';for(const delay of [0,1000,2000,4000,8000]){if(delay)await new Promise(resolve=>setTimeout(resolve,delay));if(!active())return;if(await readSaved()){v114Toast('部署 Token 已配置；发布授权尚未验证','success');return;}}tokenStatus.textContent='保存请求已接受，但尚未确认配置生效，请重新自检，勿重复提交。';}catch{if(active())tokenStatus.textContent='保存结果未知，请重新自检确认。';}finally{if(active())saveToken.disabled=false;}});
         deployBox.append(tokenLabel,saveToken,tokenStatus);void readSaved();

       const publishButton=document.createElement('button');publishButton.type='button';publishButton.textContent='一键发布 Storefront Manager';
       const verifyButton=document.createElement('button');verifyButton.type='button';verifyButton.textContent='验证 Shopify 应用授权';
       const verifyStatus=document.createElement('p');verifyStatus.setAttribute('role','status');verifyStatus.style.overflowWrap='anywhere';
       const verificationKey='shopify_verify_request_v1_'+id;
       let checking=false;
       const callVerify=async body=>{const r=await fetch('/admin/shopify-deployment-verify'+query,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({...body,confirm:id}),cache:'no-store',signal:AbortSignal.timeout(100000)});return r.json();};
       const readTicket=()=>{try{return JSON.parse(sessionStorage.getItem(verificationKey)||'null');}catch{return null;}};
       const storeTicket=t=>{try{if(t)sessionStorage.setItem(verificationKey,JSON.stringify(t));else sessionStorage.removeItem(verificationKey);}catch{}};
       const poll=async(t)=>{for(let attempt=0;attempt<100&&active();attempt++){
         const result=await callVerify({action:'status',request_id:t.request_id,ticket:t.ticket,mode:t.mode||'verify'});
         if(!active())return;
         if(!result.ok){verifyStatus.textContent='验证结果查询未确认：'+(result.reason||'未知')+(result.provider_http_status?' HTTP '+result.provider_http_status:'');if(result.reason==='VERIFICATION_REQUEST_INVALIDATED')storeTicket(null);return;}
         if(result.state==='published'||result.state==='read_verified'||result.state==='failed'){
           verifyStatus.style.color=result.state!=='failed'?'#167343':'#a35a12';
           verifyStatus.textContent=result.state==='published'?'Storefront Manager 已发布，Shopify 发布授权已通过。请在主题编辑器开启应用嵌入。':result.state==='read_verified'?'Shopify CLI 应用读取授权已通过；尚未验证实际发布权限。':'Shopify CLI 验证失败，请检查当前应用 Service Account Token 及工作流。';
           if(Number.isSafeInteger(result.run_id)){const link=document.createElement('a');link.href='https://github.com/n327915941-gif/shopify-whop-manager/actions/runs/'+result.run_id;link.target='_blank';link.rel='noopener noreferrer';link.textContent=' 查看验证记录';verifyStatus.append(link);}
           if(!result.cleanup_confirmed)verifyStatus.append(document.createTextNode('；临时 GitHub Secret 清理未确认，可重新查询。'));else if(result.state==='published'){if(!result.evidence_saved)verifyStatus.append(document.createTextNode('；永久记录尚未确认保存。'));storeTicket({...t,published:true});deployBox.style.display='none';authorization.hidden=true;verifyButton.hidden=true;publishButton.hidden=true;if(!t.published)await runOnboarding(id,kind);}else storeTicket(null);
           return;
         }
         verifyStatus.textContent=result.state==='running'?'Shopify CLI 授权验证运行中…':'GitHub 工作流等待执行…';
         await new Promise(resolve=>setTimeout(resolve,5000));
       }if(active())verifyStatus.textContent='验证尚未结束，请点击验证按钮继续查询。';};
       const runVerify=async(mode='verify')=>{if(checking||!active())return;checking=true;verifyButton.disabled=true;publishButton.disabled=true;try{
         let t=readTicket();
         if(!t){if(!window.confirm(mode==='publish'?'确认向当前店铺对应的 Shopify 应用发布 Storefront Manager？将创建并发布应用版本，不修改原应用或付款设置。':'将当前应用的已保存部署 Token 加密传输至本项目 GitHub Secrets，并运行只读授权验证？不会发布应用或修改付款。'))return;
           verifyStatus.textContent='正在加密写入 GitHub Secrets 并启动验证…';
           const d=await callVerify({action:'start',mode});if(!active())return;
           if(d.request_id&&d.ticket){t={request_id:d.request_id,ticket:d.ticket,mode};storeTicket(t);}
           if(!d.ok){verifyStatus.textContent='验证启动未确认：'+(d.reason||'未知')+(d.provider_http_status?' HTTP '+d.provider_http_status:'')+'；请勿重复提交。';return;}
         }
         if(t)await poll(t);
       }catch{if(active())verifyStatus.textContent='验证请求结果未知，请重新打开自检查询已有任务。';}finally{checking=false;if(active()){verifyButton.disabled=false;publishButton.disabled=false;}}};
       verifyButton.addEventListener('click',()=>runVerify('verify'));publishButton.addEventListener('click',()=>runVerify('publish'));
       item.append(authorization,authStatus,deployBox,verifyButton,publishButton,verifyStatus);onboardingReport.append(item);
       const restorePublication=async()=>{try{const r=await fetch('/admin/shopify-onboarding-evidence'+query,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(10000)});const d=await r.json();if(!active())return;if(r.ok&&d.publication?.verified===true){deployBox.style.display='none';authorization.hidden=true;verifyButton.hidden=true;publishButton.hidden=true;verifyStatus.style.color='#167343';verifyStatus.textContent='Storefront Manager 发布授权已通过（服务端历史验证记录）。';if(Number.isSafeInteger(d.publication.run_id)){const l=document.createElement('a');l.href='https://github.com/n327915941-gif/shopify-whop-manager/actions/runs/'+d.publication.run_id;l.target='_blank';l.rel='noopener noreferrer';l.textContent=' 查看验证记录';verifyStatus.append(l);}}else if(readTicket())void runVerify();}catch{if(active()&&readTicket())void runVerify();}};
       void restorePublication();
     }
     if((kind==='whop'||kind==='association')&&report.webhook_url){const hook=document.createElement('p');hook.textContent='Webhook 接收地址：'+report.webhook_url;hook.style.overflowWrap='anywhere';onboardingReport.append(hook);
     const copy=document.createElement('button');copy.type='button';copy.textContent='复制 Webhook 地址';copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(report.webhook_url);copy.textContent='已复制';}catch{copy.textContent='复制失败，请手动复制地址';}});onboardingReport.append(copy);}
     const note=document.createElement('p');note.textContent=passed===checks.length?'配置自检通过；真实支付及订单同步仍需单独验证。':'请处理待完成项并重新自检。自检不修改配置、不扣款、不创建订单；Webhook 实际签名投递与真实付款需单独验证。';onboardingReport.append(note);
   }finally{if(active())onboardingRetry.disabled=false;}
 }
 async function v108Load(snapshot=null){
   const output=$('v110Shopify'),whopOutput=$('v110Whop'),linksOutput=$('v110Associations');
   for(const element of [output,whopOutput,linksOutput])element.replaceChildren();
   output.textContent='读取账户中…';
   if($('accounts').hidden)return;
   try{
     const [inventoryRes,statusRes]=await Promise.all([
       Array.isArray(snapshot?.stores)&&Array.isArray(snapshot?.whops)?Promise.resolve(new Response(JSON.stringify(snapshot))):fetch('/admin/credentials/inventory',{headers:{Authorization:'Bearer '+getToken()},cache:'no-store'}),
       fetch('/admin/credentials/status',{headers:{Authorization:'Bearer '+getToken()},cache:'no-store'})
     ]);
     if(!inventoryRes.ok||!statusRes.ok)throw Error('读取失败');
     const data=await inventoryRes.json(),status=await statusRes.json();
     v108Writable=status.write_enabled===true;
     $('v108Add').disabled=!v108Writable;
     output.replaceChildren();
     whopOutput.replaceChildren();
     linksOutput.replaceChildren();
     for(const kind of ['shopify','whop']){
       for(const entry of (kind==='shopify'?data.stores:data.whops)||[]){
         const fields=entry.fields||{};
         const val=k=>fields[k]?.value;
         const card=document.createElement('article');
         card.style.cssText='border:1px solid #e0e6ef;border-radius:9px;padding:12px;background:#fafbfd';
         const title=document.createElement('strong');
         title.textContent=(kind==='shopify'?'Shopify':'Whop')+' · '+(entry.name||entry.id)+' ('+entry.id+')';
         const subtitle=document.createElement('div');
         subtitle.style.cssText='font-size:12px;color:#536579;line-height:1.7;overflow-wrap:anywhere;white-space:pre-wrap';
         const bound=kind==='shopify'?'绑定 Whop: '+(val('whop_profile')||'未绑定'):
           '绑定店铺: '+(data.stores||[]).filter(x=>x.fields?.whop_profile?.value===entry.id).map(x=>x.name||x.id).join(', ')||'无';
         subtitle.textContent=(kind==='shopify'?'官方域名: '+(val('domain')||'无'):
           'Whop 官方 Account ID: '+(val('account_id')||'无'))+
           ' · '+(kind==='whop'?(val('sandbox')===true?'Sandbox':'正式/未标注'):'Shopify')+
           ' · '+(val('enabled')===true?'启用':'停用')+
           '\n备注: '+(val('note')||'未填写')+'\n'+bound;
         const button=document.createElement('button');
         button.type='button';button.textContent='修改备注';
         button.disabled=!v108Writable;
         button.style.marginTop='8px';
         button.addEventListener('click',()=>{
           $('v27kind').value=kind;$('v27kind').dispatchEvent(new Event('change'));
           $('v27id').value=entry.id;$('v27id').dispatchEvent(new Event('change'));
           $('v27field').value='note';$('v27field').dispatchEvent(new Event('change'));
           $('v27keyvalue').value=String(val('note')||'');
           $('v27confirm').value='';
           $('v27keyvalue').focus();
           $('v27message').textContent='请确认内部编号 '+entry.id+' 后安全保存备注。';
         });
         const remove=document.createElement('button');
         remove.type='button';remove.textContent='删除账户';
         remove.style.cssText='margin:8px 0 0 8px;background:#fff;color:#a11f26;border:1px solid #d7a0a5';
         const usedByStore=kind==='whop'&&(data.stores||[]).some(x=>x.fields?.whop_profile?.value===entry.id);
         remove.disabled=!v108Writable || val('enabled')!==false || usedByStore;
         remove.title=usedByStore?'已绑定 Shopify 店铺，请先解除关联':val('enabled')!==false?'请先停用账户':'';
         remove.addEventListener('click',async()=>{
           if(credentialSyncActive)return;
           const exact='DELETE '+entry.id;
           const typed=prompt('危险操作：此操作会从加密配置删除 '+entry.id+
             '。请输入 '+exact+' 确认：');
           if(typed!==exact){$('v108Feedback').textContent='未确认删除';return;}
           if(!confirm('再次确认永久删除 '+entry.id+'？'))return;
           credentialSyncActive=true;remove.disabled=true;$('v108Feedback').textContent='提交安全删除中…';
           try{
             const res=await fetch('/admin/credentials/delete',{method:'POST',cache:'no-store',
               headers:{Authorization:'Bearer '+getToken(),'Content-Type':'application/json'},
               body:JSON.stringify({kind,id:entry.id,confirm:entry.id,acknowledge:exact})});
             const result=await res.json();
             if(res.ok&&result.success===true)await syncCredentialViews(kind,entry.id,result,message=>{$('v108Feedback').textContent=message;});
             else{$('v108Feedback').textContent=v111CloudflareError(result);v114Toast($('v108Feedback').textContent,'error');}
           }catch{$('v108Feedback').textContent='删除结果不确定，请先刷新账户清单，勿重复操作。';v114Toast($('v108Feedback').textContent,'warning');}
           finally{credentialSyncActive=false;remove.disabled=!v108Writable || val('enabled')!==false || usedByStore;}
         });
         card.append(title,subtitle,button,remove);if(document.body.dataset.v27Mode==='simple'){const selfcheck=document.createElement('button');selfcheck.type='button';selfcheck.className='v108-onboarding-check';selfcheck.textContent='一键接入自检';selfcheck.style.cssText='display:block;margin-top:8px';selfcheck.addEventListener('click',()=>runOnboarding(entry.id,kind));card.append(selfcheck);}(kind==='shopify'?output:whopOutput).append(card);
       }
     }
     if(!output.children.length)output.textContent='暂无 Shopify 店铺';
     if(!whopOutput.children.length)whopOutput.textContent='暂无 Whop 账户';
     const whops=data.whops||[];
     for(const store of data.stores||[]){
       const current=store.fields?.whop_profile?.value||'';
       const row=document.createElement('article');
       row.className='v110binding';
       row.style.cssText='background:#fff;border:1px solid #dce5ef;border-radius:9px;padding:10px';
       const heading=document.createElement('strong');
       heading.textContent=(store.name||store.id)+' ('+store.id+')';
       const currentText=document.createElement('span');
       currentText.className='v110muted';
       currentText.textContent='当前绑定：'+(whops.find(w=>w.id===current)?.name||current||'未关联');
       const label=document.createElement('label');label.textContent=current?'更换或解除 Whop 关联':'关联 Whop';
       const select=document.createElement('select');
       select.setAttribute('aria-label','为 '+store.id+' 选择 Whop 账户');
       const none=document.createElement('option');none.value='';none.textContent='暂不绑定 / 解除关联';select.append(none);
       for(const whop of whops){
         const option=document.createElement('option');
         option.value=whop.id;
         const sandbox=whop.fields?.sandbox?.value===true;
         option.textContent=(whop.name||whop.id)+' ('+whop.id+') · '+(sandbox?'Sandbox':'正式');
         select.append(option);
       }
       if(whops.some(w=>w.id===current))select.value=current;
       const notice=document.createElement('span');notice.className='v110muted';
       notice.textContent='保存时自动同步所选 Whop 的 Plan ID；不会删除旧账户，也不会自动开启订单同步。Plan 仍须通过 Sandbox API 验证。';
       const save=document.createElement('button');
       save.type='button';save.textContent='保存关联';
       const planOf=whop=>String(whop?.fields?.embed_test_plan_id?.value||'');
       const currentPlan=String(store.fields?.whop_embed_test_plan_id?.value||'');
       const needsSync=()=>select.value===current &&
         planOf(whops.find(w=>w.id===select.value))!==currentPlan;
       const updateSave=()=>{
         save.textContent=needsSync()?'同步当前关联 Plan':!select.value&&current?'解除关联':current?'更换关联':'关联 Whop 账户';
         save.disabled=!v108Writable||(select.value===current&&!needsSync());
       };
       select.addEventListener('change',updateSave);updateSave();
       save.addEventListener('click',async()=>{
         if(credentialSyncActive)return;
         const next=select.value;
         const target=whops.find(w=>w.id===next);
         if((next&&!target)||(next===current&&!needsSync()))return;
         const sandbox=target?.fields?.sandbox?.value===true;
         if(!confirm(!next?'确认解除关联？该店铺将停用，关闭相关付款路由与订单同步；保留双方账户及密钥。':(next===current?'确认同步当前店铺关联 Plan？':'确认更换 Whop 关联？')+'\\n'+
           '店铺：'+store.id+'\\n目标 Whop：'+next+
           (sandbox?'（Sandbox）':'（正式）')+
           '\\n将同步目标账户已保存的 Plan ID，仍须通过 Whop API 验证。不会删除旧 Whop 或自动启用订单同步。'))return;
         credentialSyncActive=true;save.disabled=true;
         notice.textContent='正在提交到 Cloudflare…';
         try{
           const res=await fetch('/admin/credentials/upsert',{
             method:'POST',cache:'no-store',
             headers:{Authorization:'Bearer '+getToken(),'Content-Type':'application/json'},
             body:JSON.stringify({kind:'shopify',id:store.id,confirm:store.id,
               patch:{whop_profile:next}})
           });
           const body=await res.json();
           if(res.ok&&body.success===true)await syncCredentialViews('shopify',store.id,body,message=>{notice.textContent=message;$('v108Feedback').textContent=message;});
           else{notice.textContent=v111CloudflareError(body);v114Toast(notice.textContent,'error');}
         }catch{notice.textContent='保存状态未知，请刷新核对后再操作。';v114Toast(notice.textContent,'warning');}
         finally{credentialSyncActive=false;updateSave();}
       });
       const routingLabel=document.createElement('label');routingLabel.textContent='Checkout 自动跳转（Sandbox）';
       const routingButton=document.createElement('button');routingButton.type='button';
       const routingOn=store.fields?.whop_embed_test_enabled?.value===true;
       const currentSandbox=whops.find(w=>w.id===current)?.fields?.sandbox?.value===true;
       routingButton.textContent=routingOn?'已开启 · 点击关闭':'已关闭 · 点击开启';
       routingButton.disabled=!v108Writable||(!currentSandbox&&!routingOn);
       const routingNotice=document.createElement('span');routingNotice.className='v110muted';
       routingNotice.textContent=currentSandbox?'仅控制沙盒前台跳转，不自动开启付款或建单。':'正式入口未发布，当前保留 Shopify 原生结账。';
       routingButton.addEventListener('click',async()=>{
         if(credentialSyncActive)return;
         credentialSyncActive=true;routingButton.disabled=true;
         try{
           const res=await fetch('/admin/credentials/upsert',{method:'POST',cache:'no-store',
             headers:{Authorization:'Bearer '+getToken(),'Content-Type':'application/json'},
             body:JSON.stringify({kind:'shopify',id:store.id,confirm:store.id,patch:{whop_embed_test_enabled:!routingOn}})});
           const body=await res.json();
           if(res.ok&&body.success===true)await syncCredentialViews('shopify',store.id,body,message=>{routingNotice.textContent=message;$('v108Feedback').textContent=message;});
           else{routingNotice.textContent=v111CloudflareError(body);v114Toast(routingNotice.textContent,'error');}
         }catch{routingNotice.textContent='保存状态未知，请刷新核对后再操作。';}
         finally{credentialSyncActive=false;routingButton.disabled=!v108Writable||(!currentSandbox&&!routingOn);}
       });
       const associationCheck=document.createElement('button');associationCheck.type='button';associationCheck.textContent='关联账户检查';associationCheck.className='v108-onboarding-check';
       associationCheck.addEventListener('click',()=>runOnboarding(store.id,'association'));
       const routingHeader=document.createElement('div');routingHeader.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap';routingHeader.append(routingLabel);if(document.body.dataset.v27Mode==='simple')routingHeader.append(associationCheck);
       label.append(select);row.append(heading,currentText,label,save,notice,routingHeader,routingButton,routingNotice);
       linksOutput.append(row);
     }
     if(!linksOutput.children.length)linksOutput.textContent='暂无可关联的 Shopify 店铺';
     if(!v108Writable)$('v108Feedback').textContent='只读模式：须先配置 Cloudflare 管理令牌才能添加或修改账户。';
   }catch{
     output.textContent='账户清单无法读取，请检查管理员登录。';
     v108Writable=false;$('v108Add').disabled=true;
   }
 }

 $('v108Add').addEventListener('click',async()=>{
   if(!v108Writable||credentialSyncActive||$('v108ShopifyDiscover')?.disabled)return;
   const kind=$('v108Kind').value,id=$('v108Id').value.trim();
   const patch={name:$('v108Name').value.trim(),note:$('v108Note').value.trim(),enabled:true};
   for(const input of $('v108Inputs').querySelectorAll('input[data-field]')){
     if(input.value.trim())patch[input.dataset.field]=input.value.trim();
   }
   if(kind==='whop'){
     if($('v108WhopDiscover')?.disabled)return;
     patch.sandbox=$('v108Environment').value==='sandbox';
   }
   const lookup=kind==='whop'?$('v108WhopDiscover'):$('v108ShopifyDiscover');
   if(!id||!patch.name||(kind==='whop'&&!patch.account_id)){
     $('v108Feedback').textContent='请先自动读取账户资料；查询失败请检查凭证后重试。';if(lookup&&!lookup.disabled)lookup.click();return;
   }
   if(kind==='shopify'&&patch.domain)patch.domain=patch.domain.toLowerCase().replace(/^https?:\/\//,'').replace(/\/+$/,'');
   const autoStorefront=kind==='shopify';
   const deploymentToken=kind==='shopify'?patch.deployment_token:undefined;delete patch.deployment_token;
   // Optional at creation; the existing selfcheck handles missing Storefront tokens.
   if(kind==='shopify'&&!patch.whop_profile){patch.whop_profile='';patch.enabled=false;}
   if(kind==='whop'&&(!patch.product_id||!patch.api_key||!patch.webhook_secret)){$('v108Feedback').textContent='请填写 API Key 和 Webhook Signing Secret，并选择产品。';return;}
   if(!/^[A-Za-z0-9_-]{1,64}$/.test(id)||!patch.name){
     $('v108Feedback').textContent='请填写有效的内部编号和显示名称';v114Toast($('v108Feedback').textContent,'error');return;
   }
   if(!confirm('确认新增 '+kind+' 账户 '+id+'（'+(patch.enabled?'启用':'停用')+'）？不会覆盖已有账户或自动开启正式付款。'))return;
   credentialSyncActive=true;$('v108Add').disabled=true;$('v108Feedback').textContent='正在安全创建…';
   try{
     const res=await fetch('/admin/credentials/upsert',{method:'POST',cache:'no-store',
       headers:{Authorization:'Bearer '+getToken(),'Content-Type':'application/json'},
       body:JSON.stringify({kind,id,confirm:id,create:true,patch,auto_storefront:autoStorefront,...(deploymentToken?{deployment_token:deploymentToken}:{})})});
     const data=await res.json();
     if(res.ok&&data.success===true){
       v108Draw();
       $('v108Id').value='';$('v108Name').value='';$('v108Note').value='';
       await syncCredentialViews(kind,id,data,message=>{$('v108Feedback').textContent=message+(data.deployment_status==='unconfirmed'?'；店铺已保存，部署 Token 保存未确认，请在自检核对。':'')+(data.storefront_status==='manual_required'?'；Storefront Token 待自动修复，请在自检核对权限。':'');});
     }else{if(data.reason==='STOREFRONT_TOKEN_MANUAL_REQUIRED'&&kind==='shopify'){const input=$('v108Inputs').querySelector('input[data-field="storefront_access_token"]');if(input){input.closest('label').hidden=false;v108Required(input.closest('label'),input,false);const help=input.closest('label').nextElementSibling;if(help?.classList.contains('v135-help'))help.hidden=false;}$('v108Inputs').dataset.storefrontAuto='';$('v108StorefrontStatus').textContent='自动获取或创建失败，可留空保存，再通过一键自检补充。';}$('v108Feedback').textContent=v111CloudflareError(data);v114Toast($('v108Feedback').textContent,'error');}
   }catch{$('v108Feedback').textContent='保存状态未知，请先刷新账户清单，勿重复创建。';v114Toast($('v108Feedback').textContent,'warning');}
   finally{credentialSyncActive=false;$('v108Add').disabled=!v108Writable;}
 });
 if(loginSection)new MutationObserver(()=>{
   if(!$('accounts').hidden)v108Load();
   else{for(const id of ['v110Shopify','v110Whop','v110Associations'])$(id).replaceChildren();$('v108Add').disabled=true;}
 }).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
 if(!$('accounts').hidden)v108Load();

 const syncSection=document.createElement('section');
 syncSection.id='v29paymentSync';
 syncSection.innerHTML='<h2>付款与订单同步状态</h2>'+
  '<p>检查各 Shopify 店铺关联的 Whop、嵌入组件配置以及自动订单同步条件。这里不发起付款或创建订单。</p>'+
  '<button type="button" id="v29checkSync">刷新付款接入状态</button>'+
  '<div id="v29syncOutput" role="status" aria-live="polite"></div>';
 $('accounts').insertBefore(syncSection,$('v27secrets'));
 const history=document.createElement('section');history.id='paymentAttemptHistory';
 history.innerHTML='<h2>付款记录</h2><p>按店铺读取已保存的付款尝试。历史账本不是 Whop 实时交易列表；未写入账本的请求不会显示。</p><label>Shopify 店铺 <select id="paymentHistoryStore"></select></label> <button type="button" id="paymentHistoryLoad">刷新付款记录</button> <button type="button" id="paymentHistoryMore" hidden>下一页</button><div id="paymentHistoryResult" role="status"></div>';
 $('accounts').insertBefore(history,syncSection);
 const historyStore=$('paymentHistoryStore'),historyOutput=$('paymentHistoryResult'),historyMore=$('paymentHistoryMore');
 let historyCursor=null,historyRevision=0;
 async function loadPaymentHistory(more=false){
   const rev=++historyRevision,session=getToken(),active=()=>rev===historyRevision&&session===getToken()&&!$('accounts').hidden;
   if(!more){historyCursor=null;historyMore.hidden=true;historyOutput.textContent='正在读取…';}
   try{
     if(!more){const response=await fetch('/admin/config',{cache:'no-store',headers:{Authorization:'Bearer '+session}});if(!response.ok)throw Error('config');const cfg=await response.json();if(!active())return;const selected=historyStore.value;historyStore.replaceChildren();for(const store of cfg.stores||[]){const opt=document.createElement('option');opt.value=store.id;opt.textContent=(store.name||store.id)+' · '+store.id;historyStore.append(opt);}if([...historyStore.options].some(o=>o.value===selected))historyStore.value=selected;}
     if(!historyStore.value){historyOutput.textContent='暂无店铺';return;}
     const url='/admin/payment-attempt-history?store_id='+encodeURIComponent(historyStore.value)+(more&&historyCursor?'&cursor='+encodeURIComponent(historyCursor):'');
     const response=await fetch(url,{cache:'no-store',headers:{Authorization:'Bearer '+session},signal:AbortSignal.timeout(45000)});const data=await response.json();if(!active())return;
     if(!response.ok||!Array.isArray(data.records))throw Error('HTTP '+response.status);
     if(!more)historyOutput.replaceChildren();
     const states={payment_confirmation_preparing:'提交结果待核查',payment_confirmation_submitted:'已提交，最终结果待核查',variant_payment_verified:'付款已核验',order_create_preparing:'付款已核验，建单处理中',order_created:'订单已确认',unknown:'状态待核查'};
     for(const item of data.records){const row=document.createElement('article');row.style.cssText='padding:12px;border-bottom:1px solid #dce5ef;overflow-wrap:anywhere';const title=document.createElement('strong');title.textContent=(item.reason?'请求异常，需核查':states[item.state]||'待核查')+' · USD$'+(item.amount_cents/100).toFixed(2);const info=document.createElement('p');info.textContent=[item.attempt_at?new Date(item.attempt_at*1000).toLocaleString():'时间未知',item.profile,item.environment,item.payment_id||'未记录 Payment ID',item.provider_http_status?'Whop HTTP '+item.provider_http_status:null,item.error_code,item.reason,item.order_created?'已建单':'未确认建单'].filter(Boolean).join(' · ');const ref=document.createElement('small');ref.textContent=item.intent_id;row.append(title,info,ref);historyOutput.append(row);}
     if(!data.records.length){const p=document.createElement('p');p.textContent='本页没有已记录的付款尝试，不代表没有付款请求。';historyOutput.append(p);}
     historyCursor=data.has_more?data.next_cursor:null;historyMore.hidden=!historyCursor;
   }catch(error){if(active())historyOutput.textContent='付款记录读取失败：'+error.message+'。不代表没有交易。';}
 }
 $('paymentHistoryLoad').addEventListener('click',()=>loadPaymentHistory());
 historyStore.addEventListener('change',()=>loadPaymentHistory());
 historyMore.addEventListener('click',()=>loadPaymentHistory(true));
 new MutationObserver(()=>{if($('accounts').hidden){historyRevision++;historyOutput.replaceChildren();historyStore.replaceChildren();historyMore.hidden=true;historyCursor=null;}}).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});


 const themeSection=document.createElement('section');
 themeSection.id='themeCompatibilityPanel';
 themeSection.innerHTML='<h2>Shopify 主题兼容检测</h2>'+
   '<p>按店铺检查当前发布主题的 App Embed、原生页眉及购物车标记。仅检测，不修改主题或付款设置。</p>'+
   '<label for="themeCompatibilityStore">选择 Shopify 店铺</label> '+
   '<select id="themeCompatibilityStore"><option value="">请选择店铺</option></select> '+
   '<button type="button" id="themeCompatibilityLoad">刷新店铺</button> '+
   '<button type="button" id="themeCompatibilityCheck">检测主题兼容性</button>'+
   '<div id="themeCompatibilityResult" role="status" aria-live="polite"></div>';
 $('accounts').insertBefore(themeSection,syncSection);
 const themeSelect=$('themeCompatibilityStore'),themeOutput=$('themeCompatibilityResult');
 async function loadThemeStores(snapshot=null){
   if($('accounts').hidden)return;
   const selected=themeSelect.value;
   try{
     const r=Array.isArray(snapshot?.stores)?null:await fetch('/admin/config',{cache:'no-store',headers:{Authorization:'Bearer '+getToken()}});
     if(r&&!r.ok)throw Error('读取失败');
     const data=r?await r.json():snapshot;
     themeSelect.replaceChildren();
     for(const store of (data.stores||[]).filter(x=>x.enabled)){
       const option=document.createElement('option');option.value=store.id;option.textContent=store.name+' · '+store.domain;themeSelect.append(option);
     }
     if([...themeSelect.options].some(o=>o.value===selected))themeSelect.value=selected;
   }catch{themeOutput.textContent='无法读取店铺，请重新登录或刷新店铺。';}
 }
 $('themeCompatibilityLoad').addEventListener('click',loadThemeStores);
 $('themeCompatibilityCheck').addEventListener('click',async()=>{
   if(!themeSelect.value){await loadThemeStores();if(!themeSelect.value){themeOutput.textContent='暂无启用的店铺';return;}}
   const btn=$('themeCompatibilityCheck');btn.disabled=true;themeOutput.textContent='检测中…';
   try{
     const r=await fetch('/admin/theme-compatibility?id='+encodeURIComponent(themeSelect.value),{cache:'no-store',headers:{Authorization:'Bearer '+getToken()}});
     const data=await r.json();if(!r.ok)throw Error('检测失败');
     themeOutput.replaceChildren();
     for(const page of data.pages||[]){
       const p=document.createElement('p');
       p.textContent=page.path+' · '+(!page.available?'无法读取（HTTP '+(page.http_status||'未知')+'）':
         '应用嵌入 '+(page.app_embed_present?'发现':'未发现')+' · 主题检测嵌入 '+(page.compatibility_embed_present?'发现':'未发现')+
         ' · 页眉标记 '+(page.native_header_markers?'发现':'未发现')+' · 购物车标记 '+(page.native_cart_markers?'发现':'未发现')+
         ' · 动态结账标记 '+(page.accelerated_checkout_markers?'发现':'未发现'));
       themeOutput.append(p);
     }
     if(data.storefront_access_denied){const p=document.createElement('p');p.textContent='店铺拒绝服务器读取（HTTP 403），这不代表主题不兼容。';themeOutput.append(p);}
     const check=data.admin_theme_check;
     if(check&&check.status!=='not_needed'){
       const p=document.createElement('p');
       p.textContent=check.status==='published_theme_verified'?'已通过 Shopify Admin API 识别当前发布主题：'+check.theme.name:
         check.status==='permission_required'?'当前应用缺少 read_themes 只读授权。请通过 Shopify 正常授权流程添加权限；不会自动修改主题。':
         'Admin API 主题检测未完成：'+check.status;
       themeOutput.append(p);
     }
     const configuration=check?.configuration;
     if(configuration){
       const heading=document.createElement('h3');heading.textContent='主题配置只读扫描';themeOutput.append(heading);
       const summary=document.createElement('p');
       summary.textContent=configuration.status==='read_only_scan_completed'?'已读取可解析的主题配置。以下仅为已知配置标记，未验证实际浏览器行为。':'主题配置读取未完成：'+configuration.status;
       themeOutput.append(summary);
       for(const file of configuration.files||[]){
         const details=document.createElement('details');
         const title=document.createElement('summary');title.textContent=file.filename+' · '+(file.parsed?'已解析':'无法解析');details.append(title);
         const list=document.createElement('ul');
         for(const block of file.app_block_candidates||[]){
           const li=document.createElement('li');li.textContent='应用区块候选：'+block.block+' · '+(block.disabled?'标记为停用':'未标记停用')+' · 应用归属未验证';list.append(li);
         }
         for(const setting of file.known_boolean_settings||[]){
           const li=document.createElement('li');li.textContent=setting.setting+'：'+(setting.value?'开启':'关闭');list.append(li);
         }
         if(!list.children.length){const li=document.createElement('li');li.textContent='未发现已知标记，不代表该功能不存在或已禁用。';list.append(li);}
         if(file.scan_truncated){const li=document.createElement('li');li.textContent='扫描结果已截断。';list.append(li);}
         details.append(list);themeOutput.append(details);
       }
     }
     const note=document.createElement('p');note.textContent='仅检查服务端 HTML 与已授权主题配置中的已知标记，不代表动态 Quick View 或付款功能已通过。主题检测 App Embed 需在各店铺当前主题中单独启用。';themeOutput.append(note);
     if(professional){const pre=document.createElement('pre');pre.textContent=JSON.stringify(data,null,2);themeOutput.append(pre);}
   }catch{themeOutput.textContent='主题检测失败，请检查店铺访问状态及管理员登录。';}
   finally{btn.disabled=false;}
 });
 if(loginSection)new MutationObserver(()=>{if(!$('accounts').hidden)loadThemeStores();}).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
 if(!$('accounts').hidden)loadThemeStores();


 // Standalone release controls are visible directly after login in both modes.
 // Loading this panel is read-only and never changes release configuration.
 function releaseDiagnosticText(data,status){
   const labels={CLOUDFLARE_REQUEST_TIMEOUT:'请求超时',CLOUDFLARE_NETWORK_ERROR:'网络连接失败',CLOUDFLARE_UNEXPECTED_REDIRECT:'接口返回重定向',CLOUDFLARE_RESPONSE_NOT_JSON:'接口返回非 JSON 内容',CLOUDFLARE_TOKEN_AUTH_FAILED:'令牌认证失败',CLOUDFLARE_PERMISSION_DENIED:'权限不足',CLOUDFLARE_ACCOUNT_OR_WORKER_NOT_FOUND:'账户或 Worker 未找到',CLOUDFLARE_RATE_LIMIT:'请求频率超限',CLOUDFLARE_SETTINGS_READ_OK:'配置读取成功',CLOUDFLARE_CONFIGURATION_MISSING:'管理配置缺失',CLOUDFLARE_BINDING_INVENTORY_INVALID:'绑定列表格式异常'};
   return [data.ok===true?'读取成功':String(data.error||'请求失败'),
     data.cloudflare_stage?'阶段：'+(data.cloudflare_stage==='settings_lookup'?'读取配置':'更新配置'):'',
     '后台 HTTP '+status,
     data.cloudflare_http_status===null?'Cloudflare HTTP：未收到响应':Number.isInteger(data.cloudflare_http_status)?'Cloudflare HTTP '+data.cloudflare_http_status:'',
     data.reason?'原因：'+(labels[data.reason]||data.reason)+' ('+data.reason+')':'',
     Array.isArray(data.cloudflare_error_codes)&&data.cloudflare_error_codes.length?'Cloudflare 错误代码：'+data.cloudflare_error_codes.join(', '):'',
     data.response_format?'响应类型：'+data.response_format:'',
     data.release_binding_types?'发布绑定类型：'+Object.entries(data.release_binding_types).map(([k,v])=>k+'='+v).join('；'):'',
     data.update_outcome_unconfirmed===true?'更新结果尚未确认，请先刷新状态，勿重复提交。':''].filter(Boolean).join(' · ');
 }
 function makeProductionReleaseControl(store){
         const release=document.createElement('div');release.style.cssText='padding:12px;margin:10px 0;border:1px solid #dce3ed;border-radius:8px';
         const heading=document.createElement('strong');heading.textContent='正式付款开关（商户控制）';release.append(heading);
         const label=document.createElement('label');label.style.cssText='display:flex;align-items:center;gap:8px;margin:10px 0';
         const sw=document.createElement('input');sw.type='checkbox';sw.setAttribute('role','switch');sw.setAttribute('aria-label','正式付款开关');
         sw.checked=store.production_release_configured===true;sw.disabled=store.production_release_editable!==true;
         const switchText=document.createTextNode(sw.checked?'已配置正式付款与建单':'正式付款关闭');label.append(sw,switchText);release.append(label);
         const details=document.createElement('div');details.hidden=true;
         const ref=document.createElement('input');ref.type='text';ref.maxLength=160;ref.placeholder='授权邮件或工单参考编号（勿填写密钥）';ref.setAttribute('aria-label','发布授权参考编号');
         const confirm=document.createElement('label');confirm.style.cssText='display:flex;gap:8px;align-items:flex-start;margin:10px 0';
         const att=document.createElement('input');att.type='checkbox';
         confirm.append(att,document.createTextNode('我确认已取得本店铺正式付款和替代结账所需的权限，由我负责正式发布。'));
         const save=document.createElement('button');save.type='button';save.textContent='保存正式发布配置';
         const msg=document.createElement('p');msg.setAttribute('role','status');
         details.append(ref,confirm,save);release.append(details,msg);
         const note=document.createElement('p');note.textContent='开启后可能产生真实扣款与正式订单。系统只记录商户确认，不独立核实授权。关闭前请确认没有待处理的付款或建单。不会修改 Checkout 跳转。';release.append(note);
         let original=sw.checked;
         sw.addEventListener('change',()=>{details.hidden=false;ref.hidden=!sw.checked;confirm.hidden=!sw.checked;att.checked=false;ref.value='';msg.textContent='尚未保存，当前线上状态未改变。';});
         save.addEventListener('click',async()=>{
           const t=getToken(),enabled=sw.checked;if(!t||$('accounts').hidden)return;
           if(enabled&&(!att.checked||ref.value.trim().length<8)){msg.textContent='请确认实际发布权限并填写参考编号。';return;}
           if(!window.confirm((enabled?'启用正式付款和自动建单：':'关闭正式付款和自动建单：')+store.shop+'？'))return;
           save.disabled=true;sw.disabled=true;
           try{
             const body={store_id:store.id,enabled,confirm:store.shop,...(enabled?{approval_reference:ref.value.trim(),merchant_attestation:true}:{})};
             const r=await fetch('/admin/production-release',{method:'POST',cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify(body)});
             const data=await r.json();
             if(!r.ok||data.configuration_update_accepted!==true)throw Error(releaseDiagnosticText(data,r.status));
             msg.textContent='Cloudflare 已接受配置更新，请刷新付款与订单同步状态确认生效。未发起扣款或建单。';details.hidden=true;original=enabled;switchText.textContent=enabled?'已提交开启，请刷新核对':'已提交关闭，请刷新核对';
           }catch(error){sw.checked=original;msg.textContent='保存未确认：'+String(error.message||'请求失败')+'。请刷新状态后再操作。';}
           finally{save.disabled=false;sw.disabled=false;}
         });
         return release;

 }
 const releaseSection=document.createElement('section');
 releaseSection.id='productionReleasePanel';
 releaseSection.className='v130-section';
 releaseSection.style.cssText='border:1px solid #cbd5e1;border-radius:12px;padding:16px;margin:12px 0;background:#fff';
 const releaseHeading=document.createElement('h2');releaseHeading.textContent='正式付款开关';
 const releaseHelp=document.createElement('p');releaseHelp.textContent='选择对应店铺管理正式付款和自动建单；不会影响 Checkout 跳转。';
 const releaseReload=document.createElement('button');releaseReload.type='button';releaseReload.textContent='刷新正式付款状态';
 const releaseOutput=document.createElement('div');releaseOutput.setAttribute('aria-live','polite');
 const diagnosticBtn=document.createElement('button');diagnosticBtn.type='button';diagnosticBtn.textContent='检测 Cloudflare 配置权限（只读）';diagnosticBtn.style.marginLeft='8px';
 const diagnosticOutput=document.createElement('p');diagnosticOutput.setAttribute('role','status');diagnosticOutput.style.cssText='overflow-wrap:anywhere;white-space:pre-wrap';
 diagnosticBtn.addEventListener('click',async()=>{
   const token=getToken();if(!token||$('accounts').hidden)return;
   diagnosticBtn.disabled=true;diagnosticOutput.textContent='正在读取 Cloudflare 配置接口…';
   try{
     const r=await fetch('/admin/production-release/diagnostic',{cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+token}});
     const d=await r.json();
     if(getToken()===token&&!$('accounts').hidden)diagnosticOutput.textContent=releaseDiagnosticText(d,r.status)+'。此检测未保存配置、未开启付款。';
   }catch{if(getToken()===token&&!$('accounts').hidden)diagnosticOutput.textContent='后台诊断接口请求失败，未收到可解析结果。';}
   finally{diagnosticBtn.disabled=false;}
 });
 releaseSection.append(releaseHeading,releaseHelp,releaseReload,diagnosticBtn,diagnosticOutput,releaseOutput);
 $('accounts').prepend(releaseSection);
 let releaseGeneration=0;
 async function loadProductionRelease(){
   const run=++releaseGeneration,t=getToken();
   if($('accounts').hidden||!t){releaseOutput.replaceChildren();return;}
   releaseReload.disabled=true;releaseOutput.textContent='正在读取店铺付款状态…';
   try{
     const res=await fetch('/admin/payment-sync/status',{cache:'no-store',headers:{Authorization:'Bearer '+t}});
     if(!res.ok)throw Error('status unavailable');
     const data=await res.json();
     if(run!==releaseGeneration||getToken()!==t||$('accounts').hidden)return;
     if(!Array.isArray(data.stores))throw Error('store list unavailable');
     releaseOutput.replaceChildren();
     if(!data.stores.length){releaseOutput.textContent='没有已配置的店铺。';return;}
     for(const store of data.stores){
       const row=document.createElement('article');
       const title=document.createElement('strong');title.textContent=store.id+' · '+store.shop;
       row.append(title);
       if(store.checkout_environment==='production'){
         row.append(makeProductionReleaseControl(store));
         if(store.production_release_editable!==true){const p=document.createElement('p');p.textContent='当前服务器未配置可写的管理权限，开关仅显示状态。';row.append(p);}
       }else{
         const p=document.createElement('p');p.textContent='当前关联 '+(store.checkout_environment==='sandbox'?'Sandbox 测试账户':'未识别环境')+'，正式付款开关不可用。';row.append(p);
       }
       releaseOutput.append(row);
     }
   }catch{if(run===releaseGeneration)releaseOutput.textContent='无法读取付款状态，请确认登录后点击刷新正式付款状态。';}
   finally{if(run===releaseGeneration)releaseReload.disabled=false;}
 }
 releaseReload.addEventListener('click',loadProductionRelease);
 document.addEventListener('v27-config-confirmed',loadProductionRelease);
 new MutationObserver(()=>{if($('accounts').hidden){++releaseGeneration;releaseOutput.replaceChildren();diagnosticOutput.textContent='';}else loadProductionRelease();}).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
 if(!$('accounts').hidden)loadProductionRelease();

 $('v29checkSync').addEventListener('click',async()=>{
   const output=$('v29syncOutput');
   output.replaceChildren();
   output.textContent='检查中…';
   try{
     const response=await fetch('/admin/payment-sync/status',{
       cache:'no-store',headers:{Authorization:'Bearer '+getToken()}});
     if(!response.ok)throw Error('无法读取');
     const data=await response.json();
     output.replaceChildren();
     for(const store of (data.stores||[])){
       const row=document.createElement('article');
       const title=document.createElement('strong');
       title.textContent=store.id+' · '+store.shop;
       const desc=document.createElement('p');
       const state=store.webhook_order_sync_armed?'队列同步条件已配置（未验证真实付款）':
         '自动订单同步未开启';
       desc.textContent='Whop '+store.whop_profile+
        ' · 嵌入计划 '+(store.whop_embed_plan_bound?'已绑定':'未绑定')+
        ' · '+state;
       const envLine=document.createElement('p');
       envLine.textContent='当前关联环境：'+(store.checkout_environment==='sandbox'?'Sandbox（测试）':store.checkout_environment==='production'?'正式账户':'未识别')+
         ' · 沙盒付款 '+(store.sandbox_payment_configured?'配置就绪':'未启用')+
         ' · 沙盒建单 '+(store.sandbox_order_configured?'配置就绪':'未启用');
       const gate=document.createElement('p');
       gate.textContent=store.production_checkout_enabled?'正式结账已启用':'正式结账尚未开放（不会自动启用）';
       const labels={PRODUCTION_PROFILE_REQUIRED:'需绑定独立正式 Whop 账户',PRODUCTION_PAYMENT_PATH_NOT_RELEASED:'正式付款链路待发布',PRODUCTION_PAYMENT_PERMISSION_NOT_VERIFIED:'正式收款权限待核验',PRODUCTION_ORDER_READBACK_NOT_VERIFIED:'正式订单独立回读待核验',MERCHANT_LIVE_ACCEPTANCE_REQUIRED:'需商户确认正式环境验收'};
       const list=document.createElement('ul');
       for(const code of store.production_checkout_blockers||[]){
         const li=document.createElement('li');li.textContent=labels[code]||code;list.append(li);
       }
       row.append(title,desc,envLine,gate,list);
       const configDetails=document.createElement('details');configDetails.open=false;
       const configTitle=document.createElement('summary');configTitle.textContent='付款与订单同步配置明细';configDetails.append(configTitle);
       const configLabels={store_and_account_enabled:'店铺与账户启用',explicit_production_environment:'明确的正式账户',global_auto_sync_enabled:'Cloudflare 全局同步开关',queue_configured:'Cloudflare Queue',unique_whop_mapping:'唯一店铺关联',enable_order_import:'店铺订单导入开关',enable_webhook_order_sync:'店铺 Webhook 同步开关',whop_embed_plan_bound:'Plan ID 配置'};
       for(const [key,value] of Object.entries(store.webhook_order_sync_checks||{})){
         const p=document.createElement('p');p.textContent=(value===true?'✓ 已配置':'✗ 未配置')+' · '+(configLabels[key]||key);configDetails.append(p);
       }
       const globalHint=document.createElement('p');globalHint.textContent='全局变量：'+(data.global_auto_sync_variable||'WHOP_AUTO_ORDER_SYNC_ENABLED')+'；当前 '+(data.global_auto_sync_enabled?'true':'false')+'。配置状态不等于实际付款或建单验证。';configDetails.append(globalHint);
       const planHint=document.createElement('p');planHint.textContent='已保存 Plan：'+(store.whop_embed_plan_id||'未配置')+'；归属需通过下方 Plan 查询核对。';configDetails.append(planHint);
       row.append(configDetails);
       const syncQa=document.createElement('details');syncQa.open=false;
       const qaHeading=document.createElement('summary');qaHeading.textContent='订单同步模拟开关（不修改真实配置）';syncQa.append(qaHeading);
       const qaHelp=document.createElement('p');qaHelp.textContent='仅模拟三个配置开关及就绪条件，不接收真实付款、不发送队列消息、不创建订单。';syncQa.append(qaHelp);
       const qaFlags={};
       for(const [key,label] of [['global','Cloudflare 全局同步'],['import','店铺订单导入'],['webhook','Webhook 自动同步']]){
         const l=document.createElement('label');l.style.cssText='display:flex;align-items:center;gap:10px;margin:10px 0;cursor:pointer';
         const input=document.createElement('input');input.type='checkbox';input.setAttribute('role','switch');input.setAttribute('aria-label',label+'（模拟）');input.style.cssText='appearance:none;display:inline-block;width:42px;height:24px;border:1px solid #94a3b8;border-radius:16px;background:#cbd5e1;cursor:pointer;flex:none';
         const paint=()=>{input.style.background=input.checked?'#20548a':'#cbd5e1';input.style.boxShadow=input.checked?'inset -18px 0 0 0 white':'inset 18px 0 0 0 white';};
         paint();input.addEventListener('change',paint);qaFlags[key]=input;
         const text=document.createElement('span');text.textContent=label;l.append(input,text);syncQa.append(l);
       }
       const simulate=document.createElement('button');simulate.type='button';simulate.textContent='检测模拟同步效果';
       const simulationResult=document.createElement('p');simulationResult.setAttribute('role','status');
       simulate.addEventListener('click',async()=>{
         const t=getToken();if(!t||$('accounts').hidden)return;
         simulate.disabled=true;
         const params=new URLSearchParams({store_id:store.id,...Object.fromEntries(Object.entries(qaFlags).map(([k,v])=>[k,String(v.checked)]))});
         try{
           const r=await fetch('/admin/order-sync-qa?'+params,{cache:'no-store',headers:{Authorization:'Bearer '+t}});
           const result=await r.json();if(!r.ok||result.simulation_only!==true||result.order_created!==false)throw Error('模拟检查失败');
           simulationResult.textContent=(result.simulated_ready?'模拟同步配置就绪':'模拟配置未就绪：'+Object.entries(result.checks).filter(([,v])=>!v).map(([k])=>k).join('、'))+'；未改变真实开关，未发送队列消息或创建订单。';
         }catch{simulationResult.textContent='模拟检查失败，请检查登录状态。';}
         finally{simulate.disabled=false;}
       });
       syncQa.append(simulate,simulationResult);row.append(syncQa);
       const preflight=document.createElement('button');preflight.type='button';preflight.textContent='正式账户技术预检（只读）';
       const result=document.createElement('pre');result.hidden=true;
       const hint=document.createElement('p');hint.setAttribute('role','status');
       preflight.addEventListener('click',async()=>{
         preflight.disabled=true;hint.textContent='正在核对已关联账户…';result.hidden=true;result.textContent='';
         try{
           const r=await fetch('/admin/production-preflight?id='+encodeURIComponent(store.id),{cache:'no-store',headers:{Authorization:'Bearer '+getToken()}});
           const data=await r.json();if(!r.ok)throw Error('preflight_failed');
           hint.textContent=(data.technical_preflight_passed?'技术读取检查通过':'技术读取检查未通过：'+(data.technical_blockers||[]).join('、'))+'。本检查不验证正式扣款权限，不启用正式支付。';
           if(professional){result.textContent=JSON.stringify(data,null,2);result.hidden=false;}
         }catch{hint.textContent='检查失败，请确认登录状态。';}
         finally{preflight.disabled=false;}
       });
       row.append(preflight,hint,result);
       if(store.checkout_environment!=='production'){
         const reason=document.createElement('p');reason.textContent='Production Checkout 隔离测试不可用：当前关联环境为 '+(store.checkout_environment||'未识别')+'，需先绑定已启用的正式 Whop 账户。';row.append(reason);
       }
       if(store.checkout_environment==='production'){
         const launch=document.createElement('button');launch.type='button';launch.textContent='进入店铺前台验收（不扣款）';
         const launchStatus=document.createElement('p');launchStatus.setAttribute('role','status');
         launch.addEventListener('click',async()=>{
           const t=getToken();if(!t||$('accounts').hidden)return;
           launch.disabled=true;
           try{
             const r=await fetch('/admin/merchant-preview-ticket',{method:'POST',cache:'no-store',redirect:'error',
               headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify({store_id:store.id})});
             const d=await r.json();
             if(!r.ok||d.ok!==true||d.payment_enabled!==false||d.order_creation_enabled!==false||getToken()!==t||$('accounts').hidden)throw Error('Preview unavailable');
             const url=new URL(d.launch_url);
             if(url.origin!=='https://'+store.shop||url.pathname!=='/cart'||!url.hash.startsWith('#merchant-preview=mp1.'))throw Error('Unexpected preview URL');
             const a=document.createElement('a');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent='打开店铺购物车（15 分钟验收会话）';
             launchStatus.replaceChildren(a,document.createTextNode(' · 在该标签页点击正常 Checkout。'));
           }catch{launchStatus.textContent='前台验收启动失败，请检查正式账户关联。';}
           finally{launch.disabled=false;}
         });
         row.append(launch,launchStatus);
         const preview=document.createElement('button');preview.type='button';
         preview.textContent='正式收款入口预检与预览';
         const panel=document.createElement('div');
         panel.hidden=true;panel.setAttribute('role','status');
         panel.style.cssText='margin:10px 0;padding:12px;border:1px solid #dce3ed;border-radius:8px;background:#f8fafc;overflow-wrap:anywhere';
         let previewGeneration=0;
         preview.addEventListener('click',async()=>{
           const run=++previewGeneration,adminToken=getToken();
           preview.disabled=true;panel.hidden=false;panel.textContent='正在验证正式 Whop 账户、Shopify 权限及已配置 Plan…';
           const read=async path=>{
             const response=await fetch(path,{method:'GET',cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+adminToken}});
             const data=await response.json();
             if(!response.ok)throw Error('HTTP '+response.status+(typeof data.reason==='string'?' · '+data.reason:''));
             return data;
           };
           const suffix='?id='+encodeURIComponent(store.id);
           const [accountResult,planResult,componentResult]=await Promise.allSettled([
             read('/admin/production-preflight'+suffix),
             read('/admin/whop-plan-check'+suffix),
             read('/admin/payment-element-preview-link?mode=production_preview&store_id='+encodeURIComponent(store.id))
           ]);
           try{
             if(run!==previewGeneration||$('accounts').hidden||getToken()!==adminToken){panel.replaceChildren();panel.hidden=true;return;}
             panel.replaceChildren();
             const h=document.createElement('h3');h.textContent='Production · 管理员只读预览';panel.append(h);
             const line=(label,value)=>{const p=document.createElement('p');p.textContent=label+'：'+value;panel.append(p);};
             const state=v=>v===true?'通过':v===false?'未通过':'未验证';
             const account=accountResult.status==='fulfilled'?accountResult.value:null;
             const plan=planResult.status==='fulfilled'?planResult.value:null;
             line('店铺',store.id+' · '+store.shop);
             line('当前绑定环境',account?.environment||'未验证');
             line('Shopify API',state(account?.shopify_connected));
             line('Whop 商品 API',state(account?.whop_product_access));
             line('Whop Payment API 读取权限',state(account?.whop_payment_read_verified)+' · HTTP '+(account?.whop_payment_read_http_status??'—')+' · '+(account?.whop_payment_read_status||'未检查'));
             line('Whop Payment API 扣款执行','尚未通过真实交易核验');
             line('Whop 商户归属',account?.whop_ownership_status||'未验证');
             line('Shopify 权限缺失',Array.isArray(account?.missing_shopify_scopes)?account.missing_shopify_scopes.join(', ')||'无':'未验证');
             line('正式账户技术预检',state(account?.technical_preflight_passed));
             if(account?.technical_blockers?.length)line('技术阻塞项',account.technical_blockers.join('、'));
             if(accountResult.status==='rejected')line('账户接口',String(accountResult.reason?.message||'读取失败'));
             line('已配置 Plan 查询',plan?.configured===false?'未配置':state(plan?.connected));
             if(plan?.plan_id)line('Plan ID',plan.plan_id);
             if(plan?.reason)line('Plan 检测说明',plan.reason==='NO_WHOP_PLAN_CONFIGURED'?'尚未配置 Plan ID':String(plan.reason));
             if(plan?.configured===false){
               line('关联商品 Plan 查询',String(plan.candidates_check||'未检查')+(Number.isInteger(plan.candidates_http_status)?' · HTTP '+plan.candidates_http_status:''));
               for(const candidate of plan.candidate_plans||[]){
                 line('可选 Plan',candidate.id+' · '+String(candidate.billing_type||'未知')+' · '+String(candidate.initial_price??'未知')+' '+String(candidate.currency||''));
               }
               const candidates=(plan.candidate_plans||[]).filter(p=>/^plan_[A-Za-z0-9]{1,100}$/.test(p.id||'')&&p.billing_type==='one_time'&&String(p.currency||'').toLowerCase()==='usd');
               if(candidates.length){
                 const label=document.createElement('label');label.textContent='选择正式 Whop Plan';
                 const pick=document.createElement('select');pick.setAttribute('aria-label','选择正式 Whop Plan');
                 for(const candidate of candidates){
                   const option=document.createElement('option');option.value=candidate.id;
                   option.textContent=candidate.id+' · USD '+String(candidate.initial_price??'未知');pick.append(option);
                 }
                 if(candidates.length>1){const prompt=document.createElement('option');prompt.value='';prompt.textContent='请选择实际对应商品的 Plan';pick.prepend(prompt);pick.value='';}
                 const bind=document.createElement('button');bind.type='button';bind.textContent='验证并绑定 Plan';
                 const feedback=document.createElement('p');feedback.setAttribute('role','status');
                 bind.disabled=!pick.value;pick.addEventListener('change',()=>{bind.disabled=!pick.value;});
                 bind.addEventListener('click',async()=>{
                   if(!pick.value||credentialSyncActive||getToken()!==adminToken||$('accounts').hidden)return;
                   const selected=pick.value;
                   if(!window.confirm('确认绑定 '+store.id+' 的 '+selected+'？仅保存 Plan，不开启付款或订单同步。'))return;
                   credentialSyncActive=true;bind.disabled=true;pick.disabled=true;feedback.textContent='正在验证 Plan 归属并保存…';
                   try{
                     const response=await fetch('/admin/production-plan-bind',{method:'POST',cache:'no-store',redirect:'error',
                       headers:{Authorization:'Bearer '+adminToken,'Content-Type':'application/json'},
                       body:JSON.stringify({store_id:store.id,plan_id:selected,confirm:store.id})});
                     const result=await response.json();
                     if(response.ok&&result.success===true){
                       await syncCredentialViews('shopify',store.id,result,message=>{feedback.textContent=message;});
                     }else feedback.textContent=[String(result.error||'绑定失败'),result.detail_status?'详情接口：'+result.detail_status:'',result.list_status?'列表接口：'+result.list_status:''].filter(Boolean).join(' · ');
                   }catch{feedback.textContent='保存状态未知，请刷新核对，勿重复提交。';}
                   finally{credentialSyncActive=false;pick.disabled=false;bind.disabled=!pick.value;}
                 });
                 label.append(pick);panel.append(label,bind,feedback);
               }else line('Plan 绑定','暂无可选的美元单次付款 Plan；请核查商品或手动提供正确的 Plan ID。');
             }
             if(plan?.configured===true&&plan?.connected===true){
               line('Plan 商户 / 商品归属',state(plan.account_match)+' / '+state(plan.product_match));
               line('Plan 单次付款',state(plan.one_time));
               line('Plan 标价（非 Shopify 最终报价）',String(plan.base_price??'未返回')+' '+String(plan.currency||''));
             }
             if(planResult.status==='rejected')line('Plan 接口',String(planResult.reason?.message||'读取失败'));
             line('正式结账与自动建单','未开启；本入口不提交付款、不采集卡号、不创建订单');
             const note=document.createElement('p');note.textContent='Shopify Payments 测试模式不会限制 Whop Production 的真实扣款。正式 Plan 收银链接仅对应 Whop 自身商品标价，不对应 Shopify 动态购物车，不会自动同步订单。';panel.append(note);
             if(account?.environment==='production'&&account?.technical_preflight_passed===true&&plan?.production_hosted_purchase_url_verified===true){
               try{
                 const url=new URL(plan.production_hosted_purchase_url);
                 if(url.protocol==='https:'&&url.hostname==='whop.com'&&!url.username&&!url.password&&!url.port&&
                   !url.search&&!url.hash&&/^plan_[A-Za-z0-9]+$/.test(plan.plan_id)&&
                   url.pathname.split('/').filter(Boolean).slice(-2).join('/')==='checkout/'+plan.plan_id){
                   const launch=document.createElement('a');launch.href=url.href;launch.target='_blank';launch.rel='noopener noreferrer';
                   launch.textContent='打开本店关联商品的 Whop 正式收银页（真实付款环境）';
                   launch.addEventListener('click',event=>{
                     if($('accounts').hidden||getToken()!==adminToken||!window.confirm('将打开 Whop 正式收银页。它不是 Shopify 购物车结账；提交付款可能产生真实扣款。是否继续？'))event.preventDefault();
                   });
                   const p=document.createElement('p');p.append(launch);panel.append(p);
                 }
               }catch{}
             }else line('本店正式收银链接','未通过正式账户及 Plan 链接验证');
             const component=componentResult.status==='fulfilled'?componentResult.value:null;
             if(component?.ok===true&&component.environment==='production'&&component.payment_submission_enabled===false){
               try{
                 const url=new URL(component.preview_url);
                 if(url.origin==='https://whop-payment-element-preview.n327915941.workers.dev'&&url.pathname==='/'&&
                   url.searchParams.get('production_preview')==='1'&&!url.searchParams.has('embed')&&!url.searchParams.has('parent_origin')){
                   const qa=document.createElement('a');qa.href=url.href;qa.target='_blank';qa.rel='noopener noreferrer';
                   qa.textContent='测试本店正式账户的真实 Whop 信用卡组件（禁止付款）';
                   const p=document.createElement('p');p.append(qa);panel.append(p);
                   line('Production 组件','入口已生成；浏览器实际加载尚需验证');
                   const qaBox=document.createElement('section');
                   qaBox.style.cssText='margin:12px 0;padding:12px;border:1px solid #cbd5e1;border-radius:8px';
                   const qaTitle=document.createElement('h3');qaTitle.textContent='Production Checkout 隔离测试（模拟金额，不扣款）';
                   const qaNote=document.createElement('p');qaNote.textContent='输入测试购物车金额，点击 Checkout 加载正式 Whop 组件，再执行模拟提交。不要输入真实卡号。此入口仅在管理后台使用，不替换消费者结账。';
                   const fields=[['subtotal_cents','商品小计（美分）',4999],['shipping_cents','运费（美分）',700],['tax_cents','税费（美分）',0],['discount_cents','优惠（美分）',0]];
                   const inputs={};qaBox.append(qaTitle,qaNote);
                   const amountGrid=document.createElement('div');amountGrid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin:12px 0';qaBox.append(amountGrid);
                   for(const [key,label,initial] of fields){
                     const l=document.createElement('label');l.textContent=label;
                     const input=document.createElement('input');input.type='number';input.min='0';input.max='10000000';input.step='1';input.value=String(initial);
                     input.setAttribute('aria-label',label);inputs[key]=input;l.style.cssText='display:flex;flex-direction:column;gap:5px;min-width:0';input.style.cssText='width:100%;box-sizing:border-box;min-width:0';l.append(input);amountGrid.append(l);
                   }
                   const enter=document.createElement('button');enter.type='button';enter.textContent='Checkout（隔离测试）';
                   const submit=document.createElement('button');submit.type='button';submit.textContent='模拟付款提交（不扣款）';submit.disabled=true;
                   const qaStatus=document.createElement('p');qaStatus.setAttribute('role','status');
                   const frame=document.createElement('iframe');frame.title='正式 Whop 官方组件显示测试';frame.hidden=true;frame.style.cssText='width:100%;height:560px;border:0';frame.referrerPolicy='no-referrer';
                   let fixture=null,generation=0;
                   function reset(){generation++;fixture=null;submit.disabled=true;frame.hidden=true;frame.removeAttribute('src');qaStatus.textContent='金额已变更，请重新点击 Checkout。';}
                   for(const input of Object.values(inputs))input.addEventListener('input',reset);
                   enter.addEventListener('click',async()=>{
                     const g=++generation;fixture=null;submit.disabled=true;frame.hidden=true;frame.removeAttribute('src');
                     const values=Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.valueAsNumber]));
                     const total=values.subtotal_cents+values.shipping_cents+values.tax_cents-values.discount_cents;
                     if(Object.values(values).some(v=>!Number.isSafeInteger(v)||v<0||v>10000000)||values.discount_cents>values.subtotal_cents||total<100||total>10000000){qaStatus.textContent='测试金额不合法。';return;}
                     qaStatus.textContent='正在生成正式组件测试入口…';enter.disabled=true;
                     try{
                       const result=await read('/admin/payment-element-preview-link?mode=production_preview&store_id='+encodeURIComponent(store.id)+'&amount_cents='+total);
                       if(g!==generation||getToken()!==adminToken||$('accounts').hidden)return;
                       const dest=new URL(result.preview_url);
                       if(result.ok!==true||result.environment!=='production'||result.payment_submission_enabled!==false||result.preview_amount_cents!==total||
                         dest.origin!==url.origin||dest.pathname!=='/'||dest.searchParams.get('production_preview')!=='1'||dest.searchParams.get('amount')!==String(total)||
                         dest.searchParams.has('embed')||dest.searchParams.has('parent_origin'))throw Error('preview validation');
                       fixture={...values,expected_total_cents:total};
                       frame.src=dest.href;frame.hidden=false;submit.disabled=false;
                       qaStatus.textContent='已发起隔离 Checkout 导航，测试总金额 USD '+(total/100).toFixed(2)+'。组件是否真实加载请查看下方。';
                     }catch{if(g===generation)qaStatus.textContent='正式组件测试入口生成失败。';}
                     finally{enter.disabled=false;}
                   });
                   submit.addEventListener('click',async()=>{
                     if(!fixture||getToken()!==adminToken||$('accounts').hidden)return;
                     const g=generation,params=new URLSearchParams({store_id:store.id,...fixture});submit.disabled=true;
                     try{
                       const result=await read('/admin/production-qa-simulate?'+params.toString());
                       if(g!==generation||getToken()!==adminToken||$('accounts').hidden)return;
                       if(result.ok!==true||result.simulation_only!==true||result.payment_attempted!==false||result.order_created!==false||result.total_cents!==fixture.expected_total_cents)throw Error('simulation mismatch');
                       qaStatus.textContent='模拟提交通过：USD '+(result.total_cents/100).toFixed(2)+'；没有扣款或创建订单。';
                     }catch{if(g===generation)qaStatus.textContent='模拟提交失败。';}
                     finally{if(g===generation&&fixture)submit.disabled=false;}
                   });
                   const actions=document.createElement('div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:12px 0';actions.append(enter,submit);
                   const standalone=document.createElement('a');standalone.href=url.href;standalone.target='_blank';standalone.rel='noopener noreferrer';standalone.textContent='在独立窗口检查组件';
                   frame.addEventListener('load',()=>{if(!frame.hidden)standalone.href=frame.src;});
                   qaBox.append(actions,qaStatus,standalone,frame);panel.append(qaBox);
                 }
               }catch{}
             }else line('Production Checkout 隔离测试','无法生成正式组件链接：'+(componentResult.status==='rejected'?String(componentResult.reason?.message||'读取失败'):String(component?.reason||'返回值未通过验证')));
             // Actual cart/quote acceptance, separate from synthetic amount tests.
             const acceptance=document.createElement('section');
             acceptance.style.cssText='margin:12px 0;padding:12px;border:1px solid #cbd5e1;border-radius:8px';
             const acceptanceTitle=document.createElement('h3');acceptanceTitle.textContent='正式结账验收 · 实际 Shopify 购物车';
             const instructions=document.createElement('p');instructions.textContent='在已添加商品的店铺浏览器中打开购物车 JSON，复制到下方；仅提取商品 ID、数量和币种。填写测试地址，使用真实 Shopify API 计算运费与税费。不提交付款或创建订单。';
             const cartLink=document.createElement('a');cartLink.href='https://'+store.shop+'/cart.js';cartLink.target='_blank';cartLink.rel='noopener noreferrer';cartLink.textContent='打开当前 Shopify 购物车 JSON';
             const cartInput=document.createElement('textarea');cartInput.rows=3;cartInput.placeholder='粘贴购物车 JSON';cartInput.setAttribute('aria-label','实际 Shopify 购物车 JSON');cartInput.style.cssText='width:100%;box-sizing:border-box;margin:8px 0';
             const buyerFields=[['email','测试邮箱'],['firstName','名'],['lastName','姓'],['address1','街道地址'],['address2','公寓（可选）'],['city','城市'],['provinceCode','州缩写（例如 CA）'],['zip','邮编'],['phone','电话（可选）']];
             const billingFields=[['billingName','账单姓名'],['billingAddress1','账单地址'],['billingAddress2','账单公寓（可选）'],['billingCity','账单城市'],['billingProvinceCode','账单州缩写'],['billingZip','账单邮编']];
             const formFields={};
             const makeGrid=fields=>{
               const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:8px;margin:8px 0';
               for(const [key,title] of fields){
                 const label=document.createElement('label');label.textContent=title;
                 const field=document.createElement('input');field.type=key==='email'?'email':'text';field.setAttribute('aria-label',title);field.autocomplete='off';field.style.cssText='width:100%;box-sizing:border-box';
                 formFields[key]=field;label.append(field);grid.append(label);
               }return grid;
             };
             const delivery=makeGrid(buyerFields);
             const sameLabel=document.createElement('label');
             const same=document.createElement('input');same.type='checkbox';same.checked=true;
             sameLabel.append(same,document.createTextNode(' 账单地址与收货地址相同'));
             const billing=makeGrid(billingFields);billing.hidden=true;billing.style.display='none';
             same.addEventListener('change',()=>{billing.hidden=same.checked;billing.style.display=same.checked?'none':'grid';});
             const options=document.createElement('div');
             const outcome=document.createElement('pre');outcome.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';
             const fullPreview=document.createElement('iframe');fullPreview.title='真实 Shopify 商品结账布局（不付款）';fullPreview.hidden=true;fullPreview.setAttribute('sandbox','');fullPreview.referrerPolicy='no-referrer';fullPreview.style.cssText='width:100%;height:850px;border:1px solid #dce3ed;border-radius:8px';
             const renderButton=document.createElement('button');renderButton.type='button';renderButton.textContent='验证实际商品并渲染页面';
             const quoteButton=document.createElement('button');quoteButton.type='button';quoteButton.textContent='计算实际运费与税费';
             let acceptanceGeneration=0;
             async function acceptCart(withQuote,handles=[]){
               const generation=++acceptanceGeneration;
               renderButton.disabled=true;quoteButton.disabled=true;
               outcome.textContent='正在调用 Shopify API…';
               try{
                 const raw=JSON.parse(cartInput.value);
                 if(!Array.isArray(raw.items))throw Error('无有效购物车商品');
                 const cart={currency:raw.currency,total_price:raw.total_price,items:raw.items.map(x=>({variant_id:x.variant_id,quantity:x.quantity}))};
                 const form=withQuote?{...Object.fromEntries(Object.entries(formFields).map(([key,field])=>[key,field.value.trim()])),billingSameAsShipping:same.checked,shippingHandles:handles}:null;
                 const response=await fetch('/admin/production-cart-acceptance',{method:'POST',cache:'no-store',redirect:'error',
                   headers:{Authorization:'Bearer '+adminToken,'Content-Type':'application/json'},
                   body:JSON.stringify({store_id:store.id,cart,form})});
                 const result=await response.json();
                 if(generation!==acceptanceGeneration||getToken()!==adminToken||$('accounts').hidden)return;
                 if(!response.ok||result.ok!==true||result.payment_attempted!==false||result.order_created!==false)throw Error(result.error||'验收请求失败');
                 // Sandboxed HTML is render-only, with all scripts and forms disabled.
                 fullPreview.srcdoc=result.checkout_html;fullPreview.hidden=false;
                 const q=result.quote;
                 const money=n=>Number.isSafeInteger(n)?'USD '+(n/100).toFixed(2):'未核实';
                 outcome.textContent='实际商品读取：通过 · 小计 '+money(result.subtotal_cents);
                 if(q){
                   outcome.textContent+=['','运费：'+money(q.shipping_cents),'税费：'+money(q.tax_cents),'总额：'+money(q.total_cents),
                     '报价核验：'+(q.payment_reconciliation_ready?'通过':'未通过，'+(q.quote_blockers||[]).join('、')),
                     '地址及账单字段映射（内存验证）：'+(result.address_mapping_verified?'通过':'未通过'),
                     '未向 Whop 发送地址，未扣款，未建单。'].join(String.fromCharCode(10));
                   const groups=q.shipping_groups||[];
                   options.replaceChildren();
                   const picks=[];
                   for(const group of groups){
                     const select=document.createElement('select');select.setAttribute('aria-label','运输方式');
                     for(const opt of group.options||[]){
                       const option=document.createElement('option');option.value=opt.handle;option.textContent=opt.title+' · '+money(opt.price_cents);select.append(option);
                     }
                     if(group.selected_handle)select.value=group.selected_handle;
                     picks.push(select);options.append(select);
                     select.addEventListener('change',()=>{if(picks.every(p=>p.value))void acceptCart(true,picks.map(p=>p.value));});
                   }
                 }
               }catch(e){if(generation===acceptanceGeneration)outcome.textContent='验收未完成：'+String(e.message||'请求失败');}
               finally{if(generation===acceptanceGeneration){renderButton.disabled=false;quoteButton.disabled=false;}}
             }
             const autoQuote=document.createElement('button');autoQuote.type='button';autoQuote.textContent='自动验收实际商品、运费和税费';
             autoQuote.addEventListener('click',async()=>{
               if(getToken()!==adminToken||$('accounts').hidden)return;
               const generation=++acceptanceGeneration;
               autoQuote.disabled=true;renderButton.disabled=true;quoteButton.disabled=true;
               outcome.textContent='正在通过当前管理员会话计算实际 Shopify 报价…';
               const reports=[];
               try{
                 for(const place of [{address1:'200 N Spring St',city:'Los Angeles',provinceCode:'CA',zip:'90012'},{address1:'1221 SW 4th Ave',city:'Portland',provinceCode:'OR',zip:'97204'}]){
                   if(generation!==acceptanceGeneration||getToken()!==adminToken||$('accounts').hidden)return;
                   const form={...place,firstName:'Checkout',lastName:'QA',email:'checkout-qa@example.com',address2:'',phone:'',discountCode:'',billingSameAsShipping:true,shippingHandles:[]};
                   const response=await fetch('/admin/production-cart-acceptance',{method:'POST',cache:'no-store',redirect:'error',
                     headers:{Authorization:'Bearer '+adminToken,'Content-Type':'application/json'},
                     body:JSON.stringify({store_id:store.id,auto_sample:true,form})});
                   const result=await response.json();
                   if(generation!==acceptanceGeneration||getToken()!==adminToken||$('accounts').hidden)return;
                   if(!response.ok||result.ok!==true||result.payment_attempted!==false||result.order_created!==false||result.whop_address_sent!==false){
                     reports.push({state:place.provinceCode,http_status:response.status,reason:result.reason||result.error||'ACCEPTANCE_FAILED'});continue;
                   }
                   const q=result.quote;
                   fullPreview.srcdoc=result.checkout_html;fullPreview.hidden=false;
                   reports.push({state:place.provinceCode,actual_catalog_verified:result.catalog_verified===true,
                     shipping_options:(q.shipping_groups||[]).map(g=>g.options.length),subtotal_cents:q.subtotal_cents,shipping_cents:q.shipping_cents,tax_cents:q.tax_cents,total_cents:q.total_cents,
                     total_estimated:q.total_estimated,quote_verified:q.payment_reconciliation_ready===true,
                     address_mapping_verified:result.address_mapping_verified===true,quote_blockers:q.quote_blockers,
                     draft_quote_status:q.draft_quote_status||null,payment_attempted:false,order_created:false});
                 }
                 outcome.textContent=JSON.stringify({all_quotes_verified:reports.length===2&&reports.every(r=>r.quote_verified===true),results:reports},null,2);
               }catch{outcome.textContent='自动验收请求失败；未确认最终金额。'+String.fromCharCode(10)+JSON.stringify(reports,null,2);}
               finally{autoQuote.disabled=false;if(generation===acceptanceGeneration){renderButton.disabled=false;quoteButton.disabled=false;}}
             });
             acceptance.append(autoQuote);
             renderButton.addEventListener('click',()=>void acceptCart(false));
             quoteButton.addEventListener('click',()=>void acceptCart(true));
             // Test transport using synthetic QA addresses, never buyer PII.
             // The Production component is still a display-only SDK instance.
             const receiveButton=document.createElement('button');receiveButton.type='button';receiveButton.textContent='自动验证组件地址接收（测试数据，不扣款）';
             const receiveStatus=document.createElement('pre');receiveStatus.setAttribute('role','status');receiveStatus.style.cssText='white-space:pre-wrap';
             const receiveFrame=document.createElement('iframe');receiveFrame.title='正式 Whop 组件只读接收验证';receiveFrame.hidden=true;
             receiveFrame.style.cssText='width:100%;height:560px;border:0';receiveFrame.referrerPolicy='no-referrer';
             receiveButton.addEventListener('click',()=>{
               if(component?.ok!==true||component.environment!=='production'||component.payment_submission_enabled!==false||getToken()!==adminToken||$('accounts').hidden)return;
               let dest;
               try{dest=new URL(component.preview_url);
                 if(dest.origin!=='https://whop-payment-element-preview.n327915941.workers.dev'||dest.pathname!=='/'||
                   dest.searchParams.get('production_preview')!=='1'||dest.searchParams.has('embed')||dest.searchParams.has('parent_origin'))return;
               }catch{return;}
               const origin=dest.origin;
               dest.searchParams.set('billing_acceptance','1');
               const shipping={name:'QA Recipient',line1:'100 Test Avenue',line2:'',city:'Test City',state:'CA',postal_code:'90001',country:'US'};
               const distinct={...shipping,name:'QA Billing',line1:'200 Test Avenue',state:'NY',postal_code:'10001'};
               const cases=[
                 {label:'相同账单地址',billingSameAsShipping:true,billing_address:shipping,expected:true},
                 {label:'独立账单地址',billingSameAsShipping:false,billing_address:distinct,expected:true},
                 {label:'修改账单地址',billingSameAsShipping:false,billing_address:{...distinct,postal_code:'10002'},expected:true},
                 {label:'缺少邮编',billingSameAsShipping:false,billing_address:{...distinct,postal_code:''},expected:false},
                 {label:'相同地址声明不符',billingSameAsShipping:true,billing_address:distinct,expected:false}
               ];
               let i=0,requestId='',started=false,timer;
               const results=[];
               receiveButton.disabled=true;receiveStatus.textContent='正在加载只读正式组件并验证地址消息…';
               function finish(message){clearTimeout(timer);window.removeEventListener('message',receive);receiveButton.disabled=false;receiveStatus.textContent=[...results,message].join(String.fromCharCode(10));}
               function send(){
                 if(i===cases.length){finish('地址接收通道测试通过；仅本地字段校验，未向 Whop SDK 提交地址、未生成 Token、未付款。');return;}
                 requestId=crypto.randomUUID();
                 const {label,expected,...sample}=cases[i];
                 receiveFrame.contentWindow.postMessage({kind:'production-billing-acceptance-v1',request_id:requestId,email:'qa@example.com',shipping_address:shipping,...sample},origin);
               }
               function receive(event){
                 if(event.origin!==origin||event.source!==receiveFrame.contentWindow||getToken()!==adminToken||$('accounts').hidden)return;
                 if(!started&&event.data?.kind==='production-billing-acceptance-ready-v1'){started=true;send();return;}
                 const d=event.data;
                 if(!started||d?.kind!=='production-billing-acceptance-result-v1'||d.request_id!==requestId)return;
                 if(d.local_validation_passed!==cases[i].expected||d.payment_attempted!==false||d.token_created!==false||d.provider_submission_attempted!==false){finish('地址接收测试未通过：'+cases[i].label);return;}
                 results.push(cases[i].label+'：通过');i++;send();
               }
               window.addEventListener('message',receive);
               timer=setTimeout(()=>finish('组件接收超时，未确认通过。'),25000);
               receiveFrame.hidden=false;receiveFrame.src=dest.href;
             });
             acceptance.append(acceptanceTitle,instructions,cartLink,cartInput,delivery,sameLabel,billing,renderButton,quoteButton,options,outcome,fullPreview,receiveButton,receiveStatus,receiveFrame);
             panel.append(acceptance);
             const demo=document.createElement('a');demo.href='https://whop.com/network/components/checkout/';demo.target='_blank';demo.rel='noopener noreferrer';demo.textContent='打开 Whop 官方无扣款组件预览';
             const guide=document.createElement('a');guide.href='https://docs.whop.com/third-party-integrations/lasso';guide.target='_blank';guide.rel='noopener noreferrer';guide.textContent='查看 Whop 官方 Shopify 接入指引';
             const links=document.createElement('p');links.append(demo,document.createTextNode(' · '),guide);panel.append(links);
             if(professional){const raw=document.createElement('pre');raw.textContent=JSON.stringify({account,plan,read_only:true,payment_attempted:false,order_created:false},null,2);panel.append(raw);}
           }finally{preview.disabled=false;}
         });
         row.append(preview,panel);
       }
       output.append(row);
     }
     if(!data.stores?.length)output.textContent='暂无 Shopify 店铺';
     if(professional){
       const pre=document.createElement('pre');
       pre.textContent=JSON.stringify(data,null,2);output.append(pre);
     }
   }catch{output.textContent='读取失败，请检查管理员登录状态';}
 });
 if(loginSection) new MutationObserver(()=>{if(!$('accounts').hidden)checkWrite();}).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
 if(!$('accounts').hidden)checkWrite();

 // Primary merchant workflow: manage Shopify -> Whop bindings on /dashboard.
 // Existing admin/config is the only source; never expose any credential.
 const associations=document.createElement('section');
 associations.id='v28associations';
 associations.innerHTML='<h2>Shopify 店铺与 Whop 收款关联</h2>'+
   '<p>从现有账户中选择绑定关系。账户密钥不显示。保存仍使用现有加密写入权限。</p>'+
   '<div id="v28bindingStatus" role="status">登录后加载关联…</div>'+
   '<div id="v28bindingList"></div>'+
   '<p><small>购物车 Checkout 转向：已有 Shopify Theme App Extension，但需每家店铺安装并启用。'+
   'Whop 嵌入测试与实际支付成功后自动建单尚未整体联调完成，不把预览当作已启用收款。</small></p>';
 $('accounts').insertBefore(associations,container);
 const bindingStatus=$('v28bindingStatus'),bindingList=$('v28bindingList');
 const button=(label,click)=>{
   const b=document.createElement('button');
   b.type='button';b.textContent=label;b.addEventListener('click',click);
   return b;
 };
 const labelCell=(text,weight)=>{
   const el=document.createElement('span');
   el.textContent=text;el.style.fontWeight=weight?'600':'400';
   return el;
 };
 async function refreshBindings(snapshot=null){
   if($('accounts').hidden)return;
   bindingStatus.textContent='正在读取店铺关联…';
   bindingList.replaceChildren();
   try{
     const response=Array.isArray(snapshot?.stores)?null:await fetch('/admin/config',{cache:'no-store',
      headers:{Authorization:'Bearer '+getToken()}});
     if(response&&!response.ok)throw Error('读取关联失败');
     const data=response?await response.json():snapshot;
     if(!Array.isArray(data.stores)||!Array.isArray(data.whops))
       throw Error('配置格式不正确');
     const whops=data.whops.filter(x=>typeof x.id==='string'&&x.id.length);
     const knownWhops=new Map(whops.map(x=>[x.id,x]));
     for(const store of data.stores){
       if(typeof store.id!=='string')continue;
       const row=document.createElement('article');
       row.className='v28bindingRow';
       const title=document.createElement('div');
       title.append(labelCell(store.name||store.id,true));
       const meta=document.createElement('div');
       const bound=knownWhops.get(store.whop_profile);
       meta.textContent=(store.domain||'未设置域名')+' → '+
         (bound?(bound.name||bound.id):'无效绑定：'+String(store.whop_profile||''))+
         ' · 店铺 '+(store.enabled?'已启用':'已禁用')+
         ' · Whop '+(bound?.enabled?'已启用':'未启用');
       row.append(title,meta);
       const choice=document.createElement('select');
       choice.setAttribute('aria-label','选择 '+store.id+' 的 Whop 收款账户');
       for(const account of whops){
         const option=document.createElement('option');
         option.value=account.id;
         option.textContent=(account.name||account.id)+' ('+account.id+')';
         choice.append(option);
       }
       if(knownWhops.has(store.whop_profile))
         choice.value=store.whop_profile;
       const save=button('编辑该店铺绑定',()=>{
         if(!choice.value){bindingStatus.textContent='请先配置 Whop 账户';return;}
         $('v27kind').value='shopify';$('v27kind').dispatchEvent(new Event('change'));
         $('v27id').value=store.id;$('v27id').dispatchEvent(new Event('change'));
         $('v27field').value='whop_profile';changeField();
         $('v27keyvalue').value=choice.value;
         $('v27confirm').value='';
         $('v27message').textContent='已填入 '+store.id+' → '+choice.value+
           '，请在下拉框选择同一账户确认，再点击安全保存至 Cloudflare。';
         container.scrollIntoView({behavior:'smooth',block:'start'});
       });
       save.disabled=!whops.length;
       row.append(choice,save);
       bindingList.append(row);
     }
     bindingStatus.textContent='已加载 '+data.stores.length+' 个 Shopify 店铺、'+
       whops.length+' 个 Whop 账户。绑定更改需要保存权限。';
   }catch{
     bindingStatus.textContent='无法读取关联配置，请确认管理员已登录。';
   }
 }
 associations.append(button('刷新店铺与 Whop 关联',refreshBindings));
 if(loginSection){
   new MutationObserver(()=>{
     if(!$('accounts').hidden)refreshBindings();
     else{bindingList.replaceChildren();bindingStatus.textContent='登录后加载关联…';}
   }).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
 }
 if(!$('accounts').hidden)refreshBindings();

 // Explicit sandbox-only paid test: user supplies a real sandbox pay_ receipt
 // after completing Whop official embedded test checkout.
 const lab=document.createElement('section');
 lab.id='v100sandboxLab';
 lab.style.cssText='border:1px solid #dce3ed;padding:16px;border-radius:12px;background:#fff;margin:12px 0';
 lab.innerHTML='<h2>Whop Sandbox → Shopify 测试订单</h2>'+
   '<p>先通过 Shopify 购物车完成 Whop Sandbox 测试付款，再粘贴 Whop 的 pay_ 支付 ID。'+
   '可以先单独验证 Whop Sandbox 付款是否成功，再检查 Shopify 建单资格。独立的 $1 Sandbox 测试不代表已支付 Shopify 购物车。正式账户不可在此测试。</p>'+
   '<label>测试店铺 <select id="v100store"></select></label> '+
   '<label>Sandbox 支付 ID <input id="v100payment" placeholder="pay_..." autocomplete="off"></label> '+
   '<button type="button" id="v100confirm">验证 Whop 付款</button> '+
   '<button type="button" id="v100preview">检查 Shopify 建单资格</button> '+
   '<button type="button" id="v100create" disabled>创建 Shopify 测试订单</button>'+
   '<div id="v100result" role="status" style="white-space:pre-wrap;margin:12px 0"></div>';
 $('accounts').insertBefore(lab,associations);
 lab.hidden=!professional;
 // Bind this preflight inside the main manager script: no second-script race.
 const checkPanel=document.createElement('details');
 checkPanel.style.cssText='margin:12px 0;padding:12px;border:1px solid #dce3ed;border-radius:8px;background:#f8fbff';
 checkPanel.innerHTML='<summary>动态 Shopify → Whop 结账预检（不付款）</summary>'+
   '<p>输入 Shopify Checkout 返回的完整 ci_ ID。</p>'+
   '<input id="v118intent" placeholder="ci_..." style="width:min(100%,400px)">'+
   ' <button id="v118check" type="button">检查结账配置</button>'+
   '<div id="v118result" role="status" aria-live="polite" style="padding:10px 0;min-height:26px;white-space:pre-wrap;overflow-wrap:anywhere"></div>'+
   '<hr><button id="v118scope" type="button">检查 Shopify 实际授权权限</button>'+
   '<div id="v118scopeResult" role="status" style="padding:10px 0;white-space:pre-wrap"></div>';
 lab.append(checkPanel);
 const v135Flow=document.createElement('div');
 v135Flow.className='v135-flow';
 const v135FlowTitle=document.createElement('strong');
 v135FlowTitle.textContent='Sandbox 动态结账 · 分步测试';
 const v135FlowSteps=document.createElement('ol');
 for(const line of [
   '核对 Shopify 店铺权限及配送、税费报价',
   '填写 ci_ 并进行只读预检',
   '旧 ci_ 已锁定时先执行 Whop 配置只读核查',
   '仅在全新且预检通过的 ci_ 上创建 Sandbox 动态 Plan',
   '获得 plan_ 后返回 Shopify Checkout 核验同一笔订单',
   '付款和自动建单暂未开放：等待支付关联测试'
 ]){
   const li=document.createElement('li');li.textContent=line;v135FlowSteps.append(li);
 }
 const v135FlowState=document.createElement('div');
 v135FlowState.setAttribute('role','status');
 v135FlowState.setAttribute('aria-live','polite');
 v135FlowState.textContent='下一步：填写结账意图 ID，执行只读预检；403 的旧意图不得重复创建。';
 v135Flow.append(v135FlowTitle,v135FlowSteps,v135FlowState);
 checkPanel.insertBefore(v135Flow,checkPanel.children[1]);
 const checkButton=$('v118check'),checkResult=$('v118result');
 let checkoutPreflight=null;
 const sandboxCreateButton=document.createElement('button');
 sandboxCreateButton.id='v119sandboxCreate';
 sandboxCreateButton.type='button';
 sandboxCreateButton.textContent='创建 Whop Sandbox 动态收银配置（不付款）';
 sandboxCreateButton.disabled=true;
 const sandboxCreateStatus=document.createElement('div');
 sandboxCreateStatus.setAttribute('role','status');
 sandboxCreateStatus.style.cssText='margin:8px 0;white-space:pre-wrap;overflow-wrap:anywhere';
 checkPanel.append(sandboxCreateButton,sandboxCreateStatus);
 $('v118intent').addEventListener('input',()=>{checkoutPreflight=null;sandboxCreateButton.disabled=true;v135FlowState.textContent='结账意图已修改：先重新运行只读预检。';});
 $('v100store').addEventListener('change',()=>{checkoutPreflight=null;sandboxCreateButton.disabled=true;});

 checkResult.textContent='预检按钮已就绪；不会付款或创建 Shopify 订单。';
 const diagnosticPost=async(endpoint,payload,button,status)=>{
   button.disabled=true;status.textContent='正在查询 Shopify…';
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
   try{
     const response=await fetch(endpoint,{
       method:'POST',cache:'no-store',credentials:'same-origin',signal:controller.signal,
       headers:{Authorization:'Bearer '+getToken(),'Content-Type':'application/json'},
       body:JSON.stringify(payload)
     });
     const data=await response.json().catch(()=>({reason:'WORKER_NON_JSON_RESPONSE'}));
     return {response,data};
   }catch(e){
     status.textContent=e?.name==='AbortError'?'请求超时（20 秒）':
       '请求失败：'+String(e?.message||'网络错误');
     return null;
   }finally{clearTimeout(timer);button.disabled=false;}
 };
 checkButton.addEventListener('click',async()=>{
   checkoutPreflight=null;sandboxCreateButton.disabled=true;
   checkResult.textContent='已收到点击，正在核对 ID…';
   const id=$('v118intent').value.trim(),store=$('v100store')?.value;
   if(!/^ci_[a-f0-9]{56}$/.test(id)||!store){
     checkResult.textContent='请选择 Sandbox 店铺并输入完整 ci_ 结账意图。';return;
   }
   const r=await diagnosticPost('/admin/dynamic-checkout-preflight',
     {store_id:store,intent_id:id},checkButton,checkResult);
   if(!r)return;
   if(r.response.ok&&r.data.ok===true){
     checkoutPreflight={id,store,amount:r.data.amount_cents};
     sandboxCreateButton.disabled=false;
     v135FlowState.textContent='步骤 2 已通过：此 ci_ 报价可用。下一步可在明确确认后创建 Sandbox 收银配置。';
   }else if(r.data.reason==='CHECKOUT_INTENT_LOCKED_AFTER_WHOP_CREATE_ATTEMPT'){
     v135FlowState.textContent='已进入步骤 3：该 ci_ 之前尝试创建 Whop 收银配置，现已锁定。请使用下方「核查已锁定 Whop 收银配置（只读）」，不要重复点击创建。';
   }else if(r.data.reason==='SANDBOX_CHECKOUT_ALREADY_CREATED'){
     v135FlowState.textContent='已有收银配置：请核查 ch_ / plan_ 后回到 Shopify Checkout，不要创建第二笔。';
   }else{
     v135FlowState.textContent='步骤 2 未通过：'+String(r.data.reason||r.data.error||'无法验证')+'。检查店铺和 ci_，不要发起付款。';
   }
   const variantPreview=r.data.variant_create_preview;
   checkResult.textContent=r.response.ok&&r.data.ok?
     'Shopify 预检通过：$'+(r.data.amount_cents/100).toFixed(2)+
     ' '+r.data.currency+'；'+r.data.items+' 行商品；未付款。'+
     (variantPreview?.ok?'；新版 Sandbox Plan 请求已通过只读预检（未创建）。':
       '；新版 Sandbox Plan 尚未通过预检。'):
     '预检失败 HTTP '+r.response.status+'：'+String(r.data.reason||r.data.error||'未知错误');
 });
 // Read-only reconciliation for previously locked ci_ after Whop 403.
 const inspectButton=document.createElement('button');
 inspectButton.id='v134inspectLocked';
 inspectButton.type='button';
 inspectButton.textContent='核查已锁定 Whop 收银配置（只读）';
 const inspectStatus=document.createElement('div');
 inspectStatus.setAttribute('role','status');
 inspectStatus.setAttribute('aria-live','polite');
 inspectStatus.style.cssText='padding:8px 0;white-space:pre-wrap;overflow-wrap:anywhere';
 const inspectDetails=document.createElement('details');
 const inspectSummary=document.createElement('summary');
 inspectSummary.textContent='查看完整只读诊断 JSON（已过滤密钥）';
 const inspectJson=document.createElement('pre');
 inspectJson.style.cssText='max-height:380px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;padding:12px;background:#eef3f8;border-radius:8px;font-size:12px';
 inspectDetails.append(inspectSummary,inspectJson);
 inspectDetails.hidden=true;
 checkPanel.append(inspectButton,inspectStatus,inspectDetails);
 inspectButton.addEventListener('click',async()=>{
   const id=$('v118intent').value.trim(),store=$('v100store')?.value;
   if(!store||!/^ci_[a-f0-9]{56}$/.test(id)){
     inspectStatus.textContent='请先选择店铺并输入完整 ci_ 结账意图。';return;
   }
   const result=await diagnosticPost('/admin/sandbox-locked-checkout-inspect',
     {store_id:store,intent_id:id},inspectButton,inspectStatus);
   if(!result)return;
   const d=result.data;
   // Diagnostics are server-sanitized and never contain credentials.
   // Show the complete response rather than hiding nested variant probes.
   inspectDetails.hidden=false;
   inspectDetails.open=!result.response.ok||!d.ok;
   inspectJson.textContent=JSON.stringify(d,null,2);
   if(!result.response.ok||!d.ok){
     v135FlowState.textContent='步骤 3：只读核查返回错误，仍需检查 Whop API Key 读取权限或账户绑定；不得解除旧 ci_ 锁定。';
     const variant=d.variants_read_diagnostic;
     inspectStatus.textContent='只读核查失败 HTTP '+result.response.status+
       '：'+String(d.reason||d.error||'未知错误')+
       (variant?'\\nVariants 独立检查：HTTP '+String(variant.http_status||'未知')+
         '；'+String(variant.conclusion||'未知'):'')+
       '。当前 ci_ 保持锁定，不要重复创建。';return;
   }
   const lines=[
     'Shopify 状态：'+d.shopify_state,
     'Shopify 已核验金额：$'+(d.shopify_amount_cents/100).toFixed(2)+' USD',
     'Whop 找到的匹配配置：'+d.matched_configurations+
       '，金额和所属账户完整验证：'+d.verified_configurations,
     ...(d.configurations||[]).map(x=>'配置：'+x.checkout_id+
       ' / '+x.variant_id+' / $'+(x.amount_cents/100).toFixed(2)),
     '结果：'+d.conclusion,
     '当前只读检查不会解锁、创建配置或创建 Shopify 订单。'
   ];
   inspectStatus.textContent=lines.join('\n');
   v135FlowState.textContent=d.verified_configurations===1?
     '步骤 3：发现金额与 Metadata 匹配的 Whop 配置。保持锁定，需安全核对并恢复原 ch_，不要创建新配置。':
     '步骤 3：尚未完整确认 Whop 结果。当前 ci_ 保持锁定；检查 Sandbox 密钥、权限及分页结果后再继续。';
 });
 // Replace the deprecated checkout-configuration creator with a guarded
 // hidden Variant creator. This never enables payment or Shopify orders.
 sandboxCreateButton.textContent='创建 Whop Sandbox 动态 Plan（不付款）';
 sandboxCreateButton.addEventListener('click',async()=>{
   const cur=checkoutPreflight;
   if(!cur||cur.id!==$('v118intent').value.trim()||cur.store!==$('v100store').value){
     sandboxCreateStatus.textContent='请先对当前 ci_ 意图执行只读预检。';return;
   }
   const amount=(cur.amount/100).toFixed(2);
   if(!confirm('仅在 Whop Sandbox 创建动态 Plan，金额 $'+amount+
       ' USD 的收银配置，不会扣款，也不会创建 Shopify 订单。确定继续吗？'))return;
   const r=await diagnosticPost('/admin/sandbox-variant-create',{
     store_id:cur.store,intent_id:cur.id,
     confirm:'CREATE_SANDBOX_VARIANT_ONLY'
   },sandboxCreateButton,sandboxCreateStatus);
   if(!r)return;
   sandboxCreateStatus.textContent=r.response.ok&&r.data.ok?
     'Sandbox Plan 已创建并核对：'+String(r.data.variant_id||'')+
       '；金额 $'+(r.data.amount_cents/100).toFixed(2)+
       ' USD。付款和 Shopify 自动建单尚未开放。':
     '创建未完成 HTTP '+r.response.status+': '+String(r.data.reason||r.data.error||'未知错误')+
       (r.data.provider_status===403?'；Whop 拒绝当前创建接口：需核对 Sandbox 密钥、biz_ 账户归属及 checkout_configurations 接口兼容性；尚不能认定缺少某项特定权限。':'')+
       (r.data.provider_error_code?'；Whop 错误代码：'+r.data.provider_error_code:'')+
       (r.data.locked_for_review?'（当前 ci_ 已锁定待核对，勿重复提交）':'');
   if(r.response.ok&&r.data.ok){
     v135FlowState.textContent='步骤 4：Sandbox Plan 已创建并校验。付款与 Shopify 建单仍关闭，等待支付绑定机制完成。';
     checkResult.textContent='Shopify 最终报价已核验；Sandbox Plan 已创建并匹配当前金额。无需重复创建。';
     checkoutPreflight=null;
     sandboxCreateButton.disabled=true;
     v114Toast('Whop Sandbox 动态 Plan 已创建（未付款）','success');
   }else{
     v135FlowState.textContent='步骤 4 创建未通过：不要再次提交相同 ci_。保留锁定并核对 Whop Variants。';
     v114Toast(sandboxCreateStatus.textContent,'warning');
   }
 });
 $('v118scope').addEventListener('click',async()=>{
   const b=$('v118scope'),out=$('v118scopeResult'),store=$('v100store')?.value;
   if(!store){out.textContent='请先选择店铺。';return;}
   const r=await diagnosticPost('/admin/shopify-scope-diagnostic',
     {store_id:store},b,out);
   if(!r)return;
   out.textContent=r.response.ok&&r.data.ok?
     (r.data.missing_scopes?.length?'未获批：'+r.data.missing_scopes.join(', '):
       '必要权限均已获批'):
     '检查失败 HTTP '+r.response.status+'：'+String(r.data.reason||r.data.error||'未知错误');
 });
 const whopCardPreviewButton=document.createElement('button');
 whopCardPreviewButton.type='button';
 whopCardPreviewButton.id='v141paymentElementPreview';
 whopCardPreviewButton.textContent='打开真实 Whop Sandbox 信用卡输入框（不扣款）';
 const whopCardPreviewStatus=document.createElement('div');
 whopCardPreviewStatus.style.cssText='margin:8px 0;font-size:12px;overflow-wrap:anywhere';
 checkPanel.append(whopCardPreviewButton,whopCardPreviewStatus);
 whopCardPreviewButton.addEventListener('click',async()=>{
   const storeId=$('v100store')?.value;
   if(!storeId){whopCardPreviewStatus.textContent='请先选择一个绑定 Sandbox Whop 的店铺。';return;}
   const tab=window.open('about:blank','_blank');
   whopCardPreviewButton.disabled=true;
   whopCardPreviewStatus.textContent='正在取得当前店铺的 Whop Sandbox 账户…';
   try{
     const response=await fetch('/admin/payment-element-preview-link?store_id='+
       encodeURIComponent(storeId),{cache:'no-store',credentials:'same-origin',
       headers:{Authorization:'Bearer '+getToken()}});
     const data=await response.json();
     if(!response.ok||data.ok!==true||
        !/^https:\/\/whop-payment-element-preview\.n327915941\.workers\.dev\//.test(data.preview_url||'')){
       if(tab)tab.close();
       whopCardPreviewStatus.textContent='暂不能打开官方 Sandbox 卡片表单：'+
         String(data.reason||data.error||response.status);
       return;
     }
     if(tab)tab.location.href=data.preview_url;
     else window.open(data.preview_url,'_blank','noopener,noreferrer');
     whopCardPreviewStatus.textContent='已打开独立 Whop 官方安全字段测试页；该页面不扣款也不建 Shopify 订单。';
   }catch(e){
     if(tab)tab.close();
     whopCardPreviewStatus.textContent='打开失败：'+String(e?.message||'网络错误');
   }finally{whopCardPreviewButton.disabled=false;}
 });
 const variantPaymentButton=document.createElement('button');
 variantPaymentButton.id='v140variantPayment';
 variantPaymentButton.type='button';
 variantPaymentButton.textContent='只读核查新版 Plan 付款关联';
 const variantPaymentStatus=document.createElement('pre');
 variantPaymentStatus.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;max-height:360px;overflow:auto';
 checkPanel.append(variantPaymentButton,variantPaymentStatus);
 variantPaymentButton.addEventListener('click',async()=>{
   const intent=$('v118intent')?.value.trim();
   const store=$('v100store')?.value;
   const payment=$('v100payment')?.value.trim();
   if(!store||!/^ci_[a-f0-9]{56}$/.test(intent||'')||
      !/^pay_[A-Za-z0-9]{1,100}$/.test(payment||'')){
     variantPaymentStatus.textContent='请选择店铺并填写完整 ci_ 和 pay_ ID。';
     return;
   }
   const response=await diagnosticPost('/admin/sandbox-variant-payment-inspect',{
     store_id:store,intent_id:intent,payment_id:payment
   },variantPaymentButton,variantPaymentStatus);
   if(!response)return;
   variantPaymentStatus.textContent=JSON.stringify(response.data,null,2);
   v135FlowState.textContent=response.data?.ok?
     '新版 Plan 付款证据检查通过；仍需客户身份、Webhook 和订单幂等核验，不能自动建单。':
     '新版 Plan 付款只读核对未通过；不得重复支付或创建订单。';
 });
 const dynamicReceiptButton=document.createElement('button');
 dynamicReceiptButton.type='button';
 dynamicReceiptButton.id='v120dynamicReceipt';
 dynamicReceiptButton.textContent='核验 Whop 动态付款与 Shopify 订单意图';
 const dynamicReceiptStatus=document.createElement('div');
 dynamicReceiptStatus.setAttribute('role','status');
 dynamicReceiptStatus.style.cssText='padding:10px 0;white-space:pre-wrap;overflow-wrap:anywhere';
 checkPanel.append(dynamicReceiptButton,dynamicReceiptStatus);
 dynamicReceiptButton.addEventListener('click',async()=>{
   const id=$('v118intent').value.trim();
   const store=$('v100store')?.value;
   const payment=$('v100payment')?.value.trim();
   if(!store||!/^ci_[a-f0-9]{56}$/.test(id)||
      !/^pay_[A-Za-z0-9]{1,100}$/.test(payment)){
     dynamicReceiptStatus.textContent='请填写完整的 ci_ 意图 ID 和上方的 pay_ Sandbox 支付 ID。';
     return;
   }
   const r=await diagnosticPost('/admin/sandbox-dynamic-receipt-verify',{
     store_id:store,intent_id:id,payment_id:payment
   },dynamicReceiptButton,dynamicReceiptStatus);
   if(!r)return;
   dynamicReceiptStatus.textContent=r.response.ok&&r.data.ok?
     'Sandbox 动态付款已核验：'+payment+'；$'+(r.data.amount_cents/100).toFixed(2)+
       ' USD。此操作没有创建 Shopify 订单。':
     '动态付款核验失败 HTTP '+r.response.status+': '+
       String(r.data.reason||r.data.error||'未知错误');
   v135FlowState.textContent=r.response.ok&&r.data.ok?
     '步骤 6：Whop Sandbox 付款回执与 Shopify 意图核验通过；自动生成 Shopify 订单功能仍关闭。':
     '步骤 6 核验未通过：保留 pay_ ID 并排查，不要重复扣款。';
   v114Toast(dynamicReceiptStatus.textContent,
     r.response.ok&&r.data.ok?'success':'warning');
 });

 // Contextual ID guide and compact action rows. Never request secrets in the UI.
 if(professional){
   const hint=(target,title,description)=>{
     if(!target)return;
     const d=document.createElement('details');
     d.className='v125-help';
     const summary=document.createElement('summary');
     summary.textContent=title;
     const p=document.createElement('p');
     p.textContent=description;
     d.append(summary,p);
     target.after(d);
   };
   hint($('v100payment'),'在哪里找 pay_ Sandbox 支付 ID？',
     'Whop Sandbox → Bright Loom → Payments → 已完成的付款详情 → Payment ID。示例格式：pay_后跟字母数字。它不是 Shopify 订单号；请勿填写正式环境的支付记录。');
   hint($('v118intent'),'在哪里找 ci_ Checkout Intent ID？',
     '从 Shopify 店铺购物车进入我们自定义 Checkout，填写配送资料并完成自动报价后，点击 Verify Shopify checkout intent (no payment)。页面会显示 Shopify checkout intent saved: ci_...，复制整段。旧意图如果因 Whop 创建失败进入 checkout_preparing，必须先核对状态，不能重复创建。');
   hint($('v134inspectLocked'),'什么时候使用锁定配置核查？',
     '当 Whop 返回 HTTP 403 或网络不确定时，原 ci_ 进入 checkout_preparing 安全锁定。点击此按钮只读取 Shopify 记录和 Whop Sandbox 配置清单，不扣款、不重新创建，也不自动解锁。');
   hint($('v119sandboxCreate'),'动态 Checkout 的 ch_ 和 plan_ 从哪里来？',
     '先使用上面的 ci_ 预检，再创建 Whop Sandbox 动态收银配置。成功返回 checkout_id（ch_...）和 variant_id（plan_...）；这两个 ID 由服务器保存，通常不需要手工填写，也不应使用固定 $1 测试 Plan 冒充 Shopify 购物车付款。');
   hint($('v118scope'),'Shopify 店铺权限从哪里看？',
     'Shopify Dev Dashboard → 当前 App → Versions → Active 版本查看声明的 scopes。实际授权使用本按钮核验；缺失时从 Shopify Admin → Settings → Apps → Open app 批准 Update data access。');
   const paymentActions=document.createElement('div');
   paymentActions.className='v125-sandbox-actions';
   $('v100confirm').before(paymentActions);
   for(const id of ['v100confirm','v100preview','v100create'])
     paymentActions.append($(id));
   const checkActions=document.createElement('div');
   checkActions.className='v125-sandbox-actions';
   $('v118check').before(checkActions);
   checkActions.append($('v118check'));
   const sandboxActions=document.createElement('div');
   sandboxActions.className='v125-sandbox-actions';
   sandboxCreateButton.before(sandboxActions);
   sandboxActions.append(sandboxCreateButton);
   const receiptActions=document.createElement('div');
   receiptActions.className='v125-sandbox-actions';
   dynamicReceiptButton.before(receiptActions);
   receiptActions.append(variantPaymentButton,dynamicReceiptButton);
 }
 const storePick=$('v100store'),paymentInput=$('v100payment'),
   createBtn=$('v100create'),resultBox=$('v100result');
 let allowedPayment='';
 const revoke=()=>{allowedPayment='';createBtn.disabled=true;};
 paymentInput.addEventListener('input',revoke);
 storePick.addEventListener('change',revoke);
 async function loadSandboxStores(snapshot=null){
   if($('accounts').hidden)return;
   revoke();
   storePick.replaceChildren();
   try{
     const res=Array.isArray(snapshot?.stores)?null:await fetch('/admin/config',{
       headers:{Authorization:'Bearer '+getToken()},cache:'no-store'});
     if(res&&!res.ok)throw Error();
     const data=res?await res.json():snapshot;
     const sandbox=new Set((data.whops||[]).filter(w=>w.sandbox===true).map(w=>w.id));
     for(const s of data.stores||[]){
       if(s.enabled!==true || !sandbox.has(s.whop_profile))continue;
       const opt=document.createElement('option');
       opt.value=s.id;opt.textContent=(s.name||s.id)+' · '+s.domain;
       storePick.append(opt);
     }
     resultBox.textContent=storePick.options.length?
       '请选择已在 Sandbox 中完成的付款。不会进行真实扣款。':
       '没有启用 Sandbox 的 Whop 关联店铺；请先在密钥管理中配置 Sandbox 账户。';
   }catch{resultBox.textContent='读取测试店铺失败，请登录后台';}
 }
 async function importRequest(action,confirmation){
   const payment=paymentInput.value.trim();
   if(!storePick.value||!/^pay_[A-Za-z0-9]{1,100}$/.test(payment))
     throw Error('请选择 Sandbox 店铺并输入有效 pay_ 支付 ID');
   const resp=await fetch('/admin/external-import',{
     method:'POST',headers:{Authorization:'Bearer '+getToken(),
       'Content-Type':'application/json'},
     body:JSON.stringify({id:storePick.value,payment_id:payment,
       action,confirm:confirmation||null})
   });
   return {http_status:resp.status,...await resp.json()};
 }
 $('v100confirm').addEventListener('click',async()=>{
   revoke();resultBox.textContent='正在向 Whop Sandbox 独立核验付款…';
   const btn=$('v100confirm');btn.disabled=true;
   try {
     const payment=paymentInput.value.trim();
     if(!storePick.value||!/^pay_[A-Za-z0-9]{1,100}$/.test(payment))
       throw Error('请选择 Sandbox 店铺并填写有效的 pay_ 支付 ID');
     const resp=await fetch('/admin/sandbox-payment-check',{
       method:'POST',cache:'no-store',
       headers:{Authorization:'Bearer '+getToken(),'Content-Type':'application/json'},
       body:JSON.stringify({id:storePick.value,payment_id:payment})
     });
     const data=await resp.json();
     if(resp.ok&&data.verified===true){
       resultBox.textContent='Whop Sandbox 付款已独立验证成功：'+payment+
         '\n支付金额：'+(data.charged_amount||'未返回')+' '+(data.currency||'')+
         '\n此付款未支付 Shopify 购物车，也没有创建 Shopify 订单。'+
         '\n要继续测试自动建单，需使用最终金额匹配且具备商品、地址、运费及税费信息的结账付款。';
       v114Toast('Whop Sandbox 付款验证成功；Shopify 订单尚未创建','success');
     } else {
       resultBox.textContent='付款无法独立验证：'+(data.reason||data.error||resp.status);
       v114Toast('Whop 付款验证未通过：'+(data.reason||data.error||resp.status),'error');
     }
   }catch(e){
     resultBox.textContent='验证未完成：'+(e.message||'网络错误');
     v114Toast(resultBox.textContent,'warning');
   }finally{btn.disabled=false;}
 });
 $('v100preview').addEventListener('click',async()=>{
   revoke();resultBox.textContent='正在核实 Sandbox 付款与 Shopify 建单条件…';
   try{
     const data=await importRequest('preview');
     if(data.http_status===200 && data.sandbox_payment===true &&
       data.shopify_test_order===true && data.order_import_ready===true &&
       Array.isArray(data.blockers)&&data.blockers.length===0){
       allowedPayment=paymentInput.value.trim();
       createBtn.disabled=false;
       resultBox.textContent='核对通过：可创建 Shopify TEST 订单。请确保付款金额、商品、地址与订单预览一致。';
     }else if(data.reason==='SEPARATE_SANDBOX_TEST_NOT_SHOPIFY_CART'){
       resultBox.textContent='✓ Whop 独立 Sandbox 付款已验证：'+data.payment_id+
         '\n金额：$1.00 USD；用途：测试 Whop 嵌入收银组件。'+
         '\n这笔付款没有支付 Shopify 购物车，不能据此创建已付款 Shopify 订单。'+
         '\n下一步：按 Shopify 最终金额生成专属 Whop Checkout，并绑定商品、地址、运费、税费及支付 ID。';
     }else{
       resultBox.textContent='测试订单暂不可创建：'+
         JSON.stringify({reason:data.error||data.blockers||'条件未满足',
         sandbox:data.sandbox_payment,ready:data.order_import_ready});
     }
   }catch(e){resultBox.textContent=e.message||'检查失败';}
 });
 createBtn.addEventListener('click',async()=>{
   const id=paymentInput.value.trim();
   if(!allowedPayment||id!==allowedPayment)return;
   if(!confirm('确认使用 Whop Sandbox 支付 '+id+' 创建一笔 Shopify TEST 订单？'))return;
   createBtn.disabled=true;
   resultBox.textContent='正在提交一次 Shopify TEST 订单，请勿重复点击…';
   try{
     const data=await importRequest('create',id);
     v114Toast(data.http_status>=200&&data.http_status<300&&data.order_created===true&&!!data.order_id?
       'Shopify TEST 订单创建成功：'+data.order_id:
       '测试订单未创建：'+(data.error||JSON.stringify(data.blockers||'请查看详细结果')),
       data.order_created===true&&!!data.order_id?'success':data.manual_reconciliation_required?'warning':'error');
     resultBox.textContent=JSON.stringify({
       created:data.order_created===true,
       order_id:data.order_id||null,
       lock_finalized:data.lock_finalized===true,
       manual_reconciliation_required:data.manual_reconciliation_required===true,
       error:data.error||null,http_status:data.http_status
     },null,2);
   }catch{
     resultBox.textContent='状态不确定：请到 Shopify 后台核对订单，切勿重复提交。';
     v114Toast(resultBox.textContent,'warning');
   }finally{allowedPayment='';}
 });
 if(loginSection)new MutationObserver(()=>{
   if(!$('accounts').hidden)loadSandboxStores();
   else {revoke();storePick.replaceChildren();resultBox.textContent='';}
 }).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
 if(!$('accounts').hidden)loadSandboxStores();
 // Three task-specific tabs reuse the existing authorized API and saved records.
 const credentialWorkspace=document.createElement('div');
 credentialWorkspace.id='v109credentialWorkspace';
 credentialWorkspace.style.cssText='padding:12px;margin:12px 0;border:1px solid #dce3ed;background:#fff;border-radius:12px';
 const credentialNav=document.createElement('div');
 credentialNav.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px';
 const tabViews={
   accounts:accountsPanel,
   keys:container,
   binding:associations
 };
 const tabTitles={
   accounts:'账户管理 · 创建/删除',
   keys:'密钥与备注 · 更新',
   binding:'店铺与 Whop · 关联'
 };
 const tabButtons={};
 function openCredentialTab(name) {
   for(const [key,panel] of Object.entries(tabViews)){
     panel.style.display=key===name?'block':'none';
     tabButtons[key].setAttribute('aria-selected',key===name?'true':'false');
     tabButtons[key].style.background=key===name?'#174b78':'#fff';
     tabButtons[key].style.color=key===name?'#fff':'#26364a';
   }
   credentialWorkspace.dataset.activeTab=name;
 }
 for(const [key,title] of Object.entries(tabTitles)){
   const button=document.createElement('button');
   button.type='button';button.textContent=title;
   button.setAttribute('role','tab');
   button.style.cssText='padding:10px 12px;border:1px solid #ced9e6;border-radius:8px';
   button.addEventListener('click',()=>openCredentialTab(key));
   credentialNav.append(button);tabButtons[key]=button;
 }
 credentialNav.setAttribute('role','tablist');
 $('accounts').insertBefore(credentialWorkspace,associations);
 credentialWorkspace.append(credentialNav,accountsPanel,container,associations);
 openCredentialTab('accounts');

 // v130 professional workspace: organize EVERY inherited diagnostic, not only
 // the Sandbox screenshot area. Moving existing nodes preserves event listeners.
 if(professional){
   const root=$('accounts');
   const makeSection=(id,title)=>{
     const section=document.createElement('section');
     section.id=id;section.className='v130-section';
     const heading=document.createElement('h2');
     heading.textContent=title;section.append(heading);
     return section;
   };
   const overview=makeSection('v130-overview','账户与连接概览');
   const metrics=document.createElement('div');
   metrics.className='v130-overview-grid';
   const metric=(title,node)=>{
     const card=document.createElement('div');
     card.className='v130-metric';
     const heading=document.createElement('strong');
     heading.textContent=title;card.append(heading);
     if(node)card.append(node);
     metrics.append(card);
   };
   metric('店铺 / Whop 账户 / 关联数量',$('summary'));
   metric('快速健康检查',null);
   metric('当前配置关系',null);
   // Preserve original batch handler and output IDs.
   const cards=metrics.children;
   cards[1].append($('batch'),$('batchOut'));
   cards[2].append($('links'));
   overview.append(metrics);
   const accountsHeading=root.querySelector(':scope > h2');
   if(accountsHeading)accountsHeading.hidden=true;
   root.prepend(overview);

   // Account connection tests remain available in a dedicated collapsible area.
   const connections=makeSection('v130-connections','店铺与 Whop 连接测试');
   const connectionInfo=document.createElement('p');
   connectionInfo.textContent='逐个测试配置中的 Shopify 店铺和 Whop 账户；仅执行连接诊断。';
   connections.append(connectionInfo);
   // The legacy renderer still owns each account's actions and callbacks.
   // Filter its rows using a separate selector (no hard-coded store or Whop IDs).
   for(const [id,label] of [
     ['stores','Shopify 店铺连接'],['whops','Whop 收款账户连接']]){
     const section=document.createElement('section');
     section.className='v132-connection-picker';
     const heading=document.createElement('h3');
     heading.textContent=label;
     const choose=document.createElement('label');
     choose.textContent=id==='stores'?'选择 Shopify 店铺':'选择 Whop 收款账户';
     const select=document.createElement('select');
     select.setAttribute('aria-label',choose.textContent);
     select.id=id==='stores'?'v132shopSelect':'v132whopSelect';
     choose.append(select);
     const rows=$(id);
     rows.classList.add('v132-connection-results');
     const empty=document.createElement('p');
     empty.className='v132-empty';
     empty.textContent='正在加载账户列表…';
     section.append(heading,choose,empty,rows);
     connections.append(section);
     let selected='';
     const sync=()=>{
       const entries=[...rows.children].filter(el=>el.tagName==='ARTICLE');
       const ids=entries.map(el=>
         String(el.querySelector('p')?.textContent||'').split(' | ')[0].trim());
       if(!ids.includes(selected))selected=ids[0]||'';
       select.replaceChildren();
       if(!ids.length){
         const option=document.createElement('option');
         option.textContent='暂无已配置账户';option.value='';
         select.append(option);
       }else{
         for(let i=0;i<entries.length;i++){
           const option=document.createElement('option');
           option.value=ids[i];
           const title=entries[i].querySelector('p')?.textContent||ids[i];
           option.textContent=title.replace(/\s*\|\s*(启用|停用)\s*$/,'');
           select.append(option);
         }
       }
       select.value=selected;
       rows.style.display=entries.length?'block':'none';
       empty.hidden=entries.length>0;
       if(!entries.length)empty.textContent='没有可供检测的账户，请先添加或启用账户。';
       entries.forEach((el,i)=>{
         el.hidden=ids[i]!==selected;
         el.style.display=ids[i]===selected?'':'none';
       });
     };
     select.addEventListener('change',()=>{
       selected=select.value;
       sync();
     });
     // Original render(items, kind) calls replaceChildren() on refresh.
     // Only child-list changes are observed to avoid loops on row visibility.
     new MutationObserver(sync).observe(rows,{childList:true});
     sync();
   }
   overview.after(connections);

   // Existing configuration templates and installation notes were far below
   // the diagnostics; give them their own collapsible utilities section.
   const auxiliary=makeSection('v130-aux-tools','模板、安装指引与配置工具');
   const oldTools=[...root.children].find(el=>el.tagName==='SECTION' &&
     el!==overview&&el!==connections&&el!==lab&&
     el!==$('v109credentialWorkspace')&&
     el.querySelector('#shopTemplate')!==null);
   if(oldTools){
     const d=document.createElement('details');
     const label=document.createElement('summary');
     label.textContent='展开 Shopify / Whop 配置模板及安装说明';
     d.append(label,oldTools);auxiliary.append(d);
   }
   // Legacy bottom-of-page update instructions stay visible in this section.
   const notes=[...root.children].filter(el=>el.tagName==='P'&&
     el.querySelector('small')&&el.textContent.includes('新增或修改账户'));
   notes.forEach(el=>auxiliary.append(el));
   connections.after(auxiliary);

   // Whop Plan diagnosis is relevant to Sandbox tests, not a field editor.
   const plan=makeSection('v130-whop-plan','Whop 产品与 Plan 诊断');
   whopSection.id='v130-whop-plan-card';
   plan.append(whopSection);
   auxiliary.after(plan);

   // Keep the existing three-tab credential editor fully functional.
   credentialWorkspace.classList.add('v130-section');
   const credentialHeading=document.createElement('h2');
   credentialHeading.textContent='账户、密钥与店铺绑定管理';
   credentialWorkspace.prepend(credentialHeading);
   // Consistent section order for the entire professional page.
   const oldDiagnostics=root.querySelector('.v125-diagnostic-zone');
   const ordered=[releaseSection,overview,syncSection,connections,oldDiagnostics,lab,plan,
     credentialWorkspace,auxiliary];
   for(const node of ordered)if(node)root.append(node);

   // Give every legacy diagnostic card a proper action row and keep all
   // original input, status, error and JSON elements in the same card.
   root.querySelectorAll('.v125-tool-card').forEach(card=>{
     const actions=[...card.children].filter(el=>
       el.tagName==='BUTTON'&&!el.hidden);
     if(!actions.length)return;
     const toolbar=document.createElement('div');
     toolbar.className='v130-actions';
     actions[0].before(toolbar);
     actions.forEach(el=>toolbar.append(el));
   });
   // Reference examples for fields omitted from the first redesign.
   const help=(target,title,description)=>{
     if(!target||target.nextElementSibling?.classList.contains('v125-help'))return;
     const d=document.createElement('details');d.className='v125-help';
     const summary=document.createElement('summary');
     summary.textContent=title;
     const p=document.createElement('p');
     p.textContent=description;
     d.append(summary,p);target.after(d);
   };
   help($('healthStore'),'如何选择检测店铺？',
     '这里自动读取已授权的 Shopify 店铺。先在精简管理中完成店铺与 Whop 账户关联，再从下拉框选择，不需要手工输入 Shopify Shop ID。');
   help($('v108Id'),'Shopify / Whop 内部账户编号是什么？',
     '这是管理系统自己的标识，例如 store_02、whop_sandbox_02。它不是 Shopify 的 Product / Variant ID，也不是 Whop 的 biz_ 账户 ID。真实官方编号请在对应平台后台复制。');
   help($('v27id'),'如何找到需要更新的账户？',
     '先选账户类型，再从系统已经读取的账户列表选择。修改密钥时不回显旧值；无需将任何密钥发送到聊天或写入公开仓库。');
   help($('v27confirm'),'为什么需要再次选择账户 ID？',
     '从下拉框选择与上方一致的内部账户编号，无需手动输入。两次选择必须一致，防止误更新其他账户。');
   help($('v27whopCheck'),'在哪里核对 Whop 产品和 Plan？',
     '在 Whop Sandbox 管理后台打开对应公司 → Products → 选择产品，检查 Product ID（prod_）、Plan/Variant ID（plan_）和所属企业（biz_）。正式账户和 Sandbox 的 Key 不通用。');

   // Replace earlier sparse shortcuts with complete full-page navigation.
   const nav=$('v125quickNav');
   if(nav){
     nav.replaceChildren();
     for(const [label,id] of [
       ['正式付款开关','productionReleasePanel'],['概览','v130-overview'],['连接检测','v130-connections'],
       ['综合诊断','cartInput'],['Sandbox 结账','v100sandboxLab'],
       ['Production 结账测试','v29paymentSync'],
       ['Whop Plan','v130-whop-plan'],['账户密钥','v109credentialWorkspace'],
       ['后台密码','v28passwordSettings'],['模板与指引','v130-aux-tools']
     ]){
       const b=document.createElement('button');
       b.type='button';b.textContent=label;b.dataset.managerTarget=id;
       b.addEventListener('click',()=>{
         const target=$(id);
         if(!target)return;
         const parent=target.closest('details');
         if(parent)parent.open=true;
         target.scrollIntoView({behavior:'smooth',block:'start'});
         if(id==='v29paymentSync'&&!$('accounts').hidden)$('v29checkSync')?.click();
       });
       nav.append(b);
     }
   }
 }


 // UI-only workspace navigation. All targets are existing live nodes; no
 // controls are cloned, removed or replaced and no API requests are added.
 const sidebar=document.createElement('aside');sidebar.id='managerUiSidebar';
 sidebar.setAttribute('aria-label','管理中心导航');
 const glyphs={
  home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M9 21v-7h6v7"/>',
  store:'<path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10c0 4 5 4 6 0 1 4 5 4 6 0 1 4 6 4 6 0M9 20v-6h6v6"/>',
  whop:'<path d="m3 8 4 4 4-4m-4 8 8-8 4-4M13 16l8-8"/>',
  link:'<path d="M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2M14 11a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2"/>',
  key:'<circle cx="8" cy="15" r="5"/><path d="m12 11 8-8 2 2-3 3 2 2-3 3-2-2"/>',
  card:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h4"/>',
  settings:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="white"/><circle cx="16" cy="12" r="2" fill="white"/><circle cx="10" cy="18" r="2" fill="white"/>',
  guide:'<path d="M4 3h13a3 3 0 0 1 3 3v15H6a2 2 0 0 1-2-2zM4 17h16M8 7h8M8 11h6"/>'
 };
 const glyph=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyphs[name]+'</svg>';
 const brand=document.createElement('div');brand.className='manager-ui-brand';
 brand.innerHTML='<span class="manager-ui-mark">'+glyph('link')+'</span><div><strong>Shopify × Whop</strong><small>管理中心 / Manager</small></div>';
 sidebar.append(brand);
 const menu=document.createElement('nav');menu.className='manager-ui-nav';menu.setAttribute('aria-label','账户与设置');
 const caption=(parent,value)=>{const el=document.createElement('div');el.className='manager-ui-caption';el.textContent=value;parent.append(el);};
 caption(menu,'工作空间');
 const activate=button=>{
   sidebar.querySelectorAll('[aria-current="location"]').forEach(el=>el.removeAttribute('aria-current'));
   button.setAttribute('aria-current','location');
 };
 const root=$('accounts');
 const pageTitle=document.createElement('div');pageTitle.id='managerUiPageTitle';
 const pageWords=document.createElement('div'),pageHeading=document.createElement('h1'),pageHint=document.createElement('p');
 pageWords.append(pageHeading,pageHint);
 const viewAll=document.createElement('button');viewAll.type='button';viewAll.className='manager-ui-view-all';viewAll.textContent='查看全部功能';
 pageTitle.append(pageWords,viewAll);root.before(pageTitle);
 const descriptions={
   'v130-overview':['工作台概览','查看当前账户、关联关系和正式付款配置。'],
   'v110Shopify':['Shopify 店铺管理','新增、查看和维护现有 Shopify 店铺。'],
   'v110Whop':['Whop 收款账户','管理正式与 Sandbox 账户，查看现有配置。'],
   'v110Associations':['店铺关联','维护店铺与 Whop 账户的对应关系。'],
   'v27secrets':['密钥与备注','沿用原有安全编辑流程，不回显旧密钥。'],
   'v28associations':['关联设置','查看并编辑已有店铺绑定。'],
   'v109credentialWorkspace':['账户管理','使用现有新增、密钥和关联表单。'],
   'productionReleasePanel':['正式付款开关','管理商户正式发布配置及只读权限诊断。'],
   'paymentAttemptHistory':['付款记录','按店铺查看已记录的付款尝试。'],
   'v29paymentSync':['付款与订单同步','查看实际配置状态、只读预检及原有模拟工具。'],
   'v130-connections':['连接检测','按店铺与 Whop 账户检查连接。'],
   'cartInput':['综合诊断','全部原有综合检测、商品、订单与支付诊断。'],
   'v100sandboxLab':['Sandbox 测试','保留测试付款与建单的完整流程。'],
   'v130-whop-plan':['Whop 产品与 Plan','查询与核对原有产品和计划配置。'],
   'v28passwordSettings':['后台密码','管理原有登录密码设置。'],
   'v130-aux-tools':['安装与配置指引','原有模板、安装说明及配置工具。'],
   'themeCompatibilityPanel':['Shopify 主题兼容','检查店铺发布主题与结账相关配置。'],
   'all':['全部功能','完整的原有工作台，所有模块仍可按顺序查看。']
 };
 const selectWorkspace=id=>{
   if(!professional)return;
   const target=id==='all'?null:$(id);
   let section=target;
   while(section&&section.parentElement!==root)section=section.parentElement;
   const isHome=id==='v130-overview';
   const isAll=id==='all'||!section;
   for(const child of root.children){
     const visible=isAll||child===section||(isHome&&child===releaseSection);
     if(visible)delete child.dataset.managerUiOff;
     else child.dataset.managerUiOff='true';
   }
   const column={v110Shopify:'shopify',v110Whop:'whop',v110Associations:'binding'}[id]||'all';
   $('v110columns').dataset.managerUiColumn=column;
   const [title,hint]=descriptions[id]||descriptions.all;
   pageHeading.textContent=title;pageHint.textContent=hint;
   pageTitle.dataset.managerView=id;
   viewAll.hidden=isAll;
 };
 const goTo=(id,tab)=>{
   if($('accounts').hidden)return;
   if(tab)openCredentialTab(tab);
   selectWorkspace(id);
   if(professional){window.scrollTo({top:0,behavior:'instant'});return;}
   const target=$(id);
   if(!target)return;
   const details=target.closest('details');if(details)details.open=true;
   target.scrollIntoView({behavior:'smooth',block:'start'});
 };
 const navItem=(label,icon,id,tab)=>{
   const button=document.createElement('button');button.type='button';button.className='manager-ui-link';
   button.dataset.managerTarget=id;button.innerHTML=glyph(icon);
   const title=document.createElement('span');title.textContent=label;button.append(title);
   button.addEventListener('click',()=>{activate(button);goTo(id,tab);});
   menu.append(button);return button;
 };
 const first=navItem('首页 / 概览','home',professional?'v130-overview':'productionReleasePanel');
 navItem('店铺管理 / Stores','store','v110Shopify','accounts');
 navItem('Whop 配置 / Profiles','whop','v110Whop','accounts');
 navItem('店铺关联','link','v110Associations','accounts');
 navItem('密钥与备注','key','v27secrets','keys');
 navItem('关联设置','settings','v28associations','binding');
 navItem('正式付款开关','card','productionReleasePanel');
 navItem('付款记录','card','paymentAttemptHistory');
 if(professional){navItem('安装与配置指引','guide','v130-aux-tools');navItem('主题兼容检测','settings','themeCompatibilityPanel');}
 sidebar.append(menu);
 const existingQuick=$('v125quickNav');
 if(existingQuick){
   caption(sidebar,'专业调试');
   sidebar.append(existingQuick);
   const duplicates=new Set(['productionReleasePanel','v130-overview','v109credentialWorkspace','v130-aux-tools']);
   const quickIcons={ 'v130-connections':'link',cartInput:'settings',v100sandboxLab:'card',v29paymentSync:'card','v130-whop-plan':'whop',v28passwordSettings:'key' };
   for(const button of existingQuick.querySelectorAll('button')){
     const id=button.dataset.managerTarget;
     if(duplicates.has(id))button.classList.add('manager-ui-duplicate');
     else if(quickIcons[id])button.insertAdjacentHTML('afterbegin',glyph(quickIcons[id]));
   }
   // Capture selects the view before the original read-only navigation handler.
   existingQuick.addEventListener('click',event=>{
     const button=event.target.closest('button');if(!button||$('accounts').hidden)return;
     activate(button);selectWorkspace(button.dataset.managerTarget);
   },true);
 }
 const footer=document.createElement('div');footer.className='manager-ui-footer';footer.textContent=professional?'专业调试 · 完整功能与 JSON 结果':'精简管理 · 账户与关联设置';sidebar.append(footer);
 main.before(sidebar);activate(first);
 const sidebarToggle=document.createElement('button');sidebarToggle.type='button';sidebarToggle.id='managerUiSidebarToggle';sidebarToggle.setAttribute('aria-controls','managerUiSidebar');
 const sidebarPreference='manager_sidebar_collapsed_v1';
 let sidebarCollapsed=false;try{sidebarCollapsed=localStorage.getItem(sidebarPreference)==='true';}catch{}
 const applySidebar=()=>{document.body.dataset.managerSidebarCollapsed=String(sidebarCollapsed);sidebarToggle.setAttribute('aria-expanded',String(!sidebarCollapsed));sidebarToggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></svg>'+ (sidebarCollapsed?'展开侧边栏':'隐藏侧边栏');};
 sidebarToggle.addEventListener('click',()=>{sidebarCollapsed=!sidebarCollapsed;applySidebar();try{localStorage.setItem(sidebarPreference,String(sidebarCollapsed));}catch{}});
 const restoreSidebar=document.createElement('button');restoreSidebar.type='button';restoreSidebar.id='managerUiSidebarRestore';restoreSidebar.textContent='展开导航栏';restoreSidebar.setAttribute('aria-controls','managerUiSidebar');
 restoreSidebar.addEventListener('click',()=>{sidebarCollapsed=false;applySidebar();try{localStorage.setItem(sidebarPreference,'false');}catch{}sidebarToggle.focus();});
 sidebarToggle.addEventListener('click',()=>{if(sidebarCollapsed)restoreSidebar.focus();});
 brand.after(sidebarToggle);main.before(restoreSidebar);applySidebar();
 if(professional){
   const allNav=navItem('全部功能','guide','all');
   viewAll.addEventListener('click',()=>{activate(allNav);selectWorkspace('all');window.scrollTo({top:0,behavior:'instant'});});
   // Restore overview on login/logout transitions without modifying auth.
   const resetWorkspace=()=>{
     activate(first);selectWorkspace('v130-overview');
     if(!$('accounts').hidden)window.scrollTo({top:0,behavior:'instant'});
   };
   new MutationObserver(resetWorkspace).observe(root,{attributes:true,attributeFilter:['hidden']});
   resetWorkspace();
 }

 // Visually distinct account column headers and direct shortcuts to the
 // original shared add form. Do not discard a partially entered draft.
 const addDetails=accountsPanel.querySelector('details:has(#v108Kind)');
 for(const [id,kind,icon,label] of [['v110Shopify','shopify','store','+ 添加店铺'],['v110Whop','whop','whop','+ 添加 Whop'],['v110Associations',null,'link',null]]){
   const col=$(id)?.closest('.v110column'),heading=col?.querySelector('h3');
   if(!col||!heading)continue;
   const toolbar=document.createElement('div');toolbar.className='manager-ui-column-head';
   heading.before(toolbar);toolbar.append(heading);heading.insertAdjacentHTML('afterbegin',glyph(icon));
   if(!kind||!addDetails)continue;
   const button=document.createElement('button');button.type='button';button.className='manager-ui-add';button.textContent=label;
   button.addEventListener('click',()=>{
     if($('accounts').hidden)return;
     addDetails.open=true;
     const select=$('v108Kind');
     if(select.value!==kind){
       const draft=[...addDetails.querySelectorAll('input:not([type="hidden"])')].some(el=>String(el.value||'').trim());
       if(!draft||window.confirm('切换账户类型会清除当前类型的未保存字段。是否继续？')){
         select.value=kind;select.dispatchEvent(new Event('change'));
       }
     }
     addDetails.scrollIntoView({behavior:'smooth',block:'start'});
     addDetails.querySelector('#v108Inputs input[data-field="'+(select.value==='whop'?'api_key':'domain')+'"]')?.focus({preventScroll:true});
   });
   toolbar.append(button);
 }

 // Shared copy controls, installed after layout construction in both modes.
 const copyRoot=$('accounts');
 const copySelector='pre,textarea,[role="status"][style*="pre-wrap"]';
 const copyStates=new WeakMap();
 const copyText=el=>el.tagName==='TEXTAREA'?el.value:el.textContent;
 const isSensitive=el=>el.matches('[data-sensitive],[data-no-copy],[autocomplete="current-password"],[autocomplete="new-password"]')||
   !!el.closest('[data-sensitive],[data-no-copy]')||
   (el.tagName==='TEXTAREA'&&/secret|password|api.?key|token|credential/i.test([el.id,el.name,el.getAttribute('aria-label')].join(' ')));
 async function writeCopy(text){
   if(navigator.clipboard?.writeText){
     try{await navigator.clipboard.writeText(text);return;}catch{}
   }
   const active=document.activeElement;
   const temp=document.createElement('textarea');temp.value=text;
   temp.setAttribute('readonly','');temp.setAttribute('data-no-copy','');
   temp.style.cssText='position:fixed;left:-9999px;top:0;opacity:0';
   document.body.append(temp);
   try{temp.select();if(!document.execCommand('copy'))throw Error('copy_failed');}
   finally{temp.remove();active?.focus();}
 }
 function installCopy(el){
   if(isSensitive(el))return;
   const state=copyStates.get(el);
   if(state){state.sync();return;}
   const isEditor=el.tagName==='TEXTAREA',isPre=el.tagName==='PRE';
   if(!isEditor&&!isPre&&el.children.length)return;
   const box=document.createElement('div');box.className='v136-copy-box';
   const actions=document.createElement('div');actions.className='v136-copy-actions';
   const copy=document.createElement('button');copy.type='button';copy.textContent='复制';
   copy.setAttribute('aria-label',isEditor?'复制文本内容':'复制完整结果');
   let timer;
   copy.addEventListener('click',async event=>{
     event.preventDefault();event.stopPropagation();
     clearTimeout(timer);
     const value=copyText(el);
     if(!value.trim())copy.textContent='暂无内容';
     else try{await writeCopy(value);copy.textContent='已复制 ✓';}
     catch{copy.textContent='复制失败';}
     timer=setTimeout(()=>{copy.textContent='复制';},1800);
   });
   actions.append(copy);
   if(isPre){
     const expand=document.createElement('button');expand.type='button';expand.textContent='展开';
     let expanded=false;const originalHeight=el.style.maxHeight;
     expand.addEventListener('click',event=>{
       event.preventDefault();event.stopPropagation();expanded=!expanded;
       el.style.maxHeight=expanded?'none':originalHeight;
       expand.textContent=expanded?'收起':'展开';
       expand.setAttribute('aria-expanded',String(expanded));
     });
     expand.setAttribute('aria-expanded','false');actions.append(expand);
   }
   el.before(box);box.append(el,actions);el.dataset.v136Copy='true';
   if(!isEditor&&!isPre)el.dataset.v136MultilineStatus='true';
   const sync=()=>{
     const hide=el.hidden||(!isEditor&&!copyText(el).trim());
     if(box.hidden!==hide)box.hidden=hide;
   };
   copyStates.set(el,{sync});sync();
   if(isEditor)el.addEventListener('input',sync);
 }
 let copyScanScheduled=false;
 function scanCopy(){
   copyScanScheduled=false;
   copyRoot.querySelectorAll(copySelector).forEach(installCopy);
 }
 const copyObserver=new MutationObserver(()=>{
   if(copyScanScheduled)return;copyScanScheduled=true;
   requestAnimationFrame(scanCopy);
 });
 copyObserver.observe(copyRoot,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden']});
 scanCopy();
 // Open the field editor directly when clicking a note-update button.
 accountsPanel.addEventListener('click',event=>{
   if(event.target?.textContent==='修改备注')openCredentialTab('keys');
 });
})();
</script>`;
export function enhanceAdminHtml(html) {
  // Callbacks avoid JS String.replace interpreting $&, $' and $$ in embedded scripts.
  return html.replace('</head>',()=>EXTRA_CSS+'</head>')
    .replace('</body>',()=>EXTRA_JS+'</body>');
}


 const themeSection=document.createElement('section');
 themeSection.id='themeCompatibilityPanel';
 themeSection.innerHTML='<h2>Shopify 主题兼容检测</h2>'+
   '<p>按店铺检查当前发布主题的 App Embed、原生页眉及购物车标记。仅检测，不修改主题或付款设置。</p>'+
   '<label for="themeCompatibilityStore">选择 Shopify 店铺</label> '+
   '<select id="themeCompatibilityStore"><option value="">请选择店铺</option></select> '+
   '<button type="button" id="themeCompatibilityLoad">刷新店铺</button> '+
   '<button type="button" id="themeCompatibilityCheck">检测主题兼容性</button>'+
   '<div id="themeCompatibilityResult" role="status" aria-live="polite"></div>';
 $('accounts').insertBefore(themeSection,syncSection);
 const themeSelect=$('themeCompatibilityStore'),themeOutput=$('themeCompatibilityResult');
 async function loadThemeStores(snapshot=null){
   if($('accounts').hidden)return;
   const selected=themeSelect.value;
   try{
     const r=Array.isArray(snapshot?.stores)?null:await fetch('/admin/config',{cache:'no-store',headers:{Authorization:'Bearer '+getToken()}});
     if(r&&!r.ok)throw Error('读取失败');
     const data=r?await r.json():snapshot;
     themeSelect.replaceChildren();
     for(const store of (data.stores||[]).filter(x=>x.enabled)){
       const option=document.createElement('option');option.value=store.id;option.textContent=store.name+' · '+store.domain;themeSelect.append(option);
     }
     if([...themeSelect.options].some(o=>o.value===selected))themeSelect.value=selected;
   }catch{themeOutput.textContent='无法读取店铺，请重新登录或刷新店铺。';}
 }
 $('themeCompatibilityLoad').addEventListener('click',loadThemeStores);
 $('themeCompatibilityCheck').addEventListener('click',async()=>{
   if(!themeSelect.value){await loadThemeStores();if(!themeSelect.value){themeOutput.textContent='暂无启用的店铺';return;}}
   const btn=$('themeCompatibilityCheck');btn.disabled=true;themeOutput.textContent='检测中…';
   try{
     const r=await fetch('/admin/theme-compatibility?id='+encodeURIComponent(themeSelect.value),{cache:'no-store',headers:{Authorization:'Bearer '+getToken()}});
     const data=await r.json();if(!r.ok)throw Error('检测失败');
     themeOutput.replaceChildren();
     for(const page of data.pages||[]){
       const p=document.createElement('p');
       p.textContent=page.path+' · '+(!page.available?'无法读取（HTTP '+(page.http_status||'未知')+'）':
         '应用嵌入 '+(page.app_embed_present?'发现':'未发现')+' · 主题检测嵌入 '+(page.compatibility_embed_present?'发现':'未发现')+
         ' · 页眉标记 '+(page.native_header_markers?'发现':'未发现')+' · 购物车标记 '+(page.native_cart_markers?'发现':'未发现')+
         ' · 动态结账标记 '+(page.accelerated_checkout_markers?'发现':'未发现'));
       themeOutput.append(p);
     }
     if(data.storefront_access_denied){const p=document.createElement('p');p.textContent='店铺拒绝服务器读取（HTTP 403），这不代表主题不兼容。';themeOutput.append(p);}
     const check=data.admin_theme_check;
     if(check&&check.status!=='not_needed'){
       const p=document.createElement('p');
       p.textContent=check.status==='published_theme_verified'?'已通过 Shopify Admin API 识别当前发布主题：'+check.theme.name:
         check.status==='permission_required'?'当前应用缺少 read_themes 只读授权。请通过 Shopify 正常授权流程添加权限；不会自动修改主题。':
         'Admin API 主题检测未完成：'+check.status;
       themeOutput.append(p);
     }
     const configuration=check?.configuration;
     if(configuration){
       const heading=document.createElement('h3');heading.textContent='主题配置只读扫描';themeOutput.append(heading);
       const summary=document.createElement('p');
       summary.textContent=configuration.status==='read_only_scan_completed'?'已读取可解析的主题配置。以下仅为已知配置标记，未验证实际浏览器行为。':'主题配置读取未完成：'+configuration.status;
       themeOutput.append(summary);
       for(const file of configuration.files||[]){
         const details=document.createElement('details');
         const title=document.createElement('summary');title.textContent=file.filename+' · '+(file.parsed?'已解析':'无法解析');details.append(title);
         const list=document.createElement('ul');
         for(const block of file.app_block_candidates||[]){
           const li=document.createElement('li');li.textContent='应用区块候选：'+block.block+' · '+(block.disabled?'标记为停用':'未标记停用')+' · 应用归属未验证';list.append(li);
         }
         for(const setting of file.known_boolean_settings||[]){
           const li=document.createElement('li');li.textContent=setting.setting+'：'+(setting.value?'开启':'关闭');list.append(li);
         }
         if(!list.children.length){const li=document.createElement('li');li.textContent='未发现已知标记，不代表该功能不存在或已禁用。';list.append(li);}
         if(file.scan_truncated){const li=document.createElement('li');li.textContent='扫描结果已截断。';list.append(li);}
         details.append(list);themeOutput.append(details);
       }
     }
     const note=document.createElement('p');note.textContent='仅检查服务端 HTML 与已授权主题配置中的已知标记，不代表动态 Quick View 或付款功能已通过。主题检测 App Embed 需在各店铺当前主题中单独启用。';themeOutput.append(note);
     if(professional){const pre=document.createElement('pre');pre.textContent=JSON.stringify(data,null,2);themeOutput.append(pre);}
   }catch{themeOutput.textContent='主题检测失败，请检查店铺访问状态及管理员登录。';}
   finally{btn.disabled=false;}
 });
 if(loginSection)new MutationObserver(()=>{if(!$('accounts').hidden)loadThemeStores();}).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
 if(!$('accounts').hidden)loadThemeStores();


 // Standalone release controls are visible directly after login in both modes.
 // Loading this panel is read-only and never changes release configuration.
 function releaseDiagnosticText(data,status){
   const labels={CLOUDFLARE_REQUEST_TIMEOUT:'请求超时',CLOUDFLARE_NETWORK_ERROR:'网络连接失败',CLOUDFLARE_UNEXPECTED_REDIRECT:'接口返回重定向',CLOUDFLARE_RESPONSE_NOT_JSON:'接口返回非 JSON 内容',CLOUDFLARE_TOKEN_AUTH_FAILED:'令牌认证失败',CLOUDFLARE_PERMISSION_DENIED:'权限不足',CLOUDFLARE_ACCOUNT_OR_WORKER_NOT_FOUND:'账户或 Worker 未找到',CLOUDFLARE_RATE_LIMIT:'请求频率超限',CLOUDFLARE_SETTINGS_READ_OK:'配置读取成功',CLOUDFLARE_CONFIGURATION_MISSING:'管理配置缺失',CLOUDFLARE_BINDING_INVENTORY_INVALID:'绑定列表格式异常'};
   return [data.ok===true?'读取成功':String(data.error||'请求失败'),
     data.cloudflare_stage?'阶段：'+(data.cloudflare_stage==='settings_lookup'?'读取配置':'更新配置'):'',
     '后台 HTTP '+status,
     data.cloudflare_http_status===null?'Cloudflare HTTP：未收到响应':Number.isInteger(data.cloudflare_http_status)?'Cloudflare HTTP '+data.cloudflare_http_status:'',
     data.reason?'原因：'+(labels[data.reason]||data.reason)+' ('+data.reason+')':'',
     Array.isArray(data.cloudflare_error_codes)&&data.cloudflare_error_codes.length?'Cloudflare 错误代码：'+data.cloudflare_error_codes.join(', '):'',
     data.response_format?'响应类型：'+data.response_format:'',
     data.release_binding_types?'发布绑定类型：'+Object.entries(data.release_binding_types).map(([k,v])=>k+'='+v).join('；'):'',
     data.update_outcome_unconfirmed===true?'更新结果尚未确认，请先刷新状态，勿重复提交。':''].filter(Boolean).join(' · ');
 }
 function makeProductionReleaseControl(store){
         const release=document.createElement('div');release.style.cssText='padding:12px;margin:10px 0;border:1px solid #dce3ed;border-radius:8px';
         const heading=document.createElement('strong');heading.textContent='正式付款开关（商户控制）';release.append(heading);
         const label=document.createElement('label');label.style.cssText='display:flex;align-items:center;gap:8px;margin:10px 0';
         const sw=document.createElement('input');sw.type='checkbox';sw.setAttribute('role','switch');sw.setAttribute('aria-label','正式付款开关');
         sw.checked=store.production_release_configured===true;sw.disabled=store.production_release_editable!==true;
         const switchText=document.createTextNode(sw.checked?'已配置正式付款与建单':'正式付款关闭');label.append(sw,switchText);release.append(label);
         const details=document.createElement('div');details.hidden=true;
         const ref=document.createElement('input');ref.type='text';ref.maxLength=160;ref.placeholder='授权邮件或工单参考编号（勿填写密钥）';ref.setAttribute('aria-label','发布授权参考编号');
         const confirm=document.createElement('label');confirm.style.cssText='display:flex;gap:8px;align-items:flex-start;margin:10px 0';
         const att=document.createElement('input');att.type='checkbox';
         confirm.append(att,document.createTextNode('我确认已取得本店铺正式付款和替代结账所需的权限，由我负责正式发布。'));
         const save=document.createElement('button');save.type='button';save.textContent='保存正式发布配置';
         const msg=document.createElement('p');msg.setAttribute('role','status');
         details.append(ref,confirm,save);release.append(details,msg);
         const note=document.createElement('p');note.textContent='开启后可能产生真实扣款与正式订单。系统只记录商户确认，不独立核实授权。关闭前请确认没有待处理的付款或建单。不会修改 Checkout 跳转。';release.append(note);
         let original=sw.checked;
         sw.addEventListener('change',()=>{details.hidden=false;ref.hidden=!sw.checked;confirm.hidden=!sw.checked;att.checked=false;ref.value='';msg.textContent='尚未保存，当前线上状态未改变。';});
         save.addEventListener('click',async()=>{
           const t=getToken(),enabled=sw.checked;if(!t||$('accounts').hidden)return;
           if(enabled&&(!att.checked||ref.value.trim().length<8)){msg.textContent='请确认实际发布权限并填写参考编号。';return;}
           if(!window.confirm((enabled?'启用正式付款和自动建单：':'关闭正式付款和自动建单：')+store.shop+'？'))return;
           save.disabled=true;sw.disabled=true;
           try{
             const body={store_id:store.id,enabled,confirm:store.shop,...(enabled?{approval_reference:ref.value.trim(),merchant_attestation:true}:{})};
             const r=await fetch('/admin/production-release',{method:'POST',cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify(body)});
             const data=await r.json();
             if(!r.ok||data.configuration_update_accepted!==true)throw Error(releaseDiagnosticText(data,r.status));
             msg.textContent='Cloudflare 已接受配置更新，请刷新付款与订单同步状态确认生效。未发起扣款或建单。';details.hidden=true;original=enabled;switchText.textContent=enabled?'已提交开启，请刷新核对':'已提交关闭，请刷新核对';
           }catch(error){sw.checked=original;msg.textContent='保存未确认：'+String(error.message||'请求失败')+'。请刷新状态后再操作。';}
           finally{save.disabled=false;sw.disabled=false;}
         });
         return release;

 }
 const releaseSection=document.createElement('section');
 releaseSection.id='productionReleasePanel';
 releaseSection.className='v130-section';
 releaseSection.style.cssText='border:1px solid #cbd5e1;border-radius:12px;padding:16px;margin:12px 0;background:#fff';
 const releaseHeading=document.createElement('h2');releaseHeading.textContent='正式付款开关';
 const releaseHelp=document.createElement('p');releaseHelp.textContent='选择对应店铺管理正式付款和自动建单；不会影响 Checkout 跳转。';
 const releaseReload=document.createElement('button');releaseReload.type='button';releaseReload.textContent='刷新正式付款状态';
 const releaseOutput=document.createElement('div');releaseOutput.setAttribute('aria-live','polite');
 const diagnosticBtn=document.createElement('button');diagnosticBtn.type='button';diagnosticBtn.textContent='检测 Cloudflare 配置权限（只读）';diagnosticBtn.style.marginLeft='8px';
 const diagnosticOutput=document.createElement('p');diagnosticOutput.setAttribute('role','status');diagnosticOutput.style.cssText='overflow-wrap:anywhere;white-space:pre-wrap';
 diagnosticBtn.addEventListener('click',async()=>{
   const token=getToken();if(!token||$('accounts').hidden)return;
   diagnosticBtn.disabled=true;diagnosticOutput.textContent='正在读取 Cloudflare 配置接口…';
   try{
     const r=await fetch('/admin/production-release/diagnostic',{cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+token}});
     const d=await r.json();
     if(getToken()===token&&!$('accounts').hidden)diagnosticOutput.textContent=releaseDiagnosticText(d,r.status)+'。此检测未保存配置、未开启付款。';
   }catch{if(getToken()===token&&!$('accounts').hidden)diagnosticOutput.textContent='后台诊断接口请求失败，未收到可解析结果。';}
   finally{diagnosticBtn.disabled=false;}
 });
 releaseSection.append(releaseHeading,releaseHelp,releaseReload,diagnosticBtn,diagnosticOutput,releaseOutput);
 $('accounts').prepend(releaseSection);
 let releaseGeneration=0;
 async function loadProductionRelease(){
   const run=++releaseGeneration,t=getToken();
   if($('accounts').hidden||!t){releaseOutput.replaceChildren();return;}
   releaseReload.disabled=true;releaseOutput.textContent='正在读取店铺付款状态…';
   try{
     const res=await fetch('/admin/payment-sync/status',{cache:'no-store',headers:{Authorization:'Bearer '+t}});
     if(!res.ok)throw Error('status unavailable');
     const data=await res.json();
     if(run!==releaseGeneration||getToken()!==t||$('accounts').hidden)return;
     if(!Array.isArray(data.stores))throw Error('store list unavailable');
     releaseOutput.replaceChildren();
     if(!data.stores.length){releaseOutput.textContent='没有已配置的店铺。';return;}
     for(const store of data.stores){
       const row=document.createElement('article');
       const title=document.createElement('strong');title.textContent=store.id+' · '+store.shop;
       row.append(title);
       if(store.checkout_environment==='production'){
         row.append(makeProductionReleaseControl(store));
         if(store.production_release_editable!==true){const p=document.createElement('p');p.textContent='当前服务器未配置可写的管理权限，开关仅显示状态。';row.append(p);}
       }else{
         const p=document.createElement('p');p.textContent='当前关联 '+(store.checkout_environment==='sandbox'?'Sandbox 测试账户':'未识别环境')+'，正式付款开关不可用。';row.append(p);
       }
       releaseOutput.append(row);
     }
   }catch{if(run===releaseGeneration)releaseOutput.textContent='无法读取付款状态，请确认登录后点击刷新正式付款状态。';}
   finally{if(run===releaseGeneration)releaseReload.disabled=false;}
 }
 releaseReload.addEventListener('click',loadProductionRelease);
 document.addEventListener('v27-config-confirmed',loadProductionRelease);
 new MutationObserver(()=>{if($('accounts').hidden){++releaseGeneration;releaseOutput.replaceChildren();diagnosticOutput.textContent='';}else loadProductionRelease();}).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
 if(!$('accounts').hidden)loadProductionRelease();

 $('v29checkSync').addEventListener('click',async()=>{
   const output=$('v29syncOutput');
   output.replaceChildren();
   output.textContent='检查中…';
   try{
     const response=await fetch('/admin/payment-sync/status',{
       cache:'no-store',headers:{Authorization:'Bearer '+getToken()}});
     if(!response.ok)throw Error('无法读取');
     const data=await response.json();
     output.replaceChildren();
     for(const store of (data.stores||[])){
       const row=document.createElement('article');
       const title=document.createElement('strong');
       title.textContent=store.id+' · '+store.shop;
       const desc=document.createElement('p');
       const state=store.webhook_order_sync_armed?'队列同步条件已配置（未验证真实付款）':
         '自动订单同步未开启';
       desc.textContent='Whop '+store.whop_profile+
        ' · 嵌入计划 '+(store.whop_embed_plan_bound?'已绑定':'未绑定')+
        ' · '+state;
       const envLine=document.createElement('p');
       envLine.textContent='当前关联环境：'+(store.checkout_environment==='sandbox'?'Sandbox（测试）':store.checkout_environment==='production'?'正式账户':'未识别')+
         ' · 沙盒付款 '+(store.sandbox_payment_configured?'配置就绪':'未启用')+
         ' · 沙盒建单 '+(store.sandbox_order_configured?'配置就绪':'未启用');
       const gate=document.createElement('p');
       gate.textContent=store.production_checkout_enabled?'正式结账已启用':'正式结账尚未开放（不会自动启用）';
       const labels={PRODUCTION_PROFILE_REQUIRED:'需绑定独立正式 Whop 账户',PRODUCTION_PAYMENT_PATH_NOT_RELEASED:'正式付款链路待发布',PRODUCTION_PAYMENT_PERMISSION_NOT_VERIFIED:'正式收款权限待核验',PRODUCTION_ORDER_READBACK_NOT_VERIFIED:'正式订单独立回读待核验',MERCHANT_LIVE_ACCEPTANCE_REQUIRED:'需商户确认正式环境验收'};
       const list=document.createElement('ul');
       for(const code of store.production_checkout_blockers||[]){
         const li=document.createElement('li');li.textContent=labels[code]||code;list.append(li);
       }
       row.append(title,desc,envLine,gate,list);
       const configDetails=document.createElement('details');configDetails.open=false;
       const configTitle=document.createElement('summary');configTitle.textContent='付款与订单同步配置明细';configDetails.append(configTitle);
       const configLabels={store_and_account_enabled:'店铺与账户启用',explicit_production_environment:'明确的正式账户',global_auto_sync_enabled:'Cloudflare 全局同步开关',queue_configured:'Cloudflare Queue',unique_whop_mapping:'唯一店铺关联',enable_order_import:'店铺订单导入开关',enable_webhook_order_sync:'店铺 Webhook 同步开关',whop_embed_plan_bound:'Plan ID 配置'};
       for(const [key,value] of Object.entries(store.webhook_order_sync_checks||{})){
         const p=document.createElement('p');p.textContent=(value===true?'✓ 已配置':'✗ 未配置')+' · '+(configLabels[key]||key);configDetails.append(p);
       }
       const globalHint=document.createElement('p');globalHint.textContent='全局变量：'+(data.global_auto_sync_variable||'WHOP_AUTO_ORDER_SYNC_ENABLED')+'；当前 '+(data.global_auto_sync_enabled?'true':'false')+'。配置状态不等于实际付款或建单验证。';configDetails.append(globalHint);
       const planHint=document.createElement('p');planHint.textContent='已保存 Plan：'+(store.whop_embed_plan_id||'未配置')+'；归属需通过下方 Plan 查询核对。';configDetails.append(planHint);
       row.append(configDetails);
       const syncQa=document.createElement('details');syncQa.open=false;
       const qaHeading=document.createElement('summary');qaHeading.textContent='订单同步模拟开关（不修改真实配置）';syncQa.append(qaHeading);
       const qaHelp=document.createElement('p');qaHelp.textContent='仅模拟三个配置开关及就绪条件，不接收真实付款、不发送队列消息、不创建订单。';syncQa.append(qaHelp);
       const qaFlags={};
       for(const [key,label] of [['global','Cloudflare 全局同步'],['import','店铺订单导入'],['webhook','Webhook 自动同步']]){
         const l=document.createElement('label');l.style.cssText='display:flex;align-items:center;gap:10px;margin:10px 0;cursor:pointer';
         const input=document.createElement('input');input.type='checkbox';input.setAttribute('role','switch');input.setAttribute('aria-label',label+'（模拟）');input.style.cssText='appearance:none;display:inline-block;width:42px;height:24px;border:1px solid #94a3b8;border-radius:16px;background:#cbd5e1;cursor:pointer;flex:none';
         const paint=()=>{input.style.background=input.checked?'#20548a':'#cbd5e1';input.style.boxShadow=input.checked?'inset -18px 0 0 0 white':'inset 18px 0 0 0 white';};
         paint();input.addEventListener('change',paint);qaFlags[key]=input;
         const text=document.createElement('span');text.textContent=label;l.append(input,text);syncQa.append(l);
       }
       const simulate=document.createElement('button');simulate.type='button';simulate.textContent='检测模拟同步效果';
       const simulationResult=document.createElement('p');simulationResult.setAttribute('role','status');
       simulate.addEventListener('click',async()=>{
         const t=getToken();if(!t||$('accounts').hidden)return;
         simulate.disabled=true;
         const params=new URLSearchParams({store_id:store.id,...Object.fromEntries(Object.entries(qaFlags).map(([k,v])=>[k,String(v.checked)]))});
         try{
           const r=await fetch('/admin/order-sync-qa?'+params,{cache:'no-store',headers:{Authorization:'Bearer '+t}});
           const result=await r.json();if(!r.ok||result.simulation_only!==true||result.order_created!==false)throw Error('模拟检查失败');
           simulationResult.textContent=(result.simulated_ready?'模拟同步配置就绪':'模拟配置未就绪：'+Object.entries(result.checks).filter(([,v])=>!v).map(([k])=>k).join('、'))+'；未改变真实开关，未发送队列消息或创建订单。';
         }catch{simulationResult.textContent='模拟检查失败，请检查登录状态。';}
         finally{simulate.disabled=false;}
       });
       syncQa.append(simulate,simulationResult);row.append(syncQa);
       const preflight=document.createElement('button');preflight.type='button';preflight.textContent='正式账户技术预检（只读）';
       const result=document.createElement('pre');result.hidden=true;
       const hint=document.createElement('p');hint.setAttribute('role','status');
       preflight.addEventListener('click',async()=>{
         preflight.disabled=true;hint.textContent='正在核对已关联账户…';result.hidden=true;result.textContent='';
         try{
           const r=await fetch('/admin/production-preflight?id='+encodeURIComponent(store.id),{cache:'no-store',headers:{Authorization:'Bearer '+getToken()}});
           const data=await r.json();if(!r.ok)throw Error('preflight_failed');
           hint.textContent=(data.technical_preflight_passed?'技术读取检查通过':'技术读取检查未通过：'+(data.technical_blockers||[]).join('、'))+'。本检查不验证正式扣款权限，不启用正式支付。';
           if(professional){result.textContent=JSON.stringify(data,null,2);result.hidden=false;}
         }catch{hint.textContent='检查失败，请确认登录状态。';}
         finally{preflight.disabled=false;}
       });
       row.append(preflight,hint,result);
       if(store.checkout_environment!=='production'){
         const reason=document.createElement('p');reason.textContent='Production Checkout 隔离测试不可用：当前关联环境为 '+(store.checkout_environment||'未识别')+'，需先绑定已启用的正式 Whop 账户。';row.append(reason);
       }
       if(store.checkout_environment==='production'){
         const launch=document.createElement('button');launch.type='button';launch.textContent='进入店铺前台验收（不扣款）';
         const launchStatus=document.createElement('p');launchStatus.setAttribute('role','status');
         launch.addEventListener('click',async()=>{
           const t=getToken();if(!t||$('accounts').hidden)return;
           launch.disabled=true;
           try{
             const r=await fetch('/admin/merchant-preview-ticket',{method:'POST',cache:'no-store',redirect:'error',
               headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify({store_id:store.id})});
             const d=await r.json();
             if(!r.ok||d.ok!==true||d.payment_enabled!==false||d.order_creation_enabled!==false||getToken()!==t||$('accounts').hidden)throw Error('Preview unavailable');
             const url=new URL(d.launch_url);
             if(url.origin!=='https://'+store.shop||url.pathname!=='/cart'||!url.hash.startsWith('#merchant-preview=mp1.'))throw Error('Unexpected preview URL');
             const a=document.createElement('a');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent='打开店铺购物车（15 分钟验收会话）';
             launchStatus.replaceChildren(a,document.createTextNode(' · 在该标签页点击正常 Checkout。'));
           }catch{launchStatus.textContent='前台验收启动失败，请检查正式账户关联。';}
           finally{launch.disabled=false;}
         });
         row.append(launch,launchStatus);
         const preview=document.createElement('button');preview.type='button';
         preview.textContent='正式收款入口预检与预览';
         const panel=document.createElement('div');
         panel.hidden=true;panel.setAttribute('role','status');
         panel.style.cssText='margin:10px 0;padding:12px;border:1px solid #dce3ed;border-radius:8px;background:#f8fafc;overflow-wrap:anywhere';
         let previewGeneration=0;
         preview.addEventListener('click',async()=>{
           const run=++previewGeneration,adminToken=getToken();
           preview.disabled=true;panel.hidden=false;panel.textContent='正在验证正式 Whop 账户、Shopify 权限及已配置 Plan…';
           const read=async path=>{
             const response=await fetch(path,{method:'GET',cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+adminToken}});
             const data=await response.json();
             if(!response.ok)throw Error('HTTP '+response.status+(typeof data.reason==='string'?' · '+data.reason:''));
             return data;
           };
           const suffix='?id='+encodeURIComponent(store.id);
           const [accountResult,planResult,componentResult]=await Promise.allSettled([
             read('/admin/production-preflight'+suffix),
             read('/admin/whop-plan-check'+suffix),
             read('/admin/payment-element-preview-link?mode=production_preview&store_id='+encodeURIComponent(store.id))
           ]);
           try{
             if(run!==previewGeneration||$('accounts').hidden||getToken()!==adminToken){panel.replaceChildren();panel.hidden=true;return;}
             panel.replaceChildren();
             const h=document.createElement('h3');h.textContent='Production · 管理员只读预览';panel.append(h);
             const line=(label,value)=>{const p=document.createElement('p');p.textContent=label+'：'+value;panel.append(p);};
             const state=v=>v===true?'通过':v===false?'未通过':'未验证';
             const account=accountResult.status==='fulfilled'?accountResult.value:null;
             const plan=planResult.status==='fulfilled'?planResult.value:null;
             line('店铺',store.id+' · '+store.shop);
             line('当前绑定环境',account?.environment||'未验证');
             line('Shopify API',state(account?.shopify_connected));
             line('Whop 商品 API',state(account?.whop_product_access));
             line('Whop Payment API 读取权限',state(account?.whop_payment_read_verified)+' · HTTP '+(account?.whop_payment_read_http_status??'—')+' · '+(account?.whop_payment_read_status||'未检查'));
             line('Whop Payment API 扣款执行','尚未通过真实交易核验');
             line('Whop 商户归属',account?.whop_ownership_status||'未验证');
             line('Shopify 权限缺失',Array.isArray(account?.missing_shopify_scopes)?account.missing_shopify_scopes.join(', ')||'无':'未验证');
             line('正式账户技术预检',state(account?.technical_preflight_passed));
             if(account?.technical_blockers?.length)line('技术阻塞项',account.technical_blockers.join('、'));
             if(accountResult.status==='rejected')line('账户接口',String(accountResult.reason?.message||'读取失败'));
             line('已配置 Plan 查询',plan?.configured===false?'未配置':state(plan?.connected));
             if(plan?.plan_id)line('Plan ID',plan.plan_id);
             if(plan?.reason)line('Plan 检测说明',plan.reason==='NO_WHOP_PLAN_CONFIGURED'?'尚未配置 Plan ID':String(plan.reason));
             if(plan?.configured===false){
               line('关联商品 Plan 查询',String(plan.candidates_check||'未检查')+(Number.isInteger(plan.candidates_http_status)?' · HTTP '+plan.candidates_http_status:''));
               for(const candidate of plan.candidate_plans||[]){
                 line('可选 Plan',candidate.id+' · '+String(candidate.billing_type||'未知')+' · '+String(candidate.initial_price??'未知')+' '+String(candidate.currency||''));
               }
               const candidates=(plan.candidate_plans||[]).filter(p=>/^plan_[A-Za-z0-9]{1,100}$/.test(p.id||'')&&p.billing_type==='one_time'&&String(p.currency||'').toLowerCase()==='usd');
               if(candidates.length){
                 const label=document.createElement('label');label.textContent='选择正式 Whop Plan';
                 const pick=document.createElement('select');pick.setAttribute('aria-label','选择正式 Whop Plan');
                 for(const candidate of candidates){
                   const option=document.createElement('option');option.value=candidate.id;
                   option.textContent=candidate.id+' · USD '+String(candidate.initial_price??'未知');pick.append(option);
                 }
                 if(candidates.length>1){const prompt=document.createElement('option');prompt.value='';prompt.textContent='请选择实际对应商品的 Plan';pick.prepend(prompt);pick.value='';}
                 const bind=document.createElement('button');bind.type='button';bind.textContent='验证并绑定 Plan';
                 const feedback=document.createElement('p');feedback.setAttribute('role','status');
                 bind.disabled=!pick.value;pick.addEventListener('change',()=>{bind.disabled=!pick.value;});
                 bind.addEventListener('click',async()=>{
                   if(!pick.value||credentialSyncActive||getToken()!==adminToken||$('accounts').hidden)return;
                   const selected=pick.value;
                   if(!window.confirm('确认绑定 '+store.id+' 的 '+selected+'？仅保存 Plan，不开启付款或订单同步。'))return;
                   credentialSyncActive=true;bind.disabled=true;pick.disabled=true;feedback.textContent='正在验证 Plan 归属并保存…';
                   try{
                     const response=await fetch('/admin/production-plan-bind',{method:'POST',cache:'no-store',redirect:'error',
                       headers:{Authorization:'Bearer '+adminToken,'Content-Type':'application/json'},
                       body:JSON.stringify({store_id:store.id,plan_id:selected,confirm:store.id})});
                     const result=await response.json();
                     if(response.ok&&result.success===true){
                       await syncCredentialViews('shopify',store.id,result,message=>{feedback.textContent=message;});
                     }else feedback.textContent=[String(result.error||'绑定失败'),result.detail_status?'详情接口：'+result.detail_status:'',result.list_status?'列表接口：'+result.list_status:''].filter(Boolean).join(' · ');
                   }catch{feedback.textContent='保存状态未知，请刷新核对，勿重复提交。';}
                   finally{credentialSyncActive=false;pick.disabled=false;bind.disabled=!pick.value;}
                 });
                 label.append(pick);panel.append(label,bind,feedback);
               }else line('Plan 绑定','暂无可选的美元单次付款 Plan；请核查商品或手动提供正确的 Plan ID。');
             }
             if(plan?.configured===true&&plan?.connected===true){
               line('Plan 商户 / 商品归属',state(plan.account_match)+' / '+state(plan.product_match));
               line('Plan 单次付款',state(plan.one_time));
               line('Plan 标价（非 Shopify 最终报价）',String(plan.base_price??'未返回')+' '+String(plan.currency||''));
             }
             if(planResult.status==='rejected')line('Plan 接口',String(planResult.reason?.message||'读取失败'));
             line('正式结账与自动建单','未开启；本入口不提交付款、不采集卡号、不创建订单');
             const note=document.createElement('p');note.textContent='Shopify Payments 测试模式不会限制 Whop Production 的真实扣款。正式 Plan 收银链接仅对应 Whop 自身商品标价，不对应 Shopify 动态购物车，不会自动同步订单。';panel.append(note);
             if(account?.environment==='production'&&account?.technical_preflight_passed===true&&plan?.production_hosted_purchase_url_verified===true){
               try{
                 const url=new URL(plan.production_hosted_purchase_url);
                 if(url.protocol==='https:'&&url.hostname==='whop.com'&&!url.username&&!url.password&&!url.port&&
                   !url.search&&!url.hash&&/^plan_[A-Za-z0-9]+$/.test(plan.plan_id)&&
                   url.pathname.split('/').filter(Boolean).slice(-2).join('/')==='checkout/'+plan.plan_id){
                   const launch=document.createElement('a');launch.href=url.href;launch.target='_blank';launch.rel='noopener noreferrer';
                   launch.textContent='打开本店关联商品的 Whop 正式收银页（真实付款环境）';
                   launch.addEventListener('click',event=>{
                     if($('accounts').hidden||getToken()!==adminToken||!window.confirm('将打开 Whop 正式收银页。它不是 Shopify 购物车结账；提交付款可能产生真实扣款。是否继续？'))event.preventDefault();
                   });
                   const p=document.createElement('p');p.append(launch);panel.append(p);
                 }
               }catch{}
             }else line('本店正式收银链接','未通过正式账户及 Plan 链接验证');
             const component=componentResult.status==='fulfilled'?componentResult.value:null;
             if(component?.ok===true&&component.environment==='production'&&component.payment_submission_enabled===false){
               try{
                 const url=new URL(component.preview_url);
                 if(url.origin==='https://whop-payment-element-preview.n327915941.workers.dev'&&url.pathname==='/'&&
                   url.searchParams.get('production_preview')==='1'&&!url.searchParams.has('embed')&&!url.searchParams.has('parent_origin')){
                   const qa=document.createElement('a');qa.href=url.href;qa.target='_blank';qa.rel='noopener noreferrer';
                   qa.textContent='测试本店正式账户的真实 Whop 信用卡组件（禁止付款）';
                   const p=document.createElement('p');p.append(qa);panel.append(p);
                   line('Production 组件','入口已生成；浏览器实际加载尚需验证');
                   const qaBox=document.createElement('section');
                   qaBox.style.cssText='margin:12px 0;padding:12px;border:1px solid #cbd5e1;border-radius:8px';
                   const qaTitle=document.createElement('h3');qaTitle.textContent='Production Checkout 隔离测试（模拟金额，不扣款）';
                   const qaNote=document.createElement('p');qaNote.textContent='输入测试购物车金额，点击 Checkout 加载正式 Whop 组件，再执行模拟提交。不要输入真实卡号。此入口仅在管理后台使用，不替换消费者结账。';
                   const fields=[['subtotal_cents','商品小计（美分）',4999],['shipping_cents','运费（美分）',700],['tax_cents','税费（美分）',0],['discount_cents','优惠（美分）',0]];
                   const inputs={};qaBox.append(qaTitle,qaNote);
                   const amountGrid=document.createElement('div');amountGrid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin:12px 0';qaBox.append(amountGrid);
                   for(const [key,label,initial] of fields){
                     const l=document.createElement('label');l.textContent=label;
                     const input=document.createElement('input');input.type='number';input.min='0';input.max='10000000';input.step='1';input.value=String(initial);
                     input.setAttribute('aria-label',label);inputs[key]=input;l.style.cssText='display:flex;flex-direction:column;gap:5px;min-width:0';input.style.cssText='width:100%;box-sizing:border-box;min-width:0';l.append(input);amountGrid.append(l);
                   }
                   const enter=document.createElement('button');enter.type='button';enter.textContent='Checkout（隔离测试）';
                   const submit=document.createElement('button');submit.type='button';submit.textContent='模拟付款提交（不扣款）';submit.disabled=true;
                   const qaStatus=document.createElement('p');qaStatus.setAttribute('role','status');
                   const frame=document.createElement('iframe');frame.title='正式 Whop 官方组件显示测试';frame.hidden=true;frame.style.cssText='width:100%;height:560px;border:0';frame.referrerPolicy='no-referrer';
                   let fixture=null,generation=0;
                   function reset(){generation++;fixture=null;submit.disabled=true;frame.hidden=true;frame.removeAttribute('src');qaStatus.textContent='金额已变更，请重新点击 Checkout。';}
                   for(const input of Object.values(inputs))input.addEventListener('input',reset);
                   enter.addEventListener('click',async()=>{
                     const g=++generation;fixture=null;submit.disabled=true;frame.hidden=true;frame.removeAttribute('src');
                     const values=Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.valueAsNumber]));
                     const total=values.subtotal_cents+values.shipping_cents+values.tax_cents-values.discount_cents;
                     if(Object.values(values).some(v=>!Number.isSafeInteger(v)||v<0||v>10000000)||values.discount_cents>values.subtotal_cents||total<100||total>10000000){qaStatus.textContent='测试金额不合法。';return;}
                     qaStatus.textContent='正在生成正式组件测试入口…';enter.disabled=true;
                     try{
                       const result=await read('/admin/payment-element-preview-link?mode=production_preview&store_id='+encodeURIComponent(store.id)+'&amount_cents='+total);
                       if(g!==generation||getToken()!==adminToken||$('accounts').hidden)return;
                       const dest=new URL(result.preview_url);
                       if(result.ok!==true||result.environment!=='production'||result.payment_submission_enabled!==false||result.preview_amount_cents!==total||
                         dest.origin!==url.origin||dest.pathname!=='/'||dest.searchParams.get('production_preview')!=='1'||dest.searchParams.get('amount')!==String(total)||
                         dest.searchParams.has('embed')||dest.searchParams.has('parent_origin'))throw Error('preview validation');
                       fixture={...values,expected_total_cents:total};
                       frame.src=dest.href;frame.hidden=false;submit.disabled=false;
                       qaStatus.textContent='已发起隔离 Checkout 导航，测试总金额 USD '+(total/100).toFixed(2)+'。组件是否真实加载请查看下方。';
                     }catch{if(g===generation)qaStatus.textContent='正式组件测试入口生成失败。';}
                     finally{enter.disabled=false;}
                   });
                   submit.addEventListener('click',async()=>{
                     if(!fixture||getToken()!==adminToken||$('accounts').hidden)return;
                     const g=generation,params=new URLSearchParams({store_id:store.id,...fixture});submit.disabled=true;
                     try{
                       const result=await read('/admin/production-qa-simulate?'+params.toString());
                       if(g!==generation||getToken()!==adminToken||$('accounts').hidden)return;
                       if(result.ok!==true||result.simulation_only!==true||result.payment_attempted!==false||result.order_created!==false||result.total_cents!==fixture.expected_total_cents)throw Error('simulation mismatch');
                       qaStatus.textContent='模拟提交通过：USD '+(result.total_cents/100).toFixed(2)+'；没有扣款或创建订单。';
                     }catch{if(g===generation)qaStatus.textContent='模拟提交失败。';}
                     finally{if(g===generation&&fixture)submit.disabled=false;}
                   });
                   const actions=document.createElement('div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:12px 0';actions.append(enter,submit);
                   const standalone=document.createElement('a');standalone.href=url.href;standalone.target='_blank';standalone.rel='noopener noreferrer';standalone.textContent='在独立窗口检查组件';
                   frame.addEventListener('load',()=>{if(!frame.hidden)standalone.href=frame.src;});
                   qaBox.append(actions,qaStatus,standalone,frame);panel.append(qaBox);
                 }
               }catch{}
             }else line('Production Checkout 隔离测试','无法生成正式组件链接：'+(componentResult.status==='rejected'?String(componentResult.reason?.message||'读取失败'):String(component?.reason||'返回值未通过验证')));
             // Actual cart/quote acceptance, separate from synthetic amount tests.
             const acceptance=document.createElement('section');
             acceptance.style.cssText='margin:12px 0;padding:12px;border:1px solid #cbd5e1;border-radius:8px';
             const acceptanceTitle=document.createElement('h3');acceptanceTitle.textContent='正式结账验收 · 实际 Shopify 购物车';
             const instructions=document.createElement('p');instructions.textContent='在已添加商品的店铺浏览器中打开购物车 JSON，复制到下方；仅提取商品 ID、数量和币种。填写测试地址，使用真实 Shopify API 计算运费与税费。不提交付款或创建订单。';
             const cartLink=document.createElement('a');cartLink.href='https://'+store.shop+'/cart.js';cartLink.target='_blank';cartLink.rel='noopener noreferrer';cartLink.textContent='打开当前 Shopify 购物车 JSON';
             const cartInput=document.createElement('textarea');cartInput.rows=3;cartInput.placeholder='粘贴购物车 JSON';cartInput.setAttribute('aria-label','实际 Shopify 购物车 JSON');cartInput.style.cssText='width:100%;box-sizing:border-box;margin:8px 0';
             const buyerFields=[['email','测试邮箱'],['firstName','名'],['lastName','姓'],['address1','街道地址'],['address2','公寓（可选）'],['city','城市'],['provinceCode','州缩写（例如 CA）'],['zip','邮编'],['phone','电话（可选）']];
             const billingFields=[['billingName','账单姓名'],['billingAddress1','账单地址'],['billingAddress2','账单公寓（可选）'],['billingCity','账单城市'],['billingProvinceCode','账单州缩写'],['billingZip','账单邮编']];
             const formFields={};
             const makeGrid=fields=>{
               const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:8px;margin:8px 0';
               for(const [key,title] of fields){
                 const label=document.createElement('label');label.textContent=title;
                 const field=document.createElement('input');field.type=key==='email'?'email':'text';field.setAttribute('aria-label',title);field.autocomplete='off';field.style.cssText='width:100%;box-sizing:border-box';
                 formFields[key]=field;label.append(field);grid.append(label);
               }return grid;
             };
             const delivery=makeGrid(buyerFields);
             const sameLabel=document.createElement('label');
             const same=document.createElement('input');same.type='checkbox';same.checked=true;
             sameLabel.append(same,document.createTextNode(' 账单地址与收货地址相同'));
             const billing=makeGrid(billingFields);billing.hidden=true;billing.style.display='none';
             same.addEventListener('change',()=>{billing.hidden=same.checked;billing.style.display=same.checked?'none':'grid';});
             const options=document.createElement('div');
             const outcome=document.createElement('pre');outcome.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';
             const fullPreview=document.createElement('iframe');fullPreview.title='真实 Shopify 商品结账布局（不付款）';fullPreview.hidden=true;fullPreview.setAttribute('sandbox','');fullPreview.referrerPolicy='no-referrer';fullPreview.style.cssText='width:100%;height:850px;border:1px solid #dce3ed;border-radius:8px';
             const renderButton=document.createElement('button');renderButton.type='button';renderButton.textContent='验证实际商品并渲染页面';
             const quoteButton=document.createElement('button');quoteButton.type='button';quoteButton.textContent='计算实际运费与税费';
             let acceptanceGeneration=0;
             async function acceptCart(withQuote,handles=[]){
               const generation=++acceptanceGeneration;
               renderButton.disabled=true;quoteButton.disabled=true;
               outcome.textContent='正在调用 Shopify API…';
               try{
                 const raw=JSON.parse(cartInput.value);
                 if(!Array.isArray(raw.items))throw Error('无有效购物车商品');
                 const cart={currency:raw.currency,total_price:raw.total_price,items:raw.items.map(x=>({variant_id:x.variant_id,quantity:x.quantity}))};
                 const form=withQuote?{...Object.fromEntries(Object.entries(formFields).map(([key,field])=>[key,field.value.trim()])),billingSameAsShipping:same.checked,shippingHandles:handles}:null;
                 const response=await fetch('/admin/production-cart-acceptance',{method:'POST',cache:'no-store',redirect:'error',
                   headers:{Authorization:'Bearer '+adminToken,'Content-Type':'application/json'},
                   body:JSON.stringify({store_id:store.id,cart,form})});
                 const result=await response.json();
                 if(generation!==acceptanceGeneration||getToken()!==adminToken||$('accounts').hidden)return;
                 if(!response.ok||result.ok!==true||result.payment_attempted!==false||result.order_created!==false)throw Error(result.error||'验收请求失败');
                 // Sandboxed HTML is render-only, with all scripts and forms disabled.
                 fullPreview.srcdoc=result.checkout_html;fullPreview.hidden=false;
                 const q=result.quote;
                 const money=n=>Number.isSafeInteger(n)?'USD '+(n/100).toFixed(2):'未核实';
                 outcome.textContent='实际商品读取：通过 · 小计 '+money(result.subtotal_cents);
                 if(q){
                   outcome.textContent+=['','运费：'+money(q.shipping_cents),'税费：'+money(q.tax_cents),'总额：'+money(q.total_cents),
                     '报价核验：'+(q.payment_reconciliation_ready?'通过':'未通过，'+(q.quote_blockers||[]).join('、')),
                     '地址及账单字段映射（内存验证）：'+(result.address_mapping_verified?'通过':'未通过'),
                     '未向 Whop 发送地址，未扣款，未建单。'].join(String.fromCharCode(10));
                   const groups=q.shipping_groups||[];
                   options.replaceChildren();
                   const picks=[];
                   for(const group of groups){
                     const select=document.createElement('select');select.setAttribute('aria-label','运输方式');
                     for(const opt of group.options||[]){
                       const option=document.createElement('option');option.value=opt.handle;option.textContent=opt.title+' · '+money(opt.price_cents);select.append(option);
                     }
                     if(group.selected_handle)select.value=group.selected_handle;
                     picks.push(select);options.append(select);
                     select.addEventListener('change',()=>{if(picks.every(p=>p.value))void acceptCart(true,picks.map(p=>p.value));});
                   }
                 }
               }catch(e){if(generation===acceptanceGeneration)outcome.textContent='验收未完成：'+String(e.message||'请求失败');}
               finally{if(generation===acceptanceGeneration){renderButton.disabled=false;quoteButton.disabled=false;}}
             }
             const autoQuote=document.createElement('button');autoQuote.type='button';autoQuote.textContent='自动验收实际商品、运费和税费';
             autoQuote.addEventListener('click',async()=>{
               if(getToken()!==adminToken||$('accounts').hidden)return;
               const generation=++acceptanceGeneration;
               autoQuote.disabled=true;renderButton.disabled=true;quoteButton.disabled=true;
               outcome.textContent='正在通过当前管理员会话计算实际 Shopify 报价…';
               const reports=[];
               try{
                 for(const place of [{address1:'200 N Spring St',city:'Los Angeles',provinceCode:'CA',zip:'90012'},{address1:'1221 SW 4th Ave',city:'Portland',provinceCode:'OR',zip:'97204'}]){
                   if(generation!==acceptanceGeneration||getToken()!==adminToken||$('accounts').hidden)return;
                   const form={...place,firstName:'Checkout',lastName:'QA',email:'checkout-qa@example.com',address2:'',phone:'',discountCode:'',billingSameAsShipping:true,shippingHandles:[]};
                   const response=await fetch('/admin/production-cart-acceptance',{method:'POST',cache:'no-store',redirect:'error',
                     headers:{Authorization:'Bearer '+adminToken,'Content-Type':'application/json'},
                     body:JSON.stringify({store_id:store.id,auto_sample:true,form})});
                   const result=await response.json();
                   if(generation!==acceptanceGeneration||getToken()!==adminToken||$('accounts').hidden)return;
                   if(!response.ok||result.ok!==true||result.payment_attempted!==false||result.order_created!==false||result.whop_address_sent!==false){
                     reports.push({state:place.provinceCode,http_status:response.status,reason:result.reason||result.error||'ACCEPTANCE_FAILED'});continue;
                   }
                   const q=result.quote;
                   fullPreview.srcdoc=result.checkout_html;fullPreview.hidden=false;
                   reports.push({state:place.provinceCode,actual_catalog_verified:result.catalog_verified===true,
                     shipping_options:(q.shipping_groups||[]).map(g=>g.options.length),subtotal_cents:q.subtotal_cents,shipping_cents:q.shipping_cents,tax_cents:q.tax_cents,total_cents:q.total_cents,
                     total_estimated:q.total_estimated,quote_verified:q.payment_reconciliation_ready===true,
                     address_mapping_verified:result.address_mapping_verified===true,quote_blockers:q.quote_blockers,
                     draft_quote_status:q.draft_quote_status||null,payment_attempted:false,order_created:false});
                 }
                 outcome.textContent=JSON.stringify({all_quotes_verified:reports.length===2&&reports.every(r=>r.quote_verified===true),results:reports},null,2);
               }catch{outcome.textContent='自动验收请求失败；未确认最终金额。'+String.fromCharCode(10)+JSON.stringify(reports,null,2);}
               finally{autoQuote.disabled=false;if(generation===acceptanceGeneration){renderButton.disabled=false;quoteButton.disabled=false;}}
             });
             acceptance.append(autoQuote);
             renderButton.addEventListener('click',()=>void acceptCart(false));
             quoteButton.addEventListener('click',()=>void acceptCart(true));
             // Test transport using synthetic QA addresses, never buyer PII.
             // The Production component is still a display-only SDK instance.
             const receiveButton=document.createElement('button');receiveButton.type='button';receiveButton.textContent='自动验证组件地址接收（测试数据，不扣款）';
             const receiveStatus=document.createElement('pre');receiveStatus.setAttribute('role','status');receiveStatus.style.cssText='white-space:pre-wrap';
             const receiveFrame=document.createElement('iframe');receiveFrame.title='正式 Whop 组件只读接收验证';receiveFrame.hidden=true;
             receiveFrame.style.cssText='width:100%;height:560px;border:0';receiveFrame.referrerPolicy='no-referrer';
             receiveButton.addEventListener('click',()=>{
               if(component?.ok!==true||component.environment!=='production'||component.payment_submission_enabled!==false||getToken()!==adminToken||$('accounts').hidden)return;
               let dest;
               try{dest=new URL(component.preview_url);
                 if(dest.origin!=='https://whop-payment-element-preview.n327915941.workers.dev'||dest.pathname!=='/'||
                   dest.searchParams.get('production_preview')!=='1'||dest.searchParams.has('embed')||dest.searchParams.has('parent_origin'))return;
               }catch{return;}
               const origin=dest.origin;
               dest.searchParams.set('billing_acceptance','1');
               const shipping={name:'QA Recipient',line1:'100 Test Avenue',line2:'',city:'Test City',state:'CA',postal_code:'90001',country:'US'};
               const distinct={...shipping,name:'QA Billing',line1:'200 Test Avenue',state:'NY',postal_code:'10001'};
               const cases=[
                 {label:'相同账单地址',billingSameAsShipping:true,billing_address:shipping,expected:true},
                 {label:'独立账单地址',billingSameAsShipping:false,billing_address:distinct,expected:true},
                 {label:'修改账单地址',billingSameAsShipping:false,billing_address:{...distinct,postal_code:'10002'},expected:true},
                 {label:'缺少邮编',billingSameAsShipping:false,billing_address:{...distinct,postal_code:''},expected:false},
                 {label:'相同地址声明不符',billingSameAsShipping:true,billing_address:distinct,expected:false}
               ];
               let i=0,requestId='',started=false,timer;
               const results=[];
               receiveButton.disabled=true;receiveStatus.textContent='正在加载只读正式组件并验证地址消息…';
               function finish(message){clearTimeout(timer);window.removeEventListener('message',receive);receiveButton.disabled=false;receiveStatus.textContent=[...results,message].join(String.fromCharCode(10));}
               function send(){
                 if(i===cases.length){finish('地址接收通道测试通过；仅本地字段校验，未向 Whop SDK 提交地址、未生成 Token、未付款。');return;}
                 requestId=crypto.randomUUID();
                 const {label,expected,...sample}=cases[i];
                 receiveFrame.contentWindow.postMessage({kind:'production-billing-acceptance-v1',request_id:requestId,email:'qa@example.com',shipping_address:shipping,...sample},origin);
               }
               function receive(event){
                 if(event.origin!==origin||event.source!==receiveFrame.contentWindow||getToken()!==adminToken||$('accounts').hidden)return;
                 if(!started&&event.data?.kind==='production-billing-acceptance-ready-v1'){started=true;send();return;}
                 const d=event.data;
                 if(!started||d?.kind!=='production-billing-acceptance-result-v1'||d.request_id!==requestId)return;
                 if(d.local_validation_passed!==cases[i].expected||d.payment_attempted!==false||d.token_created!==false||d.provider_submission_attempted!==false){finish('地址接收测试未通过：'+cases[i].label);return;}
                 results.push(cases[i].label+'：通过');i++;send();
               }
               window.addEventListener('message',receive);
               timer=setTimeout(()=>finish('组件接收超时，未确认通过。'),25000);
               receiveFrame.hidden=false;receiveFrame.src=dest.href;
             });
             acceptance.append(acceptanceTitle,instructions,cartLink,cartInput,delivery,sameLabel,billing,renderButton,quoteButton,options,outcome,fullPreview,receiveButton,receiveStatus,receiveFrame);
             panel.append(acceptance);
             const demo=document.createElement('a');demo.href='https://whop.com/network/components/checkout/';demo.target='_blank';demo.rel='noopener noreferrer';demo.textContent='打开 Whop 官方无扣款组件预览';
             const guide=document.createElement('a');guide.href='https://docs.whop.com/third-party-integrations/lasso';guide.target='_blank';guide.rel='noopener noreferrer';guide.textContent='查看 Whop 官方 Shopify 接入指引';
             const links=document.createElement('p');links.append(demo,document.createTextNode(' · '),guide);panel.append(links);
             if(professional){const raw=document.createElement('pre');raw.textContent=JSON.stringify({account,plan,read_only:true,payment_attempted:false,order_created:false},null,2);panel.append(raw);}
           }finally{preview.disabled=false;}
         });
         row.append(preview,panel);
       }
       output.append(row);
     }
     if(!data.stores?.length)output.textContent='暂无 Shopify 店铺';
     if(professional){
       const pre=document.createElement('pre');
       pre.textContent=JSON.stringify(data,null,2);output.append(pre);
     }
   }catch{output.textContent='读取失败，请检查管理员登录状态';}
 });
 if(loginSection) new MutationObserver(()=>{if(!$('accounts').hidden)checkWrite();}).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
 if(!$('accounts').hidden)checkWrite();

 // Primary merchant workflow: manage Shopify -> Whop bindings on /dashboard.
 // Existing admin/config is the only source; never expose any credential.
 const associations=document.createElement('section');
 associations.id='v28associations';
 associations.innerHTML='<h2>Shopify 店铺与 Whop 收款关联</h2>'+
   '<p>从现有账户中选择绑定关系。账户密钥不显示。保存仍使用现有加密写入权限。</p>'+
   '<div id="v28bindingStatus" role="status">登录后加载关联…</div>'+
   '<div id="v28bindingList"></div>'+
   '<p><small>购物车 Checkout 转向：已有 Shopify Theme App Extension，但需每家店铺安装并启用。'+
   'Whop 嵌入测试与实际支付成功后自动建单尚未整体联调完成，不把预览当作已启用收款。</small></p>';
 $('accounts').insertBefore(associations,container);
 const bindingStatus=$('v28bindingStatus'),bindingList=$('v28bindingList');
 const button=(label,click)=>{
   const b=document.createElement('button');
   b.type='button';b.textContent=label;b.addEventListener('click',click);
   return b;
 };
 const labelCell=(text,weight)=>{
   const el=document.createElement('span');
   el.textContent=text;el.style.fontWeight=weight?'600':'400';
   return el;
 };
 async function refreshBindings(snapshot=null){
   if($('accounts').hidden)return;
   bindingStatus.textContent='正在读取店铺关联…';
   bindingList.replaceChildren();
   try{
     const response=Array.isArray(snapshot?.stores)?null:await fetch('/admin/config',{cache:'no-store',
      headers:{Authorization:'Bearer '+getToken()}});
     if(response&&!response.ok)throw Error('读取关联失败');
     const data=response?await response.json():snapshot;
     if(!Array.isArray(data.stores)||!Array.isArray(data.whops))
       throw Error('配置格式不正确');
     const whops=data.whops.filter(x=>typeof x.id==='string'&&x.id.length);
     const knownWhops=new Map(whops.map(x=>[x.id,x]));
     for(const store of data.stores){
       if(typeof store.id!=='string')continue;
       const row=document.createElement('article');
       row.className='v28bindingRow';
       const title=document.createElement('div');
       title.append(labelCell(store.name||store.id,true));
       const meta=document.createElement('div');
       const bound=knownWhops.get(store.whop_profile);
       meta.textContent=(store.domain||'未设置域名')+' → '+
         (bound?(bound.name||bound.id):'无效绑定：'+String(store.whop_profile||''))+
         ' · 店铺 '+(store.enabled?'已启用':'已禁用')+
         ' · Whop '+(bound?.enabled?'已启用':'未启用');
       row.append(title,meta);
       const choice=document.createElement('select');
       choice.setAttribute('aria-label','选择 '+store.id+' 的 Whop 收款账户');
       for(const account of whops){
         const option=document.createElement('option');
         option.value=account.id;
         option.textContent=(account.name||account.id)+' ('+account.id+')';
         choice.append(option);
       }
       if(knownWhops.has(store.whop_profile))
         choice.value=store.whop_profile;
       const save=button('编辑该店铺绑定',()=>{
         if(!choice.value){bindingStatus.textContent='请先配置 Whop 账户';return;}
         $('v27kind').value='shopify';$('v27kind').dispatchEvent(new Event('change'));
         $('v27id').value=store.id;$('v27id').dispatchEvent(new Event('change'));
         $('v27field').value='whop_profile';changeField();
         $('v27keyvalue').value=choice.value;
         $('v27confirm').value='';
         $('v27message').textContent='已填入 '+store.id+' → '+choice.value+
           '，请在下拉框选择同一账户确认，再点击安全保存至 Cloudflare。';
         container.scrollIntoView({behavior:'smooth',block:'start'});
       });
       save.disabled=!whops.length;
       row.append(choice,save);
       bindingList.append(row);
     }
     bindingStatus.textContent='已加载 '+data.stores.length+' 个 Shopify 店铺、'+
       whops.length+' 个 Whop 账户。绑定更改需要保存权限。';
   }catch{
     bindingStatus.textContent='无法读取关联配置，请确认管理员已登录。';
   }
 }
 associations.append(button('刷新店铺与 Whop 关联',refreshBindings));
 if(loginSection){
   new MutationObserver(()=>{
     if(!$('accounts').hidden)refreshBindings();
     else{bindingList.replaceChildren();bindingStatus.textContent='登录后加载关联…';}
   }).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
 }
 if(!$('accounts').hidden)refreshBindings();

 // Explicit sandbox-only paid test: user supplies a real sandbox pay_ receipt
 // after completing Whop official embedded test checkout.
 const lab=document.createElement('section');
 lab.id='v100sandboxLab';
 lab.style.cssText='border:1px solid #dce3ed;padding:16px;border-radius:12px;background:#fff;margin:12px 0';
 lab.innerHTML='<h2>Whop Sandbox → Shopify 测试订单</h2>'+
   '<p>先通过 Shopify 购物车完成 Whop Sandbox 测试付款，再粘贴 Whop 的 pay_ 支付 ID。'+
   '可以先单独验证 Whop Sandbox 付款是否成功，再检查 Shopify 建单资格。独立的 $1 Sandbox 测试不代表已支付 Shopify 购物车。正式账户不可在此测试。</p>'+
   '<label>测试店铺 <select id="v100store"></select></label> '+
   '<label>Sandbox 支付 ID <input id="v100payment" placeholder="pay_..." autocomplete="off"></label> '+
   '<button type="button" id="v100confirm">验证 Whop 付款</button> '+
   '<button type="button" id="v100preview">检查 Shopify 建单资格</button> '+
   '<button type="button" id="v100create" disabled>创建 Shopify 测试订单</button>'+
   '<div id="v100result" role="status" style="white-space:pre-wrap;margin:12px 0"></div>';
 $('accounts').insertBefore(lab,associations);
 lab.hidden=!professional;
 // Bind this preflight inside the main manager script: no second-script race.
 const checkPanel=document.createElement('details');
 checkPanel.style.cssText='margin:12px 0;padding:12px;border:1px solid #dce3ed;border-radius:8px;background:#f8fbff';
 checkPanel.innerHTML='<summary>动态 Shopify → Whop 结账预检（不付款）</summary>'+
   '<p>输入 Shopify Checkout 返回的完整 ci_ ID。</p>'+
   '<input id="v118intent" placeholder="ci_..." style="width:min(100%,400px)">'+
   ' <button id="v118check" type="button">检查结账配置</button>'+
   '<div id="v118result" role="status" aria-live="polite" style="padding:10px 0;min-height:26px;white-space:pre-wrap;overflow-wrap:anywhere"></div>'+
   '<hr><button id="v118scope" type="button">检查 Shopify 实际授权权限</button>'+
   '<div id="v118scopeResult" role="status" style="padding:10px 0;white-space:pre-wrap"></div>';
 lab.append(checkPanel);
 const v135Flow=document.createElement('div');
 v135Flow.className='v135-flow';
 const v135FlowTitle=document.createElement('strong');
 v135FlowTitle.textContent='Sandbox 动态结账 · 分步测试';
 const v135FlowSteps=document.createElement('ol');
 for(const line of [
   '核对 Shopify 店铺权限及配送、税费报价',
   '填写 ci_ 并进行只读预检',
   '旧 ci_ 已锁定时先执行 Whop 配置只读核查',
   '仅在全新且预检通过的 ci_ 上创建 Sandbox 动态 Plan',
   '获得 plan_ 后返回 Shopify Checkout 核验同一笔订单',
   '付款和自动建单暂未开放：等待支付关联测试'
 ]){
   const li=document.createElement('li');li.textContent=line;v135FlowSteps.append(li);
 }
 const v135FlowState=document.createElement('div');
 v135FlowState.setAttribute('role','status');
 v135FlowState.setAttribute('aria-live','polite');
 v135FlowState.textContent='下一步：填写结账意图 ID，执行只读预检；403 的旧意图不得重复创建。';
 v135Flow.append(v135FlowTitle,v135FlowSteps,v135FlowState);
 checkPanel.insertBefore(v135Flow,checkPanel.children[1]);
 const checkButton=$('v118check'),checkResult=$('v118result');
 let checkoutPreflight=null;
 const sandboxCreateButton=document.createElement('button');
 sandboxCreateButton.id='v119sandboxCreate';
 sandboxCreateButton.type='button';
 sandboxCreateButton.textContent='创建 Whop Sandbox 动态收银配置（不付款）';
 sandboxCreateButton.disabled=true;
 const sandboxCreateStatus=document.createElement('div');
 sandboxCreateStatus.setAttribute('role','status');
 sandboxCreateStatus.style.cssText='margin:8px 0;white-space:pre-wrap;overflow-wrap:anywhere';
 checkPanel.append(sandboxCreateButton,sandboxCreateStatus);
 $('v118intent').addEventListener('input',()=>{checkoutPreflight=null;sandboxCreateButton.disabled=true;v135FlowState.textContent='结账意图已修改：先重新运行只读预检。';});
 $('v100store').addEventListener('change',()=>{checkoutPreflight=null;sandboxCreateButton.disabled=true;});

 checkResult.textContent='预检按钮已就绪；不会付款或创建 Shopify 订单。';
 const diagnosticPost=async(endpoint,payload,button,status)=>{
   button.disabled=true;status.textContent='正在查询 Shopify…';
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
   try{
     const response=await fetch(endpoint,{
       method:'POST',cache:'no-store',credentials:'same-origin',signal:controller.signal,
       headers:{Authorization:'Bearer '+getToken(),'Content-Type':'application/json'},
       body:JSON.stringify(payload)
     });
     const data=await response.json().catch(()=>({reason:'WORKER_NON_JSON_RESPONSE'}));
     return {response,data};
   }catch(e){
     status.textContent=e?.name==='AbortError'?'请求超时（20 秒）':
       '请求失败：'+String(e?.message||'网络错误');
     return null;
   }finally{clearTimeout(timer);button.disabled=false;}
 };
 checkButton.addEventListener('click',async()=>{
   checkoutPreflight=null;sandboxCreateButton.disabled=true;
   checkResult.textContent='已收到点击，正在核对 ID…';
   const id=$('v118intent').value.trim(),store=$('v100store')?.value;
   if(!/^ci_[a-f0-9]{56}$/.test(id)||!store){
     checkResult.textContent='请选择 Sandbox 店铺并输入完整 ci_ 结账意图。';return;
   }
   const r=await diagnosticPost('/admin/dynamic-checkout-preflight',
     {store_id:store,intent_id:id},checkButton,checkResult);
   if(!r)return;
   if(r.response.ok&&r.data.ok===true){
     checkoutPreflight={id,store,amount:r.data.amount_cents};
     sandboxCreateButton.disabled=false;
     v135FlowState.textContent='步骤 2 已通过：此 ci_ 报价可用。下一步可在明确确认后创建 Sandbox 收银配置。';
   }else if(r.data.reason==='CHECKOUT_INTENT_LOCKED_AFTER_WHOP_CREATE_ATTEMPT'){
     v135FlowState.textContent='已进入步骤 3：该 ci_ 之前尝试创建 Whop 收银配置，现已锁定。请使用下方「核查已锁定 Whop 收银配置（只读）」，不要重复点击创建。';
   }else if(r.data.reason==='SANDBOX_CHECKOUT_ALREADY_CREATED'){
     v135FlowState.textContent='已有收银配置：请核查 ch_ / plan_ 后回到 Shopify Checkout，不要创建第二笔。';
   }else{
     v135FlowState.textContent='步骤 2 未通过：'+String(r.data.reason||r.data.error||'无法验证')+'。检查店铺和 ci_，不要发起付款。';
   }
   const variantPreview=r.data.variant_create_preview;
   checkResult.textContent=r.response.ok&&r.data.ok?
     'Shopify 预检通过：$'+(r.data.amount_cents/100).toFixed(2)+
     ' '+r.data.currency+'；'+r.data.items+' 行商品；未付款。'+
     (variantPreview?.ok?'；新版 Sandbox Plan 请求已通过只读预检（未创建）。':
       '；新版 Sandbox Plan 尚未通过预检。'):
     '预检失败 HTTP '+r.response.status+'：'+String(r.data.reason||r.data.error||'未知错误');
 });
 // Read-only reconciliation for previously locked ci_ after Whop 403.
 const inspectButton=document.createElement('button');
 inspectButton.id='v134inspectLocked';
 inspectButton.type='button';
 inspectButton.textContent='核查已锁定 Whop 收银配置（只读）';
 const inspectStatus=document.createElement('div');
 inspectStatus.setAttribute('role','status');
 inspectStatus.setAttribute('aria-live','polite');
 inspectStatus.style.cssText='padding:8px 0;white-space:pre-wrap;overflow-wrap:anywhere';
 const inspectDetails=document.createElement('details');
 const inspectSummary=document.createElement('summary');
 inspectSummary.textContent='查看完整只读诊断 JSON（已过滤密钥）';
 const inspectJson=document.createElement('pre');
 inspectJson.style.cssText='max-height:380px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;padding:12px;background:#eef3f8;border-radius:8px;font-size:12px';
 inspectDetails.append(inspectSummary,inspectJson);
 inspectDetails.hidden=true;
 checkPanel.append(inspectButton,inspectStatus,inspectDetails);
 inspectButton.addEventListener('click',async()=>{
   const id=$('v118intent').value.trim(),store=$('v100store')?.value;
   if(!store||!/^ci_[a-f0-9]{56}$/.test(id)){
     inspectStatus.textContent='请先选择店铺并输入完整 ci_ 结账意图。';return;
   }
   const result=await diagnosticPost('/admin/sandbox-locked-checkout-inspect',
     {store_id:store,intent_id:id},inspectButton,inspectStatus);
   if(!result)return;
   const d=result.data;
   // Diagnostics are server-sanitized and never contain credentials.
   // Show the complete response rather than hiding nested variant probes.
   inspectDetails.hidden=false;
   inspectDetails.open=!result.response.ok||!d.ok;
   inspectJson.textContent=JSON.stringify(d,null,2);
   if(!result.response.ok||!d.ok){
     v135FlowState.textContent='步骤 3：只读核查返回错误，仍需检查 Whop API Key 读取权限或账户绑定；不得解除旧 ci_ 锁定。';
     const variant=d.variants_read_diagnostic;
     inspectStatus.textContent='只读核查失败 HTTP '+result.response.status+
       '：'+String(d.reason||d.error||'未知错误')+
       (variant?'\\nVariants 独立检查：HTTP '+String(variant.http_status||'未知')+
         '；'+String(variant.conclusion||'未知'):'')+
       '。当前 ci_ 保持锁定，不要重复创建。';return;
   }
   const lines=[
     'Shopify 状态：'+d.shopify_state,
     'Shopify 已核验金额：$'+(d.shopify_amount_cents/100).toFixed(2)+' USD',
     'Whop 找到的匹配配置：'+d.matched_configurations+
       '，金额和所属账户完整验证：'+d.verified_configurations,
     ...(d.configurations||[]).map(x=>'配置：'+x.checkout_id+
       ' / '+x.variant_id+' / $'+(x.amount_cents/100).toFixed(2)),
     '结果：'+d.conclusion,
     '当前只读检查不会解锁、创建配置或创建 Shopify 订单。'
   ];
   inspectStatus.textContent=lines.join('\n');
   v135FlowState.textContent=d.verified_configurations===1?
     '步骤 3：发现金额与 Metadata 匹配的 Whop 配置。保持锁定，需安全核对并恢复原 ch_，不要创建新配置。':
     '步骤 3：尚未完整确认 Whop 结果。当前 ci_ 保持锁定；检查 Sandbox 密钥、权限及分页结果后再继续。';
 });
 // Replace the deprecated checkout-configuration creator with a guarded
 // hidden Variant creator. This never enables payment or Shopify orders.
 sandboxCreateButton.textContent='创建 Whop Sandbox 动态 Plan（不付款）';
 sandboxCreateButton.addEventListener('click',async()=>{
   const cur=checkoutPreflight;
   if(!cur||cur.id!==$('v118intent').value.trim()||cur.store!==$('v100store').value){
     sandboxCreateStatus.textContent='请先对当前 ci_ 意图执行只读预检。';return;
   }
   const amount=(cur.amount/100).toFixed(2);
   if(!confirm('仅在 Whop Sandbox 创建动态 Plan，金额 $'+amount+
       ' USD 的收银配置，不会扣款，也不会创建 Shopify 订单。确定继续吗？'))return;
   const r=await diagnosticPost('/admin/sandbox-variant-create',{
     store_id:cur.store,intent_id:cur.id,
     confirm:'CREATE_SANDBOX_VARIANT_ONLY'
   },sandboxCreateButton,sandboxCreateStatus);
   if(!r)return;
   sandboxCreateStatus.textContent=r.response.ok&&r.data.ok?
     'Sandbox Plan 已创建并核对：'+String(r.data.variant_id||'')+
       '；金额 $'+(r.data.amount_cents/100).toFixed(2)+
       ' USD。付款和 Shopify 自动建单尚未开放。':
     '创建未完成 HTTP '+r.response.status+': '+String(r.data.reason||r.data.error||'未知错误')+
       (r.data.provider_status===403?'；Whop 拒绝当前创建接口：需核对 Sandbox 密钥、biz_ 账户归属及 checkout_configurations 接口兼容性；尚不能认定缺少某项特定权限。':'')+
       (r.data.provider_error_code?'；Whop 错误代码：'+r.data.provider_error_code:'')+
       (r.data.locked_for_review?'（当前 ci_ 已锁定待核对，勿重复提交）':'');
   if(r.response.ok&&r.data.ok){
     v135FlowState.textContent='步骤 4：Sandbox Plan 已创建并校验。付款与 Shopify 建单仍关闭，等待支付绑定机制完成。';
     checkResult.textContent='Shopify 最终报价已核验；Sandbox Plan 已创建并匹配当前金额。无需重复创建。';
     checkoutPreflight=null;
     sandboxCreateButton.disabled=true;
     v114Toast('Whop Sandbox 动态 Plan 已创建（未付款）','success');
   }else{
     v135FlowState.textContent='步骤 4 创建未通过：不要再次提交相同 ci_。保留锁定并核对 Whop Variants。';
     v114Toast(sandboxCreateStatus.textContent,'warning');
   }
 });
 $('v118scope').addEventListener('click',async()=>{
   const b=$('v118scope'),out=$('v118scopeResult'),store=$('v100store')?.value;
   if(!store){out.textContent='请先选择店铺。';return;}
   const r=await diagnosticPost('/admin/shopify-scope-diagnostic',
     {store_id:store},b,out);
   if(!r)return;
   out.textContent=r.response.ok&&r.data.ok?
     (r.data.missing_scopes?.length?'未获批：'+r.data.missing_scopes.join(', '):
       '必要权限均已获批'):
     '检查失败 HTTP '+r.response.status+'：'+String(r.data.reason||r.data.error||'未知错误');
 });
 const whopCardPreviewButton=document.createElement('button');
 whopCardPreviewButton.type='button';
 whopCardPreviewButton.id='v141paymentElementPreview';
 whopCardPreviewButton.textContent='打开真实 Whop Sandbox 信用卡输入框（不扣款）';
 const whopCardPreviewStatus=document.createElement('div');
 whopCardPreviewStatus.style.cssText='margin:8px 0;font-size:12px;overflow-wrap:anywhere';
 checkPanel.append(whopCardPreviewButton,whopCardPreviewStatus);
 whopCardPreviewButton.addEventListener('click',async()=>{
   const storeId=$('v100store')?.value;
   if(!storeId){whopCardPreviewStatus.textContent='请先选择一个绑定 Sandbox Whop 的店铺。';return;}
   const tab=window.open('about:blank','_blank');
   whopCardPreviewButton.disabled=true;
   whopCardPreviewStatus.textContent='正在取得当前店铺的 Whop Sandbox 账户…';
   try{
     const response=await fetch('/admin/payment-element-preview-link?store_id='+
       encodeURIComponent(storeId),{cache:'no-store',credentials:'same-origin',
       headers:{Authorization:'Bearer '+getToken()}});
     const data=await response.json();
     if(!response.ok||data.ok!==true||
        !/^https:\/\/whop-payment-element-preview\.n327915941\.workers\.dev\//.test(data.preview_url||'')){
       if(tab)tab.close();
       whopCardPreviewStatus.textContent='暂不能打开官方 Sandbox 卡片表单：'+
         String(data.reason||data.error||response.status);
       return;
     }
     if(tab)tab.location.href=data.preview_url;
     else window.open(data.preview_url,'_blank','noopener,noreferrer');
     whopCardPreviewStatus.textContent='已打开独立 Whop 官方安全字段测试页；该页面不扣款也不建 Shopify 订单。';
   }catch(e){
     if(tab)tab.close();
     whopCardPreviewStatus.textContent='打开失败：'+String(e?.message||'网络错误');
   }finally{whopCardPreviewButton.disabled=false;}
 });
 const variantPaymentButton=document.createElement('button');
 variantPaymentButton.id='v140variantPayment';
 variantPaymentButton.type='button';
 variantPaymentButton.textContent='只读核查新版 Plan 付款关联';
 const variantPaymentStatus=document.createElement('pre');
 variantPaymentStatus.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;max-height:360px;overflow:auto';
 checkPanel.append(variantPaymentButton,variantPaymentStatus);
 variantPaymentButton.addEventListener('click',async()=>{
   const intent=$('v118intent')?.value.trim();
   const store=$('v100store')?.value;
   const payment=$('v100payment')?.value.trim();
   if(!store||!/^ci_[a-f0-9]{56}$/.test(intent||'')||
      !/^pay_[A-Za-z0-9]{1,100}$/.test(payment||'')){
     variantPaymentStatus.textContent='请选择店铺并填写完整 ci_ 和 pay_ ID。';
     return;
   }
   const response=await diagnosticPost('/admin/sandbox-variant-payment-inspect',{
     store_id:store,intent_id:intent,payment_id:payment
   },variantPaymentButton,variantPaymentStatus);
   if(!response)return;
   variantPaymentStatus.textContent=JSON.stringify(response.data,null,2);
   v135FlowState.textContent=response.data?.ok?
     '新版 Plan 付款证据检查通过；仍需客户身份、Webhook 和订单幂等核验，不能自动建单。':
     '新版 Plan 付款只读核对未通过；不得重复支付或创建订单。';
 });
 const dynamicReceiptButton=document.createElement('button');
 dynamicReceiptButton.type='button';
 dynamicReceiptButton.id='v120dynamicReceipt';
 dynamicReceiptButton.textContent='核验 Whop 动态付款与 Shopify 订单意图';
 const dynamicReceiptStatus=document.createElement('div');
 dynamicReceiptStatus.setAttribute('role','status');
 dynamicReceiptStatus.style.cssText='padding:10px 0;white-space:pre-wrap;overflow-wrap:anywhere';
 checkPanel.append(dynamicReceiptButton,dynamicReceiptStatus);
 dynamicReceiptButton.addEventListener('click',async()=>{
   const id=$('v118intent').value.trim();
   const store=$('v100store')?.value;
   const payment=$('v100payment')?.value.trim();
   if(!store||!/^ci_[a-f0-9]{56}$/.test(id)||
      !/^pay_[A-Za-z0-9]{1,100}$/.test(payment)){
     dynamicReceiptStatus.textContent='请填写完整的 ci_ 意图 ID 和上方的 pay_ Sandbox 支付 ID。';
     return;
   }
   const r=await diagnosticPost('/admin/sandbox-dynamic-receipt-verify',{
     store_id:store,intent_id:id,payment_id:payment
   },dynamicReceiptButton,dynamicReceiptStatus);
   if(!r)return;
   dynamicReceiptStatus.textContent=r.response.ok&&r.data.ok?
     'Sandbox 动态付款已核验：'+payment+'；$'+(r.data.amount_cents/100).toFixed(2)+
       ' USD。此操作没有创建 Shopify 订单。':
     '动态付款核验失败 HTTP '+r.response.status+': '+
       String(r.data.reason||r.data.error||'未知错误');
   v135FlowState.textContent=r.response.ok&&r.data.ok?
     '步骤 6：Whop Sandbox 付款回执与 Shopify 意图核验通过；自动生成 Shopify 订单功能仍关闭。':
     '步骤 6 核验未通过：保留 pay_ ID 并排查，不要重复扣款。';
   v114Toast(dynamicReceiptStatus.textContent,
     r.response.ok&&r.data.ok?'success':'warning');
 });

 // Contextual ID guide and compact action rows. Never request secrets in the UI.
 if(professional){
   const hint=(target,title,description)=>{
     if(!target)return;
     const d=document.createElement('details');
     d.className='v125-help';
     const summary=document.createElement('summary');
     summary.textContent=title;
     const p=document.createElement('p');
     p.textContent=description;
     d.append(summary,p);
     target.after(d);
   };
   hint($('v100payment'),'在哪里找 pay_ Sandbox 支付 ID？',
     'Whop Sandbox → Bright Loom → Payments → 已完成的付款详情 → Payment ID。示例格式：pay_后跟字母数字。它不是 Shopify 订单号；请勿填写正式环境的支付记录。');
   hint($('v118intent'),'在哪里找 ci_ Checkout Intent ID？',
     '从 Shopify 店铺购物车进入我们自定义 Checkout，填写配送资料并完成自动报价后，点击 Verify Shopify checkout intent (no payment)。页面会显示 Shopify checkout intent saved: ci_...，复制整段。旧意图如果因 Whop 创建失败进入 checkout_preparing，必须先核对状态，不能重复创建。');
   hint($('v134inspectLocked'),'什么时候使用锁定配置核查？',
     '当 Whop 返回 HTTP 403 或网络不确定时，原 ci_ 进入 checkout_preparing 安全锁定。点击此按钮只读取 Shopify 记录和 Whop Sandbox 配置清单，不扣款、不重新创建，也不自动解锁。');
   hint($('v119sandboxCreate'),'动态 Checkout 的 ch_ 和 plan_ 从哪里来？',
     '先使用上面的 ci_ 预检，再创建 Whop Sandbox 动态收银配置。成功返回 checkout_id（ch_...）和 variant_id（plan_...）；这两个 ID 由服务器保存，通常不需要手工填写，也不应使用固定 $1 测试 Plan 冒充 Shopify 购物车付款。');
   hint($('v118scope'),'Shopify 店铺权限从哪里看？',
     'Shopify Dev Dashboard → 当前 App → Versions → Active 版本查看声明的 scopes。实际授权使用本按钮核验；缺失时从 Shopify Admin → Settings → Apps → Open app 批准 Update data access。');
   const paymentActions=document.createElement('div');
   paymentActions.className='v125-sandbox-actions';
   $('v100confirm').before(paymentActions);
   for(const id of ['v100confirm','v100preview','v100create'])
     paymentActions.append($(id));
   const checkActions=document.createElement('div');
   checkActions.className='v125-sandbox-actions';
   $('v118check').before(checkActions);
   checkActions.append($('v118check'));
   const sandboxActions=document.createElement('div');
   sandboxActions.className='v125-sandbox-actions';
   sandboxCreateButton.before(sandboxActions);
   sandboxActions.append(sandboxCreateButton);
   const receiptActions=document.createElement('div');
   receiptActions.className='v125-sandbox-actions';
   dynamicReceiptButton.before(receiptActions);
   receiptActions.append(variantPaymentButton,dynamicReceiptButton);
 }
 const storePick=$('v100store'),paymentInput=$('v100payment'),
   createBtn=$('v100create'),resultBox=$('v100result');
 let allowedPayment='';
 const revoke=()=>{allowedPayment='';createBtn.disabled=true;};
 paymentInput.addEventListener('input',revoke);
 storePick.addEventListener('change',revoke);
 async function loadSandboxStores(snapshot=null){
   if($('accounts').hidden)return;
   revoke();
   storePick.replaceChildren();
   try{
     const res=Array.isArray(snapshot?.stores)?null:await fetch('/admin/config',{
       headers:{Authorization:'Bearer '+getToken()},cache:'no-store'});
     if(res&&!res.ok)throw Error();
     const data=res?await res.json():snapshot;
     const sandbox=new Set((data.whops||[]).filter(w=>w.sandbox===true).map(w=>w.id));
     for(const s of data.stores||[]){
       if(s.enabled!==true || !sandbox.has(s.whop_profile))continue;
       const opt=document.createElement('option');
       opt.value=s.id;opt.textContent=(s.name||s.id)+' · '+s.domain;
       storePick.append(opt);
     }
     resultBox.textContent=storePick.options.length?
       '请选择已在 Sandbox 中完成的付款。不会进行真实扣款。':
       '没有启用 Sandbox 的 Whop 关联店铺；请先在密钥管理中配置 Sandbox 账户。';
   }catch{resultBox.textContent='读取测试店铺失败，请登录后台';}
 }
 async function importRequest(action,confirmation){
   const payment=paymentInput.value.trim();
   if(!storePick.value||!/^pay_[A-Za-z0-9]{1,100}$/.test(payment))
     throw Error('请选择 Sandbox 店铺并输入有效 pay_ 支付 ID');
   const resp=await fetch('/admin/external-import',{
     method:'POST',headers:{Authorization:'Bearer '+getToken(),
       'Content-Type':'application/json'},
     body:JSON.stringify({id:storePick.value,payment_id:payment,
       action,confirm:confirmation||null})
   });
   return {http_status:resp.status,...await resp.json()};
 }
 $('v100confirm').addEventListener('click',async()=>{
   revoke();resultBox.textContent='正在向 Whop Sandbox 独立核验付款…';
   const btn=$('v100confirm');btn.disabled=true;
   try {
     const payment=paymentInput.value.trim();
     if(!storePick.value||!/^pay_[A-Za-z0-9]{1,100}$/.test(payment))
       throw Error('请选择 Sandbox 店铺并填写有效的 pay_ 支付 ID');
     const resp=await fetch('/admin/sandbox-payment-check',{
       method:'POST',cache:'no-store',
       headers:{Authorization:'Bearer '+getToken(),'Content-Type':'application/json'},
       body:JSON.stringify({id:storePick.value,payment_id:payment})
     });
     const data=await resp.json();
     if(resp.ok&&data.verified===true){
       resultBox.textContent='Whop Sandbox 付款已独立验证成功：'+payment+
         '\n支付金额：'+(data.charged_amount||'未返回')+' '+(data.currency||'')+
         '\n此付款未支付 Shopify 购物车，也没有创建 Shopify 订单。'+
         '\n要继续测试自动建单，需使用最终金额匹配且具备商品、地址、运费及税费信息的结账付款。';
       v114Toast('Whop Sandbox 付款验证成功；Shopify 订单尚未创建','success');
     } else {
       resultBox.textContent='付款无法独立验证：'+(data.reason||data.error||resp.status);
       v114Toast('Whop 付款验证未通过：'+(data.reason||data.error||resp.status),'error');
     }
   }catch(e){
     resultBox.textContent='验证未完成：'+(e.message||'网络错误');
     v114Toast(resultBox.textContent,'warning');
   }finally{btn.disabled=false;}
 });
 $('v100preview').addEventListener('click',async()=>{
   revoke();resultBox.textContent='正在核实 Sandbox 付款与 Shopify 建单条件…';
   try{
     const data=await importRequest('preview');
     if(data.http_status===200 && data.sandbox_payment===true &&
       data.shopify_test_order===true && data.order_import_ready===true &&
       Array.isArray(data.blockers)&&data.blockers.length===0){
       allowedPayment=paymentInput.value.trim();
       createBtn.disabled=false;
       resultBox.textContent='核对通过：可创建 Shopify TEST 订单。请确保付款金额、商品、地址与订单预览一致。';
     }else if(data.reason==='SEPARATE_SANDBOX_TEST_NOT_SHOPIFY_CART'){
       resultBox.textContent='✓ Whop 独立 Sandbox 付款已验证：'+data.payment_id+
         '\n金额：$1.00 USD；用途：测试 Whop 嵌入收银组件。'+
         '\n这笔付款没有支付 Shopify 购物车，不能据此创建已付款 Shopify 订单。'+
         '\n下一步：按 Shopify 最终金额生成专属 Whop Checkout，并绑定商品、地址、运费、税费及支付 ID。';
     }else{
       resultBox.textContent='测试订单暂不可创建：'+
         JSON.stringify({reason:data.error||data.blockers||'条件未满足',
         sandbox:data.sandbox_payment,ready:data.order_import_ready});
     }
   }catch(e){resultBox.textContent=e.message||'检查失败';}
 });
 createBtn.addEventListener('click',async()=>{
   const id=paymentInput.value.trim();
   if(!allowedPayment||id!==allowedPayment)return;
   if(!confirm('确认使用 Whop Sandbox 支付 '+id+' 创建一笔 Shopify TEST 订单？'))return;
   createBtn.disabled=true;
   resultBox.textContent='正在提交一次 Shopify TEST 订单，请勿重复点击…';
   try{
     const data=await importRequest('create',id);
     v114Toast(data.http_status>=200&&data.http_status<300&&data.order_created===true&&!!data.order_id?
       'Shopify TEST 订单创建成功：'+data.order_id:
       '测试订单未创建：'+(data.error||JSON.stringify(data.blockers||'请查看详细结果')),
       data.order_created===true&&!!data.order_id?'success':data.manual_reconciliation_required?'warning':'error');
     resultBox.textContent=JSON.stringify({
       created:data.order_created===true,
       order_id:data.order_id||null,
       lock_finalized:data.lock_finalized===true,
       manual_reconciliation_required:data.manual_reconciliation_required===true,
       error:data.error||null,http_status:data.http_status
     },null,2);
   }catch{
     resultBox.textContent='状态不确定：请到 Shopify 后台核对订单，切勿重复提交。';
     v114Toast(resultBox.textContent,'warning');
   }finally{allowedPayment='';}
 });
 if(loginSection)new MutationObserver(()=>{
   if(!$('accounts').hidden)loadSandboxStores();
   else {revoke();storePick.replaceChildren();resultBox.textContent='';}
 }).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
 if(!$('accounts').hidden)loadSandboxStores();
 // Three task-specific tabs reuse the existing authorized API and saved records.
 const credentialWorkspace=document.createElement('div');
 credentialWorkspace.id='v109credentialWorkspace';
 credentialWorkspace.style.cssText='padding:12px;margin:12px 0;border:1px solid #dce3ed;background:#fff;border-radius:12px';
 const credentialNav=document.createElement('div');
 credentialNav.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px';
 const tabViews={
   accounts:accountsPanel,
   keys:container,
   binding:associations
 };
 const tabTitles={
   accounts:'账户管理 · 创建/删除',
   keys:'密钥与备注 · 更新',
   binding:'店铺与 Whop · 关联'
 };
 const tabButtons={};
 function openCredentialTab(name) {
   for(const [key,panel] of Object.entries(tabViews)){
     panel.style.display=key===name?'block':'none';
     tabButtons[key].setAttribute('aria-selected',key===name?'true':'false');
     tabButtons[key].style.background=key===name?'#174b78':'#fff';
     tabButtons[key].style.color=key===name?'#fff':'#26364a';
   }
   credentialWorkspace.dataset.activeTab=name;
 }
 for(const [key,title] of Object.entries(tabTitles)){
   const button=document.createElement('button');
   button.type='button';button.textContent=title;
   button.setAttribute('role','tab');
   button.style.cssText='padding:10px 12px;border:1px solid #ced9e6;border-radius:8px';
   button.addEventListener('click',()=>openCredentialTab(key));
   credentialNav.append(button);tabButtons[key]=button;
 }
 credentialNav.setAttribute('role','tablist');
 $('accounts').insertBefore(credentialWorkspace,associations);
 credentialWorkspace.append(credentialNav,accountsPanel,container,associations);
 openCredentialTab('accounts');

 // v130 professional workspace: organize EVERY inherited diagnostic, not only
 // the Sandbox screenshot area. Moving existing nodes preserves event listeners.
 if(professional){
   const root=$('accounts');
   const makeSection=(id,title)=>{
     const section=document.createElement('section');
     section.id=id;section.className='v130-section';
     const heading=document.createElement('h2');
     heading.textContent=title;section.append(heading);
     return section;
   };
   const overview=makeSection('v130-overview','账户与连接概览');
   const metrics=document.createElement('div');
   metrics.className='v130-overview-grid';
   const metric=(title,node)=>{
     const card=document.createElement('div');
     card.className='v130-metric';
     const heading=document.createElement('strong');
     heading.textContent=title;card.append(heading);
     if(node)card.append(node);
     metrics.append(card);
   };
   metric('店铺 / Whop 账户 / 关联数量',$('summary'));
   metric('快速健康检查',null);
   metric('当前配置关系',null);
   // Preserve original batch handler and output IDs.
   const cards=metrics.children;
   cards[1].append($('batch'),$('batchOut'));
   cards[2].append($('links'));
   overview.append(metrics);
   const accountsHeading=root.querySelector(':scope > h2');
   if(accountsHeading)accountsHeading.hidden=true;
   root.prepend(overview);

   // Account connection tests remain available in a dedicated collapsible area.
   const connections=makeSection('v130-connections','店铺与 Whop 连接测试');
   const connectionInfo=document.createElement('p');
   connectionInfo.textContent='逐个测试配置中的 Shopify 店铺和 Whop 账户；仅执行连接诊断。';
   connections.append(connectionInfo);
   // The legacy renderer still owns each account's actions and callbacks.
   // Filter its rows using a separate selector (no hard-coded store or Whop IDs).
   for(const [id,label] of [
     ['stores','Shopify 店铺连接'],['whops','Whop 收款账户连接']]){
     const section=document.createElement('section');
     section.className='v132-connection-picker';
     const heading=document.createElement('h3');
     heading.textContent=label;
     const choose=document.createElement('label');
     choose.textContent=id==='stores'?'选择 Shopify 店铺':'选择 Whop 收款账户';
     const select=document.createElement('select');
     select.setAttribute('aria-label',choose.textContent);
     select.id=id==='stores'?'v132shopSelect':'v132whopSelect';
     choose.append(select);
     const rows=$(id);
     rows.classList.add('v132-connection-results');
     const empty=document.createElement('p');
     empty.className='v132-empty';
     empty.textContent='正在加载账户列表…';
     section.append(heading,choose,empty,rows);
     connections.append(section);
     let selected='';
     const sync=()=>{
       const entries=[...rows.children].filter(el=>el.tagName==='ARTICLE');
       const ids=entries.map(el=>
         String(el.querySelector('p')?.textContent||'').split(' | ')[0].trim());
       if(!ids.includes(selected))selected=ids[0]||'';
       select.replaceChildren();
       if(!ids.length){
         const option=document.createElement('option');
         option.textContent='暂无已配置账户';option.value='';
         select.append(option);
       }else{
         for(let i=0;i<entries.length;i++){
           const option=document.createElement('option');
           option.value=ids[i];
           const title=entries[i].querySelector('p')?.textContent||ids[i];
           option.textContent=title.replace(/\s*\|\s*(启用|停用)\s*$/,'');
           select.append(option);
         }
       }
       select.value=selected;
       rows.style.display=entries.length?'block':'none';
       empty.hidden=entries.length>0;
       if(!entries.length)empty.textContent='没有可供检测的账户，请先添加或启用账户。';
       entries.forEach((el,i)=>{
         el.hidden=ids[i]!==selected;
         el.style.display=ids[i]===selected?'':'none';
       });
     };
     select.addEventListener('change',()=>{
       selected=select.value;
       sync();
     });
     // Original render(items, kind) calls replaceChildren() on refresh.
     // Only child-list changes are observed to avoid loops on row visibility.
     new MutationObserver(sync).observe(rows,{childList:true});
     sync();
   }
   overview.after(connections);

   // Existing configuration templates and installation notes were far below
   // the diagnostics; give them their own collapsible utilities section.
   const auxiliary=makeSection('v130-aux-tools','模板、安装指引与配置工具');
   const oldTools=[...root.children].find(el=>el.tagName==='SECTION' &&
     el!==overview&&el!==connections&&el!==lab&&
     el!==$('v109credentialWorkspace')&&
     el.querySelector('#shopTemplate')!==null);
   if(oldTools){
     const d=document.createElement('details');
     const label=document.createElement('summary');
     label.textContent='展开 Shopify / Whop 配置模板及安装说明';
     d.append(label,oldTools);auxiliary.append(d);
   }
   // Legacy bottom-of-page update instructions stay visible in this section.
   const notes=[...root.children].filter(el=>el.tagName==='P'&&
     el.querySelector('small')&&el.textContent.includes('新增或修改账户'));
   notes.forEach(el=>auxiliary.append(el));
   connections.after(auxiliary);

   // Whop Plan diagnosis is relevant to Sandbox tests, not a field editor.
   const plan=makeSection('v130-whop-plan','Whop 产品与 Plan 诊断');
   whopSection.id='v130-whop-plan-card';
   plan.append(whopSection);
   auxiliary.after(plan);

   // Keep the existing three-tab credential editor fully functional.
   credentialWorkspace.classList.add('v130-section');
   const credentialHeading=document.createElement('h2');
   credentialHeading.textContent='账户、密钥与店铺绑定管理';
   credentialWorkspace.prepend(credentialHeading);
   // Consistent section order for the entire professional page.
   const oldDiagnostics=root.querySelector('.v125-diagnostic-zone');
   const ordered=[releaseSection,overview,syncSection,connections,oldDiagnostics,lab,plan,
     credentialWorkspace,auxiliary];
   for(const node of ordered)if(node)root.append(node);

   // Give every legacy diagnostic card a proper action row and keep all
   // original input, status, error and JSON elements in the same card.
   root.querySelectorAll('.v125-tool-card').forEach(card=>{
     const actions=[...card.children].filter(el=>
       el.tagName==='BUTTON'&&!el.hidden);
     if(!actions.length)return;
     const toolbar=document.createElement('div');
     toolbar.className='v130-actions';
     actions[0].before(toolbar);
     actions.forEach(el=>toolbar.append(el));
   });
   // Reference examples for fields omitted from the first redesign.
   const help=(target,title,description)=>{
     if(!target||target.nextElementSibling?.classList.contains('v125-help'))return;
     const d=document.createElement('details');d.className='v125-help';
     const summary=document.createElement('summary');
     summary.textContent=title;
     const p=document.createElement('p');
     p.textContent=description;
     d.append(summary,p);target.after(d);
   };
   help($('healthStore'),'如何选择检测店铺？',
     '这里自动读取已授权的 Shopify 店铺。先在精简管理中完成店铺与 Whop 账户关联，再从下拉框选择，不需要手工输入 Shopify Shop ID。');
   help($('v108Id'),'Shopify / Whop 内部账户编号是什么？',
     '这是管理系统自己的标识，例如 store_02、whop_sandbox_02。它不是 Shopify 的 Product / Variant ID，也不是 Whop 的 biz_ 账户 ID。真实官方编号请在对应平台后台复制。');
   help($('v27id'),'如何找到需要更新的账户？',
     '先选账户类型，再从系统已经读取的账户列表选择。修改密钥时不回显旧值；无需将任何密钥发送到聊天或写入公开仓库。');
   help($('v27confirm'),'为什么需要再次选择账户 ID？',
     '从下拉框选择与上方一致的内部账户编号，无需手动输入。两次选择必须一致，防止误更新其他账户。');
   help($('v27whopCheck'),'在哪里核对 Whop 产品和 Plan？',
     '在 Whop Sandbox 管理后台打开对应公司 → Products → 选择产品，检查 Product ID（prod_）、Plan/Variant ID（plan_）和所属企业（biz_）。正式账户和 Sandbox 的 Key 不通用。');

   // Replace earlier sparse shortcuts with complete full-page navigation.
   const nav=$('v125quickNav');
   if(nav){
     nav.replaceChildren();
     for(const [label,id] of [
       ['正式付款开关','productionReleasePanel'],['概览','v130-overview'],['连接检测','v130-connections'],
       ['综合诊断','cartInput'],['Sandbox 结账','v100sandboxLab'],
       ['Production 结账测试','v29paymentSync'],
       ['Whop Plan','v130-whop-plan'],['账户密钥','v109credentialWorkspace'],
       ['后台密码','v28passwordSettings'],['模板与指引','v130-aux-tools']
     ]){
       const b=document.createElement('button');
       b.type='button';b.textContent=label;b.dataset.managerTarget=id;
       b.addEventListener('click',()=>{
         const target=$(id);
         if(!target)return;
         const parent=target.closest('details');
         if(parent)parent.open=true;
         target.scrollIntoView({behavior:'smooth',block:'start'});
         if(id==='v29paymentSync'&&!$('accounts').hidden)$('v29checkSync')?.click();
       });
       nav.append(b);
     }
   }
 }


 // UI-only workspace navigation. All targets are existing live nodes; no
 // controls are cloned, removed or replaced and no API requests are added.
 const sidebar=document.createElement('aside');sidebar.id='managerUiSidebar';
 sidebar.setAttribute('aria-label','管理中心导航');
 const glyphs={
  home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M9 21v-7h6v7"/>',
  store:'<path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10c0 4 5 4 6 0 1 4 5 4 6 0 1 4 6 4 6 0M9 20v-6h6v6"/>',
  whop:'<path d="m3 8 4 4 4-4m-4 8 8-8 4-4M13 16l8-8"/>',
  link:'<path d="M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2M14 11a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2"/>',
  key:'<circle cx="8" cy="15" r="5"/><path d="m12 11 8-8 2 2-3 3 2 2-3 3-2-2"/>',
  card:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h4"/>',
  settings:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="white"/><circle cx="16" cy="12" r="2" fill="white"/><circle cx="10" cy="18" r="2" fill="white"/>',
  guide:'<path d="M4 3h13a3 3 0 0 1 3 3v15H6a2 2 0 0 1-2-2zM4 17h16M8 7h8M8 11h6"/>'
 };
 const glyph=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyphs[name]+'</svg>';
 const brand=document.createElement('div');brand.className='manager-ui-brand';
 brand.innerHTML='<span class="manager-ui-mark">'+glyph('link')+'</span><div><strong>Shopify × Whop</strong><small>管理中心 / Manager</small></div>';
 sidebar.append(brand);
 const menu=document.createElement('nav');menu.className='manager-ui-nav';menu.setAttribute('aria-label','账户与设置');
 const caption=(parent,value)=>{const el=document.createElement('div');el.className='manager-ui-caption';el.textContent=value;parent.append(el);};
 caption(menu,'工作空间');
 const activate=button=>{
   sidebar.querySelectorAll('[aria-current="location"]').forEach(el=>el.removeAttribute('aria-current'));
   button.setAttribute('aria-current','location');
 };
 const root=$('accounts');
 const pageTitle=document.createElement('div');pageTitle.id='managerUiPageTitle';
 const pageWords=document.createElement('div'),pageHeading=document.createElement('h1'),pageHint=document.createElement('p');
 pageWords.append(pageHeading,pageHint);
 const viewAll=document.createElement('button');viewAll.type='button';viewAll.className='manager-ui-view-all';viewAll.textContent='查看全部功能';
 pageTitle.append(pageWords,viewAll);root.before(pageTitle);
 const descriptions={
   'v130-overview':['工作台概览','查看当前账户、关联关系和正式付款配置。'],
   'v110Shopify':['Shopify 店铺管理','新增、查看和维护现有 Shopify 店铺。'],
   'v110Whop':['Whop 收款账户','管理正式与 Sandbox 账户，查看现有配置。'],
   'v110Associations':['店铺关联','维护店铺与 Whop 账户的对应关系。'],
   'v27secrets':['密钥与备注','沿用原有安全编辑流程，不回显旧密钥。'],
   'v28associations':['关联设置','查看并编辑已有店铺绑定。'],
   'v109credentialWorkspace':['账户管理','使用现有新增、密钥和关联表单。'],
   'productionReleasePanel':['正式付款开关','管理商户正式发布配置及只读权限诊断。'],
   'v29paymentSync':['付款与订单同步','查看实际配置状态、只读预检及原有模拟工具。'],
   'v130-connections':['连接检测','按店铺与 Whop 账户检查连接。'],
   'cartInput':['综合诊断','全部原有综合检测、商品、订单与支付诊断。'],
   'v100sandboxLab':['Sandbox 测试','保留测试付款与建单的完整流程。'],
   'v130-whop-plan':['Whop 产品与 Plan','查询与核对原有产品和计划配置。'],
   'v28passwordSettings':['后台密码','管理原有登录密码设置。'],
   'v130-aux-tools':['安装与配置指引','原有模板、安装说明及配置工具。'],
   'themeCompatibilityPanel':['Shopify 主题兼容','检查店铺发布主题与结账相关配置。'],
   'all':['全部功能','完整的原有工作台，所有模块仍可按顺序查看。']
 };
 const selectWorkspace=id=>{
   if(!professional)return;
   const target=id==='all'?null:$(id);
   let section=target;
   while(section&&section.parentElement!==root)section=section.parentElement;
   const isHome=id==='v130-overview';
   const isAll=id==='all'||!section;
   for(const child of root.children){
     const visible=isAll||child===section||(isHome&&child===releaseSection);
     if(visible)delete child.dataset.managerUiOff;
     else child.dataset.managerUiOff='true';
   }
   const column={v110Shopify:'shopify',v110Whop:'whop',v110Associations:'binding'}[id]||'all';
   $('v110columns').dataset.managerUiColumn=column;
   const [title,hint]=descriptions[id]||descriptions.all;
   pageHeading.textContent=title;pageHint.textContent=hint;
   pageTitle.dataset.managerView=id;
   viewAll.hidden=isAll;
 };
 const goTo=(id,tab)=>{
   if($('accounts').hidden)return;
   if(tab)openCredentialTab(tab);
   selectWorkspace(id);
   if(professional){window.scrollTo({top:0,behavior:'instant'});return;}
   const target=$(id);
   if(!target)return;
   const details=target.closest('details');if(details)details.open=true;
   target.scrollIntoView({behavior:'smooth',block:'start'});
 };
 const navItem=(label,icon,id,tab)=>{
   const button=document.createElement('button');button.type='button';button.className='manager-ui-link';
   button.dataset.managerTarget=id;button.innerHTML=glyph(icon);
   const title=document.createElement('span');title.textContent=label;button.append(title);
   button.addEventListener('click',()=>{activate(button);goTo(id,tab);});
   menu.append(button);return button;
 };
 const first=navItem('首页 / 概览','home',professional?'v130-overview':'productionReleasePanel');
 navItem('店铺管理 / Stores','store','v110Shopify','accounts');
 navItem('Whop 配置 / Profiles','whop','v110Whop','accounts');
 navItem('店铺关联','link','v110Associations','accounts');
 navItem('密钥与备注','key','v27secrets','keys');
 navItem('关联设置','settings','v28associations','binding');
 navItem('正式付款开关','card','productionReleasePanel');
 if(professional){navItem('安装与配置指引','guide','v130-aux-tools');navItem('主题兼容检测','settings','themeCompatibilityPanel');}
 sidebar.append(menu);
 const existingQuick=$('v125quickNav');
 if(existingQuick){
   caption(sidebar,'专业调试');
   sidebar.append(existingQuick);
   const duplicates=new Set(['productionReleasePanel','v130-overview','v109credentialWorkspace','v130-aux-tools']);
   const quickIcons={ 'v130-connections':'link',cartInput:'settings',v100sandboxLab:'card',v29paymentSync:'card','v130-whop-plan':'whop',v28passwordSettings:'key' };
   for(const button of existingQuick.querySelectorAll('button')){
     const id=button.dataset.managerTarget;
     if(duplicates.has(id))button.classList.add('manager-ui-duplicate');
     else if(quickIcons[id])button.insertAdjacentHTML('afterbegin',glyph(quickIcons[id]));
   }
   // Capture selects the view before the original read-only navigation handler.
   existingQuick.addEventListener('click',event=>{
     const button=event.target.closest('button');if(!button||$('accounts').hidden)return;
     activate(button);selectWorkspace(button.dataset.managerTarget);
   },true);
 }
 const footer=document.createElement('div');footer.className='manager-ui-footer';footer.textContent=professional?'专业调试 · 完整功能与 JSON 结果':'精简管理 · 账户与关联设置';sidebar.append(footer);
 main.before(sidebar);activate(first);
 const sidebarToggle=document.createElement('button');sidebarToggle.type='button';sidebarToggle.id='managerUiSidebarToggle';sidebarToggle.setAttribute('aria-controls','managerUiSidebar');
 const sidebarPreference='manager_sidebar_collapsed_v1';
 let sidebarCollapsed=false;try{sidebarCollapsed=localStorage.getItem(sidebarPreference)==='true';}catch{}
 const applySidebar=()=>{document.body.dataset.managerSidebarCollapsed=String(sidebarCollapsed);sidebarToggle.setAttribute('aria-expanded',String(!sidebarCollapsed));sidebarToggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></svg>'+ (sidebarCollapsed?'展开侧边栏':'隐藏侧边栏');};
 sidebarToggle.addEventListener('click',()=>{sidebarCollapsed=!sidebarCollapsed;applySidebar();try{localStorage.setItem(sidebarPreference,String(sidebarCollapsed));}catch{}});
 const restoreSidebar=document.createElement('button');restoreSidebar.type='button';restoreSidebar.id='managerUiSidebarRestore';restoreSidebar.textContent='展开导航栏';restoreSidebar.setAttribute('aria-controls','managerUiSidebar');
 restoreSidebar.addEventListener('click',()=>{sidebarCollapsed=false;applySidebar();try{localStorage.setItem(sidebarPreference,'false');}catch{}sidebarToggle.focus();});
 sidebarToggle.addEventListener('click',()=>{if(sidebarCollapsed)restoreSidebar.focus();});
 brand.after(sidebarToggle);main.before(restoreSidebar);applySidebar();
 if(professional){
   const allNav=navItem('全部功能','guide','all');
   viewAll.addEventListener('click',()=>{activate(allNav);selectWorkspace('all');window.scrollTo({top:0,behavior:'instant'});});
   // Restore overview on login/logout transitions without modifying auth.
   const resetWorkspace=()=>{
     activate(first);selectWorkspace('v130-overview');
     if(!$('accounts').hidden)window.scrollTo({top:0,behavior:'instant'});
   };
   new MutationObserver(resetWorkspace).observe(root,{attributes:true,attributeFilter:['hidden']});
   resetWorkspace();
 }

 // Visually distinct account column headers and direct shortcuts to the
 // original shared add form. Do not discard a partially entered draft.
 const addDetails=accountsPanel.querySelector('details:has(#v108Kind)');
 for(const [id,kind,icon,label] of [['v110Shopify','shopify','store','+ 添加店铺'],['v110Whop','whop','whop','+ 添加 Whop'],['v110Associations',null,'link',null]]){
   const col=$(id)?.closest('.v110column'),heading=col?.querySelector('h3');
   if(!col||!heading)continue;
   const toolbar=document.createElement('div');toolbar.className='manager-ui-column-head';
   heading.before(toolbar);toolbar.append(heading);heading.insertAdjacentHTML('afterbegin',glyph(icon));
   if(!kind||!addDetails)continue;
   const button=document.createElement('button');button.type='button';button.className='manager-ui-add';button.textContent=label;
   button.addEventListener('click',()=>{
     if($('accounts').hidden)return;
     addDetails.open=true;
     const select=$('v108Kind');
     if(select.value!==kind){
       const draft=[...addDetails.querySelectorAll('input:not([type="hidden"])')].some(el=>String(el.value||'').trim());
       if(!draft||window.confirm('切换账户类型会清除当前类型的未保存字段。是否继续？')){
         select.value=kind;select.dispatchEvent(new Event('change'));
       }
     }
     addDetails.scrollIntoView({behavior:'smooth',block:'start'});
     addDetails.querySelector('#v108Inputs input[data-field="'+(select.value==='whop'?'api_key':'domain')+'"]')?.focus({preventScroll:true});
   });
   toolbar.append(button);
 }

 // Shared copy controls, installed after layout construction in both modes.
 const copyRoot=$('accounts');
 const copySelector='pre,textarea,[role="status"][style*="pre-wrap"]';
 const copyStates=new WeakMap();
 const copyText=el=>el.tagName==='TEXTAREA'?el.value:el.textContent;
 const isSensitive=el=>el.matches('[data-sensitive],[data-no-copy],[autocomplete="current-password"],[autocomplete="new-password"]')||
   !!el.closest('[data-sensitive],[data-no-copy]')||
   (el.tagName==='TEXTAREA'&&/secret|password|api.?key|token|credential/i.test([el.id,el.name,el.getAttribute('aria-label')].join(' ')));
 async function writeCopy(text){
   if(navigator.clipboard?.writeText){
     try{await navigator.clipboard.writeText(text);return;}catch{}
   }
   const active=document.activeElement;
   const temp=document.createElement('textarea');temp.value=text;
   temp.setAttribute('readonly','');temp.setAttribute('data-no-copy','');
   temp.style.cssText='position:fixed;left:-9999px;top:0;opacity:0';
   document.body.append(temp);
   try{temp.select();if(!document.execCommand('copy'))throw Error('copy_failed');}
   finally{temp.remove();active?.focus();}
 }
 function installCopy(el){
   if(isSensitive(el))return;
   const state=copyStates.get(el);
   if(state){state.sync();return;}
   const isEditor=el.tagName==='TEXTAREA',isPre=el.tagName==='PRE';
   if(!isEditor&&!isPre&&el.children.length)return;
   const box=document.createElement('div');box.className='v136-copy-box';
   const actions=document.createElement('div');actions.className='v136-copy-actions';
   const copy=document.createElement('button');copy.type='button';copy.textContent='复制';
   copy.setAttribute('aria-label',isEditor?'复制文本内容':'复制完整结果');
   let timer;
   copy.addEventListener('click',async event=>{
     event.preventDefault();event.stopPropagation();
     clearTimeout(timer);
     const value=copyText(el);
     if(!value.trim())copy.textContent='暂无内容';
     else try{await writeCopy(value);copy.textContent='已复制 ✓';}
     catch{copy.textContent='复制失败';}
     timer=setTimeout(()=>{copy.textContent='复制';},1800);
   });
   actions.append(copy);
   if(isPre){
     const expand=document.createElement('button');expand.type='button';expand.textContent='展开';
     let expanded=false;const originalHeight=el.style.maxHeight;
     expand.addEventListener('click',event=>{
       event.preventDefault();event.stopPropagation();expanded=!expanded;
       el.style.maxHeight=expanded?'none':originalHeight;
       expand.textContent=expanded?'收起':'展开';
       expand.setAttribute('aria-expanded',String(expanded));
     });
     expand.setAttribute('aria-expanded','false');actions.append(expand);
   }
   el.before(box);box.append(el,actions);el.dataset.v136Copy='true';
   if(!isEditor&&!isPre)el.dataset.v136MultilineStatus='true';
   const sync=()=>{
     const hide=el.hidden||(!isEditor&&!copyText(el).trim());
     if(box.hidden!==hide)box.hidden=hide;
   };
   copyStates.set(el,{sync});sync();
   if(isEditor)el.addEventListener('input',sync);
 }
 let copyScanScheduled=false;
 function scanCopy(){
   copyScanScheduled=false;
   copyRoot.querySelectorAll(copySelector).forEach(installCopy);
 }
 const copyObserver=new MutationObserver(()=>{
   if(copyScanScheduled)return;copyScanScheduled=true;
   requestAnimationFrame(scanCopy);
 });
 copyObserver.observe(copyRoot,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden']});
 scanCopy();
 // Open the field editor directly when clicking a note-update button.
 accountsPanel.addEventListener('click',event=>{
   if(event.target?.textContent==='修改备注')openCredentialTab('keys');
 });
})();
</script>`;
export function enhanceAdminHtml(html) {
  // Callbacks avoid JS String.replace interpreting $&, $' and $$ in embedded scripts.
  return html.replace('</head>',()=>EXTRA_CSS+'</head>')
    .replace('</body>',()=>EXTRA_JS+'</body>');
}
