import {market} from './market.js';
import {getStones} from './gemstone-controls.js?v=stones2';

const money = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0});
const fmt = n => money.format(n);
const positive = n => Number.isFinite(n) && n>0;

// The rear profile controls only part of the shank. Blend with the original
// section for the front. Openwork designs use an equivalent solid section.
export function estimate(p,r){
  let metal=p.metal;
  if(!metal)p.mesh.traverse(m=>{metal??=m.material?.userData?.metal});
  const purity=p.purity || (metal?.endsWith('Gold')?'18K':Object.keys(r.metals[metal]||{})[0]);
  const [rate,density]=r.metals[metal]?.[purity]||[];
  const w=p.profile?.w||Math.min(p.width||1.6,3.5), t=p.profile?.t||1.4;
  const area=p.profile ? .85*(.65*w*t+.35*p.backWidth*p.backDepth) : .58*w*t;
  const grams=Math.PI*(p.mm+t)*area*density/1000;
  if(!positive(grams)||!positive(rate))throw Error('Missing metal profile: '+p.id);
  const gold=Math.round(grams*rate), groups=new Map();
  let gems=0,count=0;
  getStones(p).forEach((m,i)=>{
    const u=m.userData, kind=u.gemstone||u.originalGemstone;
    const base=r.stoneINRAt6mm[kind], scale=p.source?1:p.gemScales?.[i]||1;
    const width=(u.widthMm||u.diameterMm)*scale, height=(u.heightMm||u.widthMm||u.diameterMm)*scale;
    if(!positive(base)||!positive(width)||!positive(height))throw Error('Missing stone data: '+p.id+' '+kind);
    const n=m.isInstancedMesh?m.count:1;
    const price=Math.round(base*width*height*Math.min(width,height)/216*n);
    const group=groups.get(kind)||{count:0,price:0};
    group.count+=n;group.price+=price;groups.set(kind,group);
    gems+=price;count+=n;
  });
  const making=Math.max(r.makingMinimum,Math.round(gold*r.makingFraction))+count*r.settingPerStone;
  const engraving=p.canEngrave&&p.text?.trim()?r.engravingPerRing:0;
  const total=gold+gems+making+engraving;
  if(!positive(total))throw Error('Invalid rates');
  return {name:p.name,metal,purity,grams,gold,groups,making,engraving,total,count,approx:!p.profile};
}

export function connectEstimate(parts){
  const value=document.getElementById('estimatedCost'),bar=value.parentElement;
  const button=document.createElement('button');
  button.type='button';button.textContent='Demo estimate ›';
  button.setAttribute('aria-haspopup','dialog');
  button.style.cssText='color:#f5dfb1;background:none;border:0;font:italic 19px Georgia;cursor:pointer;padding:0;text-align:left';
  bar.querySelector('span').replaceWith(button);
  bar.style.flexWrap='wrap';bar.style.paddingBlock='12px';
  const dialog=document.createElement('dialog'),style=document.createElement('style');
  dialog.id='estimateSheet';dialog.setAttribute('aria-labelledby','estimateTitle');
  style.textContent=`
  #estimateSheet[hidden]{display:none} #estimateSheet{position:fixed;inset:0;height:fit-content;z-index:99999;margin:auto;width:min(450px,94vw);max-height:85dvh;overflow:auto;padding:22px;color:#f7eedb;background:#05271e;border:1px solid #ad925c;border-radius:18px;font:14px/1.5 Arial,sans-serif}
  #estimateSheet::backdrop{background:#00120fbc}
  #estimateSheet h2,#estimateSheet h3{font:normal 26px Georgia;color:#f6d69a;margin:0 0 12px}
  #estimateSheet h3{font-size:20px;margin-top:20px}
  #estimateSheet button{float:right;color:inherit;background:transparent;border:none;cursor:pointer;font-size:24px}
  #estimateSheet p{display:flex;justify-content:space-between;gap:12px;margin:7px 0}
  #estimateSheet b{white-space:nowrap}
  #estimateSheet .sum{border-top:1px solid #b6986055;padding-top:9px;color:#ffe098}
  #estimateSheet small{display:block;color:#c1d3c9;margin-top:10px}
  `;
  document.head.append(style);document.body.append(dialog);
  let rates,dead=false,frame,timer,base,busy=false;
  async function refresh(){
    if(dead||busy||!base||document.hidden)return;
    busy=true;
    try{rates=await market(base)}catch{rates=base}finally{busy=false;draw()}
  }
  document.addEventListener('visibilitychange',refresh);
  function draw(){
    if(dead||!rates)return;
    button.disabled=true;value.textContent='—';
    if(!parts.length)return;
    try{
      const rows=parts.map(p=>estimate(p,rates));
      const total=rows.reduce((a,b)=>a+b.total,0);
      value.textContent=fmt(total);button.disabled=false;
      const count=rows.filter(x=>rates.feed?.[x.metal+x.purity]).length;
      button.textContent=(count===rows.length?'Spot estimate':count?'Mixed estimate':'Demo estimate')+' ›';
      if(!dialog.open)return;
      dialog.innerHTML='<button type="button" aria-label="Close">×</button><h2 id="estimateTitle">Cost breakdown</h2><small>INR · Excludes local premiums, tax and delivery</small>';
      dialog.querySelector('button').onclick=()=>dialog.close();
      function add(tag,s){const el=document.createElement(tag);el.textContent=s;dialog.append(el);return el}
      function line(label,n,sum=false){
        const row=add('p',label),b=document.createElement('b');b.textContent=fmt(n);row.append(b);
        if(sum)row.className='sum';
      }
      for(const x of rows){
        add('h3',x.name);
        line(x.metal+' · '+x.purity+' · ≈ '+x.grams.toFixed(2)+' g',x.gold);
        const quote=rates.feed?.[x.metal+x.purity];
        add('small',quote?'Gold API · '+fmt(quote.rate)+'/g · '+new Date(quote.time).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST · Frankfurter USD/INR '+quote.date:'Demo metal rate · No fresh spot data');
        if(x.approx)add('small','Openwork or complex band · rough weight proxy');
        for(const [name,g] of x.groups)line(name+' × '+g.count,g.price);
        line('Making & setting',x.making);line('Engraving',x.engraving);
        line('Ring subtotal',x.total,true);
      }
      line('Total · '+rows.length+(rows.length===1?' ring':' rings'),total,true);
      add('small','Stone and labour rates are illustrative. Band weight uses an approximate cross-section. Stones are priced by dimensions, without grading. A jeweller must confirm the final quote.');
    }catch(e){console.warn(e);value.textContent='Unavailable'}
  }
  const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)};
  button.onclick=()=>{dialog.showModal();draw()};
  const host=document.getElementById('customizationControls');
  const events=['input','change','click'];
  for(const name of events)host.addEventListener(name,schedule,true);
  fetch(new URL('../../data/studio/pricing.json',import.meta.url),{cache:'no-store'})
    .then(res=>res.json()).then(data=>{if(dead)return;base=rates=data;draw();refresh();timer=setInterval(refresh,300000)}).catch(()=>{if(!dead)value.textContent='Unavailable'});
  return {draw,dispose(){dead=true;clearInterval(timer);document.removeEventListener("visibilitychange",refresh);cancelAnimationFrame(frame);style.remove();dialog.remove();
    for(const name of events)host.removeEventListener(name,schedule,true)}};
}
