import * as T from 'three';

// Indexed concave stones need triangle intersections, not convex plane
// intersections or screen-space transmission. Build a small, stackless BVH
// over the actual stone. Only the photo scene uses this optical material.
export function gemBVH(geometry){
 const p=geometry.getAttribute('position'),index=geometry.index;
 const n=index?index.count:p.count;
 if(n%3||n/3>384)return null;
 const triangles=[],edgeMap=new Map();
 const vertex=i=>new T.Vector3().fromBufferAttribute(p,index?index.getX(i):i);
 const key=v=>v.toArray().map(x=>Math.round(x*1e5)).join(',');
 for(let i=0;i<n;i+=3){
  const vertices=[vertex(i),vertex(i+1),vertex(i+2)];
  for(let j=0;j<3;j++){
   const x=key(vertices[j]),y=key(vertices[(j+1)%3]),k=[x,y].sort().join('|');
   edgeMap.set(k,(edgeMap.get(k)||0)+1);
  }
  const box=new T.Box3().setFromPoints(vertices);
  triangles.push({vertices,box,centre:box.getCenter(new T.Vector3())});
 }
 // Only use internal tracing for closed solids.
 if(!triangles.length||[...edgeMap.values()].some(n=>n!==2))return null;
 const nodes=[],ordered=[];
 function build(ts){
  const i=nodes.length,b=new T.Box3();for(const t of ts)b.union(t.box);
  const node={box:b,first:0,count:0,escape:0};nodes.push(node);
  if(ts.length<=4){node.first=ordered.length;node.count=ts.length;ordered.push(...ts)}
  else{
   const s=b.getSize(new T.Vector3()),axis=s.x>=s.y&&s.x>=s.z?'x':s.y>=s.z?'y':'z';
   ts.sort((a,b)=>a.centre[axis]-b.centre[axis]);const mid=ts.length>>1;
   build(ts.slice(0,mid));build(ts.slice(mid));
  }
  node.escape=nodes.length;return i;
 }
 build(triangles);
 const tArray=new Float32Array(ordered.length*12),nArray=new Float32Array(nodes.length*12);
 ordered.forEach((t,i)=>t.vertices.forEach((v,j)=>tArray.set([v.x,v.y,v.z,0],i*12+j*4)));
 nodes.forEach((n,i)=>{
  const a=n.box.min,b=n.box.max;
  nArray.set([a.x,a.y,a.z,n.count,b.x,b.y,b.z,n.first,n.escape,0,0,0],i*12);
 });
 const make=(data,h)=>{const tex=new T.DataTexture(data,3,h,T.RGBAFormat,T.FloatType);tex.minFilter=tex.magFilter=T.NearestFilter;tex.generateMipmaps=false;tex.needsUpdate=true;return tex};
 return {nodes,ordered,triangles:make(tArray,ordered.length),tree:make(nArray,nodes.length),size:nodes[0].box.getSize(new T.Vector3()).length(),dispose(){this.triangles.dispose();this.tree.dispose()}};
}

