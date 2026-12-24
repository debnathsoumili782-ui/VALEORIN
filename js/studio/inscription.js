import {sizes} from './measurements.js';
import * as T from 'three';
const fonts=['Great Vibes','Allura','Cinzel','Cormorant Garamond','Montserrat','Dancing Script'];
const css=document.createElement('style');
css.textContent=fonts.map((name,i)=>`@font-face{font-family:VEng${i};src:url("${new URL('../../assets/fonts/engrave/'+name.toLowerCase().replaceAll(' ','-')+'-latin-400-normal.woff2',import.meta.url)}") format("woff2");font-display:swap}`).join('')+`
#dimensionControls .personal {display:grid;gap:10px;color:#e3ce9d;font-size:13px}
.personal label{display:grid;gap:6px}
.personal input,.personal select,.personal button{width:100%;min-width:0;padding:9px;background:#03261e;border:1px solid #91784a;color:ivory;border-radius:9px;font:inherit}
.personal button{cursor:pointer;color:#efd18e}
.personal .engraving-line{display:grid;grid-template-columns:minmax(0,1fr) 44px 44px;gap:7px}
.personal .symbol-insert{display:grid;place-items:center;padding:0;min-height:44px;font:26px Georgia,serif;color:#f6d596}
.personal .symbol-insert:hover,.personal .symbol-insert:focus-visible{background:#644a26;border-color:#ffe2a3}
.personal .symbol-insert:disabled{opacity:.45;cursor:default}
.personal input[type=range]{padding:0;accent-color:#dcbb7b}
.personal output{text-align:center;overflow-wrap:anywhere;background:#051910;border-radius:8px;padding:8px;color:#fae5bb}
`;
document.head.append(css);
export function clearText(part){
 const old=part?.ink;if(!old)return;
 old.removeFromParent();old.material.map.dispose();old.geometry.dispose();old.material.dispose();part.ink=null;
}
export function draw(p){
 clearText(p);
 if(!p.text.trim())return;
 const c=document.createElement('canvas');c.width=1536;c.height=160;
 const ctx=c.getContext('2d'),font='VEng'+p.font;
 ctx.textAlign='center';ctx.textBaseline='middle';
 let size=100*p.letterSize;
 ctx.font=size+'px '+font+', serif';
 size=Math.min(size,size*1460/Math.max(1,ctx.measureText(p.text).width));
 ctx.font=size+'px '+font+', serif';
 ctx.fillStyle='#ffedc5';ctx.fillText(p.text,770,85);
 ctx.fillStyle='#25180e';ctx.fillText(p.text,768,81);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const g=new T.PlaneGeometry(1,1,96,1),v=g.attributes.position;
 // Map the inscription to the back inner wall, facing the centre.
 const r=p.profile.r-.034;
 for(let i=0;i<v.count;i++){
  const a=v.getX(i)*11.3/r;
  v.setXYZ(i,r*Math.sin(a),p.profile.mid+v.getY(i)*Math.min(1.28,p.backWidth*.74),-r*Math.cos(a));
 }
 const ink=new T.Mesh(g,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide}));
 ink.rotation.z=p.mesh.rotation.z;
 ink.name='Inscription';p.mesh.add(ink);p.ink=ink;
}
export function personalPanel(studio,parts){
 const host=document.getElementById('dimensionControls'),section=host.closest('details');
 const label=section.querySelector('summary');
 let restore;
 const close=()=>{restore?.();restore=null};
 function render(p,resize){
  close();host.replaceChildren();
  label.textContent=p?'Size & Engraving':'Dimensions';
  if(!p)return;
  const box=document.createElement('div');box.className='personal';host.append(box);
  const ix=p.stoneIndex==='all'?0:p.stoneIndex||0;
  const current=p.source?p.scale:(p.gemScales?.[ix]||1);
  const slider=(name,key,val,min,max,step)=>`<label>${name}<span class="${key}"></span><input aria-label="${name}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
  box.innerHTML=`
    <label>Indian ring size<select class="india"><option value="">Custom</option>${sizes.map((d,i)=>'<option value="'+d+'">IN '+(7+i)+' · '+d.toFixed(1)+' mm</option>').join('')}</select></label>
    ${slider('Inner diameter','mm',p.mm,15,21,.1)}
    <span class="circ"></span>
    ${p.adjustable?slider('Back band width','bw',p.backWidth,(p.profile.w*.86).toFixed(2),(p.profile.w*1.22).toFixed(2),.01)+slider('Back thickness','bt',p.backDepth,(p.profile.t*.86).toFixed(2),(p.profile.t*1.18).toFixed(2),.01):''}
    ${p.main||p.currentSize?slider(p.main?'Diamond size':'Selected stone size','size',current,p.main?.8:.92,p.main?1.2:1.08,p.main?.05:.01):''}
    <small>Approximate fit · AVR size guide</small>
    <div class="engrave-fields" style="display:grid;gap:9px">
    <label for="inscriptionText">Inside engraving</label>
    <div class="engraving-line">
      <input id="inscriptionText" maxlength="28" placeholder="Initials, date or message" type="text">
      <button class="symbol-insert heart-insert" type="button" aria-label="Insert heart" title="Insert heart">♡</button>
      <button class="symbol-insert infinity-insert" type="button" aria-label="Insert infinity" title="Insert infinity">∞</button>
    </div>
    <label>Font<select>${fonts.map(f=>'<option>'+f+'</option>').join('')}</select></label>
    <label>Letter size<input aria-label="Letter size" type="range" min=".65" max="1.12" step=".05" value="${p.letterSize}"></label>
    <output></output><button class="inside-view" type="button">View Inside Ring</button></div>`;
  const q=s=>box.querySelector(s),mm=q('.mm + input'),scale=q('.size + input');
  const india=q('.india'),bw=q('.bw + input'),bt=q('.bt + input');
  const dims=()=>{
   const d=+mm.value;
   india.value=sizes.includes(d)?String(d):'';
   q('.mm').textContent=d.toFixed(1)+' mm';
   q('.circ').textContent='Inner circumference · '+(d*Math.PI).toFixed(2)+' mm';
   if(bw){q('.bw').textContent=(+bw.value).toFixed(2)+' mm';q('.bt').textContent=(+bt.value).toFixed(2)+' mm'}
   if(scale){
    const base=p.source?p.size.map(x=>x/p.scale):[p.currentSize.w,p.currentSize.h];
    q('.size').textContent=base.map(x=>(x*scale.value).toFixed(2)).join(' × ')+' mm';
   }
  };
  function commit(){
   resize(+mm.value,p.main?+scale.value:p.scale,bw?+bw.value:undefined,bt?+bt.value:undefined);
  }
  dims();
  india.onchange=()=>{if(india.value){mm.value=india.value;commit()}else mm.focus()};
  for(const el of [mm,bw,bt].filter(Boolean)){el.oninput=dims;el.onchange=commit}
  if(scale){
   scale.oninput=()=>{
    dims();
    if(!p.source){
     const prior=p.gemScales?.[ix]||1;
     p.currentSize.stone.scale.multiplyScalar(+scale.value/prior);
     (p.gemScales??={})[ix]=+scale.value;
    }
   };
   if(p.main)scale.onchange=commit;
  }
  if(!p.canEngrave){
    q('.engrave-fields').textContent='This design has no continuous inner surface for engraving.';
    return;
  }
  const input=q('[type=text]'),select=q('.engrave-fields select'),letters=q('[aria-label="Letter size"]');
  input.value=p.text;select.selectedIndex=p.font;
  function paint(){
   p.text=input.value;p.font=select.selectedIndex;p.letterSize=+letters.value;
   const out=q('output');out.textContent=p.text||'Your engraving';
   out.style.font=(26*p.letterSize)+'px VEng'+p.font+', serif';
   const f=p.font;
   document.fonts.load('32px VEng'+f).catch(()=>{}).then(()=>{if(box.isConnected&&p.font===f)draw(p)});
  }
  input.oninput=select.onchange=letters.oninput=paint;paint();
  const symbols=box.querySelectorAll('.symbol-insert');
  function checkLimit(){
   for(const button of symbols)button.disabled=input.value.length>=input.maxLength && input.selectionStart===input.selectionEnd;
  }
  for(const event of ['input','select','keyup','click','selectionchange'])input.addEventListener(event,checkLimit);
  checkLimit();
  for(const button of symbols){
  button.onmousedown=e=>e.preventDefault();
  button.onclick=()=>{
   const a=input.selectionStart,b=input.selectionEnd;
   if(input.value.length-(b-a)>=input.maxLength)return;
   input.focus({preventScroll:true});
   input.setRangeText(button.textContent,a,b,'end');
   input.dispatchEvent(new Event('input',{bubbles:true}));
  };
  }
  const btn=q('.inside-view');
  btn.onclick=()=>{
   if(restore){close();return}
   const camera=studio.camera,control=studio.controls,root=studio.jewelleryGroup;
   const rot=root.rotation.clone(),old=camera.position.clone(),target=control.target.clone(),turn=p.mesh.rotation.clone();
   const auto=control.autoRotate;control.autoRotate=false;
   for(const x of parts)x.mesh.visible=x===p;
   root.rotation.set(0,0,0);p.mesh.rotation.z=0;if(p.ink)p.ink.rotation.z=0;
   control.target.set(0,p.mesh.position.y,-p.mm/2);
   camera.position.set(0,p.mesh.position.y+7,-p.mm/2+Math.max(18,25/camera.aspect));
   control.update();btn.textContent='Return to Set';
   restore=()=>{
    for(const x of parts)x.mesh.visible=true;
    root.rotation.copy(rot);p.mesh.rotation.copy(turn);if(p.ink)p.ink.rotation.z=turn.z;camera.position.copy(old);control.target.copy(target);
    control.autoRotate=auto;control.update();btn.textContent='View Inside Ring';
   };
  };
 }
 document.getElementById('resetViewBtn')?.addEventListener('click',close,true);
 return {render,close};
}
