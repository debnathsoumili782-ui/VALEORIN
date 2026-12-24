import * as T from 'three';
import {art} from './locket-art.js?v=pd116';
export function makeLocket(index,rose,photoCanvas,inscription){
 const root=new T.Group(),pivot=new T.Group(),lid=new T.Group();
 const metal=new T.MeshStandardMaterial({color:rose?0xe7a18b:0xf0bb57,metalness:.94,roughness:.22});
 const maps=[];
 function surface(canvas,flat=false){
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;maps.push(map);
  return flat?new T.MeshBasicMaterial({map,toneMapped:false}):new T.MeshStandardMaterial({map,roughness:.34,metalness:.55})
 }
 function mesh(parent,geometry,material,x,y,z){
  const obj=new T.Mesh(geometry,material);obj.position.set(x,y,z);parent.add(obj);return obj
 }
 const width=1;
 function shell(parent,depth,z){
  const disc=mesh(parent,new T.CylinderGeometry(7,7,depth,96),metal,0,0,z);
  disc.rotation.x=Math.PI/2;disc.scale.x=width;
 }
 function rim(parent,r,t,z){
  const ring=mesh(parent,new T.TorusGeometry(r,t,12,96),metal,0,0,z);
  ring.scale.x=width;
 }
 function face(parent,r,mat,z,reverse=false){
  const f=mesh(parent,new T.CircleGeometry(r,96),mat,0,0,z);
  f.scale.x=width;if(reverse)f.rotation.y=Math.PI;
  return f
 }
 shell(root,1,0);rim(root,6.79,.24,.46);rim(root,6.79,.24,-.46);
 const photo=face(root,6.25,surface(photoCanvas,true),.515);
 rim(root,6.25,.14,.54);
 const back=face(root,6.55,surface(inscription),-.515,true);
 const hingeX=-7*width-.23;
 pivot.position.set(hingeX,0,.76);root.add(pivot);
 lid.position.x=-hingeX;pivot.add(lid);
 shell(lid,.62,.36);rim(lid,6.79,.21,.57);rim(lid,6.65,.105,.06);
 const cover=art(index,rose);
 const front=face(lid,6.59,surface(cover,true),.688);cover.onpaint=()=>{front.material.map.needsUpdate=true};
 rim(lid,6.13,.075,.015);
 for(let n=-1;n<=1;n++)mesh(root,new T.CylinderGeometry(.38,.38,1.05,24),metal,hingeX,n*1.12,.76);
 for(const n of [-1,1])mesh(root,new T.SphereGeometry(.36,16,10),metal,hingeX,n*1.64,.76);
 mesh(root,new T.SphereGeometry(.37,16,12),metal,-hingeX-.2,0,.67);
 mesh(root,new T.TorusGeometry(.86,.23,12,44),metal,0,7.8,0);
 for(const sign of [-1,1]){
  for(let j=0;j<38;j++){
   const link=mesh(root,new T.TorusGeometry(.36,.082,8,18),metal,sign*(.3+.47*j),8.54+.64*j,0);
   link.scale.y=1.55;link.rotation.z=-sign*.633;link.rotation.y=j%2?.84:-.48;
  }
 }
 return {root,lid,pivot,cover,width,photo,update(){photo.material.map.needsUpdate=true;back.material.map.needsUpdate=true},
 move(t){pivot.rotation.y=-t*3.03;root.position.x=-hingeX*t;root.position.y=-1},
 dispose(){const mats=new Set();root.traverse(m=>{if(m.isMesh){m.geometry.dispose();mats.add(m.material)}});mats.forEach(m=>m.dispose());maps.forEach(m=>m.dispose());root.removeFromParent()}}
}
