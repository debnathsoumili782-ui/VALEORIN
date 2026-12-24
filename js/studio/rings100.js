// VALÉORIN — 52 new editable original main rings. All geometry in millimetres.
import * as T from "three";
import {createMetalMaterial} from "../materials/metal.js";
import {createDiamondMaterial} from "../materials/diamond.js";
import {createGemstoneMaterial,GEMSTONE_PRESETS} from "../materials/gemstone.js";
import {designs} from "./rings100-data.js?v=finish1";
import {cutOutline as outline,coutureGeometry} from "./couture-cuts.js?v=optics3";
export const expandedIds=designs.map((_,i)=>"atelier-couture-"+String(i+1).padStart(2,"0"));
const PI=Math.PI, TAU=2*PI, V=(x,y,z)=>new T.Vector3(x,y,z);
function material(g,gem,w){
 const p=GEMSTONE_PRESETS[gem];
 if(!p)throw new Error("Unsupported gemstone "+gem);
 if(g.index)return createGemstoneMaterial(gem,w);
 if(gem==="Diamond")return createDiamondMaterial(g);
 return createDiamondMaterial(g,{color:p.color,absorption:p.absorption,ior:p.ior,dispersion:gem.includes("Diamond")?.95:gem==="Emerald"?.32:.4,density:({"Pink Diamond":.022,"Blue Diamond":.022,"Yellow Diamond":.025,"Champagne Diamond":.028,"Emerald":.065,"Blue Sapphire":.065}[gem]??.04)});
}
function perimeter(c,w,h,extra,count){
 const pts=outline(c).map(([x,y])=>V(x*(w/2+extra),y*(h/2+extra),0));
 const lengths=pts.map((p,i)=>p.distanceTo(pts[(i+1)%pts.length]));
 const total=lengths.reduce((a,b)=>a+b,0);
 return Array.from({length:count},(_,i)=>{
  let pos=(i+.5)*total/count,j=0;while(pos>lengths[j]&&j<lengths.length-1)pos-=lengths[j++];
  return pts[j].clone().lerp(pts[(j+1)%pts.length],pos/lengths[j]);
 });
}
export function makeExpandedRing(id,mm=17.3){
 const i=expandedIds.indexOf(id);if(i<0)return null;
 const [name,metal,gem,cut,w,h,style,band,other,otherCut,otherW,otherH]=designs[i];
 const mesh=new T.Group();mesh.name=name;
 const head=new T.Group();mesh.add(head);
 const R=mm/2+.69, topR=R+.69;
 const mainZ=topR+Math.min(w,h)*.43+.22;
 const baseMetal=createMetalMaterial(metal);
 function gold(parent,geo,pos){
  const m=new T.Mesh(geo,baseMetal.clone());m.material.userData={...baseMetal.userData};if(pos)m.position.copy(pos);parent.add(m);return m;
 }
 function tube(parent,pts,r=.16,closed=false,segments=36){
  const path=new T.CatmullRomCurve3(pts,closed,"centripetal");
  return gold(parent,new T.TubeGeometry(path,segments,r,18,closed));
 }
 function bead(parent,pos,r){return gold(parent,new T.SphereGeometry(r,20,14),pos);}
 function rail(parent,c,a,b,z,r,extra=0){
  return tube(parent,outline(c).map(([x,y])=>V(x*(a/2+extra),y*(b/2+extra),z)),r,true,Math.max(40,outline(c).length*4));
 }
 function stone(parent,x,y,z,c,a,b,kind="Diamond",tilt=0,role="accent",bezel=false,rotY=0){
  const seat=new T.Group();seat.position.set(x,y,z);seat.rotation.set(0,rotY,tilt,"YXZ");parent.add(seat);
  const g=coutureGeometry(c,a,b),m=new T.Mesh(g,material(g,kind,a));
  m.userData={isGemstone:true,gemstone:kind,originalGemstone:kind,cut:c==="tapered-baguette"?"baguette":c,widthMm:a,heightMm:b,diameterMm:a,role};
  seat.add(m);
  const d=Math.min(a,b),r=Math.min(.31,Math.max(.070,d*.062));
  if(bezel){
   rail(seat,c,a,b,.008*d,r*1.33,.025);
   rail(seat,c,a*.85,b*.85,-d*.24,r*.75);
  }else{
   rail(seat,c,a*.86,b*.86,-d*.14,r*.60);
   const p=outline(c);
   const byAngle=t=>p.reduce((a,b)=>Math.abs(Math.atan2(Math.sin(Math.atan2(b[1],b[0])-t),Math.cos(Math.atan2(b[1],b[0])-t)))<Math.abs(Math.atan2(Math.sin(Math.atan2(a[1],a[0])-t),Math.cos(Math.atan2(a[1],a[0])-t)))?b:a);
   const angles=c==="pear"?[PI/2,PI*.91,PI*1.24,PI*1.76,PI*.09]:
     c==="marquise"?[PI/2,PI*1.5,0,PI]:
     c==="heart"?[PI*.30,PI*.70,PI*1.5]:
     c==="trillion"?[PI/2,PI*1.18,PI*1.82]:
     (role==="centre"&&c==="round"&&[5,31,44,45].includes(i))?Array.from({length:6},(_,j)=>PI/2+j*PI/3):
     [PI/4,PI*3/4,PI*5/4,PI*7/4];
   for(const angle of angles){
    const [u,v]=byAngle(angle);
    const xyz=V(u*a*.505,v*b*.505,.018*d);
    if(role==="centre"||d>1.75){
     const tip=V(u*a*.47,v*b*.47,.065*d);
     tube(seat,[V(u*a*.29,v*b*.29,-d*.39),V(u*a*.51,v*b*.51,-d*.12),xyz,tip],r*.77,false,20);
     bead(seat,tip,r*.84);
    }else bead(seat,xyz,r*.88);
   }
  }
  return seat;
 }
 // The main gemstone is traversed first so existing individual stone selectors work.
 const duo=style==="duo",xMain=duo?-(w/2+.22):0,yMain=duo?.58:0;
 const s0=stone(head,xMain,yMain,mainZ,cut,w,h,gem,duo?-.24:([2,10,11,29].includes(i)?PI:0),"centre",style.startsWith("bezel"));
 function support(x,y,z,c,a,b){
  const zBase=Math.sqrt(Math.max(0,topR*topR-Math.min(x*x,topR*topR*.88)));
  const d=Math.min(a,b);
  tube(head,[V(x,0,zBase-.12),V(x*.84,y*.68,z-d*.42),V(x,y,z-d*.24)],Math.max(.10,Math.min(.30,d*.043)),false,14);
 }
 support(xMain,yMain,mainZ,cut,w,h);
 const railZ=mainZ-Math.min(w,h)*.31;
 // Lower gallery seat makes the head structurally readable from the side.
 if(!duo){
  rail(s0,cut,w*.70,h*.70,railZ-mainZ,.17);
  for(const s of [-1,1])tube(head,[V(s*w*.47,0,Math.sqrt(Math.max(0,topR*topR-w*w*.22))),V(s*w*.36,0,railZ-.38),V(s*w*.34,0,railZ)],.24,false,16);
 }
 function accent(x,y,c,a,b=a,kind="Diamond",angle=0,z=mainZ-.60){
  const m=stone(head,x,y,z,c,a,b,kind,angle);
  support(x,y,z,c,a,b);return m;
 }
 const pair=fn=>[-1,1].forEach(fn);
 function side(c,a,b,kind="Diamond",angle=0){
  pair(s=>accent(s*(w/2+a/2+.13),0,c,a,b,kind,(c==="tapered-baguette"||c==="trapezoid")?(s<0?PI:0):s*angle,mainZ-.68));
 }
 function halo(extra,sz,mode="round"){
  const count=Math.max(10,Math.round(PI*(w+h+extra*4)/2/(sz+.02)));
  rail(head,cut,w+2*extra,h+2*extra,mainZ-.79,.16);
  perimeter(cut,w,h,extra,count).forEach((p,j)=>{
   const radial=Math.atan2(p.y,p.x);
   const c=mode==="mixed"&&j%2===0?"marquise":mode==="petal"&&j%2===0?"pear":"round";
   const a=c==="round"?sz:sz*.78,b=c==="round"?sz:sz*1.34;
   stone(head,p.x,p.y,mainZ-.42,c,a,b,"Diamond",c==="round"?0:radial-PI/2);
  });
 }
 function leafPair(s,base,kind="Diamond"){
  accent(s*base,1.10,"marquise",1.25,2.8,kind,-s*.63,mainZ-.88);
  accent(s*(base+.64),-1.10,"marquise",1.18,2.6,"Diamond",s*.78,mainZ-1.23);
 }
 switch(style){
 case "baguette":side("tapered-baguette",2.8,3.55);break;
 case "emerald-baguette":side("tapered-baguette",2.55,3.05,"Emerald");break;
 case "pear-sides":pair(s=>accent(s*(w/2+1.83+.12),0,"pear",2.35,3.65,"Diamond",-s*PI/2,mainZ-.68));break;
 case "trillion-sides":pair(s=>accent(s*(w/2+1.56+.14),0,"trillion",2.75,3.12,"Diamond",-s*PI/2,mainZ-.66));break;
 case "trapezoid":side("trapezoid",2.55,4.1);break;
 case "oval-sides":side("oval",2.75,4.0);break;
 case "halo":halo(.77,1.25);break;
 case "double-halo":halo(.65,1.06);halo(1.73,1.03);break;
 case "floral-halo":{
  const count=8,rx=w/2+1.28,ry=h/2+1.28;
  rail(head,cut,w+1.70,h+1.70,mainZ-.82,.15);
  for(let k=0;k<count;k++){
    const t=PI/2+k*TAU/count;stone(head,rx*Math.cos(t),ry*Math.sin(t),mainZ-.37,"marquise",1.75,3.05,"Diamond",t-PI/2);
  }break;
 }
 case "petal-halo":{
  rail(head,cut,w+1.50,h+1.50,mainZ-.8,.17);
  perimeter(cut,w,h,.85,12).forEach(p=>stone(head,p.x,p.y,mainZ-.42,"round",1.85,1.85,"Diamond"));
  break;
 }
 case "milgrain-halo":
  halo(.92,1.25);perimeter(cut,w,h,1.67,70).forEach(p=>bead(head,V(p.x,p.y,mainZ-.61),.10));break;
 case "tiara":halo(.89,1.55,"petal");break;
 case "hidden-halo":
  perimeter(cut,w*.76,h*.76,.20,18).forEach(p=>stone(head,p.x,p.y,mainZ-1.0,"round",.86,.86,"Diamond"));break;
 case "steps":pair(s=>{for(let k=0;k<3;k++)accent(s*(w/2+.76+k*1.25),0,"baguette",1.10,3.8-k*.93,"Diamond",0,mainZ-.65-k*.44);});break;
 case "fan":pair(s=>{for(let k=-1;k<=1;k++)accent(s*(w/2+1.2+(.28*Math.abs(k))),k*1.62,"baguette",1.0,2.45,"Diamond",s*(PI/2+k*.30),mainZ-.72);});break;
 case "open-vine":pair(s=>{
  for(const t of [-1,1]){
   const b=w/2+.5, zz=mainZ-1.0;
   tube(head,[V(s*b,t*.45,zz),V(s*(b+1.35),t*1.8,zz-.6),V(s*(b+2.7),t*1.2,zz-1.4),V(s*(b+1.35),t*.15,zz-.6)],.21,true,22);
  }
 });break;
 case "vine":case "bezel-vine":pair(s=>{
 if(i===25){for(let j=0;j<2;j++)accent(s*(w/2+1.1+j*1.65),0,"marquise",1.28,2.50,"Diamond",s*PI*.35,mainZ-.85-j*.32);}
 else{
  leafPair(s,w/2+1.0);
  if(i===9){const b=w/2+.45;for(const t of [-1,1])tube(head,[V(s*b,0,mainZ-1.05),V(s*(b+1.65),t*1.44,mainZ-1.22),V(s*(b+3),0,mainZ-2.00),V(s*(b+1.40),t*.30,mainZ-1.35)],.18,true,42);}
 }
 });break;
 case "bypass":pair(s=>{
 const path=new T.CatmullRomCurve3([V(s*7.0,0,topR-2.4),V(s*4.5,s*1.45,mainZ-1.9),V(s*1.8,s*2.8,mainZ-1.05),V(-s*.85,s*4.4,mainZ-.98)]);
 const g=new T.TubeGeometry(path,56,.42,20,false);gold(head,g);
 });break;
 case "spray":{
  const x=w/2+.66;
  accent(x+.20,2.66,"marquise",1.30,2.72,"Diamond",-.83,mainZ-.80);
  accent(x+1.16,.95,"marquise",1.32,2.90,"Diamond",-1.03,mainZ-.99);
  accent(x+.25,-.90,"marquise",1.24,2.54,"Diamond",.72,mainZ-.85);
  accent(x-.24,-2.20,"marquise",1.08,2.20,"Diamond",.52,mainZ-1.05);
  break;
 }
 case "scroll":pair(s=>{
  tube(head,[V(s*6.2,0,topR-1.8),V(s*4.8,s*1.8,mainZ-1.4),V(s*3.7,s*2.2,mainZ-.9),V(s*3.45,s*.7,mainZ-.85),V(s*4.4,s*.45,mainZ-1.1)],.25);
  for(let k=0;k<3;k++)accent(s*(w/2+.6+k*.82),s*(1.5-k*.25),"round",.85,.85,"Diamond",0,mainZ-.96-k*.3);
 });break;
 case "clusters":case "floral-sides":pair(s=>{
  const a=w/2+1.15;
  accent(s*a,0,"round",1.8);accent(s*(a-.3),1.32,"marquise",1.1,2.1,"Diamond",-s*.7);
  accent(s*(a+.17),-1.4,"pear",1.15,1.8,"Diamond",s*.6);});break;
 case "graduated-round":pair(s=>{for(let k=0;k<3;k++){const a=1.8-k*.34;accent(s*(w/2+1.00+k*1.48),0,"round",a,a,"Diamond",0,mainZ-.70-k*.65);}});break;
 case "five-oval":case "five-round":pair(s=>{const c=style==="five-oval"?"oval":"round";
  const a=2.8,b=c==="oval"?4.5:a;
  accent(s*(w/2+a/2+.28),0,c,a,b,"Diamond",0,mainZ-.64);
  accent(s*(w/2+a+1.33),0,c,1.95,c==="oval"?3.12:1.95,"Diamond",0,mainZ-1.32);});break;
 case "duo":{
  const x=otherW/2+.22,y=-.58,z=mainZ-.22;
  stone(head,x,y,z,otherCut,otherW,otherH,other,.25,"centre");
  support(x,y,z,otherCut,otherW,otherH);break;
 }
 }
 // Parametric smooth rounded shank, rear solid section supports sizing and engraving.
 // A split ring is one rear shank and TWO front rails, not a triple-band impostor.
 const fork=band.startsWith("split"),sweep=band.startsWith("sweep");
 const join=1.48,spread=1.48;
 const sb=a=>sweep?1.12*Math.sin(2*a)*Math.max(0,Math.cos(a)):0;
 const sep=a=>Math.abs(a)>join?0:spread*Math.pow(Math.max(0,Math.cos(a*PI/(2*join))),1.4)*(band.includes("cross")?Math.cos(a*PI/join):1);
 function shankStrip(a0,a1,yfn,halfW,halfD,segments,cap=false){
  const verts=[],ix=[],cross=24;
  for(let j=0;j<=segments;j++){
   const t=j/segments,a=a0+(a1-a0)*t,aw=halfW(a,t),ad=halfD(a,t),y=yfn(a,t);
   for(let k=0;k<cross;k++){
    const q=k*TAU/cross,cs=Math.cos(q),sn=Math.sin(q);
    const rr=R+ad*Math.sign(cs)*Math.pow(Math.abs(cs),.82);
    const dy=aw*Math.sign(sn)*Math.pow(Math.abs(sn),.82);
    verts.push(rr*Math.sin(a),y+dy,rr*Math.cos(a));
   }
  }
  for(let j=0;j<segments;j++)for(let k=0;k<cross;k++){
   const a=j*cross+k,b=j*cross+(k+1)%cross,c=(j+1)*cross+(k+1)%cross,d=(j+1)*cross+k;
   ix.push(a,b,d,b,c,d);
  }
  if(cap)for(let k=1;k<cross-1;k++)ix.push(0,k+1,k,segments*cross,segments*cross+k,segments*cross+k+1);
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(verts,3));g.setIndex(ix);g.computeVertexNormals();
  // Ensure normals on front radial surface point outward.
  const pp=g.attributes.position,nn=g.attributes.normal;
  if(pp.getX(0)*nn.getX(0)+pp.getZ(0)*nn.getZ(0)<0){
   const a=g.index.array;for(let j=0;j<a.length;j+=3)[a[j+1],a[j+2]]=[a[j+2],a[j+1]];g.index.needsUpdate=true;g.computeVertexNormals();
  }
  return gold(mesh,g);
 }
 const rear=shankStrip(fork?join:0,fork?TAU-join:TAU,sb,()=>.88,()=>.69,fork?150:224,fork);rear.name="RingBand";
 if(fork)pair(s=>{
  shankStrip(-join,join,a=>s*sep(a),a=>.44+.08*(1-sep(a)/spread),()=>.54,132,true);
 });
 if(band.includes("pave"))pair(s=>{
  for(let n=0;n<7;n++){
   const a=s*(Math.asin(Math.min(.85,w/(2*R)))+.14+n*.105);
   if(Math.abs(a)>1.35)continue;
   const rr=R+(fork?.53:.68);
   if(fork)for(const t of [-1,1])stone(mesh,rr*Math.sin(a),t*sep(a),rr*Math.cos(a),"round",.84,.84,"Diamond",0,"accent",false,a);
   else stone(mesh,rr*Math.sin(a),sb(a),rr*Math.cos(a),"round",.96,.96,"Diamond",0,"accent",false,a);
  }
 });
 baseMetal.dispose();
 return {id,name,mesh,width:fork?3.55:1.77,bend:()=>0,mm,image:"../assets/images/collections/rings/single/"+id+".webp"};
}
