// The service stores ciphertext only. Possession of a high-entropy pairing key authorizes a vault.
const ALLOWED=new Set(['https://jkharris27.github.io','https://appassets.androidplatform.net','https://fuel-forward-health-test.harrisj1122.workers.dev']);
const MAX=2_000_000;
const BASE_CATALOG=[
 {type:'snack',name:'Cheese stick',serving:'1 stick (~25 g)',grams:0.5,calories:85,fat:6.5,protein:6},
 {type:'snack',name:'Mentos gum',serving:'1 piece',grams:1},
 {type:'snack',name:'Blue Diamond Smokehouse Almonds',serving:'1 packet (1.5 oz / 43 g)',grams:7,calories:260,fat:23,protein:9,fiber:4},
 {type:'snack',name:'Planters Dry Roasted Peanuts',serving:'1 packet (1.75 oz / 49 g)',grams:9,calories:290,fat:24,protein:13,fiber:4},
 {type:'condiment',name:'Coffee creamer',serving:'1 packet or pod',grams:0.4,calories:10,fat:1,protein:0.3}
];
const catalogItems=stored=>{
 const items=BASE_CATALOG.map(x=>({...x})),keys=new Set(items.map(x=>x.type+':'+x.name.toLocaleLowerCase()));
 for(const item of stored||[]){const key=item.type+':'+item.name.trim().toLocaleLowerCase();if(!keys.has(key)){items.push(item);keys.add(key)}}
 return items;
};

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
   return wrap(await target.fetch(new Request('https://vault.internal/suggest',{method:'POST',headers:{'Content-Type':'application/json'},body:req.body,duplex:'half'})));
  }
  if(req.method==='PUT'){
   const secret=env.CATALOG_WRITE_TOKEN;
   if(typeof secret!=='string'||secret.length<32||req.headers.get('Authorization')!=='Bearer '+secret)return wrap(json({error:'catalog_write_authorization'},403));
  }
  const target=env.VAULT.get(env.VAULT.idFromName('global-food-catalog-v1'));
  return wrap(await target.fetch(new Request('https://vault.internal/catalog',{method:req.method,headers:{'Content-Type':'application/json'},body:req.method==='PUT'?req.body:null,duplex:'half'})));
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
  if(new URL(req.url).pathname==='/suggest'){
   if(req.method!=='POST')return json({error:'method'},405);
   let body;try{body=await req.json()}catch{return json({error:'json'},400)}
   if(!body||!['snack','condiment','food'].includes(body.type)||typeof body.name!=='string'||!body.name.trim()||body.name.length>120)return json({error:'validation'},400);
   const item={type:body.type,name:body.name.trim()};
   if(typeof body.serving==='string')item.serving=body.serving.slice(0,120);
   for(const field of ['grams','calories','fiber','sugar','protein','fat','sugarAlcohol'])if(Number.isFinite(body[field])&&body[field]>=0&&body[field]<=100000)item[field]=body[field];
   const result=await this.state.storage.transaction(async tx=>{
    const catalog=catalogItems(await tx.get('catalog'));
    const pending=await tx.get('pending')||[];
    const key=x=>x.type+':'+x.name.trim().toLocaleLowerCase();
    if(catalog.some(x=>key(x)===key(item))||pending.some(x=>key(x)===key(item)))return {status:'exists'};
    if(pending.length>=5000)return {error:'capacity'};
    pending.push(item);await tx.put('pending',pending);return {status:'pending'};
   });
   return json(result,result.error?429:202);
  }
  if(new URL(req.url).pathname==='/catalog'){
   if(req.method==='GET')return json({items:catalogItems(await this.state.storage.get('catalog'))});
   if(req.method!=='PUT')return json({error:'method'},405);
   let incoming;try{incoming=await req.json()}catch{return json({error:'json'},400)}
   if(!incoming||!Array.isArray(incoming.items)||incoming.items.length>100)return json({error:'validation'},400);
   const clean=[];
   for(const item of incoming.items){
    if(!item||!['snack','condiment','food'].includes(item.type)||typeof item.name!=='string'||!item.name.trim()||item.name.length>120)return json({error:'validation'},400);
    const normalized={type:item.type,name:item.name.trim()};
    if(typeof item.serving==='string')normalized.serving=item.serving.slice(0,120);
    for(const field of ['grams','calories','fiber','sugar','protein','fat','sugarAlcohol'])if(Number.isFinite(item[field])&&item[field]>=0&&item[field]<=100000)normalized[field]=item[field];
    clean.push(normalized);
   }
   const result=await this.state.storage.transaction(async tx=>{
    const items=catalogItems(await tx.get('catalog'));
    const keys=new Set(items.map(x=>x.type+':'+x.name.trim().toLocaleLowerCase()));
    let added=0;
    for(const item of clean){const key=item.type+':'+item.name.toLocaleLowerCase();if(!keys.has(key)){items.push(item);keys.add(key);added++}}
    if(items.length>10000)return {error:'capacity'};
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
