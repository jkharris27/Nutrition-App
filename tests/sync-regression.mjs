import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
new vm.Script(source);
const syncStart=source.indexOf('// Optional encrypted shared records');
const mergeStart=source.indexOf('const canonical=x=>',syncStart);
const mergeEnd=source.indexOf(" const pane=document.createElement('details')",mergeStart);
const helperStart=source.indexOf(' function reconcileVault(');
const helperEnd=source.indexOf(' async function sync(choice)',helperStart);
assert.ok(syncStart>=0 && mergeStart>=0 && mergeEnd>mergeStart && helperStart>=0 && helperEnd>helperStart);
const reconcile=new Function('today',`const clone=x=>JSON.parse(JSON.stringify(x));${source.slice(mergeStart,mergeEnd)}${source.slice(helperStart,helperEnd)};return reconcileVault`)(()=> '2030-01-06');
const clone=x=>JSON.parse(JSON.stringify(x));
const fresh={workout:{start:'2030-01-06',remind:'20:00',logs:{},adaptiveVersion:1},routine:{days:{'2030-01-06':{steps:350,stepSource:'Health Connect',stepsReadAt:20,composition:{weightLb:{value:160,time:20,source:'Health Connect'}}}}}};
const history=clone(fresh);
history.workout.start='2030-01-01';
history.workout.logs['2030-01-01']={checks:[true,true,true,true,true]};
history.routine.days['2030-01-06'].steps=100;
history.routine.days['2030-01-06'].stepsReadAt=10;
history.routine.days['2030-01-06'].composition.weightLb={value:161,time:10,source:'Health Connect'};
history.routine.days['2030-01-04']={fuel:[{time:1893715200000,type:'fuel'}]};
const first=reconcile(fresh,history,undefined);
assert.deepEqual(first.conflicts,[]);
assert.equal(first.value.workout.start,'2030-01-01');
assert.equal(first.value.workout.logs['2030-01-01'].checks.length,5);
assert.equal(first.value.routine.days['2030-01-06'].steps,350);
assert.equal(first.value.routine.days['2030-01-06'].composition.weightLb.value,160);
assert.equal(first.value.routine.days['2030-01-04'].fuel.length,1);
const late=reconcile(fresh,history,clone(history));
assert.ok(late.value);
const baseline=clone(fresh), local=clone(baseline), remote=clone(baseline);
local.routine.days['2030-01-06'].steps=200;
local.routine.days['2030-01-06'].stepsReadAt=30;
remote.workout.start='2030-01-01';
remote.workout.logs['2030-01-01']={checks:[true,true,true,true,true]};
const result=reconcile(local,remote,baseline);
assert.deepEqual(result.conflicts,[]);
assert.equal(result.value.workout.start,'2030-01-01');
assert.equal(result.value.routine.days['2030-01-06'].steps,200);
const manual=clone(fresh);manual.routine.days['2030-01-06'].composition.weightLb.source='Manual';
assert.ok(reconcile(manual,history,undefined).conflicts.length>0);
console.log('PASS: syntax, challenge and food recovery, newest automatic readings, concurrent updates, manual conflicts.');

// Google Health client accepts validated optional height and BMR when the backend supplies them.
for (const relative of ['../app.js','../web-test/app.js']) {
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');new vm.Script(js);
 const a=js.indexOf(' function mergeGoogleHealth('),b=js.indexOf(' function startProductionGoogleHealth()',a);
 const merge=new Function(js.slice(js.indexOf('function planExtraAssessment('),js.indexOf('function extraMessages('))+'\n'+js.slice(a,b)+';return mergeGoogleHealth')();
 const date='2030-01-06',days={[date]:{weightLb:190,weightTime:10,weightSource:'Health Connect',composition:{boneLb:{value:7,time:10,source:'Health Connect'}}}};
 const result=merge(days,{rows:[{date,weightLb:{value:186,time:20},heightM:{value:1.78,time:20},bmr:{value:1766,time:20},visceral:{value:9,time:20}}]},30,date);
 assert.equal(result.additional,2);assert.equal(result.weight,1);assert.equal(days[date].composition.weightLb.value,186);assert.equal(days[date].composition.boneLb.value,7);assert.equal(days[date].composition.visceral,undefined);
 merge(days,{rows:[{date,weightLb:{value:999,time:5},heightM:{value:100,time:25},bmr:{value:1,time:40}}]},30,date);
 assert.equal(days[date].composition.weightLb.value,186);assert.equal(days[date].composition.heightM.value,1.78);assert.equal(days[date].composition.bmr.value,1766);
 days[date].composition.bmr={value:1800,time:20,source:'Manual'};
 merge(days,{rows:[{date,bmr:{value:1750,time:25}}]},30,date);assert.equal(days[date].composition.bmr.value,1800);
}
console.log('PASS: optional height and BMR, preserve native measurements, reject stale/invalid data and retain manual records.');

for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');new vm.Script(js);
 const start=js.indexOf('function coachingNutrition('),end=js.indexOf('function renderWeightCoaching()',start);
 const coach=new Function(js.slice(js.indexOf('function planExtraAssessment('),js.indexOf('function extraMessages('))+'\n'+js.slice(start,end)+';return weightCoaching')();
 const days={'2030-01-05':{weight:185,fuel:[{type:'fuel'}],snacks:[{quantity:2,grams:12}],water:[{oz:32}],steps:4000,stepSource:'Health Connect'},'2030-01-06':{weight:186}};
 const get=(date,d)=>Number.isFinite(d.weight)?{value:d.weight}:null;
 const c=coach('2030-01-06',days,{}, {water:64,steps:8000},get);
 assert.match(c.short,/up 1.0 lb/);assert.match(c.detail,/glycogen/);assert.ok(!c.detail.includes('Today:'));assert.ok(!/may have contributed|possible|plausible/i.test(c.detail));assert.match(c.detail,/Yesterday you had extra carbohydrate or calorie intake from snacks/);assert.ok(!/water goal|step counts/.test(c.detail));assert.ok(!c.detail.includes('2030-01-05:'));assert.ok(c.detail.length<650);
 assert.match(coach('2030-01-07',days,{}, {},get).short,/up 1.0 lb/);assert.match(coach('2030-01-07',days,{}, {},get).detail,/Latest weigh-in/);
 const down=coach('2030-01-06',{...days,'2030-01-06':{weight:184}}, {},{},get);assert.match(down.short,/down 1.0 lb/);
}
console.log('PASS: weight-change coaching connects recorded behavior to established physiology without diagnosing the cause.');

const nativeA=clone(fresh),nativeB=clone(fresh),da=nativeA.routine.days['2030-01-06'],db=nativeB.routine.days['2030-01-06'];Object.assign(da,{weightLb:160,weightTime:20,weightSource:'Health Connect',bodyFatPct:20,bodyFatTime:20,bodyFatSource:'Health Connect'});Object.assign(db,{weightLb:161,weightTime:10,weightSource:'Health Connect',bodyFatPct:21,bodyFatTime:10,bodyFatSource:'Health Connect'});da.composition.boneLb={value:7,time:20,source:'Health Connect'};db.composition.waterLb={value:90,time:10,source:'Health Connect'};const combined=reconcile(nativeA,nativeB,undefined);assert.deepEqual(combined.conflicts,[]);assert.equal(combined.value.routine.days['2030-01-06'].weightLb,160);assert.equal(combined.value.routine.days['2030-01-06'].bodyFatPct,20);assert.equal(combined.value.routine.days['2030-01-06'].composition.boneLb.value,7);assert.equal(combined.value.routine.days['2030-01-06'].composition.waterLb.value,90);
console.log('PASS: native measurement reconciliation and sharing of additional composition records.');

