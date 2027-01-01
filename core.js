'use strict';
// Geometrie, coliziuni și căutarea ordinii. Fără AI, fără internet.
function points(L,T){const p=[[0,0]];let h=90;L.forEach((l,i)=>{const q=p[i];p.push([q[0]+l*Math.cos(h*R),q[1]+l*Math.sin(h*R)]);if(i<T.length)h+=T[i]});return p}
function place(L,T,done,i,f,m){const a=T.map((t,k)=>k===i?t*f:(done>>k&1)?t:0),p=points(L,a);let h=90;for(let k=0;k<i;k++)h+=a[k];
 const r=(90-(h+Math.sign(T[i])*(90+Math.abs(a[i])/2)))*R,c=Math.cos(r),s=Math.sin(r),o=p[i+1];
 return p.map(q=>{const x=q[0]-o[0],y=q[1]-o[1];return [m*(x*c-y*s),x*s+y*c]})}
function cross(a,b,c,d){const s=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return s(a,b,c)*s(a,b,d)<0&&s(c,d,a)*s(c,d,b)<0}
function inside(p,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!=(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
const rect=(w,y0,y1)=>[[-w,y0],[w,y0],[w,y1],[-w,y1]];
const topOf=k=>Math.max(...k.puncte.map(p=>p[1]));
// lățimea matriței: cea introdusă de utilizator, altfel o valoare acoperitoare
const dieWidth=d=>d.latime||Math.max(50,Math.round(d.v*1.5+10));
const dieHalf=d=>dieWidth(d)/2;
// obstacole: cuțit, port-sculă, grindă, matriță, masă
function obstacles(k,d,t){const h=topOf(k)+t/2,w=dieHalf(d),y=-t/2-.7;
 return [k.puncte.map(p=>[p[0],p[1]+t/2+.3]),rect(24,h,h+35),rect(40,h+35,h+125),[[-w,y],[w,y],[w,y-d.inaltime],[-w,y-d.inaltime]],rect(Math.max(30,w+8),y-d.inaltime,-5000)] // masa: perete plin până jos
 .map(P=>({P,x0:Math.min(...P.map(p=>p[0])),x1:Math.max(...P.map(p=>p[0])),y0:Math.min(...P.map(p=>p[1])),y1:Math.max(...P.map(p=>p[1]))}))}
function hit(a,b,obs){for(const o of obs){if(Math.max(a[0],b[0])<o.x0||Math.min(a[0],b[0])>o.x1||Math.max(a[1],b[1])<o.y0||Math.min(a[1],b[1])>o.y1)continue;
  if(inside(a,o.P)||inside(b,o.P)||inside([(a[0]+b[0])/2,(a[1]+b[1])/2],o.P)||o.P.some((c,n)=>cross(a,b,c,o.P[(n+1)%o.P.length])))return true}return false}
function clear(L,T,done,i,m,obs,t,f0=0){for(let s=0;s<=16;s++){const p=place(L,T,done,i,f0+(1-f0)*s/16,m);
 for(let j=0;j<p.length-1;j++){if(j===i||j===i+1)continue;const a=p[j],b=p[j+1],l=L[j],nx=-(b[1]-a[1])/l*t/2,ny=(b[0]-a[0])/l*t/2;
  if(hit([a[0]+nx,a[1]+ny],[b[0]+nx,b[1]+ny],obs)||hit([a[0]-nx,a[1]-ny],[b[0]-nx,b[1]-ny],obs))return false}}return true}
// spatele mașinii (opritorul) este în dreapta
function gauge(L,T,done,i,m){const p=place(L,T,done,i,0,m),backA=p[i][0]>p[i+1][0],side=backA?p.slice(0,i+1):p.slice(i+2);
 return {x:Math.max(...side.map(q=>q[0])),endA:backA,formed:backA?(done&((1<<i)-1))!==0:(done>>(i+1))!==0}}
// Cota reală la opritor. Pe margine îndoită se adaugă jumătate din scăderea de îndoire
// (k × grosime la 90°), proporțional pentru alte unghiuri.
function gaugeReal(L,T,done,i,m,t,rad,k){const base=gauge(L,T,done,i,m),L2=L.slice();
 const bd=b=>2*Math.tan(Math.min(b,90)*R/2)*(rad+t)-b*R*(rad+.44*t);
 T.forEach((a,j)=>{if(j!==i&&(done>>j&1)&&(base.endA?j<i:j>i)){const h=k*t*bd(Math.abs(a))/bd(90);L2[j]+=h;L2[j+1]+=h}});
 const p=place(L2,T,done,i,0,m),side=base.endA?p.slice(0,i+1):p.slice(i+2),x=Math.max(...side.map(q=>q[0]));
 const far=side.filter(q=>x-q[0]<.3).map(q=>q[1]),y=far.reduce((a,b)=>Math.abs(b)<Math.abs(a)?b:a);
 return {x,y:base.formed&&Math.abs(y)>1.5?y:0,endA:base.endA,formed:base.formed}}
// cât trebuie să se retragă opritorul ca partea din spate să nu îl lovească în timpul îndoirii
function retract(L,T,done,i,m,ty){const start=place(L,T,done,i,0,m),backA=start[i][0]>start[i+1][0],pick=p=>backA?p.slice(0,i+2):p.slice(i+1);
 const x0=Math.max(...pick(start).filter((_,n)=>backA?n<=i:n>0).map(q=>q[0]));let over=0;
 for(let s=1;s<=30;s++){const P=pick(place(L,T,done,i,s/30,m));
  for(let j=0;j<P.length-1;j++)for(let k=0;k<=20;k++){const x=P[j][0]+(P[j+1][0]-P[j][0])*k/20,y=P[j][1]+(P[j+1][1]-P[j][1])*k/20;
   if(y>ty-15&&y<ty+10&&x-x0>over)over=x-x0}}
 return over>.5?Math.ceil((over+5)/5)*5:0}
// knives: lista de cuțite permise; dies[i]: matrița pentru îndoirea i; forced[i]: cuțit impus sau null
// V: indicii laturilor variabile; opritorul nu se poate lua de la capătul care le conține
function gaugeOk(V,L,T,done,i,m){const a=gauge(L,T,done,i,m).endA;return !V.some(v=>a?v<=i:v>i)}
// Stare pe fiecare îndoire: 0 neîndoită, 1 pre-îndoită, 2 gata (număr în baza 3).
// P[i] = pre-îndoirea cerută (unghi de îndoire cu semn) sau 0. auto: propune și singur pre-îndoiri la 130°.
function solve(L,T,knives,dies,t,forced,pen,V,P=[],auto=false){
 const n=T.length,depth=j=>Math.min(j,n-1-j),outer=[...T.keys()].sort((a,b)=>depth(a)-depth(b)||a-b);
 const memo=new Map(),cache=new Map(),uniq=[],seen=new Set();
 for(const k of [...knives].sort((a,b)=>pen(a)-pen(b))){const sig=k.unghi+JSON.stringify(k.puncte);if(!seen.has(sig)){seen.add(sig);uniq.push(k)}}
 const list=uniq.concat(forced.filter(k=>k&&!uniq.includes(k)));
 const state=(code,i)=>Math.floor(code/3**i)%3,preA=i=>P[i]||Math.sign(T[i])*50,end=3**n-1;
 function go(code,last,tool,fresh){if(code===end)return {cost:0,seq:[]};const key=code+","+last+","+tool+","+fresh;if(memo.has(key))return memo.get(key);let best=null;
  const S=T.map((_,j)=>state(code,j)),cur=T.map((a,j)=>S[j]===2?a:S[j]===1?preA(j):0),pres=S.filter(x=>x===1).length;
  for(const i of outer){const from=S[i];if(from===2||i===fresh)continue;const use=forced[i]?[list.indexOf(forced[i])]:uniq.map((_,x)=>x);
   const targets=from===1?[2]:P[i]?[1]:auto&&Math.abs(T[i])>=55&&pres<2?[2,1]:[2];
   const done=S.reduce((u,x,j)=>x&&j!==i?u|1<<j:u,0),f0=from===1?Math.abs(preA(i)/T[i]):0;
   for(const to of targets){const Ts=cur.slice();Ts[i]=to===2?T[i]:preA(i);
    for(const m of[1,-1])for(const ki of use){
     if(from===0&&!gaugeOk(V,L,Ts,done,i,m))continue;if(list[ki].unghi>181-Math.abs(Ts[i]))continue;
     const ck=code+","+i+","+to+","+m+","+ki;let free=cache.get(ck);if(free===undefined){free=clear(L,Ts,done,i,m,obstacles(list[ki],dies[i],t),t,f0);cache.set(ck,free)}if(!free)continue;
     const s=Math.sign(T[i]),r=go(code+(to-from)*3**i,s,ki,to===1?i:-1);if(!r)continue;
     const c=r.cost+pen(list[ki])+(last&&s!==last?1:0)+(tool>=0&&ki!==tool?10:0)+(from===0?(g=>(g.formed?1:0)+g.x*.15)(gauge(L,Ts,done,i,m)):0) // cote mici la opritor = partea mare spre operator
     +(to===1&&!P[i]?30:0)
      // întâi îndoirile de la capete (dacă sunt de cel mult 100° interior), apoi spre mijloc
      +(from===0?8*T.filter((a,j)=>j!==i&&S[j]===0&&Math.abs(a)>=80&&depth(j)<depth(i)).length:0);
     if(!best||c<best.cost)best={cost:c,seq:[{i,m,done,T:Ts,f0,pre:to===1,re:from===1,k:list[ki]},...r.seq]}}}}
  memo.set(key,best);return best}
 const r=go(0,0,-1,-1);return r&&r.seq}
// alegerea matriței: unghi <= unghiul piesei, V cât mai aproape de 8 x grosimea; întâi montate, apoi depozit, apoi catalog
function pickDie(dies,own,interior,t,flange){
 const fit=dies.filter(d=>d.unghi<=interior&&d.v>=5.5*t&&d.v<=12.5*t);
 const pool=fit.length?fit:dies.filter(d=>d.unghi<=interior);if(!pool.length)return null;
 const minF=d=>d.v/2/Math.sin(interior*R/2);
 const score=d=>(flange<minF(d)?100000:0)+(2-(own[d.cod]||0))*1000+Math.abs(d.v-8*t)*10+Math.abs(d.unghi-(interior>=80?86:30))/100;
 const d=pool.reduce((a,b)=>score(b)<score(a)?b:a);return {die:d,min:minF(d),short:flange<minF(d)}}
// cote exterioare -> desfășurată (aproximare cu factor K)
function toFlat(L,A,t,rad){return L.map((l,j)=>{let v=l;for(const i of[j-1,j]){if(i<0||i>=A.length)continue;const bend=180-A[i],ossb=Math.tan(Math.min(bend,90)*R/2)*(rad+t),ba=bend*R*(rad+.44*t);v-=(2*ossb-ba)/2}return +v.toFixed(1)})}
// ordinea aleasă de utilizator: order = lista îndoirilor; pentru fiecare pas alege orientarea și cuțitul
function replay(L,T,order,knives,dies,t,forced,pen,V,P=[]){
 const S=T.map(()=>0),preA=i=>P[i]||Math.sign(T[i])*50,seq=[],seen=new Set();let tool=null,last=0;
 const uniq=[...knives].sort((a,b)=>pen(a)-pen(b)).filter(k=>{const g=k.unghi+JSON.stringify(k.puncte);return seen.has(g)?false:(seen.add(g),true)});
 order.forEach((i,n)=>{const from=S[i],to=from===0&&order.indexOf(i,n+1)>=0?1:2,done=S.reduce((u,x,j)=>x&&j!==i?u|1<<j:u,0),f0=from===1?Math.abs(preA(i)/T[i]):0;
  const Ts=T.map((a,j)=>j===i?(to===2?a:preA(i)):S[j]===2?a:S[j]===1?preA(j):0),use=forced[i]?[forced[i]]:uniq,fit=use.filter(k=>k.unghi<=181-Math.abs(Ts[i]));
  const score=(k,m)=>pen(k)+(last&&Math.sign(T[i])!==last?1:0)+(tool&&k!==tool?10:0)+(from===0?gauge(L,Ts,done,i,m).x*.15:0);
  let best=null;for(const m of[1,-1])for(const k of fit){if(from===0&&!gaugeOk(V,L,Ts,done,i,m))continue;const c=score(k,m);if(best&&c>=best.c)continue;
   if(clear(L,Ts,done,i,m,obstacles(k,dies[i],t),t,f0))best={c,m,k,bad:false}}
  if(!best){const ms=[1,-1].filter(m=>from!==0||gaugeOk(V,L,Ts,done,i,m)),m=(ms.length?ms:[1,-1]).sort((a,b)=>gauge(L,Ts,done,i,a).x-gauge(L,Ts,done,i,b).x)[0];best={m,k:fit[0]||use[0],bad:true}}
  seq.push({i,m:best.m,done,T:Ts,f0,pre:to===1,re:from===1,k:best.k,bad:best.bad});S[i]=to;tool=best.k;last=Math.sign(T[i])});
 return seq}
