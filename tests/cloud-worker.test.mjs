import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import worker,{PhotoQuota} from '../worker/atelier-worker.mjs';

const host='valeorin.debnathsoumili782.workers.dev';
const origin='https://'+host;
const png=Buffer.alloc(32);
Buffer.from([137,80,78,71,13,10,26,10]).copy(png);
png.write('IHDR',12);png.writeUInt32BE(864,16);png.writeUInt32BE(576,20);
const data={image:'data:image/png;base64,'+png.toString('base64'),parts:[{name:'Solitaire',metal:'Yellow Gold',stones:['Diamond Round']},{name:'Pearl ring',metal:'Rose Gold',stones:['1 pearl opaque smooth nacre'],materialFeatures:['Solid polished metal balls and round ends']}],turnstileToken:'mock-token'};
const post=(obj=data,headers={})=>new Request(origin+'/api/atelier/refine',{method:'POST',headers:{
 'Content-Type':'application/json',Origin:origin,'CF-Connecting-IP':'192.0.2.1',...headers
},body:JSON.stringify(obj)});
const mock=(extra={})=>({
 PUBLIC_HOSTNAME:host,TURNSTILE_SITE_KEY:'public-site-key',TURNSTILE_SECRET:'test-server-secret',
 PHOTO_RATE:{limit:async()=>({success:true})},
 PHOTO_QUOTA:{idFromName:()=>1,get:()=>({fetch:async()=>new Response('{"ok":true}')})},
 AI:{run:async()=>{throw Error('AI must not run')}},
 ASSETS:{fetch:async req=>new Response(new URL(req.url).pathname)},
 ...extra
});
test('status without secret is closed',async()=>{
 const env=mock({TURNSTILE_SECRET:undefined});
 let r=await worker.fetch(new Request(origin+'/api/atelier/status'),env);
 assert.equal((await r.json()).aiAvailable,false);
 r=await worker.fetch(post(),env);
 assert.equal(r.status,503);
});
test('status exposes public sitekey only; root serves index',async()=>{
 const env=mock();
 const r=await worker.fetch(new Request(origin+'/api/atelier/status'),env);
 const v=await r.json();
 assert.equal(v.aiAvailable,true);assert.equal(v.turnstileSiteKey,'public-site-key');
 assert(!JSON.stringify(v).includes('test-server-secret'));
 assert.equal(await (await worker.fetch(new Request(origin+'/'),env)).text(),'/index.html');
});
test('cross-origin and rate-limited calls never reach AI',async()=>{
 assert.equal((await worker.fetch(post(data,{Origin:'https://evil.example'}),mock())).status,403);
 assert.equal((await worker.fetch(post(),mock({PHOTO_RATE:{limit:async()=>({success:false})}}))).status,429);
});
test('bad reference and missing verification rejected',async()=>{
 assert.equal((await worker.fetch(post({...data,image:'data:image/png;base64,AAAA'}),mock())).status,400);
 assert.equal((await worker.fetch(post({...data,turnstileToken:''}),mock())).status,403);
});
test('challenge, daily quota and successful multipart request',async()=>{
 const original=globalThis.fetch;
 let valid=false;
 globalThis.fetch=async(url,options)=>{
   assert.equal(String(url),'https://challenges.cloudflare.com/turnstile/v0/siteverify');
   assert.equal(options.body.get('secret'),'test-server-secret');
   return Response.json({success:valid,hostname:host,action:'atelier_photo'});
 };
 try{
  assert.equal((await worker.fetch(post(),mock())).status,403);
  valid=true;
  const blocked=mock({PHOTO_QUOTA:{idFromName:()=>1,get:()=>({fetch:async()=>Response.json({error:'Daily cap'},{status:429})})}});
  assert.equal((await worker.fetch(post(),blocked)).status,429);
  let calls=0;
  const env=mock({AI:{run:async(model,args)=>{
   calls++;
   assert.equal(model,'@cf/black-forest-labs/flux-2-klein-9b');
   const f=await new Response(args.multipart.body,{headers:{'Content-Type':args.multipart.contentType}}).formData();
   assert.equal(f.get('width'),'1152');assert.equal(f.get('height'),'768');
   assert.match(f.get('prompt'),/emerald green silk fabric/);
   assert.match(f.get('prompt'),/Pearls are opaque smooth nacre/);
   assert.match(f.get('prompt'),/1 pearl opaque smooth nacre/);
   assert.match(f.get('prompt'),/Metal: Rose Gold/);
   assert.match(f.get('prompt'),/Solid polished metal balls and round ends/);
   assert.match(f.get('prompt'),/metal-only decoration remains solid polished metal/);
   assert.equal(Buffer.from(await f.get('input_image_0').arrayBuffer()).equals(png),true);
   return {image:png.toString('base64')};
  }}});
  const r=await worker.fetch(post(),env);
  assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/png');assert.equal(calls,1);
 }finally{globalThis.fetch=original;}
});
test('global quota: 4 per client and 5 shared attempts, persisted via SQLite',async()=>{
 const db=new DatabaseSync(':memory:');
 const sql={exec(query,...params){
  const stmt=db.prepare(query);
  if(/^SELECT/i.test(query)){
   const values=stmt.all(...params);
   return {toArray:()=>values,one:()=>values[0]};
  }
  stmt.run(...params);
 }};
 const storage={sql,transactionSync(fn){
  db.exec('BEGIN');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}
 }};
 const q=new PhotoQuota({storage});
 const day=new Date().toISOString().slice(0,10);
 const reserve=client=>q.fetch(new Request('https://internal/reserve',{method:'POST',body:JSON.stringify({day,client:client.padEnd(64,'0')})}));
 for(let i=0;i<4;i++)assert.equal((await reserve('a')).status,200);
 assert.equal((await reserve('a')).status,429);
 assert.equal((await reserve('b')).status,200);
 assert.equal((await reserve('ff')).status,429);
 db.close();
});

