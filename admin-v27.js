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
/* Horizontal rows in the shared existing-account editor. */
#v27secrets .v27row.v27-edit-horizontal{display:grid!important;grid-template-columns:minmax(0,1fr);gap:10px;align-items:center;margin:10px 0}
#v27secrets .v27-edit-horizontal>label{display:grid!important;grid-template-columns:220px minmax(0,1fr);align-items:center;gap:12px;min-width:0!important;width:100%!important;max-width:none!important;margin:0!important}
#v27secrets .v27-edit-horizontal>label>input,#v27secrets .v27-edit-horizontal>label>select{grid-column:2;box-sizing:border-box;min-width:0;max-width:none!important;width:100%!important;margin:0!important}
#v27secrets .v27-edit-horizontal>button{justify-self:start;margin:0 0 0 232px}
#v27secrets .v27-edit-horizontal>label .v125-help{grid-column:2;min-width:0}
@media(max-width:540px){#v27secrets .v27-edit-horizontal>label{grid-template-columns:minmax(0,1fr);gap:5px}#v27secrets .v27-edit-horizontal>label>input,#v27secrets .v27-edit-horizontal>label>select,#v27secrets .v27-edit-horizontal>label .v125-help{grid-column:1}#v27secrets .v27-edit-horizontal>button{margin-left:0}}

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
#v27modebadge{display:inline-block;margin-top:12px;padding:5px 10px;background:#eaf2fc;color:#194c83;border-radius:16px;font-size:12px}
body[data-v27-mode="simple"] #accounts>section{display:none!important}
body[data-v27-mode="simple"] #accounts>h2{font-size:17px}
body[data-v27-mode="simple"] #accounts>section#v27secrets{display:block!important}
body[data-v27-mode="simple"] #accounts>section#v165productionRecovery{display:block!important}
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
body[data-v27-logged-in="false"] #v27-auth-section:not([hidden]){display:block}
#v27-auth-section[hidden],#managerTotpChallenge[hidden],body:has(#managerTotpChallenge:not([hidden])) #v27-auth-section{display:none!important}
body[data-v27-mode] #managerTotpChallenge:not([hidden]){max-width:530px;margin:42px auto;padding:28px;border:1px solid var(--ui-border);border-radius:16px;box-shadow:0 14px 45px #153c7010}
#managerTotpChallenge input{display:block;width:100%;box-sizing:border-box;margin:10px 0}
#managerTotpChallenge button{margin:4px 6px 4px 0}
body[data-v27-mode="simple"] #accounts>p>small{font-size:12px}
@media(max-width:640px){#v27top{padding:14px}main{padding:12px!important}#v27links{width:100%}#v27links a{flex:1;text-align:center}}

/* Management view stays concise; full diagnostics live in /manager only. */
body[data-v27-mode="simple"] #v165productionRecovery,
body[data-v27-mode="simple"] #accounts > section:not(#v109credentialWorkspace):not(#productionReleasePanel):not(#v28passwordSettings),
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
#v165productionRecovery button,#v165productionRecovery input,#v165productionRecovery select{max-width:100%}
#v165productionRecovery button{margin:3px 5px 3px 0;font-size:13px}
@media(max-width:850px){.v125-diagnostic-grid{grid-template-columns:1fr}.v125-tool-card{padding:12px}}

/* v130: page-wide professional workspace, keeping all existing actions */
body[data-v27-mode="professional"]{--pro-border:#dce5f0;--pro-ink:#162c43;--pro-muted:#66788c}
body[data-v27-mode="professional"] main{max-width:1400px!important;padding:0 18px!important}
body[data-v27-mode="professional"] #v27top{position:relative;z-index:2;margin-bottom:12px}
body[data-v27-mode="professional"] #v125quickNav{position:sticky;top:0;z-index:15;background:#f5f7fbeb;backdrop-filter:blur(8px);padding:10px 4px;border-bottom:1px solid var(--pro-border)}
body[data-v27-mode="professional"] #accounts{display:grid;gap:18px;min-width:0}
body[data-v27-mode="professional"] #accounts[hidden]{display:none!important}
body[data-v27-mode="professional"] #accounts>.v130-section,
body[data-v27-mode="professional"] #accounts>.v125-diagnostic-zone,
body[data-v27-mode="professional"] #accounts>#v165productionRecovery,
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
body[data-v27-mode="professional"] #v165productionRecovery button{border-radius:8px;min-height:36px;max-width:100%;white-space:normal}
body[data-v27-mode="professional"] .v130-section input,
body[data-v27-mode="professional"] .v130-section select,
body[data-v27-mode="professional"] .v130-section textarea,
body[data-v27-mode="professional"] #v165productionRecovery input,
body[data-v27-mode="professional"] #v165productionRecovery select{box-sizing:border-box;min-width:0;max-width:100%;padding:9px 10px;border-radius:8px;border:1px solid #cbd7e5}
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
body[data-v27-mode="professional"] #v165productionRecovery>h2{font-size:19px;margin:0 0 12px}
body[data-v27-mode="professional"] #v165productionRecovery>p{max-width:85ch;line-height:1.6;font-size:13px;color:#596b80}
body[data-v27-mode="professional"] #v165productionRecovery>label{display:inline-flex;flex-direction:column;gap:6px;margin:8px 10px 8px 0;font-size:13px;font-weight:600;vertical-align:top;max-width:100%}
body[data-v27-mode="professional"] #v165productionRecovery>details{margin-top:16px;border:1px solid var(--pro-border);background:#f7faff;padding:14px;border-radius:11px}
body[data-v27-mode="professional"] #v165productionRecovery>details>summary{font-size:15px;font-weight:650;cursor:pointer}
body[data-v27-mode="professional"] #v165productionRecovery .v125-help{max-width:75ch}
@media(min-width:1100px){body[data-v27-mode="professional"] #accounts>.v125-diagnostic-zone>.v125-diagnostic-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:900px){body[data-v27-mode="professional"] #accounts .v130-overview-grid{grid-template-columns:1fr 1fr}}
@media(max-width:720px){body[data-v27-mode="professional"] main{padding:0 10px!important}body[data-v27-mode="professional"] #accounts .v130-overview-grid{grid-template-columns:1fr}body[data-v27-mode="professional"] #accounts>.v130-section,body[data-v27-mode="professional"] #accounts>.v125-diagnostic-zone,body[data-v27-mode="professional"] #accounts>#v165productionRecovery,body[data-v27-mode="professional"] #accounts>#v109credentialWorkspace{padding:14px!important}body[data-v27-mode="professional"] .v130-actions button{flex:1 1 160px}}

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
body[data-v27-mode="professional"] #accounts #v165productionRecovery{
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
/* Compact horizontal account form: one field per row, label beside input. */
#v108AccountRegistry #v108Inputs{grid-template-columns:minmax(0,1fr);gap:10px;align-items:start}
#v108AccountRegistry #v108Inputs>.v108-field-pair{min-width:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(135px,auto);gap:5px 14px;align-items:center}
#v108AccountRegistry #v108Inputs .v108-field-pair>label{max-width:none!important;margin:0!important;display:grid;grid-template-columns:220px minmax(0,1fr);align-items:center;gap:12px;line-height:1.5}
#v108AccountRegistry #v108Inputs .v108-field-pair>label>input:not([type="hidden"]),#v108AccountRegistry #v108Inputs .v108-field-pair>label>select{margin:0!important;max-width:none!important;min-width:0;width:100%;grid-column:2}
#v108AccountRegistry #v108Inputs .v108-field-title{min-width:0;overflow-wrap:anywhere}
#v108AccountRegistry #v108Inputs .v108-field-pair>.v135-help{grid-column:2;margin:0!important;padding:4px 0!important;border:0;background:transparent;min-width:0;max-width:190px}
#v108AccountRegistry #v108Inputs .v108-field-pair>.v135-help>summary{font-size:11px}
#v108AccountRegistry #v108Inputs>#v108StorefrontStatus{margin:0;font-size:12px}
@media(max-width:850px){#v108AccountRegistry #v108Inputs>.v108-field-pair{grid-template-columns:minmax(0,1fr)}#v108AccountRegistry #v108Inputs .v108-field-pair>.v135-help{grid-column:1;max-width:none;padding-left:232px!important}}
@media(max-width:540px){#v108AccountRegistry #v108Inputs .v108-field-pair>label{grid-template-columns:minmax(0,1fr);gap:5px}#v108AccountRegistry #v108Inputs .v108-field-pair>label>input:not([type="hidden"]),#v108AccountRegistry #v108Inputs .v108-field-pair>label>select{grid-column:1}#v108AccountRegistry #v108Inputs .v108-field-pair>.v135-help{padding-left:0!important}}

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
#managerUiVersion{margin-top:5px;color:#486483;font-weight:600;font-variant-numeric:tabular-nums}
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
#v108AccountRegistry,#v27secrets{padding:0!important;margin:0!important;border:0!important;box-shadow:none!important}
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
#v108AccountRegistry .v110binding button{width:auto;margin:0;white-space:nowrap}
#v108AccountRegistry .v110binding>label{margin:0}
#v108AccountRegistry .v110binding-controls{display:grid;grid-template-columns:minmax(0,1fr);align-items:center;gap:8px;padding-left:0}
#v108AccountRegistry .v110binding-controls select{min-width:0;width:100%;margin:0}
#v108AccountRegistry .v110binding-save{position:relative;display:inline-flex;justify-content:flex-end;min-width:0}
#v108AccountRegistry .v110binding-save button{width:auto;min-height:36px}
#v108AccountRegistry .v110binding-tooltip{position:absolute;right:0;top:calc(100% + 5px);width:220px;max-width:70vw;padding:8px 10px;border-radius:7px;background:#1d3d5e;color:white;font-size:12px;line-height:1.5;box-shadow:0 3px 10px #172b4540;z-index:12;display:none;white-space:normal;pointer-events:none}
#v108AccountRegistry .v110binding-save:hover .v110binding-tooltip,#v108AccountRegistry .v110binding-save:focus-within .v110binding-tooltip{display:block}
#v108AccountRegistry .v110binding-feedback:empty{display:none}
#v108AccountRegistry .v110binding-actions{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:8px}
#v108AccountRegistry .v110binding-actions button{width:auto;max-width:100%;white-space:normal} #v108AccountRegistry .v110binding-actions>button:first-child{justify-self:start} #v108AccountRegistry .v110binding-actions>button:last-child{justify-self:end} #v108AccountRegistry .v110binding-actions>.v110binding-save{justify-self:center}
@media(max-width:380px){#v108AccountRegistry .v110binding-controls{padding-left:0;grid-template-columns:minmax(0,1fr)}#v108AccountRegistry .v110binding-save{justify-self:end}}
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
 .manager-ui-footer{padding:6px 9px;border-top:0;margin-top:0}
 body[data-v27-mode] #v27top{padding:16px}
 body[data-v27-mode] #accounts>.v125-diagnostic-zone>.v125-diagnostic-grid{column-count:1!important}
 #v108AccountRegistry .v110columns{grid-template-columns:repeat(2,minmax(0,1fr))}
 #v108AccountRegistry .v110column:last-child{grid-column:1/-1}
}
@media(max-width:580px){body[data-v27-mode] main{padding:10px!important}#v27top h2{font-size:19px}#v109credentialWorkspace{padding:12px!important}#v108AccountRegistry .v110columns{grid-template-columns:minmax(0,1fr)}#v108AccountRegistry .v110column:last-child{grid-column:auto}#managerUiSidebar .manager-ui-link,#managerUiSidebar #v125quickNav button{font-size:12px}}
@media(prefers-reduced-motion:reduce){body[data-v27-mode] button{transition:none}}


/* Section workspaces: keep all original DOM, data, event handlers and modes. */
#managerUiSidebar .manager-ui-link,#managerUiSidebar #v125quickNav button{font-weight:550;min-height:36px;padding:7px 10px}
#managerUiSidebar #v125quickNav button svg{width:17px;height:17px;flex:none}
#managerUiSidebar .manager-ui-caption{margin-top:4px}
#managerUiPageTitle{display:none}
body[data-v27-logged-in="true"][data-v27-mode="professional"] #managerUiPageTitle{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 14px}
body[data-v27-mode="simple"] #accounts[data-simple-security="true"]>section#v28passwordSettings{display:block!important;padding:20px;background:#fff;border:1px solid #dce5ef;border-radius:12px}
body[data-v27-mode="simple"] #accounts[data-simple-security="true"]>:not(#v28passwordSettings){display:none!important}
body[data-v27-logged-in="true"][data-v27-mode="simple"] #managerUiPageTitle[data-simple-security="true"]{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:0 0 14px}
body[data-v27-mode="simple"] #v28passwordSettings details{border:1px solid #dce5ef;border-radius:10px;padding:12px 14px;background:#f9fbfd}
body[data-v27-mode="simple"] #v28passwordSettings details>summary{cursor:pointer;font-weight:650;color:#215176}
body[data-v27-mode="simple"] #v28passwordSettings details[open]>summary{margin-bottom:12px}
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

#v108AddAccountPanel details{margin-top:16px;border:1px solid #e0e6ee;border-radius:10px;padding:16px}
#v108AddAccountPanel details summary{list-style-position:inside}
#v108AddAccountPanel .v27row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;gap:16px;margin:16px 0}
#v108AddAccountPanel label:not([hidden]){display:grid;grid-template-columns:minmax(120px,30%) minmax(0,1fr);align-items:center;min-width:0;width:100%;gap:7px;font-size:13px;font-weight:600;line-height:1.45;overflow-wrap:anywhere}
#v108AddAccountPanel input:not([type=hidden]),
#v108AddAccountPanel select{display:block;width:100%;min-width:0;max-width:100%;box-sizing:border-box;height:43px;margin:0;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#172333;font:inherit;font-weight:400}
#v108AddAccountPanel .v27row input:focus,
#v108AddAccountPanel .v27row select:focus{outline:2px solid #3778b5;outline-offset:1px}
#v108AddAccountPanel #v108Inputs [hidden]{display:none!important}
#v108AddAccountPanel #v108Inputs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
#v108AddAccountPanel #v108Inputs label{min-width:0!important}
#v108AddAccountPanel .v27row,#v108AddAccountPanel #v108Inputs{grid-template-columns:minmax(0,1fr)}
#v108AddAccountPanel>details{background:#f7faff;border-color:#d7e5f4}
#v108AddAccountPanel>details>summary{color:#175ba7}
@media(max-width:700px){#v108AddAccountPanel .v27row,#v108AddAccountPanel #v108Inputs{grid-template-columns:minmax(0,1fr)}} 
#v108AddAccountPanel>details{background:#fff;padding:18px;border-color:#d7e5f4}
#v108AddAccountPanel>details>summary{background:#eaf2ff;padding:12px;border-radius:8px;font-size:16px}
#v108AddAccountPanel .v27row,#v108AddAccountPanel #v108Inputs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 20px;align-items:start;margin:12px 0}
#v108AddAccountPanel .v108-field{min-width:0}
#v108AddAccountPanel label:not([hidden]){display:grid;grid-template-columns:minmax(88px,max-content) minmax(0,1fr);gap:8px;align-items:center;margin:0}
#v108AddAccountPanel label .v108-caption{min-width:0;white-space:nowrap;letter-spacing:normal}
#v108AddAccountPanel input:not([type=hidden]),#v108AddAccountPanel select{height:38px}
#v108AddAccountPanel .v108-field>.v135-help{margin:4px 0 0 96px;padding:0;border:0;background:transparent;text-align:right}
#v108AddAccountPanel .v108-field>.v135-help[open]{text-align:left}
#v108AddAccountPanel .v108-field>.v135-help summary{font-size:12px}
#v108AddAccountPanel #v108IdentityDetails{border-top:1px solid #dce7f4;padding-top:14px;margin-top:16px}
#v108AddAccountPanel #v108IdentityDetails>.v27row:last-child{grid-template-columns:minmax(0,1fr)}
#v108AddAccountPanel #v108Inputs>p,#v108AddAccountPanel #v108Inputs>details{grid-column:1/-1}
#v108AddAccountPanel #v108Inputs>details{margin:0;padding:8px 12px}
#v108AddAccountPanel #v108TypeRow,#v108AddAccountPanel #v108Inputs[data-layout-kind="whop"]{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}
#v108AddAccountPanel #v108TypeRow{display:grid!important;gap:12px 20px;align-items:start}
#v108AddAccountPanel #v108TypeRow>label{display:grid!important;grid-template-columns:minmax(0,185px) minmax(0,1fr);grid-template-rows:38px;gap:8px;align-items:center;margin:0!important;min-width:0;max-width:none}
#v108AddAccountPanel #v108TypeRow>label>select{grid-column:2;grid-row:1;align-self:start;height:38px;margin:0!important}
#v108AddAccountPanel #v108TypeRow .v108-field-title{grid-column:1;grid-row:1;line-height:1.35;overflow-wrap:anywhere}
@media(max-width:540px){#v108AddAccountPanel #v108TypeRow>label{grid-template-columns:minmax(0,1fr);grid-template-rows:auto 38px}#v108AddAccountPanel #v108TypeRow>label>select{grid-column:1;grid-row:2}}
#v108AddAccountPanel #v108WhopCredentialsRow{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 20px;align-items:start;min-width:0}
#v108AddAccountPanel #v108WhopCredentialsRow>.v108-field-pair{display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto;gap:4px;min-width:0;align-items:start}
#v108AddAccountPanel #v108WhopCredentialsRow>.v108-field-pair>label{display:grid!important;grid-template-columns:minmax(0,185px) minmax(0,1fr);grid-template-rows:38px;gap:8px;align-items:center;margin:0!important;min-width:0}
#v108AddAccountPanel #v108WhopCredentialsRow label>input{grid-column:2;grid-row:1;align-self:start;height:38px;margin:0!important}
#v108AddAccountPanel #v108WhopCredentialsRow .v108-field-title{grid-column:1;grid-row:1;line-height:1.35;overflow-wrap:anywhere}
#v108AddAccountPanel #v108WhopCredentialsRow .v135-help{grid-column:1;margin:0;padding:8px 10px;max-width:none}
@media(max-width:850px){#v108AddAccountPanel #v108WhopCredentialsRow{grid-template-columns:minmax(0,1fr)}}
@media(max-width:540px){#v108AddAccountPanel #v108WhopCredentialsRow>.v108-field-pair>label{grid-template-columns:minmax(0,1fr);grid-template-rows:auto 38px}#v108AddAccountPanel #v108WhopCredentialsRow label>input{grid-column:1;grid-row:2}}
#v108AddAccountPanel #v108IdentityDetails{border:1px solid #e0e6ee;border-radius:10px;padding:14px 16px}
#v108AddAccountPanel #v108IdentityHeading{font-size:13px;color:#315676;margin:0 0 12px}
#v108AddAccountPanel .v108-identity-field{min-width:0}
#v108AddAccountPanel #v108IdentityDetails label:not([hidden]){grid-template-columns:minmax(0,100px) minmax(0,1fr);align-items:center}
#v108AddAccountPanel #v108IdentityDetails label>input{grid-column:2;grid-row:1;min-width:0;width:100%;max-width:none}
#v108AddAccountPanel #v108IdentityDetails .v108-identity-field>.v135-help{min-width:0;overflow-wrap:anywhere}
#v108AddAccountPanel #v108IdentityDetails>.v27row:last-child label{grid-template-columns:minmax(0,160px) minmax(0,1fr)}
#v108AddAccountPanel #v108ScopesHelp{min-width:0;margin:0;padding:8px 12px;align-self:start}
#v108AddAccountPanel #v108ScopesHelp code{display:block;white-space:normal;overflow-wrap:anywhere;user-select:all;font-size:12px;line-height:1.6;margin:8px 0}
@media(max-width:540px){#v108AddAccountPanel #v108IdentityDetails label:not([hidden]),#v108AddAccountPanel #v108IdentityDetails>.v27row:last-child label{grid-template-columns:minmax(0,1fr)}#v108AddAccountPanel #v108IdentityDetails label>input{grid-column:1;grid-row:2}}
#v108AddAccountPanel .v108-identity-field>.v135-help{margin:4px 0 0;padding:8px 10px}
@media(max-width:850px){#v108AddAccountPanel .v27row,#v108AddAccountPanel #v108Inputs,#v108AddAccountPanel #v108TypeRow,#v108AddAccountPanel #v108Inputs[data-layout-kind="whop"]{grid-template-columns:minmax(0,1fr)}}


</style>`;
const EXTRA_JS=String.raw`<script id="v27-admin">
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 // Migration: external payment previews remain unavailable until independently approved and configured.
 const migrationPreviewOrigin=null;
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
 "<div class=\"setup-guide-flow\">准备 Shopify 应用 → 添加 Whop → 添加店铺 → 主题接入与自检 → 正式验收</div>"+
 "<section class=\"setup-guide-step\"><h3><span class=\"setup-guide-number\">一</span>准备 Shopify 应用</h3><ol>"+
 "<li>Shopify Dev Dashboard → Apps：创建或选择目标店铺对应的应用。确认有权安装及发布应用。</li>"+
 "<li>在应用版本配置 Access scopes。以下是本项目使用的 10 项权限参考，按实际需要批准，并核对安装后实际授权；涉及受保护客户数据时，须满足 Shopify 的相关要求。<details><summary>Access scopes · 10 项权限</summary><code id=\"setupGuideScopes\" style=\"display:block;overflow-wrap:anywhere;white-space:normal;user-select:all\"></code><button type=\"button\" id=\"setupGuideCopyScopes\">复制 scopes</button></details></li>"+
 "<li>新安装配置 App Proxy：Prefix <code>a</code>，Subpath <code>checkouts</code>，Proxy URL 为当前 Worker 根地址：<code id=\"setupGuideOrigin\" style=\"overflow-wrap:anywhere\"></code>（不含 /dashboard 或 /manager）。已有正常代理不要修改。</li>"+
 "<li>发布应用配置版本，安装到目标店铺并批准权限。在 Settings / Credentials 取得 Client ID、Client Secret，后面添加店铺时填写。</li></ol></section>"+
 "<section class=\"setup-guide-step\"><h3><span class=\"setup-guide-number\">二</span>添加 Whop 账户</h3><ol>"+
 "<li>在 Whop 正式账户 → Developer → API Keys 创建对应商户的密钥。展开管理中心新增 Whop 页面中的「Whop API 权限清单（13 项已联测参考）」，按实际业务授权。读取与创建 Plan、付款等写入权限分别验证；只读通过不代表可以扣款。</li>"+
 "<li>管理中心 → 添加店铺 / Whop → Whop → 正式账户。填写 API Key，点击「自动获取账户及产品」。有多个商户或产品时选择正确项；没有产品先在 Whop 创建产品。记下自动生成的内部编号（可自行修改，但须唯一）。</li>"+
 "<li>在 Whop Developer → Webhooks 创建接收端点，地址格式：<code id=\"setupGuideWebhook\" style=\"overflow-wrap:anywhere\"></code>，将末尾 WHOP_ID 替换为上一步的完整内部编号，不是 biz_ 商户 ID。订阅 <code>payment.succeeded</code>，取得该端点的 Signing Secret。</li>"+
 "<li>回到新增页面填写 Webhook Signing Secret，点击「安全新增」。账户默认启用；保存后运行 Whop 一键自检，核对显示的接收地址与实际端点一致。正式 Plan 根据购物车动态计算，无需手填测试 Plan。</li></ol></section>"+
 "<section class=\"setup-guide-step\"><h3><span class=\"setup-guide-number\">三</span>添加 Shopify 店铺并关联</h3><ol>"+
 "<li>Shopify 后台 → Settings → Domains：复制永久 <code>xxx.myshopify.com</code> 域名，不填写 https://、路径或自定义域名。</li>"+
 "<li>管理中心 → 添加店铺 / Whop → Shopify。填写临时域名、Client ID、Client Secret，点击「自动读取店铺资料」。部署 Access Token（Service Account Token）用于应用及主题扩展发布，按需填写；Storefront API Token 用于前台商品及购物车，由程序按现有流程自动获取或创建，二者不能混用。</li>"+
 "<li>从绑定 Whop 下拉框选择对应正式收款账户，点击「安全新增」。关联的新增店铺默认启用；未关联暂时停用。后续可在三列账户管理的「店铺关联」卡片更换或解除绑定，不用重复新增账户。账户启用不等于开启正式付款或订单同步。</li></ol></section>"+
 "<section class=\"setup-guide-step\"><h3><span class=\"setup-guide-number\">四</span>主题接入与连接检测</h3><ol>"+
 "<li>确认目标店铺已安装对应应用及发布的主题扩展。进入 Shopify → Online Store → Themes → Customize → App embeds，启用 Storefront Manager 并保存已发布主题。已经正常启用的店铺无需重复操作。</li>"+
 "<li>管理中心三列账户管理 → 店铺关联 → 「完整接入自检」。优先处理未通过或未验证的项目；必要时使用专业调试中的连接检测、综合诊断和主题兼容检测，不必重复运行已通过的相同检查。</li>"+
 "<li>若 App Proxy 服务器诊断受上游认证限制，使用管理中心提供的店铺诊断链接在浏览器核验签名和店铺归属。历史通过记录不代表本次重新通过；不要关闭签名验证。</li>"+
 "<li>在店铺前台检查购物车 Checkout 与商品页 Buy it now 跳转、地址与账单地址、运费切换、金额税费及信用卡组件；快捷支付仅在官方组件、产品模板及设备均支持时验收；未启用时无需检查。此步骤为非扣款检查。</li></ol></section>"+
 "<section class=\"setup-guide-step\"><h3><span class=\"setup-guide-number\">五</span>正式付款与订单验收</h3><ol>"+
 "<li>取得必要的正式收款及替代结账授权后，核对正式付款开关和发布状态。先完成只读诊断及离线回归；核对正式动态 Plan、Webhook 签名、Queue 及去重保护。</li>"+
 "<li>需要自动建单时，核对全局订单同步、店铺订单导入、Webhook 自动订单同步三个开关，以及正式建单授权和运行条件；仅在准备完成且确实需要时启用，不为消除提示而开启。</li>"+
 "<li>由授权持卡人进行一次真实成功付款验收。核对 Whop 付款成功、金额币种正确，Shopify 只生成一笔已支付订单，商品、数量、运费、税费和地址一致，成功后购物车清空。拒付不得建单；结果未知先查询原付款 ID，不重复提交或重放订单。</li></ol></section>"+
 "<p class=\"setup-guide-note\">注意：API Key、Client Secret、Webhook Secret 及 Token 仅在对应安全表单填写，不发到聊天、截图或 GitHub。本引导只提供说明，不会修改账户、付款开关、订单同步或结账跳转。</p></div>"+
 '<div class="setup-guide-footer"><button type="button" class="setup-guide-done">我知道了</button></div>';
 const managerShopifyScopes='read_customers,read_orders,read_products,read_themes,unauthenticated_read_product_listings,unauthenticated_write_checkouts,write_app_proxy,write_customers,write_draft_orders,write_orders';
 setupGuide.querySelector('#setupGuideScopes').textContent=managerShopifyScopes;
 setupGuide.querySelector('#setupGuideOrigin').textContent=location.origin;
 setupGuide.querySelector('#setupGuideWebhook').textContent=location.origin+'/webhook/WHOP_ID';
 setupGuide.querySelector('#setupGuideCopyScopes').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(managerShopifyScopes);v114Toast('scopes 已复制');}catch{v114Toast('复制失败，请手动复制','error');}});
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
     const deployCard=document.createElement('section');deployCard.className='v125-tool-card';
     const deployTitle=document.createElement('h2');deployTitle.textContent='Whop 付款组件部署';
     const deployBtn=document.createElement('button');deployBtn.type='button';deployBtn.textContent='部署 / 更新 Whop 付款组件';
     const statusBtn=document.createElement('button');statusBtn.type='button';statusBtn.textContent='检查部署状态';
     const deployStatus=document.createElement('p');deployStatus.setAttribute('role','status');
     const workflowLink=document.createElement('a');workflowLink.href='https://github.com/n327915941-gif/shopify-whop-manager/actions/workflows/validate-payment-element.yml';workflowLink.textContent='查看 GitHub 工作流';workflowLink.target='_blank';workflowLink.rel='noopener noreferrer';
     let busy=false,requestId='',pollTimer=null,pollCount=0;
     const deployRequest=async(method)=>{const token=getToken();if(!token||$('accounts').hidden||busy)return;clearTimeout(pollTimer);busy=true;deployBtn.disabled=statusBtn.disabled=true;let pending=false;deployStatus.style.color='#a16207';deployStatus.textContent='正在请求…';try{if(method==='POST'){requestId='';pollCount=0;}const response=await fetch('/admin/payment-component-deploy'+(method==='GET'&&requestId?'?request_id='+encodeURIComponent(requestId):''),{method,cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+token}});const d=await response.json().catch(()=>({ok:false,error:'部署接口返回非 JSON 响应',http_status:response.status}));if(getToken()!==token||$('accounts').hidden)return;if(d.request_id)requestId=d.request_id;const errors={GITHUB_UNEXPECTED_REDIRECT:'GitHub API 意外重定向',GITHUB_AUTH_FAILED:'GitHub 令牌认证失败',GITHUB_PERMISSION_OR_RATE_LIMIT:'GitHub 权限不足或请求受限',GITHUB_RESOURCE_NOT_FOUND:'GitHub 资源不存在或无访问权限',GITHUB_RATE_LIMIT:'GitHub 请求频率受限',GITHUB_UPSTREAM_ERROR:'GitHub 服务异常',GITHUB_REQUEST_REJECTED:'GitHub 拒绝请求',GITHUB_INVALID_RESPONSE:'GitHub 返回格式异常',GITHUB_TIMEOUT:'GitHub 请求超时',GITHUB_FETCH_ERROR:'Worker 网络请求或参数异常',DEPLOYMENT_REQUEST_FAILED:'部署接口内部异常',DEPLOYMENT_CONFIGURATION_INVALID:'独立仓库或令牌配置无效',DEPLOY_READY_NOT_VERIFIED:'部署准备变量未启用',GITHUB_READINESS_VARIABLE_UNAVAILABLE:'无法读取部署准备变量，请核对 Variables 读取权限',GITHUB_DISPATCH_PERMISSION_OR_WORKFLOW_UNAVAILABLE:'无法启动工作流，请核对 Actions 写入权限及工作流状态'};const labels={pending:'已启动，等待工作流',running:'正在部署',deployed:'部署任务成功（线上组件仍需验证）',not_deployed:'未成功部署或部署被跳过',not_started:'尚未运行'};deployStatus.textContent=(labels[d.state]||errors[d.reason]||(d.error==='Unauthorized'?'管理员登录已失效':d.error==='部署接口返回非 JSON 响应'?d.error:'部署请求失败'))+(d.stage?' / '+({run_lookup:'查询工作流',readiness:'检查部署配置',dispatch:'启动工作流',jobs:'查询任务'}[d.stage]||'请求'):'')+(d.http_status?' / HTTP '+d.http_status:'')+(d.run_id?' / Run '+d.run_id:'');if(d.state==='deployed')deployStatus.textContent=d.health==='html_available'?'部署成功，内部组件 HTML / JavaScript 检查通过（付款功能未测试）':'部署任务成功，但线上组件健康检查未通过 / '+({origin_config:'组件域名配置异常',service_binding:'内部组件服务绑定未配置',root_missing:'缺少组件根节点',asset_empty:'组件 JavaScript 内容为空',request_build:'请求构造异常',network_fetch:'网络请求异常',response_parse:'响应解析异常',timeout:'请求超时',unexpected_redirect:'组件地址发生重定向',http_error:'组件 HTTP 异常',not_html:'响应不是 HTML',placeholder_html:'组件仍为默认页面',script_missing:'未找到组件脚本',asset_unavailable:'组件 JavaScript 资源不可用'}[d.health_reason]||'原因待确认')+(d.health_http_status?' / HTTP '+d.health_http_status:'');deployStatus.style.color=d.state==='deployed'&&d.health==='html_available'?'#167343':(!d.ok||['not_deployed','deployed'].includes(d.state))?'#b91c1c':'#a16207';pending=d.ok&&['pending','running'].includes(d.state);if(pending&&++pollCount<90)pollTimer=setTimeout(()=>{if(getToken()===token&&!$('accounts').hidden)deployRequest('GET');},10000);else if(pending){deployStatus.textContent+='；自动查询超时，请手动检查状态';}}catch{deployStatus.textContent='浏览器请求部署接口失败，请检查状态';deployStatus.style.color='#b91c1c';}finally{busy=false;deployBtn.disabled=pending;statusBtn.disabled=false;}};
     deployBtn.addEventListener('click',()=>{if(confirm('确认部署583358 的 Whop 付款组件？'))deployRequest('POST');});
     statusBtn.addEventListener('click',()=>{pollCount=0;deployRequest('GET');});
     deployCard.append(deployTitle,deployBtn,statusBtn,deployStatus,workflowLink);blocks.append(deployCard);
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
       'Whop 正式账户 → Payments → 点击需要检查的正式付款 → 详情右侧 Payment ID，复制 pay_ 开头的完整编号。不要填写订单号、会员 ID 或银行卡尾号。');
   }
 }
 if(professional){
   const quick=document.createElement('nav');
   quick.id='v125quickNav';
   quick.setAttribute('aria-label','专业调试功能导航');
   quick.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:12px 0';
   const destinations=[
     ['综合检测','healthStore'],['商品与库存','cartInput'],
     ['Whop 支付','paymentInput'],['正式订单诊断','v165productionRecovery'],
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
   if(!logged && loginSection)loginSection.hidden=$('managerTotpChallenge')?.hidden===false;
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
   '<div class="v27row v27-edit-horizontal"><label>账户类型<select id="v27kind"><option value="shopify">Shopify 店铺</option><option value="whop">Whop 收款账户</option></select></label>'+
   '<label>已存在账户<select id="v27id" aria-label="选择已保存账户"><option value="">登录后读取账户</option></select></label></div>'+
   '<div class="v27row v27-edit-horizontal"><label>修改字段<select id="v27field"></select></label>'+
   '<label>新值（旧值不会显示）<input id="v27keyvalue" type="password" autocomplete="off" spellcheck="false"></label></div>'+
   '<div class="v27row v27-edit-horizontal"><label>确认账户 ID<select id="v27confirm" aria-label="确认账户 ID"><option value="">请选择要确认的账户</option></select></label>'+
   '<button id="v27save" type="button" disabled>安全保存至 Cloudflare</button></div>'+
   '<p id="v27message" role="status" aria-live="polite"></p>'+
   '<small>敏感字段输入仅用于当前请求；成功、失败或关闭页面后都不会保存到浏览器。建议先保持测试付款关闭，检查绑定关系后再启用。</small>'+
   '<p><a href="https://dash.cloudflare.com/" target="_blank" rel="noopener noreferrer">在 Cloudflare 后台管理 Secrets</a></p>';
 $('accounts').append(container);
 const keys={
   shopify:['name','note','domain','client_id','client_secret','whop_profile','storefront_access_token','variant_mapping'],
   whop:['name','note','account_id','product_id','api_key','webhook_secret']
 };
 const fieldHelp={
   name:['账户名称','管理后台显示的名称，用于区分不同店铺或 Whop 账户。'],
   note:['备注','记录账户用途、所属店铺或测试环境等信息。'],
   domain:['Shopify 店铺域名','填写店铺原始 myshopify.com 域名，不是自定义商城域名。'],
   client_id:['Shopify 应用 Client ID','Shopify 应用的客户端 ID，用于 API 身份验证。'],
   client_secret:['Shopify 应用 Client Secret','Shopify 应用的私密密钥，用于获取 Admin API 访问令牌。'],
   storefront_access_token:['Storefront API 访问令牌','用于需要 Storefront API 的前台商品、购物车等接口；是否必填取决于所用流程。'],
   whop_profile:['关联 Whop 收款账户','选择当前店铺使用的正式 Whop 账户。'],
   enabled:['账户启用状态','true 表示启用，false 表示停用；不会单独开启付款。'],
   use_billing_as_shipping:['账单地址作为收货地址','允许在缺少收货地址时使用账单地址作为候选，仍需按流程确认。'],
   whop_embed_test_enabled:['沙盒结账入口开关','true 启用店铺的 Whop 沙盒结账入口；false 关闭。还需绑定沙盒账户并满足其他运行条件。'],
   whop_embed_test_plan_id:['店铺专用沙盒 Plan ID','可选的店铺级测试 Plan（plan_ 开头）；未配置时使用关联 Whop 账户的默认测试 Plan。'],
   enable_order_import:['订单导入开关','控制允许的 Whop 订单导入流程；开启不代表付款或建单已验证。'],
   enable_webhook_order_sync:['Webhook 自动订单同步开关','控制对应的订单同步流程；仍需签名验证、队列和其他运行条件。'],
   variant_mapping:['商品规格映射','将 Whop Plan ID 对应到 Shopify Variant ID，以便订单关联实际商品。'],
   account_id:['Whop 商户账户 ID','Whop 商户标识，通常以 biz_ 开头。'],
   product_id:['Whop 商品 ID','关联的 Whop 商品标识，通常以 prod_ 开头，须属于对应账户及环境。'],
   official_payment_element:['使用 Whop 完整付款组件','开启使用完整付款方式组件；关闭使用独立信用卡输入框。'],
   api_key:['Whop API 密钥','用于访问正式环境的 Whop API，请勿公开。'],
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
   field.value='name';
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
   const otpDialog=document.createElement('dialog');
   otpDialog.style.cssText='width:min(360px,90vw);border:1px solid #cbd5e1;border-radius:14px;padding:22px;box-sizing:border-box';
   otpDialog.innerHTML='<h3>双重身份验证</h3><p>请输入 Google Authenticator 六位验证码，确认修改密码。</p><input type="text" inputmode="numeric" maxlength="6" autocomplete="one-time-code" aria-label="六位验证码" data-sensitive><p role="status"></p><button type="button">确认修改</button> <button type="button">取消</button>';
   root.append(otpDialog);
   const otp=otpDialog.querySelector('input'),otpFeedback=otpDialog.querySelector('[role=status]'),[otpConfirm,otpCancel]=otpDialog.querySelectorAll('button');
   let otpPending=null;
   const cancelOtp=()=>{otpPending=null;otp.value='';otpFeedback.textContent='';if(otpDialog.open)otpDialog.close();};
   otpCancel.onclick=cancelOtp;otpDialog.addEventListener('cancel',cancelOtp);
   root.addEventListener('toggle',()=>{if(!root.open)cancelOtp();});
   new MutationObserver(()=>{if($('accounts').hidden)cancelOtp();}).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
   otpConfirm.onclick=()=>{if(!/^[0-9]{6}$/.test(otp.value.trim())){otpFeedback.textContent='请输入六位验证码';return;}if(otpPending)void submitPassword(otpPending,otp.value.trim());};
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
     const t=getToken(),value=proof.value||(!recovery&&!/^mgr[12]\./.test(t)?t:'');
     if(!value){feedback.textContent='请输入当前密码或原恢复令牌。';return;}
     await submitPassword({proof:value,new_password:password.value,token:t});
   });
   async function submitPassword(payload,code){
     const t=payload.token;
     save.disabled=true;otpConfirm.disabled=true;feedback.textContent='正在安全保存密码校验值…';
     try{
       const r=await fetch('/admin/auth/'+(recovery?'recover':'change'),{method:'POST',cache:'no-store',redirect:'error',
         headers:{'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:{})},
         body:JSON.stringify({proof:payload.proof,new_password:payload.new_password,...(code?{code}:{})})});
       let result;
       try{result=await r.json();}catch{feedback.textContent='密码接口返回异常（HTTP '+r.status+'），保存结果未确认，请先核对新密码。';return;}
       if(r.ok&&result.totp_required===true&&!recovery){otpPending=payload;otp.value='';otpFeedback.textContent='';if(!otpDialog.open)otpDialog.showModal();otp.focus();feedback.textContent='等待双重验证';return;}
       if(r.ok&&result.accepted===true){
         cancelOtp();
         feedback.textContent='Cloudflare 已接受密码更新，尚需部署生效。可使用新密码登录；原 ADMIN_TOKEN 仍可用于紧急恢复。';
         proof.value='';password.value='';confirm.value='';if(otp)otp.value='';show.checked=false;for(const input of [proof,password,confirm])input.type='password';
       }else feedback.textContent=[String(result.error||'保存失败'),result.reason,Number.isInteger(result.http_status)?'HTTP '+result.http_status:'',Array.isArray(result.cloudflare_error_codes)&&result.cloudflare_error_codes.length?'Cloudflare '+result.cloudflare_error_codes.join(', '):''].filter(Boolean).join(' · ');
     }catch{feedback.textContent='保存请求未收到响应，请点击验证新密码，不要重复保存。';}
     finally{save.disabled=false;otpConfirm.disabled=false;if(otpDialog.open)otpFeedback.textContent=feedback.textContent;}
   }
   save.style.cssText='margin:0;min-width:140px;padding:10px 18px;border-radius:8px';feedback.style.cssText='margin:10px 0 0;line-height:1.5;overflow-wrap:anywhere';
   const verify=document.createElement('button');verify.type='button';verify.textContent='验证新密码';verify.style.cssText='margin:0 0 0 8px;padding:10px 18px;border-radius:8px';
   verify.addEventListener('click',async()=>{
     if(Array.from(password.value).length<6||password.value.length>128){feedback.textContent='请在新密码框输入要验证的密码。';return;}
     verify.disabled=true;save.disabled=true;feedback.textContent='正在检查当前线上密码是否已生效…';
     try{
       const r=await fetch('/admin/auth/login',{method:'POST',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:password.value})});
       const result=await r.json();
       if(r.ok&&(typeof result.session_token==='string'||result.totp_required===true)){
         feedback.textContent=result.totp_required?'新密码已确认生效，正式登录仍须通过双重验证。':'新密码已确认生效，可以正常登录。当前会话保持不变。';
         proof.value='';password.value='';confirm.value='';if(otp)otp.value='';show.checked=false;for(const input of [proof,password,confirm])input.type='password';
       }else feedback.textContent=r.status===401?'当前线上密码尚不匹配；若刚保存，请先确认部署生效。':String(result.error||'无法确认密码')+' · HTTP '+r.status;
     }catch{feedback.textContent='无法连接密码验证接口；当前登录状态未改变。';}
     finally{verify.disabled=false;save.disabled=false;}
   });
   root.append(save,verify,feedback);return root;
 }
 if(loginSection)loginSection.append(passwordPanel(true));
 const passwordSettings=document.createElement('section');passwordSettings.id='v28passwordSettings';passwordSettings.className='v130-section';
 const passwordHeading=document.createElement('h2');passwordHeading.textContent='账户安全';
 passwordSettings.append(passwordHeading,passwordPanel(false));
 const totpPanel=document.createElement('details');
 totpPanel.id='v28TotpSettings';totpPanel.style.cssText='padding:16px;border:1px solid #dce5ef;border-radius:10px;margin-top:12px;background:#f8fafc';
 totpPanel.innerHTML='<summary>Google Authenticator 双重验证</summary><p id="v28TotpStatus" role="status">展开后读取安全配置</p><p>默认关闭。绑定后每次登录需要日常密码和六位验证码；原恢复令牌不再直接登录，只用于密码恢复。</p><label>当前日常密码<input id="v28TotpPassword" type="password" autocomplete="current-password" maxlength="128" data-sensitive></label><button type="button" id="v28TotpBegin" disabled>开始绑定</button><div id="v28TotpEnrollment" hidden><p>在 Google Authenticator 中添加账户，扫描二维码或输入设置密钥（基于时间）。请勿共享此密钥。</p><img id="v28TotpQr" alt="Google Authenticator 绑定二维码" hidden style="display:block;max-width:100%;height:auto"><p>或手动输入以下密钥：</p><code id="v28TotpSecret" style="word-break:break-all;user-select:all"></code><p>绑定信息 5 分钟后失效。</p></div><label id="v28TotpCodeLabel" hidden>六位验证码<input id="v28TotpCode" type="text" inputmode="numeric" maxlength="6" autocomplete="one-time-code" data-sensitive></label><button type="button" id="v28TotpConfirm" hidden>确认启用</button><button type="button" id="v28TotpDisable" hidden>关闭双重验证</button><p id="v28TotpFeedback" role="status"></p>';
 passwordSettings.append(totpPanel);$('accounts').prepend(passwordSettings);
 let totpEnrollment=null,totpBusy=false,totpEnabled=false,totpStatusRev=0;
 const clearTotpInputs=()=>{totpEnrollment=null;$('v28TotpEnrollment').hidden=true;$('v28TotpSecret').textContent='';$('v28TotpQr').removeAttribute('src');$('v28TotpQr').hidden=true;$('v28TotpPassword').value='';$('v28TotpCode').value='';$('v28TotpConfirm').hidden=true;$('v28TotpCodeLabel').hidden=!totpEnabled;};
 async function totpRequest(op,body={}){
   const t=getToken();if(!t)throw Error('请先登录');
   const r=await fetch('/admin/auth/'+op,{method:'POST',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify(body)});
   const data=await r.json();if(!r.ok)throw Error([data.error,data.reason].filter(Boolean).join(' · ')||'安全操作失败');return data;
 }

 const trustedPanel=document.createElement('details');
 trustedPanel.id='v28TrustedSettings';trustedPanel.style.cssText=totpPanel.style.cssText;
 trustedPanel.innerHTML='<summary>受信任设备</summary><p>默认关闭。启用后，密码及双重验证登录成功时自动添加当前设备。有效期内仍需输入正确密码。</p><p id="v28TrustedStatus" role="status"></p><label><input type="checkbox" id="v28TrustedEnabled" disabled> 启用受信任设备</label><label>有效期<select id="v28TrustedDays" disabled><option>7</option><option>15</option><option>30</option><option>60</option><option selected>90</option></select> 天</label><label>六位验证码<input id="v28TrustedCode" type="text" inputmode="numeric" maxlength="6" autocomplete="one-time-code" data-sensitive></label><button type="button" id="v28TrustedSave" disabled>保存设置</button><div id="v28TrustedList"></div><p id="v28TrustedFeedback" role="status"></p>';
 for(const label of trustedPanel.querySelectorAll('label')){label.style.cssText='display:flex;align-items:center;gap:10px;margin:12px 0;flex-wrap:wrap';}
 for(const input of trustedPanel.querySelectorAll('input:not([type=checkbox])'))input.style.cssText='width:min(100%,420px);max-width:100%';
 passwordSettings.append(trustedPanel);
 let trustedRev=0,trustedBusy=false,trustedLoaded=false;
 const updateTrustedCountdown=()=>{for(const el of trustedPanel.querySelectorAll('[data-trusted-expires]')){const n=Math.max(0,Math.floor(Number(el.dataset.trustedExpires)-Date.now()/1000));el.textContent=n===0?'授权已到期':'授权剩余：'+Math.floor(n/86400)+'天 '+Math.floor(n%86400/3600)+'小时 '+Math.floor(n%3600/60)+'分 '+n%60+'秒';}};
 setInterval(()=>{if(trustedPanel.open&&!$('accounts').hidden)updateTrustedCountdown();},1000);
 const trustedClear=()=>{$('v28TrustedCode').value='';};
 const trustedControls=enabled=>{for(const id of ['v28TrustedEnabled','v28TrustedDays','v28TrustedSave'])$(id).disabled=!enabled;for(const b of $('v28TrustedList').querySelectorAll('button'))b.disabled=!enabled;};
 async function refreshTrusted(){
  const rev=++trustedRev;trustedLoaded=false;trustedControls(false);
  $('v28TrustedList').replaceChildren();$('v28TrustedStatus').textContent='正在读取设备设置…';
  try{
   const [d,t]=await Promise.all([totpRequest('trusted-status'),totpRequest('totp-status')]);
   if(rev!==trustedRev||!trustedPanel.open||$('accounts').hidden)return;
   $('v28TrustedEnabled').checked=d.enabled===true;$('v28TrustedDays').value=String(d.days);
   $('v28TrustedStatus').textContent=!t.enabled?'请先启用双重验证':d.enabled?'已启用':'未启用';
   const list=$('v28TrustedList');
   const fmt=n=>Number.isFinite(n)?new Date(n*1000).toLocaleString():'—';
   for(const device of Array.isArray(d.devices)?d.devices:[]){
    const card=document.createElement('div');card.style.cssText='padding:12px;border:1px solid #dce5ef;border-radius:8px;margin-top:8px;overflow-wrap:anywhere';
    const ua=String(device.name||'');
    const os=/iPhone/i.test(ua)?'iPhone':/iPad/i.test(ua)?'iPad':/Android/i.test(ua)?'Android':/Windows/i.test(ua)?'Windows':/Macintosh|Mac OS/i.test(ua)?'macOS':/Linux/i.test(ua)?'Linux':'未知系统';
    const browser=/Edg(?:A|iOS)?\//i.test(ua)?'Edge':/OPR\//i.test(ua)?'Opera':/Firefox|FxiOS/i.test(ua)?'Firefox':/Chrome|CriOS/i.test(ua)?'Chrome':/Safari/i.test(ua)?'Safari':'未知浏览器';
    const name=document.createElement('strong');name.textContent=os+' · '+browser;
    const heading=document.createElement('div');heading.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap';
    const identity=document.createElement('div');identity.append(name);
    if(device.current){const current=document.createElement('div');current.textContent='当前设备';current.style.cssText='color:#16805a;font-size:12px;margin-top:4px';identity.append(current);}
    heading.append(identity);
    const dates=document.createElement('p');dates.textContent='最后使用：'+fmt(device.lastUsed)+' · 到期：'+fmt(device.expires);
    const revoke=document.createElement('button');revoke.type='button';revoke.textContent='撤销此设备';
    revoke.onclick=()=>{if(window.confirm('确认撤销此设备？'))void mutateTrusted({revoke_id:device.id});};
    const countdown=document.createElement('p');countdown.dataset.trustedExpires=String(device.expires);
    countdown.style.cssText='color:#16805a;font-weight:650;font-variant-numeric:tabular-nums';
    heading.append(revoke);card.append(heading,dates,countdown);list.append(card);
   }
   if(!list.children.length)list.textContent='暂无受信任设备';
   updateTrustedCountdown();trustedLoaded=t.enabled===true;trustedControls(trustedLoaded&&!trustedBusy);
  }catch(e){if(rev===trustedRev)$('v28TrustedStatus').textContent=e.message;}
 }
 async function mutateTrusted(change){
  if(trustedBusy||!trustedLoaded||!trustedPanel.open||$('accounts').hidden)return;
  const code=$('v28TrustedCode').value.trim(),rev=trustedRev;
  if(!change.revoke_id&&!/^[0-9]{6}$/.test(code)){$('v28TrustedFeedback').textContent='请输入六位验证码';return;}
  trustedBusy=true;trustedControls(false);$('v28TrustedFeedback').textContent='正在验证…';
  try{
   await totpRequest(change.revoke_id?'trusted-revoke':'trusted-change',change.revoke_id?{revoke_id:change.revoke_id}:{code,...change});
   if(rev!==trustedRev)return;
   $('v28TrustedFeedback').textContent='已保存安全设置';trustedClear();
   await refreshTrusted();
  }catch(e){if(rev===trustedRev){$('v28TrustedFeedback').textContent=e.message;trustedClear();}}
  finally{trustedBusy=false;if(trustedPanel.open&&!$('accounts').hidden)trustedControls(trustedLoaded);}
 }
 $('v28TrustedSave').onclick=()=>void mutateTrusted({enabled:$('v28TrustedEnabled').checked,days:Number($('v28TrustedDays').value)});

 trustedPanel.addEventListener('toggle',()=>{if(trustedPanel.open&&!$('accounts').hidden)void refreshTrusted();else{trustedRev++;trustedLoaded=false;trustedClear();trustedControls(false);$('v28TrustedList').replaceChildren();$('v28TrustedFeedback').textContent='';}});
 new MutationObserver(()=>{if($('accounts').hidden){trustedRev++;trustedLoaded=false;trustedPanel.open=false;trustedClear();trustedControls(false);$('v28TrustedList').replaceChildren();$('v28TrustedFeedback').textContent='';}}).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
 async function refreshTotpStatus(){
   const rev=++totpStatusRev;
   $('v28TotpBegin').disabled=true;$('v28TotpDisable').hidden=true;
   try{
     const d=await totpRequest('totp-status');
     if(rev!==totpStatusRev||$('accounts').hidden||!totpPanel.open)return;
     totpEnabled=d.enabled===true;clearTotpInputs();
     $('v28TotpStatus').textContent=totpEnabled?'已启用 · 剩余恢复码 '+d.recovery_codes_remaining+' 个':d.available?'未启用':'D1 安全存储不可用';
     $('v28TotpBegin').disabled=totpEnabled||!d.available;$('v28TotpDisable').hidden=!totpEnabled;
   }catch(e){if(rev===totpStatusRev)$('v28TotpStatus').textContent=e.message;}
 }
 totpPanel.addEventListener('toggle',()=>{if(totpPanel.open&&!$('accounts').hidden)void refreshTotpStatus();else{totpStatusRev++;clearTotpInputs();$('v28TotpFeedback').textContent='';}});
 async function runTotpAction(op){
   if(totpBusy||$('accounts').hidden||!totpPanel.open)return;
   const password=$('v28TotpPassword').value,code=$('v28TotpCode').value.trim(),rev=totpStatusRev;
   if(!password){$('v28TotpFeedback').textContent='请输入当前日常密码';return;}
   if(op!=='totp-begin'&&!/^\d{6}$/.test(code)){$('v28TotpFeedback').textContent='请输入六位验证码';return;}
   if(op==='totp-enable'&&!totpEnrollment)return;
   if(op==='totp-disable'&&!window.confirm('确认关闭双重验证？现有登录会话会失效。'))return;
   totpBusy=true;for(const id of ['v28TotpBegin','v28TotpConfirm','v28TotpDisable'])$(id).disabled=true;
   $('v28TotpFeedback').textContent='正在安全验证…';
   try{
     const d=await totpRequest(op,{password,...(op==='totp-enable'?{enrollment:totpEnrollment,code}:op==='totp-disable'?{code}:{})});
     if(op==='totp-begin'){
       if(rev!==totpStatusRev||$('accounts').hidden||!totpPanel.open)return;
       totpEnrollment=d.token;$('v28TotpSecret').textContent=d.secret;if(typeof d.qr_data_url==='string'&&/^data:image\/gif;base64,[A-Za-z0-9+/=]+$/.test(d.qr_data_url)){$('v28TotpQr').src=d.qr_data_url;$('v28TotpQr').hidden=false;}$('v28TotpEnrollment').hidden=false;
       $('v28TotpCodeLabel').hidden=false;$('v28TotpConfirm').hidden=false;$('v28TotpFeedback').textContent='请完成绑定并输入当前验证码。';
     }else if(d.reauth_required){
       // Recovery codes are shown exactly once, outside the hidden account
       // panel, without browser storage or a third-party service.
       const codes=Array.isArray(d.recovery_codes)?d.recovery_codes:[];
       $('logout').click();
       if(codes.length){
         const dialog=document.createElement('dialog');
         const title=document.createElement('h2');title.textContent='请离线保存一次性恢复码';
         const note=document.createElement('p');note.textContent='这些恢复码只显示一次。每个只能使用一次。保存后关闭并重新登录。';
         const list=document.createElement('pre');list.textContent=codes.join('\n');list.style.cssText='white-space:pre-wrap;user-select:all;overflow-wrap:anywhere';
         const close=document.createElement('button');close.textContent='已保存，重新登录';close.type='button';close.addEventListener('click',()=>dialog.close());
         dialog.addEventListener('close',()=>{list.textContent='';dialog.remove();},{once:true});
         dialog.append(title,note,list,close);document.body.append(dialog);dialog.showModal();
       }
       $('status').textContent=d.enabled?'双重验证已开启，请重新登录。':'双重验证已关闭，请重新登录。';
     }
   }catch(e){if(rev===totpStatusRev)$('v28TotpFeedback').textContent=e.message;}
   finally{
     totpBusy=false;
     $('v28TotpPassword').value='';$('v28TotpCode').value='';
     $('v28TotpBegin').disabled=totpEnabled;$('v28TotpConfirm').disabled=false;$('v28TotpDisable').disabled=false;
   }
 }
 $('v28TotpBegin').onclick=()=>runTotpAction('totp-begin');
 $('v28TotpConfirm').onclick=()=>runTotpAction('totp-enable');
 $('v28TotpDisable').onclick=()=>runTotpAction('totp-disable');
 new MutationObserver(()=>{if($('accounts').hidden){totpStatusRev++;totpPanel.open=false;clearTotpInputs();$('v28TotpFeedback').textContent='';}}).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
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
 // Historical fields remain readable by the server for compatibility, but
 // the production account editor must not expose retired shop test controls.
 const retiredShopEditorFields=new Set(['whop_embed_test_enabled','whop_embed_test_plan_id']);
 const accountBooleanFields=new Set(['enabled','use_billing_as_shipping','enable_order_import','enable_webhook_order_sync','sandbox','official_payment_element']);
 function refreshAccountSwitches(){
   for(const control of document.querySelectorAll('[data-account-boolean-switch]')){
     control.disabled=$('v27save').disabled||credentialSyncActive||control.dataset.valueKnown!=='true';
   }
 }
 function accountBooleanSwitch(kind,chosen,field,state){
   const button=document.createElement('button');
   button.type='button';button.dataset.accountBooleanSwitch=field;button.setAttribute('role','switch');
   button.setAttribute('aria-label',fieldInfo(field)[0]+' · '+chosen.id);
   const known=typeof state.value==='boolean';
   button.dataset.valueKnown=String(known);
   const status=document.createElement('span');status.setAttribute('role','status');
   status.style.cssText='font-size:12px;color:#536579';
   const track=document.createElement('span'),thumb=document.createElement('span'),label=document.createElement('span');
   track.style.cssText='display:inline-flex;align-items:center;width:36px;height:20px;border-radius:12px;padding:2px;box-sizing:border-box';
   thumb.style.cssText='width:16px;height:16px;border-radius:50%;background:white;box-shadow:0 1px 3px #0003';
   track.append(thumb);button.append(track,label);
   button.style.cssText='display:inline-flex;align-items:center;gap:8px;border:1px solid #dce3ed;background:white;color:#172333;padding:6px 9px;border-radius:8px';
   const paint=value=>{
     button.setAttribute('aria-checked',String(value===true));
     track.style.background=value===true?'#16834a':'#64748b';
     track.style.justifyContent=value===true?'flex-end':'flex-start';
     label.textContent=known?(value===true?'已启用':'已关闭'):'状态未确认';
   };
   paint(state.value);
   button.disabled=!known||$('v27save').disabled||credentialSyncActive;
   button.addEventListener('click',async()=>{
     if(button.disabled||credentialSyncActive||!known||$('accounts').hidden||accountSelect.value!==chosen.id||$('v27kind').value!==kind)return;
     const session=getToken();if(!session)return;
     const next=!state.value;
     if(!window.confirm('确认将 '+chosen.id+' 的 '+fieldInfo(field)[0]+' 设置为'+(next?'已启用':'已关闭')+'？'))return;
     credentialSyncActive=true;refreshAccountSwitches();$('v27save').disabled=true;
     paint(next);status.textContent='保存中…';
     try{
       const response=await fetch('/admin/credentials/upsert',{method:'POST',cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+session,'Content-Type':'application/json'},body:JSON.stringify({kind,id:chosen.id,confirm:chosen.id,patch:{[field]:next}}),signal:AbortSignal.timeout(60000)});
       const data=await response.json();
       if(session!==getToken()||$('accounts').hidden)return;
       if(!response.ok||data.success!==true){
         paint(state.value);status.textContent='保存失败，正在重新读取配置';
         const hint=data.reason==='SYNC_PLAN_OR_PRODUCTION_RELEASE_REQUIRED'?
           '正式动态 Plan 发布条件或 Queue 尚未就绪；旧固定 Plan 导单仍须绑定有效 Plan。未更改同步配置。':'';
         v114Toast('修改未确认 HTTP '+response.status+(hint?'：'+hint:''),'error');
         await refreshCredentialInventory();return;
       }
       const confirmed=await syncCredentialViews(kind,chosen.id,data,message=>{$('v27message').textContent=message;status.textContent=message;});
       if(!confirmed){paint(state.value);status.textContent='保存结果未确认，请勿重复提交';await refreshCredentialInventory();}
     }catch{
       paint(state.value);status.textContent='保存结果未知，正在重新读取配置';
       if(session===getToken()&&!$('accounts').hidden)await refreshCredentialInventory();
       v114Toast('保存结果未知，请核对当前配置后再操作','warning');
     }finally{
       credentialSyncActive=false;
       await checkWrite();
     }
   });
   const wrap=document.createElement('div');wrap.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:8px';wrap.append(button,status);
   return wrap;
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
     if(kind==='shopify'&&retiredShopEditorFields.has(field))continue;
     if(kind==='whop'&&['sandbox','embed_test_plan_id','template_product_id','template_plan_id'].includes(field))continue;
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
     row.append(title,fieldName,description,detail,accountBooleanFields.has(field)?accountBooleanSwitch(kind,chosen,field,state):use);
     const advanced=['storefront_access_token','embed_test_plan_id','variant_mapping','use_billing_as_shipping'].includes(field);
     (advanced?$('v101advancedFields'):fieldOutput).append(row);
   }
   if(kind==='whop'&&chosen.fields?.sandbox?.value===false){
     const card=document.createElement('div');card.id='v101TemplateCard';
     card.style.cssText='padding:12px;border:1px solid #e2e8f0;background:white;border-radius:7px;display:grid;gap:8px;min-width:0;grid-column:1 / -1';
     const title=document.createElement('strong');title.textContent='更换产品模板';
     const status=document.createElement('div');status.setAttribute('role','status');
     status.textContent='当前模板：'+(chosen.fields.template_product_id?.value||'未设置')+' / '+(chosen.fields.template_plan_id?.value||'未设置')+'。新结账继承模板付款方式，原商品关联不变，金额以 Shopify 实际报价为准。';
     const load=document.createElement('button');load.type='button';load.textContent='读取官方产品';
     const product=document.createElement('select');product.setAttribute('aria-label','产品模板');product.hidden=true;
     const plan=document.createElement('select');plan.setAttribute('aria-label','付款模板 Plan');plan.hidden=true;
     const save=document.createElement('button');save.type='button';save.textContent='保存产品模板';save.hidden=true;save.disabled=true;
     const token=getToken(),active=()=>card.isConnected&&getToken()===token&&!$('accounts').hidden&&$('v27kind').value==='whop'&&accountSelect.value===chosen.id;
     const post=async(path,body)=>{const r=await fetch('/admin/credentials/'+path,{method:'POST',cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(90000)});const data=await r.json();if(!r.ok)throw Error('HTTP '+r.status);return data;};
     const reset=(el,label)=>{el.replaceChildren(new Option(label,''));el.value='';};
     let generation=0;
     const paymentSummaries=new Map();
     const methodLabel={card:'信用卡',apple_pay:'Apple Pay',google_pay:'Google Pay'};
     const showMethods=()=>{const config=paymentSummaries.get(plan.value);if(!config||config.status==='unknown'){status.textContent='付款方式配置尚未确认；实际可用性以 Whop 官方组件为准。';return;}if(config.status==='platform_defaults'){status.textContent='此模板使用 Whop 平台默认收款配置；实际可用性以官方组件为准。';return;}const names=values=>values.map(v=>methodLabel[v]).filter(Boolean).join('、')||'无';status.textContent='明确启用：'+names(config.enabled)+'；明确停用：'+names(config.disabled)+'；平台默认：'+(config.include_platform_defaults?'继承':'不继承')+'。以上为配置，不代表设备可用性。';};
     load.addEventListener('click',async()=>{if(!active()||credentialSyncActive)return;const g=++generation;load.disabled=true;product.disabled=true;plan.disabled=true;save.disabled=true;reset(product,'选择产品');reset(plan,'选择 Plan');try{const data=await post('whop-discover',{saved_id:chosen.id});if(!active()||g!==generation)return;if(data.account?.id!==chosen.fields.account_id?.value||!Array.isArray(data.products))throw Error('归属不一致');for(const p of data.products)product.add(new Option((p.title||'未命名产品')+' · '+p.id,p.id));product.hidden=false;plan.hidden=true;save.hidden=true;status.textContent='请选择产品';}catch{if(active())status.textContent='产品读取失败，原配置未修改。';}finally{if(active()&&g===generation){load.disabled=false;product.disabled=false;}}});
     product.addEventListener('change',async()=>{if(!active())return;const g=++generation,p=product.value;reset(plan,'选择 Plan');plan.disabled=true;save.disabled=true;plan.hidden=false;save.hidden=false;if(!p)return;status.textContent='正在校验产品及读取 Plan…';try{const data=await post('whop-templates',{saved_id:chosen.id,product_id:p});if(!active()||g!==generation)return;if(data.product_id!==p||!Array.isArray(data.plans))throw Error('归属不一致');paymentSummaries.clear();for(const item of data.plans){plan.add(new Option(item.id+' · '+String(item.initial_price??'')+' '+String(item.currency||''),item.id));paymentSummaries.set(item.id,item.payment_method_summary);}plan.disabled=false;status.textContent=data.plans.length?'请选择一次性付款 Plan':'没有符合条件的 Plan';}catch{if(active()&&g===generation)status.textContent='Plan 读取失败，原配置未修改。';}});
     plan.addEventListener('change',()=>{save.disabled=!product.value||!plan.value||credentialSyncActive;if(plan.value)showMethods();});
     save.addEventListener('click',async()=>{if(!active()||credentialSyncActive||!product.value||!plan.value||!chosen.revision)return;if(!window.confirm('确认更换 '+chosen.id+' 的产品模板？新结账将按所选模板配置付款方式，实际可用方式仍取决于支付平台及设备。原收款产品、历史订单及店铺关联保持不变，金额以 Shopify 实际报价为准。'))return;credentialSyncActive=true;save.disabled=product.disabled=plan.disabled=load.disabled=true;try{const data=await post('upsert',{kind:'whop',id:chosen.id,confirm:chosen.id,expected_revision:chosen.revision,patch:{template_product_id:product.value,template_plan_id:plan.value}});if(data.success!==true)throw Error('未确认');await syncCredentialViews('whop',chosen.id,data,msg=>{status.textContent=msg;});}catch{if(active())status.textContent='保存未确认，请刷新账户核对，勿重复提交。';}finally{credentialSyncActive=false;await checkWrite();}});
     card.append(title,status,load,product,plan,save);fieldOutput.append(card);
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
         const linkedWhopConfirmed=!result.enabled_whop_id||(Array.isArray(data.whops)&&data.whops.some(w=>w.id===result.enabled_whop_id&&w.fields?.enabled?.value===true&&w.revision===result.enabled_whop_revision));
         if(linkedWhopConfirmed&&(result.deleted===true?!entry:!!entry&&typeof result.expected_revision==='string'&&entry.revision===result.expected_revision)){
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
     await Promise.all([v108Load(confirmed),loadThemeStores(configSnapshot),loadProductionRecoveryStores(configSnapshot)]);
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
   if(typeof refreshMigrationReadiness==='function') void refreshMigrationReadiness();
   if($('accounts').hidden)return;
   try {
     const result=await fetch('/admin/credentials/status',{cache:'no-store',headers:{Authorization:'Bearer '+getToken()}});
     const data=await result.json();
     const ready=result.ok && data.write_enabled===true;
     $('v27save').disabled=!ready||credentialSyncActive;
     refreshAccountSwitches();
     $('v27writeReady').textContent=ready?'加密保存通道已启用':'仅查看模式：需在 Cloudflare 配置独立的管理 API 令牌才可在线保存。';
   }catch{
     $('v27save').disabled=true;refreshAccountSwitches();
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
  '<div class="v27row" id="v108TypeRow"><label><span class="v108-field-title">账户类型</span><select id="v108Kind"><option value="whop">Whop</option><option value="shopify">Shopify</option></select></label>'+
  '</div>'+
  '<div id="v108Inputs" class="v27row"></div>'+
  '<section id="v108IdentityDetails" aria-labelledby="v108IdentityHeading"><h3 id="v108IdentityHeading">自动生成的名称和内部编号 / 可选备注</h3><div class="v27row"><label>内部编号<input id="v108Id" placeholder="自动生成，可修改" autocomplete="off"></label><label>显示名称<input id="v108Name" placeholder="自动读取，可修改"></label></div><div class="v27row"><label>备注（可选，最多160字）<input id="v108Note" maxlength="160" placeholder="用途 / 所属店铺 / 负责人"></label></div></section>'+
  '<p><button type="button" id="v108Add" disabled>安全新增</button></p>'+
  '<p id="v108Feedback" role="status" aria-live="polite"></p></details>';
 $('accounts').insertBefore(accountsPanel,$('v27secrets'));
 const migrationButton=document.createElement('button');
 migrationButton.type='button';migrationButton.textContent='一键迁移账户至 D1';migrationButton.disabled=true;migrationButton.hidden=true;
 const migrationFeedback=document.createElement('p');migrationFeedback.setAttribute('role','status');
 const migrationRefresh=document.createElement('button');migrationRefresh.type='button';migrationRefresh.id='v108D1Refresh';migrationRefresh.textContent='重新检测 D1';migrationFeedback.id='v108D1Status';
 accountsPanel.prepend(migrationFeedback);accountsPanel.prepend(migrationRefresh);accountsPanel.prepend(migrationButton);
 migrationRefresh.addEventListener('click',()=>refreshMigrationReadiness());
 let migrationReadBusy=false;
 async function refreshMigrationReadiness(){
   if(migrationReadBusy||$('accounts').hidden)return;
   migrationReadBusy=true;migrationRefresh.disabled=true;migrationFeedback.textContent='正在只读检查 D1…';
   try {
     const r=await fetch('/admin/credentials/status',{cache:'no-store',headers:{Authorization:'Bearer '+getToken()}});
     const data=await r.json();migrationButton.disabled=!(r.ok&&data.migration_available===true);migrationButton.hidden=!r.ok||data.d1_active===true||data.migration_available!==true;
     migrationFeedback.textContent=!r.ok?'D1 状态读取失败：HTTP '+r.status+'，请重新检测。':data.d1_active?(data.d1_snapshot_readable===true?'D1 已启用；账户快照读取通过 · 版本 '+data.d1_revision+' · Shopify '+data.d1_counts.shopify+' 个 / Whop '+data.d1_counts.whop+' 个。仅验证读取及记录结构，写入和历史迁移一致性需单独验证。':'D1 已启用；账户快照读取尚未验证。'):'D1 配置：数据库 '+(data.d1_binding_ready?'已绑定':'未绑定')+'；加密密钥 '+(!data.d1_key_configured?'未配置（平台存储加密）':data.d1_key_format_valid?'格式正确':'格式错误')+'；当前尚未切换至 D1。';
   } catch {migrationButton.disabled=true;migrationButton.hidden=true;migrationFeedback.textContent='D1 状态读取失败，请重新检查。';}
   finally{migrationReadBusy=false;migrationRefresh.disabled=false;}
 }
 migrationButton.addEventListener('click',async()=>{
   if(!confirm('将当前账户加密复制到独立 D1，并核对全部数据？不会切换存储或删除原配置。'))return;
   migrationButton.disabled=true;
   try {
     const r=await fetch('/admin/credentials/migrate-d1',{method:'POST',cache:'no-store',headers:{Authorization:'Bearer '+getToken(),'Content-Type':'application/json'},body:JSON.stringify({confirm:'MIGRATE_ACCOUNTS'})});
     const data=await r.json();
     migrationFeedback.textContent=r.ok&&data.verified===true?'迁移及完整性验证通过；尚未切换存储。':'迁移未通过，请检查配置及数据一致性。';
   }catch{migrationFeedback.textContent='迁移请求失败，请重新检查。';}
   finally{migrationButton.disabled=true;const result=migrationFeedback.textContent;await refreshMigrationReadiness();migrationFeedback.textContent=result+' '+migrationFeedback.textContent;}
 });
 refreshMigrationReadiness();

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
     CLOUDFLARE_TOKEN_AUTH_FAILED:'Cloudflare 管理令牌认证失败，可能已过期、被撤销或无效。请在 Cloudflare API 令牌页面核实；更换后在 Worker 密钥 CLOUDFLARE_MANAGEMENT_TOKEN 中更新，重新执行只读检测。',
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
   whop:[['api_key','Whop API Key'],['webhook_secret','Webhook Signing Secret'],['account_id','Whop 官方 Account ID (自动获取)'],['product_id','Product ID (自动获取)'],
     ['embed_test_plan_id','测试 Plan（可选）']],
   shopify:[['domain','临时域名'],['client_id','Client ID'],
     ['client_secret','Client Secret'],['deployment_token','Access Token'],['whop_profile','绑定 Whop']]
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
   id:['内部编号从哪里来？','这是你自己创建的管理编号，不需要在 Shopify 或 Whop 查找。Whop 可用 whop_02，Shopify 可用 store_02；同类型不能重复。'],
   account_id:['如何获取 Whop biz_ Account ID？','进入对应环境的 Whop 后台（Sandbox 与正式环境分开）→ 切换正确公司 → Developer / API 设置或公司详情，找到 Company / Account ID（以 biz_ 开头）。必须与创建 API Key 的公司一致。'],
   product_id:['如何获取 Whop Product ID？','Whop 对应环境 → Products → 进入要用于结账的产品 → 查找 Product ID（prod_ 开头）。不要把 Plan ID（plan_）填在这里。'],
   api_key:['正式 API Key 在哪里创建？','Whop 对应环境 → Developer → API Keys，创建该公司所属的密钥，请核对 13 项已联测参考权限，尤其是 Create plans 和 Charge payments。仅使用正式环境密钥；密钥只填写在本页面，不要发在聊天或截图中。'],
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
 v135InsertHelp($('v108Id'),'id');
 const identityLabel=$('v108Id').closest('label'),identityHelp=identityLabel.nextElementSibling;
 const identityField=document.createElement('div');identityField.className='v108-identity-field';
 identityLabel.before(identityField);identityField.append(identityLabel);
 if(identityHelp?.classList.contains('v135-help'))identityField.append(identityHelp);
 function v108Required(label,control,required=true){
   if(!label||!control)return;
   let star=label.querySelector('[data-v108-required]');
   if(!star){star=document.createElement('span');star.dataset.v108Required='true';star.textContent=' *';star.style.cssText='color:#c62828;font-weight:700;margin-left:3px';star.setAttribute('aria-hidden','true');label.insertBefore(star,label.querySelector('input,select'));}
   star.hidden=!required;control.required=required;control.setAttribute('aria-required',String(required));
 }
 function v108Draw(){
   const root=$('v108Inputs');root.replaceChildren();root.dataset.storefrontAuto='';root.dataset.layoutKind=$('v108Kind').value;
   $('v108Environment')?.closest('label')?.remove();$('v108ScopesHelp')?.remove();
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
     const scopesHelp=document.createElement('details');scopesHelp.id='v108ScopesHelp';scopesHelp.className='v135-help';
     const summary=document.createElement('summary');summary.textContent='Access scopes · scopes';
     const instruction=document.createElement('p');instruction.textContent='创建 Shopify 应用时使用的权限参考清单。按应用实际需要批准权限。';
     const scopes=document.createElement('code');scopes.textContent='read_customers,read_orders,read_products,read_themes,unauthenticated_read_product_listings,unauthenticated_write_checkouts,write_app_proxy,write_customers,write_draft_orders,write_orders';
     const copy=document.createElement('button');copy.type='button';copy.textContent='复制 scopes';
     copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(scopes.textContent);v114Toast('scopes 已复制');}catch{v114Toast('复制失败，请手动复制','error');}});
     scopesHelp.append(summary,instruction,scopes,copy);$('v108TypeRow').append(scopesHelp);
     const domain=root.querySelector('input[data-field="domain"]'),client=root.querySelector('input[data-field="client_id"]'),secret=root.querySelector('input[data-field="client_secret"]');
     const bound=root.querySelector('input[data-field="whop_profile"]');
     const storefront=root.querySelector('input[data-field="deployment_token"]');
     const tokenLabel=storefront.closest('label');
     const tokenHelp=tokenLabel.nextElementSibling;
     const tokenNote=document.createElement('p');tokenNote.id='v108StorefrontStatus';tokenNote.style.gridColumn='1/-1';tokenNote.textContent='Storefront API 令牌由程序自动获取或创建，无需手动填写。';tokenLabel.before(tokenNote);tokenLabel.hidden=false;storefront.placeholder='可选：填写 Service Account Access Token';v108Required(tokenLabel,storefront,false);
     const pick=document.createElement('select');pick.id='v108WhopBinding';pick.setAttribute('aria-label','选择已有 Whop 账户');
     const populate=()=>{const selected=bound.value;pick.replaceChildren();const blank=document.createElement('option');blank.value='';blank.textContent='暂不绑定（可稍后关联）';pick.append(blank);const used=new Set((inventory?.stores||[]).map(store=>store.fields?.whop_profile?.value||store.whop_profile).filter(Boolean));for(const entry of inventory?.whops||[]){if(used.has(entry.id))continue;const o=document.createElement('option');o.value=entry.id;o.textContent=(entry.name||entry.id)+' · '+entry.id;pick.append(o);}pick.value=selected;bound.value=pick.value;};
     populate();bound.type='hidden';bound.before(pick);v108Required(bound.closest('label'),pick,false);pick.addEventListener('change',()=>{bound.value=pick.value;});
     for(const input of [domain,client,secret,storefront,bound]){
       const fieldLabel=input.closest('label'),help=fieldLabel.nextElementSibling;
       const pair=document.createElement('div');pair.className='v108-field-pair';
       const fieldTitle=document.createElement('span');fieldTitle.className='v108-field-title';
       for(const node of [...fieldLabel.childNodes])if(node.nodeType===3||node.nodeType===1&&node.hasAttribute('data-v108-required'))fieldTitle.append(node);
       fieldLabel.prepend(fieldTitle);
       fieldLabel.before(pair);pair.append(fieldLabel);
       if(help?.classList.contains('v135-help'))pair.append(help);
     }
     // Place the informational note below the five fields, not between rows.
     root.append(tokenNote);
     const area=document.createElement('div');area.style.gridColumn='1/-1';const button=document.createElement('button');button.type='button';button.id='v108ShopifyDiscover';button.textContent='自动读取店铺资料';const status=document.createElement('p');status.setAttribute('role','status');area.append(button,status);root.append(area);
     let rev=0,autoName='',autoId='';for(const input of [domain,client,secret])input.addEventListener('input',()=>{rev++;button.disabled=false;status.textContent='';tokenLabel.hidden=false;v108Required(tokenLabel,storefront,false);tokenNote.textContent='Storefront API 令牌由程序自动获取或创建，无需手动填写。';root.dataset.storefrontAuto='';if($('v108Name').value===autoName)$('v108Name').value='';if($('v108Id').value===autoId)$('v108Id').value='';autoName='';autoId='';});
     button.addEventListener('click',async()=>{const current=++rev,token=getToken(),payload={domain:domain.value.trim().toLowerCase().replace(/^https?:\/\//,'').replace(/\/+$/,''),client_id:client.value.trim(),client_secret:secret.value.trim()};domain.value=payload.domain;if(!payload.domain||!payload.client_id||!payload.client_secret){status.textContent='请填写域名及应用凭证';return;}button.disabled=true;status.textContent='正在读取店铺资料…';const active=()=>current===rev&&button.isConnected&&token===getToken()&&!$('accounts').hidden;try{const r=await fetch('/admin/credentials/shopify-discover',{method:'POST',cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(payload)});const d=await r.json();if(!active())return;if(!r.ok||!d.ok){status.textContent='读取失败 HTTP '+r.status+'；'+(d.error==='Unauthorized'?'请重新登录管理后台。':'请检查应用安装及认证，'+(d.provider_http_status?'Shopify HTTP '+d.provider_http_status:'未取得上游状态')+'。');return;}if(!$('v108Name').value.trim())$('v108Name').value=autoName=d.shop.name;if(!$('v108Id').value.trim())$('v108Id').value=autoId='store_'+d.shop.domain.split('.')[0].slice(0,50);const available=['available','creation_available'].includes(d.storefront_status);root.dataset.storefrontAuto=available?'true':'';tokenLabel.hidden=false;v108Required(tokenLabel,storefront,false);tokenNote.textContent=available?(d.storefront_status==='creation_available'?'Storefront API 令牌：保存时自动尝试创建。':'Storefront API 令牌：已找到匹配令牌，将在首次保存时从服务端重新读取并保存（不回显）。'):'Storefront API 令牌：待自动处理；若权限不足，请在自检中修复。';status.textContent='店铺已识别：'+d.shop.name+' · '+$('v108Id').value+'。请确认后保存。';}catch{if(active())status.textContent='读取失败，可手动填写。';}finally{if(active())button.disabled=false;}});
   }
   if($('v108Kind').value==='whop'){
     const label=document.createElement('label');
     label.textContent='运行环境';
     const select=document.createElement('select');
     select.id='v108Environment';
     for(const [value,title] of [['production','正式账户']]){
       const opt=document.createElement('option');opt.value=value;opt.textContent=title;select.append(opt);
     }
     label.append(select);$('v108TypeRow').append(label);v108Required(label,select);
     const envTitle=document.createElement('span');envTitle.className='v108-field-title';
     for(const node of [...label.childNodes])if(node.nodeType===3||node.nodeType===1&&node.hasAttribute('data-v108-required'))envTitle.append(node);
     label.prepend(envTitle);label.hidden=true;label.style.setProperty('display','none','important');
     const envNote=document.createElement('p');
     envNote.className='v135-help';envNote.textContent='仅支持正式账户，请使用正式环境的对应凭证。';
     root.append(whopPermissionGuide());
     const key=root.querySelector('input[data-field="api_key"]');
     const account=root.querySelector('input[data-field="account_id"]');
     const product=root.querySelector('input[data-field="product_id"]');
     const plan=root.querySelector('input[data-field="embed_test_plan_id"]');
     const area=document.createElement('div');area.style.gridColumn='1/-1';
     const button=document.createElement('button');button.type='button';button.id='v108WhopDiscover';button.textContent='自动获取账户及产品';
     const feedback=document.createElement('p');feedback.id='v108WhopDiscoveryStatus';feedback.setAttribute('role','status');
     const pickLabel=document.createElement('label');pickLabel.textContent='选择 Whop 产品';
     const pick=document.createElement('select');pick.id='v108WhopProductSelect';pickLabel.hidden=true;pickLabel.append(pick);
     const accountLabel=document.createElement('label');accountLabel.textContent='选择 Whop 商户';
     const accountPick=document.createElement('select');accountPick.id='v108WhopAccountSelect';accountLabel.hidden=true;accountLabel.append(accountPick);
     area.append(button,feedback,accountLabel,pickLabel);
     const webhookLabel=root.querySelector('input[data-field="webhook_secret"]').closest('label');
     (webhookLabel.nextElementSibling?.classList.contains('v135-help')?webhookLabel.nextElementSibling:webhookLabel).after(area);
     const advanced=document.createElement('details');advanced.id='v108WhopManual';advanced.style.gridColumn='1/-1';const summary=document.createElement('summary');summary.textContent='固定测试 Plan（可选）';advanced.append(summary);for(const input of [account,product]){const l=input.closest('label'),help=l.nextElementSibling;input.type='hidden';root.append(input);l.remove();if(help?.classList.contains('v135-help'))help.remove();}for(const input of [plan]){const l=input.closest('label'),help=l.nextElementSibling;advanced.append(l);if(help?.classList.contains('v135-help'))advanced.append(help);}advanced.hidden=true;advanced.style.display='none';root.append(advanced);
     for(const input of [key,root.querySelector('input[data-field="webhook_secret"]')]){
       const fieldLabel=input.closest('label'),help=fieldLabel.nextElementSibling;
       const pair=document.createElement('div');pair.className='v108-field-pair';
       const fieldTitle=document.createElement('span');fieldTitle.className='v108-field-title';
       for(const node of [...fieldLabel.childNodes])if(node.nodeType===3||node.nodeType===1&&node.hasAttribute('data-v108-required'))fieldTitle.append(node);
       fieldLabel.prepend(fieldTitle);fieldLabel.before(pair);pair.append(fieldLabel);
       if(help?.tagName==='DETAILS'&&help.classList.contains('v135-help'))pair.append(help);
     }
     const credentialPairs=[...root.querySelectorAll(':scope > .v108-field-pair')];
     // Isolate both credentials in a dedicated row so other grid children cannot
     // displace either field, and align the inputs independently of help height.
     const credentialsRow=document.createElement('div');credentialsRow.id='v108WhopCredentialsRow';
     credentialsRow.append(...credentialPairs);root.prepend(credentialsRow);
     let revision=0,discovered=false,autoName='',autoId='';
     const reset=()=>{
       revision++;button.disabled=false;pick.replaceChildren();pickLabel.hidden=true;accountPick.replaceChildren();accountLabel.hidden=true;
       if(discovered){account.value='';product.value='';plan.value='';discovered=false;}
       if($('v108Name').value===autoName)$('v108Name').value='';if($('v108Id').value===autoId)$('v108Id').value='';autoName='';autoId='';
       feedback.textContent='';account.readOnly=true;product.readOnly=true;
     };
     key.addEventListener('input',reset);select.addEventListener('change',reset);
     pick.addEventListener('change',()=>{product.value=pick.value;plan.value='';});
     accountPick.addEventListener('change',()=>{revision++;button.disabled=false;account.value='';product.value='';plan.value='';pick.replaceChildren();pickLabel.hidden=true;if($('v108Name').value===autoName)$('v108Name').value='';autoName='';if(accountPick.value)button.click();});
     button.addEventListener('click',async()=>{
       const apiKey=key.value.trim(),environment=select.value,token=getToken(),selectedAccount=accountPick.value;
       if(!apiKey){feedback.textContent='请先填写 Account API Key';return;}
       const current=++revision;
       button.disabled=true;feedback.textContent='正在读取 Whop 账户及产品…';
       const active=()=>current===revision&&button.isConnected&&!$('accounts').hidden&&token===getToken()&&apiKey===key.value.trim()&&environment===select.value;
       try{
         const res=await fetch('/admin/credentials/whop-discover',{method:'POST',cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({environment,api_key:apiKey,...(selectedAccount?{account_id:selectedAccount}:{})})});
         const data=await res.json();
         if(!active())return;
         if(data.reason==='multiple_accounts_require_selection'&&Array.isArray(data.accounts)){account.value='';product.value='';plan.value='';pick.replaceChildren();pickLabel.hidden=true;accountPick.replaceChildren();const blank=document.createElement('option');blank.value='';blank.textContent='请选择商户';accountPick.append(blank);for(const a of data.accounts){const o=document.createElement('option');o.value=a.id;o.textContent=(a.title||a.id)+' · '+a.id;accountPick.append(o);}accountLabel.hidden=false;feedback.textContent='此密钥可访问多个商户，请选择正确商户。';return;}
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
 const onboardingLabels={wallet_domain:'快捷支付域名配置',wallet_https:'付款组件 HTTPS',wallet_file:'Apple Pay 验证文件',wallet_merchant_domain:'当前商户支付域名验证',wallet_google_pay:'Google Pay 模板配置',wallet_apple_pay:'Apple Pay 模板配置',credentials:'五项核心凭证',identity:'Whop 账户与产品自动识别',installation:'Shopify 应用安装',scopes:'Shopify 应用权限',storefront:'Storefront Token 读取验证',whop:'Whop API 连接及归属',proxy:'App Proxy 配置',theme:'Storefront Manager 主题启用',binding:'店铺与 Whop 关联及启用',store_enabled:'Shopify 店铺启用状态',whop_enabled:'关联 Whop 账户启用状态',environment:'付款环境及运行设置',webhook:'Whop Webhook 接收配置',association:'店铺绑定关系',plan:'产品及 Plan 归属',queue:'订单处理队列',routing:'Checkout 跳转配置',sync:'订单同步配置',isolation:'订单归属隔离'};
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
 async function runCompleteOnboarding(id,whopId){
   if(document.body.dataset.v27Mode!=='simple'||$('accounts').hidden)return;
   onboardingUI();onboardingId=id;onboardingKind='complete';$('v108OnboardingHeading').textContent='新店铺完整接入自检';
   const rev=++onboardingRevision,token=getToken();
   if(!onboardingDialog.open)onboardingDialog.showModal();
   onboardingReport.textContent='正在检查 '+id+' …';onboardingRetry.disabled=true;
   const active=()=>rev===onboardingRevision&&token===getToken()&&!$('accounts').hidden&&onboardingDialog.open;
   const get=async path=>{try{const r=await fetch(path,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(45000),headers:{Authorization:'Bearer '+token}});return r.ok?await r.json():null;}catch{return null;}};
   const q='?id='+encodeURIComponent(id);
   try{
     // Reuse existing endpoints. Resolve the saved association from the
     // authoritative report rather than an unsaved dropdown selection.
     const [shop,association,theme,deploy]=await Promise.all([
       get('/admin/onboarding-selfcheck'+q),get('/admin/association-selfcheck'+q),
       get('/admin/theme-compatibility'+q),get('/admin/shopify-deployment-token'+q)]);
     if(!active())return;
     const bound=association?.whop_id;
     const whop=typeof bound==='string'&&bound?await get('/admin/whop-onboarding-selfcheck?id='+encodeURIComponent(bound)):null;
     if(!active())return;
     const unknown=(key,detail)=>({key,state:'unknown',detail});
     const rows=(report,keys)=>keys.map(key=>report?.checks?.find(c=>c.key===key)||unknown(key,'现有自检未返回此项'));
     const groups=[
       ['Shopify 店铺',[
         ...rows(shop,['installation','scopes','storefront','proxy','store_enabled']),
         {key:'theme',state:theme?.theme_embed_state==='pass'?'pass':theme?.theme_embed_state==='pending'?'pending':theme?.theme_manual_confirmed?'manual_confirmed':'unknown',detail:theme?.theme_embed_state==='pass'?'主题组件已核验；不代表实际浏览器跳转已验证':'请在独立 Shopify 自检核对主题组件及操作引导'},
         {key:'deployment_token',state:deploy?.configured===true?'manual':deploy?.configured===false?'pending':'unknown',detail:deploy?.configured===true?'部署凭证已配置，实际发布授权需单独验证':'部署凭证未配置或无法读取'},
         {key:'cart_quote',state:'manual',detail:'商品读取不代表完整购物车运费报价已通过。使用 Shopify 独立自检的购物车验证入口，再核对实际报价。'}],'shopify',id],
       ['Whop 账户',[
         ...rows(whop,['credentials','identity','whop','environment','binding','webhook']),
         {key:'api_permission_review',state:'manual',detail:'创建 Plan、扣款等写权限需独立核对，不发起真实付款。'}],'whop',bound],
       ['店铺关联及订单同步',rows(association,['association','plan','routing','environment','queue','sync','isolation']),'association',id],
       ['实际联测',[{key:'payment_test',state:'manual',detail:'正式付款及 Shopify 建单需要运营人员独立确认，本次不执行。'}],null,null]
     ];
     onboardingReport.replaceChildren();
     const all=groups.flatMap(g=>g[1]),pass=all.filter(c=>c.state==='pass').length;
     const summary=document.createElement('p');summary.textContent=id+' · 自动通过 '+pass+'/'+all.length+' 项；其他项目需配置、核对或人工验证。';onboardingReport.append(summary);
     const progress=document.createElement('progress');progress.max=all.length;progress.value=pass;progress.style.width='100%';onboardingReport.append(progress);
     const names={pass:'已通过',pending:'待配置',unknown:'待确认',manual:'需验证',manual_confirmed:'人工已确认'};
     const extra={deployment_token:'Shopify 部署凭证',cart_quote:'购物车及运费报价',api_permission_review:'Whop API 权限核对',payment_test:'付款及建单联测'};
     for(const [heading,checks,kind,target] of groups){
       const section=document.createElement('section');section.style.cssText='margin:16px 0;padding:10px;border:1px solid #dce5ef;border-radius:8px';
       const title=document.createElement('h3');title.textContent=heading;section.append(title);
       for(const c of checks){
         const row=document.createElement('p');row.style.cssText='margin:8px 0;overflow-wrap:anywhere';
         const strong=document.createElement('strong');strong.textContent=(extra[c.key]||onboardingLabels[c.key]||c.key)+' · '+(names[c.state]||'待确认');
         const detail=document.createElement('div');detail.style.fontSize='12px';detail.textContent=c.detail||'';row.append(strong,detail);section.append(row);
       }
       if(kind&&target){const button=document.createElement('button');button.type='button';button.textContent='打开原有独立自检 / 修复引导';button.addEventListener('click',()=>{if(active())runOnboarding(target,kind);});section.append(button);}
       onboardingReport.append(section);
     }
   }catch{if(active())onboardingReport.textContent='完整自检未完成，请重新检查；不会自动修改账户或发起付款。';}
   finally{if(active())onboardingRetry.disabled=false;}
 }
 async function runOnboarding(id,kind='shopify'){
   if(kind==='complete')return runCompleteOnboarding(id);
   if(document.body.dataset.v27Mode!=='simple'||$('accounts').hidden)return;
   onboardingUI();onboardingId=id;onboardingKind=kind;$('v108OnboardingHeading').textContent=kind==='whop'?'Whop 账户一键自检':kind==='association'?'店铺关联独立检查':'Shopify 店铺一键自检';const rev=++onboardingRevision,token=getToken();
   if(!onboardingDialog.open)onboardingDialog.showModal();
   onboardingReport.textContent='正在检查 '+id+' …';onboardingRetry.disabled=true;
   const active=()=>rev===onboardingRevision&&token===getToken()&&!$('accounts').hidden&&onboardingDialog.open;
   const get=async path=>{try{const r=await fetch(path,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(45000),headers:{Authorization:'Bearer '+token}});return r.ok?await r.json():null;}catch{return null;}};
   try{
     const query='?id='+encodeURIComponent(id);
     const [report,theme,merchantInventory]=await Promise.all([get((kind==='whop'?'/admin/whop-onboarding-selfcheck':kind==='association'?'/admin/association-selfcheck':'/admin/onboarding-selfcheck')+query),kind==='shopify'?get('/admin/theme-compatibility'+query):Promise.resolve(null),kind==='whop'?get('/admin/credentials/inventory'):Promise.resolve(null)]);
     if(!active())return;
     if(!Array.isArray(report?.checks)){onboardingReport.textContent='自检接口不可用，请确认新版已部署或重新登录。';return;}
     const pages=Array.isArray(theme?.pages)?theme.pages:[];
     const hasEmbed=pages.some(p=>p.available===true&&p.app_embed_present===true);
     const allReadable=pages.length>0&&pages.every(p=>p.available===true);
     const checks=kind==='whop'?(report.checks.some(x=>x.key==='api_permission_review')?report.checks:[...report.checks,{key:'api_permission_review',state:'manual',detail:'后端尚未返回权限诊断；不执行真实扣款。'}]):kind!=='shopify'?report.checks:report.checks.filter(x=>['installation','scopes','storefront','proxy','store_enabled'].includes(x.key)).concat([{key:'theme',state:theme?.theme_embed_state==='pass'?'pass':theme?.theme_embed_state==='pending'?'pending':theme?.theme_manual_confirmed?'manual_confirmed':'unknown',detail:theme?.theme_embed_state==='pass'?'已检测到组件启用；未验证浏览器实际跳转':theme?.theme_embed_state==='pending'?'主题配置显示组件未启用':theme?.theme_manual_confirmed?'运营人员已确认，服务端已保存；未通过 API 独立验证':('自动检测无法确认：'+(theme?.admin_theme_check?.status||'主题接口未返回')+' / '+(theme?.admin_theme_check?.configuration?.status||'配置未读取')+'；请在主题编辑器检查')}]);
     const passed=checks.filter(x=>x.state==='pass'||x.state==='manual_confirmed').length;
     onboardingReport.replaceChildren();
     const summary=document.createElement('p');summary.style.fontWeight='700';summary.textContent=id+' · '+passed+'/'+checks.length+' 项通过 · '+(checks.length-passed)+' 项待完成或确认';
     const progress=document.createElement('progress');progress.max=checks.length;progress.value=passed;progress.style.width='100%';onboardingReport.append(summary,progress);
     if(kind==='whop'){
       const entries=merchantInventory?.whops||[];
       const biz=entries.find(w=>w.id===id)?.fields?.account_id?.value;
       if(/^biz_[A-Za-z0-9]+$/.test(biz||'')){
         const group=entries.filter(w=>w.fields?.account_id?.value===biz);
         const detail=document.createElement('p');detail.style.cssText='font-size:12px;overflow-wrap:anywhere';
         detail.textContent='同商户 Whop 账户（'+group.length+' 个）：'+group.map(w=>(w.name||w.id)+' ('+w.id+')').join('、');
         onboardingReport.append(detail);
       }
     }
     const statusNames={pass:'已通过',pending:'待配置',unknown:'待确认',manual:'需手动验证',manual_confirmed:'人工已确认'};
     for(const c of checks){
       if(kind==='whop'&&c.key==='wallet_domain'){const h=document.createElement('h3');h.textContent='快捷支付域名配置';onboardingReport.append(h);}
       const item=document.createElement('div');item.style.cssText='padding:9px 0;border-bottom:1px solid #e5ebf3';
       const title=document.createElement('strong');title.textContent=kind==='whop'&&c.key==='api_permission_review'?'Whop API 权限核对':kind==='whop'&&c.key==='credentials'?'Whop 核心凭证':kind==='whop'&&c.key==='binding'?'Whop 账户启用状态':onboardingLabels[c.key]||c.key;
       const status=document.createElement('span');status.style.cssText='margin-left:8px;font-weight:650;color:'+((c.state==='pass'||c.state==='manual_confirmed')?'#167343':'#a35a12');status.textContent=statusNames[c.state]||'待确认';
       const detail=document.createElement('div');detail.style.cssText='font-size:12px;color:#536579;overflow-wrap:anywhere';detail.textContent=c.detail||'';item.append(title,status,detail);onboardingReport.append(item);if(kind==='whop'&&c.key==='wallet_domain'&&report.wallet_domain_hostname){const copy=document.createElement('button');copy.type='button';copy.textContent='复制域名';copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(report.wallet_domain_hostname);copy.textContent='已复制';}catch{copy.textContent='请手动复制域名';}});item.append(copy);}if(kind==='whop'&&c.key==='api_permission_review')item.append(whopPermissionGuide());if(kind==='association'&&c.key==='environment'&&c.state!=='pass'){
 const guide=document.createElement('p');guide.textContent='请检查当前店铺的 Whop 环境及启用状态。Production：前往正式付款开关，选择当前店铺 '+id+'，核对发布条件和授权后保存；返回重新自检。不会自动开启付款。';
 const jump=document.createElement('button');jump.type='button';jump.textContent='前往正式付款开关';jump.addEventListener('click',()=>{onboardingDialog.close();setReleaseExpanded(true);document.getElementById('productionReleasePanel')?.scrollIntoView({behavior:'smooth',block:'start'});});item.append(guide,jump);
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
       const publicationToolbar=document.createElement('div');publicationToolbar.style.cssText='display:flex;justify-content:flex-end;align-items:center;gap:8px;margin:0 0 8px';
       const publicationToggle=document.createElement('button');publicationToggle.type='button';publicationToggle.setAttribute('aria-controls','shopifyPublicationControls');
       const publicationControls=document.createElement('div');publicationControls.id='shopifyPublicationControls';
       const setPublicationExpanded=expanded=>{publicationControls.hidden=!expanded;publicationControls.style.display=expanded?'':'none';publicationToggle.textContent=expanded?'收起部署设置 ▴':'展开部署设置 ▾';publicationToggle.setAttribute('aria-expanded',String(expanded));};
       publicationToggle.addEventListener('click',()=>setPublicationExpanded(publicationControls.hidden));publicationToolbar.append(publicationToggle);
       const heading=document.createElement('strong');heading.textContent='Shopify 部署凭证（独立配置）';publicationControls.append(heading);
       setPublicationExpanded(!checks.some(c=>c.key==='theme'&&['pass','manual_confirmed'].includes(c.state)));
         const authorization=document.createElement('button');authorization.type='button';authorization.textContent='检测部署授权';
         const statusColors={pending:'#a16207',success:'#167343',error:'#b91c1c'};
         const paintStatus=(element,state)=>{element.style.color=statusColors[state];element.style.fontWeight='600';};
         const authStatus=document.createElement('p');authStatus.setAttribute('role','status');
         authorization.addEventListener('click',async()=>{if(!active())return;authorization.disabled=true;paintStatus(authStatus,'pending');authStatus.textContent='正在检查 GitHub 部署连接…';try{const r=await fetch('/admin/shopify-deployment-authorization'+query,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(50000)});const d=await r.json();if(!active())return;paintStatus(authStatus,d.ok?'success':'error');authStatus.textContent=d.ok?'GitHub Actions 及 Secrets 公钥读取成功；Shopify CLI 授权验证工作流已准备，仍需确认工作流可用、加密凭证传输及实际授权。':('部署连接未通过：'+(d.reason||('Actions '+(d.actions_read?.http_status?'HTTP '+d.actions_read.http_status:(d.actions_read?.reason||'未知'))+'；Secrets '+(d.secrets_public_key_read?.http_status?'HTTP '+d.secrets_public_key_read.http_status:(d.secrets_public_key_read?.reason||'未知')))));if(!d.ok&&d.secrets_public_key_read){const v=d.secrets_public_key_read;authStatus.textContent+='；诊断：'+(v.reason||'未知')+(v.required_permissions?'；接口要求权限：'+v.required_permissions:'')+(v.rate_limit_remaining!=null?'；剩余请求：'+v.rate_limit_remaining:'')+(v.sso_required?'；需要 SSO 授权':'');}}catch{if(active()){paintStatus(authStatus,'error');authStatus.textContent='部署连接检测失败。';}}finally{if(active())authorization.disabled=false;}});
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
         if(!result.ok){paintStatus(verifyStatus,'error');verifyStatus.textContent='验证结果查询未确认：'+(result.reason||'未知')+(result.provider_http_status?' HTTP '+result.provider_http_status:'');if(result.reason==='VERIFICATION_REQUEST_INVALIDATED')storeTicket(null);return;}
         if(result.state==='published'||result.state==='read_verified'||result.state==='failed'){
           paintStatus(verifyStatus,result.state!=='failed'?'success':'error');
           verifyStatus.textContent=result.state==='published'?'Storefront Manager 已发布，Shopify 发布授权已通过。请在主题编辑器开启应用嵌入。':result.state==='read_verified'?'Shopify CLI 应用读取授权已通过；尚未验证实际发布权限。':'Shopify CLI 验证失败，请检查当前应用 Service Account Token 及工作流。';
           if(Number.isSafeInteger(result.run_id)){verifyStatus.append(document.createTextNode('；验证记录编号：'+result.run_id));}
           if(!result.cleanup_confirmed)verifyStatus.append(document.createTextNode('；临时 GitHub Secret 清理未确认，可重新查询。'));else if(result.state==='published'){if(!result.evidence_saved)verifyStatus.append(document.createTextNode('；永久记录尚未确认保存。'));storeTicket({...t,published:true});setPublicationExpanded(false);}else storeTicket(null);
           return;
         }
         paintStatus(verifyStatus,'pending');verifyStatus.textContent=result.state==='running'?'Shopify CLI 授权验证运行中…':'GitHub 工作流等待执行…';
         verifyStatus.append(document.createTextNode('；请求编号：'+t.request_id+(Number.isSafeInteger(result.run_id)?'；运行编号：'+result.run_id:'')+(Number.isSafeInteger(result.lookup_count)?'；已扫描记录：'+result.lookup_count:'')));
         await new Promise(resolve=>setTimeout(resolve,5000));
       }if(active()){paintStatus(verifyStatus,'pending');verifyStatus.textContent='验证查询超时，尚未确认结果。请继续查询原请求，不要重新提交。';}};
       const runVerify=async(mode='verify')=>{if(checking||!active())return;checking=true;verifyButton.disabled=true;publishButton.disabled=true;try{
         let t=readTicket();
         // A completed, cleaned-up publication is history, not a pending request.
         if(t?.published===true){storeTicket(null);t=null;}
         setPublicationExpanded(true);
         if(!t){if(!window.confirm(mode==='publish'?'确认向当前店铺对应的 Shopify 应用发布 Storefront Manager？将创建并发布应用版本，不修改原应用或付款设置。':'将当前应用的已保存部署 Token 加密传输至本项目 GitHub Secrets，并运行只读授权验证？不会发布应用或修改付款。'))return;
           paintStatus(verifyStatus,'pending');verifyStatus.textContent='正在加密写入 GitHub Secrets 并启动验证…';
           const d=await callVerify({action:'start',mode});if(!active())return;
           if(d.request_id&&d.ticket){t={request_id:d.request_id,ticket:d.ticket,mode};storeTicket(t);}
           if(!d.ok){paintStatus(verifyStatus,'error');verifyStatus.textContent='验证启动未确认：'+(d.reason||'未知')+(d.provider_http_status?' HTTP '+d.provider_http_status:'')+'；请勿重复提交。';return;}
         }
         if(t)await poll(t);
       }catch{if(active()){paintStatus(verifyStatus,'error');verifyStatus.textContent='验证请求结果未知，请重新打开自检查询已有任务。';}}finally{checking=false;if(active()){verifyButton.disabled=false;publishButton.disabled=false;}}};
       verifyButton.addEventListener('click',()=>runVerify('verify'));publishButton.addEventListener('click',()=>runVerify('publish'));
       publicationControls.append(authorization,authStatus,deployBox,verifyButton,publishButton);item.append(publicationToolbar,verifyStatus,publicationControls);onboardingReport.append(item);
       const restorePublication=async()=>{try{const r=await fetch('/admin/shopify-onboarding-evidence'+query,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(10000)});const d=await r.json();if(!active())return;if(readTicket()&&!readTicket().published){void runVerify();return;}if(r.ok&&d.publication?.verified===true){setPublicationExpanded(false);paintStatus(verifyStatus,'success');verifyStatus.textContent='Storefront Manager 发布授权已通过（服务端历史验证记录）。';if(Number.isSafeInteger(d.publication.run_id)){verifyStatus.append(document.createTextNode('；验证记录编号：'+d.publication.run_id));}}else if(readTicket()?.published===true){setPublicationExpanded(false);paintStatus(verifyStatus,'pending');verifyStatus.textContent='上次发布已完成；服务端历史记录暂未确认。可展开重新发布。';}}catch{if(active()&&readTicket()&&!readTicket().published)void runVerify();}};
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
     const merchantGroups=new Map();
     for(const entry of data.whops||[]){
       const biz=entry.fields?.account_id?.value;
       if(!/^biz_[A-Za-z0-9]+$/.test(biz||''))continue;
       if(!merchantGroups.has(biz))merchantGroups.set(biz,[]);
       merchantGroups.get(biz).push(entry);
     }
     // Merchant identity alone determines the color on every device.
     // Never depend on browser storage, inventory order or other accounts.
     const merchantColor=biz=>{
       let hash=2166136261;
       for(let i=0;i<biz.length;i++)hash=Math.imul(hash^biz.charCodeAt(i),16777619);
       const slot=hash>>>0,hue=slot%360,saturation=44+(Math.floor(slot/360)%28),lightness=90+(Math.floor(slot/10080)%6);
       return {slot,color:'hsl('+hue+', '+saturation+'%, '+lightness+'%)'};
     };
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
         if(kind==='whop'&&merchantGroups.has(val('account_id'))){
           const merchant=merchantColor(val('account_id'));
           card.style.setProperty('background-color',merchant.color,'important');
           card.dataset.whopMerchantColor=String(merchant.slot);

         }
         const button=document.createElement('button');
         button.type='button';button.textContent='修改备注';
         button.disabled=!v108Writable;
         button.style.margin='0';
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
         remove.style.cssText='margin:0;background:#fff;color:#a11f26;border:1px solid #d7a0a5';
         const usedByStore=kind==='whop'&&(data.stores||[]).some(x=>x.fields?.whop_profile?.value===entry.id);
         remove.disabled=!v108Writable || (kind==='shopify'&&val('enabled')!==false) || usedByStore;
         remove.title=usedByStore?'已绑定 Shopify 店铺，请先解除关联':kind==='shopify'&&val('enabled')!==false?'请先停用账户':'';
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
           finally{credentialSyncActive=false;remove.disabled=!v108Writable || (kind==='shopify'&&val('enabled')!==false) || usedByStore;}
         });
         if(kind==='shopify'){
           const head=document.createElement('div');head.style.cssText='display:flex;align-items:flex-start;gap:10px';
           const info=document.createElement('div');info.style.cssText='flex:1;min-width:0';info.append(title,subtitle);
           const logoBox=document.createElement('div');logoBox.style.cssText='position:relative;flex:0 0 80px;width:80px;height:80px';
           const upload=document.createElement('button');upload.type='button';upload.setAttribute('aria-label','上传或更换结账 Logo');upload.style.cssText='width:80px;height:80px;margin:0;padding:5px;border:1px dashed #8aaecb;border-radius:8px;background:#fff;color:#1767ba;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:4px;font-size:11px';
           const savedLogo=val('checkout_logo');
           const allowedLogo=value=>typeof value==='string'&&/^(?:data:image\/png;base64,[A-Za-z0-9+/]+={0,2}|https:\/\/[^\s<>"']+)$/.test(value);
           if(allowedLogo(savedLogo)){
             const img=document.createElement('img');img.alt='结账 Logo';img.src=savedLogo;img.referrerPolicy='no-referrer';img.style.cssText='max-width:100%;max-height:100%;object-fit:contain';upload.append(img);upload.title='点击更换 Logo';
             img.addEventListener('error',()=>{upload.textContent='Logo 加载失败';},{once:true});
           }else{const plus=document.createElement('span');plus.textContent='＋';plus.style.fontSize='24px';upload.append(plus,document.createTextNode('上传 Logo'));}
           upload.disabled=!v108Writable;
           upload.addEventListener('click',()=>{
             if(credentialSyncActive)return;
             const dialog=document.createElement('dialog');dialog.style.cssText='width:min(440px,92vw);max-height:85vh;overflow:auto;border:1px solid #d8e0eb;border-radius:12px;padding:22px;color:#182d43;background:#fff';
             const add=(tag,txt,parent=dialog)=>{const el=document.createElement(tag);if(txt)el.textContent=txt;parent.append(el);return el;};
             add('h3','设置结账页 Logo').style.margin='0 0 14px';
             const tabs=add('div','');tabs.style.cssText='display:flex;gap:8px;margin-bottom:12px';
             const local=add('button','手动上传',tabs),remote=add('button','图片链接',tabs);local.type=remote.type='button';
             const file=add('input','');file.type='file';file.accept='image/png,image/jpeg,image/webp,image/avif,.avif';
             const url=add('input','');url.type='url';url.placeholder='https://example.com/logo.avif';url.style.cssText='width:100%;box-sizing:border-box';
             const hostHelp=add('div','');hostHelp.style.cssText='margin:6px 0 2px;font-size:12px;color:#64748b;overflow-wrap:anywhere';hostHelp.hidden=true;
             hostHelp.append(document.createTextNode('免费图床：'));
             const hostCopy=add('button','https://postimages.org/',hostHelp);hostCopy.type='button';hostCopy.title='点击复制图床网址';hostCopy.style.cssText='padding:0;margin:0;background:transparent;border:0;color:#1767ba;font-size:12px;text-decoration:underline;cursor:pointer';
             const hostStatus=add('span','',hostHelp);hostStatus.setAttribute('role','status');hostStatus.setAttribute('aria-live','polite');hostStatus.style.marginLeft='6px';
             hostCopy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText('https://postimages.org/');hostStatus.textContent='已复制';hostStatus.style.color='#167447';}catch{hostStatus.textContent='复制失败，请手动复制网址';hostStatus.style.color='#b42318';}});
             add('div','上传图片后，请复制 Direct link（直接链接）并粘贴到上方。',hostHelp).style.marginTop='4px';
             const hint=add('p','PNG / JPG / WebP / AVIF · 最大 5 MB');hint.style.cssText='font-size:12px;color:#64748b';
             const preview=add('div','');preview.style.cssText='display:flex;align-items:center;justify-content:center;height:96px;border:1px dashed #cbd5e1;border-radius:8px;margin:12px 0;background:#f8fafc';
             const img=add('img','',preview);img.alt='Logo 预览';img.referrerPolicy='no-referrer';img.style.cssText='max-width:100%;max-height:90px;object-fit:contain';
             const msg=add('p','');msg.setAttribute('role','status');msg.setAttribute('aria-live','polite');msg.style.cssText='min-height:20px;font-size:13px;overflow-wrap:anywhere';
             const actions=add('div','');actions.style.cssText='display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap';
             const del=add('button','删除 Logo',actions),cancel=add('button','取消',actions),save=add('button','保存 Logo',actions);del.type=cancel.type=save.type='button';del.style.color='#a11f26';del.hidden=!savedLogo;
             let value='',mode='file',generation=0,busy=false,ready=false,closed=false;
             const feedback=(text,error=false)=>{msg.textContent=text;msg.style.color=error?'#b42318':'#167447';};
             const lock=()=>{save.disabled=busy||!ready;del.disabled=busy;cancel.disabled=busy;local.disabled=remote.disabled=file.disabled=url.disabled=busy;};
             const show=valueToShow=>{const seq=++generation;ready=false;value=valueToShow;img.hidden=!value;lock();if(!value){img.removeAttribute('src');return;}img.onload=()=>{if(seq!==generation||closed)return;ready=true;feedback('图片预览成功，可以保存。');lock();};img.onerror=()=>{if(seq!==generation||closed)return;ready=false;feedback('图片无法加载，请检查格式或 HTTPS 链接。',true);lock();};img.src=value;};
             const switchMode=next=>{mode=next;file.hidden=next!=='file';url.hidden=next!=='url';hostHelp.hidden=next!=='url';hostStatus.textContent='';local.style.opacity=next==='file'?'1':'.65';remote.style.opacity=next==='url'?'1':'.65';hint.textContent=next==='file'?'PNG / JPG / WebP / AVIF · 最大 5 MB':'请输入可直接公开访问的 HTTPS 图片地址';feedback('');show('');if(next==='url'&&url.value)url.dispatchEvent(new Event('change'));};
             local.onclick=()=>switchMode('file');remote.onclick=()=>switchMode('url');
             url.addEventListener('input',()=>{const candidate=url.value.trim();if(!candidate){show('');return;}try{const u=new URL(candidate);if(candidate.length>2048||u.protocol!=='https:'||u.username||u.password||u.hash||/[\s<>"']/.test(candidate))throw Error('url');show(candidate);}catch{show('');feedback('请输入有效的 HTTPS 图片地址。',true);}});
             url.addEventListener('change',()=>url.dispatchEvent(new Event('input')));
             file.addEventListener('change',async()=>{
               const selected=file.files?.[0];file.value='';if(!selected)return;show('');const seq=generation;
               if(!(['image/png','image/jpeg','image/webp','image/avif'].includes(selected.type)||(!selected.type&&/\.avif$/i.test(selected.name)))||selected.size>5000000){feedback('请选择不超过 5 MB 的 PNG、JPG、WebP 或 AVIF 图片。',true);return;}
               let bitmap;try{feedback('正在处理图片…');bitmap=await createImageBitmap(selected);if(!bitmap.width||!bitmap.height)throw Error('image');const canvas=document.createElement('canvas');let encoded='';
                 for(const max of [512,384,256,192,128]){const scale=Math.min(1,max/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);encoded=canvas.toDataURL('image/png');if(encoded.length<=100000)break;}
                 if(closed||mode!=='file'||seq!==generation)return;if(encoded.length>100000)throw Error('size');show(encoded);
               }catch{if(!closed&&seq===generation)feedback('无法解码或压缩图片，请换一张图片或更新浏览器。',true);}finally{bitmap?.close();}
             });
             const commit=async next=>{
               if(busy||credentialSyncActive||!v108Writable||!entry.revision)return;busy=true;credentialSyncActive=true;lock();feedback('正在保存 Logo…');
               try{const res=await fetch('/admin/credentials/upsert',{method:'POST',cache:'no-store',headers:{Authorization:'Bearer '+getToken(),'Content-Type':'application/json'},body:JSON.stringify({kind,id:entry.id,confirm:entry.id,expected_revision:entry.revision,patch:{checkout_logo:next}}),signal:AbortSignal.timeout(30000)});const result=await res.json();
                 if(!res.ok||result.success!==true){feedback('保存失败（HTTP '+res.status+'）：'+(typeof result.error==='string'?result.error.slice(0,180):'请重试'),true);return;}
                 const confirmed=await syncCredentialViews(kind,entry.id,result,text=>feedback(text));if(!confirmed){feedback('保存结果尚未确认，请关闭弹窗后刷新核对，勿重复提交。',true);save.disabled=true;return;}
                 v114Toast(next?'Logo 保存成功':'Logo 已删除，恢复默认','success');dialog.close();
               }catch{feedback('网络异常，保存结果未确认，请刷新核对。',true);}finally{busy=false;credentialSyncActive=false;lock();}
             };
             save.onclick=()=>{if(ready)void commit(value);};del.onclick=()=>{if(confirm('删除自定义 Logo 并恢复默认？'))void commit('');};cancel.onclick=()=>dialog.close();dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});dialog.addEventListener('close',()=>{closed=true;generation++;dialog.remove();},{once:true});
             document.body.append(dialog);switchMode(allowedLogo(savedLogo)&&savedLogo.startsWith('https://')?'url':'file');if(allowedLogo(savedLogo)){if(savedLogo.startsWith('https://'))url.value=savedLogo;show(savedLogo);}dialog.showModal();
           });
           logoBox.append(upload);
           head.append(info,logoBox);card.append(head);
         }else card.append(title,subtitle);
         if(kind==='whop'){
           const templateLine=document.createElement('div');templateLine.style.cssText='font-size:12px;overflow-wrap:anywhere';
           const templateId=val('template_product_id'),templatePlan=val('template_plan_id');
           templateLine.textContent='已应用产品模板：'+(templateId&&templatePlan?(val('template_product_name')||templateId):'未设置');
           card.append(templateLine);
           if(templateId&&templatePlan&&!val('template_product_name')){
             const session=getToken();
             void (async()=>{try{
               const response=await fetch('/admin/credentials/whop-discover',{method:'POST',cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+session,'Content-Type':'application/json'},body:JSON.stringify({saved_id:entry.id}),signal:AbortSignal.timeout(90000)});
               const result=await response.json();
               if(!card.isConnected||getToken()!==session||$('accounts').hidden||!response.ok||result.account?.id!==val('account_id'))return;
               const match=result.products?.find(p=>p.id===templateId);
               if(match?.title)templateLine.textContent='已应用产品模板：'+match.title;
             }catch{}})();
           }
         }
         const actions=document.createElement('div');actions.style.cssText='display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:8px';
         actions.append(button,remove);
         if(document.body.dataset.v27Mode==='simple'){const selfcheck=document.createElement('button');selfcheck.type='button';selfcheck.className='v108-onboarding-check';selfcheck.textContent='一键接入自检';selfcheck.style.cssText='margin:0';selfcheck.addEventListener('click',()=>runOnboarding(entry.id,kind));actions.append(selfcheck);}
         card.append(actions);(kind==='shopify'?output:whopOutput).append(card);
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
       const label=document.createElement('label');label.textContent=current?'更换或解除 Whop 关联':'关联 Whop';label.htmlFor='v110WhopChoice-'+store.id;
       const select=document.createElement('select');
       select.id='v110WhopChoice-'+store.id;select.setAttribute('aria-label','为 '+store.id+' 选择 Whop 账户');
       const none=document.createElement('option');none.value='';none.textContent='暂不绑定 / 解除关联';select.append(none);
       for(const whop of whops){
         if(whop.fields?.sandbox?.value===true)continue;
         const option=document.createElement('option');
         option.value=whop.id;
         option.textContent=(whop.name||whop.id)+' ('+whop.id+')';
         select.append(option);
       }
       if(whops.some(w=>w.id===current&&w.fields?.sandbox?.value!==true))select.value=current;
       const notice=document.createElement('span');notice.className='v110muted';
       notice.classList.add('v110binding-feedback');notice.setAttribute('role','status');
       const saveHint='建立或更换关联时自动启用店铺及目标 Whop，保存时同步 Plan ID；不删除旧账户，不自动开启订单同步。动态 Plan 按实际购物车验证。';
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
           '\\n建立或更换关联将自动启用双方并同步 Plan ID，仍须通过 Whop API 验证。不会删除旧 Whop 或自动启用订单同步。'))return;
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
       const associationCheck=document.createElement('button');associationCheck.type='button';associationCheck.textContent='关联账户检查';associationCheck.className='v108-onboarding-check';
       associationCheck.addEventListener('click',()=>runOnboarding(store.id,'association'));
       const routingHeader=document.createElement('div');routingHeader.className='v110binding-actions';
       const complete=document.createElement('button');complete.type='button';complete.className='v108-onboarding-check';complete.textContent='完整接入自检';complete.addEventListener('click',()=>runCompleteOnboarding(store.id));

       const controls=document.createElement('div');controls.className='v110binding-controls';
       const saveWrap=document.createElement('span');saveWrap.className='v110binding-save';saveWrap.tabIndex=0;saveWrap.title=saveHint;
       save.setAttribute('aria-description',saveHint);
       const tooltip=document.createElement('span');tooltip.className='v110binding-tooltip';tooltip.textContent=saveHint;tooltip.setAttribute('role','tooltip');
       saveWrap.append(save,tooltip);controls.append(select);routingHeader.append(associationCheck,saveWrap,complete);
       const bindingHeader=document.createElement('div');
       bindingHeader.style.cssText='display:flex;align-items:baseline;justify-content:space-between;gap:8px;min-width:0';
       heading.style.cssText='min-width:0;overflow-wrap:anywhere';
       currentText.style.cssText='text-align:right;min-width:0;overflow-wrap:anywhere;flex-shrink:0;max-width:46%';
       bindingHeader.append(heading,currentText);
       row.append(bindingHeader,label,controls,notice,routingHeader);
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
     patch.sandbox=false;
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
   const labels={CLOUDFLARE_REQUEST_TIMEOUT:'请求超时',CLOUDFLARE_NETWORK_ERROR:'网络连接失败',CLOUDFLARE_UNEXPECTED_REDIRECT:'接口返回重定向',CLOUDFLARE_RESPONSE_NOT_JSON:'接口返回非 JSON 内容',CLOUDFLARE_TOKEN_AUTH_FAILED:'令牌认证失败（可能过期、撤销或无效）',CLOUDFLARE_PERMISSION_DENIED:'权限不足',CLOUDFLARE_ACCOUNT_OR_WORKER_NOT_FOUND:'账户或 Worker 未找到',CLOUDFLARE_RATE_LIMIT:'请求频率超限',CLOUDFLARE_SETTINGS_READ_OK:'配置读取成功',CLOUDFLARE_CONFIGURATION_MISSING:'管理配置缺失',CLOUDFLARE_BINDING_INVENTORY_INVALID:'绑定列表格式异常'};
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
 function makeExpressStoreControl(store){
   const wrap=document.createElement('div');wrap.style.cssText='padding:12px;margin:10px 0;border:1px solid #dce3ed;border-radius:8px';
   const label=document.createElement('label');label.style.cssText='display:flex;align-items:center;gap:10px;cursor:pointer';
   const sw=document.createElement('input');sw.type='checkbox';sw.setAttribute('role','switch');sw.setAttribute('aria-label','快捷支付开关 '+store.id);
   sw.style.cssText='appearance:none;width:44px!important;height:24px;border:1px solid #94a3b8;border-radius:16px;cursor:pointer;flex:none';
   const caption=document.createElement('strong');caption.textContent='快捷支付开关（Google Pay）';
   const msg=document.createElement('p');msg.setAttribute('role','status');
   let saved=store.production_express_enabled!==false,revision=store.production_express_revision;
   sw.checked=saved;sw.disabled=store.production_express_editable!==true||!revision;
   const paint=()=>{sw.style.background=sw.checked?'#0865d9':'#cbd5e1';sw.style.boxShadow=sw.checked?'inset -18px 0 white':'inset 18px 0 white';};
   paint();label.append(sw,caption);wrap.append(label,msg);
   const explain=()=>{msg.textContent=(saved?'已开启':'已关闭')+'；仅影响当前店铺快捷支付，不改变 Card、ACH、订单同步。'+(store.production_express_global_enabled===true?'':' 全局快捷支付未开启。');};explain();
   sw.addEventListener('change',async()=>{const token=getToken(),next=sw.checked;if(!token||$('accounts').hidden||!revision){sw.checked=saved;paint();return;}sw.disabled=true;paint();msg.textContent='正在保存并核对…';
     try{const r=await fetch('/admin/credentials/upsert',{method:'POST',cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({kind:'shopify',id:store.id,confirm:store.id,expected_revision:revision,patch:{production_express_enabled:next}}),signal:AbortSignal.timeout(30000)});
     const d=await r.json();if(!r.ok||d.success!==true)throw Error('save');
     const read=await fetch('/admin/payment-sync/status',{cache:'no-store',headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(15000)});
     if(!read.ok)throw Error('read');const data=await read.json();const current=data.stores?.find(s=>s.id===store.id);
     if(!current||current.production_express_enabled!==next||current.production_express_revision!==d.expected_revision)throw Error('verify');
     if(token!==getToken()||$('accounts').hidden||!wrap.isConnected)return;
     saved=next;revision=current.production_express_revision;explain();sw.disabled=false;
     }catch{if(token===getToken()&&!$('accounts').hidden&&wrap.isConnected){sw.checked=saved;msg.textContent='保存结果未确认，请刷新正式付款状态后再操作。';}}finally{paint();}
   });return wrap;
 }
 function makeProductionReleaseControl(store){
         const release=document.createElement('div');release.style.cssText='padding:12px;margin:10px 0;border:1px solid #dce3ed;border-radius:8px';
         const heading=document.createElement('strong');heading.textContent='正式付款开关（商户控制）';release.append(heading);
         const example=document.createElement('button');example.type='button';
         const exampleValue='partner-governance@shopify.com_958644444445458771';
         example.textContent='示例（点击复制）：'+exampleValue;
         example.title='仅为格式示例，非已核实授权；请使用真实授权邮件或工单编号。';
         example.setAttribute('aria-label','复制授权参考编号格式示例');
         example.style.cssText='margin-left:10px;padding:3px 8px;border:1px dashed #bdcddd;border-radius:5px;background:#f5f8fc;color:#365575;font-size:12px;cursor:pointer;overflow-wrap:anywhere;white-space:normal;text-align:left;max-width:100%';
         example.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(exampleValue);v114Toast('示例已复制','success');}catch{v114Toast('复制失败，请手动选择示例文字','warning');}});
         release.append(example);
         const label=document.createElement('label');label.style.cssText='display:flex;align-items:center;gap:8px;margin:10px 0';
         const sw=document.createElement('input');sw.type='checkbox';sw.setAttribute('role','switch');sw.setAttribute('aria-label','正式付款开关');
         sw.checked=store.production_release_requested===true||store.production_release_configured===true;sw.disabled=store.production_release_editable!==true;
         const switchText=document.createTextNode(sw.checked?(store.production_release_configured===true?'已配置正式付款与建单':'已保存开启请求，运行条件待满足'):'正式付款关闭');label.append(sw,switchText);release.append(label);
         const gateNames={GLOBAL_ORDER_WRITE_GATE_DISABLED:'全局订单写入已关闭',ORDER_WRITE_GATE_DISABLED:'本店订单写入已关闭'};
         const blockers=document.createElement('p');blockers.textContent='发布条件：'+(Array.isArray(store.production_release_blockers)&&store.production_release_blockers.length?store.production_release_blockers.map(k=>gateNames[k]||k).join('；'):'无已知配置阻碍');release.append(blockers);
         const details=document.createElement('div');details.hidden=true;
         const ref=document.createElement('input');ref.type='text';ref.maxLength=160;ref.placeholder='授权邮件或工单参考编号（勿填写密钥）';ref.setAttribute('aria-label','发布授权参考编号');
         const confirm=document.createElement('label');confirm.style.cssText='display:flex;gap:8px;align-items:flex-start;margin:10px 0';
         const att=document.createElement('input');att.type='checkbox';
         confirm.append(att,document.createTextNode('我确认已取得本店铺正式付款和替代结账所需的权限，由我负责正式发布。'));
         const save=document.createElement('button');save.type='button';save.textContent='保存正式发布配置';
         const msg=document.createElement('p');msg.setAttribute('role','status');
         details.append(ref,confirm,save);release.append(details,msg);
         const note=document.createElement('p');note.textContent='开启后可能产生真实扣款与正式订单。系统只记录商户确认，不独立核实授权。关闭前请确认没有待处理的付款或建单。不会修改 Checkout 跳转。';release.append(note);
         const retry=document.createElement('button');retry.type='button';retry.textContent='重新应用本店正式付款';
         retry.hidden=!(sw.checked&&!store.production_release_configured&&store.production_release_editable);
         release.append(retry);
         retry.addEventListener('click',()=>{sw.checked=true;void saveRelease(true);});
         let original=sw.checked;
         sw.addEventListener('change',()=>{details.hidden=false;ref.hidden=!sw.checked;confirm.hidden=!sw.checked;att.checked=false;ref.value='';msg.textContent='尚未保存，当前线上状态未改变。';});
         save.addEventListener('click',()=>void saveRelease(false));
         async function saveRelease(reapply){
           const t=getToken(),enabled=sw.checked;if(!t||$('accounts').hidden)return;
           if(enabled&&!reapply&&(!att.checked||ref.value.trim().length<8)){msg.textContent='请确认实际发布权限并填写参考编号。';return;}
           if(!window.confirm((enabled?'仅为以下店铺启用正式付款和自动建单：':'关闭正式付款和自动建单：')+store.shop+'？'))return;
           save.disabled=true;retry.disabled=true;sw.disabled=true;
           try{
             const body={store_id:store.id,enabled,confirm:store.shop,...(reapply?{reapply:true}:enabled?{approval_reference:ref.value.trim(),merchant_attestation:true}:{})};
             const r=await fetch('/admin/production-release',{method:'POST',cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify(body)});
             const data=await r.json();
             if(!r.ok||data.configuration_update_accepted!==true)throw Error(releaseDiagnosticText(data,r.status));
             msg.textContent='Cloudflare 已接受配置更新，请刷新付款与订单同步状态确认生效。未发起扣款或建单。';details.hidden=true;original=enabled;switchText.textContent=enabled?'已提交开启，请刷新核对':'已提交关闭，请刷新核对';await loadProductionRelease();
           }catch(error){sw.checked=original;msg.textContent='保存未确认：'+String(error.message||'请求失败')+'。请刷新状态后再操作。';}
           finally{save.disabled=false;retry.disabled=false;sw.disabled=false;}
         }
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
 const diagnosticBtn=document.createElement('button');diagnosticBtn.type='button';diagnosticBtn.textContent='检测 Cloudflare 配置权限（只读）';diagnosticBtn.style.marginLeft='0';
 const diagnosticOutput=document.createElement('p');diagnosticOutput.setAttribute('role','status');diagnosticOutput.style.cssText='overflow-wrap:anywhere;white-space:pre-wrap';
 // Non-sensitive, browser-local maintenance reminder. Never store a token here.
 function managementTokenDateStatus(value,today){
   if(!value)return '尚未记录到期日期。';
   if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return '到期日期格式无效。';
   const date=Date.parse(value+'T00:00:00Z'),base=Date.parse(today+'T00:00:00Z');
   if(!Number.isFinite(date)||!Number.isFinite(base)||new Date(date).toISOString().slice(0,10)!==value)return '到期日期格式无效。';
   const days=Math.round((date-base)/86400000);
   if(days<0)return '记录的到期日期已过，请核实并更换令牌。';
   if(days===0)return '记录的到期日期为今天，请及时更换令牌。';
   return (days<=30?'即将到期：':'记录的到期日期：')+value+'（剩余 '+days+' 天）';
 }
 const tokenDateKey='v27-cloudflare-management-expiry-date';
 const tokenGuide='更换方法：Cloudflare 控制台 → 用户设置 → API 凭据 → API 令牌；创建仅限当前账户、具备必要权限的令牌。在当前 Worker 的设置 → 运行时变量和密钥中替换 CLOUDFLARE_MANAGEMENT_TOKEN，重新进行只读权限检测；成功后再撤销旧令牌。不要在此页面输入令牌值。';
 const tokenBox=document.createElement('details');tokenBox.className='v135-help';
 const tokenTitle=document.createElement('summary');tokenTitle.textContent='Cloudflare 管理令牌到期提醒';
 const tokenDateLabel=document.createElement('label');tokenDateLabel.textContent='到期日期（手动记录）：';
 const tokenDateInput=document.createElement('input');tokenDateInput.type='date';tokenDateInput.setAttribute('aria-label','Cloudflare 管理令牌到期日期');
 try{tokenDateInput.value=localStorage.getItem(tokenDateKey)||'';}catch{}
 tokenDateLabel.append(tokenDateInput);
 const tokenDateStatus=document.createElement('p');tokenDateStatus.setAttribute('role','status');
 const tokenDateNote=document.createElement('p');tokenDateNote.textContent='日期仅保存在当前浏览器，并非 Cloudflare 验证的有效期；提前30天提醒。更换令牌后请更新日期。';
 const tokenGuideText=document.createElement('p');tokenGuideText.textContent=tokenGuide;
 function renderTokenDate(){
   const n=new Date(),today=String(n.getFullYear())+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');
   const status=managementTokenDateStatus(tokenDateInput.value,today);
   tokenDateStatus.textContent=status;
   tokenTitle.textContent='Cloudflare 管理令牌到期提醒 · '+status;
   if(/即将到期|已过|为今天/.test(status))tokenBox.open=true;
 }
 tokenDateInput.addEventListener('change',()=>{renderTokenDate();try{if(tokenDateInput.value)localStorage.setItem(tokenDateKey,tokenDateInput.value);else localStorage.removeItem(tokenDateKey);}catch{tokenDateStatus.textContent+='（浏览器未能保存记录）';}});
 tokenBox.append(tokenTitle,tokenDateLabel,tokenDateStatus,tokenDateNote,tokenGuideText);
 renderTokenDate();
 window.addEventListener('focus',renderTokenDate);

 diagnosticBtn.addEventListener('click',async()=>{
   const token=getToken();if(!token||$('accounts').hidden)return;
   diagnosticBtn.disabled=true;diagnosticOutput.textContent='正在读取 Cloudflare 配置接口…';
   try{
     const r=await fetch('/admin/production-release/diagnostic',{cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+token}});
     const d=await r.json();
     if(getToken()===token&&!$('accounts').hidden){diagnosticOutput.textContent=releaseDiagnosticText(d,r.status)+'。此检测未保存配置、未开启付款。';if(d.reason==='CLOUDFLARE_TOKEN_AUTH_FAILED'||d.cloudflare_http_status===401){tokenBox.open=true;diagnosticOutput.textContent+=' '+tokenGuide;}renderTokenDate();}
   }catch{if(getToken()===token&&!$('accounts').hidden)diagnosticOutput.textContent='后台诊断接口请求失败，未收到可解析结果。';}
   finally{diagnosticBtn.disabled=false;}
 });
 const releaseToolbar=document.createElement('div');releaseToolbar.style.cssText='display:flex;align-items:center;justify-content:flex-start;gap:8px;flex-wrap:wrap';
 const releaseFold=document.createElement('button');releaseFold.type='button';releaseFold.setAttribute('aria-controls','productionReleaseContent');
 const releaseContent=document.createElement('div');releaseContent.id='productionReleaseContent';
 const setReleaseExpanded=expanded=>{releaseContent.hidden=!expanded;releaseFold.textContent=expanded?'收起 ▴':'展开 ▾';releaseFold.setAttribute('aria-expanded',String(expanded));};
 releaseFold.addEventListener('click',()=>setReleaseExpanded(releaseContent.hidden));
 releaseToolbar.append(releaseReload,diagnosticBtn);
 const releaseSpacer=document.createElement('span');releaseSpacer.style.flex='1';releaseToolbar.append(releaseSpacer,releaseFold);
 releaseContent.append(releaseOutput);
 const githubBox=document.createElement('details');githubBox.className='v135-help';
 const githubTitle=document.createElement('summary');
 const githubDate=document.createElement('input');githubDate.type='date';githubDate.setAttribute('aria-label','GitHub 部署令牌到期日期');
 const githubKey='v27-github-deploy-expiry-date';
 try{githubDate.value=localStorage.getItem(githubKey)||'';}catch{}
 const githubLabel=document.createElement('label');githubLabel.textContent='到期日期（手动记录）：';githubLabel.append(githubDate);
 const githubNote=document.createElement('p');githubNote.textContent='日期仅保存在当前浏览器，并非 GitHub 验证的有效期；提前30天提醒。更换令牌后更新日期。';
 const githubBtn=document.createElement('button');githubBtn.type='button';githubBtn.textContent='检测 GitHub 令牌权限（只读）';
 const githubOutput=document.createElement('p');githubOutput.setAttribute('role','status');githubOutput.style.overflowWrap='anywhere';
 function renderGithubDate(){const n=new Date(),today=String(n.getFullYear())+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');const status=managementTokenDateStatus(githubDate.value,today);githubTitle.textContent='GitHub 部署令牌权限及到期提醒 · '+status;if(/即将到期|已过|为今天/.test(status))githubBox.open=true;}
 githubDate.addEventListener('change',()=>{renderGithubDate();try{if(githubDate.value)localStorage.setItem(githubKey,githubDate.value);else localStorage.removeItem(githubKey);}catch{githubOutput.textContent='浏览器未能保存日期。';}});
 githubBtn.addEventListener('click',async()=>{const token=getToken();if(!token||$('accounts').hidden)return;githubBtn.disabled=true;githubOutput.textContent='正在检测…';try{const r=await fetch('/admin/github-token-diagnostic',{cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+token}});const d=await r.json();if(getToken()!==token||$('accounts').hidden)return;const format=v=>v?'HTTP '+(v.http_status??'未知')+' / '+v.reason+(v.required_permissions?' / 要求权限 '+v.required_permissions:''): '未检测';githubOutput.textContent=(d.reason||('Actions：'+format(d.actions_read)+'；Contents：'+format(d.contents_read)+'；Metadata：'+format(d.metadata_read)+'；Secrets：'+format(d.secrets_public_key_read)+'；验证工作流：'+format(d.verification_workflow)))+'。仅验证读取权限，未验证写入权限。';}catch{if(getToken()===token&&!$('accounts').hidden)githubOutput.textContent='检测请求失败。';}finally{githubBtn.disabled=false;}});
 githubBox.append(githubTitle,githubLabel,githubNote,githubBtn,githubOutput);renderGithubDate();window.addEventListener('focus',renderGithubDate);
 releaseSection.append(releaseHeading,releaseHelp,releaseToolbar,diagnosticOutput,tokenBox,githubBox,releaseContent);
 setReleaseExpanded(false);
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
         row.append(makeProductionReleaseControl(store),makeExpressStoreControl(store));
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
       envLine.textContent='当前关联环境：'+(store.checkout_environment==='production'?'正式账户':'未绑定有效正式账户');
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
           preview.disabled=true;panel.hidden=false;panel.textContent='正在验证正式 Whop 账户、Shopify 权限及付款组件…';
           const read=async path=>{
             const response=await fetch(path,{method:'GET',cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+adminToken}});
             const data=await response.json();
             if(!response.ok)throw Error('HTTP '+response.status+(typeof data.reason==='string'?' · '+data.reason:''));
             return data;
           };
           const suffix='?id='+encodeURIComponent(store.id);
           const [accountResult,componentResult]=await Promise.allSettled([
             read('/admin/production-preflight'+suffix),
             read('/admin/payment-element-preview-link?mode=production_preview&store_id='+encodeURIComponent(store.id))
           ]);
           try{
             if(run!==previewGeneration||$('accounts').hidden||getToken()!==adminToken){panel.replaceChildren();panel.hidden=true;return;}
             panel.replaceChildren();
             const h=document.createElement('h3');h.textContent='Production · 管理员只读预览';panel.append(h);
             const line=(label,value)=>{const p=document.createElement('p');p.textContent=label+'：'+value;panel.append(p);};
             const state=v=>v===true?'通过':v===false?'未通过':'未验证';
             const account=accountResult.status==='fulfilled'?accountResult.value:null;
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
             line('正式动态结账','按实际购物车金额验证；本入口不提交付款、不创建订单');
             const component=componentResult.status==='fulfilled'?componentResult.value:null;
             if(component?.ok===true&&component.environment==='production'&&component.payment_submission_enabled===false){
               try{
                 const url=new URL(component.preview_url);
                 if(migrationPreviewOrigin!==null&&url.origin===migrationPreviewOrigin&&url.pathname==='/'&&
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
                 if(migrationPreviewOrigin===null||dest.origin!==migrationPreviewOrigin||dest.pathname!=='/'||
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

 // Production recovery is independent of the retired Sandbox business lab.
 const lab=document.createElement('section');
 lab.id='v165productionRecovery';
 lab.style.cssText='border:1px solid #dce3ed;padding:16px;border-radius:12px;background:#fff;margin:12px 0';
 $('accounts').insertBefore(lab,container);
 lab.hidden=!professional;
 const prodRecovery=document.createElement('div');
 prodRecovery.style.cssText='padding:12px;border:1px solid #dce3ed;border-radius:8px;margin:12px 0';
 prodRecovery.innerHTML='<h3>Production 正式付款与订单恢复</h3><p>仅核验已有付款，不会扣款。正式订单恢复使用原始 Shopify 结账记录。</p>'+
   '<label>正式店铺 <select id="v165store" style="min-width:220px"></select></label> '+
   '<label>付款 ID <input id="v165payment" placeholder="pay_..." autocomplete="off"></label> '+
   '<button type="button" id="v165diagnose">正式订单同步诊断</button> '+
   '<button type="button" id="v165recover" disabled>核验并恢复已付款订单</button>'+
   '<pre id="v165result" role="status" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>';
 lab.prepend(prodRecovery);
 const prodSelect=$('v165store'),prodPay=$('v165payment'),prodResult=$('v165result'),prodRecover=$('v165recover');
 let verifiedRecovery=null;
 const clearRecovery=()=>{verifiedRecovery=null;prodRecover.disabled=true;};
 prodSelect.addEventListener('change',clearRecovery);prodPay.addEventListener('input',clearRecovery);
 const runRecovery=async action=>{
   const store=prodSelect.value,payment=prodPay.value.trim(),b=$('v165diagnose');
   if(!store||!/^pay_[A-Za-z0-9]{1,100}$/.test(payment)){prodResult.textContent='请选择正式店铺并填写有效付款 ID。';return;}
   if(action==='recover'&&(!verifiedRecovery||verifiedRecovery.store!==store||verifiedRecovery.payment!==payment||!confirm('恢复此笔已付款 Shopify 订单？不会再次扣款。')))return;
   clearRecovery();b.disabled=true;prodResult.textContent='正在核验…';
   try{
     const response=await fetch('/admin/production-order-recovery',{method:'POST',cache:'no-store',headers:{Authorization:'Bearer '+getToken(),'Content-Type':'application/json'},body:JSON.stringify({store_id:store,payment_id:payment,action,confirm:action==='recover'?payment:null})});
     const data=await response.json();prodResult.textContent=JSON.stringify(data,null,2);
     if(action==='diagnose'&&response.ok&&data.ok===true&&data.shopify_order_created!==true&&prodSelect.value===store&&prodPay.value.trim()===payment){verifiedRecovery={store,payment};prodRecover.disabled=false;}
   }catch{prodResult.textContent='请求结果未确认，请先重新运行只读诊断。';}finally{b.disabled=false;}
 };
 $('v165diagnose').addEventListener('click',()=>void runRecovery('diagnose'));
 prodRecover.addEventListener('click',()=>void runRecovery('recover'));
 async function loadProductionRecoveryStores(snapshot=null){
   if($('accounts').hidden)return;
   clearRecovery();
   try{
     const res=Array.isArray(snapshot?.stores)?null:await fetch('/admin/config',{
       headers:{Authorization:'Bearer '+getToken()},cache:'no-store'});
     if(res&&!res.ok)throw Error();
     const data=res?await res.json():snapshot;
     if($('accounts').hidden)return;
     const previousProd=prodSelect.value;prodSelect.replaceChildren();
     const production=new Set((data.whops||[]).filter(w=>w.sandbox===false&&w.enabled===true).map(w=>w.id));
     for(const st of data.stores||[]){
       if(st.enabled!==true||!production.has(st.whop_profile))continue;
       const opt=document.createElement('option');opt.value=st.id;opt.textContent=(st.name||st.id)+' · '+st.domain;prodSelect.append(opt);
     }
     if(previousProd&&Array.from(prodSelect.options).some(o=>o.value===previousProd))prodSelect.value=previousProd;
     prodResult.textContent=prodSelect.options.length?'请选择正式店铺并填写 pay_ ID。':'暂无已启用正式关联店铺。';
   }catch{prodSelect.replaceChildren();prodResult.textContent='读取正式店铺失败，请重新登录或刷新配置';}
 }
 if(loginSection)new MutationObserver(()=>{
   if(!$('accounts').hidden)loadProductionRecoveryStores();
   else{clearRecovery();prodSelect.replaceChildren();prodPay.value='';prodResult.textContent='';}
 }).observe($('accounts'),{attributes:true,attributeFilter:['hidden']});
 if(!$('accounts').hidden)loadProductionRecoveryStores();
 // Three task-specific tabs reuse the existing authorized API and saved records.
 const credentialWorkspace=document.createElement('div');
 credentialWorkspace.id='v109credentialWorkspace';
 credentialWorkspace.style.cssText='padding:12px;margin:12px 0;border:1px solid #dce3ed;background:#fff;border-radius:12px';
 const credentialNav=document.createElement('div');
 credentialNav.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px';
 const addDetails=accountsPanel.querySelector('details:has(#v108Kind)');
 const addPanel=document.createElement('section');addPanel.id='v108AddAccountPanel';addPanel.append(addDetails);addDetails.open=true;
 const tabViews={accounts:accountsPanel,keys:container,add:addPanel};
 const tabTitles={accounts:'账户管理 · 创建/删除',keys:'密钥与备注 · 更新',add:'添加店铺 / Whop'};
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
 $('accounts').insertBefore(credentialWorkspace,container);
 credentialWorkspace.append(credentialNav,accountsPanel,container,addPanel);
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

   // Keep the existing three-tab credential editor fully functional.
   credentialWorkspace.classList.add('v130-section');
   const credentialHeading=document.createElement('h2');
   credentialHeading.textContent='账户、密钥与店铺绑定管理';
   credentialWorkspace.prepend(credentialHeading);
   // Consistent section order for the entire professional page.
   const oldDiagnostics=root.querySelector('.v125-diagnostic-zone');
   const ordered=[releaseSection,overview,syncSection,connections,oldDiagnostics,lab,
     credentialWorkspace];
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
   help($('v27id'),'如何找到需要更新的账户？',
     '先选账户类型，再从系统已经读取的账户列表选择。修改密钥时不回显旧值；无需将任何密钥发送到聊天或写入公开仓库。');
   help($('v27confirm'),'为什么需要再次选择账户 ID？',
     '从下拉框选择与上方一致的内部账户编号，无需手动输入。两次选择必须一致，防止误更新其他账户。');
   // Replace earlier sparse shortcuts with complete full-page navigation.
   const nav=$('v125quickNav');
   if(nav){
     nav.replaceChildren();
     for(const [label,id] of [
       ['正式付款开关','productionReleasePanel'],['概览','v130-overview'],['连接检测','v130-connections'],
       ['综合诊断','cartInput'],['正式订单诊断','v165productionRecovery'],
       ['Production 结账测试','v29paymentSync'],
       ['账户密钥','v109credentialWorkspace'],
       ['账户安全','v28passwordSettings']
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
   'v110Whop':['Whop 收款账户','管理正式 Whop 账户，查看现有配置。'],
   'v110Associations':['店铺关联','维护店铺与 Whop 账户的对应关系。'],
   'v27secrets':['密钥与备注','沿用原有安全编辑流程，不回显旧密钥。'],
   'v109credentialWorkspace':['账户管理','使用现有新增、密钥和关联表单。'],
   'productionReleasePanel':['正式付款开关','管理商户正式发布配置及只读权限诊断。'],
   'v29paymentSync':['付款与订单同步','查看实际配置状态、只读预检及原有模拟工具。'],
   'v130-connections':['连接检测','按店铺与 Whop 账户检查连接。'],
   'cartInput':['综合诊断','全部原有综合检测、商品、订单与支付诊断。'],
   'v165productionRecovery':['正式订单诊断','核验已存在的正式付款与订单记录，不会再次扣款。'],
   'v28passwordSettings':['账户安全','管理登录密码、两步验证及受信任设备。'],
   'themeCompatibilityPanel':['Shopify 主题兼容','检查店铺发布主题与结账相关配置。'],
   'all':['全部功能','完整的原有工作台，所有模块仍可按顺序查看。']
 };
 const selectWorkspace=id=>{
   if(!professional){
     root.dataset.simpleSecurity=id==='v28passwordSettings'?'true':'false';
     pageTitle.dataset.simpleSecurity=root.dataset.simpleSecurity;
     if(id!=='v28passwordSettings')return;
   }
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
   if(professional||id==='v28passwordSettings'){window.scrollTo({top:0,behavior:'instant'});return;}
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
 // The account registry association column is the only binding workspace.
 navItem('正式付款开关','card','productionReleasePanel');
 if(professional){navItem('主题兼容检测','settings','themeCompatibilityPanel');}
 sidebar.append(menu);
 const existingQuick=$('v125quickNav');
 if(existingQuick){
   caption(sidebar,'专业调试');
   sidebar.append(existingQuick);
   const duplicates=new Set(['productionReleasePanel','v130-overview','v109credentialWorkspace','v28passwordSettings']);
   const quickIcons={ 'v130-connections':'link',cartInput:'settings',v165productionRecovery:'card',v29paymentSync:'card',v28passwordSettings:'key' };
   for(const button of existingQuick.querySelectorAll('button')){
     const id=button.dataset.managerTarget;
     if(duplicates.has(id))button.remove();
     else if(quickIcons[id])button.insertAdjacentHTML('afterbegin',glyph(quickIcons[id]));
   }
   // Capture selects the view before the original read-only navigation handler.
   existingQuick.addEventListener('click',event=>{
     const button=event.target.closest('button');if(!button||$('accounts').hidden)return;
     activate(button);selectWorkspace(button.dataset.managerTarget);
   },true);
 }
 const securityNav=navItem('账户安全','key','v28passwordSettings');
 sidebar.append(securityNav);
 const footer=document.createElement('div');footer.className='manager-ui-footer';
 const footerMode=document.createElement('div');footerMode.textContent=professional?'专业调试 · 完整功能与 JSON 结果':'精简管理 · 账户与关联设置';
 const footerVersion=document.createElement('div');footerVersion.id='managerUiVersion';footerVersion.textContent='管理中心版本 '+(document.body.dataset.managerVersion||'未识别');
 footer.append(footerMode,footerVersion);sidebar.append(footer);
 main.before(sidebar);activate(first);
 const sidebarToggle=document.createElement('button');sidebarToggle.type='button';sidebarToggle.id='managerUiSidebarToggle';sidebarToggle.setAttribute('aria-controls','managerUiSidebar');
 const sidebarPreference='manager_sidebar_collapsed_v2_'+(professional?'professional':'simple');
 let sidebarCollapsed=!professional;try{const saved=localStorage.getItem(sidebarPreference);if(saved==='true'||saved==='false')sidebarCollapsed=saved==='true';}catch{}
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

 for(const [id,kind,icon,label] of [['v110Shopify','shopify','store','+ 添加店铺'],['v110Whop','whop','whop','+ 添加 Whop'],['v110Associations',null,'link',null]]){
   const col=$(id)?.closest('.v110column'),heading=col?.querySelector('h3');
   if(!col||!heading)continue;
   const toolbar=document.createElement('div');toolbar.className='manager-ui-column-head';
   heading.before(toolbar);toolbar.append(heading);heading.insertAdjacentHTML('afterbegin',glyph(icon));
   if(!kind||!addDetails)continue;
   const button=document.createElement('button');button.type='button';button.className='manager-ui-add';button.textContent=label;
   button.addEventListener('click',()=>{
     if($('accounts').hidden)return;
     openCredentialTab('add');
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
export function enhanceAdminHtml(html,version) {
  // Callbacks avoid JS String.replace interpreting $&, $' and $$ in embedded scripts.
  const safeVersion=typeof version==='string'&&/^V?[0-9]+(?:\.[0-9]+){1,3}$/.test(version)?version:'unknown';
  return html.replace('<body>',()=>'<body data-manager-version="'+safeVersion+'">').replace('</head>',()=>EXTRA_CSS+'</head>')
    .replace('</body>',()=>EXTRA_JS+'</body>');
}
