'use strict';
// Editorul: profilul e în centru; se alege o latură, i se pune cota jos. „Desenează” adaugă puncte cu degetul.
let dOn=false,dv={x:0,y:0,w:200},dHist=[],dFor=null,dLast={t:0,i:-1};
const svgD=$("pad"),NOM=50;
const turnOf=i=>180-PART.A[i];
function corr(i){const b=[i-1,i].filter(j=>j>=0&&j<PART.A.length),one=j=>PART.th*Math.tan(Math.min(turnOf(j),90)*R/2);
 if(b.length===2&&PART.S[b[0]]!==PART.S[b[1]])return one(b[0]);return b.reduce((u,j)=>u+one(j),0)}
const shownLen=i=>PART.L[i]===null?null:+(PART.L[i]-(PART.inside?corr(i):0)).toFixed(1);
// la schimbări de unghi, sens sau grosime, cotele interioare scrise rămân aceleași
function keepSizes(change){const v=PART.inside?PART.L.map((_,i)=>shownLen(i)):null;change();if(v)PART.L=v.map((x,i)=>x===null?null:+(x+corr(i)).toFixed(2))}
function setDim(d){const inside=d==="in",dim=inside?"out":d;if(inside===!!PART.inside&&dim===PART.dim)return;
 const v=PART.L.map((_,i)=>shownLen(i));PART.dim=dim;PART.inside=inside;PART.L=v.map((x,i)=>x===null?null:inside?+(x+corr(i)).toFixed(2):x)}
const head0=()=>Number.isFinite(PART.h0)?PART.h0:90;
function dPoints(){const p=[[0,0]];let h=head0();PART.L.forEach((l,i)=>{if(i)h+=PART.S[i-1]*turnOf(i-1);const q=p[i],d=l??Math.max(NOM,1.25*Math.max(0,...PART.L.filter(x=>x!==null)));p.push([q[0]+d*Math.cos(h*R),q[1]+d*Math.sin(h*R)])});return {p,h}}
const scr=q=>[q[0],-q[1]];
function dFit(force){const P=dPoints().p.map(scr),x=P.map(q=>q[0]),y=P.map(q=>q[1]),x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y),H=dv.w*300/340,m=dv.w*.1;
 const out=x0<dv.x-dv.w/2+m||x1>dv.x+dv.w/2-m||y0<dv.y-H/2+m||y1>dv.y+H/2-m;
 if(!force&&!out)return;if(!PART.L.length){dv={x:0,y:0,w:200};return}
 dv={x:(x0+x1)/2,y:(y0+y1)/2,w:Math.max(80,(x1-x0)*1.75,(y1-y0)*1.8*340/300)}}
