import * as T from 'three';
import {photoGemMaterial} from './atelier-gem-optics.js?v=optics4';

export const WIDTH=1920, HEIGHT=1280;
const backdropURL=new URL('../../assets/images/studio/atelier-emerald.webp',import.meta.url).href;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const edges=(b,fn)=>{for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])fn(V(x,y,z))};
function visibleMeshes(root,layers,fn){
 root.updateWorldMatrix(true,true);
 root.traverseVisible(o=>{
  if(o.isMesh&&o.geometry&&(o.layers.mask&layers))fn(o);
 });
}
function points(root,layers,fn,exact=false){
 const point=V(),matrix=new T.Matrix4(),instance=new T.Matrix4();
 visibleMeshes(root,layers,o=>{
  const g=o.geometry;
  if(!g.boundingBox)g.computeBoundingBox();
  if(g.boundingBox.isEmpty())return;
  const visit=m=>{
   if(exact&&g.attributes.position){
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
     point.fromBufferAttribute(p,i).applyMatrix4(m);fn(point);
    }
   }else edges(g.boundingBox,p=>fn(p.applyMatrix4(m)));
  };
  if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,instance);matrix.multiplyMatrices(o.matrixWorld,instance);visit(matrix)}}
  else visit(o.matrixWorld);
 });
}

// Long-lens product-photography framing. The setting faces +Z in VALÉORIN;
// a negative local Y viewing angle puts the rear shank BELOW the gemstone.
export function frameCamera(root,aspect=WIDTH/HEIGHT,layers=1){
 const bounds=new T.Box3();
 points(root,layers,p=>{
  if(![p.x,p.y,p.z].every(Number.isFinite))throw Error('Invalid jewellery geometry.');
  bounds.expandByPoint(p);
 });
 if(bounds.isEmpty())throw Error('There is no visible jewellery to photograph.');
 const rotation=root.getWorldQuaternion(new T.Quaternion());
 const count=root.children.filter(p=>p.visible&&p.type==='Group').length;
 const front=V(.025,count>1?-.065:-.095,1).applyQuaternion(rotation).normalize();
 const up=V(0,1,0).applyQuaternion(rotation);
 const right=V().crossVectors(up,front).normalize();up.crossVectors(front,right).normalize();
 const local=new T.Box3();
 points(root,layers,p=>local.expandByPoint(V(p.dot(right),p.dot(up),p.dot(front))),true);
 const c=local.getCenter(V());
 const centre=V().addScaledVector(right,c.x).addScaledVector(up,c.y).addScaledVector(front,c.z);
 const fov=18,tan=Math.tan(T.MathUtils.degToRad(fov/2));
 let distance=0;
 // Fit the real projected mesh vertices (rather than the corners of the
 // entire stack box). Leave breathing room around all cuts and bands.
 points(root,layers,p=>{
  const dx=p.dot(right)-c.x,dy=p.dot(up)-c.y,z=p.dot(front)-c.z;
  distance=Math.max(distance,z+Math.abs(dx)/(tan*aspect*.85),z+Math.abs(dy)/(tan*.79),z+1);
 },true);
 const radius=bounds.getSize(V()).length()/2;
 const camera=new T.PerspectiveCamera(fov,aspect,Math.max(.01,(distance-radius)*.12),Math.max(100,distance+radius*5));
 camera.layers.mask=layers;camera.up.copy(up);camera.position.copy(centre).addScaledVector(front,distance);
 camera.lookAt(centre);camera.updateMatrixWorld(true);
 camera.userData.photo={centre,right,up,front,radius};
 return camera;
}

