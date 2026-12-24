import {read,write,list} from '../studio/atelier-store.js';
const $=id=>document.getElementById(id),dlg=$('detail'),grid=$('pairs');
const money=n=>'₹'+n.toLocaleString('en-IN');
const query=new URLSearchParams(location.search);
let designs=[],section='all',rates,pass=0,active;
function selectPrice(){
 const k=$('karat').value,custom=k?Number($('rate').value):0;
 $('shop').hidden=!k;
 $('quote').textContent=custom>0?'Using your rate per gram':'';
 for(const p of designs){
  const raw=rates.metals[p.metal][p.purity][0];
  p.gold=Math.round(p.grams*(custom>0&&k===p.purity?custom:raw));
  p.making=Math.max(rates.makingMinimum,Math.round(p.gold*rates.makingFraction));
  p.total=p.gold+p.making+p.stoneAllowance;
 }
 $('rates').textContent=(custom>0?'Jeweller’s rate':rates.feed?.['Yellow Gold18K']?'Spot metal rates':'Demo metal rates')+' · Sample weights, stones and making · Tax and delivery excluded';
 render();
 if(dlg.open)show(active);
}
function render(){
 const generation=++pass;
 const raw=$('max').value.trim().replace(/^₹\s*/,'');
 const max=raw?Number(raw.replaceAll(',','')):Infinity;
 const status=$('count');
 grid.replaceChildren();
 document.querySelectorAll('[data-section]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.section===section)));
 document.querySelectorAll('[data-b]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.b===(raw?String(max):''))));
 if(raw&&!/^(?:\d+|\d{1,3}(?:,\d\d)*,\d{3})$/.test(raw)){status.textContent='Enter a whole rupee amount.';return}
 const rows=designs.filter(p=>matchesCatalogueSize(p)&&(section==='all'||section===p.kind||(section==='rose'&&p.metal==='Rose Gold'))&&p.total<=max&&
 ['style','metal','stone'].every(k=>!$(k).value||$(k).value===p[k])&&(!$('karat').value||$('karat').value===p.purity)&&
 (!$('weight').value||$('weight').value===(p.grams<=3?'light':p.grams<=8?'mid':'heavy')));
 if($('order').value)rows.sort((a,b)=>($('order').value==='asc'?1:-1)*(a.total-b.total));
 let done=0,failed=0;
 const count=()=>{if(pass===generation)status.textContent=rows.length?rows.length+' of '+designs.length+' designs · '+(done<rows.length?'Loading '+done+'/'+rows.length:failed?failed+' unavailable':'All photos ready'):'No matches. Clear filters or raise your budget.'};
 count();
 rows.forEach((p,i)=>{
  const b=document.createElement('button'),img=new Image();
  img.alt=p.name;img.fetchPriority=i<8?'high':'low';img.onload=()=>{done++;count()};img.onerror=()=>{done++;failed++;count()};img.src=p.image;
  b.append(img);
  for(const [tag,text] of [['small',p.style],['b',p.name],['span',money(p.total)+' · '+p.purity+' '+p.metal+' · '+p.grams+' g']]){
   const n=document.createElement(tag);n.textContent=text;b.append(n)
  }
  b.onclick=()=>show(p);grid.append(b)
 })
}
function show(p){
 if(!p)return;
 active=p;
 const lock=p.kind==='locket',q=s=>dlg.querySelector(s);
 q('img').src=p.image;q('img').alt=p.name;q('small').textContent=p.style;
 $('title').textContent=p.name;$('shape').textContent=lock?'Hinged cover · Photo inside · Engraved back':p.stone+' · Fixed design';
 const dl=q('dl');dl.replaceChildren();
 for(const [k,v] of [['Metal',p.purity+' '+p.metal],['Gold weight',p.grams+' g'],['Chain length',p.length+' cm'],['Gold',money(p.gold)],['Stones',money(p.stoneAllowance)],['Making',money(p.making)]]){
  if(lock&&k==='Stones')continue;
  const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;dl.append(dt,dd);
 }
 q('strong').textContent='Estimate · '+money(p.total);
 $('terms').textContent='AI concept · '+$('rates').textContent;
 const link=$('customise');link.hidden=!lock;
 if(lock)link.href='studio.html?locket='+p.index;else link.removeAttribute('href');
 $('save').hidden=lock;$('save').disabled=false;$('msg').textContent='';
 if(!dlg.open)dlg.showModal()
}
$('save').onclick=()=>{
 const p=active;if(!p||p.kind==='locket')return;
 try{
  const old=list().find(x=>x.category==='pendants'&&x.pendant?.mode===0&&x.pendant.stone===p.index);
  write({name:p.name,category:'pendants',preview:p.image,estimate:money(p.total),pendant:{mode:0,stone:p.index,kind:p.kind},parts:[{metal:p.metal,purity:p.purity,image:p.image,chain:p.style}]},old);
  $('msg').textContent='Saved in this browser.';$('save').disabled=true
 }catch{$('msg').textContent='Could not save. Check browser storage.'}
};
$('close').onclick=()=>dlg.close();
async function init(){
 [designs,rates]=await Promise.all(['../data/collections/pendants.json?v=140','../data/studio/pricing.json'].map(async url=>(await fetch(url)).json()));
 for(const k of ['style','metal','stone'])for(const v of [...new Set(designs.map(p=>p[k]))].sort())$(k).add(new Option(v,v));
 $('filters').oninput=render;$('filters').onsubmit=e=>e.preventDefault();
 $('filters').onreset=()=>setTimeout(()=>{section='all';$('karat').value=$('rate').value='';selectPrice()},0);
 $('karat').onchange=()=>{$('rate').value='';selectPrice()};$('rate').oninput=selectPrice;
 $('max').oninput=render;
 document.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{$('max').value=b.dataset.b?Number(b.dataset.b).toLocaleString('en-IN'):'';render()});
 document.querySelectorAll('[data-section]').forEach(b=>b.onclick=()=>{section=b.dataset.section;for(const k of ['style','stone','metal','karat','rate'])$(k).value='';selectPrice()});
 selectPrice();
 if(query.has('diamond'))show(designs.find(p=>p.kind!=='locket'&&p.index===Number(query.get('diamond'))));
 if(query.has('saved')){
  const entry=read(query.get('saved'));
  if(entry?.category==='pendants'){
   if(entry.pendant.mode)location.replace('studio.html?locket='+(entry.pendant.style||0)+'&locketSaved='+encodeURIComponent(entry.id));
   else show(designs.find(p=>p.kind!=='locket'&&p.index===entry.pendant.stone))
  }
 }
 try{const {market}=await import('../studio/market.js');const fresh=await market(rates);if(fresh.feed?.['Yellow Gold18K']){rates=fresh;selectPrice()}}catch(e){console.warn(e)}
}
init().catch(e=>{console.error(e);$('count').textContent='Could not load pendant catalogue or pricing.'});

// Shared collection size filter.
function matchesCatalogueSize(p){const v=document.getElementById("sizeFilter")?.value;if(!v)return true;return Number(p.length)===Number(v);}
