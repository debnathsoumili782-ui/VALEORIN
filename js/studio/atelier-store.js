const uuid=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
const prefix='valeorin.atelier.v1.';
export function read(id){
 const raw=localStorage.getItem(prefix+id);
 if(!raw)return null;
 const item=JSON.parse(raw);
 if(item.id!==id||!Array.isArray(item.parts)||!item.parts.length||item.parts.length>5)throw Error('Invalid saved design.');
 return item;
}
export function list(){
 const items=[];
 for(let i=0;i<localStorage.length;i++){
  const key=localStorage.key(i);
  if(key?.startsWith(prefix)){
   try{const item=read(key.slice(prefix.length));if(item)items.push(item)}catch{console.warn('Unreadable design',key)}
  }
 }
 return items.sort((a,b)=>b.updated-a.updated);
}
export function write(data,previous=null){
 if(previous&&read(previous.id)?.revision!==previous.revision)throw Error('This design changed in another tab. Save a copy instead.');
 const id=previous?.id||uuid();
 const item={...data,id,revision:uuid(),updated:Date.now()};
 localStorage.setItem(prefix+id,JSON.stringify(item));
 return item;
}
export function remove(item){
 if(read(item.id)?.revision!==item.revision)throw Error('Design changed. Refresh before deleting.');
 localStorage.removeItem(prefix+item.id);
}
export function snapshot(p,stones){
 const data={};
 for(const key of ['id','name','main','source','image','setName','metal','purity','mm','scale','backWidth','backDepth','text','font','letterSize','gemScales','stoneIndex']){
  if(p[key]!==undefined)data[key]=p[key];
 }
 data.stones=stones.map(({userData:u})=>({name:u.gemstone,id:u.gemstoneId}));
 return data;
}
