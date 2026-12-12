import worker from './worker.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
const origin='https://fuel-forward-health-test.harrisj1122.workers.dev'
const env={CLIENT_ID:'example',CLIENT_SECRET:'private',SESSION_KEY:'test'.repeat(10)}
const call=(path,cookie='',body,source=origin)=>worker.fetch(new Request(origin+path,{
 method:path.startsWith('/callback')?'GET':'POST',headers:{origin:source,cookie},body:JSON.stringify(body)
}),env)
const cookie=(r,name)=>r.headers.getSetCookie().find(s=>s.startsWith('__Host-'+name+'=')).split(';')[0]
test('Isolated OAuth, automatic renewal, partial results and revocation',async t=>{
 let renewed=false
 const day=86400000,now=Date.now(),iso=n=>new Date(now+n*day).toISOString().slice(0,10)
 const dates={start:iso(-29),end:iso(1)}
 const [year,month,d]=iso(0).split('-').map(Number),date={year,month,day:d}
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  if(url.endsWith('/token')){
   renewed=new URLSearchParams(opts.body).get('grant_type')==='refresh_token'
   return Response.json({access_token:'access-test',expires_in:renewed?3600:1,...(!renewed?{refresh_token:'refresh-test'}:{})})
  }
  if(url.endsWith('/identity'))return Response.json({name:'users/123/identity'})
  if(url.endsWith('/revoke'))return new Response(null,{status:200})
  if(url.endsWith(':dailyRollUp'))return Response.json({rollupDataPoints:[{civilStartTime:{date},steps:{countSum:'5123'}}]})
  if(url.includes('/weight/'))return Response.json({dataPoints:[{weight:{weightGrams:90718.474,sampleTime:{physicalTime:new Date(now).toISOString(),civilTime:{date}}}}]})
  return new Response(null,{status:403})
 })
 assert.equal((await call('/connect','',undefined,'https://other.example')).status,403)
 const auth=await call('/connect'),flow=cookie(auth,'flow'),url=new URL(auth.headers.get('location'))
 assert.equal(url.searchParams.get('redirect_uri'),origin+'/callback')
 assert.doesNotMatch(url.searchParams.get('scope'),/nutrition|sleep|write/)
 assert.equal((await call('/callback?state=wrong&code=test',flow)).status,403)
 const result=await call('/callback?code=test&state='+url.searchParams.get('state'),flow)
 const session=cookie(result,'session')
 assert.doesNotMatch(session,/refresh-test|access-test/)
 assert.equal((await call('/sync',session+'bad',dates)).status,401)
 const sync=await call('/sync',session,dates)
 assert.equal(renewed,true)
 assert.deepEqual(await sync.json(),{sources:null,rows:[{date:iso(0),steps:5123,weightLb:{value:200,time:now}}],preferredSteps:null,missing:['Body fat']})
 assert.equal((await call('/disconnect',cookie(sync,'session'))).status,200)
})
test('Form sends same-origin metadata while OAuth redirects remain private',async()=>{
 const page=await worker.fetch(new Request(origin+'/'),{...env,ASSETS:{fetch:()=>new Response('ok')}})
 assert.equal(page.headers.get('Referrer-Policy'),'same-origin')
 assert.equal((await call('/connect')).headers.get('Referrer-Policy'),'no-referrer')
 assert.equal((await call('/connect','',undefined,'null')).status,403)
})
test('Preview HTML does not override Worker referrer policy',async()=>{
 const {readFile}=await import('node:fs/promises')
 assert.doesNotMatch(await readFile(new URL('public/index.html',import.meta.url),'utf8'),/<meta[^>]+referrer/i)
})
test('Google credential errors are specific and private',async t=>{
 const auth=await call('/connect'),flow=cookie(auth,'flow')
 const state=new URL(auth.headers.get('location')).searchParams.get('state')
 let sent
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
   sent=new URLSearchParams(opts.body).get('client_secret')
   return Response.json({error:'invalid_client',error_description:'private details'},{status:401})
 })
 const res=await worker.fetch(new Request(origin+'/callback?code=test&state='+state,{headers:{cookie:flow}}),{...env,CLIENT_SECRET:' "example", '})
 assert.equal(sent,'example')
 assert.equal(res.headers.get('location'),'/#invalid_client')
 assert.doesNotMatch(res.headers.get('location'),/private/)
})
test('Older Worker runtime sends the exchange and never follows a token redirect',async t=>{
 const auth=await call('/connect'),flow=cookie(auth,'flow')
 const state=new URL(auth.headers.get('location')).searchParams.get('state')
 const modes=[]
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
   modes.push(opts.redirect)
   if(opts.redirect==='error')throw new TypeError('unsupported redirect mode')
   return Response.redirect('https://example.invalid/',307)
 })
 const res=await call('/callback?code=test&state='+state,flow)
 assert.deepEqual(modes,['manual'])
 assert.equal(res.headers.get('location'),'/#token')
})
import {summarizeSteps} from './worker.mjs'
test('separates app records, ignores repeated IDs and never assumes a Samsung phone is Samsung Health',()=>{
 const s={name:'a',steps:{count:'5593'},dataSource:{application:{packageName:'com.sec.android.app.shealth'}}}
 const phone={steps:{count:'4359'},dataSource:{device:{manufacturer:'Samsung'}}}
 assert.deepEqual(summarizeSteps([s,s,phone,{}]),{groups:[
  {label:'Samsung Health',count:5593,records:1},
  {label:'App unidentified',count:4359,records:1}],skipped:1})
})

