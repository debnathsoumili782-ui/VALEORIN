import {attachHDPreview,clearHDPreviews} from './atelier-hd-view.js?v=flux1';
import {releaseUnusedPreview} from './atelier-render-store.js';
import {list,write,remove} from './atelier-store.js';
const grid=document.querySelector('#designs'),notice=document.querySelector('#notice');
function render(){
 clearHDPreviews();
 try{
  const items=list();
  grid.replaceChildren();
  notice.textContent=items.length?items.length+' saved design'+(items.length===1?'':'s'):'Your collection is empty. Open Studio and choose Save to Atelier to keep your first design.';
  for(const item of items){
   const card=document.querySelector('#card').content.firstElementChild.cloneNode(true);
   const q=s=>card.querySelector(s), n=item.parts.length;
   const img=q('img');
   img.loading='lazy';img.alt=item.name;
   img.src=item.preview||item.parts[0].image;
   void attachHDPreview(item,img);
   q('small').textContent=new Date(item.updated).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})+' · '+n+(n===1?' RING':' RINGS');
   q('h2').textContent=item.name;
   q('p').textContent=item.parts.map(p=>[p.metal,p.purity,p.mm+' mm'].filter(Boolean).join(' ')).join(' · ');
   q('strong').textContent=item.estimate||'—';
   q('a').href='studio.html?saved='+encodeURIComponent(item.id);
   const [duplicate,del]=card.querySelectorAll('button');
   if(item.category==="earrings"){q("small").textContent="EARRINGS · PAIR";q("p").textContent=item.parts[0].metal+" · "+item.parts[0].purity;q("a").textContent="View earrings";q("a").href="earrings.html?id="+encodeURIComponent(item.design)+(item.grade?"&grade="+item.grade:"");duplicate.hidden=true;}
   if(item.category==='necklaces'){
    const part=item.parts[0];
    q('small').textContent='NECKLACE';
    q('p').textContent=[part.purity,part.metal,part.grams+' g',part.length+' cm'].join(' · ');
    q('a').textContent='View necklace';
    q('a').href='necklaces.html?'+new URLSearchParams({id:item.design,purity:item.grade});
    duplicate.hidden=true;
   }
   /* locket-view */
   if(item.category==='pendants'){
    const part=item.parts[0],data=item.pendant||{};
    q('small').textContent='PENDANT';
    q('p').textContent=part.metal+' · '+part.chain;
    q('strong').textContent='';
    q('a').textContent=data.mode?'Edit in Studio':'View pendant';
    q('a').href=data.mode?'studio.html?locket='+(data.style||0)+'&locketSaved='+encodeURIComponent(item.id):'pendants.html?diamond='+(data.stone||0);
    duplicate.hidden=true;
   }
   /* bracelet-view */
   if(item.category==='bracelets'){
    const part=item.parts[0];
    q('small').textContent='BRACELET';
    q('p').textContent=[part.purity,part.metal,part.grams+' g',part.length+' cm'].join(' · ');
    q('a').textContent='View bracelet';
    q('a').href='bracelets.html?id='+encodeURIComponent(item.design);
    duplicate.hidden=true;
   }
   /* bangle-view */
   if(item.category==='bangles'){
    const part=item.parts[0];
    q('small').textContent='BANGLE';
    q('p').textContent=[part.purity,part.metal,part.grams+' g',part.diameter+' mm'].join(' · ');
    q('a').textContent='View bangle';
    q('a').href='bangles.html?id='+encodeURIComponent(item.design);
    duplicate.hidden=true;
   }
   /* brooch-view */
   if(item.category==='brooches'){
    const part=item.parts[0];
    q('small').textContent='BROOCH';
    q('p').textContent=[part.purity,part.metal,part.grams+' g',part.length+' × '+part.width+' mm'].join(' · ');
    q('a').textContent='View brooch';
    q('a').href='brooches.html?id='+encodeURIComponent(item.design);
    duplicate.hidden=true;
   }
   duplicate.onclick=()=>act(()=>write({...item,name:item.name.slice(0,53)+' · Copy'}));
   del.onclick=()=>{if(confirm('Delete “'+item.name+'” from this browser?'))act(()=>{remove(item);void releaseUnusedPreview(item.renderId)})};
   grid.append(card);
  }
 }catch{notice.textContent='Unable to access saved designs. Allow local storage in this browser.'}
}
function act(action){
 try{action();render()}catch(e){notice.textContent=e.name==='QuotaExceededError'?'Browser storage is full.':e.message}
}
window.addEventListener('storage',render);
window.addEventListener('pageshow',render);
render();
