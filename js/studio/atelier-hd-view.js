import {loadPreview} from './atelier-render-store.js';
const live=new Set();
let generation=0;
export function clearHDPreviews(){
 generation++;
 for(const url of live)URL.revokeObjectURL(url);
 live.clear();
}
export async function attachHDPreview(item,img){
 // A 3:2 product photo must fill its own frame, not sit in a square box.
 if(!item.category||item.category==='rings'||item.renderId)for(const [k,v] of Object.entries({'width':'100%','height':'auto','min-height':'0','max-height':'none','aspect-ratio':'3 / 2','object-fit':item.renderId?'cover':'contain','display':'block'}))img.style.setProperty(k,v,'important');
 if(!item.renderId)return;
 const epoch=generation;
 try{
  const blob=await loadPreview(item.renderId);
  if(!blob||epoch!==generation||!img.isConnected)return;
  const url=URL.createObjectURL(blob);live.add(url);
  img.src=url;
  if(['ai-photo1','flux-photo1'].includes(item.renderStyle)){
   img.title='AI concept photograph — view or edit the exact 3D design in Studio.';
   const label=document.createElement('span');label.textContent='AI photo preview';label.style.cssText='display:block;padding:6px 12px;color:#c6b781;font:12px Arial;background:#072b20';
   img.after(label);
  }
  img.style.cursor='zoom-in';img.tabIndex=0;
  img.setAttribute('role','button');img.setAttribute('aria-label','View full-resolution image of '+item.name);
  const show=()=>{
   const lightbox=document.createElement('dialog');
   lightbox.style.cssText='width:min(94vw,1200px);max-width:94vw;max-height:94vh;padding:16px;margin:auto;border:1px solid #b89d60;border-radius:18px;background:#05251c;color:#f7e8c3;box-sizing:border-box';
   const style=document.createElement('style');style.textContent='dialog.atelier-hd-lightbox::backdrop{background:#00130fdd}';
   lightbox.className='atelier-hd-lightbox';
   const head=document.createElement('div');head.style.cssText='display:flex;justify-content:space-between;gap:10px;align-items:center;padding:0 4px 12px';
   const name=document.createElement('h2');name.style.cssText='font:500 28px Georgia;margin:0';name.textContent=item.name;
   const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Close full image');close.style.cssText='background:transparent;color:inherit;border:1px solid #977f48;border-radius:50%;width:38px;height:38px;font-size:22px;cursor:pointer';
   close.onclick=()=>lightbox.close();
   const full=document.createElement('img'),fullURL=URL.createObjectURL(blob);
   full.src=fullURL;full.alt=item.name;full.style.cssText='display:block;width:100%;max-height:calc(94vh - 100px);object-fit:contain;border-radius:9px';
   lightbox.setAttribute('aria-label',item.name+' full-resolution image');
   head.append(name,close);lightbox.append(style,head,full);
   lightbox.addEventListener('close',()=>{URL.revokeObjectURL(fullURL);lightbox.remove();if(img.isConnected)img.focus()},{once:true});
   document.body.append(lightbox);lightbox.showModal();
  };
  img.addEventListener('click',show);
  img.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show()}});
 }catch(e){console.warn('HD image unavailable; using saved thumbnail:',e)}
}