for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');const a=js.indexOf('function coachingNutrition('),b=js.indexOf('function weightCoaching(',a);const h=new Function(js.slice(js.indexOf('function planExtraAssessment('),js.indexOf('function extraMessages('))+'\n'+js.slice(a,b)+';return {coachingNutrition,metabolicCoaching,coachingExercise}')();
 const d={fuel:Array.from({length:5},()=>({type:'fuel'})).concat({type:'lean'}),snacks:[{grams:20,calories:200,protein:5,quantity:2}]};const n=h.coachingNutrition(d);assert.equal(n.sum.grams,40);assert.equal(n.extra.calories,400);assert.equal(n.unknown.grams,6);assert.match(h.metabolicCoaching(d,[]).detail,/extra carbohydrate or calorie intake from snacks/);assert.ok(!h.metabolicCoaching(d,[]).detail.includes('40 g'));assert.match(h.metabolicCoaching({fuel:[{type:'fuel',name:'unknown'}]},[]).detail,/fat-burning outlook: still developing/i);assert.match(h.coachingExercise({checks:[true,true,true,true,true],checks2:[true,true,true,true,true]},[60,20,10,10,30],8000,8000,64,64).details,/Recent double sessions increase training load/);assert.ok(!h.metabolicCoaching({fuel:[{type:'fuel',grams:15,estimated:true}]},[]).detail.includes('15 g'));
}
console.log('PASS: portion-weighted recorded nutrition, missing data, and completed exercise.');

for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');const a=js.indexOf('function coachingNutrition('),b=js.indexOf('function weightCoaching(',a);const metabolic=new Function(js.slice(js.indexOf('function planExtraAssessment('),js.indexOf('function extraMessages('))+'\n'+js.slice(a,b)+';return metabolicCoaching')();const prior={fuel:Array.from({length:5},()=>({type:'fuel'})).concat({type:'lean'}),snacks:[{grams:40,quantity:1}]};const current={fuel:[{type:'fuel'}]};const c=metabolic(current,[prior]);assert.match(c.detail,/Yesterday you had extra carbohydrate or calorie intake from snacks/);assert.ok(!c.detail.includes('40 g'));assert.match(c.detail,/suppress ketone production/);assert.match(c.detail,/outlook: less favorable/);assert.ok(!c.detail.includes('do not skip meals'));assert.ok(!/you are in ketosis|you are out of ketosis/i.test(c.detail));assert.ok(!js.includes("metabolic.detail+' '+(advice.meal"));
}
console.log('PASS: metabolic coaching uses prior-day nutrition history without reporting unmeasured ketosis.');

for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');const a=js.indexOf('function renderDashboardCoaching('),z=js.indexOf('function renderNutritionMeter(',a),s=js.slice(a,z);assert.ok(s.includes("setCoachingDetail('coachMetabolicDetail',metabolic.detail"));assert.ok(!s.includes("setCoachingDetail('coachFuelDetail',metabolic"));assert.ok(s.includes("coachingLine('coachFuel',compactFuelAdvice"));
}
console.log('PASS: ketosis outlook is separate from fueling coaching.');

for(const prefix of ['../','../web-test/']){
 const html=readFileSync(new URL(prefix+'index.html',import.meta.url),'utf8');
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const css=readFileSync(new URL(prefix+'styles.css',import.meta.url),'utf8');
 assert.ok(!html.includes('coachOverallDetail')&&!js.includes('coachOverallDetail'));
 assert.ok(css.includes('#coaching:has(#coachDetails:not([hidden])) #coachingLines{display:none}'));
 assert.ok(!js.includes('Ketosis is unconfirmed without ketone testing')); assert.ok(!js.includes('mild ketosis possible'));
 assert.ok(!js.includes('A daily change is not necessarily fat change')); assert.ok(!js.includes('may have contributed'));
 assert.ok(!js.includes('Steps and repetitions cannot establish actual intensity or total exercise time')); assert.ok(!js.includes('min active work (estimated)'));
 assert.ok(js.includes("workoutDetail.textContent+' '+info.details"));
}
console.log('PASS: compact and expanded coaching are separate; detailed guidance without repetitive disclaimers.');

for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');const a=js.indexOf('function coachingNutrition('),b=js.indexOf('function renderWeightCoaching()',a);const h=new Function(js.slice(js.indexOf('function planExtraAssessment('),js.indexOf('function extraMessages('))+'\n'+js.slice(a,b)+';return {weightCoaching,metabolicCoaching,coachingExercise}')();
 const days={};for(let i=1;i<=14;i++){days['2030-01-'+String(i).padStart(2,'0')]={weight:i<=7?185:183,composition:{bodyFatPct:{value:i<=7?30:29},fatFreeLb:{value:i<=7?130:128}}};}
 const result=h.weightCoaching('2030-01-14',days,{}, {water:64,steps:8000},(date,d)=>({value:d.weight}),(date,d)=>d.composition);
 assert.match(result.detail,/weekly weight trend is still moving down/);assert.match(result.detail,/fat-free weight is also down/);
 const day={fuel:Array.from({length:5},()=>({type:'fuel'})).concat({type:'lean'})};assert.match(h.metabolicCoaching({},[day,day]).detail,/outlook: favorable/);
 const double={checks:[true,true,true,true,true],checks2:[true,true,true,true,true]};assert.match(h.coachingExercise({},[],null,8000,0,64,[double]).details,/Prioritize recovery/);
}
console.log('PASS: coaching uses weekly trends, prior fueling patterns, and recent recovery needs.');

for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');const p=js.indexOf('function planExtraAssessment('),q=js.indexOf('function extraMessages('),a=js.indexOf('function coachingNutrition('),b=js.indexOf('function renderWeightCoaching()',a);const h=new Function(js.slice(p,q)+'\n'+js.slice(a,b)+';return {weightCoaching,metabolicCoaching,coachingExtraBehavior}')();
 const prior={snacks:[{name:'Cheese',quantity:2,grams:1},{name:'Mentos gum',quantity:6,grams:2}]};
 assert.equal(h.coachingExtraBehavior(prior),'extra carbohydrate or calorie intake from snacks');assert.equal(h.coachingExtraBehavior({snacks:[{name:'Gum',quantity:3}]}),'');
 const d={'2030-01-05':{...prior,weight:185},'2030-01-06':{weight:186}};const c=h.weightCoaching('2030-01-06',d,{}, {water:64,steps:8000},(date,x)=>({value:x.weight}));assert.match(c.detail,/Yesterday you had extra carbohydrate or calorie intake from snacks/);assert.ok(!/\d+ g\b/.test(c.detail));
 const metabolic=h.metabolicCoaching({},[prior]);assert.match(metabolic.detail,/Yesterday you had extra carbohydrate or calorie intake from snacks/);assert.ok(!/\d+ g\b/.test(metabolic.detail));
}
console.log('PASS: coaching names actual excess behaviors, not redundant nutrient totals.');

for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');const p=js.indexOf('function planExtraAssessment('),q=js.indexOf('function extraMessages('),a=js.indexOf('function coachingNutrition('),b=js.indexOf('function renderWeightCoaching()',a);const h=new Function(js.slice(p,q)+'\n'+js.slice(a,b)+';return {metabolicCoaching,weightCoaching,coachingExercise}')();
 const clean={fuel:Array.from({length:5},()=>({type:'fuel'})).concat({type:'lean'})};const extra={...clean,snacks:[{name:'Gum',quantity:12,grams:2}]};
 assert.match(h.metabolicCoaching({},[extra,clean,clean]).detail,/less favorable/);assert.match(h.metabolicCoaching({},[clean,extra,clean]).detail,/rebuilding/);assert.match(h.metabolicCoaching({},[clean,clean,extra]).detail,/favorable/);assert.equal(h.metabolicCoaching({},[]).detail,'');
 assert.ok(!h.coachingExercise({},[],0,8000,0,64,[{checks:[true,true,true,true,true]},{checks:[true,true,true,true,true]}]).details.includes('consistent with your workouts'));
 assert.ok(js.includes('metabolicCoaching(d,[1,2,3].map'));
}
console.log('PASS: recent chronological metabolic outlook and section-specific coaching.');

for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');const a=js.indexOf('function compositionDay('),b=js.indexOf('// Reference colors',a);const fn=new Function('profileHeight','profileAge','routine','estimateRestingEnergy',js.slice(a,b)+';return compositionDay')(()=>1.8,()=>53,{profile:{sex:'male'}},()=>null);
 const t=1700000000000;const r=fn('2030-01-01',{composition:{weightLb:{value:200,time:t,source:'Health Connect'},bodyFatPct:{value:25,time:t,source:'Health Connect'},waterLb:{value:100,time:t,source:'Health Connect'}}});
 assert.equal(r.fatMassLb.value,50);assert.equal(r.fatFreeLb.value,150);assert.ok(Math.abs(r.ffmi.value-150*.45359237/(1.8*1.8))<1e-8);assert.equal(r.waterPct.value,50);
 const w=fn('2030-01-01',{composition:{weightLb:{value:200,time:t},waterPct:{value:55,time:t}}});assert.ok(Math.abs(w.waterLb.value-110)<1e-8);assert.equal(w.fatMassLb,undefined);
 const unpaired=fn('2030-01-01',{composition:{weightLb:{value:200,time:t},bodyFatPct:{value:25,time:t+3600000}}});assert.equal(unpaired.fatMassLb,undefined);
 const html=readFileSync(new URL(relative.replace('app.js','index.html'),import.meta.url),'utf8');const expanded=html.slice(html.indexOf('id="compositionExtra"'),html.indexOf('Recent body composition history'));
 for(const id of ['fatMassLb','ffmi','waterLb','waterPct','boneLb','bmr'])assert.ok(expanded.includes('id="metric_'+id+'"'));
 assert.ok(!expanded.includes('id="metric_height'));
}
console.log('PASS: derived fat mass, FFMI, water mass, paired measurements and expanded metric placement.');

for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');new vm.Script(js);
 const a=js.indexOf('function dailySourceAverages('),b=js.indexOf('// Optional local personal profile.',a);const average=new Function(js.slice(a,b)+';return dailySourceAverages')();
 const date='2030-01-06';const rows=[{date,percent:23.6,time:3,origin:'fitindex'},{date,percent:29,time:2,origin:'renpho'},{date,percent:29,time:1,origin:'renpho'}];
 const r=average(rows,'percent',0,100);assert.equal(r.length,1);assert.equal(r[0].percent,26.3);assert.equal(r[0].sourceCount,2);assert.equal(r[0].time,3);
 assert.equal(average([{...rows[0],percent:22,time:1},...rows],'percent',0,100)[0].percent,26.3);
 assert.equal(average(rows.map(({origin,...row})=>row),'percent',0,100)[0].percent,23.6);
 assert.equal(average([{date,weightLb:180,time:3,origin:'a'},{date,weightLb:182,time:2,origin:'b'},{date:'2030-01-05',weightLb:184,time:1,origin:'a'}],'weightLb',1,1500).length,2);
}
console.log('PASS: daily measurements average the latest valid reading per source and preserve legacy bridge compatibility.');

for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');
 const a=js.indexOf('function snackTimingWindows('),z=js.indexOf('function nextFuel(',a);
 const helpers=new Function(js.slice(a,z)+';return {snackTimingWindows,snackAdjustedTarget,snackTimingAssessment}')();
 const p=js.indexOf('function planExtraAssessment('),q=js.indexOf('function extraMessages(',p);
 const assess=new Function(js.slice(p,q)+';return planExtraAssessment')();
 const M=60000,first={time:0},cheese={time:120*M,calories:85,protein:6,grams:1},jerky={time:120*M,calories:70,protein:10,grams:3};
 const base=150*M,snacks=[cheese,jerky];
 assert.equal(helpers.snackAdjustedTarget(base,[first],snacks).target,270*M);
 assert.equal(helpers.snackAdjustedTarget(base,[first],[{time:120*M,grams:1}]).target,base);
 assert.equal(helpers.snackTimingAssessment([first,{time:150*M}],snacks,()=>base).debt,90);
 const spaced=helpers.snackTimingAssessment([first,{time:270*M}],snacks,()=>base);
 assert.equal(spaced.debt,0);assert.deepEqual(spaced.effectiveGaps,[180]);
 const once=assess({snacks:[{name:'Almonds',grams:22,calories:700,quantity:1}],condiments:[]});
 const split=assess({snacks:Array.from({length:10},()=>({name:'Almonds',grams:2.2,calories:70,quantity:1})),condiments:[]});
 assert.ok(Math.abs(once.load-split.load)<1e-8);
 assert.equal(assess({snacks:[{name:'Unknown',quantity:100}],condiments:[]}).load,0);
}
console.log('PASS: snack timing adjusts reminders and rewards spacing; daily intake is invariant to logging frequency.');

for(const prefix of ['../','../web-test/']){
 const html=readFileSync(new URL(prefix+'index.html',import.meta.url),'utf8');
 const header=html.match(/<header>[\s\S]*?<\/header>/)?.[0]||'';
 const settings=html.match(/<h2 id="settingsTitle"[^>]*>[\s\S]*?<\/h2>/)?.[0]||'';
 assert.match(header,/id="settingsVersion">\d+\.\d+\.\d+\.w<\/span>/);
 assert.doesNotMatch(settings,/settingsVersion|Version/);
 assert.equal((html.match(/id="settingsVersion"/g)||[]).length,1);
}
console.log('PASS: running version in dashboard header, not Settings.');

for(const prefix of ['../','../web-test/']){
 const html=readFileSync(new URL(prefix+'index.html',import.meta.url),'utf8');
 assert.match(html,/id="checkUpdate"[\s\S]*?<\/div><details><summary>Personal profile<\/summary>/);
 assert.doesNotMatch(html,/nutritionTrackingGuide|nutritionTrackingTitle|How nutrition tracking works/);
 const about=html.slice(html.indexOf('<summary>About &amp; backups</summary>'),html.indexOf('id="settingsBackupGroup"'));
 assert.match(about,/Fuel Forward is an independent habit-tracking app/);
 assert.match(about,/Metabolic outlook is an estimate/);
 assert.doesNotMatch(about,/optavia|trilivy|5 &amp; 1|4 &amp; 2/i);
 assert.match(about,/Android home-screen widgets/);
}
console.log('PASS: simple independent app explanation in About, with no guide above Settings options.');

for(const prefix of ['../','../web-test/']){
 const html=readFileSync(new URL(prefix+'index.html',import.meta.url),'utf8');
 const css=readFileSync(new URL(prefix+'styles.css',import.meta.url),'utf8');
 const section=html.slice(html.indexOf('<dialog id="settings"'),html.indexOf('</dialog>',html.indexOf('<dialog id="settings"')));
 assert.match(section,/class="row settings-header"/);
 assert.match(section,/<summary>Daily goals<\/summary>/);
 assert.match(section,/class="settings-goal"><label>Daily steps<input[^>]*id="stepGoal"[^>]*><\/label><button id="stepGoalSave"/);
 assert.match(section,/class="settings-goal"><label>Daily water \(oz\)<input[^>]*id="waterGoal"[^>]*><\/label><button id="waterGoalSave"/);
 assert.doesNotMatch(section,/<summary>(?:Advanced health settings|Body metric ranges)<\/summary>/);
 assert.match(section,/<summary>Health &amp; Body Data<\/summary>/);
 assert.ok(!section.includes('Adapted from the supplied Step It Up'));
 assert.ok(!section.includes('Height syncs when available;'));
 assert.ok(css.includes('#settings details>summary::after'));
 for(const id of ['profileSex','profileYear','profileMonth','profileDay','profileFeet','profileInches','compositionHeightSave','healthConnect','healthRefresh','backup','restoreInput','settingsBackupGroup','scaleImport'])assert.equal((section.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
}
console.log('PASS: simplified settings, preserved automatic health and backup controls.');

for(const prefix of ['../','../web-test/']){
 const html=readFileSync(new URL(prefix+'index.html',import.meta.url),'utf8');
 const css=readFileSync(new URL(prefix+'styles.css',import.meta.url),'utf8');
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 assert.match(html,/<div id="nutritionExtra" hidden><div id="foodHistoryDetails"><div id="historyControls" class="history-controls">/);
 assert.ok(!html.includes('<summary>Food history</summary>'));
 assert.ok(html.indexOf('id="fuelList"')<html.indexOf('id="waterHistoryOpen"'));
 assert.match(html,/<div id="waterHistoryDetails" hidden><div class="history-controls">/);
 assert.ok(css.includes('align-items:end;gap:8px;margin:12px 0 0'));
 assert.ok(css.includes('#fueling .history-controls input[type=date]')&&css.includes('#fueling .history-controls button'));
 assert.ok(js.includes('panel.append(breakdown)'));
}
console.log('PASS: directly visible food history above water, shared aligned date controls.');

for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');
 const a=js.indexOf('function coachingNutrition('),b=js.indexOf('function renderWeightCoaching()',a);
 const coach=new Function(js.slice(js.indexOf('function planExtraAssessment('),js.indexOf('function extraMessages('))+'\n'+js.slice(a,b)+';return weightCoaching')();
 const read=(date,d)=>Number.isFinite(d.weight)?{value:d.weight}:null;
 const weekly={'2030-01-01':{weight:190},'2030-01-08':{weight:188},'2030-01-15':{weight:187},'2030-01-18':{}};
 const result=coach('2030-01-18',weekly,{}, {},read);
 assert.match(result.short,/down 1.0 lb/);
 assert.match(result.detail,/Latest weigh-in/);
 assert.match(result.detail,/previous week/);
 assert.match(result.detail,/7 days apart/);
 assert.match(result.detail,/trending down/);
 assert.ok(!/awaiting|each day|today’s reading|missed/i.test(result.short+' '+result.detail));
 assert.equal(coach('2030-01-18',{}, {}, {},read).short,'');
 assert.match(coach('2030-01-18',{'2030-01-08':{weight:188}}, {}, {},read).detail,/preferred frequency/);
}
console.log('PASS: weekly and irregular weight readings remain useful on days without a new weigh-in.');

for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');
 const a=js.indexOf('function mealCounts('),b=js.indexOf('function mealName(',a);
 const helpers=new Function(js.slice(a,b)+';return {optionalLongDayFueling,eligibleLongDayFuelings}')();
 const start=Date.UTC(2030,0,6,6,30),gap=150*60000;
 const meals=Array.from({length:6},(_,i)=>({type:i===4?'lean':'fuel',time:start+i*gap}));
 assert.equal(helpers.optionalLongDayFueling(meals),true);
 assert.equal(helpers.eligibleLongDayFuelings(meals),0);
 assert.equal(helpers.eligibleLongDayFuelings([...meals,{type:'fuel',time:start+6*gap}]),1);
 assert.equal(helpers.eligibleLongDayFuelings([...meals,{type:'fuel',time:start+5*gap+60*60000}]),0);
 assert.equal(helpers.eligibleLongDayFuelings([...meals,{type:'fuel',time:start+6*gap,quantity:2}]),1);
 assert.equal(helpers.optionalLongDayFueling(meals.slice(0,5)),false);
 assert.ok(js.includes("due===null||optionalLongDayFueling(ordered)?0:"));
 assert.ok(js.includes("if(optionalLongDayFueling(logs))return logs.at(-1).time+150*60000"));
}
console.log('PASS: completed 5&1 permits well-spaced optional fuelings without an assumed bedtime.');

for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');
 const a=js.indexOf('function mealCounts('),b=js.indexOf('function mealName(',a),c=js.indexOf('function homeWidgetSnapshot('),d=js.indexOf('function publishHomeWidget(',c);
 const snapshot=new Function(js.slice(a,b)+'\n'+js.slice(c,d)+';return homeWidgetSnapshot')();
 const meals=Array.from({length:5},()=>({type:'fuel'})).concat({type:'lean'});
 const x=snapshot({fuel:meals},{steps:800,stepSource:'Health Connect',water:[{oz:12},{oz:8}]},12345,1000,8000,64,'2030-01-06');
 assert.equal(x.optional,true);assert.equal(x.fuel,5);assert.equal(x.lean,1);assert.equal(x.steps,800);assert.equal(x.water,20);assert.equal(x.target,12345);
 assert.equal(snapshot({fuel:[]},{steps:1,water:[]},null,1000,8000,64,'2030-01-06').steps,-1);
 assert.equal(snapshot({fuel:[]},{water:[]},null,1000,8000,64,'2030-01-06').target,0);
 assert.ok(!('fuelHistory' in x));
}
console.log('PASS: home widget snapshots reflect today’s data and optional fueling without modifying logs.');

for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');
 const a=js.indexOf('window.fuelForwardWidgetQuickLog=function(kind){'),b=js.indexOf('\n};',a)+3;
 assert.ok(a>=0&&b>a);
 const calls=[],win={ThriveHealth:{}};
 new Function('window','recordMeal','addWater',js.slice(a,b))(win,k=>{calls.push(k);return true},n=>calls.push(n));
 assert.equal(win.fuelForwardWidgetQuickLog('fuel'),true);
 assert.equal(win.fuelForwardWidgetQuickLog('water8'),true);
 assert.equal(win.fuelForwardWidgetQuickLog('unknown'),false);
 assert.deepEqual(calls,['fuel',8]);
 win.ThriveHealth=null;
 assert.equal(win.fuelForwardWidgetQuickLog('fuel'),false);
 assert.deepEqual(calls,['fuel',8]);
}
console.log('PASS: widget quick actions share the original food and water log paths.');

for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');
 const a=js.indexOf('window.fuelForwardWidgetQuickLog=function(kind){'),b=js.indexOf('\n};',a)+3;
 const calls=[],win={ThriveHealth:{}};
 new Function('window','recordMeal','addWater','openExtra','openFoodScanner',js.slice(a,b))(win,k=>{calls.push(k);return true},n=>calls.push(n),k=>calls.push(k),()=>calls.push('scan'));
 for(const kind of ['lean','water12','water20','water40','snack','condiment','scan'])assert.equal(win.fuelForwardWidgetQuickLog(kind),true);
 assert.deepEqual(calls,['lean',12,20,40,'snack','condiment','scan']);
 assert.equal(win.fuelForwardWidgetQuickLog('water99'),false);
 assert.ok(js.includes('function widgetDashboardFields('));
}
console.log('PASS: dashboard widgets use existing meal, water and food input paths.');

for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');
 const a=js.indexOf('function overallDayState('),b=js.indexOf('let overallFuelState=',a);
 const make=new Function('workoutChecks',js.slice(a,b)+';return {overallDayState,overallPaceLoss,overallWorkoutLoss};');
 const {overallDayState:s,overallPaceLoss:p,overallWorkoutLoss:w}=make(e=>[0,1,2,3,4].map(i=>!!e?.checks?.[i]));
 assert.equal(s(0,0,0,1,100).score,95);
 assert.equal(s(0,0,0,1,100).state,'green');
 assert.equal(s(1,0,0,0,100).state,'red');
 assert.equal(s(0,0,0,null,100).score,100);
 assert.equal(s(0,null,null,1,100).state,'green');
 assert.equal(s(null,null,null,null,0).state,'neutral');
 assert.equal(p(null,8000,100),null);
 assert.equal(p(0,0,100),null);
 assert.equal(p(0,8000,10),0);
 assert.equal(p(4000,8000,50),0);
 assert.equal(w({rest:true},true,100),null);
 assert.equal(w({checks:[true,true,false,false,false]},true,100),.6);
 assert.equal(w({},true,60),0);
 const example=s(.25,p(52,64,100),p(4852,8000,100),1,100);
 assert.equal(example.state,'yellow');
 assert.ok(example.score>=65&&example.score<=85);
 assert.ok(s(.25,p(64,64,100),p(8000,8000,100),0,100).score>example.score);
 assert.ok(s(.3,0,0,0,100).severity>s(.2,0,0,0,100).severity);
}
console.log('PASS: proportional daily coaching, screenshot scenario, late recovery, and minimal workout weighting.');

for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');
 const a=js.indexOf('function adaptiveMedian('),b=js.indexOf('function dailySchedule(',a);
 const iso=d=>d.toISOString().slice(0,10),parse=d=>new Date(d+'T00:00:00Z'),add=(d,n)=>new Date(d.getTime()+n*86400000);
 const {adaptiveSchedule,adaptivePosition,adaptiveExpected}=new Function('iso','parse','add','zoneParts','phoneZone',js.slice(a,b)+';return {adaptiveSchedule,adaptivePosition,adaptiveExpected}')(iso,parse,add,t=>{const d=new Date(t);return {h:d.getUTCHours(),m:d.getUTCMinutes()}},()=> 'UTC');
 const days={},samples={},day='2030-01-20',schedule={wake:300,bed:1320};
 for(let i=1;i<=7;i++){const date=iso(add(parse(day),-i)),time=m=>parse(date).getTime()+m*60000;days[date]={water:[{time:time(540),oz:16},{time:time(900),oz:16},{time:time(1260),oz:32}],fuel:[],steps:8000};samples[date]={360:0,600:1000,900:2000,1260:8000}}
 assert.equal(adaptivePosition(schedule,300),0);
 assert.equal(adaptivePosition(schedule,1320),100);
 assert.equal(adaptiveSchedule(days,day,schedule).wake,300);
 assert.equal(adaptiveSchedule(days,day,schedule).firstFuel,360);
 const learnedDays=Object.fromEntries(Object.keys(days).map(date=>[date,{fuel:[405,555,705,855,1005].map(m=>({time:parse(date).getTime()+m*60000}))}]));
 assert.equal(adaptiveSchedule(learnedDays,day,schedule).firstFuel,360);
 assert.equal(adaptiveSchedule(learnedDays,day,null).firstFuel,405);
 assert.ok(adaptiveExpected(days,day,'water',1020,schedule,64)<adaptivePosition(schedule,1020));
 assert.ok(adaptiveExpected(days,day,'steps',900,schedule,8000,samples)<adaptivePosition(schedule,900));
 assert.equal(adaptiveExpected(days,day,'water',1320,schedule,64),100);
 assert.equal(adaptiveExpected({},day,'water',1020,schedule,64),adaptivePosition(schedule,1020));
 for(const d of Object.values(days))d.water[2].oz=1;
 assert.equal(adaptiveExpected(days,day,'water',1020,schedule,64),adaptivePosition(schedule,1020));
}
console.log('PASS: adaptive pacing learns successful timing, preserves goals, and falls back with insufficient data.');

// Label scanner OCR layouts: split units, percentages without spaces, duplicated lines, ambiguous columns.
{
  const scannerSrc = (await import("node:fs")).readFileSync(new URL("../app.js", import.meta.url), "utf8");
  const start = scannerSrc.indexOf("function normalizeNutritionRows(");
  const end = scannerSrc.indexOf("function productNameCandidates(", start);
  const parse = new Function(scannerSrc.slice(start, end) + "\nreturn parseNutritionLabel;")();
  const input = "Serving size 1 bar (40g)\nCalories\n150\nTotal Fat 5g15%\nTotal Carbs 13g5%\nDietary Fiber 3 g (11%)\nTotal Sugars <1g\nProtein 10\ng";
  const result = parse(input);
  const expected = {"calories":150,"fat":5,"grams":13,"fiber":3,"sugar":"<1","protein":10};
  for(const [key,value] of Object.entries(expected)) if(result[key]!==value) throw new Error("Label OCR regression: "+key);
  if(!parse("Per serving\nPer container\nTotal Fat 5g 10g").ambiguous) throw new Error("Ambiguous label accepted");
  if(parse("Total Carbohydrate 5g 15g\nAdded Sugars 1g").grams!==undefined) throw new Error("Conflicting carbohydrate amounts accepted");
  console.log("PASS: nutrition label OCR layouts");
}

for(const relative of ['../app.js','../web-test/app.js']){
 const src=readFileSync(new URL(relative,import.meta.url),'utf8');
 const parse=new Function(src.slice(src.indexOf('function normalizeNutritionRows('),src.indexOf('function productNameCandidates('))+';return parseNutritionLabel')();
 const syrup=parse("Nutrition Facts\nAbout 24 servings\nper container\nServing size\n2 tbsp (30 mL)\nCalories\nper serving\n10\nAmount/serving\nTotal Fat 0g 0%\nSodium 50mg 2%\nTotal Carb. 3g 1%\nSugar Alcohol 2g\nProtein 0g\nNot a significant source of sat. fat, trans\nfat, cholest., fiber, total sugars, added\nsugars, vit. D, calcium, iron, and potas.\nIngredients: water, sorbitol");
 assert.equal(syrup.grams,3);assert.equal(syrup.calories,10);assert.equal(syrup.serving,'2 tbsp (30 mL)');assert.equal(syrup.sugarAlcohol,2);assert.equal(syrup.fat,0);assert.equal(syrup.protein,0);assert.equal(syrup.states.protein,'reported');assert.equal(syrup.states.fiber,'notSignificant');assert.equal(syrup.states.sugar,'notSignificant');assert.equal(syrup.fiber,undefined);
 assert.equal(parse('Protein ?g').states.protein,'unreadable');assert.equal(parse('Protein ?g').states.fiber,'unknown');assert.equal(parse('Nutrition Facts\nServing size 1 bar\nCalories 10\nTotal Carb. 3g\nProtein 0g\nTotal Fat 0g\nIngredients: water').states.fiber,'notListed');
}
console.log('PASS: syrup compact label, zero vs absent vs unreadable, and sugar alcohol');

for(const relative of ['../app.js','../web-test/app.js']){
 const src=readFileSync(new URL(relative,import.meta.url),'utf8');
 const start=src.indexOf('function applyLabelValues('),end=src.indexOf('async function lookupFoodBarcode(',start);
 const fields=['calories','grams','fiber','sugar','protein','fat','sugarAlcohol'];const els={};const $=id=>els[id]??=( {value:'',dataset:{},textContent:''} );
 const meta={barcode:'074683005546',source:'Open Food Facts (review package)'};const set=(k,v,state)=>{const el=$('scan_'+k);el.value=v??'';el.dataset.nutrientStatus=state};
 const fill=food=>{meta.source=food.source; $('scanServing').value=food.serving;for(const k of fields)set(k,food[k], 'database');};
 let clearedTypical=0;
 const api=new Function('
 $('scanServing').value='30 g';set('grams',1,'database');set('fiber',0,'database');
 api.applyLabelValues({serving:'2 tbsp (30 mL)',grams:3,states:{grams:'reported',fiber:'notSignificant',protein:'unreadable'}});
 assert.equal(clearedTypical,1);assert.equal($('scan_grams').value,3);assert.equal($('scan_fiber').value,'');assert.equal($('scan_fiber').dataset.nutrientStatus,'notSignificant');assert.equal($('scan_protein').dataset.nutrientStatus,'unreadable');
 set('grams',4,'manual');api.lookupResult({source:'Open Food Facts',serving:'30 g',grams:1,fiber:0},meta.barcode);
 assert.equal($('scan_grams').value,4);assert.equal($('scan_grams').dataset.nutrientStatus,'manual');assert.equal($('scan_fiber').value,'');assert.equal($('scanServing').value,'2 tbsp (30 mL)');
 api.applyLabelValues({states:{}});assert.equal($('scan_grams').value,'');assert.equal($('scan_grams').dataset.nutrientStatus,'unknown');
}
console.log('PASS: label and manual values survive barcode lookup; failed label does not retain database nutrients');

for(const relative of ['../app.js','../web-test/app.js']){
 const src=readFileSync(new URL(relative,import.meta.url),'utf8');
 const slice=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
 const minute=60000,day='2030-01-06',at=(_,m)=>m*minute;
 const counts=logs=>({fuel:logs.filter(x=>x.type==='fuel').length,lean:logs.filter(x=>x.type==='lean').length});
 const complete=logs=>{const c=counts(logs);return c.fuel>=5&&c.lean>=1||c.fuel>=4&&c.lean>=2};
 const optional=logs=>{const c=counts(logs);return c.fuel>=5&&c.lean===1};
 const next=(day,logs)=>complete(logs)&&!optional(logs)?null:logs.length?logs.at(-1).time+150*minute:at(day,360);
 const extras=()=>({gumPieces:0,solidSnacks:0,snackUnits:0,condimentUnits:0,snackLoad:0,condimentLoad:0,load:0,over:[]});
 const args={dayTime:at,dailyPosition:(_,now)=>Math.max(0,Math.min(100,100*(now/minute-300)/1020)),preferredForDay:()=>[360,510,660,810,960,1110],activeFoodDate:()=>day,mealCounts:counts,extraStats:()=>({snack:0,condiment:0,carb:0}),eligibleLongDayFuelings:()=>0,planExtraAssessment:extras,plannedMealsComplete:complete,optionalLongDayFueling:optional,nextFuel:next,baseNextFuel:next,snackTimingAssessment:logs=>({effectiveGaps:logs.slice(1).map((x,i)=>(x.time-logs[i].time)/minute),debt:0}),snackAdjustedTarget:t=>({shifted:false,target:t}),num:String,timeLabel:()=> '12:00 PM'};
 const api=new Function(...Object.keys(args),slice('function projectMealPace(','function nutritionBarVisual(')+slice('function nutritionMealCoaching(','function nutritionCoachingSummary(')+slice('function compactFuelAdvice(','function compactWaterAdvice(')+';return {nutritionMeterState,nutritionMealCoaching,compactFuelAdvice} ')(...Object.values(args));
 const assess=(fuel,m)=>{const d={fuel,snacks:[],condiments:[]},now=at(day,m),state=api.nutritionMeterState(d,{},true,day,now);const message=api.nutritionMealCoaching(state,{},false,d,day,now);return {state,message,compact:api.compactFuelAdvice(state,{},message)}};
 const before=assess([],570);assert.equal(before.state.state,'green');assert.equal(before.state.severity,0);assert.equal(before.compact,'Fueling: ready to start.');
 const first={time:at(day,570),type:'fuel'};
 const lateStart=assess([first],597);assert.equal(lateStart.state.state,'green');assert.equal(lateStart.state.severity,0);assert.equal(lateStart.compact,'Fueling: on track.');assert.doesNotMatch(lateStart.message,/4 & 2|irregular/i);
 const delayed=assess([first],780);assert.equal(delayed.state.state,'yellow');assert.match(delayed.state.reasons.join(' '),/Behind fueling schedule|More than 3 hours/);assert.doesNotMatch(delayed.message,/4 & 2/);
 const regular=assess([first,{time:at(day,720),type:'fuel'}],750);assert.equal(regular.state.state,'green');
 const lateEvening=assess([{time:at(day,1140),type:'fuel'}],1150);assert.equal(lateEvening.state.state,'green');
}
console.log('PASS: first meal anchors fueling, late starts are neutral, real meal gaps warn, no premature 4 & 2 suggestion.');

for(const relative of ['../app.js','../web-test/app.js']){
 const src=readFileSync(new URL(relative,import.meta.url),'utf8');
 const slice=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
 const minute=60000,day='2030-01-06',at=(_,m)=>m*minute;
 const counts=logs=>({fuel:logs.filter(x=>x.type==='fuel').length,lean:logs.filter(x=>x.type==='lean').length});
 const complete=logs=>{const c=counts(logs);return c.fuel>=5&&c.lean>=1||c.fuel>=4&&c.lean>=2};
 const next=(day,logs)=>logs.length?logs.at(-1).time+150*minute:at(day,360);
 const args={dayTime:at,dailyPosition:(_,now)=>Math.max(0,Math.min(100,100*(now/minute-300)/1020)),preferredForDay:()=>[360,510,660,810,960,1110],activeFoodDate:()=>day,mealCounts:counts,extraStats:d=>({snack:d.snacks.length,condiment:d.condiments.length,carb:d.snacks.reduce((sum,x)=>sum+x.grams,0)}),eligibleLongDayFuelings:()=>0,plannedMealsComplete:complete,optionalLongDayFueling:()=>false,nextFuel:next,baseNextFuel:next,snackTimingAssessment:logs=>({effectiveGaps:logs.slice(1).map((x,i)=>(x.time-logs[i].time)/minute),debt:0}),snackAdjustedTarget:t=>({shifted:false,target:t}),num:String};
 const api=new Function(...Object.keys(args),slice('function planExtraAssessment(','function extraMessages(')+slice('function projectMealPace(','function nutritionBarVisual(')+slice('function futureMealTarget(','function renderFoodHistory(')+';return {nutritionMeterState,futureMealTarget}')(...Object.values(args));
 const syrup={time:at(day,555),grams:3,calories:10,protein:0,fat:0};
 const meal=m=>({type:'fuel',time:at(day,m)});
 const assess=(fuel,now,snacks=[syrup])=>api.nutritionMeterState({fuel,snacks,condiments:[]},{},true,day,at(day,now));
 assert.equal(assess([],555).severity,0);
 assert.equal(assess([meal(556)],557).severity,0);
 const score=assess([meal(556),meal(750),meal(898)],907);
 assert.equal(score.state,'green');assert.ok(score.severity<.05);
 assert.equal(assess([meal(556)],570,[{...syrup,grams:60}]).state,'red');
 assert.deepEqual([0,1,2].map(i=>api.futureMealTarget(at(day,1050),i)/minute),[1050,1200,1350]);
 assert.ok(src.includes('futureMealTarget(target,j-n)'));
}
console.log('PASS: small optional snack stays green, real excess remains red, recovered spacing and future meal rows follow the next target.');



// Calendar labels track adaptive workout stages, not elapsed dates; a restart is offered only after seven consecutive missed days.
for (const relative of ['../app.js','../web-test/app.js']) {
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');
 const start=js.indexOf('function workoutPlan('),end=js.indexOf('function renderRestartChoice(',start);
 const helpers=new Function(`const parse=s=>new Date(s+'T12:00:00Z');const iso=d=>d.toISOString().slice(0,10);const add=(d,n)=>new Date(+d+n*86400000);const diff=(a,b)=>Math.round((a-b)/86400000);const workoutComplete=e=>[0,1,2,3,4].every(j=>e?.checks?.[j]||e?.checks2?.[j]);const workoutBonus=()=>0;${js.slice(start,end)};return {workoutPlan,challengeDayNumber,restartLapse}`)();
 const {workoutPlan,challengeDayNumber,restartLapse}=helpers;
 const done={checks:[true,true,true,true,true]}, startDate='2030-01-01';
 const logs={'2030-01-01':done,'2030-01-02':done,'2030-01-03':{rest:true}};
 let rows=workoutPlan(logs,startDate,'2030-01-04',30);
 assert.equal(challengeDayNumber(rows[3]),3);
 assert.equal(restartLapse(rows,3),null);
 rows=workoutPlan(logs,startDate,'2030-01-10',30);
 assert.equal(restartLapse(rows,9),null);
 rows=workoutPlan(logs,startDate,'2030-01-11',30);
 assert.equal(restartLapse(rows,10),3);
 assert.equal(challengeDayNumber(rows[10]),1);
 assert.equal(restartLapse(workoutPlan({...logs,'2030-01-08':{rest:true}},startDate,'2030-01-11',30),10),null);
 assert.equal(restartLapse(workoutPlan({...logs,'2030-01-11':done},startDate,'2030-01-11',30),10),null);
 assert.ok(js.includes('b.innerHTML=`${challengeDayNumber(rows[i])}<small>'));
}
console.log('PASS: calendar progression labels and seven-day restart threshold.');

// Missed calendar days repeat or reduce difficulty; successful return resumes progression.
for(const relative of ['../app.js','../web-test/app.js']){
 const src=readFileSync(new URL(relative,import.meta.url),'utf8');
 const slice=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
 const api=new Function("const parse=s=>new Date(s+'T12:00:00Z');const iso=d=>d.toISOString().slice(0,10);const add=(d,n)=>new Date(+d+n*86400000);const diff=(a,b)=>Math.round((a-b)/86400000);const workoutComplete=e=>[0,1,2,3,4].every(j=>e?.checks?.[j]||e?.checks2?.[j]);const workoutBonus=()=>0;"+slice('function workoutPlan(','function restartLapse(')+slice('function challengePaceState(','function adherenceMeterBackground(')+";return {workoutPlan,challengeDayNumber,challengePaceState}")();
 const done={checks:[true,true,true,true,true]},logs={'2026-12-07':done,'2026-12-09':done,'2026-12-13':done};
 const rows=api.workoutPlan(logs,'2026-12-07','2026-12-14',31);
 assert.deepEqual(rows.slice(0,8).map(api.challengeDayNumber),[1,2,1,2,1,1,1,2]);
 assert.equal(rows.length,37);assert.equal(api.challengePaceState(rows,31).progress,1/31);assert.equal(api.challengePaceState(rows,31).missedStages,2);
 const modified=api.workoutPlan({...logs,'2026-12-09':{...done,levelOverride:0}},'2026-12-07','2026-12-13',31);
 assert.equal(api.challengeDayNumber(modified[2]),1);assert.equal(modified[2].level,0);
 const position=new Function('dailyPosition',slice('function nutritionDayPosition(','function recoverableFuelTiming(')+';return nutritionDayPosition')((_,n)=>Math.max(0,Math.min(100,100*(n-300)/1020)));
 assert.ok(position('2026-12-13',1190,'2026-12-13')<100);assert.equal(position('2026-12-13',1320,'2026-12-13'),100);assert.equal(position('2026-12-12',1190,'2026-12-13'),100);
 const water=new Function(slice('function nutritionSeverityColor(','function nutritionTimelineVisual(')+slice('function waterPaceState(','function renderWaterMeter(')+';return {waterPaceState,waterMeterBackground}')();
 const w=water.waterPaceState(48,64,87);assert.equal(w.state,'yellow');assert.ok(water.waterMeterBackground(w,87).includes('rgb(239,196,83)'));
}
console.log('PASS: missed workout extension, fixed challenge total, waking-day meter and water warning color.');

// Hydration timing is preserved after the amount goal is reached; bottle logs are completion estimates.
for (const relative of ['../app.js','../web-test/app.js']) {
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');
 const part=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b,js.indexOf(a)));
 const {waterTimingHistory,waterPaceState,waterMeterBackground}=new Function(part('function nutritionSeverityColor(','function nutritionTimelineVisual(')+part('function waterPaceState(','function renderWaterMeter(')+';return {waterTimingHistory,waterPaceState,waterMeterBackground}')();
 const minute=e=>e.minute, entries=[{minute:557,oz:8},{minute:1093,oz:40},{minute:1405,oz:8},{minute:1408,oz:8}];
 const history=waterTimingHistory(entries,64,360,1408,minute);
 assert.ok(history.some(x=>x.severity>=.4));assert.equal(history.at(-1).severity,0);
 const color=waterMeterBackground({...waterPaceState(64,64,100),history},100);
 assert.ok(color.includes('rgb(239,196,83)'));assert.ok(color.includes('rgb(112,189,121) 100%'));
 const normal=waterTimingHistory([{minute:480,oz:40},{minute:660,oz:24}],64,360,660,minute);
 assert.ok(normal.every(x=>x.severity===0));
 const early=waterTimingHistory([{minute:480,oz:64}],64,360,1200,minute);assert.ok(early.every(x=>x.severity===0));
 const ahead=waterMeterBackground({...waterPaceState(56,64,38),history:early},38);
 assert.ok(ahead.includes('#87969a 38%,#87969a 100%'));assert.equal(waterMeterBackground(waterPaceState(0,64,0),0),'#87969a');
 const goalEarly=waterMeterBackground({...waterPaceState(64,64,38),history:early},38);assert.ok(goalEarly.includes('#87969a 38%,#87969a 100%'));
 const behind=waterMeterBackground(waterPaceState(8,64,38),38);assert.ok(behind.includes('#87969a 38%,#87969a 100%'));
 const small=waterTimingHistory([{minute:780,oz:8}],64,360,780,minute),large=waterTimingHistory([{minute:780,oz:40}],64,360,780,minute);
 assert.ok(Math.max(...large.map(x=>x.severity))<=Math.max(...small.map(x=>x.severity)));
 const pending=waterTimingHistory([{minute:480,oz:8}],64,360,850,minute);assert.ok(pending.at(-1).severity>0);
 // Keep the warning peak but allocate a gradual recovery even for small logs.
 for(const oz of [8,12,20,40,64]){
  const gapHistory=waterTimingHistory([{minute:840,oz}],64,360,840,minute);
  const peak=gapHistory.findIndex(x=>x.severity>0);
  assert.ok(peak>0&&peak<gapHistory.length-1);
  const rise=gapHistory[peak].position-gapHistory[peak-1].position;
  const fall=gapHistory[peak+1].position-gapHistory[peak].position;
  assert.ok(rise>0&&fall>0&&Math.abs(fall/rise-2/3)<1e-8);
  assert.equal(gapHistory[peak+1].severity,0);
 }

}
console.log('PASS: hydration timing, bottle completion, goal recovery and retained gaps.');

for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');
 const fn=new Function('profileHeight',js.slice(js.indexOf('function compositionFields('),js.indexOf('function compositionPut('))+js.slice(js.indexOf('function compositionDay('),js.indexOf('// Reference colors',js.indexOf('function compositionDay(')))+';return compositionDay')(()=>null);
 const reading=value=>({value,time:100});
 const d={composition:{weightLb:{...reading(170),source:'Health Connect'},visceral:{...reading(7),source:'Manual'}},scaleScreens:{RENPHO:{protein:reading(14),boneLb:reading(7),weightLb:reading(180),visceral:reading(8)},FITINDEX:{protein:reading(18),visceral:reading(10)}}};
 const out=fn('2025-02-10',d);
 assert.equal(out.protein.value,16);assert.equal(out.protein.sourceCount,2);assert.equal(out.boneLb.value,7);assert.equal(out.weightLb.value,170);assert.equal(out.visceral.value,7);
}

for(const prefix of ['../','../web-test/']){
 const html=readFileSync(new URL(prefix+'index.html',import.meta.url),'utf8');
 const settings=html.split('<dialog id="settings"')[1].split('</dialog>')[0];
 for(const field of ['scaleImages','scaleImport','scaleReview']){
  assert.ok(settings.includes('id="'+field+'"'));
  assert.equal(html.split('id="'+field+'"').length,2);
 }
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const part=(start,end)=>js.slice(js.indexOf('function '+start+'('),js.indexOf('function '+end+'(',js.indexOf('function '+start+'(')));
 const api=new Function('phoneZone','zoneParts',part('compositionFields','compositionPut')+part('csvRows','saveScaleBatch')+part('scaleParse','scaleNativeReader')+';return {sharedScaleText,prepareScaleBatch}')(()=>null,t=>({date:new Date(t).toISOString().slice(0,10)}));
 assert.equal(api.sharedScaleText('RENPHO Protein: 14%').values.protein,14);
 const rows=api.prepareScaleBatch('Date,Protein(%),Weight(kg)\n2025-02-10T14:00:00Z,18,80\n2025-02-10T10:00:00Z,16,79','FITINDEX','');
 assert.equal(rows.length,2);assert.equal(rows.find(m=>m.k==='protein').value,18);
 assert.equal(rows.find(m=>m.k==='weightLb').value.toFixed(1),'176.4');
}
console.log('PASS: Settings-only import controls and shared text and CSV parsing.');

for(const prefix of ['../','../web-test/']){
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const code=js.slice(js.indexOf('function compositionFields('),js.indexOf('function compositionPut('))+js.slice(js.indexOf('function scaleReport('),js.indexOf('function scaleNativeReader('));
 const {scaleReport,groupScalePages}=new Function(code+';return {scaleReport,groupScalePages}')();
 const line=(text,x,y)=>({text,words:[{text,bbox:{x0:x,x1:x+100,y0:y,y1:y+30}}]});
 const page=scaleReport([line('Body Metrics Report',330,60),line('May 1, 2023',170,130),line('Weight',160,250),line('145.21b',800,290),line('Bone Percentage',160,420),line('4.2%',800,460),line('Protein Mass',160,600),line('25.6 Ib',800,640)],1000,2000);
 assert.equal(page.day,'2023-05-01');assert.deepEqual(page.values,{weightLb:145.2,bonePct:4.2,proteinLb:25.6});
 const pages=[{a:1,b:2},{a:1,b:2,c:3,d:4},{c:3,d:4,e:5}].map((values,i)=>({number:i+1,data:{report:true,values,day:i?'':'2023-05-01'}}));
 for(const order of ['012','021','102','120','201','210']){
  const result=groupScalePages([...order].map(i=>pages[i]));
  assert.equal(result.length,1);assert.equal(result[0].data.day,'2023-05-01');
  assert.equal(Object.keys(result[0].data.values).length,5);
 }
 for(const change of [{day:'2023-05-02'},{values:{a:1,b:9}}]){
  assert.equal(groupScalePages([pages[0],{number:2,data:{...pages[0].data,...change}}]).length,2);
 }
}
console.log('PASS: report rows, all three-page orders and conflicting readings.');

for(const prefix of ['../','../web-test/']){
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const code=js.slice(js.indexOf('function compositionFields('),js.indexOf('function compositionPut('))+js.slice(js.indexOf('function scaleReport('),js.indexOf('function scaleNativeReader('))+js.slice(js.indexOf('function compositionDay('),js.indexOf('// Reference colors',js.indexOf('function compositionDay(')));
 const {scaleReport,compositionDay}=new Function('profileHeight',code+';return {scaleReport,compositionDay}')(()=>null);
 const line=(text,x,y)=>({text,words:[{text,bbox:{x0:x,x1:x+100,y0:y,y1:y+26}}]});
 const report=scaleReport([line('Body Metrics Report',300,50),...[['Weight','Above Avg.','158 lb'],['Bone Mass','Average','7 lb'],['Skeletal Muscle','Below Avg.','42%'],['Body Fat Percentage','Over','31%']].flatMap(([name,badge,v],i)=>[line(name,170,200+i*180),line(badge,210,261+i*180),line(v,820,230+i*180)])],1000,1200);
 assert.deepEqual(report.levels,{weightLb:'orange',boneLb:'green',skeletal:'blue',bodyFatPct:'red'});
 const day={scaleScreens:{RENPHO:{boneLb:{value:7,time:10,scaleLevel:'green'}}}};
 const read=()=>compositionDay('2025-02-01',day).boneLb;
 assert.equal(read().scaleLevel,'green');
 day.scaleScreens.FITINDEX={boneLb:{value:5,time:11,scaleLevel:'blue'}};
 assert.equal(read().value,6);assert.equal(read().scaleLevel,undefined);
 day.composition={boneLb:{value:4,time:20,source:'Manual'}};
 assert.equal(read().value,4);assert.equal(read().scaleLevel,undefined);
}
console.log('PASS: scale categories, source disagreements and manual priority.');

for(const prefix of ['../','../web-test/']){
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const {scaleTable,prepareScaleBatch}=new Function('zoneParts','phoneZone',js.slice(js.indexOf('function csvRows('),js.indexOf('function saveScaleBatch('))+';return {scaleTable,prepareScaleBatch}')((t)=>({date:new Date(t).toLocaleDateString('sv-SE')}),()=>null);
 const parse=(s,options)=>prepareScaleBatch(s,'FITINDEX','lb',options);
 const rows=parse('\uFEFFFITINDEX\r\nReport\r\n\r\nWeigh-in Date (local);Time;Weight (lb);BMI\r\n22/01/2025;9:05 PM;177,2;25,5\r\n22/01/2025;8:03 AM;179,1;25,9');
 assert.equal(rows.length,2);assert.equal(rows[0].date,'2025-01-22');assert.equal(rows[0].value,177.2);
 assert.equal(parse('ID\tWhen\tWeight(lb)\n42\t2025/03/12 09:00\t170')[0].date,'2025-03-12');
 assert.equal(parse('Date of Birth,"Measurement Time (UTC-06:00)",Body Fat (%)\n1990/03/03,"May 1, 2025 8:07 AM",25')[0].date,'2025-05-01');
 const ambiguous='Start,End,Weight(lb)\n2025-01-01,2025-02-01,150';
 assert.equal(scaleTable(ambiguous).dateCol,-1);
 assert.throws(()=>parse(ambiguous),/Choose the column/);
 assert.equal(parse(ambiguous,{dateCol:1})[0].date,'2025-02-01');
 assert.throws(()=>parse('Weight(lb),BMI\n175,26'),/Choose the column/);
 assert.throws(()=>parse('Time,Weight(lb)\n2025-02-30,175'),/Choose the column/);
}
console.log('PASS: prefixed scale exports, split time, alternate separators, ambiguous dates and invalid rows.');

for(const prefix of ['../','../web-test/']){
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const routine={profile:{sex:'male',birthDate:'1980-02-01'},days:{}};
 const code=js.slice(js.indexOf('function profileAgeRange('),js.indexOf('function heightParts('))+js.slice(js.indexOf('const scaleLabels='),js.indexOf('// Metric details are inline'))+js.slice(js.indexOf('function metricRangeModel('),js.indexOf('function metricNode('))+js.slice(js.indexOf('function csvRows('),js.indexOf('async function importScaleCsv('));
 const fn=new Function('routine','profileHeight','num','phoneZone','zoneParts','localStorage','routineKey','routineSave','renderRoutine',code+';return {compositionColor,metricRangeModel,prepareScaleBatch,saveScaleBatch}')(routine,()=>1.75,String,()=>null,()=>({date:'2025-01-01'}),{setItem(){}},'test',()=>{},()=>{});
 const date='2025-01-01',context={weightLb:{value:180,time:1}};
 for(const source of ['Manual','FITINDEX','Health Connect','Google Health','RENPHO','RENPHO + FITINDEX']){
  for(const [key,value,expected] of [['muscleLb',120,'green'],['boneLb',5,'blue'],['bmr',1700,'green'],['skeletalLb',82,'blue'],['proteinLb',31,'green'],['waterLb',90,'green'],['fatMassLb',46,'red'],['musclePct',69,'green'],['bonePct',3.8,'green'],['metAge',49,'orange']]){
   const m={value,source,time:1,scaleLevel:'red'};
   assert.equal(fn.compositionColor(key,m,date,context),expected,key+' '+source);
   assert.ok(fn.metricRangeModel(key,m,date,context).cuts.length);
  }
 }
 routine.compositionRanges={muscleLb:{gl:130,gh:160}};routine.exampleScaleRanges=false;
 assert.equal(fn.compositionColor('muscleLb',{value:120,scaleLevel:'green'},date,context),'green');
 routine.profile.sex='female';
 assert.equal(fn.compositionColor('bmr',{value:1800},date,context),'neutral');
 routine.profile.birthDate='2016-01-01';
 assert.equal(fn.compositionColor('bmi',{value:26},date,context),'neutral');
 const csv='Date,Body Fat (%),Body Fat Status,Weight(lb),Weight color\n2025-01-01,23,Above Avg.,170,blue';
 const rows=fn.prepareScaleBatch(csv,'FITINDEX','lb');
 assert.equal(fn.saveScaleBatch(rows.map(({color,...r})=>r)),2);
 assert.equal(fn.saveScaleBatch(rows),2);
 assert.equal(fn.saveScaleBatch(rows),0);
 assert.equal(routine.days[date].scaleScreens.FITINDEX.bodyFatPct.scaleLevel,'orange');
 assert.equal(routine.days[date].scaleScreens.FITINDEX.weightLb.scaleLevel,'blue');
}
console.log('PASS: uniform metric bands, source labels, profile limits and CSV metadata updates.');

for(const prefix of ['../','../web-test/']){
 const html=readFileSync(new URL(prefix+'index.html',import.meta.url),'utf8');
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const keys='weightLb bodyFatPct visceral fatFreeLb bmi fatMassLb subFat musclePct muscleLb skeletal skeletalLb bonePct boneLb metAge bmr waterPct waterLb protein proteinLb ffmi'.split(' ');
 const fields=new Function(js.slice(js.indexOf('function compositionFields('),js.indexOf('function compositionPut('))+';return compositionFields()')();
 assert.deepEqual(fields.map(row=>row[0]),keys);
 const section=(a,b)=>html.slice(html.indexOf('id="'+a+'"'),html.indexOf('id="'+b+'"'));
 const ids=keys.map(k=>({weightLb:'weightTotal',bodyFatPct:'bodyFatTotal'})[k]||'metric_'+k);
 const tiles=s=>[...s.matchAll(/class="compositionMetric"><strong id="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(tiles(section('compositionGrid','bodyMetricsExtra')),ids.slice(0,4));
 assert.deepEqual(tiles(section('compositionExtra','weightHistory')),ids.slice(4));
}
console.log('PASS: four priority metrics, report order, and calculated FFMI last.');

for(const prefix of ['../','../web-test/']){
 const css=readFileSync(new URL(prefix+'styles.css',import.meta.url),'utf8');
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const paint=new Function(js.slice(js.indexOf('const metricPaint='),js.indexOf('function metricElement('))+';return {...metricPaint,hue:metricHue}')();
 for(const k of 'weightLb bodyFatPct visceral fatFreeLb bmi fatMassLb subFat musclePct muscleLb skeletal skeletalLb bonePct boneLb metAge bmr waterPct waterLb protein proteinLb ffmi'.split(' ')){
  assert.equal(paint.hue(k,'blue'),k==='metAge'?'green':['skeletal','skeletalLb'].includes(k)?'blue':'yellow');
  assert.equal(paint.hue(k,'orange'),'yellow');
  for(const x of ['red','green','neutral'])assert.equal(paint.hue(k,x),x);
 }
 assert.equal(paint.orange,paint.yellow);
 assert.notEqual(paint.blue,paint.yellow);
 for(const name of ['orange','yellow','blue','green','red'])assert.ok(css.includes('[data-level='+name+']{color:'+paint[name]+'}'));
}
console.log('PASS: lower metabolic age is green and low skeletal muscle retains blue.');

for(const prefix of ['../','../web-test/']){
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const code=js.slice(js.indexOf('function updateVersion('),js.indexOf('const finishNativeUpdate='));
 const store=new Map();
 const storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 function loadSettings(version){
  const settings={open:false,scrollTop:0,querySelectorAll:()=>[],showModal(){this.open=true},addEventListener(){}};
  const ui={settings,checkUpdate:{},updateStatus:{classList:{toggle(k,value){ui.happy=value}}}};
  const doc={getElementById:()=>({textContent:'Version '+version}),querySelector:()=>({getAttribute:()=>'app.js?v='+version})};
  const win={ThriveHealth:{postMessage(){}},addEventListener(){}};
  const start=new Function('$','document','window','sessionStorage','location','requestAnimationFrame','setTimeout','clearTimeout',code+';return setupUpdateCheck()');
  ui.reply=start(k=>ui[k],doc,win,storage,{href:'https://example.org/app/index.html'},f=>f(),()=>1,()=>{});
  return ui;
 }
 const initial=loadSettings('1.0.9');
 initial.settings.showModal();initial.settings.scrollTop=32;await initial.checkUpdate.onclick();
 const next=loadSettings('1.0.10');
 assert.ok(next.settings.open&&next.happy);
 assert.equal(next.settings.scrollTop,0);
 assert.match(next.updateStatus.textContent,/Update complete!.*1\.0\.10/);
 assert.equal(store.size,0);
 await next.checkUpdate.onclick();next.reply('Interface is up to date.');
 assert.match(next.updateStatus.textContent,/up to date!/);
 await next.checkUpdate.onclick();next.reply('Update unavailable.');
 assert.equal(next.happy,false);assert.equal(next.settings.open,true);
 assert.equal(loadSettings('1.0.10').settings.open,false);
}
console.log('PASS: manual updates restore Settings once, distinguish success and no change, and retain failure messages.');

for(const prefix of ['../','../web-test/']){
 const html=readFileSync(new URL(prefix+'index.html',import.meta.url),'utf8');
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 assert.match(html,/id="startupSkip"[^>]*>Let's do this!<\/button><span id="startupVersion"[^>]*>Version \d+\.\d+\.\d+<\/span>/);
 assert.match(html,/id="suggestionSubmit"[^>]*>Submit<\/button>/);
 assert.match(html,/id="exactFuelTimer"/);
 assert.doesNotMatch(js,/Save privately|suggestionSaved\.draft/);
 const a=js.indexOf('function baseNextFuel('),b=js.indexOf('function snackTimingWindows(',a);
 const target=new Function('routine','mealCounts','optionalLongDayFueling','plannedMealsComplete',js.slice(a,b)+';return baseNextFuel')({exactFuelTimer:true},()=>({fuel:1,lean:0}),()=>false,()=>false);
 assert.equal(target('2030-01-01',[{time:17*60000}]),167*60000);
}
console.log('PASS: exact fueling mode and single-submit startup interface on both web versions.');

for(const prefix of ['../','../web-test/']){
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 assert.match(js,/<summary>Device Sync<\/summary>/);
 assert.doesNotMatch(js,/Automatic test sync|setupComposition\(\);setupMetricPanels\(\);setupManualHealth\(\)/);
 assert.match(js,/const active=rows\.filter\(row=>row\.state==='open'/);
}

const savedProfile=clone(fresh);savedProfile.routine.profile={birthDate:'1980-02-01',sex:'female'};savedProfile.routine.compositionHeightM=1.68;
const blankProfile=clone(fresh);blankProfile.routine.profile={birthDate:null,sex:null};
const profileMerged=reconcile(savedProfile,blankProfile,clone(savedProfile));
assert.deepEqual(profileMerged.conflicts,[]);assert.equal(profileMerged.value.routine.profile.birthDate,'1980-02-01');assert.equal(profileMerged.value.routine.compositionHeightM,1.68);
const changedProfile=clone(savedProfile);changedProfile.routine.profileEdits={height:200};changedProfile.routine.compositionHeightM=1.7;
const profileUpdate=reconcile(savedProfile,changedProfile,savedProfile);assert.deepEqual(profileUpdate.conflicts,[]);assert.equal(profileUpdate.value.routine.compositionHeightM,1.7);
const clearedProfile=clone(changedProfile);clearedProfile.routine.profileEdits.height=300;delete clearedProfile.routine.compositionHeightM;
const profileClear=reconcile(changedProfile,clearedProfile,changedProfile);assert.deepEqual(profileClear.conflicts,[]);assert.equal(profileClear.value.routine.compositionHeightM,undefined);
console.log('PASS: saved profile survives blank sync, explicit edits and explicit clearing.');

for(const prefix of ['../','../web-test/']){
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const line=js.split('\n').find(line=>line.includes("$('settingsOpen').onclick="));
 const details=[{open:true},{open:true},{open:false}],settings={open:false,scrollTop:90,querySelectorAll:()=>details.filter(d=>d.open),showModal(){this.open=true}},button={};
 new Function('$','settings',line)(()=>button,settings);button.onclick();
 assert.ok(settings.open);assert.equal(settings.scrollTop,0);assert.ok(details.every(d=>!d.open));
}
console.log('PASS: Settings opens with every section collapsed on both builds.');

for(const prefix of ['../','../web-test/']){
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 for(const [origin,suffix] of [['https://appassets.androidplatform.net','.n'],['https://example.org','.w']]){
  const version={textContent:'1.8.19.w'},badge={classList:{contains:()=>false},dataset:{},setAttribute(){}};
  const splashVersion={textContent:''};
  const document={getElementById:id=>({platformBadge:badge,settingsVersion:version,startupVersion:splashVersion})[id]||null};
  new Function('document','location',js.slice(0,js.indexOf('const original=')))(document,{origin});
  assert.equal(version.textContent,'1.8.19'+suffix);
  assert.equal(splashVersion.textContent,'Version 1.8.19');
 }
}
console.log('PASS: native and web version suffixes use the running interface.');


for(const prefix of ['../','../web-test/']){
 const source=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const originalSource=source.match(/const original=\[[^\n]+;/)[0];
 const targetsSource=source.match(/function challengeTargets\(level\)\{[^}]+\}/)[0];
 const api=new Function(originalSource+targetsSource+';return {original,challengeTargets}')();
 assert.equal(api.original.length,30);
 assert.deepEqual(api.challengeTargets(0),[30,10,10,10,10]);
 assert.deepEqual(api.challengeTargets(1),[30,10,10,10,10]);
 assert.deepEqual(api.challengeTargets(2),[45,12,11,10,10]);
 assert.deepEqual(api.challengeTargets(3),[60,14,12,11,15]);
 assert.deepEqual(api.challengeTargets(29),[300,90,40,18,120]);
 assert.ok(source.includes('function baseCount(){return original.length}'));
 assert.ok(source.includes('return challengeTargets(workoutRows()[i]?.level??0)'));
 const supportHtml=readFileSync(new URL(prefix+'index.html',import.meta.url),'utf8');
 assert.ok(supportHtml.includes('id="supportOpen"')&&supportHtml.includes('id="supportDialog"'));
 assert.ok(supportHtml.includes('All contributions are anonymous within Fuel Forward'));
 for(const method of ['paypal','venmo','cashapp','zelle'])assert.ok(supportHtml.includes('data-support-method="'+method+'"'));
 const supportCode=source.slice(source.lastIndexOf('// Support dialog:'));
 assert.ok(supportCode.includes("byId('supportOpen').addEventListener"));
 assert.doesNotMatch(supportHtml,/<script>/);
 const make=()=>({hidden:false,textContent:'',handlers:{},addEventListener(event,fn){this.handlers[event]=fn},setAttribute(){},removeAttribute(){},showModal(){this.open=true},close(){this.open=false}});
 const ids=Object.fromEntries(['supportDialog','supportDetail','supportStatus','supportIdentifier','supportQR','supportInstructions','supportExternal','supportOpen','supportClose','supportCopy'].map(id=>[id,make()]));
 const choices=['paypal','venmo','cashapp','zelle'].map(provider=>({...make(),dataset:{supportMethod:provider}}));
 ids.supportDialog.querySelectorAll=()=>choices;
 const document={readyState:'complete',getElementById:id=>ids[id]};
 new Function('document',supportCode)(document);
 ids.supportOpen.handlers.click();assert.equal(ids.supportDialog.open,true);
 for(let i=0;i<choices.length;i++){
  choices[i].handlers.click();assert.equal(ids.supportQR.hidden,false);
  const method=choices[i].dataset.supportMethod;
  const expected=readFileSync(new URL('../support-qr/'+method+'-qr-cropped.webp',import.meta.url)).toString('base64');
  assert.equal(ids.supportQR.src,'data:image/webp;base64,'+expected);
  assert.equal(ids.supportExternal.hidden,method==='zelle');
 }
 ids.supportClose.handlers.click();assert.equal(ids.supportDialog.open,false);
 assert.ok(!/localStorage|sessionStorage|fetch\(|sendBeacon|XMLHttpRequest/.test(supportCode));
}
console.log('PASS: fixed 30-stage workout targets and external support options on both web surfaces.');

const hoursSaved=clone(fresh);hoursSaved.routine.wakingHours={wake:300,bed:1320};hoursSaved.routine.wakingHoursEditedAt=200;
const hoursMerged=reconcile(hoursSaved,clone(fresh),clone(hoursSaved));assert.deepEqual(hoursMerged.conflicts,[]);assert.deepEqual(hoursMerged.value.routine.wakingHours,{wake:300,bed:1320});
const hoursAuto=clone(hoursSaved);delete hoursAuto.routine.wakingHours;hoursAuto.routine.wakingHoursEditedAt=300;
const hoursCleared=reconcile(hoursSaved,hoursAuto,hoursSaved);assert.deepEqual(hoursCleared.conflicts,[]);assert.equal(hoursCleared.value.routine.wakingHours,undefined);

// Extra selection logs all selected foods once, preserving separate quantities and a single refresh.
for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');
 const start=js.indexOf('function logExtraBatch('),end=js.indexOf('let extraPickerRows=',start);
 const day={snacks:[],condiments:[]},notice={},counts=new Map(),shared=[],partner={active:()=>null,queueFood:(item,kind)=>{shared.push({item,kind});return true}};
 let saves=0,renders=0,alerts=0;
 const batch=new Function('$','routineDay','extraMessages','extraKind','extraSessionCounts','newFoodTime','routineSave','renderRoutine','partnerFood','alertExtras','num','alert',js.slice(start,end)+';return logExtraBatch;')(id=>id==='snackDialog'?{}:notice,()=>day,()=>({over:[]}),'snack',counts,()=>({time:123}),()=>saves++,()=>renders++,partner,()=>alerts++,String,()=>{throw Error('Unexpected alert')});
 assert.equal(batch([{food:{name:'Gum',grams:1},quantity:3},{food:{name:'Cheese',grams:.5},quantity:1}]),true);
 assert.deepEqual(day.snacks.map(x=>[x.name,x.quantity]),[['Gum',3],['Cheese',1]]);
 assert.equal(saves,1);assert.equal(renders,1);assert.equal(alerts,1);assert.equal(day.condiments.length,0);
 assert.equal(batch([{food:{name:'Gum'},quantity:0}]),false);assert.equal(day.snacks.length,2);
 assert.ok(js.includes("check.type='checkbox'"));assert.ok(js.includes("selected.map(x=>({food:x.food,quantity:x.qty.valueAsNumber}))"));
}

// Quantity stepper: one serving per tap, zero deselects; fractional manual servings remain supported.
for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');
 const start=js.indexOf('function extraAdjustedQuantity('),end=js.indexOf('function updateExtraSelection(',start);
 const adjust=new Function(js.slice(start,end)+';return extraAdjustedQuantity')();
 let count=1;for(let i=0;i<9;i++)count=adjust(count,1);assert.equal(count,10);assert.equal(adjust(count,-1),9);assert.equal(adjust(1,-1),0);assert.equal(adjust(.25,-1),0);assert.equal(adjust(.25,1),1.25);
 assert.ok(js.includes('x.controls.hidden=true'));assert.ok(js.includes('if(next===0){check.checked=false'));
}

for(const prefix of ['../','../web-test/']){
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const css=readFileSync(new URL(prefix+'styles.css',import.meta.url),'utf8');
 const html=readFileSync(new URL(prefix+'index.html',import.meta.url),'utf8');
 assert.match(css,/#startupVersion\{[^}]*font-size:13px[^}]*color:#000[^}]*background:none/);
 assert.match(html,/id="bootRecentUpdates"/);
 const delta=js.slice(js.indexOf('function versionDelta('),js.indexOf('function setupUpdateCheck('));
 const src=js.slice(js.indexOf(' function releaseHistoryFromIssues('),js.indexOf(' function showBoot('));
 const {releaseHistoryFromIssues,recentReleaseItems}=new Function(delta+src+';return {releaseHistoryFromIssues,recentReleaseItems}')();
 const items=[{version:'1.10.1',summary:'Future'},{version:'1.9.8',summary:'Older'},{version:'1.9.11',summary:'Current'},{version:'1.9.10',summary:'Previous'},{version:'1.9.9',summary:'Third'},{version:'1.9.10',summary:'Duplicate'}];
 const row={user:{login:'github-actions[bot]'},body:'<!-- ff-release-history-v1 -->\n<!-- ff-release-data:'+JSON.stringify(items)+' -->\n'};
 assert.deepEqual(releaseHistoryFromIssues([{...row,user:{login:'random'}}]),[]);
 assert.deepEqual(recentReleaseItems(releaseHistoryFromIssues([row]),'1.9.11').map(x=>x.summary),['Current','Previous','Third']);
 assert.deepEqual(recentReleaseItems([], '1.9.11'),[]);
 const grouped=[{version:'1.9.12',summary:'splash cleanup',day:'2026-12-16'},{version:'1.9.11',summary:'splash improvements',day:'2026-12-16'},{version:'1.9.10',summary:'donation QR',day:'2026-12-16'},{version:'1.9.9',summary:'payment QR',day:'2026-12-16'},{version:'1.9.8',summary:'Past feature',day:'2026-12-15'},{version:'1.9.13',summary:'Future feature',day:'2026-12-16'}];
 assert.deepEqual(recentReleaseItems(grouped,'1.9.12').map(x=>x.summary),['Simpler splash screen and suggestion acknowledgments','Donation button and QR improvements']);
 assert.deepEqual(recentReleaseItems(grouped,'1.9.14'),[]);
}
console.log('PASS: recent updates use bot release notes, sort versions, reject future releases and preserve the splash fallback.');
,'scanFields','setScanField','scanMeta','scanLabel','barcodeIdentity','fillScanFood','scanNeedsReview','renderScanCatalog','clearTypicalPortion',src.slice(start,end)+';return {applyLabelValues,lookupResult}')($,fields,set,meta,{},x=>x,fill,()=>false,()=>{},()=>{clearedTypical++});
 $('scanServing').value='30 g';set('grams',1,'database');set('fiber',0,'database');
 api.applyLabelValues({serving:'2 tbsp (30 mL)',grams:3,states:{grams:'reported',fiber:'notSignificant',protein:'unreadable'}});
 assert.equal($('scan_grams').value,3);assert.equal($('scan_fiber').value,'');assert.equal($('scan_fiber').dataset.nutrientStatus,'notSignificant');assert.equal($('scan_protein').dataset.nutrientStatus,'unreadable');
 set('grams',4,'manual');api.lookupResult({source:'Open Food Facts',serving:'30 g',grams:1,fiber:0},meta.barcode);
 assert.equal($('scan_grams').value,4);assert.equal($('scan_grams').dataset.nutrientStatus,'manual');assert.equal($('scan_fiber').value,'');assert.equal($('scanServing').value,'2 tbsp (30 mL)');
 api.applyLabelValues({states:{}});assert.equal($('scan_grams').value,'');assert.equal($('scan_grams').dataset.nutrientStatus,'unknown');
}
console.log('PASS: label and manual values survive barcode lookup; failed label does not retain database nutrients');

for(const relative of ['../app.js','../web-test/app.js']){
 const src=readFileSync(new URL(relative,import.meta.url),'utf8');
 const slice=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
 const minute=60000,day='2030-01-06',at=(_,m)=>m*minute;
 const counts=logs=>({fuel:logs.filter(x=>x.type==='fuel').length,lean:logs.filter(x=>x.type==='lean').length});
 const complete=logs=>{const c=counts(logs);return c.fuel>=5&&c.lean>=1||c.fuel>=4&&c.lean>=2};
 const optional=logs=>{const c=counts(logs);return c.fuel>=5&&c.lean===1};
 const next=(day,logs)=>complete(logs)&&!optional(logs)?null:logs.length?logs.at(-1).time+150*minute:at(day,360);
 const extras=()=>({gumPieces:0,solidSnacks:0,snackUnits:0,condimentUnits:0,snackLoad:0,condimentLoad:0,load:0,over:[]});
 const args={dayTime:at,dailyPosition:(_,now)=>Math.max(0,Math.min(100,100*(now/minute-300)/1020)),preferredForDay:()=>[360,510,660,810,960,1110],activeFoodDate:()=>day,mealCounts:counts,extraStats:()=>({snack:0,condiment:0,carb:0}),eligibleLongDayFuelings:()=>0,planExtraAssessment:extras,plannedMealsComplete:complete,optionalLongDayFueling:optional,nextFuel:next,baseNextFuel:next,snackTimingAssessment:logs=>({effectiveGaps:logs.slice(1).map((x,i)=>(x.time-logs[i].time)/minute),debt:0}),snackAdjustedTarget:t=>({shifted:false,target:t}),num:String,timeLabel:()=> '12:00 PM'};
 const api=new Function(...Object.keys(args),slice('function projectMealPace(','function nutritionBarVisual(')+slice('function nutritionMealCoaching(','function nutritionCoachingSummary(')+slice('function compactFuelAdvice(','function compactWaterAdvice(')+';return {nutritionMeterState,nutritionMealCoaching,compactFuelAdvice} ')(...Object.values(args));
 const assess=(fuel,m)=>{const d={fuel,snacks:[],condiments:[]},now=at(day,m),state=api.nutritionMeterState(d,{},true,day,now);const message=api.nutritionMealCoaching(state,{},false,d,day,now);return {state,message,compact:api.compactFuelAdvice(state,{},message)}};
 const before=assess([],570);assert.equal(before.state.state,'green');assert.equal(before.state.severity,0);assert.equal(before.compact,'Fueling: ready to start.');
 const first={time:at(day,570),type:'fuel'};
 const lateStart=assess([first],597);assert.equal(lateStart.state.state,'green');assert.equal(lateStart.state.severity,0);assert.equal(lateStart.compact,'Fueling: on track.');assert.doesNotMatch(lateStart.message,/4 & 2|irregular/i);
 const delayed=assess([first],780);assert.equal(delayed.state.state,'yellow');assert.match(delayed.state.reasons.join(' '),/Behind fueling schedule|More than 3 hours/);assert.doesNotMatch(delayed.message,/4 & 2/);
 const regular=assess([first,{time:at(day,720),type:'fuel'}],750);assert.equal(regular.state.state,'green');
 const lateEvening=assess([{time:at(day,1140),type:'fuel'}],1150);assert.equal(lateEvening.state.state,'green');
}
console.log('PASS: first meal anchors fueling, late starts are neutral, real meal gaps warn, no premature 4 & 2 suggestion.');

for(const relative of ['../app.js','../web-test/app.js']){
 const src=readFileSync(new URL(relative,import.meta.url),'utf8');
 const slice=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
 const minute=60000,day='2030-01-06',at=(_,m)=>m*minute;
 const counts=logs=>({fuel:logs.filter(x=>x.type==='fuel').length,lean:logs.filter(x=>x.type==='lean').length});
 const complete=logs=>{const c=counts(logs);return c.fuel>=5&&c.lean>=1||c.fuel>=4&&c.lean>=2};
 const next=(day,logs)=>logs.length?logs.at(-1).time+150*minute:at(day,360);
 const args={dayTime:at,dailyPosition:(_,now)=>Math.max(0,Math.min(100,100*(now/minute-300)/1020)),preferredForDay:()=>[360,510,660,810,960,1110],activeFoodDate:()=>day,mealCounts:counts,extraStats:d=>({snack:d.snacks.length,condiment:d.condiments.length,carb:d.snacks.reduce((sum,x)=>sum+x.grams,0)}),eligibleLongDayFuelings:()=>0,plannedMealsComplete:complete,optionalLongDayFueling:()=>false,nextFuel:next,baseNextFuel:next,snackTimingAssessment:logs=>({effectiveGaps:logs.slice(1).map((x,i)=>(x.time-logs[i].time)/minute),debt:0}),snackAdjustedTarget:t=>({shifted:false,target:t}),num:String};
 const api=new Function(...Object.keys(args),slice('function planExtraAssessment(','function extraMessages(')+slice('function projectMealPace(','function nutritionBarVisual(')+slice('function futureMealTarget(','function renderFoodHistory(')+';return {nutritionMeterState,futureMealTarget}')(...Object.values(args));
 const syrup={time:at(day,555),grams:3,calories:10,protein:0,fat:0};
 const meal=m=>({type:'fuel',time:at(day,m)});
 const assess=(fuel,now,snacks=[syrup])=>api.nutritionMeterState({fuel,snacks,condiments:[]},{},true,day,at(day,now));
 assert.equal(assess([],555).severity,0);
 assert.equal(assess([meal(556)],557).severity,0);
 const score=assess([meal(556),meal(750),meal(898)],907);
 assert.equal(score.state,'green');assert.ok(score.severity<.05);
 assert.equal(assess([meal(556)],570,[{...syrup,grams:60}]).state,'red');
 assert.deepEqual([0,1,2].map(i=>api.futureMealTarget(at(day,1050),i)/minute),[1050,1200,1350]);
 assert.ok(src.includes('futureMealTarget(target,j-n)'));
}
console.log('PASS: small optional snack stays green, real excess remains red, recovered spacing and future meal rows follow the next target.');



// Calendar labels track adaptive workout stages, not elapsed dates; a restart is offered only after seven consecutive missed days.
for (const relative of ['../app.js','../web-test/app.js']) {
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');
 const start=js.indexOf('function workoutPlan('),end=js.indexOf('function renderRestartChoice(',start);
 const helpers=new Function(`const parse=s=>new Date(s+'T12:00:00Z');const iso=d=>d.toISOString().slice(0,10);const add=(d,n)=>new Date(+d+n*86400000);const diff=(a,b)=>Math.round((a-b)/86400000);const workoutComplete=e=>[0,1,2,3,4].every(j=>e?.checks?.[j]||e?.checks2?.[j]);const workoutBonus=()=>0;${js.slice(start,end)};return {workoutPlan,challengeDayNumber,restartLapse}`)();
 const {workoutPlan,challengeDayNumber,restartLapse}=helpers;
 const done={checks:[true,true,true,true,true]}, startDate='2030-01-01';
 const logs={'2030-01-01':done,'2030-01-02':done,'2030-01-03':{rest:true}};
 let rows=workoutPlan(logs,startDate,'2030-01-04',30);
 assert.equal(challengeDayNumber(rows[3]),3);
 assert.equal(restartLapse(rows,3),null);
 rows=workoutPlan(logs,startDate,'2030-01-10',30);
 assert.equal(restartLapse(rows,9),null);
 rows=workoutPlan(logs,startDate,'2030-01-11',30);
 assert.equal(restartLapse(rows,10),3);
 assert.equal(challengeDayNumber(rows[10]),1);
 assert.equal(restartLapse(workoutPlan({...logs,'2030-01-08':{rest:true}},startDate,'2030-01-11',30),10),null);
 assert.equal(restartLapse(workoutPlan({...logs,'2030-01-11':done},startDate,'2030-01-11',30),10),null);
 assert.ok(js.includes('b.innerHTML=`${challengeDayNumber(rows[i])}<small>'));
}
console.log('PASS: calendar progression labels and seven-day restart threshold.');

// Missed calendar days repeat or reduce difficulty; successful return resumes progression.
for(const relative of ['../app.js','../web-test/app.js']){
 const src=readFileSync(new URL(relative,import.meta.url),'utf8');
 const slice=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
 const api=new Function("const parse=s=>new Date(s+'T12:00:00Z');const iso=d=>d.toISOString().slice(0,10);const add=(d,n)=>new Date(+d+n*86400000);const diff=(a,b)=>Math.round((a-b)/86400000);const workoutComplete=e=>[0,1,2,3,4].every(j=>e?.checks?.[j]||e?.checks2?.[j]);const workoutBonus=()=>0;"+slice('function workoutPlan(','function restartLapse(')+slice('function challengePaceState(','function adherenceMeterBackground(')+";return {workoutPlan,challengeDayNumber,challengePaceState}")();
 const done={checks:[true,true,true,true,true]},logs={'2026-12-07':done,'2026-12-09':done,'2026-12-13':done};
 const rows=api.workoutPlan(logs,'2026-12-07','2026-12-14',31);
 assert.deepEqual(rows.slice(0,8).map(api.challengeDayNumber),[1,2,1,2,1,1,1,2]);
 assert.equal(rows.length,37);assert.equal(api.challengePaceState(rows,31).progress,1/31);assert.equal(api.challengePaceState(rows,31).missedStages,2);
 const modified=api.workoutPlan({...logs,'2026-12-09':{...done,levelOverride:0}},'2026-12-07','2026-12-13',31);
 assert.equal(api.challengeDayNumber(modified[2]),1);assert.equal(modified[2].level,0);
 const position=new Function('dailyPosition',slice('function nutritionDayPosition(','function recoverableFuelTiming(')+';return nutritionDayPosition')((_,n)=>Math.max(0,Math.min(100,100*(n-300)/1020)));
 assert.ok(position('2026-12-13',1190,'2026-12-13')<100);assert.equal(position('2026-12-13',1320,'2026-12-13'),100);assert.equal(position('2026-12-12',1190,'2026-12-13'),100);
 const water=new Function(slice('function nutritionSeverityColor(','function nutritionTimelineVisual(')+slice('function waterPaceState(','function renderWaterMeter(')+';return {waterPaceState,waterMeterBackground}')();
 const w=water.waterPaceState(48,64,87);assert.equal(w.state,'yellow');assert.ok(water.waterMeterBackground(w,87).includes('rgb(239,196,83)'));
}
console.log('PASS: missed workout extension, fixed challenge total, waking-day meter and water warning color.');

// Hydration timing is preserved after the amount goal is reached; bottle logs are completion estimates.
for (const relative of ['../app.js','../web-test/app.js']) {
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');
 const part=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b,js.indexOf(a)));
 const {waterTimingHistory,waterPaceState,waterMeterBackground}=new Function(part('function nutritionSeverityColor(','function nutritionTimelineVisual(')+part('function waterPaceState(','function renderWaterMeter(')+';return {waterTimingHistory,waterPaceState,waterMeterBackground}')();
 const minute=e=>e.minute, entries=[{minute:557,oz:8},{minute:1093,oz:40},{minute:1405,oz:8},{minute:1408,oz:8}];
 const history=waterTimingHistory(entries,64,360,1408,minute);
 assert.ok(history.some(x=>x.severity>=.4));assert.equal(history.at(-1).severity,0);
 const color=waterMeterBackground({...waterPaceState(64,64,100),history},100);
 assert.ok(color.includes('rgb(239,196,83)'));assert.ok(color.includes('rgb(112,189,121) 100%'));
 const normal=waterTimingHistory([{minute:480,oz:40},{minute:660,oz:24}],64,360,660,minute);
 assert.ok(normal.every(x=>x.severity===0));
 const early=waterTimingHistory([{minute:480,oz:64}],64,360,1200,minute);assert.ok(early.every(x=>x.severity===0));
 const ahead=waterMeterBackground({...waterPaceState(56,64,38),history:early},38);
 assert.ok(ahead.includes('#87969a 38%,#87969a 100%'));assert.equal(waterMeterBackground(waterPaceState(0,64,0),0),'#87969a');
 const goalEarly=waterMeterBackground({...waterPaceState(64,64,38),history:early},38);assert.ok(goalEarly.includes('#87969a 38%,#87969a 100%'));
 const behind=waterMeterBackground(waterPaceState(8,64,38),38);assert.ok(behind.includes('#87969a 38%,#87969a 100%'));
 const small=waterTimingHistory([{minute:780,oz:8}],64,360,780,minute),large=waterTimingHistory([{minute:780,oz:40}],64,360,780,minute);
 assert.ok(Math.max(...large.map(x=>x.severity))<=Math.max(...small.map(x=>x.severity)));
 const pending=waterTimingHistory([{minute:480,oz:8}],64,360,850,minute);assert.ok(pending.at(-1).severity>0);
 // Keep the warning peak but allocate a gradual recovery even for small logs.
 for(const oz of [8,12,20,40,64]){
  const gapHistory=waterTimingHistory([{minute:840,oz}],64,360,840,minute);
  const peak=gapHistory.findIndex(x=>x.severity>0);
  assert.ok(peak>0&&peak<gapHistory.length-1);
  const rise=gapHistory[peak].position-gapHistory[peak-1].position;
  const fall=gapHistory[peak+1].position-gapHistory[peak].position;
  assert.ok(rise>0&&fall>0&&Math.abs(fall/rise-2/3)<1e-8);
  assert.equal(gapHistory[peak+1].severity,0);
 }

}
console.log('PASS: hydration timing, bottle completion, goal recovery and retained gaps.');

for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');
 const fn=new Function('profileHeight',js.slice(js.indexOf('function compositionFields('),js.indexOf('function compositionPut('))+js.slice(js.indexOf('function compositionDay('),js.indexOf('// Reference colors',js.indexOf('function compositionDay(')))+';return compositionDay')(()=>null);
 const reading=value=>({value,time:100});
 const d={composition:{weightLb:{...reading(170),source:'Health Connect'},visceral:{...reading(7),source:'Manual'}},scaleScreens:{RENPHO:{protein:reading(14),boneLb:reading(7),weightLb:reading(180),visceral:reading(8)},FITINDEX:{protein:reading(18),visceral:reading(10)}}};
 const out=fn('2025-02-10',d);
 assert.equal(out.protein.value,16);assert.equal(out.protein.sourceCount,2);assert.equal(out.boneLb.value,7);assert.equal(out.weightLb.value,170);assert.equal(out.visceral.value,7);
}

for(const prefix of ['../','../web-test/']){
 const html=readFileSync(new URL(prefix+'index.html',import.meta.url),'utf8');
 const settings=html.split('<dialog id="settings"')[1].split('</dialog>')[0];
 for(const field of ['scaleImages','scaleImport','scaleReview']){
  assert.ok(settings.includes('id="'+field+'"'));
  assert.equal(html.split('id="'+field+'"').length,2);
 }
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const part=(start,end)=>js.slice(js.indexOf('function '+start+'('),js.indexOf('function '+end+'(',js.indexOf('function '+start+'(')));
 const api=new Function('phoneZone','zoneParts',part('compositionFields','compositionPut')+part('csvRows','saveScaleBatch')+part('scaleParse','scaleNativeReader')+';return {sharedScaleText,prepareScaleBatch}')(()=>null,t=>({date:new Date(t).toISOString().slice(0,10)}));
 assert.equal(api.sharedScaleText('RENPHO Protein: 14%').values.protein,14);
 const rows=api.prepareScaleBatch('Date,Protein(%),Weight(kg)\n2025-02-10T14:00:00Z,18,80\n2025-02-10T10:00:00Z,16,79','FITINDEX','');
 assert.equal(rows.length,2);assert.equal(rows.find(m=>m.k==='protein').value,18);
 assert.equal(rows.find(m=>m.k==='weightLb').value.toFixed(1),'176.4');
}
console.log('PASS: Settings-only import controls and shared text and CSV parsing.');

for(const prefix of ['../','../web-test/']){
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const code=js.slice(js.indexOf('function compositionFields('),js.indexOf('function compositionPut('))+js.slice(js.indexOf('function scaleReport('),js.indexOf('function scaleNativeReader('));
 const {scaleReport,groupScalePages}=new Function(code+';return {scaleReport,groupScalePages}')();
 const line=(text,x,y)=>({text,words:[{text,bbox:{x0:x,x1:x+100,y0:y,y1:y+30}}]});
 const page=scaleReport([line('Body Metrics Report',330,60),line('May 1, 2023',170,130),line('Weight',160,250),line('145.21b',800,290),line('Bone Percentage',160,420),line('4.2%',800,460),line('Protein Mass',160,600),line('25.6 Ib',800,640)],1000,2000);
 assert.equal(page.day,'2023-05-01');assert.deepEqual(page.values,{weightLb:145.2,bonePct:4.2,proteinLb:25.6});
 const pages=[{a:1,b:2},{a:1,b:2,c:3,d:4},{c:3,d:4,e:5}].map((values,i)=>({number:i+1,data:{report:true,values,day:i?'':'2023-05-01'}}));
 for(const order of ['012','021','102','120','201','210']){
  const result=groupScalePages([...order].map(i=>pages[i]));
  assert.equal(result.length,1);assert.equal(result[0].data.day,'2023-05-01');
  assert.equal(Object.keys(result[0].data.values).length,5);
 }
 for(const change of [{day:'2023-05-02'},{values:{a:1,b:9}}]){
  assert.equal(groupScalePages([pages[0],{number:2,data:{...pages[0].data,...change}}]).length,2);
 }
}
console.log('PASS: report rows, all three-page orders and conflicting readings.');

for(const prefix of ['../','../web-test/']){
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const code=js.slice(js.indexOf('function compositionFields('),js.indexOf('function compositionPut('))+js.slice(js.indexOf('function scaleReport('),js.indexOf('function scaleNativeReader('))+js.slice(js.indexOf('function compositionDay('),js.indexOf('// Reference colors',js.indexOf('function compositionDay(')));
 const {scaleReport,compositionDay}=new Function('profileHeight',code+';return {scaleReport,compositionDay}')(()=>null);
 const line=(text,x,y)=>({text,words:[{text,bbox:{x0:x,x1:x+100,y0:y,y1:y+26}}]});
 const report=scaleReport([line('Body Metrics Report',300,50),...[['Weight','Above Avg.','158 lb'],['Bone Mass','Average','7 lb'],['Skeletal Muscle','Below Avg.','42%'],['Body Fat Percentage','Over','31%']].flatMap(([name,badge,v],i)=>[line(name,170,200+i*180),line(badge,210,261+i*180),line(v,820,230+i*180)])],1000,1200);
 assert.deepEqual(report.levels,{weightLb:'orange',boneLb:'green',skeletal:'blue',bodyFatPct:'red'});
 const day={scaleScreens:{RENPHO:{boneLb:{value:7,time:10,scaleLevel:'green'}}}};
 const read=()=>compositionDay('2025-02-01',day).boneLb;
 assert.equal(read().scaleLevel,'green');
 day.scaleScreens.FITINDEX={boneLb:{value:5,time:11,scaleLevel:'blue'}};
 assert.equal(read().value,6);assert.equal(read().scaleLevel,undefined);
 day.composition={boneLb:{value:4,time:20,source:'Manual'}};
 assert.equal(read().value,4);assert.equal(read().scaleLevel,undefined);
}
console.log('PASS: scale categories, source disagreements and manual priority.');

for(const prefix of ['../','../web-test/']){
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const {scaleTable,prepareScaleBatch}=new Function('zoneParts','phoneZone',js.slice(js.indexOf('function csvRows('),js.indexOf('function saveScaleBatch('))+';return {scaleTable,prepareScaleBatch}')((t)=>({date:new Date(t).toLocaleDateString('sv-SE')}),()=>null);
 const parse=(s,options)=>prepareScaleBatch(s,'FITINDEX','lb',options);
 const rows=parse('\uFEFFFITINDEX\r\nReport\r\n\r\nWeigh-in Date (local);Time;Weight (lb);BMI\r\n22/01/2025;9:05 PM;177,2;25,5\r\n22/01/2025;8:03 AM;179,1;25,9');
 assert.equal(rows.length,2);assert.equal(rows[0].date,'2025-01-22');assert.equal(rows[0].value,177.2);
 assert.equal(parse('ID\tWhen\tWeight(lb)\n42\t2025/03/12 09:00\t170')[0].date,'2025-03-12');
 assert.equal(parse('Date of Birth,"Measurement Time (UTC-06:00)",Body Fat (%)\n1990/03/03,"May 1, 2025 8:07 AM",25')[0].date,'2025-05-01');
 const ambiguous='Start,End,Weight(lb)\n2025-01-01,2025-02-01,150';
 assert.equal(scaleTable(ambiguous).dateCol,-1);
 assert.throws(()=>parse(ambiguous),/Choose the column/);
 assert.equal(parse(ambiguous,{dateCol:1})[0].date,'2025-02-01');
 assert.throws(()=>parse('Weight(lb),BMI\n175,26'),/Choose the column/);
 assert.throws(()=>parse('Time,Weight(lb)\n2025-02-30,175'),/Choose the column/);
}
console.log('PASS: prefixed scale exports, split time, alternate separators, ambiguous dates and invalid rows.');

for(const prefix of ['../','../web-test/']){
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const routine={profile:{sex:'male',birthDate:'1980-02-01'},days:{}};
 const code=js.slice(js.indexOf('function profileAgeRange('),js.indexOf('function heightParts('))+js.slice(js.indexOf('const scaleLabels='),js.indexOf('// Metric details are inline'))+js.slice(js.indexOf('function metricRangeModel('),js.indexOf('function metricNode('))+js.slice(js.indexOf('function csvRows('),js.indexOf('async function importScaleCsv('));
 const fn=new Function('routine','profileHeight','num','phoneZone','zoneParts','localStorage','routineKey','routineSave','renderRoutine',code+';return {compositionColor,metricRangeModel,prepareScaleBatch,saveScaleBatch}')(routine,()=>1.75,String,()=>null,()=>({date:'2025-01-01'}),{setItem(){}},'test',()=>{},()=>{});
 const date='2025-01-01',context={weightLb:{value:180,time:1}};
 for(const source of ['Manual','FITINDEX','Health Connect','Google Health','RENPHO','RENPHO + FITINDEX']){
  for(const [key,value,expected] of [['muscleLb',120,'green'],['boneLb',5,'blue'],['bmr',1700,'green'],['skeletalLb',82,'blue'],['proteinLb',31,'green'],['waterLb',90,'green'],['fatMassLb',46,'red'],['musclePct',69,'green'],['bonePct',3.8,'green'],['metAge',49,'orange']]){
   const m={value,source,time:1,scaleLevel:'red'};
   assert.equal(fn.compositionColor(key,m,date,context),expected,key+' '+source);
   assert.ok(fn.metricRangeModel(key,m,date,context).cuts.length);
  }
 }
 routine.compositionRanges={muscleLb:{gl:130,gh:160}};routine.exampleScaleRanges=false;
 assert.equal(fn.compositionColor('muscleLb',{value:120,scaleLevel:'green'},date,context),'green');
 routine.profile.sex='female';
 assert.equal(fn.compositionColor('bmr',{value:1800},date,context),'neutral');
 routine.profile.birthDate='2016-01-01';
 assert.equal(fn.compositionColor('bmi',{value:26},date,context),'neutral');
 const csv='Date,Body Fat (%),Body Fat Status,Weight(lb),Weight color\n2025-01-01,23,Above Avg.,170,blue';
 const rows=fn.prepareScaleBatch(csv,'FITINDEX','lb');
 assert.equal(fn.saveScaleBatch(rows.map(({color,...r})=>r)),2);
 assert.equal(fn.saveScaleBatch(rows),2);
 assert.equal(fn.saveScaleBatch(rows),0);
 assert.equal(routine.days[date].scaleScreens.FITINDEX.bodyFatPct.scaleLevel,'orange');
 assert.equal(routine.days[date].scaleScreens.FITINDEX.weightLb.scaleLevel,'blue');
}
console.log('PASS: uniform metric bands, source labels, profile limits and CSV metadata updates.');

for(const prefix of ['../','../web-test/']){
 const html=readFileSync(new URL(prefix+'index.html',import.meta.url),'utf8');
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const keys='weightLb bodyFatPct visceral fatFreeLb bmi fatMassLb subFat musclePct muscleLb skeletal skeletalLb bonePct boneLb metAge bmr waterPct waterLb protein proteinLb ffmi'.split(' ');
 const fields=new Function(js.slice(js.indexOf('function compositionFields('),js.indexOf('function compositionPut('))+';return compositionFields()')();
 assert.deepEqual(fields.map(row=>row[0]),keys);
 const section=(a,b)=>html.slice(html.indexOf('id="'+a+'"'),html.indexOf('id="'+b+'"'));
 const ids=keys.map(k=>({weightLb:'weightTotal',bodyFatPct:'bodyFatTotal'})[k]||'metric_'+k);
 const tiles=s=>[...s.matchAll(/class="compositionMetric"><strong id="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(tiles(section('compositionGrid','bodyMetricsExtra')),ids.slice(0,4));
 assert.deepEqual(tiles(section('compositionExtra','weightHistory')),ids.slice(4));
}
console.log('PASS: four priority metrics, report order, and calculated FFMI last.');

for(const prefix of ['../','../web-test/']){
 const css=readFileSync(new URL(prefix+'styles.css',import.meta.url),'utf8');
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const paint=new Function(js.slice(js.indexOf('const metricPaint='),js.indexOf('function metricElement('))+';return {...metricPaint,hue:metricHue}')();
 for(const k of 'weightLb bodyFatPct visceral fatFreeLb bmi fatMassLb subFat musclePct muscleLb skeletal skeletalLb bonePct boneLb metAge bmr waterPct waterLb protein proteinLb ffmi'.split(' ')){
  assert.equal(paint.hue(k,'blue'),k==='metAge'?'green':['skeletal','skeletalLb'].includes(k)?'blue':'yellow');
  assert.equal(paint.hue(k,'orange'),'yellow');
  for(const x of ['red','green','neutral'])assert.equal(paint.hue(k,x),x);
 }
 assert.equal(paint.orange,paint.yellow);
 assert.notEqual(paint.blue,paint.yellow);
 for(const name of ['orange','yellow','blue','green','red'])assert.ok(css.includes('[data-level='+name+']{color:'+paint[name]+'}'));
}
console.log('PASS: lower metabolic age is green and low skeletal muscle retains blue.');

for(const prefix of ['../','../web-test/']){
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const code=js.slice(js.indexOf('function updateVersion('),js.indexOf('const finishNativeUpdate='));
 const store=new Map();
 const storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 function loadSettings(version){
  const settings={open:false,scrollTop:0,querySelectorAll:()=>[],showModal(){this.open=true},addEventListener(){}};
  const ui={settings,checkUpdate:{},updateStatus:{classList:{toggle(k,value){ui.happy=value}}}};
  const doc={getElementById:()=>({textContent:'Version '+version}),querySelector:()=>({getAttribute:()=>'app.js?v='+version})};
  const win={ThriveHealth:{postMessage(){}},addEventListener(){}};
  const start=new Function('$','document','window','sessionStorage','location','requestAnimationFrame','setTimeout','clearTimeout',code+';return setupUpdateCheck()');
  ui.reply=start(k=>ui[k],doc,win,storage,{href:'https://example.org/app/index.html'},f=>f(),()=>1,()=>{});
  return ui;
 }
 const initial=loadSettings('1.0.9');
 initial.settings.showModal();initial.settings.scrollTop=32;await initial.checkUpdate.onclick();
 const next=loadSettings('1.0.10');
 assert.ok(next.settings.open&&next.happy);
 assert.equal(next.settings.scrollTop,0);
 assert.match(next.updateStatus.textContent,/Update complete!.*1\.0\.10/);
 assert.equal(store.size,0);
 await next.checkUpdate.onclick();next.reply('Interface is up to date.');
 assert.match(next.updateStatus.textContent,/up to date!/);
 await next.checkUpdate.onclick();next.reply('Update unavailable.');
 assert.equal(next.happy,false);assert.equal(next.settings.open,true);
 assert.equal(loadSettings('1.0.10').settings.open,false);
}
console.log('PASS: manual updates restore Settings once, distinguish success and no change, and retain failure messages.');

for(const prefix of ['../','../web-test/']){
 const html=readFileSync(new URL(prefix+'index.html',import.meta.url),'utf8');
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 assert.match(html,/id="startupSkip"[^>]*>Let's do this!<\/button><span id="startupVersion"[^>]*>Version \d+\.\d+\.\d+<\/span>/);
 assert.match(html,/id="suggestionSubmit"[^>]*>Submit<\/button>/);
 assert.match(html,/id="exactFuelTimer"/);
 assert.doesNotMatch(js,/Save privately|suggestionSaved\.draft/);
 const a=js.indexOf('function baseNextFuel('),b=js.indexOf('function snackTimingWindows(',a);
 const target=new Function('routine','mealCounts','optionalLongDayFueling','plannedMealsComplete',js.slice(a,b)+';return baseNextFuel')({exactFuelTimer:true},()=>({fuel:1,lean:0}),()=>false,()=>false);
 assert.equal(target('2030-01-01',[{time:17*60000}]),167*60000);
}
console.log('PASS: exact fueling mode and single-submit startup interface on both web versions.');

for(const prefix of ['../','../web-test/']){
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 assert.match(js,/<summary>Device Sync<\/summary>/);
 assert.doesNotMatch(js,/Automatic test sync|setupComposition\(\);setupMetricPanels\(\);setupManualHealth\(\)/);
 assert.match(js,/const active=rows\.filter\(row=>row\.state==='open'/);
}

const savedProfile=clone(fresh);savedProfile.routine.profile={birthDate:'1980-02-01',sex:'female'};savedProfile.routine.compositionHeightM=1.68;
const blankProfile=clone(fresh);blankProfile.routine.profile={birthDate:null,sex:null};
const profileMerged=reconcile(savedProfile,blankProfile,clone(savedProfile));
assert.deepEqual(profileMerged.conflicts,[]);assert.equal(profileMerged.value.routine.profile.birthDate,'1980-02-01');assert.equal(profileMerged.value.routine.compositionHeightM,1.68);
const changedProfile=clone(savedProfile);changedProfile.routine.profileEdits={height:200};changedProfile.routine.compositionHeightM=1.7;
const profileUpdate=reconcile(savedProfile,changedProfile,savedProfile);assert.deepEqual(profileUpdate.conflicts,[]);assert.equal(profileUpdate.value.routine.compositionHeightM,1.7);
const clearedProfile=clone(changedProfile);clearedProfile.routine.profileEdits.height=300;delete clearedProfile.routine.compositionHeightM;
const profileClear=reconcile(changedProfile,clearedProfile,changedProfile);assert.deepEqual(profileClear.conflicts,[]);assert.equal(profileClear.value.routine.compositionHeightM,undefined);
console.log('PASS: saved profile survives blank sync, explicit edits and explicit clearing.');

for(const prefix of ['../','../web-test/']){
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const line=js.split('\n').find(line=>line.includes("$('settingsOpen').onclick="));
 const details=[{open:true},{open:true},{open:false}],settings={open:false,scrollTop:90,querySelectorAll:()=>details.filter(d=>d.open),showModal(){this.open=true}},button={};
 new Function('$','settings',line)(()=>button,settings);button.onclick();
 assert.ok(settings.open);assert.equal(settings.scrollTop,0);assert.ok(details.every(d=>!d.open));
}
console.log('PASS: Settings opens with every section collapsed on both builds.');

for(const prefix of ['../','../web-test/']){
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 for(const [origin,suffix] of [['https://appassets.androidplatform.net','.n'],['https://example.org','.w']]){
  const version={textContent:'1.8.19.w'},badge={classList:{contains:()=>false},dataset:{},setAttribute(){}};
  const splashVersion={textContent:''};
  const document={getElementById:id=>({platformBadge:badge,settingsVersion:version,startupVersion:splashVersion})[id]||null};
  new Function('document','location',js.slice(0,js.indexOf('const original=')))(document,{origin});
  assert.equal(version.textContent,'1.8.19'+suffix);
  assert.equal(splashVersion.textContent,'Version 1.8.19');
 }
}
console.log('PASS: native and web version suffixes use the running interface.');


for(const prefix of ['../','../web-test/']){
 const source=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const originalSource=source.match(/const original=\[[^\n]+;/)[0];
 const targetsSource=source.match(/function challengeTargets\(level\)\{[^}]+\}/)[0];
 const api=new Function(originalSource+targetsSource+';return {original,challengeTargets}')();
 assert.equal(api.original.length,30);
 assert.deepEqual(api.challengeTargets(0),[30,10,10,10,10]);
 assert.deepEqual(api.challengeTargets(1),[30,10,10,10,10]);
 assert.deepEqual(api.challengeTargets(2),[45,12,11,10,10]);
 assert.deepEqual(api.challengeTargets(3),[60,14,12,11,15]);
 assert.deepEqual(api.challengeTargets(29),[300,90,40,18,120]);
 assert.ok(source.includes('function baseCount(){return original.length}'));
 assert.ok(source.includes('return challengeTargets(workoutRows()[i]?.level??0)'));
 const supportHtml=readFileSync(new URL(prefix+'index.html',import.meta.url),'utf8');
 assert.ok(supportHtml.includes('id="supportOpen"')&&supportHtml.includes('id="supportDialog"'));
 assert.ok(supportHtml.includes('All contributions are anonymous within Fuel Forward'));
 for(const method of ['paypal','venmo','cashapp','zelle'])assert.ok(supportHtml.includes('data-support-method="'+method+'"'));
 const supportCode=source.slice(source.lastIndexOf('// Support dialog:'));
 assert.ok(supportCode.includes("byId('supportOpen').addEventListener"));
 assert.doesNotMatch(supportHtml,/<script>/);
 const make=()=>({hidden:false,textContent:'',handlers:{},addEventListener(event,fn){this.handlers[event]=fn},setAttribute(){},removeAttribute(){},showModal(){this.open=true},close(){this.open=false}});
 const ids=Object.fromEntries(['supportDialog','supportDetail','supportStatus','supportIdentifier','supportQR','supportInstructions','supportExternal','supportOpen','supportClose','supportCopy'].map(id=>[id,make()]));
 const choices=['paypal','venmo','cashapp','zelle'].map(provider=>({...make(),dataset:{supportMethod:provider}}));
 ids.supportDialog.querySelectorAll=()=>choices;
 const document={readyState:'complete',getElementById:id=>ids[id]};
 new Function('document',supportCode)(document);
 ids.supportOpen.handlers.click();assert.equal(ids.supportDialog.open,true);
 for(let i=0;i<choices.length;i++){
  choices[i].handlers.click();assert.equal(ids.supportQR.hidden,false);
  const method=choices[i].dataset.supportMethod;
  const expected=readFileSync(new URL('../support-qr/'+method+'-qr-cropped.webp',import.meta.url)).toString('base64');
  assert.equal(ids.supportQR.src,'data:image/webp;base64,'+expected);
  assert.equal(ids.supportExternal.hidden,method==='zelle');
 }
 ids.supportClose.handlers.click();assert.equal(ids.supportDialog.open,false);
 assert.ok(!/localStorage|sessionStorage|fetch\(|sendBeacon|XMLHttpRequest/.test(supportCode));
}
console.log('PASS: fixed 30-stage workout targets and external support options on both web surfaces.');

const hoursSaved=clone(fresh);hoursSaved.routine.wakingHours={wake:300,bed:1320};hoursSaved.routine.wakingHoursEditedAt=200;
const hoursMerged=reconcile(hoursSaved,clone(fresh),clone(hoursSaved));assert.deepEqual(hoursMerged.conflicts,[]);assert.deepEqual(hoursMerged.value.routine.wakingHours,{wake:300,bed:1320});
const hoursAuto=clone(hoursSaved);delete hoursAuto.routine.wakingHours;hoursAuto.routine.wakingHoursEditedAt=300;
const hoursCleared=reconcile(hoursSaved,hoursAuto,hoursSaved);assert.deepEqual(hoursCleared.conflicts,[]);assert.equal(hoursCleared.value.routine.wakingHours,undefined);

// Extra selection logs all selected foods once, preserving separate quantities and a single refresh.
for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');
 const start=js.indexOf('function logExtraBatch('),end=js.indexOf('let extraPickerRows=',start);
 const day={snacks:[],condiments:[]},notice={},counts=new Map(),shared=[],partner={active:()=>null,queueFood:(item,kind)=>{shared.push({item,kind});return true}};
 let saves=0,renders=0,alerts=0;
 const batch=new Function('$','routineDay','extraMessages','extraKind','extraSessionCounts','newFoodTime','routineSave','renderRoutine','partnerFood','alertExtras','num','alert',js.slice(start,end)+';return logExtraBatch;')(id=>id==='snackDialog'?{}:notice,()=>day,()=>({over:[]}),'snack',counts,()=>({time:123}),()=>saves++,()=>renders++,partner,()=>alerts++,String,()=>{throw Error('Unexpected alert')});
 assert.equal(batch([{food:{name:'Gum',grams:1},quantity:3},{food:{name:'Cheese',grams:.5},quantity:1}]),true);
 assert.deepEqual(day.snacks.map(x=>[x.name,x.quantity]),[['Gum',3],['Cheese',1]]);
 assert.equal(saves,1);assert.equal(renders,1);assert.equal(alerts,1);assert.equal(day.condiments.length,0);
 assert.equal(batch([{food:{name:'Gum'},quantity:0}]),false);assert.equal(day.snacks.length,2);
 assert.ok(js.includes("check.type='checkbox'"));assert.ok(js.includes("selected.map(x=>({food:x.food,quantity:x.qty.valueAsNumber}))"));
}

// Quantity stepper: one serving per tap, zero deselects; fractional manual servings remain supported.
for(const relative of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(relative,import.meta.url),'utf8');
 const start=js.indexOf('function extraAdjustedQuantity('),end=js.indexOf('function updateExtraSelection(',start);
 const adjust=new Function(js.slice(start,end)+';return extraAdjustedQuantity')();
 let count=1;for(let i=0;i<9;i++)count=adjust(count,1);assert.equal(count,10);assert.equal(adjust(count,-1),9);assert.equal(adjust(1,-1),0);assert.equal(adjust(.25,-1),0);assert.equal(adjust(.25,1),1.25);
 assert.ok(js.includes('x.controls.hidden=true'));assert.ok(js.includes('if(next===0){check.checked=false'));
}

for(const prefix of ['../','../web-test/']){
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8');
 const css=readFileSync(new URL(prefix+'styles.css',import.meta.url),'utf8');
 const html=readFileSync(new URL(prefix+'index.html',import.meta.url),'utf8');
 assert.match(css,/#startupVersion\{[^}]*font-size:13px[^}]*color:#000[^}]*background:none/);
 assert.match(html,/id="bootRecentUpdates"/);
 const delta=js.slice(js.indexOf('function versionDelta('),js.indexOf('function setupUpdateCheck('));
 const src=js.slice(js.indexOf(' function releaseHistoryFromIssues('),js.indexOf(' function showBoot('));
 const {releaseHistoryFromIssues,recentReleaseItems}=new Function(delta+src+';return {releaseHistoryFromIssues,recentReleaseItems}')();
 const items=[{version:'1.10.1',summary:'Future'},{version:'1.9.8',summary:'Older'},{version:'1.9.11',summary:'Current'},{version:'1.9.10',summary:'Previous'},{version:'1.9.9',summary:'Third'},{version:'1.9.10',summary:'Duplicate'}];
 const row={user:{login:'github-actions[bot]'},body:'<!-- ff-release-history-v1 -->\n<!-- ff-release-data:'+JSON.stringify(items)+' -->\n'};
 assert.deepEqual(releaseHistoryFromIssues([{...row,user:{login:'random'}}]),[]);
 assert.deepEqual(recentReleaseItems(releaseHistoryFromIssues([row]),'1.9.11').map(x=>x.summary),['Current','Previous','Third']);
 assert.deepEqual(recentReleaseItems([], '1.9.11'),[]);
 const grouped=[{version:'1.9.12',summary:'splash cleanup',day:'2026-12-16'},{version:'1.9.11',summary:'splash improvements',day:'2026-12-16'},{version:'1.9.10',summary:'donation QR',day:'2026-12-16'},{version:'1.9.9',summary:'payment QR',day:'2026-12-16'},{version:'1.9.8',summary:'Past feature',day:'2026-12-15'},{version:'1.9.13',summary:'Future feature',day:'2026-12-16'}];
 assert.deepEqual(recentReleaseItems(grouped,'1.9.12').map(x=>x.summary),['Simpler splash screen and suggestion acknowledgments','Donation button and QR improvements']);
 assert.deepEqual(recentReleaseItems(grouped,'1.9.14'),[]);
}
console.log('PASS: recent updates use bot release notes, sort versions, reject future releases and preserve the splash fallback.');
