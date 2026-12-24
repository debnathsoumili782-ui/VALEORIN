import {list,write,remove} from '../studio/atelier-store.js';
const $=id=>document.getElementById(id);
const money=n=>'₹'+Math.round(n).toLocaleString('en-IN');
const grid=$('designGrid'),dialog=$('broochDetail');
let items=[],rates,section='all',active=null,generation=0;
const sectionTests={all:()=>true,diamond:p=>p.stone==='Diamond',rose:p=>p.metal==='Rose Gold',emerald:p=>p.stone==='Emerald'};
const sectionLabels={all:'All',diamond:'Diamond',rose:'Rose Gold',emerald:'Emerald'};
function numberBudget(){
 const raw=$('budgetMax').value.trim().replace(/^₹\s*/,'');
 if(!raw)return Infinity;
 if(!/^(?:\d+|\d{1,3}(?:,\d{2})*,\d{3})$/.test(raw))return NaN;
 return Number(raw.replaceAll(',',''));
}
function pricing(p){
 const custom=($('metal').value===p.metal&&$('purity').value===p.purity)?Number($('rate').value):0;
 const fallback=rates.metals[p.metal][p.purity][0];
 const rate=Number.isFinite(custom)&&custom>0?custom:fallback;
 const gold=Math.round(p.grams*rate);
 const making=Math.max(rates.makingMinimum,Math.round(gold*rates.makingFraction));
 return {...p,gold,making,total:gold+making+p.stoneAllowance,rate,manual:custom>0};
}
function filters(p){
 return sectionTests[section](p)&&['metal','purity','style','stone','clasp'].every(k=>!$(k).value||$(k).value===p[k])&&
 (!$('size').value||$('size').value===(p.length<=30?'short':p.length<=45?'mid':'long'))&&
 (!$('weight').value||$('weight').value===(p.grams<=4?'light':p.grams<=9?'mid':'heavy'));
}
function previous(p){return list().find(x=>x.category==='brooches'&&x.design===p.id)}
function save(p){
 const prior=previous(p);
 return write({category:'brooches',design:p.id,name:p.name,preview:p.image,estimate:money(p.total),parts:[{id:p.id,metal:p.metal,purity:p.purity,grams:p.grams,length:p.length,width:p.width,image:p.image}]},prior);
}
function savedIDs(){try{return new Set(list().filter(x=>x.category==='brooches').map(x=>x.design))}catch{return new Set()}}
function bookmarkState(btn,has){
 btn.setAttribute('aria-pressed',String(has));
 btn.title=has?'Remove saved brooch':'Save to My Atelier';
 btn.setAttribute('aria-label',btn.title);
}
function render(){
 if(!rates)return;
 const pass=++generation;
 const cap=numberBudget();
 $('manualLabel').hidden=!($('metal').value&&$('purity').value);
 if($('manualLabel').hidden)$('rate').value='';
 const raw=$('rate').value;
 const invalid=raw&&(!Number.isFinite(Number(raw))||Number(raw)<=0);
 grid.replaceChildren();
 if(Number.isNaN(cap)||invalid){$('catalogueStatus').textContent=invalid?'Enter a positive jeweller rate.':'Enter a whole rupee amount, e.g. 25,000.';return}
 document.querySelectorAll('[data-section]').forEach(b=>{
  b.textContent=sectionLabels[b.dataset.section]+' · '+items.filter(sectionTests[b.dataset.section]).length;
  b.setAttribute('aria-pressed',String(b.dataset.section===section));
 });
 document.querySelectorAll('[data-cap]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.cap)===cap)));
 const rows=items.filter(filters).map(pricing).filter(p=>p.total<=cap);
 const sort=$('budgetSort').value;
 if(sort!=='default')rows.sort((a,b)=>(a.total-b.total)*(sort==='low'?1:-1));
 let ready=0,failed=0;const saved=savedIDs();
 const progress=()=>{if(pass===generation)$('catalogueStatus').textContent=rows.length?rows.length+' of '+items.length+' designs · '+(ready<rows.length?'Loading photos '+ready+'/'+rows.length:failed?failed+' photos unavailable':'All photos ready'):'No matches. Try a higher budget or clear filters.'};
 progress();
 const manual=!!raw;
 $('priceSource').textContent=(manual?'Jeweller rate for selected metal and purity':rates.feed?.['Yellow Gold18K']?'Spot estimates with demo fallback':'Demo metal rates')+' · Specified concept weights · Stones and making estimated · Tax and delivery excluded';
 for(const p of rows){
  const card=$('broochCard').content.firstElementChild.cloneNode(true);
  const open=card.querySelector('.brooch-card-open'),img=open.querySelector('img'),bookmark=card.querySelector('.save-design');
  img.alt=p.detail;img.fetchPriority=grid.childElementCount<8?'high':'low';
  img.onload=()=>{ready++;progress()};img.onerror=()=>{ready++;failed++;progress()};img.src=p.image;
  open.querySelector('small').textContent=p.style;
  open.querySelector('h2').textContent=p.name;
  open.querySelector('.card-spec').textContent=money(p.total)+' · '+p.purity+' '+p.metal+' · '+p.length+' mm';
  open.onclick=()=>show(p);
  bookmark.dataset.id=p.id;bookmarkState(bookmark,saved.has(p.id));
  bookmark.onclick=()=>{
   try{
    const prior=previous(p);
    if(prior){
     if(!confirm('Remove “'+p.name+'” from My Atelier?'))return;
     remove(prior);bookmarkState(bookmark,false);$('saveStatus').textContent='Removed from My Atelier.';
    }else{save(p);bookmarkState(bookmark,true);$('saveStatus').textContent='Saved '+p.name+' to My Atelier.'}
   }catch(e){$('saveStatus').textContent='Could not update My Atelier. Check browser storage.'}
  };
  grid.append(card);
 }
 if(dialog.open&&active)show(pricing(active),true);
}
function show(p,update=false){
 if(!p)return;
 active=p;
 $('detailImage').src=p.image;$('detailImage').alt=p.detail;
 $('detailStyle').textContent=p.style;$('detailTitle').textContent=p.name;$('detailDescription').textContent=p.detail;
 const dl=$('detailSpecs');dl.replaceChildren();
 for(const [k,v] of [['Metal',p.purity+' '+p.metal],['Dimensions',p.length+' × '+p.width+' mm'],['Estimated gold weight',p.grams+' g'],['Primary stone',p.stone==='None'?'No stones':p.stone],['Proposed backing',p.clasp],['Metal value',money(p.gold)],['Stone allowance',money(p.stoneAllowance)],['Making',money(p.making)]]){
  const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;dl.append(dt,dd);
 }
 $('detailEstimate').textContent='Estimated total · '+money(p.total);
 $('detailTerms').textContent='AI jewellery concept. '+(p.manual?'Your jeweller rate':rates.feed?.[p.metal+p.purity]?'Spot-based metal estimate':'Illustrative metal rate')+' · Proposed measurements and weights. Confirm materials, backing and quote with a jeweller. Tax and delivery excluded.';
 let exists=false;try{exists=!!previous(p)}catch{}
 $('saveDetail').textContent=exists?'Update in My Atelier':'Save to My Atelier';
 $('saveDetail').disabled=false;
 if(!update)$('detailStatus').textContent='';
 if(!dialog.open)dialog.showModal();
}
function setup(){
 $('categoryFilter').onchange=()=>{
  const cat=$('categoryFilter').value;
  if(cat!=='brooches')location.assign(cat==='rings'?'collections.html?category=rings':cat+'.html?v=brooch100');
 };
 window.addEventListener('pageshow',()=>{$('categoryFilter').value='brooches';if(rates)render()});
 $('filterToggle').onclick=()=>{const el=$('extraFilters');el.hidden=!el.hidden;$('filterToggle').setAttribute('aria-expanded',String(!el.hidden))};
 for(const k of ['style','stone','metal','purity','size','weight','clasp']){
  $(k).onchange=()=>{if(k==='metal'||k==='purity')$('rate').value='';render()};
 }
 $('rate').oninput=render;
 $('clearFilters').onclick=()=>{for(const k of ['style','stone','metal','purity','size','weight','clasp','rate'])$(k).value='';section='all';render()};
 document.querySelectorAll('[data-section]').forEach(b=>b.onclick=()=>{section=b.dataset.section;for(const k of ['style','stone','metal','purity','size','weight','clasp','rate'])$(k).value='';render()});
 $('budgetBar').onsubmit=e=>{e.preventDefault();render()};
 $('budgetMax').oninput=render;$('budgetSort').onchange=render;
 document.querySelectorAll('[data-cap]').forEach(b=>b.onclick=()=>{$('budgetMax').value=Number(b.dataset.cap).toLocaleString('en-IN');render()});
 $('budgetReset').onclick=()=>{$('budgetMax').value='';render()};
 $('closeDetail').onclick=()=>dialog.close();
 $('saveDetail').onclick=()=>{
  if(!active)return;
  try{save(active);$('detailStatus').textContent='Saved in this browser.';$('saveDetail').textContent='Saved to My Atelier';$('saveDetail').disabled=true;const id=active.id;for(const b of grid.querySelectorAll('.save-design'))if(b.dataset.id===id)bookmarkState(b,true)}
  catch(e){$('detailStatus').textContent='Could not save. Check browser storage.'}
 };
 dialog.addEventListener('close',render);
 window.addEventListener('storage',render);
}
async function init(){
 setup();
 [items,rates]=await Promise.all(['../data/collections/brooches.json?v=brooch100','../data/studio/pricing.json'].map(async url=>{
  const res=await fetch(url);if(!res.ok)throw Error('Could not load '+url);return res.json();
 }));
 for(const k of ['style','stone','metal'])for(const v of [...new Set(items.map(p=>p[k]))].sort())$(k).add(new Option(v==='None'?'No stones':v,v));
 render();
 const id=new URLSearchParams(location.search).get('id');
 if(id) {const item=items.find(p=>p.id===id);if(item)show(pricing(item));}
 try{const {market}=await import('../studio/market.js');const fresh=await market(rates);if(fresh.feed?.['Yellow Gold18K']){rates=fresh;render()}}catch(e){console.warn('Using demo pricing',e)}
}
init().catch(e=>{console.error(e);$('catalogueStatus').textContent='Unable to load brooch designs or pricing. Check the local server.'});
