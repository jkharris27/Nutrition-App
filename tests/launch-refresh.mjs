import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
for(const path of ['../app.js','../web-test/app.js']){
 const src=readFileSync(new URL(path,import.meta.url),'utf8');
 const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
 const nodes={},calls=[],timers=new Map();
 const el=()=>({children:[],append(x){this.children.push(x)},replaceChildren(){this.children=[]},remove(){this.removed=true},setAttribute(){},removeAttribute(){},classList:{toggle(){}}});
 const $=id=>nodes[id]??=el();
 const env={$,updateVersion:()=> '1.9.13',document:{createElement:el,querySelector:$},native:false,routineKey:'test',read:()=>null,write(){},setTimeout:(cb,n)=>{timers.set(n,cb);return n},clearTimeout:n=>timers.delete(n),boardStatus:r=>r.status,
 readBoard:async()=>({pending:[],rows:[
  ...[1,2,3].map(number=>({state:'open',number,status:number===3?'Planned':'Submitted'})),
  {number:5,state:'closed',state_reason:'completed',status:'Implemented',closed_at:'2026-12-16T23:00:00Z'},
  {number:6,state:'closed',state_reason:'not_planned',status:'Declined',title:'[Suggestion] Declined idea'},
  {number:7,state:'closed',state_reason:'completed',status:'Implemented',title:'[Suggestion] Future completed idea',closed_at:'2026-12-17T00:00:00Z'}
 ]})};
 const getStatus=vm.runInNewContext(cut(' function boardStatus(',' function showIdea(')+';boardStatus',env);
 assert.equal(getStatus({labels:[],state:'closed',state_reason:'completed'}),'Implemented');
 assert.equal(getStatus({labels:[],state:'closed',state_reason:'not_planned'}),'Declined');
 assert.equal(getStatus({labels:[{name:'Implemented'}],state:'open'}),'Implemented');
 assert.equal(getStatus({labels:[],state:'closed'}),'Closed');
 vm.runInNewContext(cut(' function reviewItems(',' function isIdea(')+';showBoot()',env);
 await new Promise(r=>setImmediate(r));
 assert.equal($('startupStatus').textContent,'No suggestions awaiting review');
 assert.equal($('bootIdeas').children.length,0);
 assert.deepEqual($('bootThanksList').children.map(x=>x.children.map(y=>y.textContent)),[['Q: Future completed idea','Great idea — we did it!'],['Q: Refresh collapses expanded sections','You got it!']]);
 const html=readFileSync(new URL(path.replace('app.js','index.html'),import.meta.url),'utf8');
 assert.doesNotMatch(html,/bootPause|startupReview/);
 assert.match(html,/Let.s do this!/i);
 const splashVersion=html.match(/id="startupSkip"[^>]*>Let's do this!<\/button><span id="startupVersion"[^>]*>Version (\d+\.\d+\.\d+)<\/span>/);
 assert.ok(splashVersion,'Splash version must appear beneath the start button');
 assert.equal(splashVersion[1],html.match(/styles\.css\?v=(\d+\.\d+\.\d+)/)?.[1],'Splash and interface versions must match');
 assert.doesNotMatch(readFileSync(new URL(path.replace('app.js','styles.css'),import.meta.url),'utf8'),/bootExit/);
 assert.equal(timers.size,0);assert.ok(!$('startupLogo').removed);assert.ok($('main').inert);
 $('startupSkip').onclick();assert.ok($('startupLogo').removed);assert.equal($('main').inert,false);
 const run=name=>async()=>{calls.push(name);return true};
 let collapsed=0,scrolled=0;
 env.window={dismissFuelForwardDashboard(){collapsed++},scrollTo(x,y){assert.equal(x,0);assert.equal(y,0);scrolled++}};
 Object.assign(env,{outKey:'queue',config:{},pair:{},busy:false,running:false,sending:false,loading:false,toast:text=>env.message=text,
 sync:run('records'),syncPair:run('partner'),loadBoard:run('board'),flushIdeas:run('queue'),renderRoutine(){},fuelTick(){}});
 $('googleRefresh').onclick=run('health');
 vm.runInNewContext(cut(' // Refresh connected sources',' // QRCode by Kazuhiko'),env);
 const refresh=$('refreshAll').onclick;
 await Promise.all([refresh(),refresh()]);
 assert.deepEqual(calls.sort(),['board','health','partner','queue','records']);
 assert.equal(collapsed,1);assert.equal(scrolled,1);
 assert.match(env.message,/Refreshed/);
 env.syncPair=async()=>false;
 await refresh();assert.match(env.message,/unavailable.*Partner/);
 assert.equal($('refreshAll').disabled,false);
 env.native=true;
 env.document.addEventListener=(key,callback)=>env.callback=callback;
 env.document.removeEventListener=()=>{};
 env.requestHealth=action=>{calls.push(action);env.callback({detail:true})};
 await refresh();assert.ok(calls.includes('refresh'));
 env.syncPair=run('partner');
 env.requestHealth=()=>env.callback({detail:{ok:false,message:'Health Connect needs access to Steps.'}});
 await refresh();assert.equal(env.message,'Health Connect needs access to Steps.');
 const actions=[],bridge={postMessage:m=>actions.push(JSON.parse(m).action)},events=[];
 Object.assign(env,{window:{ThriveHealth:bridge},routine:{days:{}},today:()=>'2026-12-22',
   CustomEvent:class{constructor(type,opt){this.type=type;this.detail=opt.detail}}});
 env.document.dispatchEvent=e=>events.push(e.detail);
 vm.runInNewContext(cut('const healthBridge=window.ThriveHealth;', 'setupComposition();setupMetricPanels();'),env);
 const receive=msg=>bridge.onmessage({data:JSON.stringify(msg)});
 assert.match($('dailyHealthStatus').textContent,/Checking/);
 receive({type:'unrelated'});assert.equal(events.length,0);
 receive({connected:false,needsPermissions:true});assert.equal(events.at(-1).ok,false);
 assert.equal($('healthAction').hidden,false);$('healthAction').onclick();assert.equal(actions.at(-1),'healthPermissions');
 receive({connected:true,stepsAllowed:false,type:'stepsSync'});assert.match($('dailyHealthStatus').textContent,/Steps/);
 receive({connected:true,stepsAllowed:true,type:'stepsSync',status:'No steps available yet'});
 assert.equal(events.at(-1).ok,true);assert.match($('dailyHealthStatus').textContent,/No new step/);
 receive({type:'healthDelay',status:'Health Connect took too long.'});$('healthAction').onclick();assert.equal(actions.at(-1),'refresh');
 receive({connected:true,steps:0});assert.equal($('dailyHealthStatus').hidden,true);assert.equal($('healthAction').hidden,true);
 receive({type:'unrelated',status:'not health'});assert.equal($('dailyHealthStatus').hidden,true);
}
console.log('PASS manual entry, Ready to fuel, suggestion filtering, connected refresh and retry reporting')

const manifest=readFileSync(new URL('../android/app/src/main/AndroidManifest.xml',import.meta.url),'utf8');
const config=manifest.match(/<activity android:name="\.MainActivity"[^>]*android:configChanges="([^"]+)"/)[1].split('|');
for(const field of ['orientation','screenSize','screenLayout','smallestScreenSize'])assert.ok(config.includes(field));
const activity=readFileSync(new URL('../android/app/src/main/java/com/thrivestride/app/MainActivity.kt',import.meta.url),'utf8');
const rotate=activity.slice(activity.indexOf('override fun onConfigurationChanged'),activity.indexOf('private fun openHealthPermissions'));
assert.match(rotate,/web\.invalidate\(\)/);assert.doesNotMatch(rotate,/loadUrl|recreate\(|reload\(/);
console.log('PASS: Android rotation, Health Connect permissions, empty step results, timeouts, and retry.');
