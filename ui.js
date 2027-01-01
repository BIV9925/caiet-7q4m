'use strict';
const $=id=>document.getElementById(id),N="ABCDEFGHIJ";
const esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const num=v=>parseFloat(String(v).replace(",","."));
const LANGS=["ro","en","nl"],FLAGS=["🇷🇴","🇬🇧","🇳🇱"];let lang=0;
const tr=(k,...a)=>LANG[k][lang].replace(/\{(\d)\}/g,(_,i)=>a[+i]);
// ---------- salvare: doar în telefon (localStorage) ----------
const Store={read(n){try{return localStorage.getItem("abk_"+n)||""}catch{return ""}},
 write(n,v){try{localStorage.setItem("abk_"+n,v);return true}catch{return false}}};
function load(n,def){try{const s=Store.read(n);return s?JSON.parse(s):def}catch{return def}}
function exportFile(name,text){deliver(new File([text],name,{type:"application/json"})).then(r=>{if(r==="saved")$("ist").textContent=tr("fileOk");if(r==="fail")$("ist").textContent=tr("fileFail")})}

const emptySec=()=>({O:null,L:[null,null,null,null,null],V:[],P:[],A:[90,90,90,90],S:[1,1,1,1]});
const blank=type=>type==="panel"?{type,name:"",note:"",mat:"sendzimir",th:1.5,dim:"flat",mode:"int",side:"c",...emptySec(),E:[],c:emptySec(),l:emptySec()}
 :{type:"profile",name:"",note:"",O:null,mat:"sendzimir",th:1.5,dim:"flat",mode:"int",L:[null,null,null],V:[],P:[],A:[90,90],S:[-1,-1],E:[]};
const NOMINAL=200,SEC=["L","V","A","S","P","O"];let VAR=[];
const dk=p=>p.type;
const clone=o=>JSON.parse(JSON.stringify(o));
const sideName=k=>tr(k==="c"?"sideC":"sideL");
const S0=load("settings.json",{});
const settings={brand:String(S0.brand||""),model:String(S0.model||""),lang:LANGS.includes(S0.lang)?S0.lang:"ro",comp:S0.comp>=0&&S0.comp<=2?+S0.comp:.93,measure:["flat","out","in"].includes(S0.measure)?S0.measure:null,view:Array.isArray(S0.view)&&S0.view.length===2&&S0.view.every(Number.isFinite)?S0.view:null,width:{},own:{p:{},d:{}},extra:{p:[],d:[]}};
if(S0.own){Object.assign(settings.own.p,S0.own.p);Object.assign(settings.own.d,S0.own.d)}
let pieces=load("pieces.json",[]);if(!Array.isArray(pieces))pieces=[];
let editing=false,viewing=null,back=null,showOpt=false,picking=false,sel=0;
let drafts={profile:blank("profile"),panel:blank("panel")},PART=drafts.profile,RES=[],STEPS=[],picked=new Set(),FLAT=[],T=[],seq=null,dieFor=[],force={},step=0,anim=0,yaw=-.6,pitch=.4,done3=false,drag=null,kind="p";

// ---------- scule ----------
const punchOk=p=>p&&typeof p.cod==="string"&&p.unghi>=10&&p.unghi<=180&&Array.isArray(p.puncte)&&p.puncte.length>2&&p.puncte.length<=200&&p.puncte.every(q=>Array.isArray(q)&&Number.isFinite(q[0])&&Number.isFinite(q[1])&&Math.abs(q[0])<=600&&q[1]>=0&&q[1]<=700);
const dieOk=d=>d&&typeof d.cod==="string"&&d.v>=2&&d.v<=300&&d.unghi>=10&&d.unghi<=180&&d.inaltime>=10&&d.inaltime<=400;
const cleanP=p=>({cod:p.cod.slice(0,60),unghi:+p.unghi,raza:+p.raza||1,inaltime:topOf(p),puncte:p.puncte.map(q=>[q[0],q[1]])});
const widthOk=w=>w>=10&&w<=400;
const cleanD=d=>({cod:d.cod.slice(0,60),v:+d.v,unghi:+d.unghi,inaltime:+d.inaltime,...(widthOk(+d.latime)?{latime:+d.latime}:{})});
function addTools(list,items,ok,clean){let n=0;for(const it of (Array.isArray(items)?items.slice(0,500):[])){if(!ok(it))continue;const c=clean(it),j=list.findIndex(x=>x.cod===c.cod);if(j<0)list.push(c);else list[j]=c;n++}return n}
function mergeExtra(e){if(!e)return 0;const n=addTools(PUNCHES,e.p,punchOk,cleanP)+addTools(DIES,e.d,dieOk,cleanD);addTools(settings.extra.p,e.p,punchOk,cleanP);addTools(settings.extra.d,e.d,dieOk,cleanD);return n}
mergeExtra(S0.extra);
if(settings.view)[yaw,pitch]=settings.view;
function setWidths(w){for(const [c,v] of Object.entries(w||{}))if(widthOk(v)){settings.width[c]=+v;for(const d of DIES)if(d.cod===c)d.latime=+v}}
setWidths(S0.width);
const saveSettings=()=>Store.write("settings.json",JSON.stringify(settings));
function toolList(){const q=$("qt").value.trim().toLowerCase(),list=kind==="p"?PUNCHES:DIES;
 const txt=x=>(kind==="p"?`${x.cod} ${x.unghi}° R${x.raza} H${x.inaltime}`:`${x.cod} V${x.v} ${x.unghi}° H${x.inaltime}`);
 $("tools").innerHTML=list.map((x,i)=>({x,i})).filter(o=>txt(o.x).toLowerCase().includes(q)&&(!$("mine").checked||settings.own[kind][o.x.cod])).map(o=>`<div class="item"><div>${esc(txt(o.x))}</div><select data-i="${o.i}">${[0,1,2].map(v=>`<option value="${v}"${(settings.own[kind][o.x.cod]||0)===v?" selected":""}>${tr("own"+v)}</option>`).join("")}</select>${kind==="d"?`<label class="w100"><small>${tr("dieW")}</small><input inputmode="decimal" data-wd="${o.i}" value="${dieWidth(o.x)}"></label>`:""}</div>`).join("")||`<p><small>${tr("none")}</small></p>`}

// ---------- editor ----------
const shown=a=>PART.mode==="int"?a:+(180-a).toFixed(2);
function form(){const panel=PART.type==="panel";if(panel)PART.draw=false;
 $("secP").classList.toggle("on",!panel);$("secN").classList.toggle("on",panel);
 $("psides").hidden=!panel;$("endsCard").hidden=panel;$("sdC").classList.toggle("on",PART.side==="c");$("sdL").classList.toggle("on",PART.side==="l");
 $("name").value=PART.name;$("mat").value=PART.mat;$("th").value=PART.th;$("dim").value=PART.inside&&PART.dim==="out"?"in":PART.dim;$("mode").value=PART.mode;
 $("en").innerHTML=PART.E.map((e,i)=>`<div class="row end"><input inputmode="decimal" data-e="${i}" data-f="d" value="${e.d??""}" placeholder="mm" aria-label="${tr("tab")}"><input inputmode="decimal" data-e="${i}" data-f="a" value="${shown(e.a)}" aria-label="${tr("degl")}"><select data-e="${i}" data-f="s" aria-label="${tr("dir")}"><option value="1"${e.s>0?" selected":""}>▲ up</option><option value="-1"${e.s<0?" selected":""}>▼ down</option></select><input data-e="${i}" data-f="on" value="${esc(e.on)}" placeholder="${tr("on")} B,D" aria-label="${tr("sides")}"></div>`).join("")||"";$("edel").hidden=!PART.E.length;$("note").value=PART.note||"";matLabel();
 if(typeof editor==="function")editor();preview()}