import {selectDailySteps} from './worker.mjs'
test('prefers Samsung per day, deduplicates, uses combined only on successful source lookup',()=>{
 const point=(name,d,count,pkg)=>({name,steps:{count:String(count),interval:{civilStartTime:{date:{year:2026,month:12,day:d}}}},dataSource:{application:{packageName:pkg}}})
 const a=point('a',10,5593,'com.sec.android.app.shealth'),b=point('b',10,4359,'other');
 const r=[{date:'2026-12-10',steps:9558},{date:'2026-12-11',steps:4100}];
 assert.deepEqual(selectDailySteps(r,[a,a,b],'2026-12-10','2026-12-12'),[{date:'2026-12-10',steps:5593,source:'Samsung Health'},{date:'2026-12-11',steps:4100,source:'Google combined'}]);
 assert.equal(selectDailySteps(r,[{}],'2026-12-10','2026-12-12'),null);
})

test('Experimental dashboard assets are served before OAuth and on the test origin only',async()=>{
 const assets={fetch:async req=>new Response(new URL(req.url).pathname)}
 for(const [path,type] of [['/app/','text/html'],['/app/app.js','text/javascript'],['/app/styles.css','text/css'],['/app/icon-192.png','image/png']]){
  const res=await worker.fetch(new Request(origin+path),{ASSETS:assets})
  assert.equal(res.status,200)
  assert.match(res.headers.get('Content-Type'),new RegExp('^'+type))
  assert.equal(res.headers.get('Cache-Control'),'private, no-store')
  assert.equal(await res.text(),path)
 }
 const redirect=await worker.fetch(new Request(origin+'/app'),{ASSETS:assets})
 assert.equal(redirect.status,303)
 assert.equal(redirect.headers.get('Location'),'/app/')
 assert.equal((await worker.fetch(new Request('https://other.example/app/'),{ASSETS:assets})).status,403)
})

test('Production handoff is origin restricted, verifier bound, encrypted and revocable',async t=>{
 const web='https://jkharris27.github.io',home=web+'/Nutrition-App/';
 const verifier='a'.repeat(64),challenge=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))).toString('base64url');
 const request=(path,body,token,source=web)=>worker.fetch(new Request(origin+path,{method:'POST',headers:{origin:source,...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(body)}),env);
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  if(url.endsWith('/token'))return Response.json({access_token:'access-secret',refresh_token:'refresh-secret',expires_in:3600});
  if(url.endsWith('/identity'))return Response.json({name:'users/123/identity'});
  if(url.endsWith('/revoke'))return new Response(null,{status:200});
  return Response.json({});
 });
 const preflight=await worker.fetch(new Request(origin+'/web/sync',{method:'OPTIONS',headers:{origin:web}}),env);
 assert.equal(preflight.status,204);assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),web);
 const form=new URLSearchParams({challenge});
 const auth=await worker.fetch(new Request(origin+'/web/connect',{method:'POST',headers:{origin:web},body:form}),env);
 assert.equal(auth.status,303);
 const state=new URL(auth.headers.get('location')).searchParams.get('state');
 const result=await call('/callback?state='+state+'&code=test',cookie(auth,'flow'));
 const location=result.headers.get('location');
 assert.ok(location.startsWith(home+'#googleHealthGrant='));
 assert.doesNotMatch(location,/access-secret|refresh-secret/);
 const grant=location.split('=')[1];
 assert.equal((await request('/web/redeem',{grant,verifier:'b'.repeat(64)})).status,401);
 assert.equal((await request('/web/redeem',{grant,verifier},null,'https://other.example')).status,403);
 const session=(await (await request('/web/redeem',{grant,verifier})).json()).session;
 assert.ok(session);assert.doesNotMatch(session,/access-secret|refresh-secret/);
 const day=86400000,now=Date.now(),iso=n=>new Date(now+n*day).toISOString().slice(0,10);
 const sync=await request('/web/sync',{start:iso(-29),end:iso(1)},session);
 assert.equal(sync.status,200);
 assert.equal(sync.headers.get('Access-Control-Allow-Origin'),web);
 assert.equal((await request('/web/sync',{},session+'bad')).status,401);
 assert.equal((await request('/web/disconnect',{},session)).status,200);
});
