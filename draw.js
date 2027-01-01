'use strict';
// Tab-ul Desen: profilul se desenează cu degetul; rezultă aceleași L/A/S ca la tab-ul Profil.
// L este mereu cota exterioară; PART.inside schimbă doar ce vezi și ce scrii.
drafts.draw={...blank("profile"),draw:true,dim:"out",h0:0,inside:false,L:[],A:[],S:[]};
let dv={x:0,y:0,w:200},dStart=false,dSel=null,dHist=[],dLast={t:0,k:""},dFor=null;
const svgD=$("pad");
const turnOf=i=>180-PART.A[i];
const corr=i=>{const b=[i-1,i].filter(j=>j>=0&&j<PART.A.length),one=j=>PART.th*Math.tan(Math.min(turnOf(j),90)*R/2);
 if(b.length===2&&PART.S[b[0]]!==PART.S[b[1]])return one(b[0]);return b.reduce((u,j)=>u+one(j),0)};
const shownLen=i=>+(PART.L[i]-(PART.inside?corr(i):0)).toFixed(1);
// la schimbări de unghi, sens sau grosime, cotele interioare scrise rămân aceleași
function keepSizes(change){const v=PART.inside?PART.L.map((_,i)=>shownLen(i)):null;change();if(v)PART.L=v.map((x,i)=>+(x+corr(i)).toFixed(2))}
function dPoints(){const p=[[0,0]];let h=PART.h0;PART.L.forEach((l,i)=>{if(i)h+=PART.S[i-1]*turnOf(i-1);const q=p[i];p.push([q[0]+l*Math.cos(h*R),q[1]+l*Math.sin(h*R)])});return {p,h}}
// coordonate pe ecran: y în jos
const scr=q=>[q[0],-q[1]];
function dFit(force){const P=dPoints().p.map(scr),x=P.map(q=>q[0]),y=P.map(q=>q[1]),x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y),H=dv.w*300/340,m=dv.w*.08;
 const out=x0<dv.x-dv.w/2+m||x1>dv.x+dv.w/2-m||y0<dv.y-H/2+m||y1>dv.y+H/2-m;
 if(!force&&!out)return;if(!PART.L.length){dv={x:0,y:0,w:200};return}
 dv={x:(x0+x1)/2,y:(y0+y1)/2,w:Math.max(80,(x1-x0)*1.45,(y1-y0)*1.45*340/300)}}
