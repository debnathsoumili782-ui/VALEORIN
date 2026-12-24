const fine={'14K':.585,'18K':.75,'22K':.916,'950':.95,'925':.925};
async function read(url){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8500);
 try{
  const res=await fetch(url,{cache:'no-store',signal:controller.signal,referrerPolicy:'no-referrer'});
  if(res.ok)return await res.json();
 }catch{}finally{clearTimeout(timer)}
}
export async function market(base){
 const [fx,...quotes]=await Promise.all([
  read('https://api.frankfurter.dev/v2/rate/usd/inr'),
  ...['XAU','XAG','XPT'].map(s=>read('https://api.gold-api.com/price/'+s))
 ]);
 const copy=JSON.parse(JSON.stringify(base));
 copy.feed={};
 const fresh=(d,limit)=>Date.now()-Date.parse(d)>=-300000&&Date.now()-Date.parse(d)<=limit;
 const valid=n=>Number.isFinite(n)&&n>0;
 if(fx?.base!=='USD'||fx.quote!=='INR'||!valid(fx.rate)||!fresh(fx.date,604800000))return copy;
 for(const [metal,grades] of Object.entries(copy.metals)){
  const symbol=metal.endsWith('Gold')?'XAU':metal==='Silver'?'XAG':metal==='Platinum'?'XPT':null;
  if(!symbol)continue;
  const q=quotes.find(x=>x?.symbol===symbol);
  if(!valid(q?.price)||(q.currency&&q.currency!=='USD')||!fresh(q.updatedAt,900000))continue;
  for(const [grade,entry] of Object.entries(grades)){
   if(!fine[grade])continue;
   entry[0]=q.price*fx.rate/31.1034768*fine[grade];
   copy.feed[metal+grade]={rate:entry[0],time:q.updatedAt,date:fx.date};
  }
 }
 return copy;
}
