import {renderAtelierImage} from './atelier-hd-render.js?v=ai1';
const dataURL=blob=>new Promise((yes,no)=>{const reader=new FileReader();reader.onload=()=>yes(reader.result);reader.onerror=()=>no(reader.error);reader.readAsDataURL(blob)});
export async function renderAIPhoto(studio,parts,getStones,progress=()=>{}){
 let status;
 try{const r=await fetch('/api/atelier/status',{cache:'no-store'});if(r.ok)status=await r.json()}catch{}
 if(!status?.aiAvailable)throw Error(status?.aiMessage||'Start the VALÉORIN Cloudflare photo server, or choose Studio preview.');
 progress('Preparing the exact customised 3D reference…');
 const source=await renderAtelierImage(studio);
 const bitmap=await createImageBitmap(source.blob);
 const small=document.createElement('canvas');small.width=432;small.height=288;
 const ctx=small.getContext('2d');ctx.imageSmoothingQuality='high';
 try{ctx.drawImage(bitmap,0,0,432,288)}finally{bitmap.close()}
 const png=await new Promise((yes,no)=>small.toBlob(b=>b?.size?yes(b):no(Error('Reference encoding failed.')),'image/png'));
 const details=parts.map(p=>({name:p.name,metal:p.metal||p.mesh?.userData?.configuration?.metal,
  stones:getStones(p).slice(0,16).map(x=>[x.userData?.gemstone,x.userData?.cut].filter(Boolean).join(' '))
 }));
 progress('Creating your catalogue photo in FLUX.2. Please wait…');
 const c=new AbortController(),timer=setTimeout(()=>c.abort(),200000);
 try{
  const response=await fetch('/api/atelier/refine',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image:await dataURL(png),parts:details}),signal:c.signal});
  if(!response.ok){let error;try{error=(await response.json()).error}catch{}throw Error(error||'Cloudflare image editing failed.')}
  if(!/^image\/(jpeg|png|webp)(;|$)/.test(response.headers.get('content-type')||''))throw Error('Invalid AI photo response.');
  const blob=await response.blob();
  const image=await createImageBitmap(blob);
  const thumb=document.createElement('canvas');thumb.width=360;thumb.height=240;
  try{
   if(image.width!==1152||image.height!==768)throw Error('FLUX returned unexpected image dimensions.');
   thumb.getContext('2d').drawImage(image,0,0,360,240);
   return {blob,preview:thumb.toDataURL('image/webp',.87),width:image.width,height:image.height};
  }finally{image.close()}
 }catch(err){if(err.name==='AbortError')throw Error('Photo generation timed out. Retry later or save a browser preview.');throw err}
 finally{clearTimeout(timer)}
}
