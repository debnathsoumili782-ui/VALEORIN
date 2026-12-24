// Indian inside diameters in mm, AVR Swarna Mahal ring size guide.
// https://www.avrswarnamahal.com/ring-size-guide/
export const sizes=[15.1,15.3,15.5,15.9,16.3,16.5,16.9,17.3,17.5,17.9,18.1,18.5,18.8,19.2,19.4,19.8,20,20.4,20.6,21];
const interrupted=new Set(['band-paperclip-chain','band-beaded','band-braided-ribbon','band-twisted','band-double-chevron','band-scalloped-lace','band-honeycomb','band-floral-vine','atelier-steps']);
const fixed=new Set(['band-milgrain-edge','band-ruby-channel','band-starlight','band-laurel-wreath','band-fluted-gold','band-eternity','eternity']);
export function measure(p){
 if(p.measured)return;
 p.mm??=17.3;p.scale??=1;p.text??='';p.letterSize??=1;p.font??=0;
 p.measured=true;p.canEngrave=false;p.profile=null;
 // Use the continuous rear shank, excluding head, stones and surface decoration.
 if(!interrupted.has(p.id)){
  let best=0;
  p.mesh.traverse(m=>{
   if(!m.isMesh||m.isInstancedMesh||!m.material?.userData?.metal||m.position.length()>.01||m.parent!==p.mesh)return;
   const v=m.geometry.attributes.position;
   let lo=Infinity,hi=-Infinity,r0=Infinity,r1=0,left=0,right=0;
   for(let j=0;j<v.count;j++){
    const x=v.getX(j),y=v.getY(j)*m.scale.y,z=v.getZ(j);
    if(x< -5)left++;if(x>5)right++;
    if(z>-6||Math.abs(x)>.9)continue;
    const r=Math.hypot(x,z);lo=Math.min(lo,y);hi=Math.max(hi,y);r0=Math.min(r0,r);r1=Math.max(r1,r);
   }
   if(!left||!right||hi-lo<.9||r1-r0<.6||Math.abs(r0-p.mm/2)>.2||hi-lo<=best)return;
   best=hi-lo;p.profile={node:m,w:hi-lo,t:r1-r0,r:r0,mid:(hi+lo)/2};
  });
 }
 p.canEngrave=!!p.profile;
 p.adjustable=p.canEngrave&&!fixed.has(p.id)&&!(p.source&&/rope|milgrain/.test(p.source.design.toLowerCase()));
 if(p.profile){
  const {node,w,t,r,mid}=p.profile;
  p.backWidth=p.adjustable?(p.backWidth??w):w;
  p.backDepth=p.adjustable?(p.backDepth??t):t;
  // Gradually blend to the unchanged front, retaining stone and prong placement.
  if(Math.abs(p.backWidth-w)+Math.abs(p.backDepth-t)>.0001){
   const g=node.geometry,a=g.attributes.position;
   for(let i=0;i<a.count;i++){
    const x=a.getX(i),z=a.getZ(i),y=a.getY(i),d=Math.hypot(x,z);
    if(d<1)continue;
    let k=Math.max(0,Math.min(1,(-z/d-.08)/.66));k=k*k*(3-2*k);
    const f=1+k*(p.backDepth/t-1)*(d-r)/d;
    a.setXYZ(i,x*f,y+k*(p.backWidth/w-1)*(y-mid/node.scale.y),z*f);
   }
   a.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
  }
  p.width+=Math.max(0,p.backWidth-w);
 }
}
export function mainStone(p,stones){
 if(p.source||p.id.startsWith('band-'))return;
 const stone=stones[p.stoneIndex==='all'?0:p.stoneIndex||0];
 if(!stone)return;
 const u=stone.userData,w=u.widthMm||u.diameterMm,h=u.heightMm||w;
 if(!w||w<2.25||u.gemstone==='Pearl'||u.cut==='cabochon')return;
 return {stone,w,h};
}
