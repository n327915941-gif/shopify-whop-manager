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
body[data-v27-mode="simple"] #accounts > section:not(#v109credentialWorkspace),
body[data-v27-mode="simple"] #accounts > h2,
body[data-v27-mode="simple"] #accounts > p,
body[data-v27-mode="simple"] #accounts > #summary,
body[data-v27-mode="simple"] #accounts > #links,
body[data-v27-mode="simple"] #accounts > #batch,
body[data-v27-mode="simple"] #accounts > #batchOut,
body[data-v27-mode="simple"] #accounts > #visualResults,
body[data-v27-mode="simple"] #accounts > #stores,
body[data-v27-mode="simple"] #accounts > #whops{display:none!important}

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
     ['账户管理','v108AccountRegistry']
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
   '<div class="v27row"><label>确认账户 ID<input id="v27confirm" placeholder="再次输入账户 ID" autocomplete="off" spellcheck="false"></label>'+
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
 function setupFields(){
   const field=$('v27field');
   field.replaceChildren();
   for(const key of keys[$('v27kind').value]){
     const option=document.createElement('option');
     option.value=key;option.textContent=key;
     field.append(option);
   }
   field.value=$('v27kind').value==='shopify'?'whop_embed_test_enabled':'name';
   changeField();
 }
 function changeField(){
   const key=$('v27field').value;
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
 // Safe, authenticated credential metadata. Never prefill secret values.
 const registry=document.createElement('div');
 registry.id='v101credentialRegistry';
 registry.style.cssText='padding:12px;border:1px solid #dce3ed;border-radius:10px;margin:12px 0;background:#f8fafc';
 registry.innerHTML='<h3>现有账户与密钥识别</h3>'+
   '<p>选择账户查看各字段的保存状态。密钥只显示「已配置」与辨识码；不会返回原值、末尾字符或复制密钥。</p>'+
   '<label>已配置账户 <select id="v101account"></select></label> '+
   '<button type="button" id="v101reload">刷新已保存配置</button>'+
   '<div id="v101status" role="status">登录后读取配置</div>'+
   '<div id="v101fields" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;margin-top:10px"></div>';
 container.insertBefore(registry,container.firstElementChild?.nextSibling||null);
 let inventory=null;
 const accountSelect=$('v101account'),fieldOutput=$('v101fields'),
   registryStatus=$('v101status');
 function displayInventory(){
   fieldOutput.replaceChildren();
   const kind=$('v27kind').value;
   const entries=kind==='shopify'?inventory?.stores:inventory?.whops;
   const chosen=entries?.find(x=>x.id===accountSelect.value);
   if(!chosen){registryStatus.textContent='请选择已配置的账户';return;}
   registryStatus.textContent='账户 '+chosen.id+' · '+(chosen.name||chosen.id)+
     ' · 只显示字段状态，不显示原始密钥';
   $('v27id').value=chosen.id;
   $('v27confirm').value='';
   for(const [field,state] of Object.entries(chosen.fields||{})){
     const row=document.createElement('div');
     row.style.cssText='padding:8px;border:1px solid #e2e8f0;background:white;border-radius:7px';
     const title=document.createElement('strong');title.textContent=field;
     const detail=document.createElement('div');
     detail.style.cssText='font-size:12px;color:#536579;overflow-wrap:anywhere';
     if(state.fingerprint)detail.textContent='已配置 · 识别码 '+state.fingerprint;
     else if(!state.configured)detail.textContent='未配置';
     else if(field==='variant_mapping')detail.textContent=
       '已配置 · '+(state.count||0)+' 项映射';
     else detail.textContent='当前值：'+String(state.value);
     const use=document.createElement('button');
     use.type='button';use.textContent='更新此字段';
     use.style.cssText='margin-top:5px;font-size:12px';
     use.addEventListener('click',()=>{
       $('v27field').value=field;changeField();
       $('v27message').textContent='准备更新 '+chosen.id+' 的 '+field+
         '。已保存密钥不会预填；请在下方输入新值。';
       $('v27keyvalue').focus();
     });
     row.append(title,detail,use);fieldOutput.append(row);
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
 async function refreshCredentialInventory(){
   if($('accounts').hidden)return;
   registryStatus.textContent='正在读取已配置字段…';
   try {
     const res=await fetch('/admin/credentials/inventory',{
       cache:'no-store',headers:{Authorization:'Bearer '+getToken()}});
     if(!res.ok)throw Error('Unauthorized');
     inventory=await res.json();
     updateAccountOptions();
   }catch{
     inventory=null;accountSelect.replaceChildren();fieldOutput.replaceChildren();
     registryStatus.textContent='无法读取密钥状态，请确认管理员已登录';
   }
 }
 $('v27id').addEventListener('change',()=>{
   accountSelect.value=$('v27id').value;
   $('v27confirm').value='';
   displayInventory();
 });
 accountSelect.addEventListener('change',displayInventory);
 $('v27kind').addEventListener('change',updateAccountOptions);
 $('v101reload').addEventListener('click',refreshCredentialInventory);
 if(loginSection)new MutationObserver(()=>{
   if(!$('accounts').hidden)refreshCredentialInventory();
   else{inventory=null;fieldOutput.replaceChildren();accountSelect.replaceChildren();}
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
   const id=$('v27id').value.trim(),confirm=$('v27confirm').value.trim(),key=$('v27field').value;
   let value=$('v27keyvalue').value;
   if(!id||id!==confirm){$('v27message').textContent='两次账户 ID 不一致';v114Toast($('v27message').textContent,'error');return;}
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
   $('v27save').disabled=true;
   $('v27message').textContent='保存中…';
   try{
     const response=await fetch('/admin/credentials/upsert',{
       method:'POST',headers:{Authorization:'Bearer '+getToken(),'Content-Type':'application/json'},
       cache:'no-store',body:JSON.stringify({kind:$('v27kind').value,id,confirm,patch:{[key]:value}})
     });
     const data=await response.json();
     $('v27message').textContent=response.ok&&data.success!==false?'保存请求成功。请重新测试对应店铺连接。':(data.error||'保存失败');
     v114Toast(response.ok&&data.success!==false?'修改保存成功：'+id+' · '+key:'修改保存失败：'+(data.error||'请求失败'),response.ok&&data.success!==false?'success':'error');
     if(response.ok)await refreshCredentialInventory();
   }catch{
     $('v27message').textContent='网络异常，无法确认是否保存，请先在 Cloudflare 后台核查，勿反复提交。';v114Toast($('v27message').textContent,'warning');
   }finally{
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
  '<button type="button" id="v108Reload">刷新所有账户</button>'+
  '<div class="v110columns" id="v110columns" data-layout-version="v113-three-column">'+
  '<section class="v110column"><h3>Shopify 店铺</h3><div id="v110Shopify" class="v110stack"></div></section>'+
  '<section class="v110column"><h3>Whop 账户</h3><div id="v110Whop" class="v110stack"></div></section>'+
  '<section class="v110column"><h3>店铺关联</h3><div id="v110Associations" class="v110stack"></div></section>'+
  '</div>'+
  '<details><summary style="cursor:pointer;font-weight:650">添加 Shopify 店铺或 Whop 收款账户</summary>'+
  '<p>新增账户默认停用；保存后需检查绑定与连接，再单独启用。</p>'+
  '<div class="v27row"><label>账户类型<select id="v108Kind"><option value="whop">Whop</option><option value="shopify">Shopify</option></select></label>'+
  '<label>内部编号<input id="v108Id" placeholder="whop_sandbox_02 / store_02" autocomplete="off"></label></div>'+
  '<div class="v27row"><label>显示名称<input id="v108Name" placeholder="测试账户 / 店铺名称"></label>'+
  '<label>备注（最多160字）<input id="v108Note" maxlength="160" placeholder="用途 / 所属店铺 / 负责人"></label></div>'+
  '<div id="v108Inputs" class="v27row"></div>'+
  '<p><button type="button" id="v108Add" disabled>安全新增（默认停用）</button></p>'+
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
   whop:[['account_id','Whop 官方 Account ID (biz_...)'],['product_id','Product ID (prod_...)'],
     ['api_key','Sandbox / 正式 API Key'],['webhook_secret','Webhook Secret'],
     ['embed_test_plan_id','测试 Plan（可选）']],
   shopify:[['domain','myshopify.com 域名'],['client_id','Shopify Client ID'],
     ['client_secret','Client Secret'],['whop_profile','绑定的 Whop 内部编号']]
 };
 const v135Help={
   id:['内部编号从哪里来？','这是你自己创建的管理编号，不需要在 Shopify 或 Whop 查找。Whop 可用 whop_sandbox_02，Shopify 可用 store_02；同类型不能重复。'],
   account_id:['如何获取 Whop biz_ Account ID？','进入对应环境的 Whop 后台（Sandbox 与正式环境分开）→ 切换正确公司 → Developer / API 设置或公司详情，找到 Company / Account ID（以 biz_ 开头）。必须与创建 API Key 的公司一致。'],
   product_id:['如何获取 Whop Product ID？','Whop 对应环境 → Products → 进入要用于结账的产品 → 查找 Product ID（prod_ 开头）。不要把 Plan ID（plan_）填在这里。'],
   api_key:['Sandbox / 正式 API Key 在哪里创建？','Whop 对应环境 → Developer → API Keys，创建该公司所属的密钥，并授予结账配置和支付查询所需权限。Sandbox 密钥只能用于 Sandbox；密钥只填写在本页面，不要发在聊天或截图中。'],
   webhook_secret:['Webhook Secret 在哪里获取？','Whop 对应环境 → Developer → Webhooks → 创建或打开对应 Endpoint → Signing Secret。不要把 API Key 或 Webhook URL 填入此字段。未配置签名校验前，不启用自动订单同步。'],
   embed_test_plan_id:['测试 Plan ID（可选）从哪里获取？','Whop 对应环境 → Products → 当前产品 → Plans / Variants，复制 plan_ 开头的 ID。这是固定金额的测试 Plan，动态购物车总金额不应直接复用 $1 Plan。'],
   domain:['Shopify 域名从哪里获取？','Shopify 管理后台 → Settings → Domains，复制以 .myshopify.com 结尾的店铺永久域名，不包含 https:// 或 /admin。'],
   client_id:['Shopify Client ID 在哪里获取？','Shopify Dev Dashboard → Apps → 当前 App → Settings / Credentials，复制 Client ID。它不是店铺域名或 App Proxy ID。'],
   client_secret:['Shopify Client Secret 在哪里获取？','Shopify Dev Dashboard → Apps → 当前 App → Settings / Credentials，查看或生成 Client Secret。只在此页面安全填写，切勿提交到 GitHub。'],
   whop_profile:['绑定哪个 Whop 账户？','填写系统内已有 Whop 账户的内部编号，例如 whop_sandbox_01。它不是 biz_ Account ID；请先在账户列表中确认目标 Whop 账户已创建。']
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
 function v108Draw(){
   const root=$('v108Inputs');root.replaceChildren();
   for(const [key,title] of v108Fields[$('v108Kind').value]){
     const label=document.createElement('label');
     label.textContent=title;
     const input=document.createElement('input');
     input.dataset.field=key;
     input.type=/secret|key|client_id/.test(key)?'password':'text';
     input.autocomplete='off';
     label.append(input);root.append(label);
     v135InsertHelp(input,key);
   }
   if($('v108Kind').value==='whop'){
     const label=document.createElement('label');
     label.textContent='运行环境';
     const select=document.createElement('select');
     select.id='v108Environment';
     for(const [value,title] of [['sandbox','Sandbox 测试'],['production','正式账户']]){
       const opt=document.createElement('option');opt.value=value;opt.textContent=title;select.append(opt);
     }
     label.append(select);root.append(label);
     const envNote=document.createElement('p');
     envNote.className='v135-help';envNote.textContent='选择 Sandbox 时，biz_、prod_、plan_、API Key 都必须来自 Whop Sandbox；正式账户使用正式环境的对应凭证。';
     root.append(envNote);
   }
 }
 $('v108Kind').addEventListener('change',v108Draw);v108Draw();
 let v108Writable=false;
 async function v108Load(){
   const output=$('v110Shopify'),whopOutput=$('v110Whop'),linksOutput=$('v110Associations');
   for(const element of [output,whopOutput,linksOutput])element.replaceChildren();
   output.textContent='读取账户中…';
   if($('accounts').hidden)return;
   try{
     const [inventoryRes,statusRes]=await Promise.all([
       fetch('/admin/credentials/inventory',{headers:{Authorization:'Bearer '+getToken()},cache:'no-store'}),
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
           $('v27id').value=entry.id;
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
           const exact='DELETE '+entry.id;
           const typed=prompt('危险操作：此操作会从加密配置删除 '+entry.id+
             '。请输入 '+exact+' 确认：');
           if(typed!==exact){$('v108Feedback').textContent='未确认删除';return;}
           if(!confirm('再次确认永久删除 '+entry.id+'？'))return;
           remove.disabled=true;$('v108Feedback').textContent='提交安全删除中…';
           try{
             const res=await fetch('/admin/credentials/delete',{method:'POST',cache:'no-store',
               headers:{Authorization:'Bearer '+getToken(),'Content-Type':'application/json'},
               body:JSON.stringify({kind,id:entry.id,confirm:entry.id,acknowledge:exact})});
             const result=await res.json();
             $('v108Feedback').textContent=res.ok?'删除已提交到 Cloudflare。请刷新账户清单确认。':
               v111CloudflareError(result);
             v114Toast(res.ok&&result.success!==false?'账户删除成功：'+entry.id:'账户删除失败：'+v111CloudflareError(result),res.ok&&result.success!==false?'success':'error');
             if(res.ok){await v108Load();await refreshCredentialInventory();}
           }catch{$('v108Feedback').textContent='删除结果不确定，请先刷新账户清单，勿重复操作。';v114Toast($('v108Feedback').textContent,'warning');}
           finally{remove.disabled=!v108Writable || val('enabled')!==false || usedByStore;}
         });
         card.append(title,subtitle,button,remove);(kind==='shopify'?output:whopOutput).append(card);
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
       const label=document.createElement('label');label.textContent='切换到 Whop';
       const select=document.createElement('select');
       select.setAttribute('aria-label','为 '+store.id+' 选择 Whop 账户');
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
         save.textContent=needsSync()?'同步当前关联 Plan':'保存关联';
         save.disabled=!v108Writable||!whops.length||(select.value===current&&!needsSync());
       };
       select.addEventListener('change',updateSave);updateSave();
       save.addEventListener('click',async()=>{
         const next=select.value;
         const target=whops.find(w=>w.id===next);
         if(!target||(next===current&&!needsSync()))return;
         const sandbox=target.fields?.sandbox?.value===true;
         if(!confirm((next===current?'确认同步当前店铺关联 Plan？':'确认更换 Whop 关联？')+'\\n'+
           '店铺：'+store.id+'\\n目标 Whop：'+next+
           (sandbox?'（Sandbox）':'（正式）')+
           '\\n将同步目标账户已保存的 Plan ID，仍须通过 Whop API 验证。不会删除旧 Whop 或自动启用订单同步。'))return;
         save.disabled=true;
         notice.textContent='正在提交到 Cloudflare…';
         try{
           const res=await fetch('/admin/credentials/upsert',{
             method:'POST',cache:'no-store',
             headers:{Authorization:'Bearer '+getToken(),'Content-Type':'application/json'},
             body:JSON.stringify({kind:'shopify',id:store.id,confirm:store.id,
               patch:{whop_profile:next}})
           });
           const body=await res.json();
           notice.textContent=res.ok?'关联与目标账户 Plan ID 已同步保存；下一步验证 Whop Plan API。':
             (v111CloudflareError(body));
           v114Toast(res.ok&&body.success!==false?'关联与 Plan ID 已保存：'+store.id+' → '+next:'关联保存失败：'+v111CloudflareError(body),res.ok&&body.success!==false?'success':'error');
           if(res.ok){await v108Load();await refreshBindings();}
         }catch{notice.textContent='保存状态未知，请刷新核对后再操作。';v114Toast(notice.textContent,'warning');}
         finally{updateSave();}
       });
       label.append(select);row.append(heading,currentText,label,save,notice);
       linksOutput.append(row);
     }
     if(!linksOutput.children.length)linksOutput.textContent='暂无可关联的 Shopify 店铺';
     if(!v108Writable)$('v108Feedback').textContent='只读模式：须先配置 Cloudflare 管理令牌才能添加或修改账户。';
   }catch{
     output.textContent='账户清单无法读取，请检查管理员登录。';
     v108Writable=false;$('v108Add').disabled=true;
   }
 }
 $('v108Reload').addEventListener('click',v108Load);
 $('v108Add').addEventListener('click',async()=>{
   if(!v108Writable)return;
   const kind=$('v108Kind').value,id=$('v108Id').value.trim();
   const patch={name:$('v108Name').value.trim(),note:$('v108Note').value.trim(),enabled:false};
   for(const input of $('v108Inputs').querySelectorAll('input[data-field]')){
     if(input.value.trim())patch[input.dataset.field]=input.value.trim();
   }
   if(kind==='whop')patch.sandbox=$('v108Environment').value==='sandbox';
   if(!/^[A-Za-z0-9_-]{1,64}$/.test(id)||!patch.name){
     $('v108Feedback').textContent='请填写有效的内部编号和显示名称';v114Toast($('v108Feedback').textContent,'error');return;
   }
   if(!confirm('确认新增已停用的 '+kind+' 账户 '+id+'？不会覆盖已有账户。'))return;
   $('v108Add').disabled=true;$('v108Feedback').textContent='正在安全创建…';
   try{
     const res=await fetch('/admin/credentials/upsert',{method:'POST',cache:'no-store',
       headers:{Authorization:'Bearer '+getToken(),'Content-Type':'application/json'},
       body:JSON.stringify({kind,id,confirm:id,create:true,patch})});
     const data=await res.json();
     $('v108Feedback').textContent=res.ok?'账户已保存（默认停用），请测试连接并手动启用。':v111CloudflareError(data);
     v114Toast(res.ok&&data.success!==false?'账户创建成功：'+id+'（默认停用）':'账户创建失败：'+v111CloudflareError(data),res.ok&&data.success!==false?'success':'error');
     if(res.ok){
       for(const input of $('v108Inputs').querySelectorAll('input'))input.value='';
       $('v108Id').value='';$('v108Name').value='';$('v108Note').value='';
       await v108Load();await refreshCredentialInventory();
     }
   }catch{$('v108Feedback').textContent='保存状态未知，请先刷新账户清单，勿重复创建。';v114Toast($('v108Feedback').textContent,'warning');}
   finally{$('v108Add').disabled=!v108Writable;}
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
       row.append(title,desc);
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
 async function refreshBindings(){
   if($('accounts').hidden)return;
   bindingStatus.textContent='正在读取店铺关联…';
   bindingList.replaceChildren();
   try{
     const response=await fetch('/admin/config',{cache:'no-store',
      headers:{Authorization:'Bearer '+getToken()}});
     if(!response.ok)throw Error('读取关联失败');
     const data=await response.json();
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
         $('v27kind').value='shopify';setupFields();
         $('v27id').value=store.id;
         $('v27field').value='whop_profile';changeField();
         $('v27keyvalue').value=choice.value;
         $('v27confirm').value=store.id;
         $('v27message').textContent='已填入 '+store.id+' → '+choice.value+
           '，请在下方确认并点击安全保存至 Cloudflare。';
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
   '获得 plan_ 后返回 Shopify Checkout 验证同一笔订单',
   '付款与自动建单暂未开放：等待支付关联及幂等测试'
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
   if(!confirm('仅在 Whop Sandbox 创建一次性动态 Plan，金额 ，不会扣款，也不会创建 Shopify 订单。确定继续吗？'))return;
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
     checkResult.textContent='Shopify 报价 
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
 async function loadSandboxStores(){
   if($('accounts').hidden)return;
   revoke();
   storePick.replaceChildren();
   try{
     const res=await fetch('/admin/config',{
       headers:{Authorization:'Bearer '+getToken()},cache:'no-store'});
     if(!res.ok)throw Error();
     const data=await res.json();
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
   const ordered=[overview,connections,oldDiagnostics,lab,plan,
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
   help($('v27confirm'),'为什么需要再次填写账户 ID？',
     '这里填写当前选中账户的内部编号，防止误更新其他店铺或 Whop 账户的敏感配置。');
   help($('v27whopCheck'),'在哪里核对 Whop 产品和 Plan？',
     '在 Whop Sandbox 管理后台打开对应公司 → Products → 选择产品，检查 Product ID（prod_）、Plan/Variant ID（plan_）和所属企业（biz_）。正式账户和 Sandbox 的 Key 不通用。');

   // JSON result viewers across the full page: copy and expand without
   // exposing values until the user explicitly presses a control.
   const outputs=root.querySelectorAll('pre');
   for(const pre of outputs){
     if(pre.dataset.v130Viewer==='true')continue;
     pre.dataset.v130Viewer='true';
     const toolbar=document.createElement('div');
     toolbar.className='v130-actions v130-viewer-toolbar';
     toolbar.style.cssText='margin:8px 0;justify-content:flex-end';
     // Multiple legacy output elements can exist in a single card. Their
     // toolbars must stay hidden until that particular result has content.
     const syncViewer=()=>{
       toolbar.hidden=pre.hidden||!pre.textContent.trim();
     };
     new MutationObserver(syncViewer).observe(pre,{
       attributes:true,attributeFilter:['hidden'],
       childList:true,characterData:true,subtree:true
     });
     const copy=document.createElement('button');
     copy.type='button';copy.textContent='复制结果';
     copy.className='v130-copy';
     const expand=document.createElement('button');
     expand.type='button';expand.textContent='展开全部';
     copy.addEventListener('click',async()=>{
       const data=pre.textContent.trim();
       if(!data){copy.textContent='暂无结果';return;}
       try{
         await navigator.clipboard.writeText(data);
         copy.textContent='已复制';
       }catch{copy.textContent='复制失败，请手动选择文本';}
     });
     expand.addEventListener('click',()=>{
       const expanded=pre.dataset.v130Expanded==='true';
       pre.dataset.v130Expanded=expanded?'false':'true';
       pre.style.maxHeight=expanded?'360px':'none';
       expand.textContent=expanded?'展开全部':'收起结果';
     });
     toolbar.append(copy,expand);
     pre.before(toolbar);
     syncViewer();
   }
   // Replace earlier sparse shortcuts with complete full-page navigation.
   const nav=$('v125quickNav');
   if(nav){
     nav.replaceChildren();
     for(const [label,id] of [
       ['概览','v130-overview'],['连接检测','v130-connections'],
       ['综合诊断','cartInput'],['Sandbox 结账','v100sandboxLab'],
       ['Whop Plan','v130-whop-plan'],['账户密钥','v109credentialWorkspace'],
       ['模板与指引','v130-aux-tools']
     ]){
       const b=document.createElement('button');
       b.type='button';b.textContent=label;
       b.addEventListener('click',()=>{
         const target=$(id);
         if(!target)return;
         const parent=target.closest('details');
         if(parent)parent.open=true;
         target.scrollIntoView({behavior:'smooth',block:'start'});
       });
       nav.append(b);
     }
   }
 }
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
+amount+
       ' USD，不会扣款，也不会创建 Shopify 订单。确定继续吗？'))return;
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
 async function loadSandboxStores(){
   if($('accounts').hidden)return;
   revoke();
   storePick.replaceChildren();
   try{
     const res=await fetch('/admin/config',{
       headers:{Authorization:'Bearer '+getToken()},cache:'no-store'});
     if(!res.ok)throw Error();
     const data=await res.json();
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
   const ordered=[overview,connections,oldDiagnostics,lab,plan,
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
   help($('v27confirm'),'为什么需要再次填写账户 ID？',
     '这里填写当前选中账户的内部编号，防止误更新其他店铺或 Whop 账户的敏感配置。');
   help($('v27whopCheck'),'在哪里核对 Whop 产品和 Plan？',
     '在 Whop Sandbox 管理后台打开对应公司 → Products → 选择产品，检查 Product ID（prod_）、Plan/Variant ID（plan_）和所属企业（biz_）。正式账户和 Sandbox 的 Key 不通用。');

   // JSON result viewers across the full page: copy and expand without
   // exposing values until the user explicitly presses a control.
   const outputs=root.querySelectorAll('pre');
   for(const pre of outputs){
     if(pre.dataset.v130Viewer==='true')continue;
     pre.dataset.v130Viewer='true';
     const toolbar=document.createElement('div');
     toolbar.className='v130-actions v130-viewer-toolbar';
     toolbar.style.cssText='margin:8px 0;justify-content:flex-end';
     // Multiple legacy output elements can exist in a single card. Their
     // toolbars must stay hidden until that particular result has content.
     const syncViewer=()=>{
       toolbar.hidden=pre.hidden||!pre.textContent.trim();
     };
     new MutationObserver(syncViewer).observe(pre,{
       attributes:true,attributeFilter:['hidden'],
       childList:true,characterData:true,subtree:true
     });
     const copy=document.createElement('button');
     copy.type='button';copy.textContent='复制结果';
     copy.className='v130-copy';
     const expand=document.createElement('button');
     expand.type='button';expand.textContent='展开全部';
     copy.addEventListener('click',async()=>{
       const data=pre.textContent.trim();
       if(!data){copy.textContent='暂无结果';return;}
       try{
         await navigator.clipboard.writeText(data);
         copy.textContent='已复制';
       }catch{copy.textContent='复制失败，请手动选择文本';}
     });
     expand.addEventListener('click',()=>{
       const expanded=pre.dataset.v130Expanded==='true';
       pre.dataset.v130Expanded=expanded?'false':'true';
       pre.style.maxHeight=expanded?'360px':'none';
       expand.textContent=expanded?'展开全部':'收起结果';
     });
     toolbar.append(copy,expand);
     pre.before(toolbar);
     syncViewer();
   }
   // Replace earlier sparse shortcuts with complete full-page navigation.
   const nav=$('v125quickNav');
   if(nav){
     nav.replaceChildren();
     for(const [label,id] of [
       ['概览','v130-overview'],['连接检测','v130-connections'],
       ['综合诊断','cartInput'],['Sandbox 结账','v100sandboxLab'],
       ['Whop Plan','v130-whop-plan'],['账户密钥','v109credentialWorkspace'],
       ['模板与指引','v130-aux-tools']
     ]){
       const b=document.createElement('button');
       b.type='button';b.textContent=label;
       b.addEventListener('click',()=>{
         const target=$(id);
         if(!target)return;
         const parent=target.closest('details');
         if(parent)parent.open=true;
         target.scrollIntoView({behavior:'smooth',block:'start'});
       });
       nav.append(b);
     }
   }
 }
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
+(r.data.amount_cents/100).toFixed(2)+
       ' USD；Sandbox Plan 已创建并匹配：'+String(r.data.variant_id||'')+
       '。无需重复预检或再次创建。';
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
 async function loadSandboxStores(){
   if($('accounts').hidden)return;
   revoke();
   storePick.replaceChildren();
   try{
     const res=await fetch('/admin/config',{
       headers:{Authorization:'Bearer '+getToken()},cache:'no-store'});
     if(!res.ok)throw Error();
     const data=await res.json();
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
   const ordered=[overview,connections,oldDiagnostics,lab,plan,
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
   help($('v27confirm'),'为什么需要再次填写账户 ID？',
     '这里填写当前选中账户的内部编号，防止误更新其他店铺或 Whop 账户的敏感配置。');
   help($('v27whopCheck'),'在哪里核对 Whop 产品和 Plan？',
     '在 Whop Sandbox 管理后台打开对应公司 → Products → 选择产品，检查 Product ID（prod_）、Plan/Variant ID（plan_）和所属企业（biz_）。正式账户和 Sandbox 的 Key 不通用。');

   // JSON result viewers across the full page: copy and expand without
   // exposing values until the user explicitly presses a control.
   const outputs=root.querySelectorAll('pre');
   for(const pre of outputs){
     if(pre.dataset.v130Viewer==='true')continue;
     pre.dataset.v130Viewer='true';
     const toolbar=document.createElement('div');
     toolbar.className='v130-actions v130-viewer-toolbar';
     toolbar.style.cssText='margin:8px 0;justify-content:flex-end';
     // Multiple legacy output elements can exist in a single card. Their
     // toolbars must stay hidden until that particular result has content.
     const syncViewer=()=>{
       toolbar.hidden=pre.hidden||!pre.textContent.trim();
     };
     new MutationObserver(syncViewer).observe(pre,{
       attributes:true,attributeFilter:['hidden'],
       childList:true,characterData:true,subtree:true
     });
     const copy=document.createElement('button');
     copy.type='button';copy.textContent='复制结果';
     copy.className='v130-copy';
     const expand=document.createElement('button');
     expand.type='button';expand.textContent='展开全部';
     copy.addEventListener('click',async()=>{
       const data=pre.textContent.trim();
       if(!data){copy.textContent='暂无结果';return;}
       try{
         await navigator.clipboard.writeText(data);
         copy.textContent='已复制';
       }catch{copy.textContent='复制失败，请手动选择文本';}
     });
     expand.addEventListener('click',()=>{
       const expanded=pre.dataset.v130Expanded==='true';
       pre.dataset.v130Expanded=expanded?'false':'true';
       pre.style.maxHeight=expanded?'360px':'none';
       expand.textContent=expanded?'展开全部':'收起结果';
     });
     toolbar.append(copy,expand);
     pre.before(toolbar);
     syncViewer();
   }
   // Replace earlier sparse shortcuts with complete full-page navigation.
   const nav=$('v125quickNav');
   if(nav){
     nav.replaceChildren();
     for(const [label,id] of [
       ['概览','v130-overview'],['连接检测','v130-connections'],
       ['综合诊断','cartInput'],['Sandbox 结账','v100sandboxLab'],
       ['Whop Plan','v130-whop-plan'],['账户密钥','v109credentialWorkspace'],
       ['模板与指引','v130-aux-tools']
     ]){
       const b=document.createElement('button');
       b.type='button';b.textContent=label;
       b.addEventListener('click',()=>{
         const target=$(id);
         if(!target)return;
         const parent=target.closest('details');
         if(parent)parent.open=true;
         target.scrollIntoView({behavior:'smooth',block:'start'});
       });
       nav.append(b);
     }
   }
 }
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
+amount+
       ' USD，不会扣款，也不会创建 Shopify 订单。确定继续吗？'))return;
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
 async function loadSandboxStores(){
   if($('accounts').hidden)return;
   revoke();
   storePick.replaceChildren();
   try{
     const res=await fetch('/admin/config',{
       headers:{Authorization:'Bearer '+getToken()},cache:'no-store'});
     if(!res.ok)throw Error();
     const data=await res.json();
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
   const ordered=[overview,connections,oldDiagnostics,lab,plan,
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
   help($('v27confirm'),'为什么需要再次填写账户 ID？',
     '这里填写当前选中账户的内部编号，防止误更新其他店铺或 Whop 账户的敏感配置。');
   help($('v27whopCheck'),'在哪里核对 Whop 产品和 Plan？',
     '在 Whop Sandbox 管理后台打开对应公司 → Products → 选择产品，检查 Product ID（prod_）、Plan/Variant ID（plan_）和所属企业（biz_）。正式账户和 Sandbox 的 Key 不通用。');

   // JSON result viewers across the full page: copy and expand without
   // exposing values until the user explicitly presses a control.
   const outputs=root.querySelectorAll('pre');
   for(const pre of outputs){
     if(pre.dataset.v130Viewer==='true')continue;
     pre.dataset.v130Viewer='true';
     const toolbar=document.createElement('div');
     toolbar.className='v130-actions v130-viewer-toolbar';
     toolbar.style.cssText='margin:8px 0;justify-content:flex-end';
     // Multiple legacy output elements can exist in a single card. Their
     // toolbars must stay hidden until that particular result has content.
     const syncViewer=()=>{
       toolbar.hidden=pre.hidden||!pre.textContent.trim();
     };
     new MutationObserver(syncViewer).observe(pre,{
       attributes:true,attributeFilter:['hidden'],
       childList:true,characterData:true,subtree:true
     });
     const copy=document.createElement('button');
     copy.type='button';copy.textContent='复制结果';
     copy.className='v130-copy';
     const expand=document.createElement('button');
     expand.type='button';expand.textContent='展开全部';
     copy.addEventListener('click',async()=>{
       const data=pre.textContent.trim();
       if(!data){copy.textContent='暂无结果';return;}
       try{
         await navigator.clipboard.writeText(data);
         copy.textContent='已复制';
       }catch{copy.textContent='复制失败，请手动选择文本';}
     });
     expand.addEventListener('click',()=>{
       const expanded=pre.dataset.v130Expanded==='true';
       pre.dataset.v130Expanded=expanded?'false':'true';
       pre.style.maxHeight=expanded?'360px':'none';
       expand.textContent=expanded?'展开全部':'收起结果';
     });
     toolbar.append(copy,expand);
     pre.before(toolbar);
     syncViewer();
   }
   // Replace earlier sparse shortcuts with complete full-page navigation.
   const nav=$('v125quickNav');
   if(nav){
     nav.replaceChildren();
     for(const [label,id] of [
       ['概览','v130-overview'],['连接检测','v130-connections'],
       ['综合诊断','cartInput'],['Sandbox 结账','v100sandboxLab'],
       ['Whop Plan','v130-whop-plan'],['账户密钥','v109credentialWorkspace'],
       ['模板与指引','v130-aux-tools']
     ]){
       const b=document.createElement('button');
       b.type='button';b.textContent=label;
       b.addEventListener('click',()=>{
         const target=$(id);
         if(!target)return;
         const parent=target.closest('details');
         if(parent)parent.open=true;
         target.scrollIntoView({behavior:'smooth',block:'start'});
       });
       nav.append(b);
     }
   }
 }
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
