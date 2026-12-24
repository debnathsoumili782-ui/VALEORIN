import {buildBridalEngagement} from "./bridal-engagement.js?v=optics3";
// Original VALÉORIN bridal designs — 3D, parametric, millimetres.
import * as T from "three";
import {createMetalMaterial} from "../materials/metal.js";
import {createDiamondMaterial} from "../materials/diamond.js";
import {createGemstoneMaterial,GEMSTONE_PRESETS} from "../materials/gemstone.js";
import {coutureGeometry,cutOutline} from "./couture-cuts.js?v=optics3";
const TAU=Math.PI*2,V=(x,y,z)=>new T.Vector3(x,y,z);
const signedPow=(x,p)=>Math.sign(x)*Math.pow(Math.abs(x),p);

export function buildCoutureBridal(part){
 if(part.source?.coutureBridal?.setting)return buildBridalEngagement(part);
 const {source:b,mesh,mm,metal}=part;
 const p=b.coutureBridal,main=p.kind==="solitaire",scale=main?(part.scale||1):1;
 const R=mm/2+.66, width=p.width||1.72, halfDepth=.66;
 const depth=p.relief||0, front=a=>Math.acos(T.MathUtils.clamp(Math.cos(a),-1,1));
 const bend=a=>(p.inward?-1:1)*(p.kind.includes("chevron")?-depth*Math.max(0,1-front(a)/1.04):
  depth?-depth*Math.exp(-Math.pow(front(a)/.64,2)):0);
 part.main=main;part.width=width;part.bend=bend;part.faceHeight=width;mesh.name=part.name;
 const gold=createMetalMaterial(metal||b.metal);
 function metalMesh(parent,g,pos){
  const mat=gold.clone();mat.userData={...gold.userData};const m=new T.Mesh(g,mat);
  if(pos)m.position.copy(pos);parent.add(m);return m;
 }
 const at=(a,r,y=0)=>V(r*Math.sin(a),bend(a)+y,r*Math.cos(a));
 const tube=(parent,pts,r,closed=false,segments=64)=>metalMesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pts,closed,"centripetal"),segments,r,14,closed));
 const bead=(parent,pos,r)=>metalMesh(parent,new T.SphereGeometry(r,16,12),pos);
 // Rear shank is continuous and flat enough on the inside for engraving.
 const N=224,M=32,verts=[],indices=[];
 for(let j=0;j<N;j++){
  const a=TAU*j/N;
  for(let k=0;k<M;k++){
   const t=TAU*k/M;
   const v=at(a,R+halfDepth*signedPow(Math.cos(t),.65),width*.5*signedPow(Math.sin(t),.65));
   verts.push(...v.toArray());
   const u=j*M+k,v1=j*M+(k+1)%M,w1=((j+1)%N)*M+k,x1=((j+1)%N)*M+(k+1)%M;
   indices.push(u,v1,w1,v1,x1,w1);
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();
 if(geo.attributes.normal.getZ(0)<0){for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];geo.setIndex(indices);geo.computeVertexNormals();}
 metalMesh(mesh,geo).name="RingBand";
 function diamondMat(g,kind,w){
  if(g.index)return createGemstoneMaterial(kind,w);
  if(kind==="Diamond")return createDiamondMaterial(g);
  const info=GEMSTONE_PRESETS[kind];
  return createDiamondMaterial(g,{color:info.color,absorption:info.absorption,ior:info.ior,density:.025,dispersion:.95});
 }
 function gem(a,c,w,h,kind,angle=0,radial=R+halfDepth+.08,role="accent",channel=false){
  const group=new T.Group();group.position.copy(at(a,radial));group.rotation.set(0,a,angle,"YXZ");mesh.add(group);
  const g=coutureGeometry(c,w,h),m=new T.Mesh(g,diamondMat(g,kind,w));
  m.userData={isGemstone:true,gemstone:kind,originalGemstone:kind,cut:c,widthMm:w,heightMm:h,diameterMm:w,role};
  group.add(m);
  const d=Math.min(w,h),r=main?.20:.075;
  if(channel)return;
  const outline=cutOutline(c);
  const corners=c==="marquise"?(main?[Math.PI/2,.15*Math.PI,.85*Math.PI,1.15*Math.PI,1.5*Math.PI,1.85*Math.PI]:[Math.PI/2,0,Math.PI,Math.PI*1.5]):c==="pear"?[Math.PI/2,.12*Math.PI,.88*Math.PI,1.23*Math.PI,1.77*Math.PI]:c==="heart"?[.29,.71,1.19,1.5,1.81].map(n=>n*Math.PI):[.25,.75,1.25,1.75].map(n=>n*Math.PI);
  for(const t of corners){
   const q=outline.reduce((best,v)=>Math.cos(Math.atan2(v[1],v[0])-t)>Math.cos(Math.atan2(best[1],best[0])-t)?v:best);
   const x=q[0]*w*.49,y=q[1]*h*.49;
   if(main){
    tube(group,[V(.25*x,.25*y,R+.40-radial),V(.78*x,.78*y,-d*.28),V(x,y,.005*d),V(.93*x,.93*y,.067*d)],r, false,24);
    bead(group,V(.93*x,.93*y,.067*d),r*.95);
   }else bead(group,V(x,y,.02*d),r);
  }
  if(main){
   tube(group,outline.map(([x,y])=>V(x*w*.37,y*h*.37,-d*.28)),.16,true,Math.max(48,outline.length*3));
   for(const sign of [-1,1]){
    const x=sign*w*.35,z=Math.sqrt(Math.max(1,(R+halfDepth)**2-x*x));
    tube(mesh,[V(x,0,z),V(x,0,radial-d*.48),V(x,0,radial-d*.27)],.18,false,22);
   }
  }
 }
 if(main){
  const s=b.stones[0],w=p.w*scale,h=p.h*scale;
  const cut=s.cut.toLowerCase();part.faceHeight=h;part.size=[w,h];
  gem(0,cut,w,h,s.gemstone,0,R+halfDepth+Math.min(w,h)*.45+.12,"centre");
 }else if(p.kind==="rope"){
  for(const offset of [0,Math.PI]){
   const pts=Array.from({length:420},(_,k)=>{const a=k*TAU/420,t=a*19+offset;
    return at(a,R+halfDepth-.04+.24*Math.cos(t),.48*Math.sin(t));});
   tube(mesh,pts,.30,true,420);
  }
 }else if(b.stones.length){
  const s=b.stones[0],c=s.cut.toLowerCase(),leaf=c==="marquise",bag=p.kind==="baguette"||p.kind==="square-channel",square=p.kind==="square-channel";
  const w=leaf?1.05:bag?(square?1.5:1.12):1.20,h=leaf?2.35:bag?1.65:1.20;
  const step=(leaf?2.55:bag?(square?1.65:1.26):1.43)/(R+halfDepth);
  const n=leaf?3:square?6:8;
  const indices=leaf?(p.leafCount===7?[-3,-2,-1,0,1,2,3]:[-2.5,-1.5,-.5,.5,1.5,2.5]):Array.from({length:n*2+1},(_,i)=>i-n);
  for(const k of indices){
   const a=k*step;
   const tangent=Math.atan2(bend(a+.004)-bend(a-.004),.008*(R+halfDepth));
   gem(a,c,w,h,s.gemstone,(leaf?Math.PI/2:0)+tangent,R+halfDepth+.04,"accent",bag);
  }
  if(leaf)for(let k=indices[0]-.5;k<=indices.at(-1)+.5;k++)bead(mesh,at(k*step,R+halfDepth+.12),.14);
  if(bag)for(const side of [-1,1]){
   const amax=(n+.6)*step;
   tube(mesh,Array.from({length:81},(_,k)=>at((k/80*2-1)*amax,R+halfDepth+.13,side*.91)),.14,false,80);
  }
 }
 gold.dispose();
 return part;
}
