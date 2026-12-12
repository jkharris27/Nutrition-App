const scope = ['activity_and_fitness','health_metrics_and_measurements']
  .map(s=>'https://www.googleapis.com/auth/googlehealth.'+s+'.readonly').join(' ')
const google='https://health.googleapis.com/v4/users/me/'
const webOrigin='https://jkharris27.github.io',webHome=webOrigin+'/Nutrition-App/'
const b64pattern=/^[A-Za-z0-9_-]+$/
const digest=async value=>encode(new Uint8Array(await crypto.subtle.digest('SHA-256',utf(value))))
const encode = bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
const random=n=>crypto.getRandomValues(new Uint8Array(n))
const utf=s=>new TextEncoder().encode(s)
const cookie=(name,value,seconds)=>'__Host-'+name+'='+value+'; Secure; HttpOnly; Path=/; SameSite=Lax; Max-Age='+seconds

export default {async fetch(req,env){
 const {origin,pathname,searchParams:q}=new URL(req.url)
 const headers=new Headers({'Cache-Control':'private, no-store','Referrer-Policy':(pathname==='/'||pathname.startsWith('/app/'))?'same-origin':'no-referrer',
 'Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; connect-src 'self' https://world.openfoodfacts.org https://fuel-forward-meal-vision.harrisj1122.workers.dev; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self' https://accounts.google.com",
 'X-Content-Type-Options':'nosniff'})
 const web=pathname.startsWith('/web/'),source=req.headers.get('Origin');
 if(web&&source===webOrigin){headers.set('Access-Control-Allow-Origin',webOrigin);headers.set('Vary','Origin');headers.set('Access-Control-Allow-Methods','POST, OPTIONS');headers.set('Access-Control-Allow-Headers','Content-Type, Authorization');headers.set('Access-Control-Expose-Headers','X-Fuel-Session')}
 const reply=(data,status=200)=>Response.json(data,{status,headers})
 const redirect=url=>{headers.set('Location',url);return new Response(null,{status:303,headers})}
 if(origin!=='https://fuel-forward-health-test.harrisj1122.workers.dev')return reply({error:'Sign-in request rejected. Reopen the test page and retry in the same browser.'},403)
 if(req.method==='GET'&&pathname==='/app')return redirect('/app/')
 if(req.method==='GET'&&(['/','/preview.js'].includes(pathname)||/^\/app\/(?:index\.html|app\.js|styles\.css|icon-192\.png|icon-512\.png|share-qr\.svg)?$/.test(pathname))){
   const asset=await env.ASSETS.fetch(req)
   headers.set('Content-Type',pathname==='/'||pathname.endsWith('/')||pathname.endsWith('.html')?'text/html; charset=utf-8':pathname.endsWith('.css')?'text/css; charset=utf-8':pathname.endsWith('.png')?'image/png':pathname.endsWith('.svg')?'image/svg+xml':'text/javascript; charset=utf-8')
   return new Response(asset.body,{status:asset.status,headers})
 }
 if(web&&source===webOrigin&&req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(!env.CLIENT_ID||!env.CLIENT_SECRET||!env.SESSION_KEY||env.SESSION_KEY.length<32)return reply({},503)
 if(pathname!=='/callback'&&(req.method!=='POST'||source!==(web?webOrigin:origin)))return reply({error:'Sign-in request rejected. Reopen the test page and retry in the same browser.'},403)
 const clean=value=>value.trim().replace(/,$/,'').trim().replace(/^"([^"]+)"$/,'$1').trim()
 const client_id=clean(env.CLIENT_ID),redirect_uri=origin+'/callback'
 const set=(...args)=>headers.append('Set-Cookie',cookie(...args))
 const key=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',utf(env.SESSION_KEY)),'AES-GCM',false,['encrypt','decrypt'])
 const algo=(iv,name)=>({name:'AES-GCM',iv,additionalData:utf(origin+name)})
 async function seal(name,data,ttl){
   const iv=random(12),msg=utf(JSON.stringify({...data,until:Date.now()+ttl*1000}))
   const bytes=new Uint8Array(await crypto.subtle.encrypt(algo(iv,name),key,msg))
   return encode([...iv,...bytes])
 }
 async function unseal(name,raw){
   try{
     if(typeof raw!=='string'||raw.length>12000||!b64pattern.test(raw))return
     const bytes=Uint8Array.from(atob(raw.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
     const data=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(algo(bytes.slice(0,12),name),key,bytes.slice(12))))
     if(data.until>Date.now())return data
   }catch{}
 }
 async function save(name,data,ttl){set(name,await seal(name,data,ttl),ttl)}
 async function read(name){
   const raw=(req.headers.get('Cookie')||'').split(/; */).find(x=>x.startsWith('__Host-'+name+'='))?.split('=')[1]
   return unseal(name,raw)
 }
 async function exchange(params){
   const res=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id,client_secret:clean(env.CLIENT_SECRET),...params}).toString(),redirect:'manual'})
   if(res.status>=300&&res.status<400)throw Error('token')
   const data=await res.json()
   if(!res.ok||!data.access_token){
     if(data.error==='invalid_grant')throw Error('expired')
     throw Error(['invalid_client','unauthorized_client','redirect_uri_mismatch','invalid_request','invalid_scope'].includes(data.error)?data.error:'token')
   }
   return {access:data.access_token,refresh:data.refresh_token,expires:Date.now()+Number(data.expires_in)*1000}
 }
 let stage='callback',destination='/'
 try{
   if(pathname==='/connect'||pathname==='/web/connect'){
     const state=encode(random(24)),verifier=encode(random(48))
     let handoffChallenge=null;
     if(web){const form=await req.formData();handoffChallenge=form.get('challenge');if(typeof handoffChallenge!=='string'||handoffChallenge.length!==43||!b64pattern.test(handoffChallenge))return reply({},400)}
     await save('flow',{state,verifier,destination:web?webHome:q.get('return')==='app'?'/app/':'/',handoffChallenge},600)
     return redirect('https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({
       client_id,redirect_uri,state,scope,response_type:'code',access_type:'offline',prompt:'consent',
       code_challenge_method:'S256',code_challenge:encode(new Uint8Array(await crypto.subtle.digest('SHA-256',utf(verifier))))}))
   }
   if(pathname==='/callback'){
     const flow=await read('flow')
     if(!flow||flow.state!==q.get('state')||req.method!=='GET')return reply({error:'Sign-in request rejected. Reopen the test page and retry in the same browser.'},403)
     destination=flow.destination===webHome?webHome:flow.destination==='/app/'?'/app/':'/'
     set('flow','',0)
     if(!q.get('code'))return redirect(destination+(q.get('error')==='access_denied'?'#denied':'#cancelled'))
     stage='exchange'
     const auth=await exchange({grant_type:'authorization_code',code:q.get('code'),code_verifier:flow.verifier,redirect_uri})
     if(!auth.refresh)return redirect(destination+'#offline')
     stage='identity'
     const check=await fetch(google+'identity',{headers:{Authorization:'Bearer '+auth.access},redirect:'manual'})
     if(!check.ok)return redirect(destination+'#identity')
     stage='session'
     if(destination===webHome){const grant=await seal('web-grant',{auth,challenge:flow.handoffChallenge},300);return redirect(webHome+'#googleHealthGrant='+grant)}
     await save('session',auth,604800)
     return redirect(destination)
   }
   if(pathname==='/web/redeem'){
     const {grant,verifier}=await req.json();
     if(typeof verifier!=='string'||verifier.length!==64||!b64pattern.test(verifier))return reply({},400);
     const pending=await unseal('web-grant',grant);
     if(!pending||pending.challenge!==await digest(verifier))return reply({},401);
     return reply({session:await seal('web-session',pending.auth,604800)})
   }
   if(web&&!['/web/sync','/web/disconnect'].includes(pathname))return reply({},404);
   const session=web?await unseal('web-session',(req.headers.get('Authorization')||'').replace(/^Bearer /,'')):await read('session');
   if(!session)return reply({},401)
   if(pathname==='/disconnect'||pathname==='/web/disconnect'){
     if(!web)set('session','',0)
     const res=await fetch('https://oauth2.googleapis.com/revoke',{method:'POST',body:new URLSearchParams({token:session.refresh}),redirect:'manual'})
     return reply({},res.ok?200:502)
   }
   if(pathname!=='/sync'&&pathname!=='/web/sync')return reply({},404)
   const {start,end}=await req.json()
   if(![start,end].every(s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s))||Date.parse(end)-Date.parse(start)!==30*86400000||Math.abs(Date.parse(end)-Date.now())>2*86400000)return reply({},400)
   if(!(session.expires>Date.now()+60000)){
     const fresh=await exchange({grant_type:'refresh_token',refresh_token:session.refresh})
     Object.assign(session,{...fresh,refresh:fresh.refresh||session.refresh})
     const remaining=Math.max(1,Math.floor((session.until-Date.now())/1000));
     if(web)headers.set('X-Fuel-Session',await seal('web-session',session,remaining));else await save('session',session,remaining)
   }
   return reply(await measurements(session.access,start,end))
 }catch(e){
   if(pathname==='/callback'){
     const safe=['invalid_client','unauthorized_client','redirect_uri_mismatch','invalid_request','invalid_scope','expired','token']
     return redirect(destination+'#'+(safe.includes(e.message)?e.message:stage))
   }
   if(e.message==='expired'){set('session','',0);return reply({},401)}
   return reply({},502)
 }
}}

