import assert from 'node:assert/strict';
const endpoint='https://fuel-forward-record-sync.harrisj1122.workers.dev/v1/catalog';
for(const origin of ['https://jkharris27.github.io','https://appassets.androidplatform.net']){
 const call=(method,path='',body)=>fetch(endpoint+path,{method,headers:{Origin:origin,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)});
 const r=await call('GET');
 console.log(origin,'catalog HTTP',r.status);
 assert.equal(r.status,200);
 assert.equal(r.headers.get('access-control-allow-origin'),origin);
 const {items}=await r.json();
 assert.ok(items.length>=5);
 assert.equal(new Set(items.map(x=>x.type+':'+x.name.trim().toLowerCase())).size,items.length);
 assert.ok(items.some(x=>x.name==='Coffee creamer'));
 assert.ok(items.some(x=>x.name==='Mentos gum'));
 assert.equal((await call('GET','?pending')).status,403);
 assert.equal((await call('PUT','',{items:[]})).status,403);
 assert.equal((await call('POST','',{name:'',type:'snack'})).status,400);
 const pre=await fetch(endpoint,{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'},signal:AbortSignal.timeout(15000)});
 assert.equal(pre.headers.get('access-control-allow-origin'),origin);
 assert.match(pre.headers.get('access-control-allow-headers'),/content-type/i);
 assert.equal(pre.status,204);
 assert.match(pre.headers.get('access-control-allow-methods'),/POST/);
 assert.equal((await call('POST','',{type:'snack',name:'Mentos gum'}).then(x=>x.json())).status,'exists');
 console.log('Verified',items.length,'approved foods, moderation, validation and duplicate handling');
}