function matLabel(){const m=MATERIALS.find(x=>x[0]===PART.mat),name=Array.isArray(m[1])?m[1][lang]:m[1];$("matSum").textContent=`${name} · ${PART.th} mm · ${tr(PART.dim==="out"?(PART.inside?"mIn":"mOut"):"mFlat")}`;$("matBtn").textContent=tr("change1")+($("matBox").hidden?" ▾":" ▴");subLine()}
function subLine(){const m=MATERIALS.find(x=>x[0]===PART.mat),t=$("piesa").classList.contains("result")?$("toolLine").textContent:"";$("sub").textContent=t||`${Array.isArray(m[1])?m[1][lang]:m[1]} · ${PART.th} mm`}
const val=s=>{const v=num(s);return Number.isFinite(v)?v:null};
function readForm(){PART.name=$("name").value.trim();PART.mat=$("mat").value;PART.th=+$("th").value;setDim($("dim").value);
 const ang=v=>{const a=val(v);return a===null?90:PART.mode==="int"?a:180-a};
 keepSizes(()=>{for(const el of document.querySelectorAll("[data-a]"))PART.A[+el.dataset.a]=ang(el.value);
  for(const el of document.querySelectorAll("select[data-s]"))PART.S[+el.dataset.s]=+el.value});
 for(const el of document.querySelectorAll("[data-l]")){const i=+el.dataset.l;if(el.value===el.dataset.shown)continue;const v=val(el.value);PART.L[i]=v===null?null:PART.inside?+(v+corr(i)).toFixed(2):v}
 const V=PART.L.map((_,i)=>!!(PART.V||[])[i]);for(const el of document.querySelectorAll("[data-v]"))V[+el.dataset.v]=el.checked;PART.V=V;
 const P=PART.A.map((_,i)=>(PART.P||[])[i]??null);for(const el of document.querySelectorAll("[data-p]")){const v=val(el.value);P[+el.dataset.p]=v===null?null:PART.mode==="int"?v:180-v}PART.P=P;
 for(const el of document.querySelectorAll("[data-e]")){const e=PART.E[+el.dataset.e],f=el.dataset.f;e[f]=f==="on"?el.value:f==="s"?+el.value:f==="a"?ang(el.value):val(el.value)}}
const stash=()=>{if(PART.type==="panel")PART[PART.side]=clone(Object.fromEntries(SEC.map(k=>[k,PART[k]])))};
function pickSide(s){stash();PART.side=s;PART[s].P??=[];PART[s].O??=null;Object.assign(PART,clone(PART[s]))}
function removeSide(i,o=PART){if(o.L.length<=2)return;o.L.splice(i,1);(o.V||[]).splice(i,1);const b=Math.min(i,o.A.length-1);o.A.splice(b,1);o.S.splice(b,1);(o.P||[]).splice(b,1);o.O=null}
// capete goale: se scot; latură goală la mijloc: variabilă
function tidy(o){let cut=false;const n=()=>o.L.length;if(o.L.filter(l=>l!==null).length<2)return false;
 while(n()>2&&o.L[n()-1]===null){removeSide(n()-1,o);cut=true}
 while(n()>2&&o.L[0]===null){removeSide(0,o);cut=true}
 o.V=o.L.map((l,i)=>i>0&&i<n()-1&&(!!(o.V||[])[i]||l===null));return cut}
const validSec=p=>p&&Array.isArray(p.L)&&p.L.length>=2&&p.L.length<=9&&p.L.every((v,i)=>v===null?i>0&&i<p.L.length-1&&!!(p.V||[])[i]:v>0&&v<=3000)&&Array.isArray(p.A)&&p.A.length===p.L.length-1&&p.A.every(a=>a>=25&&a<180)&&Array.isArray(p.S)&&p.S.length===p.A.length&&p.S.every(s=>s===1||s===-1);
const validHead=p=>p&&["flat","out"].includes(p.dim)&&["int","bend"].includes(p.mode)&&p.th>0&&p.th<=8&&MATERIALS.some(m=>m[0]===p.mat);
function valid(p){if(!validHead(p))return false;if(p.type==="panel")return validSec(p.c)&&validSec(p.l);
 return validSec(p)&&Array.isArray(p.E)&&p.E.length<=4&&p.E.every(e=>e&&e.d>0&&e.d<=1000&&e.a>=25&&e.a<180&&(e.s===1||e.s===-1)&&typeof e.on==="string")}
// profilul 2D se desenează în timp ce scrii
function preview(){const panel=PART.type==="panel",secs=panel?["c","l"].map(k=>k===PART.side?PART:PART[k]):[PART],out=[];
 for(const s of secs){const o=clone(Object.fromEntries(SEC.map(k=>[k,s[k]||[]])));tidy(o);
  if(o.L.filter(l=>l!==null).length<2||o.L.some(l=>l!==null&&!(l>0&&l<=3000))||!o.A.every(a=>a>0&&a<=180))continue;
  const full=o.L.map(l=>l??NOMINAL);out.push({L:o.L,FLAT:PART.dim==="out"?toFlat(full,o.A,PART.th,radius(PART.th,PART.mat)):full,T:o.A.map((a,i)=>o.S[i]*(180-a)),VAR:o.L.map((_,i)=>i).filter(i=>o.V[i])})}
 $("finCard").hidden=!out.length;drawFin(out)}
// cotele de pe profil: desfășurată, exterior sau interior; la capete și la Z se văd amândouă
const measureView=()=>settings.measure||PART.dim;
function measures(r,mode){if(mode==="flat")return null;const t=PART.th,rad=radius(t,PART.mat);let two=false;
 const lb=r.FLAT.map((f,i)=>{if(r.VAR.includes(i))return "↔";const b=[i-1,i].filter(j=>j>=0&&j<r.T.length),ang=j=>Math.min(Math.abs(r.T[j]),90)*R;
  const ext=PART.dim==="out"&&r.L[i]!=null?r.L[i]:f+b.reduce((u,j)=>u+(2*Math.tan(ang(j)/2)*(rad+t)-Math.abs(r.T[j])*R*(rad+.44*t))/2,0);
  const int=ext-b.reduce((u,j)=>u+t*Math.tan(ang(j)/2),0),n=v=>+v.toFixed(1);
  if(b.length<2||Math.sign(r.T[b[0]])!==Math.sign(r.T[b[1]])){two=true;return n(ext)+" / "+n(ext-t*Math.tan(ang(b[0])/2))}
  return n(mode==="out"?ext:int)});
 return {lb,two}}
let finList=[];
function drawFin(list){finList=list;const mode=measureView();let two=false;$("fin").innerHTML="";$("fin2").style.display=list.length>1?"":"none";
 for(const b of $("meas").children)b.classList.toggle("main",b.dataset.m===mode);
 list.forEach(r=>{const m=measures(r,mode);r.LB=m&&m.lb;two=two||!!(m&&m.two)});$("mnote").hidden=!two;
 list.forEach((r,i)=>{const el=$(i?"fin2":"fin"),d=profileSVG(r,true);el.setAttribute("viewBox",d.vb);el.innerHTML=d.body})}
function hideResults(){editing=false;$("piesa").classList.remove("result");cancelAnimationFrame(anim);$("res").hidden=true;$("msg").textContent="";seq=null;T=[];FLAT=[];RES=[];STEPS=[]}
const onList=e=>[...new Set(e.on.toUpperCase().split(/[^A-J]+/).filter(Boolean))].map(c=>N.indexOf(c)).filter(j=>j>=0&&j<FLAT.length);

