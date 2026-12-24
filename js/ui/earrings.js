import {list,write} from '../studio/atelier-store.js';
import {market} from '../studio/market.js';
const $=id=>document.getElementById(id),dlg=$('detail'),grid=$('pairs');
const money=n=>'₹'+n.toLocaleString('en-IN');
let data=[],base,selected,archived,original=[],latest;
const grade=()=> $('karat').value;
const entered={};
let section="all";

function changeGrade(){
 const k=grade();
 for(const opt of document.getElementById('karat').options)opt.hidden=!!opt.value&&((section==='rose'&&!opt.value.startsWith('rose'))||(section==='indian'&&opt.value.startsWith('rose')));
 $('rate').value=entered[k]||'';
 $('shop').hidden=!k;
 $('metal').hidden=!!k;
 for(const id of ['metal','style','stone','weight'])$(id).value='';
 $('order').value=k?'asc':'';
 price(latest);
}
function variants(items,r,k){
 const rose=k.startsWith('rose');
 const purity=rose?k.slice(4)+'K':k;
 return items.filter(p=>!k||p.metal===(rose?'Rose Gold':'Yellow Gold')).map(p=>{
  if(!k)return {...p};
  const grades=r.metals[p.metal];
  return {...p,purity,grams:+(p.grams*grades[purity][1]/grades[p.purity][1]).toFixed(2)};
 });
}
const metal=p=>p.purity+" "+p.metal;
function options(id,values){
 for(const v of new Set(values))$(id).add(new Option(v,v));
}
function matchesSection(p){
 return section==='all'||p.collection===section||(section==='rose'&&p.metal==='Rose Gold');
}
let revision=0;
function render(){
 const pass=++revision;
 const raw=$('max').value.trim().replace(/^₹\s*/,'');
 if(raw&&!/^(?:\d+|\d{1,3}(?:,\d{2})*,\d{3})$/.test(raw)){grid.replaceChildren();$('count').textContent='Enter a maximum amount in rupees, e.g. 5,000.';return}
 const limit=raw?Number(raw.replaceAll(',','')):Infinity;
 const weight=$('weight').value;
 const fit=p=>!weight||weight===(p.grams<=3?'light':p.grams<=8?'mid':'heavy');
 document.querySelectorAll('[data-b]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.b===String(raw?limit:''))));
 const eligible=data.filter(p=>matchesCatalogueSize(p)&&fit(p)&&(!$('style').value||p.style===$('style').value)&&(!$('metal').value||metal(p)===$('metal').value)&&(!$('stone').value||p.stones.includes($('stone').value)));
 const rows=eligible.filter(p=>p.total<=limit);
 if(grade()&&data.length){
  const cheapest=Math.min(...eligible.map(p=>p.total));
  const source=data[0].source;
  $('quote').textContent=metal(data[0])+' · '+source+' · ₹'+data[0].rate.toLocaleString('en-IN',{maximumFractionDigits:2})+'/g'+(eligible.length?' · Pairs from '+money(cheapest)+(limit<cheapest?' · Short by '+money(cheapest-limit):''):'');
 }else $('quote').textContent='';
 const dir=$('order').value;
 if(dir)rows.sort((a,b)=>(a.total-b.total)*(dir==='asc'?1:-1));
 $('count').textContent=rows.length?rows.length+' of '+data.length+' pairs':'No pairs found. Raise your budget or clear the filters.';
 grid.replaceChildren();
 const status=$('count'),labelText=status.textContent;
 let done=0,failed=0;
 function progress(){
  if(revision!==pass)return;
  status.textContent=labelText+(rows.length?' · '+(done<rows.length?'Loading photos '+done+'/'+rows.length:failed?failed+' photos unavailable':'All photos ready'):'');
 }
 progress();
 for(const p of rows){
  const card=document.createElement('button');
  card.innerHTML='<img loading="eager" decoding="async" alt=""><b></b><span></span>';
  const photo=card.firstChild;
  photo.onload=()=>{done++;progress()};
  photo.onerror=()=>{done++;failed++;progress()};
  photo.fetchPriority=grid.childElementCount<8?"high":"low";card.firstChild.src=p.image+"?gold164";card.firstChild.alt=p.form;
  const label=document.createElement('small');label.textContent=p.style;card.firstChild.after(label);card.querySelector("b").textContent=p.name;
  card.lastChild.textContent=money(p.total)+' · '+p.purity+' '+p.metal+' · '+p.grams+' g';
  if(grade()&&limit!==Infinity)card.lastChild.textContent+=' · '+money(limit-p.total)+' left';card.onclick=()=>show(p);grid.append(card);
 }
}
function show(p){
 selected=p;
 const img=dlg.querySelector('img');img.src=p.image+"?gold164";img.alt=p.form;
 $('title').textContent=p.name;dlg.querySelector('small').textContent=p.style;
 $('shape').textContent=p.form;
 const dl=dlg.querySelector('dl');dl.replaceChildren();
 for(const [label,value] of Object.entries({'Metal':p.purity+' '+p.metal,'Length × width':p.length+' × '+p.width+' mm each','Metal weight':p.grams+' g per pair','Stones':p.stones.join(', ')||'None','Metal value':money(p.gold),'Stone allowance':money(p.stoneAllowance),'Making':money(p.making)})){
  const k=document.createElement('dt'),v=document.createElement('dd');k.textContent=label;v.textContent=value;dl.append(k,v);
 }
 dlg.querySelector('strong').textContent=money(p.total)+' / pair';
 $('terms').textContent=p.source+' · AI concept. Proposed measurements and fees. Excludes tax and delivery.';
 $('msg').textContent='';$('save').disabled=false;
 if(!dlg.open)dlg.showModal();
}
$('close').onclick=()=>dlg.close();
$('save').onclick=()=>{
 const p=selected;
 try{
  if(!list().some(x=>x.category==='earrings'&&x.design===p.id&&x.parts[0].purity===p.purity))
   write({category:'earrings',grade:grade(),name:p.name,design:p.id,parts:[{metal:p.metal,purity:p.purity,image:p.image}],preview:p.image,estimate:money(p.total)});
  $('msg').textContent='Saved in this browser.';$('save').disabled=true;
 }catch{$('msg').textContent='Unable to save. Check browser storage.'}
};
function price(r){
 latest=r;
 const k=grade();
 data=variants(original.filter(matchesSection),r,k);
 for(const button of document.querySelectorAll('[data-section]'))button.setAttribute('aria-pressed',String(button.dataset.section===section));
 for(const option of $('metal').options)option.hidden=!!option.value&&!data.some(p=>metal(p)===option.value);
 for(const option of $("style").options||[])option.hidden=!!option.value&&!data.some(p=>p.style===option.value);
 for(const option of $("stone").options||[])option.hidden=!!option.value&&!data.some(p=>p.stones.includes(option.value));
 const manual=k?Number($('rate').value):0;
 if(k&&($('rate').validity.badInput||($('rate').value&&(!Number.isFinite(manual)||manual<1)))){
  grid.replaceChildren();$('count').textContent='Enter a positive rate per gram.';$('quote').textContent='';return;
 }
 for(const p of archived?[...data,archived]:data){
  p.spot=r.feed?.[p.metal+p.purity];
  p.rate=manual||r.metals[p.metal][p.purity][0];
  p.source=manual?'Jeweller rate':p.spot?'Spot estimate · '+new Date(p.spot.time).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST':'Demo rate · No current quote';
  p.gold=Math.round(p.rate*p.grams);
  p.making=p.metal==='Silver'?Math.round(320+85*p.grams+(p.grams>2?180:0)):Math.max(r.makingMinimum,Math.round(p.gold*r.makingFraction));
  p.total=p.gold+p.making+p.stoneAllowance;
 }
 render();
 if(dlg.open)show(data.find(p=>p.id===selected.id)||archived||selected);
 const hits=data.filter(p=>p.spot).length;
 $('rates').textContent=(manual?'Your rate':!hits?'Demo metal rates':hits===data.length?'Spot metal rates':'Mixed spot and demo rates')+' · Proposed pair weights · Estimated stones and making · Tax and delivery excluded';
}
async function refresh(){
 const r=await market(base);price(r);
}
async function init(){
 [original,base]=await Promise.all(['../data/collections/earrings.json?v=gold164','../data/studio/pricing.json'].map(async url=>(await fetch(url)).json()));
 data=original;
 function collection(next){
  section=next;
  $('karat').value='';
  changeGrade();
  history.replaceState(null,'',next==='all'?'earrings.html':'?collection='+next);
 }
 for(const button of document.querySelectorAll('[data-section]'))button.onclick=()=>collection(button.dataset.section);
 $('karat').onchange=changeGrade;
 $('rate').oninput=()=>{entered[grade()]=$('rate').value;price(latest)};
 options('style',data.map(p=>p.style));options('metal',data.map(metal));
 options('stone',data.flatMap(p=>p.stones));
 $('max').oninput=()=>price(latest);
 document.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{$('max').value=b.dataset.b?Number(b.dataset.b).toLocaleString('en-IN'):'';price(latest)});
 $('filters').oninput=()=>price(latest);$('filters').onreset=()=>setTimeout(()=>{$('karat').value='';entered.rose14=entered.rose18=entered['18K']=entered['22K']='';changeGrade()});$('filters').onsubmit=e=>e.preventDefault();
 $('rates').textContent='Demo prices while checking market rates · AI concepts · Proposed specifications';
 latest=base;
 $('karat').value=new URLSearchParams(location.search).get('grade')||'';
 changeGrade();
 const first=new URLSearchParams(location.search).get('collection');if(['rose','western','indian'].includes(first))collection(first);
 const id=new URLSearchParams(location.search).get('id');
 let current=data.find(p=>p.id===id);
 if(!current&&id&&list().some(x=>x.category==='earrings'&&x.design===id)){
  const old=await (await fetch('../data/collections/earrings-archive.json?v=gold164')).json();
  archived=current=old.find(p=>p.id===id);price(base);
 }
 if(current)show(current);
 await refresh();setInterval(()=>{if(!document.hidden)refresh()},300000);
}
init().catch(e=>{console.error(e);$('count').textContent='Unable to load catalogue or pricing. Check your local server.'});

// Shared collection size filter.
function matchesCatalogueSize(p){const v=document.getElementById("sizeFilter")?.value;if(!v)return true;const n=Number(p.length);return Number.isFinite(n)&&(v==='short'?n<=15:v==='mid'?n>15&&n<=35:n>35);}
