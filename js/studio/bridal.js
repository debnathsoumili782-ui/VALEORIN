import {buildCoutureBridal} from "./bridal-couture.js?v=optics3";
import * as T from "three";
import {ConvexGeometry} from "three/addons/geometries/ConvexGeometry.js";
import {createMetalMaterial} from "../materials/metal.js";
import {createDiamondMaterial} from "../materials/diamond.js";
import {faceted} from "./gem-bands.js";
const tau=Math.PI*2, V=(...xyz)=>new T.Vector3(...xyz);
const tint={"Pink Diamond":0xffc2d0,"Yellow Diamond":0xffe28b,"Blue Diamond":0xa5dafb};
const shape={
 Asscher:[6.5,6.5],Emerald:[5.9,8.1],Round:[6.7,6.7],Oval:[6,8.3],Radiant:[6,7.9],
 Pear:[6,8.6],Marquise:[5,9],Cushion:[6.5,6.8],Princess:[6.4,6.4],Kite:[5.9,8.4],
 Heart:[7,6.7],Trillion:[7.4,6.6]
};
function cutGeometry(c,w,h){
 if(["Round","Oval","Pear","Marquise","Princess"].includes(c))return faceted(c.toLowerCase(),w,h);
 if(c==="Heart"){
  const path=new T.Shape();
  path.moveTo(0,h*.28);
  for(const s of [1,-1]){
   if(s===1){
    path.bezierCurveTo(.2*w,.72*h,.65*w,.42*h,.45*w,0);
    path.quadraticCurveTo(.38*w,-.22*h,0,-.5*h);
   }else{
    path.quadraticCurveTo(-.38*w,-.22*h,-.45*w,0);
    path.bezierCurveTo(-.65*w,.42*h,-.2*w,.72*h,0,h*.28);
   }
  }
  const geo=new T.ExtrudeGeometry(path,{depth:.12,bevelSize:.45,bevelThickness:.55,bevelSegments:1,curveSegments:6});
  geo.translate(0,0,-.06);return geo;
 }
 const points=[V(0,0,-.39*w)];
 for(const [r,z] of [[1,0],[.85,.095],[.58,.17],[.72,-.16]]){
  const l=c==="Asscher"?.54:c==="Radiant"?(r===.85?.66:.84):.72;
  let corners=[[1,l],[l,1],[-l,1],[-1,l],[-1,-l],[-l,-1],[l,-1],[1,-l]];
  if(c==="Kite")corners=[[0,1],[1,.13],[0,-1],[-1,.13]];
  if(c==="Trillion")corners=[[0,1],[1,-.8],[0,-1],[-1,-.8]];
  if(c==="Cushion"){
   const f=x=>Math.sign(x)*Math.abs(x)**.54;
   corners=Array.from({length:16},(_,j)=>[f(Math.sin(tau*j/16)),f(Math.cos(tau*j/16))]);
  }
  for(const [x,y] of corners)points.push(V(x*r*w/2,y*r*h/2,z*w));
 }
 return new ConvexGeometry(points);
}
export function bridalPart(item,i){
 const b=item.bands[i], main=/solitaire/i.test(b.design);
 const name=main?b.design.replace(' solitaire engagement ring',' solitaire'):b.design;
 const part={id:'set-'+item.id+'-'+i,main,name,metal:b.metal,source:b,image:item.image,mm:17.3,scale:1,
  setName:item.name,mesh:new T.Group(),text:'',font:0,letterSize:1};
 build(part);return part;
}
export function build(part){
 if(part.source?.coutureBridal)return buildCoutureBridal(part);
 const {source:b,main,mm,scale,metal,mesh}=part;
 const design=b.design.toLowerCase(),width=main?1.78:1.64;
 const r=mm/2, trig=a=>Math.acos(T.MathUtils.clamp(Math.cos(a),-1,1));
 const angular=design.includes('chevron'), arch=/arch|curve|leaf|fan/.test(design);
 const bend=a=>angular?-2.15*Math.max(0,1-trig(a)/.96):arch?-1.55*Math.exp(-((trig(a)/.56)**2)):0;
 part.width=width;part.bend=bend;mesh.name=part.name;
 function metalMesh(parent,g,p){
  const o=new T.Mesh(g,createMetalMaterial(metal));parent.add(o);if(p)o.position.copy(p);return o;
 }
 const pos=(a,x,y)=>V(x*Math.sin(a),bend(a)+y,x*Math.cos(a));
 // Rounded rectangular profile with a flat inner wall for the inscription.
 const v=[],idx=[],N=288,M=32;
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){
  const a=i*tau/N,t=j*tau/M,f=x=>Math.sign(x)*Math.abs(x)**.4;
  v.push(...pos(a,r+.68*(1+f(Math.cos(t))),width*.5*f(Math.sin(t))).toArray());
  const k=i*M+j,l=i*M+(j+1)%M,p=(k+M)%(M*N),q=(l+M)%(M*N);
  idx.push(k,p,l,l,p,q);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
 metalMesh(mesh,g).name='RingBand';
 if(design.includes('rope'))for(const phase of [0,Math.PI]){
  const pts=Array.from({length:512},(_,j)=>pos(j*tau/512,r+1.29+.17*Math.cos(18*tau*j/512+phase),.44*Math.sin(18*tau*j/512+phase)));
  metalMesh(mesh,new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),512,.38,10,true));
 }
 if(design.includes('milgrain'))for(const side of [-1,1]){
  const n=152,dots=new T.InstancedMesh(new T.SphereGeometry(.13,8,6),createMetalMaterial(metal),n);
  for(let j=0;j<n;j++)dots.setMatrixAt(j,new T.Matrix4().setPosition(pos(tau*j/n,r+1.28,.62*side)));
  mesh.add(dots);
 }
 function gem(a,cut,w,h,rotation,z){
  const p=new T.Group();p.position.copy(pos(a,z,0));p.rotation.y=a;p.rotateZ(rotation);mesh.add(p);
  const geo=cutGeometry(cut,w,h),kind=b.stones[0].gemstone,color=tint[kind];
  const mat=cut==='Heart'?new T.MeshPhysicalMaterial({color:color||0xffffff,metalness:.38,roughness:.085,clearcoat:1,flatShading:true}):
   createDiamondMaterial(geo,color?{color,absorption:color,ior:2.417,density:.03,dispersion:.9}:{});
  const m=new T.Mesh(geo,mat);
  m.userData={isGemstone:true,gemstone:kind,originalGemstone:b.stones[0].gemstone,cut:cut.toLowerCase(),widthMm:w,heightMm:h,diameterMm:w,role:main?'centre':'accent'};
  p.add(m);
  const claws=({Pear:[[0,-1],[.93,.45],[-.93,.45]],Marquise:[[0,1],[0,-1],[1,0],[-1,0]],
   Heart:[[-.9,.34],[.9,.34],[0,-1]],Trillion:[[0,1],[1,-.8],[-1,-.8]],Kite:[[0,1],[1,.13],[-1,.13],[0,-1]]})[cut];
  const c=['Round','Oval'].includes(cut)?.71:.86;
  for(const [x,y] of claws||[[c,c],[-c,c],[c,-c],[-c,-c]]){
   const X=x*w*.49,Y=y*h*.49,t=main?.185:.089;
   metalMesh(p,new T.SphereGeometry(t,10,8),V(X,Y,t*.62));
   if(main){
    const line=new T.CatmullRomCurve3([V(.21*X,.21*Y,r+.95-z),V(.77*X,.77*Y,-.17*w),V(X,Y,t*.62)]);
    metalMesh(p,new T.TubeGeometry(line,16,t,10,false));
   }else metalMesh(p,new T.CylinderGeometry(t,t,.51,8),V(X,Y,-.17)).rotation.x=Math.PI/2;
  }
  if(main){
   const gallery=metalMesh(p,new T.TorusGeometry(.37*w,.17,10,48),V(0,0,-.19*w));gallery.scale.y=h/w;
  }
 }
 if(main){
  const cut=b.stones[0].cut,[w,h]=shape[cut];
  part.faceHeight=(design.includes('east-west')?w:h)*scale;
  part.size=[w*scale,h*scale];
  gem(0,cut,w*scale,h*scale,design.includes('east-west')?Math.PI/2:cut==='Pear'?Math.PI:0,r+1.52+.4*w*scale);
 }else if(b.stones.length){
  const cut=b.stones[0].cut,leaf=cut==='Marquise',bag=cut==='Baguette',fan=design.includes('fan');
  const n=fan?4:leaf?4:bag?5:8,step=(leaf?2.29:bag&&!fan?1.96:1.29)/(r+1.43);
  for(let j=-n;j<=n;j++){
   const a=j*step,rot=(leaf||bag&&!fan?Math.PI/2:0)+Math.atan((bend(a+.01)-bend(a-.01))/(.02*(r+1.43)));
   gem(a,bag?'Emerald':cut,leaf?1.07:bag?1.09:1.15,leaf?2.15:fan?2.64-.31*Math.abs(j):bag?1.81:1.15,rot,r+1.47);
  }
 }
}