// ---------- calcul ----------
const radius=(t,mat)=>8*t*MATERIALS.find(m=>m[0]===mat)[2];
// calculează o secțiune (profil, capete sau lungime)
function compute(sec,head,frc){const t=head.th,rad=radius(t,head.mat),r={th:t,rad,A:sec.A,L:sec.L,VAR:sec.L.map((_,i)=>i).filter(i=>(sec.V||[])[i]),seq:null,dieFor:[]};
 const full=sec.L.map(l=>l??NOMINAL);r.FLAT=head.dim==="out"?toFlat(full,sec.A,t,rad):full;
 if(r.FLAT.some(v=>!(v>0))){r.small=true;return r}
 r.T=sec.A.map((a,i)=>sec.S[i]*(180-a));
 r.dieFor=sec.A.map((a,i)=>{const fl=Math.min(r.FLAT[i],r.FLAT[i+1]),f=frc.d[i],d=f&&DIES.find(x=>x.cod===f);if(d){const min=d.v/2/Math.sin(a*R/2);return {die:d,min,short:fl<min}}return pickDie(DIES,settings.own.d,a,t,fl)});
 if(r.dieFor.every(Boolean)){const forced=r.T.map((_,i)=>PUNCHES.find(p=>p.cod===frc.p[i])||null);
  // montat: 0, depozit: 20, catalog: 1000, cuțitul generic: 2000
  const pen=p=>{const o=settings.own.p[p.cod]||0;return o===2?0:o===1?20:p.cod==="GN-generic"?2000:1000};
  const P=r.T.map((a,i)=>{const p=(sec.P||[])[i];return p>sec.A[i]&&p<180?Math.sign(a)*(180-p):0}),dies=r.dieFor.map(x=>x.die);
  r.seq=solve(r.FLAT,r.T,PUNCHES,dies,t,forced,pen,r.VAR,P)||(r.T.length<=7?solve(r.FLAT,r.T,PUNCHES,dies,t,forced,pen,r.VAR,P,true):null);r.base=r.seq&&r.seq.map(s=>s.i);
  if(r.seq&&Array.isArray(sec.O)&&sec.O.join()!==r.base.join()&&[...sec.O].sort().join()===[...r.base].sort().join()){r.seq=replay(r.FLAT,r.T,sec.O,PUNCHES,dies,t,forced,pen,r.VAR,P);r.custom=true}}
 return r}
const stepsOf=res=>res.flatMap(r=>(r.seq||[]).map((_,n)=>({r,n})));
function use(r){FLAT=r.FLAT;T=r.T;seq=r.seq;dieFor=r.dieFor;VAR=r.VAR}
function calculate(){cancelAnimationFrame(anim);readForm();const panel=PART.type==="panel";let cut=false,secs=[PART];
 if(panel){stash();cut=["c","l"].map(k=>tidy(PART[k])).some(Boolean);Object.assign(PART,clone(PART[PART.side]));secs=[PART.c,PART.l]}else cut=tidy(PART);
 form();
 if(PART.type==="profile"&&PART.L.filter(l=>l!==null).length<2){hideResults();$("msg").innerHTML=`<b class='w'>${tr("drawMin")}</b>`;return}
 if(!valid(PART)){hideResults();const bad=panel?["c","l"].filter(k=>!validSec(PART[k])).map(sideName).join(", ")+": ":"";$("msg").innerHTML=`<b class='w'>${bad}${tr("check")}</b>`;return}
 $("msg").textContent=tr("working");const part=PART;setTimeout(()=>{if(part!==PART)return;run(secs);if(cut)$("msg").innerHTML+="<br>"+tr("trimmed")},30)}
function run(secs){RES=secs.map((s,i)=>{const key=PART.type==="panel"?"cl"[i]:"p";force[key]??={p:[],d:[]};const r=compute(s,PART,force[key]);r.key=key;return r});
 if(RES.some(r=>r.small)){hideResults();$("msg").innerHTML=`<b class='w'>${tr("small")}</b>`;return}
 STEPS=RES.every(r=>r.seq)?stepsOf(RES):[];use(RES[0]);$("res").hidden=false;$("piesa").classList.add("result");step=0;done3=false;$("f").value=0;show()}
const secsNow=()=>PART.type==="panel"?[PART.c,PART.l]:[PART];
function setOrder(key,ids){if(key==="p")PART.O=ids;else{PART[key].O=ids;if(key===PART.side)PART.O=ids}run(secsNow())}
function show(){message();final();perBend();order();draw()}
const pre=r=>r.key==="p"?"":sideName(r.key)+": ";
function message(){const out=[];
 for(const r of RES){for(const v of r.VAR)out.push(pre(r)+tr("varInfo",N[v],r.FLAT[v]));
  if(PART.dim==="out")out.push(pre(r)+tr("flatRes",r.FLAT.map((v,i)=>r.VAR.includes(i)?"…":v).join(" / ")));
  if(!r.dieFor.every(Boolean))out.push(`<b class='w'>${pre(r)}${tr("noDie")}</b>`);else if(!r.seq)out.push(`<b class='w'>${pre(r)}${tr("noOrder")}</b>`);
  r.dieFor.forEach((x,i)=>{if(x&&x.short)out.push(`<b class='w'>${pre(r)}${tr("short",N[i]+"|"+N[i+1],Math.min(r.FLAT[i],r.FLAT[i+1]),x.die.v,x.min.toFixed(1))}</b>`)})}
 if(RES.every(r=>r.seq)){const ps=STEPS.map(s=>s.r.seq[s.n].k.cod),ds=RES.flatMap(r=>r.dieFor.map(x=>x.die.cod)),u=a=>[...new Set(a)];
  const need=u(ps.filter(c=>!settings.own.p[c])),nd=u(ds.filter(c=>!settings.own.d[c])),dep=u(ps.filter(c=>settings.own.p[c]===1).concat(ds.filter(c=>settings.own.d[c]===1)));
  if(!need.length&&!nd.length&&!dep.length)out.push(tr("mountedOk"));
  if(dep.length)out.push(tr("fetch",dep.map(esc).join(", ")));
  if(need.length)out.push(`<b class='w'>${tr("recP",need.map(esc).join(", "))}</b>`);
  if(nd.length)out.push(`<b class='w'>${tr("recD",nd.map(esc).join(", "))}</b>`)}
 $("msg").innerHTML=out.join("<br>")}
function perBend(){$("per").innerHTML=RES.map(r=>(r.key==="p"?"":`<small>${sideName(r.key)}</small>`)+(r.T||[]).map((_,i)=>{const f=force[r.key];return `<div class="row"><span style="flex:0 0 44px">${N[i]}|${N[i+1]}</span><select data-k="${r.key}" data-fp="${i}"><option value="">${tr("autoP")}</option>${PUNCHES.map(p=>`<option value="${esc(p.cod)}"${f.p[i]===p.cod?" selected":""}>${esc(p.cod)} ${p.unghi}°</option>`).join("")}</select><select data-k="${r.key}" data-fd="${i}"><option value="">${tr("autoD")}</option>${DIES.map(d=>`<option value="${esc(d.cod)}"${f.d[i]===d.cod?" selected":""}>${esc(d.cod)} V${d.v} ${d.unghi}°</option>`).join("")}</select></div>`}).join("")).join("")}
const ends=()=>PART.type==="panel"?[]:PART.E;
const total=()=>ends().length+STEPS.length;
// datele unui pas, folosite pe ecran și în PDF
function stepInfo(steps,x){const {r,n}=steps[x],st=r.seq[n],v=steps[x-1],prev=v&&v.r.seq[v.n],die=r.dieFor[st.i].die;
 const g=st.re?{x:null,y:0,endA:true,formed:false}:gaugeReal(r.FLAT,st.T,st.done,st.i,st.m,r.th,r.rad,settings.comp);
 const back=st.re?0:retract(r.FLAT,st.T,st.done,st.i,st.m,g.y);
 return {r,st,g,die,back,bad:!!st.bad,newSide:!!v&&v.r!==r,flip:!!v&&v.r===r&&Math.sign(r.T[prev.i])!==Math.sign(r.T[st.i]),newPunch:!!v&&prev.k!==st.k,newDie:!!v&&v.r.dieFor[prev.i].die!==die,
  bend:N[st.i]+"|"+N[st.i+1],angle:st.pre?+(180-Math.abs(st.T[st.i])).toFixed(2):r.A[st.i],kind:st.pre?tr("preStep"):st.re?tr("reStep"):"",end:g.endA?"A":N[r.FLAT.length-1],where:tr(g.formed?"onBent":"onFlat"),touch:g.y?tr(g.y>0?"above":"below",Math.round(Math.abs(g.y))):""}}
