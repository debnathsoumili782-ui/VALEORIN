import {list} from './atelier-store.js';
const DB='valeorin.atelier.renders',STORE='images';
function open(){
 return new Promise((resolve,reject)=>{
  if(!globalThis.indexedDB){reject(Error('Browser image storage is unavailable.'));return}
  const request=indexedDB.open(DB,1);
  request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE)};
  request.onerror=()=>reject(request.error||Error('Unable to open image storage.'));
  request.onblocked=()=>reject(Error('Close other Atelier tabs and try again.'));
  request.onsuccess=()=>resolve(request.result);
 });
}
async function transact(mode,action){
 const db=await open();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,mode);
  let result;
  tx.oncomplete=()=>resolve(result);
  tx.onerror=tx.onabort=()=>reject(tx.error||Error('Image storage failed.'));
  const request=action(tx.objectStore(STORE));
  request.onsuccess=()=>{result=request.result};
 })}finally{db.close()}
}
export async function putPreview(blob){
 if(!(blob instanceof Blob)||!blob.size)throw Error('Empty rendered image.');
 const id=crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 await transact('readwrite',s=>s.put(blob,id));return id;
}
export const loadPreview=id=>transact('readonly',s=>s.get(id));
export const deletePreview=id=>transact('readwrite',s=>s.delete(id));
// Duplicated designs can share an immutable image until one is edited.
export async function releaseUnusedPreview(id){
 if(!id)return;
 try{if(!list().some(item=>item.renderId===id))await deletePreview(id)}
 catch(e){console.warn('Unable to release unused Atelier image:',e)}
}
