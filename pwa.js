'use strict';
const VERSION="2.0-web1";
// ---------- PDF ----------
let pdfFile=null;
async function offerPdf(name,html){try{const blob=await buildPdf(html);pdfFile=new File([blob],name.replace(/[\\/:*?"<>|]+/g,"-")+".pdf",{type:"application/pdf"});
  $("pst").textContent="";$("pdfgo").textContent=tr("pdfReady",pdfFile.name);$("pdfgo").hidden=false;await deliver(pdfFile)}
 catch(e){console.error(e);$("pst").textContent=tr("pdfFail")}}
$("pdfgo").onclick=()=>pdfFile&&deliver(pdfFile);
const dropPdf=()=>{pdfFile=null;$("pdfgo").hidden=true};
$("pieces").addEventListener("click",e=>{if(e.target.dataset.pick!==undefined||e.target.dataset.rm!==undefined)dropPdf()});
$("selall").addEventListener("click",dropPdf);$("lang").addEventListener("click",dropPdf);

// ---------- ciorna: iOS închide aplicațiile din fundal ----------
const keepDraft=()=>{try{readForm();stash();drafts[PART.type]=PART;Store.write("draft.json",JSON.stringify({type:PART.type,drafts}))}catch(e){console.error(e)}};
addEventListener("pagehide",keepDraft);document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")keepDraft()});
{const d=load("draft.json",null),secOk=s=>s&&Array.isArray(s.L)&&s.L.length>=2&&s.L.length<=9&&s.L.every(v=>v===null||Number.isFinite(v))&&["A","S"].every(k=>Array.isArray(s[k])&&s[k].length===s.L.length-1&&s[k].every(Number.isFinite))&&Array.isArray(s.V);
 const ok=(p,t)=>p&&p.type===t&&typeof p.name==="string"&&validHead(p)&&secOk(p)&&Array.isArray(p.E)&&p.E.length<=4&&p.E.every(e=>e&&typeof e.on==="string"&&Number.isFinite(e.a))&&(t==="profile"||(secOk(p.c)&&secOk(p.l)&&["c","l"].includes(p.side)));
 if(d&&d.drafts){for(const t of["profile","panel"])if(ok(d.drafts[t],t))drafts[t]=d.drafts[t];PART=drafts[d.type==="panel"?"panel":"profile"];form()}}

// ---------- instalare, mers fără internet, actualizare ----------
const installed=navigator.standalone===true||matchMedia("(display-mode: standalone)").matches;
$("install").hidden=!IOS||installed||Store.read("hint")==="1";
$("insHide").onclick=()=>{Store.write("hint","1");$("install").hidden=true};
navigator.storage?.persist?.().catch(()=>{});
let offline=false,wanted=false;
const showVer=()=>$("ver").textContent=tr("version",VERSION)+(offline?" · "+tr("offOk"):"");
showVer();$("lang").addEventListener("click",showVer);
if("serviceWorker" in navigator){
 navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).catch(e=>console.error(e));
 navigator.serviceWorker.ready.then(()=>{offline=true;showVer()});
 navigator.serviceWorker.addEventListener("controllerchange",()=>{if(wanted){keepDraft();location.reload()}})}
$("upd").onclick=async()=>{const say=k=>$("ver").textContent=tr(k);
 try{const reg=await navigator.serviceWorker.getRegistration();if(!reg)throw 0;
  const r=await fetch("sw.js?t="+Date.now(),{cache:"no-store"});
  if(!r.ok)throw 0;
  if((await r.text()).includes(`"caiet-${VERSION}"`)){say("updNone");return}
  say("updNew");wanted=true;await reg.update()}
 catch{say("updNet")}};