const shownFor=(head,a)=>head.mode==="int"?a:+(180-a).toFixed(2);
function order(){const row=(n,b,a,st,end,note)=>`<b class="n">${n}</b><span class="bd">${b}</span><span class="an">${a}°${note?`<small>${note}</small>`:""}</span><span class="st">${st}</span><span class="en">${end}</span>`,E=ends();
 const li=E.map((e,i)=>`<div class="stp" data-step="${i}">${row(i+1,onList(e).map(j=>N[j]).join(","),shown(e.a),e.d,e.s>0?"▲":"▼")}</div>`);
 const uniq=a=>[...new Set(a)],infos=STEPS.map((_,x)=>stepInfo(STEPS,x)),ks=uniq(infos.map(s=>s.st.k.cod)),ds=uniq(infos.map(s=>s.die.cod+" V"+s.die.v)),same=ks.length<2&&ds.length<2;
 $("toolLine").textContent=same&&ks.length?ks[0]+" · "+ds[0]:"";
 infos.forEach((s,x)=>{const n=STEPS[x].n,k=s.r.key,extra=[];
  if(!same)extra.push(esc(s.st.k.cod)+" · "+esc(s.die.cod)+" V"+s.die.v);
  if(s.kind)extra.push(`<b class="w">${s.kind}</b>`);if(s.flip)extra.push(`<b class="w">${tr("flip")}</b>`);
  if(!s.st.re&&s.g.formed)extra.push(s.where+(s.touch?", "+s.touch:""));if(s.back)extra.push(`<b class="w">${tr("retract",s.back)}</b>`);if(s.bad)extra.push(`<b class="bad">⚠ ${tr("hitStep")}</b>`);
  li.push((s.newSide?`<div class="turn">${tr("turn90")}</div>`:"")+`<div class="stp" data-step="${x+E.length}">${row(x+1+E.length,(k==="p"?"":k.toUpperCase()+" ")+s.bend,shown(s.angle),s.st.re?"—":s.g.x.toFixed(1),s.st.re?"":tr("cap",s.end),extra.join(" · "))}${editing?`<span class="mv"><button data-mv="${k}:${n}:-1" aria-label="${tr("up")}"${n?"":" disabled"}>▲</button><button data-mv="${k}:${n}:1" aria-label="${tr("down")}"${n<s.r.seq.length-1?"":" disabled"}>▼</button></span>`:""}</div>`)});
 $("ord").innerHTML=li.join("");mark();
 const custom=RES.some(r=>r.custom);$("edit").hidden=!STEPS.length;$("edit").textContent=tr(editing?"doneEd":"editOrd");$("auto").hidden=!(editing&&custom);
 if(custom&&!$("toolLine").textContent.startsWith("★"))$("toolLine").textContent="★ "+tr("myOrder")+($("toolLine").textContent?" · "+$("toolLine").textContent:"");subLine()}
function mark(){for(const el of $("ord").querySelectorAll("[data-step]"))el.classList.toggle("now",+el.dataset.step===step)}

// ---------- desen ----------
const poly=(p,a)=>`<path d="M${p.map(q=>q[0].toFixed(2)+" "+(-q[1]).toFixed(2)).join("L")}Z" ${a}/>`;
const line=(p,a)=>`<path d="M${p.map(q=>q[0].toFixed(2)+" "+(-q[1]).toFixed(2)).join("L")}" fill="none" stroke-linejoin="round" ${a}/>`;
const txt=(x,y,t,s,c="#7fd1ff")=>`<text x="${x}" y="${-y}" font-size="${s}" fill="${c}" text-anchor="middle">${t}</text>`;
function view(el,x0,y0,x1,y1,body){el.setAttribute("viewBox",`${x0} ${-y1} ${x1-x0} ${y1-y0}`);el.innerHTML=body}
function profileSVG(r,dark){const {FLAT:F,T:Tn,VAR:V}=r,p=points(F,Tn),x=p.map(q=>q[0]),y=p.map(q=>q[1]),w=Math.max(...x)-Math.min(...x),h=Math.max(...y)-Math.min(...y),s=Math.max(w,h*1.3)/100||1;
 const C=dark?{line:"#e9eef3",v:"#ffb347",t:"#8fd0ff",bg:"#1f2b37"}:{line:"#111",v:"#b7791f",t:"#0c447c",bg:"#eef3f8"};
 const label=i=>N[i]+" "+(V.includes(i)?"↔":r.LB?r.LB[i]:F[i]);
 let b="",lb="",x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y);
 F.forEach((l,i)=>{const a=p[i],c=p[i+1],v=V.includes(i),dx=c[0]-a[0],dy=c[1]-a[1],d=Math.hypot(dx,dy)||1;
  b+=line([a,c],`stroke="${v?C.v:C.line}" stroke-width="${1.3*s}" stroke-linecap="round"${v?` stroke-dasharray="${3*s} ${2.5*s}"`:""}`);
  let nx=-dy/d,ny=dx/d;const prev=i>0?Tn[i-1]:0,turn=i<Tn.length?Tn[i]:prev;if(turn>0){nx=-nx;ny=-ny}
  const tw=label(i).length*4.3*s*.58+3*s,th=6.4*s,off=Math.abs(nx)*tw/2+Math.abs(ny)*th/2+1.8*s,cx=(a[0]+c[0])/2+nx*off,cy=(a[1]+c[1])/2+ny*off;
  lb+=`<rect x="${cx-tw/2}" y="${-cy-th/2}" width="${tw}" height="${th}" rx="${th/2}" fill="${C.bg}"/>`+txt(cx,cy-1.5*s,label(i),4.3*s,v?C.v:C.t);
  x0=Math.min(x0,cx-tw/2);x1=Math.max(x1,cx+tw/2);y0=Math.min(y0,cy-th/2);y1=Math.max(y1,cy+th/2)});
 p.slice(1,-1).forEach(q=>b+=`<circle cx="${q[0]}" cy="${-q[1]}" r="${1.1*s}" fill="#2f6fed"/>`);
 const bad=p.slice(1).some((d,j)=>p.slice(1).some((e,k)=>k>j+1&&cross(p[j],d,p[k],e)));
 return {vb:[x0-4*s,-(y1+4*s),x1-x0+8*s,y1-y0+8*s].join(" "),body:b+lb,bad}}
function final(){$("finCard").hidden=false;drawFin(RES);
 RES.forEach(r=>{if(profileSVG(r,true).bad)$("msg").innerHTML+=`<br><b class='w'>${pre(r)}${tr("bad")}</b>`})}
function machine(k,d,lift,xg,x1,back=0,ty=0){const t=PART.th,up=P=>P.map(q=>[q[0],q[1]+lift+t/2]),M='fill="#3b4652" stroke="#6b7886" stroke-width="1"',h=topOf(k),w=dieHalf(d),y=-t/2-.5,v=d.v/2,depth=v/Math.tan(d.unghi*R/2),dp=Math.min(depth,d.inaltime*.6),bottom=y-d.inaltime,sx=xg+back,end=x1-6;
 const body=poly(rect(Math.max(30,w+8),bottom,-5000),M)+poly([[-w,y],[-v,y],[0,y-dp],[v,y],[w,y],[w,bottom],[-w,bottom]],'fill="#5d6a78"')
 +poly(up(rect(40,h+35,h+125)),M)+poly(up(rect(24,h,h+35)),'fill="#4a5663"')+poly(up(k.puncte),'fill="#8796a5"')
 +poly([[w,bottom+10],[x1,bottom+10],[x1,bottom-6],[w,bottom-6]],M)
 ;if(xg===null)return body;
 return body+poly([[end-12,ty-14],[end,ty-14],[end,bottom+10],[end-12,bottom+10]],M)+poly([[sx,ty+4],[sx+16,ty+4],[sx+16,ty-2],[end,ty-2],[end,ty-14],[sx+10,ty-14],[sx+10,ty-6],[sx,ty-6]],'fill="#e5533d"')+txt(sx+18,ty+10,tr("gauge"),9,"#ff8a75")
 +line([[0,-40],[xg,-40]],'stroke="#ff8a75" stroke-width=".8" stroke-dasharray="3 2"')+txt(xg/2,-37,xg.toFixed(1),9,"#ff8a75")}
