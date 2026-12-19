// Personal vaults store ciphertext only. Catalog data uses a separate object. Possession of a high-entropy pairing key authorizes a vault.
const ALLOWED=new Set(['https://jkharris27.github.io','https://appassets.androidplatform.net','https://fuel-forward-health-test.harrisj1122.workers.dev']);
const MAX=2_000_000;
const BASE_CATALOG=[
 {type:'snack',name:'Cheese stick',serving:'1 stick (~25 g)',estimated:true,grams:0.5,calories:85,fat:6.5,protein:6},
 {type:'snack',name:'Mentos gum',serving:'1 piece',grams:1},
 {type:'snack',name:'Blue Diamond Smokehouse Almonds',serving:'1 packet (1.5 oz / 43 g)',grams:7,calories:260,fat:23,protein:9,fiber:4},
 {type:'snack',name:'Planters Dry Roasted Peanuts',serving:'1 packet (1.75 oz / 49 g)',grams:9,calories:290,fat:24,protein:13,fiber:4},
 {type:'condiment',name:'Coffee creamer',serving:'1 packet or pod',estimated:true,grams:0.4,calories:10,fat:1,protein:0.3}
];
const key=x=>x.type+':'+x.name.trim().normalize('NFKC').replace(/\s+/g,' ').toLowerCase();
// Retired OCR duplicate. Prevent old phones and queued reviews from re-adding it.
const retiredKey='snack:ranch flavored net wt1207';
const retired=x=>key(x)===retiredKey;
async function readProducts(storage){
 const stored=await storage.get('catalog')||[];
 if(!stored.some(retired))return catalogItems(stored);
 // Re-read under the lock to preserve concurrent catalog additions.
 return storage.transaction(async tx=>{
  const rows=await tx.get('catalog')||[];
  const kept=rows.filter(x=>!retired(x));
  if(kept.length!==rows.length)await tx.put('catalog',kept);
  return catalogItems(kept);
 });
}
const fits=items=>new TextEncoder().encode(JSON.stringify(items)).length<=1500000;
function normalizeFood(body){
 if(!body||!['snack','condiment','fuel','lean','food'].includes(body.type)||typeof body.name!=='string'||!body.name.trim()||body.name.length>120)return null;
 const item={type:body.type,name:body.name.trim()};
 if(typeof body.serving==='string')item.serving=body.serving.slice(0,120);
 if(body.estimated===true)item.estimated=true;
 for(const k of ['grams','calories','fiber','sugar','protein','fat','sugarAlcohol']){
  for(const field of [k,k+'UpperBound'])if(Number.isFinite(body[field])&&body[field]>=0&&body[field]<=100000)item[field]=body[field];
 }
 return item;
}
async function boundedJson(req,max){
 const reader=req.body?.getReader();
 if(!reader)throw Error('body');
 const decoder=new TextDecoder();let size=0,text='';
 for(;;){const {value,done}=await reader.read();if(done)break;
  if((size+=value.byteLength)>max){await reader.cancel();throw Error('size')}
  text+=decoder.decode(value,{stream:true});
 }
 return JSON.parse(text+decoder.decode());
}
// Older devices and publishing queues may still use a previous name.
const identities=item=>[key(item),...(item.previousNames||[]).map(name=>key({type:item.type,name}))];
const catalogItems=stored=>{
 const replaced=new Set((stored||[]).filter(item=>item.previousNames?.length).flatMap(identities));
 const items=BASE_CATALOG.filter(x=>!replaced.has(key(x))).map(x=>({...x})),keys=new Set(items.map(key));
 for(const item of stored||[]){if(!keys.has(key(item))){items.push(item);keys.add(key(item))}}
 return items;
};

