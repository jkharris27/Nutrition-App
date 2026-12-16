import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
for(const path of ['../app.js','../web-test/app.js']){
 const src=readFileSync(new URL(path,import.meta.url),'utf8');
 const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
 const nodes={},calls=[],timers=new Map();
 const el=()=>({children:[],append(x){this.children.push(x)},replaceChildren(){this.children=[]},remove(){this.removed=true},setAttribute(){},removeAttribute(){},classList:{toggle(){}}});
 const $=id=>nodes[id]??=el();
 const env={$,document:{createElement:el,querySelector:$},native:false,routineKey:'test',read:()=>null,write(){},setTimeout:(cb,n)=>{timers.set(n,cb);return n},clearTimeout:n=>timers.delete(n),boardStatus:r=>r.status,
 readBoard:async()=>({pending:[],rows:[1,2,3].map(number=>({state:'open',number,status:number===3?'Planned':'Submitted'}))})};
 vm.runInNewContext(cut(' function reviewItems(',' function isIdea(')+';showBoot()',env);
 await new Promise(r=>setImmediate(r));
 assert.equal($('startupStatus').textContent,'No suggestions awaiting review');
 assert.equal($('bootIdeas').children.length,0);
 const html=readFileSync(new URL(path.replace('app.js','index.html'),import.meta.url),'utf8');
 assert.doesNotMatch(html,/bootPause|startupReview/);
 assert.match(html,/Let.s do this!/i);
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
}
console.log('PASS manual entry, Ready to fuel, suggestion filtering, connected refresh and retry reporting')