function fit(pts,lift,h,xg){let x0=-110,x1=Math.max(110,xg+45),y0=-200,y1=h+135+lift;for(const q of pts){x0=Math.min(x0,q[0]-10);x1=Math.max(x1,q[0]+10);y0=Math.min(y0,q[1]-10);y1=Math.max(y1,q[1]+10)}return [x0,y0,x1,y1]}
const empty=m=>{view($("sim"),-60,-60,60,60,"");$("info").innerHTML=m};
function draw(){const E=ends(),now=STEPS[step-E.length];if(now)use(now.r);else if(RES[0]&&RES[0].T)use(RES[0]);iso();const v=+$("f").value,lift=Math.max(0,25-v)*1.6,f=Math.max(0,v-25)/75;
 const n=total(),bend=n&&step>=E.length?stepInfo(STEPS,step-E.length).bend:"";$("play").textContent=tr("bendBtn");
 $("simT").textContent=n?tr("stepOf",step+1,n)+(bend?" · "+bend:""):tr("tMach");$("dots").innerHTML=Array.from({length:n},(_,i)=>`<i${i===step?' class="on"':""}></i>`).join("");
 if(!n)return empty("");
 if(step<E.length){const e=E[step],x=pickDie(DIES,settings.own.d,e.a,PART.th,e.d),k=PUNCHES.filter(p=>p.unghi<=e.a+1&&!p.cod.includes("generic")).sort((a,b)=>(settings.own.p[b.cod]||0)-(settings.own.p[a.cod]||0))[0];
  if(!x||!k)return empty(`<b class='w'>${tr("noEndTool")}</b>`);
  const h=(180-e.a)*R*f/2,p=[[e.d*Math.cos(h),e.d*Math.sin(h)],[0,0],[-200*Math.cos(h),200*Math.sin(h)]],box=fit(p,lift,topOf(k),e.d);
  view($("sim"),...box,machine(k,x.die,lift,e.d,box[2])+line(p,`stroke="#fff" stroke-width="${Math.max(1.6,PART.th)}"`)+line([p[0],p[1]],'stroke="#ffb347" stroke-width="2"'));
  $("info").innerHTML=`<b>${tr("stepEnd",step+1+"/"+total(),onList(e).map(j=>N[j]).join(", "),shown(e.a),e.s>0?"up":"down")}</b><br>${esc(k.cod)} + ${esc(x.die.cod)} V${x.die.v}, ${tr("seg")}<br>${tr("gaugeEnd",e.d)}`;return}
 const s=stepInfo(STEPS,step-E.length),st=s.st,k=st.k,d=s.die,h=x=>st.f0+(1-st.f0)*x,p=place(FLAT,st.T,st.done,st.i,h(f),st.m),g=s.g;
 const box=fit(place(FLAT,st.T,st.done,st.i,st.f0,st.m).concat(place(FLAT,st.T,st.done,st.i,1,st.m)),lift,topOf(k),(g.x||0)+s.back+30);
 view($("sim"),...box,machine(k,d,lift,st.re?null:g.x,box[2],s.back*Math.min(1,f*5),g.y)+line(p,`stroke="#fff" stroke-width="${Math.max(1.6,PART.th)}"`)+line([p[st.i],p[st.i+1],p[st.i+2]],`stroke="#ffb347" stroke-width="${Math.max(2,PART.th)}"`)+txt(p[0][0],p[0][1]+3,"A",8)+txt(p[FLAT.length][0],p[FLAT.length][1]+3,N[FLAT.length-1],8)+txt(box[0]+28,box[1]+6,tr("oper"),8,"#9aa7b3")+txt(box[2]-20,box[1]+6,tr("rear"),8,"#9aa7b3"));
 const al=[];if(s.newSide)al.push(tr("turn90"));if(s.newPunch)al.push(tr("punch")+": "+esc(k.cod)+" "+tr("change"));if(s.newDie)al.push(tr("die")+": "+esc(d.cod)+" "+tr("change"));if(s.flip)al.push(tr("flipB"));if(st.re)al.push(tr("noGauge"));if(s.back)al.push(tr("retract",s.back));if(s.r.key==="l")al.push(tr("segPanel"));
 $("info").innerHTML=al.map(a=>`<b class='w'>${a}</b>`).concat(s.bad?[`<b class="bad">⚠ ${tr("hitStep")}</b>`]:[]).join("<br>")}
// panou: pereții pe cele patru laturi, pornind de la fund
function panelFaces(f){const faces=[],at=step,size={},parts=[];
 for(const r of RES){const b=r.VAR.length?r.VAR[0]:Math.floor((r.FLAT.length-1)/2),a=r.T.map(()=>0);
  STEPS.forEach((s,x)=>{if(s.r===r){const q=r.seq[s.n],i=q.i;if(done3)a[i]=r.T[i];else if(x<=at)a[i]=q.T[i]*(x<at?1:q.f0+(1-q.f0)*f)}});
  if(!STEPS.length)a.forEach((_,i)=>a[i]=r.T[i]);
  size[r.key]=r.L[b]===null?(r.key==="c"?400:170):r.FLAT[b];parts.push({r,b,p:points(r.FLAT,a)})}
 const W=size.c,H=size.l,now=!done3&&STEPS[at];
 faces.push({q:[[0,0,0],[W,0,0],[W,0,H],[0,0,H]],flip:false,edge:[[0,1],[1,2],[2,3],[3,0]]});
 for(const {r,b,p} of parts){const o=p[b],q=p[b+1],len=Math.hypot(q[0]-o[0],q[1]-o[1]),d=[(q[0]-o[0])/len,(q[1]-o[1])/len];
  const loc=v=>[(v[0]-o[0])*d[0]+(v[1]-o[1])*d[1],(v[1]-o[1])*d[0]-(v[0]-o[0])*d[1]];
  for(const end of[0,1]){const chain=end?p.slice(b+1):p.slice(0,b+1).reverse();
   for(let j=0;j<chain.length-1;j++){const seg=end?b+1+j:b-1-j,i=now&&now.r===r?r.seq[now.n].i:-9,hot=(seg===i||seg===i+1)&&(end?i>=b:i<b);
    const pt=(v,e)=>{const [u,z]=loc(v),out=end?u-len:-u;return r.key==="c"?[end?W+out:-out,z,e?H:0]:[e?W:0,z,end?H+out:-out]};
    faces.push({q:[pt(chain[j],0),pt(chain[j+1],0),pt(chain[j+1],1),pt(chain[j],1)],hot,flip:(r.key==="c")!==!!end,edge:[[0,1],[1,2],[2,3],[3,0]]})}}}
 return faces}
function iso(){if(!T||!T.length){$("iso").innerHTML="";return}
 if(PART.type==="panel"){const v=+$("f").value;return paint(panelFaces(Math.max(0,v-25)/75))}
 const v=+$("f").value,f=Math.max(0,v-25)/75,n=step-PART.E.length,cur=!done3&&STEPS[n]?seq[STEPS[n].n]:null;
 const a=T.map((t,k)=>done3||!seq?t:cur?(k===cur.i?cur.T[k]*(cur.f0+(1-cur.f0)*f):(cur.done>>k&1)?cur.T[k]:0):0),p=points(FLAT,a),len=Math.max(120,FLAT.reduce((u,w)=>u+w,0)*.9),faces=[];
 for(let j=0;j<FLAT.length;j++){const q=p[j],r=p[j+1],c=!!cur&&(j===cur.i||j===cur.i+1);
  for(let s=0;s<6;s++){const z0=len*s/6,z1=len*(s+1)/6;faces.push({q:[[q[0],q[1],z0],[r[0],r[1],z0],[r[0],r[1],z1],[q[0],q[1],z1]],hot:c,end:s===0?[0,1,N[j]]:s===5?[3,2,N[j]]:null,edge:[[1,2],[3,0]].concat(s===0?[[0,1]]:[],s===5?[[2,3]]:[])})}}
 PART.E.forEach((e,i)=>{const k=done3||i<step?1:i===step?f:0;onList(e).forEach(j=>{const q=p[j],r=p[j+1],l=FLAT[j],nx=-(r[1]-q[1])/l*e.s,ny=(r[0]-q[0])/l*e.s,t=(180-e.a)*R*k,w=[nx*Math.sin(t)*e.d,ny*Math.sin(t)*e.d,-Math.cos(t)*e.d];
  faces.push({q:[[q[0],q[1],0],[r[0],r[1],0],[r[0]+w[0],r[1]+w[1],w[2]],[q[0]+w[0],q[1]+w[1],w[2]]],c:[255,170,60],edge:[[0,1],[1,2],[2,3],[3,0]]})})});
 paint(faces)}
