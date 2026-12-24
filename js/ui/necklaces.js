import {write,list} from '../studio/atelier-store.js';
const el=id=>document.getElementById(id), grid=el('catalog'), dialog=el('jewel');
const money=n=>'₹'+n.toLocaleString('en-IN');
let items=[], selected, generation=0;
const fields=['style','metal','stone'];
let rates;
function quote(p,choice){
 const purity=choice?choice.slice(-2)+'K':p.sourcePurity;
 const grade=choice&&choice.startsWith('Y')?purity:(choice||p.sourcePurity);
 const metal=choice?.startsWith('Y')||!rates.metals[p.sourceMetal][grade]?'Yellow Gold':p.sourceMetal;
 const [rate,density]=rates.metals[metal][grade];
 const original=rates.metals[p.sourceMetal][p.sourcePurity][1];
 const grams=Number((p.sourceGrams*density/original).toFixed(2));
 const gold=Math.round(rate*grams);
 const making=Math.max(rates.makingMinimum,Math.round(gold*rates.makingFraction));
 return {...p,purity:grade,metal,grams,gold,making,total:gold+making+p.stoneAllowance};
}
function price(base){
 rates=base;
 for(const p of items){
  p.sourceMetal??=p.metal;
  p.sourcePurity??=p.purity;
  p.sourceGrams??=p.grams;
  Object.assign(p,quote(p,el('purity').value));
 }
 el('notice').textContent=(base.feed?.['Yellow Gold18K']?'Spot-based gold estimate':'Demo gold rates')+' · Photos show original designs. 22K uses yellow gold for white gold designs. Weights adjusted by alloy density. AI concepts and illustrative costs. Tax and delivery excluded.';
 for(const opt of el('metal').options||[])opt.hidden=!!opt.value&&!items.some(p=>p.metal===opt.value);
 draw();
 if(dialog.open)show(selected,true);
}
function show(original,keep=false){
 selected=original;
 if(!keep){el('compare').value=el('purity').value;el('terms').open=false;dialog.querySelector('.detailScroll').scrollTop=0;}
 const p=quote(original,el('compare').value);
 const save=el('sample'),msg=el('status22'),link=el('openAtelier');
 const prior=()=>list().find(x=>x.category==='necklaces'&&x.design===p.id&&x.parts[0].metal===p.metal&&x.parts[0].purity===p.purity);
 save.disabled=false; link.hidden=true;msg.textContent='';
 save.textContent='Save to My Atelier';
 try{if(prior()){save.textContent='Update in My Atelier';link.hidden=false}}catch{}
 save.onclick=()=>{
  try{
   const part={id:p.id,name:p.name,image:p.image,metal:p.metal,purity:p.purity,grams:p.grams,length:p.length,stones:p.stones};
   const grade=p.metal!==p.sourceMetal?'Y'+p.purity.slice(0,2):p.purity;
   write({category:'necklaces',name:p.name,design:p.id,grade,preview:p.image+'?v=save22',estimate:money(p.total),parts:[part]},prior());
   msg.textContent=p.purity+' saved in this browser.';save.textContent='Saved to My Atelier';save.disabled=true;link.hidden=false;
  }catch(e){msg.textContent='Could not save. Check browser storage.'}
 };
 const img=dialog.querySelector('img');
 img.src=p.image+"?v=save22";img.alt=p.name;
 el('title').textContent=p.name;el('tag').textContent=p.style;
 el('spec').textContent=[p.purity+' '+p.metal,p.grams+' g',p.length+' cm',...p.stones].join(' · ');
 const bill=el('bill');bill.replaceChildren();
 for(const [term,n] of [['Gold',p.gold],['Stones',p.stoneAllowance],['Making charges',p.making],['Estimated total',p.total]]){
  if(term==='Stones'&&!n)continue;
  const dt=document.createElement('dt'),dd=document.createElement('dd');
  dt.textContent=term;dd.textContent=money(n);bill.append(dt,dd);
 }
 el('sourceLine').textContent=(rates.feed?.[p.metal+p.purity]?'Spot rate':'Demo rate')+' · Tax and delivery excluded'+(p.metal!==p.sourceMetal?' · Shown in '+p.sourceMetal:'');
 el('note').textContent=(p.metal!==p.sourceMetal?'Photo: '+p.sourceMetal+'. Estimate: '+p.metal+'. ':'')+el('notice').textContent;
 if(!dialog.open)dialog.showModal();
}
function draw(){
 const pass=++generation;
 el('inspire').hidden=true;
 grid.replaceChildren();
 const raw=el('budget').value.trim().replace(/^₹\s*/,'');
 if(raw&&!/^(?:\d+|\d{1,3}(?:,\d\d)*,\d{3})$/.test(raw)){
  el('results').textContent='Enter a whole rupee amount, e.g. 1,00,000.';return;
 }
 const max=raw?Number(raw.replaceAll(',','')):Infinity;
 const w=el('weight').selectedIndex,order=el('sort').selectedIndex;
 const list=items.filter(p=>matchesCatalogueSize(p)&&(el('style').value!=='Bengali Gold'||p.id.startsWith('haar-'))&&p.total<=max&&(!w||w===(p.grams<10?1:p.grams<=30?2:3))&&fields.every(k=>{
  const v=el(k).value;
  return !v||(k==='style'&&v==='Bengali Gold')||(k==='stone'?p.stones.includes(v)||(!p.stones.length&&v==='No stones'):p[k]===v);
 }));
 if(!list.length&&max!==Infinity){
  el('inspire').hidden=false;
  el('inspire').textContent='See inspiration without the price limit';
  el('inspire').onclick=()=>{el('budget').value='';el('sort').selectedIndex=1;draw()};
 }
 if(order)list.sort((a,b)=>(order===1?1:-1)*(a.total-b.total));
 let done=0,failed=0;
 const status=()=>{if(pass===generation)el('results').textContent=list.length?
 list.length+' of '+items.length+' designs · '+(done<list.length?'Loading photos '+done+'/'+list.length:failed?failed+' unavailable':'All photos ready'):'No matches. Try a higher budget or clear filters.'};
 status();
 list.forEach((p,i)=>{
  const card=document.createElement('button'),img=new Image();
  img.fetchPriority=i<8?'high':'low';img.alt=p.name;
  img.onload=()=>{done++;status()};img.onerror=()=>{failed++;done++;status()};
  img.src=p.image+"?v=save22";card.append(img);
  for(const [tag,value] of [['small',p.style],['b',p.name],['span',money(p.total)+' · '+p.purity+' '+p.metal+' · '+p.grams+' g']]){
   const node=document.createElement(tag);node.textContent=value;card.append(node);
  }
  card.onclick=()=>show(p);grid.append(card);
 });
}
async function init(){
 window.lucide?.createIcons();
 const [rows,base]=await Promise.all(['../data/collections/necklaces.json?v=save22','../data/studio/pricing.json'].map(async url=>(await fetch(url)).json()));
 items=rows;
 el('style').add(new Option('Bengali Gold · 24','Bengali Gold'));
 for(const k of fields){
  const values=items.flatMap(p=>k==='stone'?(p.stones.length?p.stones:['No stones']):[p[k]]);
  for(const v of [...new Set(values)].sort())el(k).add(new Option(v,v));
 }
 el('close').onclick=()=>dialog.close();
 el('compare').onchange=()=>{
  el('purity').value=el('compare').value;
  el('metal').value='';
  price(rates);
 };
 el('refine').oninput=e=>{
  if(e.target===el('purity')){
   el('metal').value='';
   price(rates);
  }else draw();
 };
 el('refine').onreset=()=>setTimeout(()=>price(rates),0);
 el('refine').onsubmit=e=>e.preventDefault();
 if(new URLSearchParams(location.search).get('edit')==='minimal'){el('style').value='Lightweight Gold';el('budget').value='70,000';el('sort').selectedIndex=1;}
 const initial=new URLSearchParams(location.search).get('purity');
 if(['18K','22K','Y18','Y22'].includes(initial))el('purity').value=initial;
 price(base);
 const id=new URLSearchParams(location.search).get('id');
 const match=items.find(x=>x.id===id);
 if(match)show(match);
 try{const {market}=await import('../studio/market.js');const fresh=await market(base);if(fresh.feed?.['Yellow Gold18K'])price(fresh)}catch(e){console.warn(e)}
}
init().catch(e=>{console.error(e);el('results').textContent='Unable to open necklace data. Check pricing.json and necklaces.json?v=save22.'});

// Shared collection size filter.
function matchesCatalogueSize(p){const v=document.getElementById("sizeFilter")?.value;if(!v)return true;const n=Number(p.length);return Number.isFinite(n)&&(v==='short'?n<=40:v==='mid'?n>40&&n<=50:n>50);}
