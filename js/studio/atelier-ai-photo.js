import {renderAtelierImage} from './atelier-hd-render.js?v=ai1';
const dataURL=blob=>new Promise((yes,no)=>{const reader=new FileReader();reader.onload=()=>yes(reader.result);reader.onerror=()=>no(reader.error);reader.readAsDataURL(blob)});

// Only the hosted Worker requests a challenge. Local Python mode is unchanged.
let turnstileLoader;
function loadTurnstile(){
 if(window.turnstile?.render)return Promise.resolve(window.turnstile);
 if(turnstileLoader)return turnstileLoader;
 turnstileLoader=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  const timer=setTimeout(()=>{script.remove();reject(Error('Photo verification could not load.'))},20000);
  script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  script.async=true;
  script.onload=()=>{
   clearTimeout(timer);
   if(window.turnstile?.render)resolve(window.turnstile);
   else {script.remove();reject(Error('Photo verification could not start.'))}
  };
  script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('Photo verification could not load.'))};
  document.head.append(script);
 }).catch(e=>{turnstileLoader=null;throw e});
 return turnstileLoader;
}
async function verifyPhoto(sitekey){
 const ts=await loadTurnstile();
 return new Promise((resolve,reject)=>{
  const d=document.createElement('dialog');
  d.setAttribute('aria-label','Photo verification');
  d.style.cssText='margin:auto;padding:24px;width:min(92vw,370px);max-width:92vw;box-sizing:border-box;border:1px solid #b89d60;border-radius:18px;background:#04271f;color:#ffe9bb;font:15px/1.5 Manrope,Arial,sans-serif';
  d.innerHTML='<style>#atelierPhotoCheck::backdrop{background:#00110ed9}</style><h2 style="font:25px Georgia;margin:0 0 10px">Verify photo request</h2><p style="margin:0 0 16px">A quick check helps keep free catalogue photos available.</p><div style="min-height:65px;max-width:100%;overflow:hidden"></div><button type="button" style="margin-top:16px;padding:9px 18px;border-radius:24px;border:1px solid #b89d60;background:#10382d;color:#ffe9bb;cursor:pointer">Cancel</button>';
  d.id='atelierPhotoCheck';document.body.append(d);
  let widget,done=false;
  const timer=setTimeout(()=>finish(null,'Photo verification timed out.'),120000);
  function finish(token,message){
   if(done)return;done=true;clearTimeout(timer);
   if(widget!==undefined)try{ts.remove(widget)}catch{}
   if(d.open)d.close();d.remove();
   token?resolve(token):reject(Error(message||'Photo verification cancelled.'));
  }
  d.querySelector('button').onclick=()=>finish(null,'Photo verification cancelled.');
  d.addEventListener('cancel',e=>{e.preventDefault();finish(null,'Photo verification cancelled.')});
  try{
   d.showModal();
   widget=ts.render(d.querySelector('div'),{
    sitekey,action:'atelier_photo',theme:'dark',size:window.innerWidth<400?'compact':'flexible',
    callback:token=>finish(token),
    'error-callback':()=>{finish(null,'Photo verification failed. Retry or save a Studio preview.');return true},
    'expired-callback':()=>finish(null,'Photo verification expired. Retry.')
   });
   if(done&&widget!==undefined)try{ts.remove(widget)}catch{}
  }catch{finish(null,'Unable to start photo verification.')}
 });
}

export async function renderAIPhoto(studio,parts,getStones,progress=()=>{}){
 let status;
 try{const r=await fetch('/api/atelier/status',{cache:'no-store'});if(r.ok)status=await r.json()}catch{}
 if(!status?.aiAvailable)throw Error(status?.aiMessage||'Start the VALÉORIN Cloudflare photo server, or choose Studio preview.');
 progress('Preparing the exact customised 3D reference…');
 const source=await renderAtelierImage(studio);
 const bitmap=await createImageBitmap(source.blob);
 const small=document.createElement('canvas');small.width=status.referenceWidth||432;small.height=status.referenceHeight||288;
 const ctx=small.getContext('2d');ctx.imageSmoothingQuality='high';
 try{ctx.drawImage(bitmap,0,0,small.width,small.height)}finally{bitmap.close()}
 const png=await new Promise((yes,no)=>small.toBlob(b=>b?.size?yes(b):no(Error('Reference encoding failed.')),'image/png'));
 const details=parts.map(p=>{
  const list=getStones(p), counts=new Map(), features=new Set();
  const materials=o=>Array.isArray(o?.material)?o.material:[o?.material].filter(Boolean);
  const safe=x=>typeof x==='string'?x.trim():'';
  for(const x of list){
   const u=x.userData||{}, mats=materials(x);
   const gem=safe(u.gemstone)||safe(u.stoneType)||mats.map(m=>safe(m.userData?.gemstone)).find(Boolean)||'';
   const cut=safe(u.cut)||safe(x.geometry?.userData?.coutureCut);
   // Look for a pearl tag only in the actual stone metadata, never its style name.
   const taggedPearl=/pearl|nacre/i.test([gem,u.type,x.name,...mats.map(m=>m.name)].filter(Boolean).join(' '));
   const stone=taggedPearl?'pearl opaque smooth nacre':[gem,cut].filter(Boolean).join(' ');
   const label=[safe(u.role),stone].filter(Boolean).join(' ');
   if(label)counts.set(label,(counts.get(label)||0)+1);
  }
  const knownStones=new Set(list);
  const root=p.mesh||p.group;
  root?.traverseVisible?.(o=>{
   if(!o.isMesh||knownStones.has(o))return;
   const m=materials(o),u=o.userData||{};
   const gem=safe(u.gemstone)||m.map(x=>safe(x.userData?.gemstone)).find(Boolean)||'';
   if(/pearl|nacre/i.test([gem,o.name,...m.map(x=>x.name)].filter(Boolean).join(' ')))
    features.add('Preserve smooth opaque pearls with nacre lustre');
   if(!gem&&/sphere/i.test(o.geometry?.type||'')&&m.some(x=>safe(x.userData?.metal)||(x.metalness>=0.85&&!(x.transmission>0.1))))
    features.add('Solid polished metal balls and round ends; not gemstones');
  });
  return {name:p.name,metal:p.metal||root?.userData?.configuration?.metal,
   stones:[...counts].slice(0,32).map(([label,count])=>count+' '+label),
   materialFeatures:[...features]};
 });
 let turnstileToken;
 if(status.turnstileSiteKey){
  progress('Verifying your photo request…');
  turnstileToken=await verifyPhoto(status.turnstileSiteKey);
 }
 progress('Creating your catalogue photo in FLUX.2. Please wait…');
 const c=new AbortController(),timer=setTimeout(()=>c.abort(),200000);
 try{
  const response=await fetch('/api/atelier/refine',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image:await dataURL(png),parts:details,...(turnstileToken?{turnstileToken}:{})}),signal:c.signal});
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