const hex=c=>"#"+c.map(v=>Math.round(v).toString(16).padStart(2,"0")).join("");
function solid(faces,yaw,pitch,light){
 const all=faces.flatMap(x=>x.q),mid=[0,1,2].map(d=>(Math.min(...all.map(q=>q[d]))+Math.max(...all.map(q=>q[d])))/2),rad=Math.max(...all.map(q=>Math.hypot(q[0]-mid[0],q[1]-mid[1],q[2]-mid[2])));
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),edge=light?"#222222":"#05080b",gold=light?"#c98a00":"#ffe14d",disc=light?"#ffffff":"#05080b";
 faces.forEach(x=>{x.r=x.q.map(q=>{const X0=q[0]-mid[0],y=q[1]-mid[1],z=q[2]-mid[2],X=X0*cy+z*sy,Z=-X0*sy+z*cy;return [X,y*cp-Z*sp,y*sp+Z*cp]});
  x.z=x.r.reduce((u,q)=>u+q[2],0)/4;const [o,b,,d]=x.r,u=[b[0]-o[0],b[1]-o[1],b[2]-o[2]],w=[d[0]-o[0],d[1]-o[1],d[2]-o[2]],nz=Math.abs(u[0]*w[1]-u[1]*w[0])/(Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])||1);x.li=light?.8+.2*nz:.55+.45*nz;
  // culoare diferită pe cele două fețe ale tablei
  const front=(u[0]*w[1]-u[1]*w[0]>0)!==!!x.flip;x.col=x.c||(x.hot?(front?[255,170,50]:[196,120,30]):front?(light?[157,190,240]:[70,140,235]):(light?[222,226,232]:[205,210,218]))});
 faces.sort((u,w)=>u.z-w.z);
 let body=faces.map(x=>poly(x.r,`fill="${hex(x.col.map(c=>c*x.li))}"`)+x.edge.map(([i,j])=>line([x.r[i],x.r[j]],`stroke="${edge}" stroke-width="${rad/70}" stroke-linecap="round"`)).join("")).join("");
 // secțiunea de la capătul mai apropiat: contur galben și litere
 const ends=[0,3].map(a=>faces.filter(x=>x.end&&x.end[0]===a)),depth=l=>l.reduce((u,x)=>u+x.r[x.end[0]][2],0);
 const near=ends[0].length&&depth(ends[1])>depth(ends[0])?ends[1]:ends[0];
 for(const x of near)body+=line([x.r[x.end[0]],x.r[x.end[1]]],`stroke="${gold}" stroke-width="${rad/55}" stroke-linecap="round"`);
 for(const x of near){const a=x.r[x.end[0]],b=x.r[x.end[1]],cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2;body+=`<circle cx="${cx}" cy="${-cy}" r="${rad/14}" fill="${disc}"/>`+txt(cx,cy-rad/36,x.end[2],rad/11,light?"#111111":"#ffe14d")}
 return {vb:[-rad*1.1,-rad*1.1,rad*2.2,rad*2.2].join(" "),body}}
function paint(faces){const s=solid(faces,yaw,pitch,false);$("iso").setAttribute("viewBox",s.vb);$("iso").innerHTML=s.body}
// fețele piesei gata îndoite
function profileFaces(F,Tn,a){const p=points(F,a||Tn),len=Math.max(120,F.reduce((u,w)=>u+w,0)*.9),faces=[];
 for(let j=0;j<F.length;j++){const q=p[j],r=p[j+1];for(let s=0;s<6;s++){const z0=len*s/6,z1=len*(s+1)/6;faces.push({q:[[q[0],q[1],z0],[r[0],r[1],z0],[r[0],r[1],z1],[q[0],q[1],z1]],end:s===0?[0,1,N[j]]:s===5?[3,2,N[j]]:null,edge:[[1,2],[3,0]].concat(s===0?[[0,1]]:[],s===5?[[2,3]]:[])})}}
 return faces}
function pdf3d(secs,panel){let faces;if(panel){const keep=[RES,STEPS,done3];RES=secs;STEPS=[];done3=true;faces=panelFaces(0);[RES,STEPS,done3]=keep}else faces=profileFaces(secs[0].FLAT,secs[0].T);
 return solid(faces,-.6,.4,true)}

// ---------- piese salvate ----------
const dims=s=>(s.L||[]).map(l=>l??"↔").join(" / ");
const summary=p=>p.type==="panel"?`${tr("secPanel")} · ${dims(p.c)} · ${dims(p.l)}`:dims(p);
function pdfCount(){$("pdf").textContent=tr("pdfBtn",picked.size)}
function visiblePieces(){const q=$("qp").value.trim().toLowerCase();return pieces.map((p,i)=>({p,i})).filter(o=>String(o.p.name).toLowerCase().includes(q))}
function thumb(p){const s=p.type==="panel"?p.c:p,F=s.L.map(l=>l??60),pts=points(F,s.A.map((a,i)=>s.S[i]*(180-a))),x=pts.map(q=>q[0]),y=pts.map(q=>q[1]),w=Math.max(Math.max(...x)-Math.min(...x),Math.max(...y)-Math.min(...y))||1,cx=(Math.max(...x)+Math.min(...x))/2,cy=(Math.max(...y)+Math.min(...y))/2;
 return `<svg class="th" viewBox="${cx-w*.62} ${-cy-w*.62} ${w*1.24} ${w*1.24}" aria-hidden="true">${line(pts,`stroke="#e9eef3" stroke-width="${w/14}" stroke-linecap="round"`)}</svg>`}
function pieceList(){picked=new Set([...picked].filter(n=>pieces.some(p=>p.name===n)));
 $("pieces").innerHTML=visiblePieces().map(o=>`<div class="item" data-open="${o.i}" role="button" tabindex="0">${picking?`<input type="checkbox" data-pick="${o.i}" aria-label="PDF ${esc(o.p.name)}"${picked.has(o.p.name)?" checked":""}>`:""}${valid(o.p)?thumb(o.p):""}<div><b>${esc(o.p.name)}</b><br><small>${esc(o.p.th)} mm · ${esc(matName(o.p.mat))} · ${esc(o.p.type==="panel"?tr("secPanel"):tr("nSides",o.p.L.length))}</small>${marks(o.p)?`<small class="mk">${marks(o.p)}</small>`:""}</div><span aria-hidden="true">›</span></div>`).join("")||`<p class="pad"><small>${tr("noPieces")}</small></p>`;$("count").textContent=tr("nPieces",pieces.length);
 $("pickRow").hidden=!picking;$("pick").textContent=tr(picking?"doneEd":"mkPdf");pdfCount()}
const matName=k=>{const m=MATERIALS.find(x=>x[0]===k);return m?Array.isArray(m[1])?m[1][lang]:m[1]:k||""};
const marks=p=>[p.note?tr("hasNote"):"",[p.O,p.c&&p.c.O,p.l&&p.l.O].some(Boolean)?tr("myOrder"):""].filter(Boolean).join(" · ");
const savePieces=()=>Store.write("pieces.json",JSON.stringify(pieces));
function openPart(p){const type=p.type==="panel"?"panel":"profile";PART=drafts[type]={...blank(type),...clone(p),type};if(type==="panel"){PART.side="c";PART.c.P??=[];PART.l.P??=[];Object.assign(PART,clone(PART.c))}force={};form();tab("piesa");calculate()}
function save(){readForm();stash();if(!PART.name){$("msg").innerHTML=`<b class='w'>${tr("needName")}</b>`;$("name").focus();return}
 if(!valid(PART)){$("msg").innerHTML=`<b class='w'>${tr("checkSave")}</b>`;return}
 const j=pieces.findIndex(p=>p.name.toLowerCase()===PART.name.toLowerCase());
 if(j>=0&&!confirm(tr("replace",PART.name)))return;
 const copy=clone(PART);if(copy.type==="panel")for(const k of[...SEC,"E","side"])delete copy[k];if(j>=0)pieces[j]=copy;else pieces.push(copy);
 pieces.sort((a,b)=>a.name.localeCompare(b.name));$("msg").textContent=savePieces()?tr("savedOk",PART.name):tr("saveFail")}
