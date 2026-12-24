import * as T from 'three';
import {read,write} from './atelier-store.js';
import {styles,art} from './locket-art.js?v=pd116';
import {makeLocket} from './locket-model.js?v=pd116';
const $=id=>document.getElementById(id);
const load=url=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=url});
function sheet(n=768){const c=document.createElement('canvas');c.width=c.height=n;return c}
function compress(img){
 const c=sheet(),ratio=Math.min(1,1100/Math.max(img.width,img.height));
 c.width=Math.max(1,Math.round(img.width*ratio));c.height=Math.max(1,Math.round(img.height*ratio));
 const g=c.getContext('2d');g.fillStyle='#042318';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.88)
}
export async function connectLocket(studio){
 const {camera,controls,renderer,jewelleryGroup:root}=studio;
 const query=new URLSearchParams(location.search),id=query.get('locketSaved');
 let existing=id?read(id):null;
 if(existing?.category!=='pendants'||!existing.pendant?.mode)existing=null;
 const old=existing?.pendant;
 let index=Number(old?.style??query.get('locket'));if(!styles[index])index=0;
 let symbol=old?.symbol||'',photo=null,version=0,model,t=0,opened=false,back=false;
 const left=document.querySelector('.library-panel'),right=document.querySelector('.controls-panel');
 left.classList.add('lk');right.classList.add('lk');
 left.innerHTML='<h2>Design Library</h2><a href="studio.html">← Rings</a><p>Hinged lockets</p><div id="lkStyles"></div><a href="pendants.html">Pendant collection</a>';
 right.classList.add('keepsake');
 right.innerHTML=`<div class="ksHead"><h2>Personalise</h2><a href="atelier.html">My Atelier ↗</a></div>
 <select hidden id="lkMetal"><option>Yellow Gold</option><option>Rose Gold</option></select>
 <div class="ksMetal" role="group" aria-label="Metal"><button><i></i>Yellow Gold</button><button><i></i>Rose Gold</button></div>
 <div class="ksViews"><button id="lkFront">Front</button><button id="lkOpen">Inside</button><button id="lkBack">Engrave</button></div>
 <div id="lkCrop">
 <label class="ksUpload"><canvas id="ksPic" width="112" height="112"></canvas><span><b id="ksCaption">Add a photo</b><small id="ksHelp">JPG, PNG or WebP</small></span><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6"/></svg><input id="lkFile" type="file" accept="image/jpeg,image/png,image/webp"></label>
 <div id="ksAdjust" hidden>
 ${[['Zoom','Zoom',1,4,.01,1],['X','Horizontal',-100,100,1,0],['Y','Vertical',-100,100,1,0]].map(([id,title,min,max,step,value])=>`<label class="ksScale">${title}<input id="lk${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"><output id="ks${id}" for="lk${id}"></output></label>`).join('')}
 <div class="ksTools"><button id="lkCentre">↺ Reset crop</button><button id="lkRemove">Remove photo</button></div></div></div>
 <div id="lkEngrave" hidden><label>Back engraving<input id="lkText" maxlength="32" placeholder="Name or date"></label>
 <label>Lettering<select id="lkFont"><option>Classic</option><option>Italic</option><option>Modern</option></select></label>
 <div id="lkSymbols" class="row"></div></div>
 <button id="lkSave">Save to My Atelier</button><p id="lkMessage" role="status"></p><small class="ksNote">Your photo stays in this browser.</small>`;
 const metals=[...right.querySelectorAll('.ksMetal button')];
 metals.forEach((b,i)=>b.onclick=()=>{$('lkMetal').selectedIndex=i;build()});
 for(const k of ['undoBtn','redoBtn'])if($(k))$(k).style.display='none';
 const link=document.querySelector('.back-link');if(link)link.href='pendants.html';
 $('lkMetal').selectedIndex=Math.floor(index/4)%2;
 const keys={metal:'lkMetal',zoom:'lkZoom',x:'lkX',y:'lkY',name:'lkText',font:'lkFont'};
 if(old)for(const [key,field] of Object.entries(keys))if(old[key]!=null)$(field).value=old[key];
 const pic=sheet(),plate=sheet(),rose=()=>$('lkMetal').selectedIndex===1;
 function paint(){
  const g=pic.getContext('2d'),h=plate.getContext('2d');
  g.fillStyle='#073127';g.fillRect(0,0,768,768);
  if(photo){
   const ratio=model.width,scale=Math.max(768*ratio/photo.width,768/photo.height)*Number($('lkZoom').value);
   const w=photo.width*scale/ratio,v=photo.height*scale;
   g.drawImage(photo,(768-w)*(1-$('lkX').value/100)/2,(768-v)*(1-$('lkY').value/100)/2,w,v);
  }else{g.textAlign='center';g.fillStyle='#efcf96';g.font='52px Georgia';g.fillText('Your photo',384,400)}
  metals.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===$('lkMetal').selectedIndex)));
  $('ksAdjust').hidden=!photo;
  $('ksCaption').textContent=photo?'Change photo':'Add a photo';
  $('ksHelp').textContent=photo?'Drag inside the locket to crop':'JPG, PNG or WebP';
  const ctx=$('ksPic').getContext('2d');
  if(photo)ctx.drawImage(pic,0,0,112,112);
  else{ctx.fillStyle='#123c30';ctx.fillRect(0,0,112,112);ctx.fillStyle='#f2d596';ctx.font='46px Georgia';ctx.textAlign='center';ctx.fillText('+',56,70)}
  for(const id of ['Zoom','X','Y']){
   const r=$('lk'+id),v=Number(r.value);
   r.style.setProperty('--value',100*(v-r.min)/(r.max-r.min)+'%');
   $('ks'+id).value=id==='Zoom'?v.toFixed(2)+'×':(v>0?'+':'')+v+'%';
  }
  const gradient=h.createLinearGradient(0,0,768,768);
  (rose()?['#a9654e','#ffceba','#d18773']:['#b67425','#ffe39c','#ca892e']).forEach((v,k)=>gradient.addColorStop(k/2,v));
  h.fillStyle=gradient;h.fillRect(0,0,768,768);
  const text=$('lkText').value.trim();
  h.textAlign='center';h.textBaseline='middle';
  function engrave(str,y,font){
   h.font=font;h.fillStyle='#fff0bb';h.fillText(str,384,y+3,590);h.fillStyle='#5e3215';h.fillText(str,384,y,590);
  }
  if(symbol)engrave(symbol,text?302:384,'118px Georgia');
  if(text)engrave(text,symbol?453:384,['86px Georgia','italic 86px Georgia','76px sans-serif'][$('lkFont').selectedIndex]);
  for(const b of $('lkSymbols').children)b.setAttribute('aria-pressed',String(b.dataset.value===symbol));
  model.update();$('lkMessage').textContent='';
 }
 function fit(){
  const f=Math.min(1,camera.aspect/.93);
  root.scale.setScalar(f*(1-.30*t));
 }
 function build(){
  model?.dispose();model=makeLocket(index,rose(),pic,plate);root.add(model.root);model.move(t);fit();
  $('designTitle').textContent=styles[index];
  Array.from($('lkStyles').children).forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===index))});paint()
 }
 function view(kind){
  opened=kind==='open';back=kind==='back';
  $('lkCrop').hidden=back;$('lkEngrave').hidden=!back;
  $('lkOpen').textContent='Inside';
  for(const [k,yes] of [['lkFront',!opened&&!back],['lkOpen',opened],['lkBack',back]])$(k).setAttribute('aria-pressed',String(yes));
  if(controls.autoRotate)$('rotateBtn').click();
  const damping=controls.enableDamping;controls.enableDamping=false;controls.update();
  controls.target.set(0,0,0);camera.position.set(0,0,back?-43:43);controls.update();controls.enableDamping=damping;
 }
 styles.forEach((name,i)=>{
  const b=document.createElement('button');b.append(art(i,rose(),true),name);
  b.onclick=()=>{index=i;$('lkMetal').selectedIndex=Math.floor(i/4)%2;build()};$('lkStyles').append(b);
 });
 for(const val of ['','♥','∞','♡','✦','☾','★']){
  const b=document.createElement('button');b.dataset.value=val;b.textContent=val||'None';b.onclick=()=>{symbol=val;paint()};$('lkSymbols').append(b)
 }
 $('lkFront').onclick=()=>view('front');$('lkBack').onclick=()=>view('back');$('lkOpen').onclick=()=>view('open');
 $('lkMetal').onchange=build;
 for(const k of ['lkText','lkFont','lkZoom','lkX','lkY'])$(k).oninput=()=>{if(k!=='lkText'&&k!=='lkFont'&&!opened)view('open');paint()};
 function centre(){$('lkZoom').value=1;$('lkX').value=$('lkY').value=0;paint()}
 $('lkCentre').onclick=()=>{view('open');centre()};
 $('lkRemove').onclick=()=>{version++;photo=null;$('lkSave').disabled=false;centre()};
 $('lkFile').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;e.target.value='';
  const turn=++version,url=URL.createObjectURL(file);$('lkSave').disabled=true;
  try{
   if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error();
   const next=await load(compress(await load(url)));
   if(turn===version){photo=next;view('open');centre()}
  }catch{if(turn===version)$('lkMessage').textContent='Choose a readable JPG, PNG or WebP.'}
  finally{URL.revokeObjectURL(url);if(turn===version)$('lkSave').disabled=false}
 };
 $('lkSave').onclick=()=>{
  if(!photo){view('open');$('lkMessage').textContent='Choose a photo first.';return}
  const pendant={mode:1,style:index,hinged:true,symbol,photo:photo.src};
  for(const [key,field] of Object.entries(keys))pendant[key]=$(field).value;
  try{
   existing=write({category:'pendants',name:styles[index],pendant,preview:'../assets/images/collections/pendants/lock-'+String(index).padStart(2,'0')+'.webp',parts:[{metal:pendant.metal,chain:'Hinged locket'}]},existing?.pendant.style===index||existing?.pendant.style==null?existing:null);
   $('lkMessage').textContent='Saved to My Atelier in this browser.'
  }catch(e){$('lkMessage').textContent=e.name==='QuotaExceededError'?'Storage full. Try a smaller photo.':e.message}
 };
 const canvas=renderer.domElement;let start;
 let drag;
 function pick(e){
  const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();
  ray.setFromCamera(new T.Vector2((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height),camera);
  return ray.intersectObject(model.root,true)[0]
 }
 function down(e){
  if(!e.isPrimary||e.button!==0)return;
  start=[e.clientX,e.clientY];
  if(!photo||!opened||t<.98||pick(e)?.object!==model.photo)return;
  if(controls.autoRotate)$('rotateBtn').click();
  drag={id:e.pointerId,x:+$('lkX').value,y:+$('lkY').value,uv:pick(e).uv};
  e.stopImmediatePropagation();canvas.setPointerCapture(e.pointerId);
 }
 function move(e){
  if(!drag||drag.id!==e.pointerId||!photo)return;
  const hit=pick(e);if(hit?.object!==model.photo)return;
  const scale=Math.max(model.width/photo.width,1/photo.height)*Number($('lkZoom').value);
  const dx=photo.width*scale/model.width-1,dy=photo.height*scale-1;
  if(dx>.001)$('lkX').value=drag.x+(hit.uv.x-drag.uv.x)*200/dx;
  if(dy>.001)$('lkY').value=drag.y-(hit.uv.y-drag.uv.y)*200/dy;
  paint();
 }
 function cancel(){drag=null;start=null}
 function up(e){
  if(drag){cancel();return}
  if(!start||Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>5)return;
  const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();
  ray.setFromCamera(new T.Vector2((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height),camera);
  const hit=ray.intersectObject(model.root,true)[0]?.object;
  if(hit?.parent===model.lid)view(opened?'front':'open')
 }
 canvas.addEventListener('pointermove',move);canvas.addEventListener('pointercancel',cancel);canvas.addEventListener('pointerdown',down,true);canvas.addEventListener('pointerup',up);
 camera.fov=35;camera.updateProjectionMatrix();
 build();view('front');controls.saveState();
 const reset=()=>view('front');$('resetViewBtn').addEventListener('click',reset);
 if(old?.photo)try{photo=await load(old.photo);paint()}catch{$('lkMessage').textContent='Please select the photo again.'}
 return {tick(dt){
  const target=opened?1:0;
  t=matchMedia('(prefers-reduced-motion: reduce)').matches?target:T.MathUtils.damp(t,target,7,dt);
  if(Math.abs(t-target)<.001)t=target;model.move(t);fit()
 },dispose(){
  version++;canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointercancel',cancel);canvas.removeEventListener('pointerdown',down,true);canvas.removeEventListener('pointerup',up);
  $('resetViewBtn').removeEventListener('click',reset);model.dispose()
 }}
}