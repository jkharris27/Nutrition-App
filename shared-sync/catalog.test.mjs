import assert from 'node:assert/strict';
import {test} from 'node:test';
import worker,{Vault} from './worker.mjs';
const origin='https://jkharris27.github.io';
function storage(){
 const values=new Map();
 return {get:async k=>values.get(k),put:async(k,v)=>values.set(k,v),transaction:async fn=>fn({get:async k=>values.get(k),put:async(k,v)=>values.set(k,v)})};
}
function env(){
 const state={storage:storage()};
 const vault=new Vault(state);
 return {CATALOG_WRITE_TOKEN:'x'.repeat(40),VAULT:{idFromName:x=>x,get:()=>({fetch:req=>vault.fetch(req)})}};
}
async function call(e,method,path,body,token){
 const headers={Origin:origin,'Content-Type':'application/json'};
 if(token)headers.Authorization='Bearer '+token;
 return worker.fetch(new Request('https://sync.example'+path,{method,headers,...(body?{body:JSON.stringify(body)}:{})}),e);
}
test('catalog read is public but canonical writes require server secret',async()=>{
 const e=env();
 assert.equal((await call(e,'GET','/v1/catalog')).status,200);
 assert.equal((await call(e,'PUT','/v1/catalog',{items:[{type:'snack',name:'Almonds'}]})).status,403);
 assert.equal((await call(e,'PUT','/v1/catalog',{items:[{type:'snack',name:'Almonds'}]},'bad')).status,403);
 assert.equal((await call(e,'PUT','/v1/catalog',{items:[{type:'snack',name:'Almonds'}]},e.CATALOG_WRITE_TOKEN)).status,200);
 const data=await (await call(e,'GET','/v1/catalog')).json();
 assert.ok(data.items.some(x=>x.type==='snack'&&x.name==='Almonds'));
 assert.ok(data.items.some(x=>x.type==='condiment'&&x.name==='Coffee creamer'));
});
test('deduplicates case-insensitive names by food type',async()=>{
 const e=env(),token=e.CATALOG_WRITE_TOKEN;
 let r=await call(e,'PUT','/v1/catalog',{items:[{type:'snack',name:' Almonds '},{type:'snack',name:'almonds'},{type:'condiment',name:'Almonds'}]},token);
 assert.equal(r.status,200);
 assert.equal((await r.json()).added,2);
 r=await call(e,'PUT','/v1/catalog',{items:[{type:'snack',name:'ALMONDS'}]},token);
 assert.equal((await r.json()).added,0);
});
test('public submissions stay pending and never expose private fields',async()=>{
 const e=env();
 const r=await call(e,'POST','/v1/catalog',{type:'snack',name:'Walnuts',serving:'1 oz',private:'secret',userId:'private'});
 assert.equal(r.status,202);
 assert.equal((await (await call(e,'GET','/v1/catalog')).json()).items.some(x=>x.name==='Walnuts'),false);
 const duplicate=await call(e,'POST','/v1/catalog',{type:'snack',name:'walnuts'});
 assert.equal((await duplicate.json()).status,'exists');
});
test('rejects invalid input and unknown origins',async()=>{
 const e=env();
 assert.equal((await call(e,'POST','/v1/catalog',{type:'snack',name:''})).status,400);
 assert.equal((await call(e,'PUT','/v1/catalog',{items:[{type:'snack',name:''}]},e.CATALOG_WRITE_TOKEN)).status,400);
 const r=await worker.fetch(new Request('https://sync.example/v1/catalog',{headers:{Origin:'https://attacker.example'}}),e);
 assert.equal(r.status,403);
});
test('pending submissions require moderation, strip private data, and leave queue after approval',async()=>{
 const e=env(),token=e.CATALOG_WRITE_TOKEN,food={type:'fuel',name:'Test  Bar',gramsUpperBound:1};
 const url='/v1/catalog',queue=url+'?pending';
 assert.equal((await call(e,'GET',queue)).status,403);
 assert.equal((await call(e,'POST',url,{...food,by:'secret',notes:'private',time:10})).status,202);
 assert.equal((await (await call(e,'POST',url,{...food,name:'test bar'})).json()).status,'exists');
 const get=async path=>(await (await call(e,'GET',path,null,token)).json()).items;
 assert.deepEqual(await get(queue),[food]);
 assert.equal((await get(url)).some(x=>x.name===food.name),false);
 assert.equal((await call(e,'PUT',url,{items:[food]},token)).status,200);
 assert.deepEqual(await get(queue),[]);
 assert.deepEqual((await get(url)).at(-1),food);
 delete e.CATALOG_WRITE_TOKEN;
 assert.equal((await call(e,'GET',queue)).status,403);
 assert.equal((await call(e,'PUT',url,{items:[food]},token)).status,403);
});

