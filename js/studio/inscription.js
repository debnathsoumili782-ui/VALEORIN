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
function draw(p){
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
 const r=p.mm/2-.026;
 for(let i=0;i<v.count;i++){
  const a=v.getX(i)*11.3/r;
  v.setXYZ(i,r*Math.sin(a),v.getY(i)*1.17,-r*Math.cos(a));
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
  label.textContent=p?.source?'Size & Engraving':'Dimensions';
  if(!p?.source)return;
  const box=document.createElement('div');box.className='personal';host.append(box);
  box.innerHTML=`
    <label>Inner diameter · <span class="mm"></span><input aria-label="Inner diameter" type="range" min="15" max="21" step=".1" value="${p.mm}"></label>
    ${p.main?'<label>Diamond size <span class="size"></span><input aria-label="Diamond size" type="range" min=".8" max="1.2" step=".05" value="'+p.scale+'"></label>':''}
    <label for="inscriptionText">Inside engraving</label>
    <div class="engraving-line">
      <input id="inscriptionText" maxlength="28" placeholder="Initials, date or message" type="text">
      <button class="symbol-insert heart-insert" type="button" aria-label="Insert heart" title="Insert heart">♡</button>
      <button class="symbol-insert infinity-insert" type="button" aria-label="Insert infinity" title="Insert infinity">∞</button>
    </div>
    <label>Font<select>${fonts.map(f=>'<option>'+f+'</option>').join('')}</select></label>
    <label>Letter size<input aria-label="Letter size" type="range" min=".65" max="1.12" step=".05" value="${p.letterSize}"></label>
    <output></output><button class="inside-view" type="button">View Inside Ring</button>`;
  const q=s=>box.querySelector(s),mm=q('input'),scale=q('[aria-label="Diamond size"]');
  const dims=()=>{
   q('.mm').textContent=Number(mm.value).toFixed(1)+' mm';
   if(scale)q('.size').textContent=p.size.map(x=>(x*scale.value/p.scale).toFixed(1)).join(' × ')+' mm';
  };
  dims();mm.oninput=dims;mm.onchange=()=>resize(+mm.value,p.scale);
  if(scale){scale.oninput=dims;scale.onchange=()=>resize(p.mm,+scale.value)}
  const input=q('[type=text]'),select=q('select'),letters=q('[aria-label="Letter size"]');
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