function pieceHTML(p){const panel=p.type==="panel",secs=(panel?[p.c,p.l]:[p]).map((s,i)=>{const r=compute(s,p,{p:[],d:[]});r.key=panel?"cl"[i]:"p";return r});
 const mat=MATERIALS.find(m=>m[0]===p.mat)[1];
 let h=`<section><h1>${esc(p.name)}</h1><p>${panel?tr("secPanel"):tr("secProfile")} · ${esc(Array.isArray(mat)?mat[lang]:mat)} · ${tr("thick")} ${p.th} mm</p>`;
 h+='<div class="d">';for(const r of secs){if(r.small)return h+`<p>${tr("small")}</p></section>`;const d=profileSVG(r,false);h+=`<div>${panel?`<h2>${sideName(r.key)}</h2>`:""}<svg viewBox="${d.vb}">${d.body}</svg><p>${r.L.map((l,i)=>N[i]+" = "+(l===null?"↔":l)).join(" · ")}</p></div>`}
 const s3=pdf3d(secs,panel),fig=`<div><svg viewBox="${s3.vb}">${s3.body}</svg><p>3D</p></div>`;h+=panel?`</div><div class="d">${fig}</div>`:fig+"</div>";
 h+=`<p>${secs.map(r=>(panel?sideName(r.key)+": ":"")+tr("flatRes",r.FLAT.map((v,i)=>r.VAR.includes(i)?"…":v).join(" / "))).join(" ")}</p>`;
 if(!secs.every(r=>r.seq))return h+`<p>${tr("noOrder")}</p></section>`;
 const rows=(panel?[]:p.E).map(e=>`<tr><td colspan="5">${tr("endLi",esc(e.on),e.d,shownFor(p,e.a),e.s>0?"up":"down")}</td></tr>`),steps=stepsOf(secs);
 steps.forEach((_,x)=>{const s=stepInfo(steps,x);if(s.newSide)rows.push(`<tr><td colspan="5"><b>${tr("turn90")}</b></td></tr>`);
  rows.push(`<tr><td>${x+1+(panel?0:p.E.length)}</td><td>${pre(s.r)}${tr("at",s.bend,shownFor(p,s.angle))}${s.kind?"<br><b>"+s.kind+"</b>":""}${s.flip?"<br><b>"+tr("flip")+"</b>":""}</td><td>${esc(s.st.k.cod)}<br>${esc(s.die.cod)} V${s.die.v}</td><td><b>${s.st.re?"—":s.g.x.toFixed(1)+" mm"}</b></td><td>${s.st.re?tr("noGauge"):tr("end",s.end)+", "+s.where+(s.touch?"<br>"+s.touch:"")}${s.back?"<br><b>"+tr("retract",s.back)+"</b>":""}${s.bad?"<br><b>! "+tr("hitStep")+"</b>":""}</td></tr>`)});
 if(p.note)h+=`<p><b>${tr("noteT")}:</b> ${esc(p.note)}</p>`;
 return h+`<table><tr><th>${tr("thStep")}</th><th>${tr("thBend")}</th><th>${tr("thTools")}</th><th>${tr("thGauge")}</th><th></th></tr>${rows.join("")}</table><p class="n">${tr("disc")}</p></section>`}
function makePdf(){const list=pieces.filter(p=>picked.has(p.name)&&valid(p));if(!list.length){$("pst").textContent=tr("pdfNone");return}
 $("pst").textContent=tr("working");setTimeout(()=>{const html=`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Abkant</title><style>body{font:11pt sans-serif;color:#111;margin:0}section{page-break-after:always}section:last-child{page-break-after:auto}h1{font-size:18pt;margin:0 0 4pt}h2{font-size:13pt;margin:10pt 0 4pt}.d{display:flex;gap:8mm}.d>div{flex:1}svg{width:100%;height:55mm;display:block}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:3pt 5pt;text-align:left;vertical-align:top}tr{page-break-inside:avoid}.n{font-size:9pt;color:#555}</style></head><body>${list.map(pieceHTML).join("")}</body></html>`;
  const name=list.length===1?"Abkant "+list[0].name:"Abkant piese";
  offerPdf(name,html)},30)}

// ---------- import / export ----------
const dbObj=()=>({format:"abkant-scule",versiune:2,poansoane:PUNCHES,matrite:DIES});
function importData(o){
 if(o&&o.format==="abkant-scule")return tr("imported",mergeExtra({p:o.poansoane,d:o.matrite}));
 if(o&&o.format==="abkant-backup"){const s=o.settings||{};const ps=(Array.isArray(o.pieces)?o.pieces:[]).filter(p=>p&&typeof p.name==="string"&&p.name&&valid(p));
  for(const p of ps){const j=pieces.findIndex(x=>x.name.toLowerCase()===p.name.toLowerCase());if(j<0)pieces.push(p);else pieces[j]=p}
  savePieces();mergeExtra(s.extra);setWidths(s.width);if(s.own)for(const t of["p","d"])for(const [c,v] of Object.entries(s.own[t]||{}))if(v===0||v===1||v===2)settings.own[t][c]=v;
  if(s.comp>=0&&s.comp<=2){settings.comp=+s.comp;$("comp").value=settings.comp}settings.brand=String(s.brand||settings.brand);settings.model=String(s.model||settings.model);if(LANGS.includes(s.lang)){settings.lang=s.lang;lang=LANGS.indexOf(s.lang);applyLang();form()}$("brand").value=settings.brand;$("model").value=settings.model;return tr("restored",ps.length)}
 throw new Error("format")}

// ---------- evenimente ----------
function tab(id){for(const s of["piesa","salvate","setari"])$(s).hidden=s!==id;for(const b of document.querySelectorAll("nav button"))b.classList.toggle("on",b.dataset.tab===id);if(id==="salvate"){$("pst").textContent="";pieceList()}if(id==="setari")toolList()}
document.querySelector("nav").onclick=e=>{const id=e.target.dataset.tab;if(id){closeSheet();tab(id)}};
// ---------- fișa piesei salvate: doar citire, în afară de notiță ----------
function openSheet(i){readForm();stash();drafts[dk(PART)]=PART;if(typeof keepDraft==="function")keepDraft();back={type:dk(PART),drafts:clone(drafts)};
 const p=pieces[i],type=p.type==="panel"?"panel":"profile";viewing=i;PART={...blank(type),...clone(p),type};if(type==="panel"){PART.side="c";PART.c.P??=[];PART.l.P??=[];Object.assign(PART,clone(PART.c))}
 force={};editing=false;$("piesa").classList.add("view");$("name").readOnly=true;form();tab("piesa");calculate();scrollTo(0,0)}
function leaveSheet(){viewing=null;back=null;$("piesa").classList.remove("view");$("name").readOnly=false}
function closeSheet(){if(viewing===null)return;const b=back;leaveSheet();drafts=b.drafts;PART=drafts[b.type];force={};form();hideResults()}
$("closeV").onclick=()=>{closeSheet();tab("salvate")};
$("copyV").onclick=()=>{const b=back,p=PART;leaveSheet();drafts=b.drafts;drafts[dk(p)]=PART=p;PART.name=(p.name+" ("+tr("copy")+")").slice(0,80);$("name").value=PART.name;if(RES.length)show();$("piesa").classList.remove("result");$("msg").textContent=tr("copied");scrollTo(0,0)};
$("delV").onclick=()=>{if(viewing!==null&&confirm(tr("delQ",pieces[viewing].name))){pieces.splice(viewing,1);savePieces();closeSheet();tab("salvate")}};
$("note").oninput=()=>{PART.note=$("note").value;if(viewing!==null){pieces[viewing].note=PART.note;if(!savePieces())$("msg").textContent=tr("saveFail")}};
const resTab=t=>{$("piesa").dataset.tab=t;for(const b of $("tabs").children)b.classList.toggle("on",b.dataset.rt===t)};resTab("sim");
$("tabs").onclick=e=>{const t=e.target.dataset.rt;if(t)resTab(t)};
$("backEd").onclick=()=>$("piesa").classList.remove("result");
$("matBtn").onclick=()=>{$("matBox").hidden=!$("matBox").hidden};
$("matBox").addEventListener("change",()=>{keepSizes(()=>{PART.mat=$("mat").value;PART.th=+$("th").value});setDim($("dim").value);PART.O=null;hideResults();matLabel();editor();preview()});
$("edit").onclick=()=>{editing=!editing;order()};
$("auto").onclick=()=>{for(const r of RES)if(r.key==="p")PART.O=null;else{PART[r.key].O=null;PART.O=null}run(secsNow())};
$("ord").onclick=e=>{const m=e.target.dataset.mv;if(!m){const s=e.target.closest("[data-step]");if(s){cancelAnimationFrame(anim);done3=false;step=+s.dataset.step;$("f").value=0;draw();mark()}return}const [key,n,d]=m.split(":"),r=RES.find(x=>x.key===key),ids=r.seq.map(s=>s.i),a=+n,b=a+(+d);[ids[a],ids[b]]=[ids[b],ids[a]];setOrder(key,ids.join()===r.base.join()?null:ids);$("msg").innerHTML+="<br>"+tr("saveOrd")};
function applyLang(){document.documentElement.lang=LANGS[lang];for(const b of $("langs").children)b.classList.toggle("main",+b.dataset.lg===lang);
 for(const el of document.querySelectorAll("[data-i18n]"))el.textContent=tr(el.dataset.i18n);
 for(const el of document.querySelectorAll("[data-ph]"))el.placeholder=tr(el.dataset.ph);
 const m=$("mat").value;$("mat").innerHTML=MATERIALS.map(x=>`<option value="${x[0]}">${Array.isArray(x[1])?x[1][lang]:x[1]}</option>`).join("");if(m)$("mat").value=m;$("ist").textContent=""}
