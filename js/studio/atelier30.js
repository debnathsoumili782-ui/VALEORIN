/* VALEORIN COUTURE52 */
import {expandedIds,makeExpandedRing} from "./rings100.js?v=optics3";
// VALÉORIN • Main Rings extension. Millimetres, local +Z faces the viewer.
import * as T from "three";
import {createMetalMaterial} from "../materials/metal.js";
import {createDiamondMaterial} from "../materials/diamond.js";

// Name, metal, main gem, outline, width, height, setting, shank, accent.
const rows = [
 ["Riviera","Yellow Gold","Blue Sapphire","oval",8,4.6,"compass","pave","Diamond"],
 ["Roseraie","Rose Gold","Morganite","oval",4.4,5.4,"flower","split","Diamond"],
 ["Jardin Vert","Yellow Gold","Emerald","octagon",5.2,6.6,"steps","double","Diamond"],
 ["Ciel de Nuit","Platinum","Diamond","kite",5.2,8.3,"wings","plain","Blue Sapphire"],
 ["Belle Époque","White Gold","Ruby","cushion",5.2,5.2,"lace","pave","Diamond"],
 ["Dune","Yellow Gold","Citrine","hexagon",6.8,6.8,"bezel","wide","Diamond"],
 ["Lune Blanche","Rose Gold","Pearl","round",5.5,5.5,"crescent","sweep","Diamond"],
 ["Orchidée","Platinum","Amethyst","marquise",4.1,7.4,"leaves","split","Pink Sapphire"],
 ["Aurore","Yellow Gold","Yellow Diamond","oval",5,6.6,"sun","plain","Diamond"],
 ["Minuit","White Gold","Black Diamond","round",5.6,5.6,"orbit","double","Diamond"],
 ["Deux Rives","Rose Gold","Aquamarine","pear",4.2,6.1,"twins","sweep","Pink Sapphire"],
 ["Palais","Platinum","Diamond","octagon",6.4,4.8,"fan","pave","Emerald"],
 ["Cerise","Yellow Gold","Ruby","pear",5,7.1,"crown","split","Diamond"],
 ["Églantine","Rose Gold","Pink Sapphire","round",3.8,3.8,"petals","plain","Diamond"],
 ["Glacier","White Gold","Aquamarine","hexagon",5.7,7.1,"snow","double","Diamond"],
 ["Velours","Yellow Gold","Garnet","oval",4.8,6.4,"vintage","wide","Diamond"],
 ["Mistral","Platinum","Diamond","marquise",8.6,4,"wind","sweep","Blue Sapphire"],
 ["Versailles","Yellow Gold","Emerald","pear",4.9,7.5,"pearls","plain","Pearl"],
 ["Équinoxe","Rose Gold","Black Diamond","hexagon",5.3,5.3,"duo","split","Diamond"],
 ["Azur","White Gold","Blue Sapphire","octagon",4.6,7.4,"baguettes","plain","Diamond"],
 ["Soleil Rose","Rose Gold","Pink Diamond","kite",5.4,6.8,"rays","pave","Diamond"],
 ["Perle Royale","Yellow Gold","Pearl","round",5.7,5.7,"bow","double","Emerald"],
 ["Violette","Platinum","Amethyst","cushion",5.4,5.4,"quatrefoil","plain","Diamond"],
 ["Clair de Lune","White Gold","Diamond","oval",4.4,6.2,"moons","split","Blue Sapphire"],
 ["Papillon","Rose Gold","Morganite","marquise",2.2,5.2,"butterfly","plain","Pink Sapphire"],
 ["Ruche","Yellow Gold","Diamond","hexagon",4.2,4.2,"hive","plain","Citrine"],
 ["Sérénade","Platinum","Blue Sapphire","round",4.8,4.8,"ribbon","sweep","Diamond"],
 ["Floraison","Rose Gold","Ruby","round",3.5,3.5,"bouquet","split","Pink Sapphire"],
 ["Nacre","White Gold","Pearl","round",4.2,4.2,"trio","pave","Pearl"],
 ["Impératrice","Yellow Gold","Diamond","octagon",4.8,6.2,"diadem","double","Ruby"]
,
 ["Soleil Doux","Platinum","Yellow Diamond","cushion",6.6,7,"soleil","plain","Diamond"],
 ["Ciel Rosé","Platinum","Pink Diamond","pear",4.35,6.45,"cielrose","bypass","Blue Diamond"]
];
export const atelierIds=rows.map(row=>"atelier-"+row[6]).concat(expandedIds);
const optics={ "Blue Diamond":0x9fd8f3,
 "Diamond":0xffffff,"Pink Diamond":0xffbad3,"Yellow Diamond":0xffd660,
 "Black Diamond":0x313042,"Blue Sapphire":0x264abc,"Pink Sapphire":0xf04594,
 Emerald:0x17b379,Ruby:0xda1746,Amethyst:0x9450da,Aquamarine:0x78dff3,
 Morganite:0xffab9a,Citrine:0xffb426,Garnet:0x9c1539,Pearl:0xfff1dd
};
const pi=Math.PI, tau=2*pi;
function outline(cut){
 if(cut==="radiant")return [[1,.81],[.81,1],[-.81,1],[-1,.81],[-1,-.81],[-.81,-1],[.81,-1],[1,-.81]];
 if(cut==="tapered-baguette")return [[1,.59],[-1,1],[-1,-1],[1,-.59]];
 const polygon=(n,start=0)=>Array.from({length:n},(_,i)=>[Math.cos(start+tau*i/n),Math.sin(start+tau*i/n)]);
 if(cut==="hexagon") return polygon(6);
 if(cut==="kite") return [[1,.22],[0,1],[-1,.22],[0,-1]];
 if(cut==="octagon") return [[1,.69],[.69,1],[-.69,1],[-1,.69],[-1,-.69],[-.69,-1],[.69,-1],[1,-.69]];
 if(cut==="pear") return [[1,-.19],[.92,.23],[.62,.57],[0,1],[-.62,.57],[-.92,.23],[-1,-.19],[-.93,-.53],[-.68,-.81],[-.34,-.96],[0,-1],[.34,-.96],[.68,-.81],[.93,-.53]];
 if(cut==="marquise") return [[1,0],[.91,.35],[.64,.7],[0,1],[-.64,.7],[-.91,.35],[-1,0],[-.91,-.35],[-.64,-.7],[0,-1],[.64,-.7],[.91,-.35]];
 if(cut==="cushion")return polygon(16).map(p=>p.map(x=>Math.sign(x)*Math.abs(x)**.54));
 return polygon(16);
}
function jewel(shape,w,h){
 const v=[],z=Math.min(w,h),n=shape.length;
 const L=(s,d)=>shape.map(([x,y])=>[x*w*s/2,y*h*s/2,d*z]);
 const rings=[L(1,0),L(.82,.11),L(.55,.19)];
 for(let i=0;i<n;i++){
  const j=(i+1)%n;
  v.push(0,0,-.36*z,...rings[0][j],...rings[0][i]);
  for(let k=0;k<2;k++){
   const a=rings[k],b=rings[k+1];
   v.push(...a[i],...a[j],...b[j],...a[i],...b[j],...b[i]);
  }
  v.push(0,0,.19*z,...rings[2][i],...rings[2][j]);
 }
 const g=new T.BufferGeometry();
 g.setAttribute("position",new T.Float32BufferAttribute(v,3));
 g.computeVertexNormals();
 return g;
}
export function makeAtelierRing(id,diameter=17.3){
 if(expandedIds.includes(id)) return makeExpandedRing(id,diameter);
 const row=rows[atelierIds.indexOf(id)];
 if(!row)return null;
 const [name,metal,main,cut,w,h,style,band,accent]=row;
 const mesh=new T.Group();mesh.name=name;
 const R=diameter/2+.78, Z=R+2.87;
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 function gold(p,g,xyz){
  const m=new T.Mesh(g,createMetalMaterial(metal));
  if(xyz)m.position.copy(xyz);p.add(m);return m;
 }
 function line(p,pts,thick,loop=false,n=48){
  if(loop&&pts.length<=8)pts=pts.flatMap((p,i)=>[p,p.clone().lerp(pts[(i+1)%pts.length],.12),p.clone().lerp(pts[(i+1)%pts.length],.88)]);
  const path=new T.CatmullRomCurve3(pts,loop);
  return gold(p,new T.TubeGeometry(path,n,thick,10,loop));
 }
 const head=new T.Group();head.position.z=Z;mesh.add(head);
 // Parametric shoulders, joined into a continuous rear shank.
 const fork=["split","double","sweep"].includes(band);
 const rise=(a,s)=>band==="double"?s*.89:band==="sweep"?s*1.15*Math.sin(2*a):
      band==="split"?s*1.55*Math.cos(a)**2:0;
 const pos=(a,s)=>V(R*Math.sin(a),rise(a,s),R*Math.cos(a));
 if(band==="bypass"){
  line(mesh,Array.from({length:101},(_,i)=>pos(1.19+(tau-2.38)*i/100,0)),.74,false,168);
  for(const s of [-1,1]){
   gold(mesh,new T.SphereGeometry(.74,18,12),pos(s*1.19,0));
   line(mesh,[pos(s*1.19,0),V(s*6.6,s*.7,R-2.3),V(s*4,s*2.19,R+.78),V(s*.65,s*2.96,Z-1.18),V(-s*2,s*3.12,Z-.77)],.54);
  }
 }else if(fork){
  for(const s of [-1,1]) gold(mesh,new T.SphereGeometry(.78,24,16),V(s*R,0,0));
  for(const s of [-1,1])line(mesh,Array.from({length:81},(_,i)=>pos(pi*(i/80-.5),s)),.54,false,128);
  line(mesh,Array.from({length:81},(_,i)=>pos(pi*(.5+i/80),0)),.78,false,128);
  if(band==="double")for(const s of [-1,1])line(mesh,[V(s*R,-.89,0),V(s*R,0,0),V(s*R,.89,0)],.55);
 }else{
  const shank=line(mesh,Array.from({length:128},(_,i)=>pos(tau*i/128,0)),.78,true,224);
  shank.scale.y=band==="wide"?2.1:1.1;shank.name="RingBand";
 }
 function set(parent,x,y,z,c,a,b,gem,tilt=0,role="accent",bezel=false){
  const p=new T.Group();p.position.set(x,y,z);p.rotation.z=tilt;parent.add(p);
  const shape=outline(c),pearl=gem==="Pearl";
  const g=pearl?new T.SphereGeometry(a/2,32,24):jewel(shape,a,b);
  const tone=style==="soleil"&&gem==="Yellow Diamond"?0xffe79b:optics[gem];
  const mat=pearl?new T.MeshPhysicalMaterial({color:0xe4d0bd,roughness:.19,clearcoat:.87,iridescence:.28,envMapIntensity:.74}):
   createDiamondMaterial(g,gem==="Diamond"?{}:{color:tone,absorption:tone,ior:gem.includes("Diamond")?2.417:
    ["Emerald","Morganite","Aquamarine"].includes(gem)?1.58:["Citrine","Amethyst"].includes(gem)?1.55:1.77,dispersion:.35,density:.062});
  const m=new T.Mesh(g,mat);m.userData={isGemstone:true,gemstone:gem,originalGemstone:gem,cut:c,widthMm:a,heightMm:b,diameterMm:a,role};
  p.add(m);
  if(pearl){gold(p,new T.CylinderGeometry(a*.30,a*.24,a*.48,24),V(0,0,-a*.36)).rotation.x=pi/2;}
  else{
   const t=Math.min(.17,a*.085);
   line(p,shape.map(([u,v])=>V(u*(a/2+.025),v*(b/2+.025),bezel?0:-t)),bezel?t*1.4:t,true,36);
   if(!bezel&&a>1.3)for(let j=0;j<4;j++){
    const [u,v]=shape[Math.floor((j+.5)*shape.length/4)];
    gold(p,new T.SphereGeometry(t*1.15,10,8),V(u*a*.49,v*b*.49,.01)).scale.z=1.5;
   }
  }
  return p;
 }
 // Every accent has an under-gallery support attached to the head.
 function add(x,y,a,b=a,c="round",gem=accent,t=0,z=-.38,bezel=false){
  line(head,[V(0,0,-1.42),V(x*.68,y*.68,-1.17),V(x,y,z-.15)],Math.min(.32,a*.2),false,12);
  return set(head,x,y,z,c,a,b,gem,t,"accent",bezel);
 }
 function pair(fn){for(const s of [-1,1])fn(s);}
 function around(count,rx,ry,fn,phase=0){
  for(let j=0;j<count;j++){const t=phase+tau*j/count;fn(rx*Math.cos(t),ry*Math.sin(t),t,j);}
 }
 pair(s=>line(head,[V(s*3.25,0,-3.24),V(s*2.6,0,-1.77),V(0,0,-1.28)],.43));
 const dx=style==="cielrose"?-2.46:style==="twins"?-2.17:style==="duo"?-1.75:0;
 const horizontal=style==="wind";
 const mainSeat=set(head,dx,style==="cielrose"?1.18:0,.1,cut,horizontal?h:w,horizontal?w:h,main,
    style==="cielrose"?pi-.71:horizontal?pi/2:style==="twins"?.26:0,"centre",["bezel","vintage","hive","steps"].includes(style));
 if(main!=="Pearl"){
  const path=outline(cut).map(([x,y])=>V(x*(horizontal?h:w)*.39,y*(horizontal?w:h)*.39,-.84));
  line(mainSeat,path,.16,true);
  for(let i=0;i<4;i++){
   const v=path[Math.floor(i*path.length/4)];
   line(mainSeat,[V(-dx,0,-1.42),v,V(v.x*1.23,v.y*1.23,-.12)],.16,false,12);
  }
 }
 if(band==="pave")pair(s=>{
  for(let i=0;i<6;i++){
   const a=s*(.56+i*1.27/(R+.8));
   const p=set(mesh,(R+.8)*Math.sin(a),0,(R+.8)*Math.cos(a),"round",1.05,1.05,"Diamond");
   p.rotation.y=a;
  }
 });
 switch(style){
 case "soleil":pair(s=>{
  const seat=add(s*4.85,0,2.84,2.74,"tapered-baguette","Diamond",s<0?pi:0,-.58);
  seat.rotation.y=s*.25;
  line(head,[V(6*s,0,-4.8),V(5.24*s,0,-1.22),V(3.34*s,0,-.87)],.34);
 });break;
 case "cielrose":add(2.12,-1.15,4.06,5.57,"radiant","Blue Diamond",-.39,.04);break;
 case "compass":pair(s=>{add(0,s*3.1,1.16);add(4.94*s,0,1.36);});break;
 case "flower":around(12,3.32,3.85,(x,y)=>add(x,y,1.72));break;
 case "steps":pair(s=>{for(let j=0;j<3;j++)add(s*(3.37+1.27*j),0,1.03,4.6-1.1*j,"octagon");});break;
 case "wings":pair(s=>{for(let j=0;j<3;j++)add(s*(3.1+j*1.35),.68-j*.45,1.25,3-j*.44,"marquise",j===1?"Diamond":accent,-s*.46);});break;
 case "lace":around(16,3.78,3.78,(x,y,t,j)=>add(x,y,j%2?1.15:1.52));break;
 case "bezel":pair(s=>{add(s*4.76,0,1.46,1.46,"round",accent,0,-.4,true);});break;
 case "crescent":for(let j=0;j<10;j++){const a=.28+j*.31;add(4.02*Math.cos(a),-3.78*Math.sin(a),1.12-.11*Math.abs(4.5-j));}break;
 case "leaves":pair(s=>{add(s*3.1,1,1.44,3.1,"marquise",accent,-s*.65);add(s*3.7,-1.13,1.5,2.73,"marquise","Diamond",s*.87);});break;
 case "sun":around(14,3.96,4.76,(x,y,t,j)=>add(x,y,1.2,j%2?1.72:2.5,"marquise",accent,t-pi/2));break;
 case "orbit":around(18,4.79,3.55,(x,y,t)=>add(x,y,1.06),.08);break;
 case "twins":add(2.2,0,3.88,5.4,"octagon",accent,-.19,.1);break;
 case "fan":pair(s=>{for(let j=-1;j<=1;j++)add(4.53*s,1.62*j,1.12,2.07,"octagon",j?accent:"Diamond",pi/2+s*j*.26);});break;
 case "crown":for(let j=-3;j<=3;j++){const a=j*.42;add(3.95*Math.sin(a),-4.46*Math.cos(a),1.24,2.44-Math.abs(j)*.29,"marquise",accent,a);}break;
 case "petals":around(8,3.29,3.29,(x,y,t)=>add(x,y,1.96,2.48,"pear",accent,t+pi/2));break;
 case "snow":around(6,3.97,4.73,(x,y,t)=>{add(x,y,1.5);add(x+1.35*Math.cos(t),y+1.35*Math.sin(t),.82);});break;
 case "vintage":pair(s=>{add(s*3.91,0,2.1,2.1,"round",accent,0,-.4,true);for(let j=-1;j<=1;j+=2)add(s*3.13,2.01*j,.97);});break;
 case "wind":pair(s=>{for(let j=0;j<3;j++)add(s*(1.1+1.48*j),s*(2.6-.36*j),1.34-.2*j);});break;
 case "pearls":pair(s=>{add(3.53*s,-.44,2.12);add(2.65*s,1.7,1.1,1.1,"round","Diamond");});break;
 case "duo":add(2.49,0,3.37,3.37,"hexagon",accent,0,.1,true);break;
 case "baguettes":pair(s=>add(s*3.89,0,2.34,4.48,"octagon",accent,0,-.21,true));break;
 case "rays":around(12,3.79,4.4,(x,y,t,j)=>add(x,y,1.11,j%3?1.34:2.42,"octagon",accent,t-pi/2));break;
 case "bow":pair(s=>{add(s*4.24,0,2.37,3.03,"pear",accent,s*pi/2);add(s*5.9,0,1.06,1.06,"round","Diamond");});break;
 case "quatrefoil":around(4,4.06,4.06,(x,y)=>add(x,y,2.31));around(4,4.57,4.57,(x,y)=>add(x,y,1.14),pi/4);break;
 case "moons":pair(s=>{for(let j=-2;j<=2;j++)add(s*(3.93-.27*j*j),j*1.33,1.35-.21*Math.abs(j));});break;
 case "butterfly":pair(s=>{add(s*2.72,1.39,2.65,4.42,"pear",accent,-s*.78);add(s*2.3,-1.64,2.04,2.91,"oval","Diamond",s*.6);});break;
 case "hive":pair(s=>{add(s*3.54,0,2.43,2.43,"hexagon",accent,0,-.3,true);add(s*5.9,0,1.39,1.39,"hexagon","Diamond",0,-.42,true);});break;
 case "ribbon":pair(s=>{for(let j=0;j<6;j++){const a=j*.45;add(s*(2.9*Math.cos(a)+.79),s*2.95*Math.sin(a),.98);}});break;
 case "bouquet":around(7,3,3,(x,y,t,j)=>add(x,y,1.97,1.97,"round",j%2?"Diamond":accent));break;
 case "trio":pair(s=>{add(s*3.65,0,2.84);for(const t of [-1,1])add(s*2.3,t*1.78,1,1,"round","Diamond");});break;
 case "diadem":pair(s=>{add(s*3.77,0,1.95,3.55,"oval");add(s*5.44,0,1.11,2.34,"marquise","Diamond");});for(let j=-2;j<=2;j++)add(j*1.2,4.32-.21*Math.abs(j),.95,1.83-.36*Math.abs(j),"marquise","Diamond",-j*.28);break;
 }
 return {id,name,mesh,width:band==="wide"?3.4:fork?3.8:1.8,bend:()=>0,
    image:"../assets/images/collections/rings/single/"+id+".webp"};
}