async function measurements(access,start,end){
const now=new Date();
function normalize(stepRows,weightRows,fatRows,start,end,now){
 const byDay=new Map(),counts=new Map(),conflict=new Set();
 const dateOf=d=>d&&`${d.year}-${String(d.month).padStart(2,'0')}-${String(d.day).padStart(2,'0')}`;
 const valid=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>=start&&d<end&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
 const row=d=>{if(!byDay.has(d))byDay.set(d,{date:d});return byDay.get(d)};
 for(const p of stepRows){const d=dateOf(p.civilStartTime?.date),raw=p.steps?.countSum;if(!valid(d)||raw==null||!/^\d+$/.test(String(raw)))continue;const n=Number(raw);if(!Number.isSafeInteger(n)||n>200000)continue;if(counts.has(d)&&counts.get(d)!==n)conflict.add(d);else counts.set(d,n)}
 for(const [d,n] of counts)if(!conflict.has(d))row(d).steps=n;
 for(const [list,field,key,unit,min,max] of [[weightRows,'weight','weightLb',453.59237,1,1500],[fatRows,'bodyFat','bodyFatPct',1,0,100]]){
 for(const p of list){const m=p[field],d=dateOf(m?.sampleTime?.civilTime?.date),time=Date.parse(m?.sampleTime?.physicalTime),raw=field==='weight'?m?.weightGrams:m?.percentage;if(!valid(d)||!Number.isFinite(time)||time>now||typeof raw!=='number')continue;const value=raw/unit;if(!Number.isFinite(value)||value<min||value>max)continue;const r=row(d);if(!r[key]||time>r[key].time)r[key]={value:Math.round(value*10)/10,time};}}
 return [...byDay.values()].sort((a,b)=>a.date.localeCompare(b.date))
}
const base='https://health.googleapis.com/v4/users/me/dataTypes/';
const civil=s=>{const [year,month,day]=s.split('-').map(Number);return {date:{year,month,day},time:{hours:0,minutes:0,seconds:0}}};
 async function pages(type,aggregate){let pageToken='',seen=new Set(),rows=[];do{if(seen.has(pageToken)||seen.size>=50)throw Error('Unexpected pagination');seen.add(pageToken);let url=base+type+'/dataPoints',options={headers:{Authorization:'Bearer '+access,Accept:'application/json'},credentials:'omit',cache:'no-store',redirect:'manual',signal:AbortSignal.timeout(20000)};
 if(aggregate){url+=':dailyRollUp';options.method='POST';options.headers['Content-Type']='application/json';options.body=JSON.stringify({range:{start:civil(start),end:civil(end)},windowSizeDays:1,...(pageToken?{pageToken}:{})})}
 else if(type==='steps'){
   const field='steps.interval.civil_start_time'
   url+='?'+new URLSearchParams({
     filter:field+' >= "'+start+'" AND '+field+' < "'+end+'"',
     pageSize:'5000',dataSourceFamily:'users/me/dataSourceFamilies/all-sources',
     ...(pageToken?{pageToken}:{})
   })
   if(seen.size>12)throw Error('Too many pages')
  }
  else{const field=type.replaceAll('-','_')+'.sample_time.civil_time';url+='?'+new URLSearchParams({filter:field+' >= "'+start+'" AND '+field+' < "'+end+'"',dataSourceFamily:'users/me/dataSourceFamilies/all-sources',...(pageToken?{pageToken}:{})})}
 const response=await fetch(url,options);if(!response.ok)throw Error('HTTP '+response.status);const data=await response.json(),batch=data[aggregate?'rollupDataPoints':'dataPoints'];if(batch!==undefined&&!Array.isArray(batch))throw Error('Unexpected response');rows.push(...(batch||[]));pageToken=data.nextPageToken||'';}while(pageToken);return rows}
 const result=await Promise.allSettled([pages('steps',true),pages('weight',false),pages('body-fat',false),pages('steps',false)]);
 const rows=normalize(...result.slice(0,3).map(r=>r.status==='fulfilled'?r.value:[]),start,end,now.getTime());
 const raw=result[3].status==='fulfilled'?result[3].value:null;
 const today=new Date(Date.parse(end)-86400000).toISOString().slice(0,10);
 const selected=raw===null?null:selectDailySteps(rows,raw,start,end);
 return {rows,sources:raw===null?null:summarizeSteps(raw.filter(p=>stepCivilDate(p)===today)),preferredSteps:selected,missing:result.slice(0,3).flatMap((r,i)=>r.status==="rejected"?[["Steps","Weight","Body fat"][i]]:[])}
}