$("langs").onclick=e=>{const lg=e.target.dataset.lg;if(lg===undefined||$("msg").textContent===tr("working"))return;readForm();stash();lang=+lg;settings.lang=LANGS[lang];saveSettings();applyLang();form();toolList();pieceList();
 if(RES.length)show()};
lang=LANGS.indexOf(settings.lang);applyLang();
$("th").innerHTML=THICK.map(t=>`<option value="${t}">${t} mm</option>`).join("");
$("go").onclick=()=>{resTab("sim");calculate();if($("piesa").classList.contains("result"))scrollTo(0,0);else $("msg").scrollIntoView({block:"center"});subLine()};
$("meas").onclick=e=>{const m=e.target.dataset.m;if(m){settings.measure=m;saveSettings();drawFin(finList)}};
const typed=e=>{if(e.target.closest("#tb")){readForm();preview();drawPad()}};
$("piesa").addEventListener("input",typed);$("piesa").addEventListener("change",typed);
$("piesa").addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.tagName==="INPUT"){e.preventDefault();calculate()}});
$("mode").onchange=()=>{readForm();PART.mode=$("mode").value;form()};
const section=type=>{if(dk(PART)===type)return;readForm();stash();drafts[dk(PART)]=PART;PART=drafts[type];force={};form();hideResults()};
$("secP").onclick=()=>section("profile");$("secN").onclick=()=>section("panel");
const side=s=>{if(PART.side===s)return;readForm();pickSide(s);form()};
$("sdC").onclick=()=>side("c");$("sdL").onclick=()=>side("l");
$("selall").onclick=()=>{const v=visiblePieces(),all=v.every(o=>picked.has(o.p.name));for(const o of v)all?picked.delete(o.p.name):picked.add(o.p.name);pieceList()};
$("pdf").onclick=makePdf;
$("comp").value=settings.comp;$("comp").onchange=()=>{const v=num($("comp").value);if(v>=0&&v<=2){settings.comp=v;saveSettings();if(RES.length)show()}else $("comp").value=settings.comp};
$("add").onclick=()=>{readForm();PART.O=null;if(PART.L.length<9){if(PART.L.length){PART.A.push(90);PART.S.push(PART.S[PART.S.length-1]||-1)}PART.L.push(null);sel=PART.L.length-1;form();hideResults()}};
$("tb").onclick=e=>{const i=e.target.dataset.x;if(i!==undefined){readForm();removeSide(+i);form();hideResults()}};
$("tb").onchange=e=>{readForm();PART.O=null;if(e.target.dataset.v!==undefined)form();hideResults()};
$("eadd").onclick=()=>{readForm();if(PART.E.length<4){PART.E.push({d:20,a:90,s:1,on:"B"});form()}};
$("edel").onclick=()=>{readForm();PART.E.pop();form()};
$("save").onclick=save;
$("new").onclick=()=>{if(confirm(tr("clearQ"))){PART=drafts[PART.type]=blank(PART.type);force={};form();hideResults()}};
$("per").onchange=e=>{const d=e.target.dataset;if(d.fp!==undefined)force[d.k].p[+d.fp]=e.target.value;if(d.fd!==undefined)force[d.k].d[+d.fd]=e.target.value;calculate()};
const go=d=>{if(!total())return;cancelAnimationFrame(anim);done3=false;step=Math.max(0,Math.min(total()-1,step+d));$("f").value=0;draw();mark()};
$("prev").onclick=()=>go(-1);$("next").onclick=()=>go(1);$("f").oninput=()=>{cancelAnimationFrame(anim);done3=false;draw()};
$("play").onclick=()=>{cancelAnimationFrame(anim);done3=false;let t0;const tick=t=>{t0??=t;const q=Math.min(1,(t-t0)/2200);$("f").value=q*100;draw();if(q<1)anim=requestAnimationFrame(tick)};anim=requestAnimationFrame(tick)};
$("iso").onpointerdown=e=>{drag=[e.clientX,e.clientY];$("iso").setPointerCapture(e.pointerId)};const keepView=()=>{settings.view=[yaw,pitch];saveSettings()};
$("iso").onpointerup=$("iso").onpointercancel=()=>{if(drag)keepView();drag=null};
$("iso").onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.01;pitch+=(e.clientY-drag[1])*.01;drag=[e.clientX,e.clientY];iso()};
$("v3").onclick=()=>{yaw=-.6;pitch=.4;keepView();iso()};
$("vflip").onclick=()=>{pitch+=Math.PI;keepView();iso()};$("vturn").onclick=()=>{yaw+=Math.PI/2;keepView();iso()};$("vf").onclick=()=>{done3=true;iso()};
$("qp").oninput=pieceList;
$("pieces").onclick=e=>{const d=e.target.dataset;if(d.pick!==undefined){const n=pieces[+d.pick].name;e.target.checked?picked.add(n):picked.delete(n);pdfCount();return}
 const el=e.target.closest("[data-open]");if(!el)return;const i=+el.dataset.open;if(picking){const c=el.querySelector("[data-pick]");c.click();return}if(valid(pieces[i]))openSheet(i)};
$("pieces").onkeydown=e=>{if((e.key==="Enter"||e.key===" ")&&e.target.dataset.open!==undefined){e.preventDefault();e.target.click()}};
$("pick").onclick=()=>{picking=!picking;if(!picking)picked.clear();pieceList()};
$("qt").oninput=toolList;$("mine").onchange=toolList;
$("kp").onclick=()=>{kind="p";$("kp").className="main";$("kd").className="";toolList()};
$("kd").onclick=()=>{kind="d";$("kd").className="main";$("kp").className="";toolList()};
$("tools").onchange=e=>{const w=e.target.dataset.wd;if(w!==undefined){const d=DIES[+w],v=num(e.target.value);if(widthOk(v)){setWidths({[d.cod]:v});saveSettings();hideResults()}e.target.value=dieWidth(d);return}const x=(kind==="p"?PUNCHES:DIES)[+e.target.dataset.i];settings.own[kind][x.cod]=+e.target.value;if(!saveSettings())$("ist").textContent=tr("saveFail")};
$("brand").value=settings.brand;$("model").value=settings.model;
$("brand").onchange=$("model").onchange=()=>{settings.brand=$("brand").value;settings.model=$("model").value;saveSettings()};
for(const el of document.querySelectorAll(".imp"))el.onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>2e6)throw 0;const m=importData(JSON.parse(await f.text()));saveSettings();$("ist").textContent=m;toolList()}catch{$("ist").textContent=tr("badFile")}e.target.value=""};
$("expdb").onclick=()=>exportFile("abkant-scule.json",JSON.stringify(dbObj()));
$("expall").onclick=()=>exportFile("abkant-copie.json",JSON.stringify({format:"abkant-backup",settings,pieces}));
form();