function drawPad(fit=true){if(!PART.L)return;if(fit&&!dOn)dFit(true);
 const u=dv.w/340,H=dv.w*300/340,P=dPoints().p.map(scr);let h="";
 const gs=32*u,gx=dv.x-dv.w/2,gy=dv.y-H/2;for(let x=gs/2;x<dv.w;x+=gs)h+=`<path d="M${gx+x} ${gy}v${H}" stroke="#1a222c" stroke-width="${u}"/>`;for(let y=gs/2;y<H;y+=gs)h+=`<path d="M${gx} ${gy+y}h${dv.w}" stroke="#1a222c" stroke-width="${u}"/>`;let tags="";
 svgD.setAttribute("viewBox",`${dv.x-dv.w/2} ${dv.y-H/2} ${dv.w} ${H}`);
 PART.L.forEach((l,i)=>{const a=P[i],b=P[i+1],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(b[1]-a[1])/d,ny=-(b[0]-a[0])/d,k=(i<PART.A.length?PART.S[i]:PART.S[i-1])>0?1:-1,
  cx=(a[0]+b[0])/2+nx*k*-36*u,cy=(a[1]+b[1])/2+ny*k*-20*u,v=(PART.V||[])[i],c=i===sel?"#4c8dff":v?"#ffb347":"#e9eef3";
  h+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="${(i===sel?6:4)*u}" stroke-linecap="round"${v||l===null?` stroke-dasharray="${9*u} ${8*u}"`:""}/>`;
  const t=N[i]+(l===null?(v?" ↔":""):" "+shownLen(i)),w=(t.length*7.6+18)*u;tags+=`<rect x="${cx-w/2}" y="${cy-11*u}" width="${w}" height="${22*u}" rx="${11*u}" fill="#1a222c" stroke="${i===sel?"#3d82ff":v?"#8a5a24":"#3a4756"}" stroke-width="${u}"/><text x="${cx}" y="${cy+4.5*u}" font-size="${13*u}" fill="${v?"#ffb35c":"#eef2f6"}" text-anchor="middle">${t}</text>`});
 P.forEach((p,i)=>{if(!PART.L.length&&!dOn)return;h+=`<circle cx="${p[0]}" cy="${p[1]}" r="${(i&&i<PART.L.length?5:3)*u}" fill="#2f6fed"/>`;
  if(i>0&&i<PART.L.length&&PART.A[i-1]!==90)h+=`<text x="${p[0]}" y="${p[1]-9*u}" font-size="${11*u}" fill="#9fb0bf" text-anchor="middle">${+(+shown(PART.A[i-1])).toFixed(1)}°</text>`});
 svgD.innerHTML=h+tags}
// latura aleasă: cotă, unghi, sens și opțiuni
function editor(){if(dFor!==PART){dFor=PART;dHist=[];sel=0;dOn=false;showOpt=false}
 const n=PART.L.length;sel=Math.max(0,Math.min(sel,n-1));const i=sel,mid=i>0&&i<n-1,v=mid&&(PART.V||[])[i],b=i<PART.A.length,l=n?shownLen(i):null,p=b&&(PART.P||[])[i];
 $("chips").innerHTML=PART.L.map((x,k)=>`<button data-c="${k}" class="${k===i?"on":x===null?"empty":""}" aria-pressed="${k===i}">${N[k]}</button>`).join("");
 $("sideT").textContent=tr("side")+" "+(n?N[i]:"");$("opt").textContent=tr("opts");$("opt").hidden=!n;$("opt").classList.toggle("on",showOpt);$("opt").setAttribute("aria-pressed",showOpt);
 $("tb").innerHTML=n?`<div class="ed"><label class="fl"><small>${tr("sizeL")}</small><input inputmode="decimal" data-l="${i}" data-shown="${l??""}" value="${l??""}" placeholder="${v?tr("varPh"):N[i]+" mm"}" aria-label="${tr("side")} ${N[i]}"></label>`+
  (b?`<label class="fl"><small>${tr("angT")}</small><input inputmode="decimal" data-a="${i}" value="${shown(PART.A[i])}" aria-label="${tr("bendN")} ${N[i]}–${N[i+1]}"></label><label class="fl"><small>${tr("dir")}</small><select data-s="${i}" aria-label="${tr("dir")}"><option value="-1"${PART.S[i]<0?" selected":""}>▼ ${tr("dDown")}</option><option value="1"${PART.S[i]>0?" selected":""}>▲ ${tr("dUp")}</option></select></label>`:"")+`</div>`+
  (showOpt||p||v?`<div class="sopt">`+(mid?`<label><input type="checkbox" data-v="${i}"${v?" checked":""}> ${tr("variable")}</label>`:"")+(b?`<label>${tr("preAt")} <input inputmode="decimal" data-p="${i}" value="${p?shown(p):""}">°</label>`:"")+(n>2?`<button data-x="${i}">✕ ${tr("remove")} ${N[i]}</button>`:"")+`</div>`:""):"";
 $("dDraw").textContent=tr(dOn?"drawOff":"drawOn");$("dDraw").classList.toggle("main",dOn);$("dDraw").setAttribute("aria-pressed",dOn);
 $("dDraw").hidden=PART.type==="panel";$("dBtns").hidden=!dOn;$("dUndo").hidden=!dHist.length;$("dMsg").textContent=dOn?tr("drawHelp"):"";
 drawPad()}
const dSay=k=>{$("dMsg").textContent=tr(k)};
const dSnap=()=>{dHist.push(JSON.stringify([PART.L,PART.A,PART.S,PART.h0??null,PART.V||[],PART.P||[]]));$("dUndo").hidden=false};
function dChanged(fit){PART.O=null;hideResults();form();dFit(fit);drawPad(false)}
function pick(i,focus){readForm();sel=i;editor();if(focus){const el=document.querySelector(`[data-${focus}]`);if(el){el.focus();el.select()}}}
svgD.addEventListener("click",ev=>{if(viewing!==null)return;const q=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(svgD.getScreenCTM().inverse()),u=dv.w/340,P=dPoints().p.map(scr),n=PART.L.length;
 for(let i=1;i<n;i++)if(Math.hypot(P[i][0]-q.x,P[i][1]-q.y)<16*u)return pick(i-1,"a");
 for(let i=0;i<n;i++){const a=P[i],b=P[i+1],dx=b[0]-a[0],dy=b[1]-a[1],f=Math.max(0,Math.min(1,((q.x-a[0])*dx+(q.y-a[1])*dy)/(dx*dx+dy*dy||1)));
  if(Math.hypot(a[0]+f*dx-q.x,a[1]+f*dy-q.y)<18*u){const now=Date.now(),twice=dLast.i===i&&now-dLast.t<500;dLast={t:now,i};return pick(i,twice?"l":"")}}
 if(!dOn)return;
 if(!PART.L.length&&PART.h0!==null){PART.h0=null;dv.x-=q.x;dv.y-=q.y;drawPad(false);return}
 if(!PART.L.length){const dir=Math.round(Math.atan2(-q.y,q.x)/R/15)*15,d=Math.max(1,Math.round(Math.hypot(q.x,q.y)));dSnap();PART.h0=dir;PART.L=[d];sel=0;return dChanged()}
 const {p,h}=dPoints(),last=p[p.length-1],dx=q.x-last[0],dy=-q.y-last[1],d=Math.max(1,Math.round(Math.hypot(dx,dy))),dir=Math.round(Math.atan2(dy,dx)/R/15)*15,m=PART.L.length,t=((dir-h)%360+540)%360-180;
 if(Math.abs(t)<1){dSnap();PART.L[m-1]=(PART.L[m-1]??NOM)+d;return dChanged()}
 if(Math.abs(t)>155)return dSay("drawSharp");
 if(m>=9)return dSay("drawMax");
 dSnap();keepSizes(()=>{PART.A.push(180-Math.abs(t));PART.S.push(t>0?1:-1);PART.L.push(d)});sel=m;dChanged()});
$("chips").onclick=e=>{const c=e.target.dataset.c;if(c!==undefined)pick(+c,"")};
$("opt").onclick=()=>{readForm();showOpt=!showOpt;editor()};
$("matBtn").addEventListener("click",()=>matLabel());
$("dDraw").onclick=()=>{readForm();dOn=!dOn;
 // pe o piesă goală se desenează de la zero
 if(dOn&&PART.L.every(l=>l===null)){PART.L=[];PART.A=[];PART.S=[];PART.V=[];PART.P=[];PART.h0=null;sel=0}
 if(!dOn&&!PART.L.length){PART.L=[null,null,null];PART.A=[90,90];PART.S=[-1,-1];PART.h0=90}
 editor();if(dOn){dFit(true);drawPad(false)}};
$("dUndo").onclick=()=>{const s=dHist.pop();if(!s)return;[PART.L,PART.A,PART.S,PART.h0,PART.V,PART.P]=JSON.parse(s);dChanged(true)};
$("dFlip").onclick=()=>{if(!PART.L.length)return;dSnap();keepSizes(()=>{PART.S=PART.S.map(s=>-s)});PART.h0=180-head0();dChanged(true)};
$("dClear").onclick=()=>{dSnap();PART.L=[];PART.A=[];PART.S=[];PART.V=[];PART.P=[];PART.h0=0;sel=0;dChanged(true)};
form();
// cât timp scrii, butonul de jos stă în pagină, ca să nu acopere câmpul; revine după atingere
let typeT;const typing=el=>el.matches&&el.matches("input:not([type=checkbox]):not([type=range]):not([type=file]),textarea");
addEventListener("focusin",e=>{if(typing(e.target)){clearTimeout(typeT);document.body.classList.add("typing")}});
addEventListener("focusout",()=>{typeT=setTimeout(()=>document.body.classList.remove("typing"),350)});