// Diagnostic only. A device manufacturer does not identify the recording app.
export function summarizeSteps(points){
 const groups=new Map(), seen=new Set()
 let skipped=0
 for(const p of points){
  const raw=p?.steps?.count
  if(!/^\d{1,6}$/.test(String(raw))||Number(raw)>200000){skipped++;continue}
  if(p.name&&seen.has(p.name))continue
  if(p.name)seen.add(p.name)
  const source=p.dataSource||{}
  const pkg=source.application?.packageName
  const label=pkg==='com.sec.android.app.shealth'?'Samsung Health':
   pkg==='com.google.android.apps.fitness'?'Google Fit':
   typeof pkg==='string'&&/^[a-zA-Z0-9._-]{1,120}$/.test(pkg)?pkg:
   'App unidentified · '+[source.platform,source.device?.formFactor].filter(Boolean).join(' / ').slice(0,80)
  const key=label.endsWith(' · ')?'App unidentified':label
  const group=groups.get(key)||{label:key,count:0,records:0}
  group.count+=Number(raw)
  group.records++
  groups.set(key,group)
 }
 return {groups:[...groups.values()],skipped}
}

 // Keep combined rollups intact for diagnostic comparison. A failed or incomplete
 // source lookup must not overwrite a previously saved daily step count.
 export function stepCivilDate(p){
  const d=p?.steps?.interval?.civilStartTime?.date;
  if(!d)return null;
  const s=String(d.year)+'-'+String(d.month).padStart(2,'0')+'-'+String(d.day).padStart(2,'0');
  return /^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s?s:null;
 }
 export function selectDailySteps(rollups,points,start,end){
  const daily=new Map(),bad=new Set(),seen=new Set();
  for(const p of points){
   const date=stepCivilDate(p);
   if(!date||date<start||date>=end)return null;
   const pkg=p?.dataSource?.application?.packageName;
   const raw=p?.steps?.count;
   if(!/^\d{1,6}$/.test(String(raw))||Number(raw)>200000){bad.add(date);continue}
   if(pkg!=='com.sec.android.app.shealth')continue;
   const identity=p.name||JSON.stringify([date,p.steps.interval,raw,p.dataSource]);
   if(seen.has(identity))continue;
   seen.add(identity);
   const n=(daily.get(date)||0)+Number(raw);
   if(n>200000)bad.add(date);
   daily.set(date,n);
  }
  const combined=new Map(rollups.filter(r=>Number.isInteger(r.steps)).map(r=>[r.date,r.steps]));
  return [...new Set([...combined.keys(),...daily.keys()])].sort().flatMap(date=>bad.has(date)?[]:daily.has(date)?[{date,steps:daily.get(date),source:'Samsung Health'}]:[{date,steps:combined.get(date),source:'Google combined'}]);
 }