const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
export function makeSoftboxEnvironment(camera,gem=false){
 const {right,up,front}=camera.userData.photo;
 // Linear HDR rectangular softboxes and narrow strip lights, locked to camera
 // rather than world coordinates. Dark gaps create genuine facet contrast.
 const specs=gem?[
  [-.78,.62,.65,.26,.18,3.4,[1,.98,.96]],
  [.84,.32,.48,.14,.40,3.8,[.98,.99,1]],
  [.22,.68,-.86,.33,.20,3.5,[1,1,1]],
  [-.43,-.78,.36,.31,.20,2.2,[1,.98,.95]],
  [-.88,.08,-.52,.16,.40,3.2,[1,.97,.93]],
  [.63,-.34,-.52,.17,.17,3.6,[.97,.99,1]],
  [.10,-.92,-.38,.43,.23,2.4,[1,.98,.96]],
  [-.40,.03,.92,.15,.45,1.6,[1,1,1]],
  [.12,.30,.94,.10,.12,1.9,[1,1,1]]
 ]:[
  [-.64,.72,.88,.62,.42,4.2,[1,.98,.95]],
  [.85,.22,.50,.15,.62,5.1,[.94,.98,1]],
  [.18,.73,-.85,.45,.23,3.8,[1,1,1]],
  [-.34,-.74,.54,.42,.18,1.25,[.93,.96,1]],
  [-.91,.05,-.38,.10,.43,3.4,[1,.96,.88]],
  [.05,-.25,1,.68,.38,1.10,[1,.98,.96]]
 ];
 const panels=specs.map(([x,y,z,w,h,power,tint])=>{
  const normal=V().addScaledVector(right,x).addScaledVector(up,y).addScaledVector(front,z).normalize();
  const a=V().crossVectors(up,normal).normalize(),b=V().crossVectors(normal,a).normalize();
  return {normal,a,b,w,h,power,tint};
 });
 const w=512,h=256,data=new Uint16Array(w*h*4),d=V();
 for(let y=0;y<h;y++){
  const lat=((y+.5)/h-.5)*Math.PI,cy=Math.cos(lat);
  for(let x=0;x<w;x++){
   const lon=((x+.5)/w-.5)*Math.PI*2;
   d.set(cy*Math.cos(lon),Math.sin(lat),cy*Math.sin(lon));
   const b=gem?(.24+.30*Math.pow(Math.abs(d.dot(right)),2)+.20*Math.pow(Math.max(0,d.dot(front)),2)+.18*Math.max(0,d.dot(up))):(.22+.18*Math.max(0,d.dot(up)));let red=b,green=b,blue=b;
   for(const p of panels){
    const facing=d.dot(p.normal);if(facing<=0)continue;
    const xx=Math.abs(d.dot(p.a)/facing)/p.w,yy=Math.abs(d.dot(p.b)/facing)/p.h;
    const edge=(1-smooth(.80,1.04,xx))*(1-smooth(.80,1.04,yy));
    const value=edge*p.power*(.82+.18*(1-Math.min(1,xx*xx+yy*yy)));
    red+=value*p.tint[0];green+=value*p.tint[1];blue+=value*p.tint[2];
   }
   const i=(y*w+x)*4;
   data[i]=T.DataUtils.toHalfFloat(red);data[i+1]=T.DataUtils.toHalfFloat(green);
   data[i+2]=T.DataUtils.toHalfFloat(blue);data[i+3]=T.DataUtils.toHalfFloat(1);
  }
 }
 const texture=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType);
 texture.name='Atelier photographic HDR softboxes';texture.mapping=T.EquirectangularReflectionMapping;
 texture.colorSpace=T.LinearSRGBColorSpace;texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;
 texture.needsUpdate=true;return texture;
}

