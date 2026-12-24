// VALÉORIN hosted catalogue photo API. No API token is needed in this worker.
const MODEL = "@cf/black-forest-labs/flux-2-klein-9b";
const WIDTH = 1152, HEIGHT = 768, MAX_BODY = 3_000_000;
const DAILY_LIMIT = 5, CLIENT_LIMIT = 4;
const SIGNATURE = [137,80,78,71,13,10,26,10];
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
});
class RequestError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const reject = (status, message) => { throw new RequestError(status, message); };
const configured = env => Boolean(env.AI && env.PHOTO_QUOTA && env.PHOTO_RATE &&
  env.TURNSTILE_SECRET && env.TURNSTILE_SITE_KEY && env.PUBLIC_HOSTNAME);
function decode(b64) {
  if (typeof Uint8Array.fromBase64 === "function") return Uint8Array.fromBase64(b64);
  const s = atob(b64), b = new Uint8Array(s.length);
  for (let i=0;i<s.length;i++) b[i]=s.charCodeAt(i);
  return b;
}
async function readBody(req) {
  const length = Number(req.headers.get("content-length"));
  if (length > MAX_BODY) reject(413,"Reference image is too large.");
  if (!req.body) reject(400,"Missing reference.");
  const reader = req.body.getReader();
  let total=0; const chunks=[];
  try {
    while (true) {
      const {done,value}=await reader.read();
      if (done) break;
      total+=value.byteLength;
      if(total>MAX_BODY){await reader.cancel();reject(413,"Reference image is too large.");}
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total); let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  try{return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));}
  catch{reject(400,"Invalid reference data.");}
}
function parseReference(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) reject(400,"Invalid photo request.");
  const src=data.image;
  if(typeof src!=="string" || src.length>2_800_000 ||
     !src.startsWith("data:image/png;base64,")) reject(400,"Expected a PNG jewellery reference.");
  let image;
  try{image=decode(src.slice(22));}catch{reject(400,"Invalid PNG encoding.");}
  if(image.length<24 || !SIGNATURE.every((v,i)=>image[i]===v) ||
     String.fromCharCode(...image.subarray(12,16))!=="IHDR")
    reject(400,"Invalid PNG reference.");
  const view=new DataView(image.buffer,image.byteOffset,image.byteLength);
  if(!((view.getUint32(16)===432 && view.getUint32(20)===288) || (view.getUint32(16)===864 && view.getUint32(20)===576)))
    reject(400,"Invalid reference dimensions. Reload Studio and retry.");
  const parts=data.parts;
  if(!Array.isArray(parts)||parts.length<1||parts.length>5) reject(400,"Invalid ring count.");
  const clean=x=>typeof x==="string"?x.slice(0,160).replace(/[^\p{L}\p{N}\s&+.,-]/gu,"").slice(0,64).trim():"";
  // MATERIAL FIDELITY V1
  const details=parts.map((p,i)=>{
    if(!p||typeof p!=="object"||!Array.isArray(p.stones)) reject(400,"Invalid ring information.");
    const name=clean(p.name), metal=clean(p.metal);
    const stones=p.stones.slice(0,32).map(clean).filter(Boolean);
    const features=Array.isArray(p.materialFeatures)?p.materialFeatures.slice(0,8).map(clean).filter(Boolean):[];
    return `Ring ${i+1} ${name}. Metal: ${metal||"exactly as shown in reference"}. Actual stone list: ${stones.join(", ")||"no identified stones; do not add any"}. ${features.join("; ")}`;
  });
  const count=["one ring","two rings","three rings","four rings","five rings"][parts.length-1];
  const prompt="A photographic retouch of the actual jewellery in image 0, not a new design. "+
    `There are exactly ${count}. Keep the original composition, ring order, shape, sizes, prongs, stone positions, counts, cuts and selected metal colours unchanged. `+
    "MATERIAL FIDELITY IS THE HIGHEST PRIORITY. The source image and stone list specify what the jewellery is made of. "+
    "Pearls are opaque smooth nacre with soft silky iridescent lustre; keep each pearl round and unfaceted, never replace it with diamond or glass. "+
    "Opaque and cabochon stones remain opaque and smooth. Only stones already faceted and transparent in the source may show faceted refraction. "+
    "Every metal bead, sphere, ball end, prong, plain band and metal-only decoration remains solid polished metal, never a gemstone. "+
    "Do not add diamonds to bare metal spaces or substitute diamonds for other materials. Preserve all gemstone colours and shapes; rose gold stays rose pink, not yellow gold. "+
    "Change ONLY photographic lighting, realistic material reflections, subtle contact shadows and surface finish. Luxury frontal macro product photography on emerald green silk fabric. "+
    "Actual ring-by-ring material specifications, from top to bottom: "+details.join("; ");
  return {image,prompt};
}
async function verifyChallenge(env, token, ip) {
  if(typeof token!=="string"||!token||token.length>2048) reject(403,"Complete the photo verification and retry.");
  const params = new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token});
  if(ip) params.set("remoteip",ip);
  let verdict;
  try{
    const response=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{
      method:"POST",body:params,signal:AbortSignal.timeout(10000)
    });
    if(!response.ok)throw Error();
    verdict=await response.json();
  }catch{reject(503,"Verification service unavailable. Try again or save a Studio preview.");}
  if(verdict?.success!==true || verdict.hostname!==env.PUBLIC_HOSTNAME ||
     verdict.action!=="atelier_photo")
    reject(403,"Photo verification expired or failed. Please retry.");
}
async function clientKey(env,ip,day) {
  const encoder=new TextEncoder();
  const key=await crypto.subtle.importKey("raw",encoder.encode(env.TURNSTILE_SECRET),
    {name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const digest=await crypto.subtle.sign("HMAC",key,encoder.encode(day+"|"+ip));
  return [...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,"0")).join("");
}
function photoResponse(result) {
  const encoded=result?.image ?? result?.result?.image;
  if(typeof encoded!=="string" || encoded.length>12*1024*1024)
    reject(503,"The AI service did not return a valid photograph.");
  let bytes;
  try{bytes=decode(encoded.replace(/^data:image\/(?:png|jpeg|webp);base64,/,""));}
  catch{reject(503,"The AI service returned an invalid photograph.");}
  if(bytes.length<24||bytes.length>8*1024*1024)reject(503,"Invalid photograph size.");
  const mime=bytes[0]===255&&bytes[1]===216&&bytes[2]===255?"image/jpeg":
    SIGNATURE.every((v,i)=>bytes[i]===v)?"image/png":
    String.fromCharCode(...bytes.subarray(0,4))==="RIFF"&&String.fromCharCode(...bytes.subarray(8,12))==="WEBP"?"image/webp":null;
  if(!mime)reject(503,"Unrecognised photograph format.");
  return new Response(bytes,{headers:{"Content-Type":mime,"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
}
async function refine(request,env,url) {
  if(request.method!=="POST")reject(405,"Use POST.");
  if(!configured(env))reject(503,"Cloud catalogue photos are not enabled yet. Studio preview is available.");
  if(url.protocol!=="https:"||url.hostname!==env.PUBLIC_HOSTNAME||
     request.headers.get("origin")!==url.origin)
    reject(403,"Open VALÉORIN Studio on its official website.");
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")||""))
    reject(415,"Expected a JSON reference.");
  const ip=request.headers.get("CF-Connecting-IP");
  if(!ip)reject(403,"Photo request could not be verified.");
  const {success}=await env.PHOTO_RATE.limit({key:ip});
  if(!success)reject(429,"Too many photo requests. Wait and retry.");
  const data=await readBody(request);
  const {image,prompt}=parseReference(data);
  await verifyChallenge(env,data.turnstileToken,ip);
  const day=new Date().toISOString().slice(0,10);
  const client=await clientKey(env,ip,day);
  const quota=env.PHOTO_QUOTA.get(env.PHOTO_QUOTA.idFromName("daily-photo-quota"));
  const reservation=await quota.fetch("https://internal/reserve",{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({day,client})
  });
  if(!reservation.ok) {
    if(reservation.status===429)return reservation;
    reject(503,"Photo quota service unavailable. Try again later.");
  }
  const form=new FormData();
  form.append("prompt",prompt);
  form.append("width",String(WIDTH));
  form.append("height",String(HEIGHT));
  form.append("input_image_0",new Blob([image],{type:"image/png"}),"jewellery.png");
  const serialized=new Response(form);
  let result;
  try{
    result=await env.AI.run(MODEL,{multipart:{body:serialized.body,contentType:serialized.headers.get("Content-Type")}});
  } catch {
    reject(503,"Cloudflare photo service or free quota is unavailable. Save a Studio preview or try later.");
  }
  return photoResponse(result);
}
export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    try{
      if(url.pathname==="/api/atelier/status") {
        if(request.method!=="GET")reject(405,"Use GET.");
        const ready=configured(env);
        return json({available:false,renderer:"FLUX.2 Klein 9B",aiAvailable:ready,
          aiMessage:ready?"Ready":"Cloud catalogue photos are not enabled yet. Choose Studio preview.",
          aiSource:"browser",width:WIDTH,height:HEIGHT,referenceWidth:864,referenceHeight:576,
          ...(ready?{turnstileSiteKey:env.TURNSTILE_SITE_KEY}:{})});
      }
      if(url.pathname==="/api/atelier/refine")return await refine(request,env,url);
      if(url.pathname.startsWith("/api/"))reject(404,"Unknown endpoint.");
      if(url.pathname==="/"){url.pathname="/index.html";return await env.ASSETS.fetch(new Request(url,request));}
      return await env.ASSETS.fetch(request);
    }catch(error){
      if(error instanceof RequestError)return json({error:error.message},error.status);
      return json({error:"The photo service is temporarily unavailable. Studio preview is available."},503);
    }
  }
};
// Single global SQLite-backed object. Atomic reservation before AI; no automatic retries.
// Failed AI calls still consume an attempt, keeping the demonstration budget conservative.
export class PhotoQuota {
  constructor(state) {
    this.storage=state.storage;
    this.sql=this.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS quota (day TEXT NOT NULL, client TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(day,client))");
  }
  async fetch(request) {
    if(request.method!=="POST"||new URL(request.url).pathname!=="/reserve")return json({error:"Not found"},404);
    const {day,client}=await request.json();
    const today=new Date().toISOString().slice(0,10);
    if(day!==today||typeof client!=="string"||!/^[0-9a-f]{64}$/.test(client))return json({error:"Invalid reservation"},400);
    return this.storage.transactionSync(()=>{
      this.sql.exec("DELETE FROM quota WHERE day <> ?",day);
      const total=Number(this.sql.exec("SELECT COALESCE(SUM(n),0) AS n FROM quota WHERE day = ?",day).one().n);
      if(total>=DAILY_LIMIT)return json({error:"Today's shared AI photo limit is reached. Save a Studio preview or try after 00:00 UTC."},429);
      const rows=this.sql.exec("SELECT n FROM quota WHERE day=? AND client=?",day,client).toArray();
      if((rows[0]?.n??0)>=CLIENT_LIMIT)return json({error:"Your network's daily AI photo limit is reached. Studio preview is still available."},429);
      this.sql.exec("INSERT INTO quota(day, client, n) VALUES(?,?,1) ON CONFLICT(day,client) DO UPDATE SET n=n+1",day,client);
      return json({ok:true});
    });
  }
}


