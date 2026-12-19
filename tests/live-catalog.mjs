import assert from 'node:assert/strict';
const endpoint='https://fuel-forward-record-sync.harrisj1122.workers.dev/v1/catalog';
for(const origin of ['https://jkharris27.github.io','https://appassets.androidplatform.net']){
 const call=(method,path='',body)=>fetch(endpoint+path,{method,headers:{Origin:origin,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)});
 // The Worker and the Pages client may deploy concurrently.
 let r=await call('GET');
 const retired=f=>f.type==='snack'&&f.name.trim().toLowerCase()==='ranch flavored net wt1207';
 for(let retry=0;r.ok&&retry<20&&(await r.clone().json()).items.some(retired);retry++){
  await new Promise(resolve=>setTimeout(resolve,6000));
  r=await call('GET');
 }
 console.log(origin,'catalog HTTP',r.status);
 assert.equal(r.status,200);
 assert.equal(r.headers.get('access-control-allow-origin'),origin);
 const {items,renameVersion}=await r.json();
 assert.equal(renameVersion,1,'Catalog rename service is not live');
 const hasName=(f,name)=>[f.name,...(f.previousNames||[])].some(n=>n.toLowerCase()===name.toLowerCase());
 const denied=await call('POST','',{action:'rename',type:'snack',from:'Test',to:'Other',time:Date.now(),version:0});
 assert.equal(denied.status,403,'Unsigned changes must be rejected');
 assert.ok(items.length>=5);
 assert.ok(!items.some(retired),'Retired snack still present');
 assert.ok(items.some(f=>f.type==='snack'&&hasName(f,'ranch net nt 12 flavored')&&/36\s*g/i.test(f.serving)&&f.grams===4&&f.fat===8&&f.calories===160&&f.protein===20),'Complete 36 g snack missing');
 console.log('Verified the 36 g entry and removal of the incomplete duplicate');
 assert.equal(new Set(items.map(x=>x.type+':'+x.name.trim().toLowerCase())).size,items.length);
 assert.ok(items.some(x=>hasName(x,'Coffee creamer')));
 assert.ok(items.some(x=>hasName(x,'Mentos gum')));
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