export function photoGemMaterial(source,geometry,env){
 const u=source.uniforms;
 const convex=source.isShaderMaterial&&u?.gemIOR&&u?.gemColor&&u?.gemAbsorption;
 const physical=source.isMeshPhysicalMaterial&&source.transmission>=.5;
 if(!convex&&!physical)return null;
 const ior=convex?u.gemIOR.value:source.ior;
 if(!Number.isFinite(ior)||ior<=1)return null;
 const tint=convex?u.gemColor.value:source.color;
 const absorption=convex?u.gemAbsorption.value:source.attenuationColor;
 const density=convex?(u.gemDensity?.value||0):null;
 const absorptionDistance=convex?(density>0?.38/density:100000):Math.max(1,source.attenuationDistance||8);
 const dispersion=convex?Math.min(.030,Math.max(.002,(u.gemDispersion?.value||0)*.022)):Math.min(.028,Math.max(.002,source.dispersion*.11));
 const bvh=gemBVH(geometry);if(!bvh)return null;
 const m=new T.ShaderMaterial({
  name:'Atelier closed-facet optical gem',
  side:source.side,
  defines:{NODE_COUNT:bvh.nodes.length,TRI_COUNT:bvh.ordered.length},
  uniforms:{
   triangleMap:{value:bvh.triangles},treeMap:{value:bvh.tree},reflectionMap:{value:env},
   ior:{value:ior},bodyTint:{value:tint.clone()},
   absorption:{value:absorption.clone()},absorptionDistance:{value:absorptionDistance},
   dispersion:{value:dispersion},
   epsilon:{value:Math.max(.00005,bvh.size*.000015)}
  },
  vertexShader:`
   varying vec3 localPoint,localNormal,eye;
   void main(){
    localPoint=position;localNormal=normal;
    vec4 v=modelViewMatrix*vec4(position,1.);
    eye=inverse(mat3(modelViewMatrix))*(-v.xyz);
    gl_Position=projectionMatrix*v;
   }`,
  fragmentShader:`
   varying vec3 localPoint,localNormal,eye;
   uniform mat4 modelMatrix;
   uniform highp sampler2D triangleMap,treeMap,reflectionMap;
   uniform float ior,absorptionDistance,dispersion,epsilon;
   uniform vec3 bodyTint,absorption;
   vec4 nodeAt(int k,int c){return texelFetch(treeMap,ivec2(c,k),0);}
   vec3 vertexAt(int k,int c){return texelFetch(triangleMap,ivec2(c,k),0).xyz;}
   vec3 environment(vec3 dir){
    vec3 d=normalize(mat3(modelMatrix)*dir);
    vec2 uv=vec2(atan(d.z,d.x)*.159154943+.5,asin(clamp(d.y,-1.,1.))*.318309886+.5);
    return min(texture2D(reflectionMap,uv).rgb,vec3(4.0));
   }
   float fresnel(float cosine,float n){float f=(n-1.)/(n+1.);f*=f;return f+(1.-f)*pow(1.-clamp(cosine,0.,1.),5.);}
   bool boxHit(vec3 o,vec3 inv,vec3 low,vec3 high,float best){
    vec3 a=(low-o)*inv,b=(high-o)*inv;
    vec3 mn=min(a,b),mx=max(a,b);
    float near=max(max(mn.x,mn.y),max(mn.z,epsilon));
    float far=min(min(mx.x,mx.y),min(mx.z,best));
    return near<=far;
   }
   void triangleHit(int k,vec3 o,vec3 d,inout float best,inout vec3 normalHit){
    vec3 a=vertexAt(k,0),u=vertexAt(k,1)-a,v=vertexAt(k,2)-a;
    vec3 q=cross(d,v);float det=dot(u,q);if(abs(det)<1.e-8)return;
    float inv=1./det;vec3 w=o-a;float b=dot(w,q)*inv;
    if(b<-.00003||b>1.00003)return;
    vec3 c=cross(w,u);float cc=dot(d,c)*inv;if(cc<-.00003||b+cc>1.00003)return;
    float t=dot(v,c)*inv;
    if(t>epsilon&&t<best){best=t;normalHit=normalize(cross(u,v));}
   }
   bool hit(vec3 o,vec3 d,out float best,out vec3 n){
    vec3 safe=vec3(abs(d.x)<1.e-7?(d.x<0.?-1.e-7:1.e-7):d.x,abs(d.y)<1.e-7?(d.y<0.?-1.e-7:1.e-7):d.y,abs(d.z)<1.e-7?(d.z<0.?-1.e-7:1.e-7):d.z);
    vec3 inv=1./safe;int i=0;best=1.e8;n=vec3(0.);
    for(int step=0;step<NODE_COUNT;step++){
     if(i>=NODE_COUNT)break;
     vec4 a=nodeAt(i,0),b=nodeAt(i,1),c=nodeAt(i,2);int escape=int(c.x+.5),count=int(a.w+.5);
     if(!boxHit(o,inv,a.xyz-vec3(epsilon),b.xyz+vec3(epsilon),best)){i=escape;continue;}
     if(count==0){i++;continue;}
     int first=int(b.w+.5);for(int j=0;j<4;j++){if(j>=count)break;triangleHit(first+j,o,d,best,n);}
     i=escape;
    }
    return best<1.e7;
   }
   vec3 trace(vec3 o,vec3 ray){
    vec3 energy=vec3(1.),light=vec3(0.);
    for(int bounce=0;bounce<8;bounce++){
     float t;vec3 n;
     if(!hit(o,ray,t,n)){light+=energy*environment(ray)*.30;break;}
     o+=ray*t;
     energy*=pow(max(absorption,vec3(.016)),vec3(t/max(absorptionDistance,1.)*.38));
     if(dot(ray,n)<0.)n=-n;
     vec3 outRay=refract(ray,-n,ior);
     if(dot(outRay,outRay)>.01){
      float f=fresnel(abs(dot(outRay,n)),ior);
      vec3 l=environment(outRay);
      vec3 rr=refract(ray,-n,ior-dispersion),bb=refract(ray,-n,ior+dispersion);
      if(dot(rr,rr)>.01)l.r=mix(l.r,environment(rr).r,.72);
      if(dot(bb,bb)>.01)l.b=mix(l.b,environment(bb).b,.72);
      light+=energy*(1.-f)*l;energy*=f;
      if(max(max(energy.r,energy.g),energy.b)<.014)break;
     }
     ray=reflect(ray,n);o+=ray*epsilon*3.;
    }
    return light;
   }
   void main(){
    vec3 d=-normalize(eye),n=normalize(localNormal);if(dot(d,n)>0.)n=-n;
    float f=fresnel(-dot(d,n),ior);
    // Physically limited reflection: no white screen-transmission table.
    vec3 surface=environment(reflect(d,n))*f;
    vec3 ray=refract(d,n,1./ior);
    vec3 inside=trace(localPoint+ray*epsilon*3.,ray)*mix(vec3(1.),bodyTint,.82)*(1.-f);
    vec3 result=surface+inside;
    gl_FragColor=vec4(result,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 m.userData={...source.userData,photoOptics:'triangle-bvh'};
 m.addEventListener('dispose',()=>bvh.dispose());return m;
}

// Backward-compatible export for older test helpers.
export const heartPhotoMaterial=photoGemMaterial;
