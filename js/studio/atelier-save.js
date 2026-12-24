import {read,write,snapshot} from './atelier-store.js';
import {renderAtelierImage} from './atelier-hd-render.js?v=ai1';
import {renderAIPhoto} from './atelier-ai-photo.js?v=fidelity1';
import {putPreview,releaseUnusedPreview} from './atelier-render-store.js';
export function connectSave(studio,parts,getStones,context){
 const btn=document.getElementById('saveAtelierBtn');
 let current=null,busy=false;
 const d=document.createElement('dialog');
 d.style.cssText='margin:auto;padding:26px;width:min(92vw,390px);border:1px solid #b89d60;border-radius:20px;background:#04271f;color:#ffe9bb;font:16px/1.6 Georgia';
 d.innerHTML=`<style>#atelierSave::backdrop{background:#000a}#atelierSave button,#atelierSave input,#atelierSave a{font:15px Georgia;color:#ffedcb;background:#10382d;padding:11px;border:1px solid #977f48;border-radius:10px;cursor:pointer}#atelierSave input{width:100%;box-sizing:border-box;margin:8px 0 15px;cursor:text}#atelierSave [hidden]{display:none}</style>
 <button type="button" aria-label="Close" style="float:right">×</button>
 <h2 style="font:28px Georgia;margin-bottom:16px">My Atelier</h2>
 <form><label>Design name<input required maxlength="60" autocomplete="off"></label>
 <label style="display:block;margin:0 0 13px">Photo quality
 <select name="photoQuality" style="display:block;width:100%;background:#10382d;color:#ffedcb;padding:9px;border:1px solid #977f48;border-radius:10px;font:14px Arial"><option value="ai">Catalogue-style · AI photo</option><option value="preview">Studio preview · browser</option></select></label>
 <button type="submit">Save</button> <button type="submit" value="copy">Save as copy</button></form>
 <p role="status" style="margin:14px 0;font:14px/1.55 Arial"></p>
 <a hidden href="atelier.html">View My Atelier →</a>`;
 d.id='atelierSave';d.setAttribute('aria-label','Save design');document.body.append(d);
 const form=d.querySelector('form'),input=d.querySelector('input'),note=d.querySelector('p'),link=d.querySelector('a');
 const close=d.querySelector('button'),saveButton=form.querySelector('button[type=submit]'),copyButton=form.querySelector('button[value=copy]');
 close.onclick=()=>{if(!busy)d.close()};
 d.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
 btn.onclick=()=>{
  if(!parts.length||busy)return;
  form.hidden=false;link.hidden=true;
  saveButton.textContent=current?'Update':'Save';
  copyButton.hidden=!current;
  input.value=current?.name||document.getElementById('designTitle').textContent.trim().slice(0,60);
  note.textContent='Catalogue photo sends only the rendered ring image and ring specifications to Cloudflare. The image is an AI concept, and small details may change. The editable 3D design stays exact.';
  d.showModal();input.select();
 };
 form.onsubmit=async e=>{
  e.preventDefault();
  if(busy)return;
  if(!input.value.trim()){note.textContent='Enter a name.';return}
  busy=true;close.disabled=true;
  const copy=e.submitter?.value==='copy',previous=copy?null:current;
  const name=input.value.trim();
  const photoMode=form.elements.photoQuality.value;
  for(const control of form.elements)control.disabled=true;
  note.textContent=photoMode==='ai'?'Preparing your catalogue-style photo…':'Creating a browser preview…';
  let renderId=null,committed=false;
  try{
   // Keep the modal visible while the image is prepared. Context closes special
   // inspection views so the snapshot and render both describe the complete stack.
   const data={...context(),name,parts:parts.map(p=>snapshot(p,getStones(p))),
     estimate:document.getElementById('estimatedCost').textContent.trim()};
   const image=photoMode==='ai'?await renderAIPhoto(studio,parts,getStones,msg=>note.textContent=msg):await renderAtelierImage(studio);
   renderId=await putPreview(image.blob);
   Object.assign(data,{renderId,renderWidth:image.width,renderHeight:image.height,renderStyle:photoMode==='ai'?'flux-photo1':'optics4',preview:image.preview});
   current=write(data,previous);committed=true;
   void releaseUnusedPreview(previous?.renderId);
   try{history.replaceState(null,'','?saved='+current.id)}catch{}
   form.hidden=true;link.hidden=false;
   note.textContent=photoMode==='ai'?'Saved your catalogue photo and exact editable 3D design. Check the AI concept image against the 3D design before fabrication.':'Saved with your '+image.width+' × '+image.height+' 2D image. You can still edit the design in Studio.';
   link.focus();
  }catch(err){
   if(renderId&&!committed)void releaseUnusedPreview(renderId);
   note.textContent=err.name==='QuotaExceededError'?'Browser storage is full. Free space and retry.':(err.message||'Unable to save the image.')+' Your previously saved design is unchanged. You can select Studio preview and save without AI.';
  }finally{
   busy=false;close.disabled=false;
   for(const control of form.elements)control.disabled=false;
  }
 };
 return {load(id){current=read(id);if(!current)throw Error('Saved design missing');return current},
  update(){btn.disabled=!parts.length},dispose(){btn.onclick=null;d.remove()}};
}
