'use strict';
// Transformă fișa piesei (HTML-ul din ui.js) într-un PDF A4 adevărat, cu text și desene vectoriale.
let FONTS=null;
async function pdfFonts(){if(FONTS)return FONTS;
 const get=async f=>{const r=await fetch(f);if(!r.ok)throw new Error(f);const b=new Uint8Array(await r.arrayBuffer());let s="";for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)};
 return FONTS=await Promise.all([get("font-regular.ttf"),get("font-bold.ttf")])}
async function buildPdf(html){
 const [reg,bold]=await pdfFonts(),pdf=new jspdf.jsPDF({unit:"mm",format:"a4",compress:true});
 pdf.addFileToVFS("r.ttf",reg);pdf.addFont("r.ttf","F","normal");pdf.addFileToVFS("b.ttf",bold);pdf.addFont("b.ttf","F","bold");
 const M=12,W=210-2*M,BOTTOM=297-M,PT=25.4/72,LH=1.25;let y=M;
 const font=(pt,b,c="#111111")=>{pdf.setFont("F",b?"bold":"normal");pdf.setFontSize(pt);pdf.setTextColor(c)};
 // rupe și cuvintele mai lungi decât coloana
 const wrap=(t,w)=>pdf.splitTextToSize(t,w).flatMap(l=>{const o=[];let c="";for(const ch of l){if(c&&pdf.getTextWidth(c+ch)>w){o.push(c);c=""}c+=ch}o.push(c);return o});
 const height=(n,pt)=>n*pt*PT*LH;
 const room=h=>{if(y+h>BOTTOM){pdf.addPage();y=M;return true}return false};
 const put=(lines,x,y0,pt)=>lines.forEach((l,i)=>pdf.text(l,x,y0+pt*PT*(.95+i*LH)));
 const para=(t,pt,b,c,after=2)=>{font(pt,b,c);for(const l of wrap(t,W)){room(height(1,pt));font(pt,b,c);put([l],M,y,pt);y+=height(1,pt)}y+=after};
 const num=(el,a)=>+el.getAttribute(a)||0;
 function drawing(svg,x,y0,w,h){const [vx,vy,vw,vh]=svg.getAttribute("viewBox").split(" ").map(Number),k=Math.min(w/vw,h/vh),ox=x+(w-vw*k)/2-vx*k,oy=y0+(h-vh*k)/2-vy*k,X=v=>ox+v*k,Y=v=>oy+v*k;
  pdf.setLineCap("round");pdf.setLineJoin("round");
  for(const el of svg.children){const fill=el.getAttribute("fill");
   if(el.localName==="path"){const p=el.getAttribute("d").replace(/[MZ]/g,"").split("L").map(s=>s.trim().split(/\s+/).map(Number));
    if(fill&&fill!=="none"){pdf.setFillColor(fill);pdf.lines(p.slice(1).map((q,i)=>[(q[0]-p[i][0])*k,(q[1]-p[i][1])*k]),X(p[0][0]),Y(p[0][1]),[1,1],"F",true);continue}pdf.setDrawColor(el.getAttribute("stroke"));pdf.setLineWidth(num(el,"stroke-width")*k);
    const dash=el.getAttribute("stroke-dasharray");pdf.setLineDashPattern(dash?dash.split(/[\s,]+/).map(v=>+v*k):[],0);
    for(let i=1;i<p.length;i++)pdf.line(X(p[i-1][0]),Y(p[i-1][1]),X(p[i][0]),Y(p[i][1]));pdf.setLineDashPattern([],0)}
   else if(el.localName==="rect"){pdf.setFillColor(fill);const r=num(el,"rx")*k;pdf.roundedRect(X(num(el,"x")),Y(num(el,"y")),num(el,"width")*k,num(el,"height")*k,r,r,"F")}
   else if(el.localName==="circle"){pdf.setFillColor(fill);pdf.circle(X(num(el,"cx")),Y(num(el,"cy")),num(el,"r")*k,"F")}
   else if(el.localName==="text"){font(num(el,"font-size")*k/PT,false,fill);pdf.text(el.textContent,X(num(el,"x")),Y(num(el,"y")),{align:"center"})}}
  pdf.setLineCap("butt");pdf.setLineJoin("miter")}
 const SHARE=[.08,.3,.24,.14,.24],PAD=1.6,TP=10;
 // o celulă: rânduri despărțite de <br>, fiecare cu grosimea lui
 const cell=(td,w)=>{const out=[];let cur="",b=td.localName==="th";const flush=()=>{if(cur.trim()){font(TP,b);for(const l of wrap(cur.trim(),w-2*PAD))out.push([l,b])}cur=""};
  for(const n of td.childNodes){if(n.localName==="br")flush();else if(n.localName==="b"){flush();const o=b;b=true;cur=n.textContent;flush();b=o}else cur+=n.textContent}flush();return out};
 function table(t){const rows=[...t.querySelectorAll("tr")].map(tr=>{let col=0;const cells=[...tr.children].map(td=>{const span=+td.getAttribute("colspan")||1,x=M+W*SHARE.slice(0,col).reduce((a,b)=>a+b,0),w=W*SHARE.slice(col,col+span).reduce((a,b)=>a+b,0);col+=span;return {x,w,lines:cell(td,w)}});
   return {cells,h:Math.max(...cells.map(c=>height(Math.max(1,c.lines.length),TP)))+2*PAD}});
  const row=r=>{pdf.setDrawColor("#999999");pdf.setLineWidth(.2);for(const c of r.cells){pdf.rect(c.x,y,c.w,r.h);c.lines.forEach(([l,b],i)=>{font(TP,b);put([l],c.x+PAD,y+PAD+height(i,TP),TP)})}y+=r.h};
  rows.forEach((r,i)=>{if(room(r.h)&&i)row(rows[0]);row(r)});y+=3}
 const doc=new DOMParser().parseFromString(html,"text/html");
 [...doc.querySelectorAll("section")].forEach((sec,n)=>{if(n)pdf.addPage();y=M;
  for(const el of sec.children){
   if(el.localName==="h1")para(el.textContent,18,true,"#111111",1);
   else if(el.localName==="table")table(el);
   else if(el.localName==="p")para(el.textContent,el.className==="n"?9:11,false,el.className==="n"?"#555555":"#111111");
   else if(el.className==="d"){const parts=[...el.children],gap=8,w=(W-gap*(parts.length-1))/parts.length;let low=y;
    parts.forEach((d,i)=>{const x=M+i*(w+gap);let yy=y;for(const c of d.children){
     if(c.localName==="svg"){drawing(c,x,yy,w,55);yy+=57}
     else{const pt=c.localName==="h2"?13:11;font(pt,pt===13);const l=wrap(c.textContent,w);put(l,x,yy,pt);yy+=height(l.length,pt)+1.5}}
     low=Math.max(low,yy)});y=low+2}}});
 return pdf.output("blob")}
