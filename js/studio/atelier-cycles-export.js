import * as T from 'three';
import {frameCamera} from './atelier-hd-render.js?v=ai1';

// Export real meshes, not a screenshot. Geometry, transforms, individual
// material assignments, cuts, and inscription textures are retained.
export function exportPhotoScene(studio, width=1920,height=1280){
 const root=studio.jewelleryGroup;
 const layers=studio.camera.layers.mask;
 const camera=frameCamera(root,width/height,layers);
 const meshes=[],geometries=[],materials=[],textures=[],gIds=new Map(),mIds=new Map(),tIds=new Map();
 const rgb=(c, fallback=[1,1,1])=>c?.isColor?c.toArray():fallback;
 const arr=a=>a?Array.from(a.array):null;
 const geometry=g=>{
  if(gIds.has(g))return gIds.get(g);
  const i=geometries.length;gIds.set(g,i);
  geometries.push({position:arr(g.attributes.position),normal:arr(g.attributes.normal),
    uv:arr(g.attributes.uv),index:g.index?arr(g.index):null,
    groups:g.groups.map(({start,count,materialIndex})=>({start,count,materialIndex})),
    drawRange:{start:g.drawRange.start,count:Number.isFinite(g.drawRange.count)?g.drawRange.count:null}});
  return i;
 };
 const texture=t=>{
  if(tIds.has(t))return tIds.get(t);
  if(!t.image)return null;
  const c=document.createElement('canvas');
  c.width=t.image.width;c.height=t.image.height;
  if(!c.width||!c.height||c.width>4096||c.height>4096)throw Error('Unsupported design texture.');
  c.getContext('2d').drawImage(t.image,0,0);
  const i=textures.length;tIds.set(t,i);textures.push(c.toDataURL('image/png'));return i;
 };
 const material=(m,o)=>{
  const u=m.uniforms,g=o.userData.isGemstone;
  const gem=!!(g||u?.gemIOR);
  const d={name:m.name||o.userData.gemstone||'Material',kind:gem?'gem':m.map?'texture':'metal',
    color:rgb(u?.gemColor?.value||m.color),metal:m.userData?.metal||null,
    metalness:m.metalness??(gem?0:1),roughness:m.roughness??(gem ? .006 : .12),
    ior:u?.gemIOR?.value??m.ior??(gem?2.417:1.5),
    transmission:u?.gemIOR?1:(m.transmission??0),opacity:m.opacity??1,
    absorption:rgb(u?.gemAbsorption?.value||m.attenuationColor),
    density:u?.gemDensity?.value??null,attenuationDistance:Number.isFinite(m.attenuationDistance)?m.attenuationDistance:null,
    dispersion:u?.gemDispersion?.value??m.dispersion??0,
    texture:m.map?texture(m.map):null,doubleSided:m.side===T.DoubleSide};
  const k=JSON.stringify(d);if(mIds.has(k))return mIds.get(k);
  const i=materials.length;mIds.set(k,i);materials.push(d);return i;
 };
 const inst=new T.Matrix4(),world=new T.Matrix4();
 root.updateWorldMatrix(true,true);
 root.traverseVisible(o=>{
  if(!o.isMesh||!o.geometry?.attributes.position||!(o.layers.mask&layers))return;
  const mats=(Array.isArray(o.material)?o.material:[o.material]).map(m=>material(m,o));
  const gi=geometry(o.geometry);
  const add=m=>meshes.push({name:o.name||o.userData.gemstone||'Jewellery',geometry:gi,materials:mats,matrix:m.toArray()});
  if(o.isInstancedMesh)for(let i=0;i<o.count;i++){o.getMatrixAt(i,inst);world.multiplyMatrices(o.matrixWorld,inst);add(world)}
  else add(o.matrixWorld);
 });
 if(!meshes.length)throw Error('There is no design to photograph.');
 const p=camera.userData.photo;
 return {version:1,width,height,camera:{position:camera.position.toArray(),centre:p.centre.toArray(),up:p.up.toArray(),right:p.right.toArray(),front:p.front.toArray(),fov:camera.fov,radius:p.radius},geometries,materials,textures,meshes};
}
export async function renderCyclesPhoto(studio){
 const data=exportPhotoScene(studio);
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15*60*1000);
 let response;
 try{
  response=await fetch('/api/atelier/render',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:controller.signal});
  if(!response.ok){const detail=await response.json().catch(()=>null);throw Error(detail?.error||'Start the VALEORIN photo server instead of http.server.')}
  if(!response.headers.get('content-type')?.startsWith('image/'))throw Error('The photo server returned an invalid image.');
  const render=await response.blob(),bitmap=await createImageBitmap(render);
  const source=await new T.ImageLoader().loadAsync(new URL('../../assets/images/studio/atelier-emerald.webp',import.meta.url).href);
  const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
  const ctx=canvas.getContext('2d');ctx.drawImage(source,0,0,canvas.width,canvas.height);
  ctx.drawImage(bitmap,0,0);
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?.size?resolve(b):reject(Error('Could not encode product photo.')),'image/webp',.96));
  const thumb=document.createElement('canvas');thumb.width=360;thumb.height=240;
  thumb.getContext('2d').drawImage(canvas,0,0,360,240);
  const result={blob,preview:thumb.toDataURL('image/webp',.87),width:bitmap.width,height:bitmap.height};
  bitmap.close();return result;
 }catch(err){if(err.name==='AbortError')throw Error('Photo render timed out. Retry at a lower render quality.');throw err;}
 finally{clearTimeout(timer)}
}
