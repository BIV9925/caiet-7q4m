'use strict';
// Catalogul de scule. Codurile, unghiurile și înălțimile: catalogul Trumpf. CONTURURILE SUNT APROXIMATE.
const R=Math.PI/180;
function contour(angle,h,goose){const w=angle<60?4:7,th=w/Math.tan(angle*R/2),top=h;
 const p=goose?[[0,0],[w,th],[14,th+12],[14,62],[10,75],[10,top],[-10,top],[-10,62],[3,48],[3,th+14],[-w,th]]
              :[[0,0],[w,th],[w,60],[10,70],[10,top],[-10,top],[-10,70],[-w,60],[-w,th]];
 return p.map(q=>[+q[0].toFixed(2),+q[1].toFixed(2)])}
const PUNCHES=[["OW200/K",86,1,120,0],["OW201/K",86,1,120,1],["OW202/K",28,1,120,0],["OW203/K",60,4,120,0],["OW204/K",86,1,120,0],["OW222/K",20,1,166,0],["OW223/K",86,1,160,1],["OW243/K",86,1,160,1],["OW244/K",86,1,160,1],["OW255/K",55,1,160,0],["OW280/K",80,.5,140,0],["OW282/K",28,1,166,0],
["OW200/S",86,1,220,0],["OW201/S",86,1,220,1],["OW202/S",28,1,220,0],["OW203/S",60,4,220,0],["OW210/S",28,1,140,1],["OW240/S",86,4,220,0],["OW250/S",86,1,234,1],["OW260/S",60,4,250,0],["OW261/S",60,6,220,0],["OW270/S",86,4,250,0],["OW300/S",86,1,300,0],["OW400/S",81,4,400,0]]
.map(([cod,unghi,raza,inaltime,g])=>({cod,unghi,raza,inaltime,puncte:contour(unghi,inaltime,g)}));
PUNCHES.push({cod:"GN-generic",unghi:86,raza:1,inaltime:220,puncte:[[0,0],[7,7.5],[9,18],[-26,80],[-26,110],[10,170],[10,220],[-10,220],[-10,175],[-50,118],[-50,72],[-7,7.5]]});
const DIES=[["EV W4/30°",4,30],["EV W4/84°",4,84],["EV W5/30°",5,30],["EV W5/84°",5,84],["EV001",6,30],["EV020",6,86],["EV040",6,90],["EV002",8,30],["EV021",8,86],["EV041",8,90],["EV003",10,30],["EV022",10,86],["EV042",10,90],["EV004",12,30],["EV023",12,86],["EV043",12,90],["EV005",16,30],["EV024",16,86],["EV044",16,90],["EV006",20,30],["EV025",20,86],["EV007",24,30],["EV026",24,86],["EV027",30,86],["EV W30/30°",30,30],["EV028",40,86],["EV W40/30°",40,30],["EV029",50,86],["EV W50/30°",50,30]]
.map(([cod,v,unghi])=>({cod,v,unghi,inaltime:100}));
const MATERIALS=[["magnelis","Magnelis ZM310",.16],["sendzimir","Sendzimir",.16],["inox304",["Inox 304","Stainless 304","RVS 304"],.2],["inox316",["Inox 316","Stainless 316","RVS 316"],.2],["alu",["Aluminiu","Aluminium","Aluminium"],.16],["negru",["Oțel negru","Mild steel","Zwart staal"],.16],["perfo",["Perforată","Perforated","Geperforeerd"],.16]];
const THICK=[.75,1,1.25,1.5,2,2.5,3,4];
