// VALÉORIN Couture — local XY gem face, +Z table, mm.
// Separate facet families; no texture or photo masquerading as an editable stone.
import * as T from "three";
import {createRoundBrilliant} from "../geometry/stone-cuts.js";
const TAU=Math.PI*2, V=(x,y,z)=>new T.Vector3(x,y,z);
const poly=(n,phase=0)=>Array.from({length:n},(_,i)=>[Math.cos(phase+i*TAU/n),Math.sin(phase+i*TAU/n)]);
const subdivide=p=>p.flatMap((a,i)=>{const b=p[(i+1)%p.length];return [a,[(a[0]+b[0])/2,(a[1]+b[1])/2]]});
export function cutOutline(c){
 switch(c){
 case "emerald":case "asscher":case "radiant":case "baguette":case "princess":{
   const k={emerald:.79,asscher:.60,radiant:.72,baguette:.92,princess:.965}[c];
   return [[1,k],[k,1],[-k,1],[-1,k],[-1,-k],[-k,-1],[k,-1],[1,-k]];
 }
 case "tapered-baguette":return [[1,.55],[-1,1],[-1,-1],[1,-.55]];
 case "trapezoid":return [[1,.63],[-1,1],[-1,-1],[1,-.63]];
 case "pear":return [[1,-.22],[.96,.10],[.76,.39],[.50,.64],[.24,.84],[0,1],[-.24,.84],[-.50,.64],[-.76,.39],[-.96,.10],[-1,-.22],[-.92,-.53],[-.69,-.82],[-.37,-.96],[0,-1],[.37,-.96],[.69,-.82],[.92,-.53]];
 case "marquise":return [[1,0],[.94,.26],[.76,.51],[.50,.72],[.25,.88],[0,1],[-.25,.88],[-.50,.72],[-.76,.51],[-.94,.26],[-1,0],[-.94,-.26],[-.76,-.51],[-.50,-.72],[-.25,-.88],[0,-1],[.25,-.88],[.50,-.72],[.76,-.51],[.94,-.26]];
 case "trillion":return [[.96,-.65],[.92,-.83],[.72,-.94],[0,-1],[-.72,-.94],[-.92,-.83],[-.96,-.65],[-.74,-.15],[-.40,.42],[-.12,.91],[0,1],[.12,.91],[.40,.42],[.74,-.15]];
 case "heart":return [[1,.30],[.97,.57],[.84,.79],[.61,.94],[.36,.99],[.15,.87],[0,.66],[-.15,.87],[-.36,.99],[-.61,.94],[-.84,.79],[-.97,.57],[-1,.30],[-.90,.03],[-.67,-.31],[-.38,-.66],[0,-1],[.38,-.66],[.67,-.31],[.90,.03]];
 case "cushion":return poly(24).map(p=>p.map(x=>Math.sign(x)*Math.pow(Math.abs(x),.58)));
 default:return poly(24);
 }
}
const cache=new Map();
function makeGeometry(v,indexed=false){
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(v,3));
 if(indexed)g.setIndex(Array.from({length:v.length/3},(_,i)=>i));
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function triPush(v,a,b,c,center=V(0,0,0)){
 const n=new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(c,a));
 if(n.lengthSq()<1e-12)return;
 const centroid=a.clone().add(b).add(c).multiplyScalar(1/3).sub(center);
 if(n.dot(centroid)<0)[b,c]=[c,b];
 v.push(...a.toArray(),...b.toArray(),...c.toArray());
}
// Convex facet hull from a small, explicit crown/girdle/pavilion vertex set.
// Merge coplanar triangles into real facets; no visible coplanar diagonal seams.
function convexMesh(points){
 const faces=new Map(),eps=1e-7;
 const p=points,n=p.length;
 for(let i=0;i<n-2;i++)for(let j=i+1;j<n-1;j++)for(let k=j+1;k<n;k++){
  const normal=p[j].clone().sub(p[i]).cross(p[k].clone().sub(p[i]));
  if(normal.lengthSq()<1e-12)continue;
  normal.normalize();let d=normal.dot(p[i]),positive=false,negative=false;
  for(let q=0;q<n;q++){const h=normal.dot(p[q])-d;if(h>eps)positive=true;else if(h< -eps)negative=true;if(positive&&negative)break;}
  if(positive&&negative)continue;
  if(positive){normal.negate();d=-d;}
  const key=[normal.x,normal.y,normal.z,d].map(z=>Math.round(z*1e5)).join(",");
  if(faces.has(key))continue;
  const coplanar=p.filter(a=>Math.abs(normal.dot(a)-d)<eps*10);
  if(coplanar.length>=3)faces.set(key,{normal,coplanar});
 }
 const out=[];
 for(const {normal,coplanar} of faces.values()){
  const o=coplanar[0],u=coplanar[1].clone().sub(o).normalize(),v=normal.clone().cross(u).normalize();
  const q=coplanar.map(a=>({a,x:a.clone().sub(o).dot(u),y:a.clone().sub(o).dot(v)})).sort((a,b)=>a.x-b.x||a.y-b.y);
  const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const lo=[],hi=[];
  for(const a of q){while(lo.length>=2&&cross(lo.at(-2),lo.at(-1),a)<eps)lo.pop();lo.push(a);}
  for(const a of q.slice().reverse()){while(hi.length>=2&&cross(hi.at(-2),hi.at(-1),a)<eps)hi.pop();hi.push(a);}
  const ring=lo.slice(0,-1).concat(hi.slice(0,-1)).map(a=>a.a);
  for(let j=1;j<ring.length-1;j++)triPush(out,ring[0],ring[j],ring[j+1]);
 }
 if(out.length<27)throw new Error("Invalid couture facet hull");
 return out;
}
const stepCuts=new Set(["emerald","asscher","baguette","tapered-baguette","trapezoid"]);
// Separate crown and pavilion rings on a stepped silhouette. Tapered side stones preserve their outline.
function stepMesh(c,w,h){
 const sh=cutOutline(c),d=Math.min(w,h);
 const z=[-.47,-.405,-.285,-.14,-.012,.012,.082,.137,.176];
 const s=[.085,.30,.57,.83,1,1,.86,.70,.56];
 const rings=s.map((r,k)=>sh.map(([x,y])=>V(x*w*r/2,y*h*r/2,z[k]*d)));
 const out=[],n=sh.length;
 for(let k=0;k<rings.length-1;k++)for(let i=0;i<n;i++){
  const j=(i+1)%n;triPush(out,rings[k][i],rings[k][j],rings[k+1][j]);triPush(out,rings[k][i],rings[k+1][j],rings[k+1][i]);
 }
 for(const k of [0,rings.length-1])for(let i=1;i<n-1;i++)triPush(out,rings[k][0],rings[k][i],rings[k][i+1]);
 return makeGeometry(out);
}
// Real round brilliant uses the original studio's crown/pavilion engine and its refraction.
// Affine oval retains the same exact facet topology, with its elongated girdle.
function roundOval(c,w,h){
 const d=Math.min(w,h),g=createRoundBrilliant(d);
 g.rotateX(Math.PI/2); // original +Y table becomes +Z
 g.scale(w/d,h/d,1);
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function fancyHull(c,w,h){
 const outline=cutOutline(c),sh=outline.length<12?subdivide(outline):outline;
 const n=sh.length,d=Math.min(w,h),pts=[];
 const P=(p,s,z)=>V(p[0]*w*s/2,p[1]*h*s/2,z*d);
 // Distinct small table, tilted star facets, crown mains, and elongated pavilion mains.
 const tc={pear:.54,marquise:.50,cushion:.55,radiant:.54,princess:.62,trillion:.54}[c]??.55;
 const crown={princess:.145,radiant:.165,cushion:.17,trillion:.155}[c]??.176;
 const depth={princess:.52,radiant:.47,cushion:.445,trillion:.42}[c]??.43;
 const tables=[];
 for(let j=0;j<n;j++){
  pts.push(P(sh[j],1,.012),P(sh[j],1,-.012));
  if(j%2===0){const t=P(sh[j],tc,crown);tables.push({j,t});pts.push(t);}
 }
 // Explicit intermediate star and lower-girdle points make triangular and kite facets.
 for(let q=0;q<tables.length;q++){
  const a=tables[q],b=tables[(q+1)%tables.length],index=(a.j+1)%n;
  const mid=a.t.clone().add(b.t).multiplyScalar(.5);
  const star=mid.lerp(P(sh[index],1,.012),.46);star.z+=d*.014;
  pts.push(star);
  const p=P(sh[index],.67,-depth*.30);p.z-=d*.015;pts.push(p);
 }
 // A narrow keel for elongated cuts; square mixed cuts retain a pointed culet.
 if(["pear","marquise","radiant"].includes(c)){
  pts.push(V(0,h*.052,-depth*d),V(0,-h*.052,-depth*d));
 }else pts.push(V(0,0,-depth*d));
 return makeGeometry(convexMesh(pts));
}
// Heart is a concave outline and cannot use the old convex-ray solver.
// Preserve the notch; a faceted physical material is selected by its indexed geometry.
function heartMesh(w,h){
 const sh=cutOutline("heart"),d=Math.min(w,h),n=sh.length,v=[];
 const L=(s,z)=>sh.map(([x,y])=>V(x*w*s/2,y*h*s/2,z*d));
 const a=L(1,-.012),b=L(1,.012),top=L(.56,.177),culet=V(0,-h*.07,-d*.43);
 // Separate lower-girdle and pavilion mains rather than one conical fan.
 // The girdle silhouette, culet depth and outside dimensions stay fixed.
 const lower=sh.map(([x,y],j)=>{const r=j%2?.54:.60;return V(x*w*r/2,y*h*r/2,-d*(j%2?.225:.17));});
 // CCW outline: wind each fan and strip explicitly. The old crown omitted
 // a fourth triangle per sector, leaving 60 open edges. A centred star
 // avoids a folded sliver along the side of the concave crown.
 const emit=(a,b,c)=>v.push(...a.toArray(),...b.toArray(),...c.toArray());
 for(let j=0;j<n;j++){
  const k=(j+1)%n;
  const star=b[j].clone().add(b[k]).add(top[k]).add(top[j]).multiplyScalar(.25);
  star.z+=d*.018;
  emit(culet,lower[k],lower[j]);
  emit(lower[j],lower[k],a[k]);emit(lower[j],a[k],a[j]);
  emit(a[j],a[k],b[k]);emit(a[j],b[k],b[j]);
  emit(b[j],b[k],star);emit(b[k],top[k],star);emit(top[k],top[j],star);emit(top[j],b[j],star);
 }
 const tris=T.ShapeUtils.triangulateShape(top.map(p=>new T.Vector2(p.x,p.y)),[]);
 for(const [i,j,k] of tris)triPush(v,top[i],top[j],top[k]);
 return makeGeometry(v,true);
}
export function coutureGeometry(c,w,h){
 if(!(w>0&&h>0))throw new Error("Invalid gemstone dimensions");
 // Cache the expensive cut templates; return independently disposable copies.
 const key=[c,w,h].join(":");
 if(cache.has(key))return cache.get(key).clone();
 let g;
 if(c==="round"||c==="oval")g=roundOval(c,w,h);
 else if(stepCuts.has(c))g=stepMesh(c,w,h);
 else if(c==="heart")g=heartMesh(w,h);
 else g=fancyHull(c,w,h);
 g.userData.coutureCut=c;cache.set(key,g);
 return g.clone();
}