function useOptics(object,m){
 if(!object?.geometry||!(m?.isShaderMaterial&&m.uniforms?.gemIOR||m?.isMeshPhysicalMaterial&&m.transmission>=.5))return false;
 const u=object.userData||{};
 if(u.cut==="heart"||object.geometry.userData?.coutureCut==="heart"||u.role==="centre")return true;
 // GPU-efficient: large settings receive triangle-ray optics; smaller pavé
 // stones use a corrected, lower-exposure convex shader.
 if(!object.geometry.boundingBox)object.geometry.computeBoundingBox();
 const size=object.geometry.boundingBox.getSize(V());
 return Math.max(size.x,size.y,size.z)>=2.7;
}
function photoMaterial(source,env,object,gemEnv){
 if(useOptics(object,source)){
  const optical=photoGemMaterial(source,object.geometry,gemEnv);if(optical)return optical;
 }
 const m=source.clone();
 if(m.isMeshStandardMaterial||m.isMeshPhysicalMaterial){
  // No material recolouring or gemstone substitution. Only optical finish and
  // exposure are adjusted in the disposable photo scene.
  m.envMap=null;
  const metal=source.userData?.metal;
  m.envMapIntensity=metal==='Yellow Gold'?.88:metal==='Rose Gold'?1.16:metal?1.0:1.06;
  if(source.userData?.metal)m.roughness=Math.max(.065,Math.min(.22,source.roughness*.88+.014));
 }
 if(m.isShaderMaterial&&m.uniforms.diamondHDR){
  const copied=m.uniforms.diamondHDR.value;
  if(copied?.isTexture&&copied!==source.uniforms.diamondHDR.value)copied.dispose();
  m.uniforms.diamondHDR.value=gemEnv;
  if(m.uniforms.hasHDR)m.uniforms.hasHDR.value=true;
  // Preserve the existing facet tracing, IOR, dispersion and absorption.
  // Replace the flat procedural fill / HDR blend with high-contrast panels.
  m.fragmentShader=m.fragmentShader.replace(/light\s*=\s*mix\(\s*light,\s*naturalReflection\s*\*\s*0\.85,\s*0\.32\s*\);/g,
    'light = naturalReflection * 0.80 + light * 0.09;');
  m.vertexShader=m.vertexShader.replace(/eye\s*=\s*\(-view.xyz\)\s*\*\s*mat3\(modelViewMatrix\);/g,'eye = inverse(mat3(modelViewMatrix)) * (-view.xyz);');
  m.needsUpdate=true;
 }
 return m;
}

export function makePhotoStage(original,camera,texture,env,gemEnv=env){
 const photo=new T.Scene(),materials=new Map();
 const root=original.clone(true);
 // Clone transforms in world space so a parent transform cannot change the
 // saved composition. Geometry is shared read-only; materials are isolated.
 original.updateWorldMatrix(true,true);
 original.matrixWorld.decompose(root.position,root.quaternion,root.scale);
 root.updateMatrix();
 root.traverse(o=>{
  if(!o.isMesh)return;
  function material(m){const key=useOptics(o,m)?o:m;if(!materials.has(key))materials.set(key,photoMaterial(m,env,o,gemEnv));return materials.get(key)}
  o.material=Array.isArray(o.material)?o.material.map(material):material(o.material);
  o.castShadow=true;o.receiveShadow=true;
 });
 photo.add(root);photo.background=texture;
 photo.environment=env;photo.environmentIntensity=1;
 const {centre,right,up,front,radius}=camera.userData.photo;
 const unit=Math.max(10,radius);
 // Shadow catcher is tangent to the actual lowest visible mesh vertex,
 // tilted slightly toward the lens so the contact shadow reads on silk.
 const normal=up.clone().addScaledVector(front,.55).normalize();
 let floor=Infinity;
 points(root,camera.layers.mask,p=>{floor=Math.min(floor,p.dot(normal))},true);
 const ground=new T.Mesh(new T.PlaneGeometry(unit*14,unit*14),
  new T.ShadowMaterial({opacity:.39,color:0x00100b,depthWrite:false}));
 ground.position.copy(centre).addScaledVector(normal,floor-centre.dot(normal)-.045);
 ground.quaternion.setFromUnitVectors(V(0,0,1),normal);ground.receiveShadow=true;
 ground.layers.mask=camera.layers.mask;photo.add(ground);
 const light=new T.DirectionalLight(0xfff5e8,1.15);
 light.position.copy(centre).addScaledVector(right,-unit*.75).addScaledVector(up,unit*2.3).addScaledVector(front,unit*1.8);
 light.target.position.copy(centre);photo.add(light,light.target);
 light.layers.mask=camera.layers.mask;light.castShadow=true;
 const sh=light.shadow,extent=unit*1.65;
 sh.mapSize.set(2048,2048);
 Object.assign(sh.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:.1,far:unit*8});sh.camera.updateProjectionMatrix();
 sh.bias=-.00008;sh.normalBias=.045;sh.radius=3.5;
 const fill=new T.DirectionalLight(0xecf5ff,.24);
 fill.position.copy(centre).addScaledVector(right,unit).addScaledVector(up,unit*.5).addScaledVector(front,unit);
 fill.target.position.copy(centre);fill.layers.mask=camera.layers.mask;photo.add(fill,fill.target);
 return {photo,root,ground,dispose(){
  for(const m of materials.values())m.dispose();
  ground.geometry.dispose();ground.material.dispose();light.shadow.dispose();photo.clear();
 }};
}