// The paired publisher proves possession of its inbox key. Neither key travels with a rename.
const utf8=s=>new TextEncoder().encode(s);
const hmacKey=(value,usage)=>crypto.subtle.importKey('raw',utf8(value),{name:'HMAC',hash:'SHA-256'},false,[usage]);
async function verifyRename(body,token){
 if(typeof token!=='string'||token.length<32||!Number.isSafeInteger(body.time)||Math.abs(Date.now()-body.time)>300000||
    typeof body.proof!=='string'||!/^[a-f0-9]{64}$/.test(body.proof))return false;
 const bytes=await crypto.subtle.sign('HMAC',await hmacKey(token,'sign'),utf8('ff-publisher-1:inbox'));
 const secret=btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
 const message=JSON.stringify(['rename-v1',body.type,body.from,body.to,body.version,body.time]);
 return crypto.subtle.verify('HMAC',await hmacKey(secret,'verify'),Uint8Array.from(body.proof.match(/../g),x=>parseInt(x,16)),utf8(message));
}
async function renameFood(tx,change){
 const items=catalogItems(await tx.get('catalog')).filter(x=>!retired(x));
 const before=key({type:change.type,name:change.from}),after=key({type:change.type,name:change.to});
 const index=items.findIndex(x=>key(x)===before),item=items[index];
 if(!item||(item.nameVersion||0)!==change.version)return {error:'stale'};
 if(before===after||after===retiredKey||items.some((x,i)=>i!==index&&identities(x).includes(after)))return {error:'duplicate'};
 const previousNames=[...(item.previousNames||[]),item.name].filter(name=>key({type:item.type,name})!==after);
 items[index]={...item,name:change.to,previousNames,nameVersion:change.version+1};
 if(!fits(items))return {error:'capacity'};
 const pending=await tx.get('pending')||[];
 await tx.put('pending',pending.filter(x=>key(x)!==after));
 await tx.put('catalog',items);
 return {status:'renamed',item:items[index]};
}