test('retire just the sparse ranch record in storage, including retries from older clients',async()=>{
 const db=storage(),vault=new Vault({storage:db});
 const e={...env(),VAULT:{idFromName:x=>x,get:()=>vault}};
 const sparse={type:'snack',name:' Ranch flavored NET  wt1207 ',calories:160,protein:20};
 const keep={type:'snack',name:'Ranch net nt 12 flavored',serving:'1 Bag (36g)',grams:4,fat:8,calories:160,protein:20};
 const other={...sparse,type:'condiment'};
 await db.put('catalog',[sparse,keep,other]);
 const url='/v1/catalog';
 const {items}=await (await call(e,'GET',url)).json();
 assert.deepEqual(await db.get('catalog'),[keep,other]);
 assert.ok(items.some(x=>x.name===keep.name));
 assert.ok(!items.some(x=>x.type==='snack'&&x.name===sparse.name));
 assert.equal((await (await call(e,'POST',url,sparse)).json()).status,'exists');
 assert.equal((await (await call(e,'PUT',url,{items:[sparse]},e.CATALOG_WRITE_TOKEN)).json()).added,0);
 assert.equal((await db.get('catalog')).filter(f=>f.type==='snack'&&f.name===sparse.name).length,0);
});

import {createHmac} from 'node:crypto';
test('paired publisher renames a built-in, preserves details, prevents duplicates and replays',async()=>{
 const e=env(),url='/v1/catalog',type='snack';
 const secret=createHmac('sha256',e.CATALOG_WRITE_TOKEN).update('ff-publisher-1:inbox').digest('base64url');
 const change=(from,to,version=0,time=Date.now())=>{
  const proof=createHmac('sha256',secret).update(JSON.stringify(['rename-v1',type,from,to,version,time])).digest('hex');
  return {action:'rename',type,from,to,version,time,proof};
 };
 const post=x=>call(e,'POST',url,x);
 const read=async()=>(await (await call(e,'GET',url)).json()).items;
 const before=await read(),from='Cheese stick',to='String Cheese';
 const msg=change(from,to);
 assert.equal((await post({...msg,to:'Something Else'})).status,403);
 assert.equal((await post({...msg,proof:undefined})).status,403);
 assert.equal((await post(change(from,to,0,Date.now()-600000))).status,403);
 assert.equal((await post(change(from,'  '))).status,400);
 assert.equal((await post(change(from,'MENTOS GUM'))).status,409);
 assert.equal((await post(msg)).status,200);
 const renamed=(await read()).find(x=>x.name===to);
 assert.deepEqual(renamed,{...before.find(x=>x.name===from),name:to,previousNames:[from],nameVersion:1});
 assert.equal((await post(msg)).status,409);
 assert.equal((await (await post({type,name:from})).json()).status,'exists');
 assert.equal((await (await call(e,'PUT',url,{items:[{type,name:from}]},e.CATALOG_WRITE_TOKEN)).json()).added,0);
 assert.equal((await read()).length,before.length);
 assert.equal((await post(change(to,from,1))).status,200);
 assert.equal((await post(msg)).status,409);
 assert.equal((await read()).filter(x=>x.name===from).length,1);
 assert.equal((await post(change(from,'Cheese Snack',2))).status,200);
});