function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function encode(c){return new Promise((resolve,reject)=>c.toBlob(blob=>blob?.size?resolve(blob):reject(Error('Unable to encode photograph.')),'image/webp',.96))}

export function capture(studio,texture,makeCanvas=canvas,makePMREM=r=>new T.PMREMGenerator(r)){
 const {renderer:r,jewelleryGroup:root}=studio;
 const gl=r.getContext();
 const limit=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),r.capabilities.maxTextureSize);
 if(gl.isContextLost()||limit<WIDTH)throw Error('Your graphics device cannot render a 1920px image.');
 const camera=frameCamera(root,WIDTH/HEIGHT,studio.camera.layers.mask),out=makeCanvas(WIDTH,HEIGHT),ctx=out.getContext('2d');
 if(!ctx)throw Error('Image canvas unavailable.');
 const state={
  size:r.getSize(new T.Vector2()),ratio:r.getPixelRatio(),viewport:r.getViewport(new T.Vector4()),
  scissor:r.getScissor(new T.Vector4()),scissorTest:r.getScissorTest(),target:r.getRenderTarget(),
  face:r.getActiveCubeFace?.()||0,level:r.getActiveMipmapLevel?.()||0,autoClear:r.autoClear,
  tone:r.toneMapping,exposure:r.toneMappingExposure,
  shadowEnabled:r.shadowMap.enabled,shadowType:r.shadowMap.type,
  shadowAuto:r.shadowMap.autoUpdate,shadowNeeds:r.shadowMap.needsUpdate
 };
 let env,gemEnv,stage,pmrem,filtered;
 try{
  // Use an independent photo scene so the interactive Studio remains untouched.
  env=makeSoftboxEnvironment(camera);gemEnv=makeSoftboxEnvironment(camera,true);
  r.setRenderTarget(null);r.setPixelRatio(1);
  // 1.25× supersampling on supported devices; even the fallback is full HD.
  const factor=limit>=2400?1.25:1;
  const w=Math.round(WIDTH*factor),h=Math.round(HEIGHT*factor);
  r.setSize(w,h,false);r.setViewport(0,0,w,h);r.setScissorTest(false);r.autoClear=true;
  r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.95;
  r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.shadowMap.autoUpdate=true;r.shadowMap.needsUpdate=true;
  pmrem=makePMREM(r);filtered=pmrem.fromEquirectangular(env);
  stage=makePhotoStage(root,camera,texture,env,gemEnv);stage.photo.environment=filtered.texture;
  r.setRenderTarget(null);r.setViewport(0,0,w,h);r.setScissorTest(false);
  r.render(stage.photo,camera);
  if(gl.isContextLost())throw Error('Graphics context lost while creating the image.');
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(r.domElement,0,0,WIDTH,HEIGHT);
 }finally{
  stage?.dispose();filtered?.dispose();pmrem?.dispose();env?.dispose();gemEnv?.dispose();
  r.toneMapping=state.tone;r.toneMappingExposure=state.exposure;
  r.shadowMap.enabled=state.shadowEnabled;r.shadowMap.type=state.shadowType;
  r.shadowMap.autoUpdate=state.shadowAuto;r.shadowMap.needsUpdate=state.shadowNeeds;
  r.setPixelRatio(state.ratio);r.setSize(state.size.x,state.size.y,false);
  r.setViewport(state.viewport);r.setScissor(state.scissor);r.setScissorTest(state.scissorTest);
  r.autoClear=state.autoClear;r.setRenderTarget(state.target,state.face,state.level);
 }
 return out;
}
export async function renderAtelierImage(studio){
 const texture=await new T.TextureLoader().loadAsync(backdropURL);
 texture.colorSpace=T.SRGBColorSpace;
 try{
  const out=capture(studio,texture);
  const thumb=canvas(360,240),ctx=thumb.getContext('2d');
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(out,0,0,360,240);
  return {blob:await encode(out),preview:thumb.toDataURL('image/webp',.83),width:WIDTH,height:HEIGHT};
 }finally{texture.dispose()}
}