const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export default {async fetch(req,env){
 const o=req.headers.get('Origin'),u=new URL(req.url);
 if(!ALLOWED.has(o))return json({error:'origin'},403);
 const headers={'Access-Control-Allow-Origin':o,'Access-Control-Allow-Methods':'GET, PUT, POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Vary':'Origin','Cache-Control':'no-store'};
 const wrap=r=>{const h=new Headers(r.headers);for(const [k,v] of Object.entries(headers))h.set(k,v);return new Response(r.body,{status:r.status,headers:h})};
 if(u.pathname==='/v1/catalog'){
  if(req.method==='OPTIONS')return wrap(new Response(null,{status:204}));
  if(!['GET','PUT','POST'].includes(req.method))return wrap(json({error:'method'},405));
  if(req.method==='POST'){
   // Public contributions are moderated separately from the canonical catalog.
   // Only normalized names and nutrition facts are accepted, never meal logs or user identifiers.
   const target=env.VAULT.get(env.VAULT.idFromName('global-food-catalog-v1'));
   let body;try{body=await boundedJson(req,4096)}catch{return wrap(json({error:'json'},400))}
   if(body?.action==='rename'){
    if(!await verifyRename(body,env.CATALOG_WRITE_TOKEN))return wrap(json({error:'publisher'},403));
    if(!normalizeFood({type:body.type,name:body.from})||!normalizeFood({type:body.type,name:body.to})||
       !Number.isSafeInteger(body.version)||body.version<0||body.to!==body.to.trim().replace(/\s+/g,' ')||/[\p{Cc}]/u.test(body.to))return wrap(json({error:'validation'},400));
    return wrap(await target.fetch(new Request('https://vault.internal/rename',{method:'POST',body:JSON.stringify({type:body.type,from:body.from,to:body.to,version:body.version})})));
   }
   return wrap(await target.fetch(new Request('https://vault.internal/suggest',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})));
  }
  const review=req.method==='GET'&&u.searchParams.has('pending');
  if(req.method==='PUT'||review){
   const secret=env.CATALOG_WRITE_TOKEN;
   if(typeof secret!=='string'||secret.length<32||req.headers.get('Authorization')!=='Bearer '+secret)return wrap(json({error:'catalog_write_authorization'},403));
  }
  const target=env.VAULT.get(env.VAULT.idFromName('global-food-catalog-v1'));
  return wrap(await target.fetch(new Request(review?'https://vault.internal/pending':'https://vault.internal/catalog',{method:req.method,headers:{'Content-Type':'application/json'},body:req.method==='PUT'?req.body:null,duplex:'half'})));
 }
 if(u.pathname!='/v1/vault')return wrap(json({error:'route'},404));
 if(req.method==='OPTIONS')return wrap(new Response(null,{status:204}));
 if(!['GET','PUT'].includes(req.method))return wrap(json({error:'method'},405));
 const match=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.get('Authorization')||'');
 if(!match)return wrap(json({error:'authorization'},401));
 const id=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('vault:'+match[1])));
 const target=env.VAULT.get(env.VAULT.idFromName(id));
 return wrap(await target.fetch(new Request('https://vault.internal/v1',{method:req.method,headers:{'Content-Type':'application/json'},body:req.method==='PUT'?req.body:null,duplex:'half'})));
}};
export class Vault {
 constructor(state){this.state=state}
 async fetch(req){
  if(new URL(req.url).pathname==='/rename'){
   const change=await req.json();
   const result=await this.state.storage.transaction(tx=>renameFood(tx,change));
   return json(result,result.error?409:200);
  }
  if(new URL(req.url).pathname==='/pending')return json({items:await this.state.storage.get('pending')||[]});
  if(new URL(req.url).pathname==='/suggest'){
   if(req.method!=='POST')return json({error:'method'},405);
   let item;try{item=normalizeFood(await boundedJson(req,4096))}catch{return json({error:'json'},400)}
   if(!item)return json({error:'validation'},400);
   const result=await this.state.storage.transaction(async tx=>{
    const catalog=catalogItems(await tx.get('catalog'));
    const pending=await tx.get('pending')||[];
    if(retired(item)||catalog.some(x=>identities(x).includes(key(item)))||pending.some(x=>key(x)===key(item)))return {status:'exists'};
    if(pending.length>=5000)return {error:'capacity'};
    pending.push(item);if(!fits(pending))return {error:'capacity'};await tx.put('pending',pending);return {status:'pending'};
   });
   return json(result,result.error?429:202);
  }
  if(new URL(req.url).pathname==='/catalog'){
   if(req.method==='GET')return json({items:await readProducts(this.state.storage),renameVersion:1});
   if(req.method!=='PUT')return json({error:'method'},405);
   let incoming;try{incoming=await boundedJson(req,409600)}catch{return json({error:'json'},400)}
   if(!incoming||!Array.isArray(incoming.items)||incoming.items.length>100)return json({error:'validation'},400);
   const clean=incoming.items.map(normalizeFood);
   if(clean.some(item=>!item))return json({error:'validation'},400);
   const result=await this.state.storage.transaction(async tx=>{
    const items=catalogItems(await tx.get('catalog')).filter(item=>!retired(item));
    const keys=new Set(items.flatMap(identities));
    let added=0;
    for(const item of clean){if(!retired(item)&&!keys.has(key(item))){items.push(item);keys.add(key(item));added++}}
    if(items.length>10000||!fits(items))return {error:'capacity'};
    const pending=await tx.get('pending')||[];
    await tx.put('pending',pending.filter(x=>!keys.has(key(x))));
    await tx.put('catalog',items);return {added,total:items.length};
   });
   return json(result,result.error?413:200);
  }
  if(req.method==='GET')return json(await this.state.storage.get('record')||{revision:0,payload:null});
  if(req.method!=='PUT')return json({error:'method'},405);
  const reader=req.body?.getReader();if(!reader)return json({error:'body'},400);
  let length=0,parts=[];
  try {for(;;){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>MAX){await reader.cancel();return json({error:'size'},413)}parts.push(value)}}catch{return json({error:'body'},400)}
  const bytes=new Uint8Array(length);let offset=0;for(const p of parts){bytes.set(p,offset);offset+=p.length}
  let body;try{body=JSON.parse(new TextDecoder().decode(bytes))}catch{return json({error:'json'},400)}
  if(!body||!Number.isSafeInteger(body.expected)||body.expected<0||body.expected>=Number.MAX_SAFE_INTEGER||typeof body.payload!=='string'||body.payload.length<45||body.payload.length>MAX-100||!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(body.payload))return json({error:'validation'},400);
  const result=await this.state.storage.transaction(async tx=>{
   const old=await tx.get('record')||{revision:0,payload:null};
   if(old.revision!==body.expected)return {conflict:true,revision:old.revision};
   // Retain the immediate previous encrypted revision for recovery.
   if(old.payload)await tx.put('previous',old);
   const next={revision:old.revision+1,payload:body.payload};await tx.put('record',next);return {revision:next.revision};
  });
  return json(result,result.conflict?409:200);
 }
}