function drawPad(){if(!PART.draw)return;if(dFor!==PART){dFor=PART;dHist=[];dSel=null;dStart=PART.L.length>0;dFit(true)}
 const u=dv.w/340,H=dv.w*300/340,P=dPoints().p.map(scr);let h="";
 svgD.setAttribute("viewBox",`${dv.x-dv.w/2} ${dv.y-H/2} ${dv.w} ${H}`);
 PART.L.forEach((l,i)=>{const a=P[i],b=P[i+1],on=dSel&&dSel.t==="l"&&dSel.i===i,d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(b[1]-a[1])/d,ny=-(b[0]-a[0])/d,s=i<PART.A.length?PART.S[i]:PART.S[i-1]||1;
  const k=s>0?1:-1,cx=(a[0]+b[0])/2+nx*k*20*u,cy=(a[1]+b[1])/2+ny*k*16*u;
  h+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${on?"#ffb347":"#e9eef3"}" stroke-width="${4*u}" stroke-linecap="round"/><text x="${cx}" y="${cy+5*u}" font-size="${14*u}" fill="#8fd0ff" text-anchor="middle">${N[i]} ${shownLen(i)}</text>`});
 if(dStart)P.forEach((p,i)=>{const on=dSel&&dSel.t==="p"&&dSel.i===i;h+=`<circle cx="${p[0]}" cy="${p[1]}" r="${(i&&i<PART.L.length?7:5)*u}" fill="${on?"#ffb347":"#2f6fed"}"/>`;
  if(i>0&&i<PART.L.length)h+=`<text x="${p[0]}" y="${p[1]-11*u}" font-size="${11*u}" fill="#9fb0bf" text-anchor="middle">${+(PART.A[i-1]).toFixed(1)}°${PART.S[i-1]>0?"▲":"▼"}</text>`});
 svgD.innerHTML=h;
 $("inOut").classList.toggle("main",!PART.inside);$("inIn").classList.toggle("main",!!PART.inside);
 $("dEdit").hidden=!dSel;
 if(dSel){$("dLab").textContent=tr(dSel.t==="l"?"lenL":"angL",dSel.t==="l"?N[dSel.i]:N[dSel.i]+"|"+N[dSel.i+1]);$("dDir").hidden=dSel.t!=="p";if(dSel.t==="p")$("dDir").textContent=PART.S[dSel.i]>0?"▲ up":"▼ down"}}
const dSay=k=>{$("dMsg").textContent=k?tr(k):""};
const dSnap=()=>dHist.push(JSON.stringify([PART.L,PART.A,PART.S,PART.h0,dStart]));
function dChanged(fit){hideResults();dFit(fit);drawPad()}
function dOpen(s){dSel=s;$("dVal").value=s.t==="l"?shownLen(s.i):+PART.A[s.i].toFixed(1);drawPad();$("dVal").focus();$("dVal").select()}
svgD.addEventListener("click",ev=>{if(viewing!==null)return;const m=svgD.getScreenCTM().inverse(),q=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(m),u=dv.w/340,P=dPoints().p.map(scr),n=PART.L.length;
 let s=null,near=false;
 if(dStart)P.forEach((p,i)=>{if(Math.hypot(p[0]-q.x,p[1]-q.y)<18*u){near=true;if(i>0&&i<n)s={t:"p",i:i-1}}});
 if(!near)for(let i=0;i<n;i++){const a=P[i],b=P[i+1],dx=b[0]-a[0],dy=b[1]-a[1],f=Math.max(0,Math.min(1,((q.x-a[0])*dx+(q.y-a[1])*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(a[0]+f*dx-q.x,a[1]+f*dy-q.y)<15*u){near=true;s={t:"l",i};break}}
 if(near){const k=s?s.t+s.i:"",now=Date.now();if(s&&k===dLast.k&&now-dLast.t<500){dOpen(s);dLast={t:0,k:""}}else dLast={t:now,k};return}
 dSel=null;dSay();
 if(!dStart){dSnap();dStart=true;dv.x-=q.x;dv.y-=q.y;drawPad();return}
 const {p,h}=dPoints(),last=p[p.length-1],dx=q.x-last[0],dy=-q.y-last[1],d=Math.max(1,Math.round(Math.hypot(dx,dy))),dir=Math.round(Math.atan2(dy,dx)/R/15)*15;
 if(!n){dSnap();PART.h0=dir;PART.L=[d];return dChanged()}
 const t=((dir-h)%360+540)%360-180;
 if(Math.abs(t)<1){dSnap();PART.L[n-1]+=d;return dChanged()}
 if(Math.abs(t)>155)return dSay("drawSharp");
 if(n>=9)return dSay("drawMax");
 dSnap();keepSizes(()=>{PART.A.push(180-Math.abs(t));PART.S.push(t>0?1:-1);PART.L.push(d)});PART.O=null;dChanged()});
function dApply(){if(!dSel)return;const v=num($("dVal").value),i=dSel.i;
 if(dSel.t==="l"){if(!(v>0&&v<=3000))return dSay("badVal");dSnap();PART.L[i]=+(v+(PART.inside?corr(i):0)).toFixed(2)}
 else{if(!(v>=25&&v<180))return dSay("badVal");dSnap();keepSizes(()=>{PART.A[i]=v})}
 PART.O=null;dSel=null;dSay();dChanged(true)}
$("dOk").onclick=dApply;
$("dVal").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();e.stopPropagation();dApply()}};
$("dDir").onclick=()=>{if(!dSel)return;dSnap();keepSizes(()=>{PART.S[dSel.i]*=-1});PART.O=null;dChanged(true)};
$("dUndo").onclick=()=>{const s=dHist.pop();if(!s)return;[PART.L,PART.A,PART.S,PART.h0,dStart]=JSON.parse(s);PART.O=null;dSel=null;dSay();dChanged(true)};
$("dFlip").onclick=()=>{if(!PART.L.length)return;dSnap();PART.S=PART.S.map(s=>-s);PART.h0=-PART.h0;PART.O=null;dSel=null;dChanged(true)};
$("dClear").onclick=()=>{if(!dStart)return;dSnap();PART.L=[];PART.A=[];PART.S=[];PART.h0=0;PART.O=null;dStart=false;dSel=null;dSay();dChanged(true)};
const dMode=v=>{PART.inside=v;dSel=null;matLabel();drawPad()};
$("inOut").onclick=()=>dMode(false);$("inIn").onclick=()=>dMode(true);
$("matBox").addEventListener("change",()=>{if(!PART.draw)return;keepSizes(()=>{PART.th=+$("th").value;PART.mat=$("mat").value});PART.O=null;dChanged()},true);
$("secD").onclick=()=>{section("draw");drawPad()};
// ciorna desenului (doar în web, unde se păstrează ciornele)
{const d=load("draft.json",null),s=d&&d.drafts&&d.drafts.draw;
 if(s&&s.draw===true&&typeof s.name==="string"&&validHead(s)&&Number.isFinite(s.h0)&&Array.isArray(s.L)&&s.L.length<=9&&s.L.every(v=>v>0&&v<=3000)&&["A","S"].every(k=>Array.isArray(s[k])&&s[k].length===Math.max(0,s.L.length-1)&&s[k].every(Number.isFinite))&&Array.isArray(s.E)&&s.E.every(e=>e&&typeof e.on==="string"&&Number.isFinite(e.a))){drafts.draw=s;if(d.type==="draw"){PART=s;form()}}}
