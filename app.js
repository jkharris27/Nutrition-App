// Display the running interface version and platform without changing storage or permissions.
// Keep the settingsVersion element ID for compatibility with older update checkers.
(function(){
 const native=location.origin==='https://appassets.androidplatform.net';
 const badge=document.getElementById('platformBadge'),version=document.getElementById('settingsVersion');
 if(!badge||!version)return;
 const base=version.textContent.match(/\b\d+\.\d+\.\d+\b/)?.[0];
 if(!base)return;
 const test=badge.classList.contains('web-test-badge');
 version.textContent=base+(native?'.n':'.w');
 const splashVersion=document.getElementById('startupVersion');if(splashVersion)splashVersion.textContent='Version '+base;
 badge.dataset.surface=native?'native':'web';
 badge.title=(native?'Native Android app':test?'Web test build':'Web app')+' · '+base;
 badge.setAttribute('aria-label',badge.title);
 if(!test)document.title=native?'Fuel Forward':'Fuel Forward Web';
})();

// The 30-stage challenge adds an introductory workout before the 29 original workouts.
const original=[ [30,10,10,10,10],[30,10,10,10,10],[45,12,11,10,10],[60,14,12,11,15],[60,16,13,11,15],[60,20,14,12,20],[60,22,15,12,20],[60,24,16,13,25],[120,26,17,13,25],[120,30,18,13,30],[120,32,19,13,35],[120,34,20,14,40],[120,40,21,14,45],[120,42,22,15,50],[120,45,23,15,50],[180,48,24,16,50],[180,50,25,16,60],[180,55,26,16,60],[180,58,27,17,60],[180,60,28,17,60],[180,65,29,17,60],[180,68,30,17,60],[240,70,31,18,90],[240,75,32,18,90],[240,77,33,18,90],[240,80,34,18,90],[240,82,35,18,90],[240,84,36,18,90],[240,88,37,18,90],[300,90,40,18,120] ];
const names=['Jumping jacks','Crunches','Push-ups','Donkey kicks','Plank'];const timed=[true,false,false,false,true];const $=id=>document.getElementById(id);const key='step-it-up-v1';const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;const parse=s=>{let [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};const add=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);const utc=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());const diff=(a,b)=>Math.round((utc(a)-utc(b))/86400000);const fmt=(d,opts={month:'short',day:'numeric',year:'numeric'})=>d.toLocaleDateString(undefined,opts);const today=()=>iso(new Date());let state={start:today(),remind:'20:00',logs:{}};try{let s=JSON.parse(localStorage.getItem(key));if(s&&s.start&&s.logs)state=s}catch(e){};function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch(e){$('storageWarning').hidden=false}window.ffRefreshFuelCheckin?.()};function monthEnd(){let d=parse(state.start),last=new Date(d.getFullYear(),d.getMonth()+2,0,12).getDate();return new Date(d.getFullYear(),d.getMonth()+1,Math.min(d.getDate(),last),12)};function baseCount(){return original.length}
// Two independent sessions; either checkbox satisfies its exercise for the daily challenge.
function workoutChecks(entry){return [0,1,2,3,4].map(j=>!!(entry?.checks?.[j]||entry?.checks2?.[j]))}
function workoutComplete(entry){return workoutChecks(entry).every(Boolean)}
function workoutBonus(entry){return [0,1,2,3,4].filter(j=>entry?.checks?.[j]&&entry?.checks2?.[j]).length}
function workoutHasChecks(entry){return workoutChecks(entry).some(Boolean)}
function normalizeWorkout(entry){return {...entry,checks:[0,1,2,3,4].map(j=>!!entry?.checks?.[j]),checks2:[0,1,2,3,4].map(j=>!!entry?.checks2?.[j])}}
function finishWorkout(entry){const l=normalizeWorkout(entry);for(let j=0;j<5;j++)if(!l.checks[j]&&!l.checks2[j])l.checks[j]=true;l.rest=false;return l}
function bonusPerimeter(b,count,isToday=false){
 count=Math.max(0,Math.min(5,count||0));
 if(!isToday&&count<=0)return;
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','day-bonus-ring');
 function ring(color,progress){
   const rect=document.createElementNS(ns,'rect');
   const attrs={x:2,y:2,width:96,height:96,rx:14,pathLength:100,fill:'none',stroke:color,'stroke-width':2.5,'vector-effect':'non-scaling-stroke','stroke-linecap':'butt'};
   if(progress<100)attrs['stroke-dasharray']=progress+' '+(100-progress);
   for(const [k,v] of Object.entries(attrs))rect.setAttribute(k,String(v));
   svg.append(rect);
 }
 if(isToday&&count<5)ring('#f7faf8',100);
 if(count>0)ring('#94ff91',count*20);
 b.append(svg);
}
if(!state.adaptiveVersion){if(!Object.values(state.logs).some(l=>l.rest||workoutHasChecks(l)))state.start=today();state.adaptiveVersion=1}
function workoutPlan(logs,start,current,total){
 let difficulty=0,gap=0,rows=[],day=0;
 const elapsed=Math.max(0,diff(parse(current),parse(start))),limit=Math.max(elapsed+total*2+10,total+10);
 while(day<limit&&difficulty<total){
  const date=iso(add(parse(start),day)),entry=logs[date],past=day<elapsed,actual=day<=elapsed,rest=!!entry?.rest,complete=workoutComplete(entry);
  const level=Math.max(0,Math.min(total-1,Number.isInteger(entry?.levelOverride)?entry.levelOverride:difficulty));
  const missed=past&&!rest&&!complete;
  const next=rest?difficulty:complete?level+1:missed?Math.max(0,level-1):!past?level+1:level;
  const credited=rest?difficulty:complete?level+1:missed?next:level;
  rows.push({stage:level,level,rest,complete,bonus:complete&&!rest?workoutBonus(entry):0,repeat:gap>0,gap,missed,actual,credited});
  difficulty=next;
  if(!rest){if(missed)gap++;else gap=0}
  day++;
 }
 return rows;
}
function workoutRows(){return workoutPlan(state.logs,state.start,today(),baseCount())}
function challengeDayNumber(row){return row.level+1}
function restartLapse(rows,index){
 if(!rows[index]||rows[index].rest||rows[index].complete)return null;
 let first=index;while(first>0&&rows[first-1].missed)first--;
 return index-first>=7?first:null;
}
let restartDismissed='';
function renderRestartChoice(rows){
 const index=diff(parse(today()),parse(state.start)),first=restartLapse(rows,index);
 const lapse=first===null?'':state.start+':'+iso(dateAt(first));
 const dismissKey=key+'-restart-dismissed';
 let dismissed=restartDismissed;try{dismissed=localStorage.getItem(dismissKey)||dismissed}catch(e){}
 let box=$('restartChallengeChoice');
 if(!lapse||dismissed===lapse){if(box)box.hidden=true;return}
 if(!box){
  box=document.createElement('div');box.id='restartChallengeChoice';box.style.marginTop='10px';
  box.innerHTML='<p class="muted" style="margin:0 0 8px">You\u2019ve missed a week of workouts. Restart at Day 1 or continue your challenge?</p><div class="row wrap"><button class="smallButton" type="button" id="continueChallenge">Continue challenge</button><button class="smallButton" type="button" id="restartChallenge">Restart at Day 1</button></div>';
  $('days').after(box);
 }
 box.hidden=false;
 $('continueChallenge').onclick=()=>{restartDismissed=lapse;try{localStorage.setItem(dismissKey,lapse)}catch(e){}box.hidden=true};
 $('restartChallenge').onclick=()=>{
  const date=today();closeTimer();
  if(state.logs[date])state.logs[date]=normalizeWorkout({rest:false});
  state.start=date;$('start').value=date;restartDismissed='';try{localStorage.removeItem(dismissKey)}catch(e){}
  save();selected=0;workoutExpanded=false;calendarExpanded=false;render();
 };
}

function challengePaceState(rows,total){
 const actual=rows.filter(r=>r.actual),credited=actual.at(-1)?.credited??0;
 const progress=Math.min(1,credited/Math.max(1,total));
 const missed=rows.filter(r=>r.missed).length;
 const missedStages=new Set(rows.filter(r=>r.missed).map(r=>r.level)).size;
 return {progress,credited,missed,missedStages,state:progress>=1?'green':missedStages>=3?'red':missedStages>0?'yellow':'green'};
}
function adherenceMeterBackground(progress,state){
 const gray='#87969a',green='#70bd79',yellow='#efc453',red='#ee8078';
 const p=Math.max(0,Math.min(100,100*progress));
 if(state==='neutral')return gray;
 if(p===0)return state==='green'?gray:'linear-gradient(to right,'+(state==='red'?red:yellow)+' 5%,'+gray+' 5%)';
 const colors=state==='red'?[green+' 0%',yellow+' '+p*.45+'%',red+' '+p+'%']:state==='yellow'?[green+' 0%',yellow+' '+p+'%']:[green+' 0%',green+' '+p+'%'];
 return 'linear-gradient(to right,'+colors.join(',')+','+gray+' '+p+'%, '+gray+' 100%)';
}
function renderChallengeMeter(rows,total){
 const m=challengePaceState(rows,total),bar=$('progress');
 bar.style.background=adherenceMeterBackground(m.progress,m.state);
 bar.setAttribute('aria-valuenow',String(Math.round(m.progress*100)));
 bar.setAttribute('aria-valuetext',Math.round(m.progress*100)+'% of challenge progression; '+(m.progress>=1?'challenge complete':m.state==='green'?'on track':m.state==='yellow'?'behind schedule':'significantly behind schedule')+'; '+m.missed+' missed workout days');
}

function count(){return workoutRows().length}
function todayIndex(){return Math.max(0,Math.min(count()-1,diff(parse(today()),parse(state.start))))};let selected=todayIndex(),workoutExpanded=false,calendarExpanded=false;function currentCalendarWeek(n){const start=Math.floor(todayIndex()/7)*7;return {start,end:Math.min(n,start+7)}};function dateAt(i){return add(parse(state.start),i)};function log(i){return normalizeWorkout(state.logs[iso(dateAt(i))]||{rest:false})};function put(i,l){state.logs[iso(dateAt(i))]=l;save()};function challengeTargets(level){return original[Math.max(0,Math.min(original.length-1,level))].slice()}function targets(i){return challengeTargets(workoutRows()[i]?.level??0)};function renderWorkoutControls(row,l,d){let el=$('adaptiveWorkout');if(!el){el=document.createElement('div');el.id='adaptiveWorkout';el.style.cssText='margin:8px 0 12px';el.innerHTML='<p id="difficultyStatus" class="muted"></p><div class="row wrap"><button id="reduceLevel" class="smallButton">Reduce difficulty</button><button id="advanceLevel" class="smallButton">Advance difficulty</button><button id="autoLevel" class="smallButton">Use adaptive level</button></div>';$('status').after(el);const controls=$('workoutSettingsControls');if(controls){controls.append(el);}const change=delta=>{let r=workoutRows()[selected],z=log(selected);if(z.rest||workoutHasChecks(z))return;if(delta===null)delete z.levelOverride;else z.levelOverride=Math.max(0,Math.min(baseCount()-1,r.level+delta));put(selected,z);closeTimer();render()};$('reduceLevel').onclick=()=>change(-1);$('advanceLevel').onclick=()=>change(1);$('autoLevel').onclick=()=>change(null)}$('difficultyStatus').textContent='Difficulty '+(row.level+1)+' of '+baseCount()+(row.repeat?' · Repeat after missed workout':'')+(row.gap>=3?' · Consider reducing difficulty after your break.':'');if($('workoutSettingsDate'))$('workoutSettingsDate').textContent=fmt(d);let locked=l.rest||workoutHasChecks(l)||iso(d)!==today();$('reduceLevel').disabled=locked||row.level===0;$('advanceLevel').disabled=locked||row.level===baseCount()-1;$('autoLevel').disabled=locked||l.levelOverride==null}
function calendarDayStatus(row){if(row.rest)return {className:'rest',label:'Rest day'};if(row.complete)return {className:'done'+(row.bonus===5?' double-done':''),label:row.bonus===5?'Workout completed twice':row.bonus>0?'Workout completed · '+row.bonus+' of 5 bonus exercises':'Workout completed'};if(row.missed)return {className:'missed',label:'Missed workout · challenge extended'};if(row.repeat)return {className:'extended',label:'Repeat workout'};if(row.complete)return {className:'done',label:'Workout completed'};return {className:'',label:'Planned workout'}}
function duration(s){return s<60?`${s} sec`:s%60?`${Math.floor(s/60)} min ${s%60} sec`:`${s/60} min`};function render(){let rows=workoutRows(),n=rows.length;selected=Math.max(0,Math.min(n-1,selected));let l=log(selected),d=dateAt(selected),v=targets(selected),done=challengePaceState(rows,baseCount()).credited; $('range').textContent=`${fmt(parse(state.start))} – ${fmt(dateAt(n-1))} · ${n} days`;$('progressText').textContent=`${done} of ${baseCount()}`;renderChallengeMeter(rows,baseCount());$('dayTitle').textContent=`Challenge Day ${challengeDayNumber(rows[selected])} of ${baseCount()}`;$('dateTitle').textContent=fmt(d,{weekday:'long',month:'long',day:'numeric'});$('status').textContent=l.rest?'Rest day':`${rows[selected].repeat?'Repeating Workout':'Workout'} ${rows[selected].level+1} of ${baseCount()} · ${workoutComplete(l)?(workoutBonus(l)===5?'Completed twice':'Completed'):rows[selected].missed?'Missed workout':rows[selected].repeat?'Repeat after missed workout':iso(d)===today()?'Today’s workout':selected===n-1?'Final workout':'Daily workout'}`;renderWorkoutControls(rows[selected],l,d);$('prev').disabled=selected===0;$('next').disabled=selected===n-1;$('complete').disabled=l.rest||workoutComplete(l);$('rest').textContent=l.rest?'Undo rest day':'Mark rest day';$('exercises').replaceChildren();names.forEach((name,j)=>{let el=document.createElement('div');el.className='exercise';let pair=document.createElement('div');pair.className='exercise-checks';for(const [session,field] of [[1,'checks'],[2,'checks2']]){let c=document.createElement('input');c.type='checkbox';c.checked=l[field][j];c.disabled=l.rest;c.setAttribute('aria-label','Complete '+name+' · session '+session);c.onchange=()=>{let z=log(selected);z[field][j]=c.checked;put(selected,z);render()};pair.append(c)}let text=document.createElement('div');let title=document.createElement('strong');title.textContent=name;let target=document.createElement('div');target.className='target';target.textContent=timed[j]?duration(v[j]):`${v[j]} reps`;text.append(title,target);el.append(pair,text);if(timed[j]){let b=document.createElement('button');b.textContent='Timer';b.disabled=l.rest;b.onclick=()=>startTimer(selected,j,v[j]);el.append(b)}$('exercises').append(el)});$('workoutDay').hidden=!workoutExpanded;const week=currentCalendarWeek(n),showAll=calendarExpanded;const toggle=$('calendarExpand');toggle.disabled=n<=7;toggle.setAttribute('aria-expanded',String(showAll));toggle.setAttribute('aria-label',showAll?'Show current challenge week':'Show full challenge calendar');$('days').replaceChildren();for(let i=showAll?0:week.start;i<(showAll?n:week.end);i++){let z=log(i),b=document.createElement('button'),d=dateAt(i);let status=calendarDayStatus(rows[i]);b.dataset.dayIndex=String(i);b.className='day'+(workoutExpanded&&i===selected?' active':'')+(iso(d)===today()?' today':'')+(status.className?' '+status.className:'');b.innerHTML=`${challengeDayNumber(rows[i])}<small>${fmt(d,{month:'short',day:'numeric'})}</small>`;b.onclick=()=>{const open=!(workoutExpanded&&selected===i);if(!open||selected!==i)closeTimer();selected=i;workoutExpanded=open;render()};b.setAttribute('aria-expanded',String(workoutExpanded&&i===selected));b.setAttribute('aria-controls','workoutDay');if(iso(d)===today())b.setAttribute('aria-current','date');b.setAttribute('aria-label',`Challenge Day ${challengeDayNumber(rows[i])}, ${fmt(d)}, ${status.label}`);b.title=status.label;bonusPerimeter(b,rows[i].complete&&!rows[i].rest?rows[i].bonus:0,iso(d)===today());$('days').append(b)}renderRestartChoice(rows);if($('nutritionDetails'))refreshWorkoutCoaching()}
$('calendarExpand').onclick=()=>{calendarExpanded=!calendarExpanded;if(!calendarExpanded){const week=currentCalendarWeek(count());if(selected<week.start||selected>=week.end){closeTimer();selected=todayIndex();workoutExpanded=false}}render()};$('collapseWorkout').onclick=()=>{closeTimer();workoutExpanded=false;render();$('days').querySelector('[data-day-index="'+selected+'"]')?.focus({preventScroll:true});$('days').scrollIntoView({block:'nearest',behavior:'smooth'})};function moveWorkout(delta){closeTimer();selected=Math.max(0,Math.min(count()-1,selected+delta));const week=currentCalendarWeek(count());if(selected<week.start||selected>=week.end)calendarExpanded=true;workoutExpanded=true;render()}$('prev').onclick=()=>moveWorkout(-1);$('next').onclick=()=>moveWorkout(1);$('complete').onclick=()=>{put(selected,finishWorkout(log(selected)));render()};$('rest').onclick=()=>{let l=log(selected);l.rest=!l.rest;put(selected,l);render()};$('start').value=state.start;let startToday=document.createElement('button');startToday.type='button';startToday.className='wide';startToday.style.marginTop='8px';startToday.textContent='Start challenge today';$('apply').after(startToday);startToday.onclick=()=>{$('start').value=today();$('apply').click()};$('remind').value=state.remind;$('apply').onclick=()=>{let s=$('start').value,t=$('remind').value;if(!s||!t)return;if(s!==state.start){state.start=s;closeTimer()}state.remind=t;save();selected=todayIndex();render()};
let timer=null,interval=null;function closeTimer(){clearInterval(interval);interval=null;timer=null;$('timerCard').hidden=true};function startTimer(i,j,s){closeTimer();timer={i,j,total:s,remaining:s,end:Date.now()+s*1000,running:true,finished:false};$('timerCard').hidden=false;$('timerName').textContent=`Day ${challengeDayNumber(workoutRows()[i])} · ${names[j]}`;$('timerMsg').textContent='';$('pause').textContent='Pause';$('pause').disabled=false;tick();interval=setInterval(tick,200);$('timerCard').scrollIntoView({behavior:'smooth',block:'nearest'})};function tick(){if(!timer)return;if(timer.running)timer.remaining=Math.max(0,Math.ceil((timer.end-Date.now())/1000));let s=timer.remaining;$('clock').textContent=`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;if(s===0&&!timer.finished){timer.running=false;timer.finished=true;clearInterval(interval);$('pause').disabled=true;$('timerMsg').textContent='Time complete. Mark the exercise done above when ready.';if(navigator.vibrate)navigator.vibrate([200,100,200])}};$('pause').onclick=()=>{if(!timer||timer.finished)return;if(timer.running){timer.running=false;$('pause').textContent='Resume'}else{timer.running=true;timer.end=Date.now()+timer.remaining*1000;$('pause').textContent='Pause'}tick()};$('resetTimer').onclick=()=>{if(timer)startTimer(timer.i,timer.j,timer.total)};$('closeTimer').onclick=closeTimer;
function download(name,type,text){if(window.ThriveHealth){window.ThriveHealth.postMessage(JSON.stringify({action:'export',name,mime:type,text}));return}let u=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};const stamp=(d,t)=>iso(d).replaceAll('-','')+'T'+t.replace(':','')+'00';$('calendar').onclick=()=>{let s=$('remind').value||state.remind;if(!s)return;state.remind=s;save();let lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Fuel Forward//Workout Reminder//EN','CALSCALE:GREGORIAN'];for(let i=0;i<count();i++){let d=dateAt(i),t=targets(i),desc=names.map((n,j)=>n+' '+(timed[j]?duration(t[j]):t[j]+' reps')).join(' / ');let dt=stamp(d,s);lines.push('BEGIN:VEVENT',`UID:step-it-up-${state.start}-${i}@local`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')}`,`DTSTART:${dt}`,'DURATION:PT15M',`SUMMARY:Fuel Forward - Day ${challengeDayNumber(workoutRows()[i])}`,`DESCRIPTION:${desc}`,'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:Time for your daily workout','END:VALARM','END:VEVENT')}lines.push('END:VCALENDAR');let folded=lines.map(l=>l.match(/.{1,73}/g).join('\r\n ')).join('\r\n')+'\r\n';download('step-it-up-reminders.ics','text/calendar',folded)};$('csv').onclick=()=>{let rows=[['Date','Day','Status',...names.map(n=>n+' target'),...names.map(n=>n+' completed'),...names.map(n=>n+' session 1'),...names.map(n=>n+' session 2')]];for(let i=0;i<count();i++){let l=log(i);rows.push([iso(dateAt(i)),challengeDayNumber(workoutRows()[i]),l.rest?'Rest':workoutComplete(l)?'Complete':workoutHasChecks(l)?'Partial':'Not completed',...targets(i),...workoutChecks(l).map(x=>x?'Yes':'No'),...l.checks.map(x=>x?'Yes':'No'),...l.checks2.map(x=>x?'Yes':'No')])}download('step-it-up-log.csv','text/csv',rows.map(r=>r.join(',')).join('\r\n'))};render();save();

// Daily routine, independent of workout start and reset.
let partnerFood;
const routineKey='step-it-up-routine-v1';
let routine={days:{},goal:8000,waterGoal:64,notified:{},snackFavorites:[]};try{let r=JSON.parse(localStorage.getItem(routineKey));if(r&&r.days)routine={...routine,...r}}catch(e){}
routine.extraLimits=routine.extraLimits||{snack:null,condiment:null,carb:null};routine.extraFoods=routine.extraFoods||{snack:[...new Set(routine.snackFavorites)].map(name=>({name,serving:"",grams:null})),condiment:[]};
// Representative plain liquid creamer / half-and-half single; not for sweetened flavored creamer.
const defaultCreamer={name:"Coffee creamer",serving:"1 packet or pod",grams:0.4,calories:10,fat:1,protein:0.3,estimated:true};
const creamerIndex=routine.extraFoods.condiment.findIndex(food=>food.name.trim().toLowerCase()==="coffee creamer");
if(creamerIndex>=0&&routine.extraFoods.condiment[creamerIndex].serving==="1 small packet"&&routine.extraFoods.condiment[creamerIndex].grams==null)routine.extraFoods.condiment[creamerIndex]={...defaultCreamer};
// Generic individually wrapped natural cheese stick, with representative nutrition.
const defaultCheese={name:"Cheese stick",serving:"1 stick (~25 g)",grams:0.5,calories:85,fat:6.5,protein:6,estimated:true};
const cheeseIndex=routine.extraFoods.snack.findIndex(food=>["string cheese","cheese stick"].includes(food.name.trim().toLowerCase()));
if(cheeseIndex>=0&&routine.extraFoods.snack[cheeseIndex].grams==null&&!routine.extraFoods.snack[cheeseIndex].serving)routine.extraFoods.snack[cheeseIndex]={...defaultCheese};
// Package-specific favorites. Keep user-customized entries and all historical logs.
const exactNuts=[
{name:"Blue Diamond Smokehouse Almonds",serving:"1 packet (1.5 oz / 43 g)",grams:7,calories:260,fat:23,protein:9,fiber:4,estimated:false,source:"https://smartlabel.labelinsight.com/product/6127128/nutrition"},
{name:"Planters Dry Roasted Peanuts",serving:"1 packet (1.75 oz / 49 g)",grams:9,calories:290,fat:24,protein:13,fiber:4,estimated:false,source:"https://www.instacart.com/products/17313527-planters-dry-roasted-peanuts-1-75-oz"}
];
routine.extraFoods.snack=routine.extraFoods.snack.filter(food=>!(food.name.trim().toLowerCase()==="small bag of nuts"&&((food.estimated===true&&food.grams===8&&food.calories===275&&food.serving==="1 bag (1.5–1.75 oz)")||(food.grams==null&&!food.serving))));
// Mentos Pure Fresh sugar-free gum; US SmartLabel lists 1 g total carbohydrate per piece across common flavors.
const defaultMentos={name:"Mentos gum",serving:"1 piece",grams:1,estimated:false,source:"https://smartlabel.labelinsight.com/product/6701751/"};
const gumIndex=routine.extraFoods.snack.findIndex(food=>["gum","mentos gum"].includes(food.name.trim().toLowerCase()));
if(gumIndex>=0&&routine.extraFoods.snack[gumIndex].grams==null&&!routine.extraFoods.snack[gumIndex].serving)routine.extraFoods.snack[gumIndex]={...defaultMentos};
if(Array.isArray(routine.removedFavorites)){
 for(const kind of ['snack','condiment'])routine.extraFoods[kind]=routine.extraFoods[kind].filter(food=>!routine.removedFavorites.includes(favoriteKey(kind,food.name)));
}
removeRetiredSnack();
function routineSave(){clearAdaptiveCache();try{localStorage.setItem(routineKey,JSON.stringify(routine))}catch(e){$('storageWarning').hidden=false}}
const meals=[{name:'Meal 1',lo:360,hi:390},{name:'Meal 2',lo:540,hi:600},{name:'Meal 3',lo:720,hi:750},{name:'Meal 4',lo:870,hi:900},{name:'Meal 5',lo:1050,hi:1080},{name:'Meal 6',lo:1230,hi:1230}];
const preferred=[390,540,720,870,1050,1230];
// Adaptive pacing learns timing, never lowers targets or carries yesterday's penalty.
function adaptiveMedian(values){const a=values.filter(Number.isFinite).sort((x,y)=>x-y);return a.length?(a[(a.length-1)>>1]+a[a.length>>1])/2:null}
function adaptiveRecentDays(days,day){return Object.keys(days).filter(d=>d<day&&d>=iso(add(parse(day),-30))).sort().slice(-30)}
function adaptiveMinute(item){if(!Number.isFinite(item?.time))return null;try{const p=zoneParts(item.time,item.zone||phoneZone());return p.h*60+p.m}catch(e){return null}}
function adaptiveSchedule(days,day,manual){
 const dates=adaptiveRecentDays(days,day),first=[],last=[],fuelStart=[];
 for(const date of dates){
  const d=days[date],f=(d.fuel||[]).map(adaptiveMinute).filter(Number.isFinite).sort((a,b)=>a-b);
  const events=[...f,...(d.water||[]).map(adaptiveMinute).filter(Number.isFinite)].filter(m=>m>=180&&m<=1439).sort((a,b)=>a-b);
  if(events.length>=4&&events.at(-1)-events[0]>=600){first.push(events[0]);last.push(events.at(-1))}
  if(f.length>=5&&f[0]>=240&&f[0]<=720)fuelStart.push(f[0]);
 }
 const valid=Number.isFinite(manual?.wake)&&Number.isFinite(manual?.bed)&&manual.wake>=0&&manual.bed<=1439&&manual.bed-manual.wake>=480;
 const round=n=>Math.round(n/15)*15;
 let wake=valid?manual.wake:first.length>=5?Math.max(240,Math.min(600,round(adaptiveMedian(first)-45))):360;
 let bed=valid?manual.bed:last.length>=5?Math.min(1439,Math.max(1200,round(adaptiveMedian(last)+45))):1320;
 if(bed-wake<720&&!valid)bed=Math.min(1439,wake+720);
 return {wake,bed,firstFuel:!valid&&fuelStart.length>=5?Math.max(wake,Math.min(bed-720,round(adaptiveMedian(fuelStart)))):Math.max(wake,Math.min(bed-720,wake+60)),learned:!valid&&first.length>=5,manual:valid};
}
function adaptivePosition(schedule,minute){return Math.max(0,Math.min(100,100*(minute-schedule.wake)/Math.max(1,schedule.bed-schedule.wake)))}
function adaptiveExpected(days,day,kind,minute,schedule,goal,stepSamples={}){
 const linear=adaptivePosition(schedule,minute);
 if(linear<=0||linear>=100||!(goal>0))return linear;
 const fractions=[];
 for(const date of adaptiveRecentDays(days,day)){
  const d=days[date];
  if(kind==='water'){
   const events=(d.water||[]).filter(x=>Number.isFinite(x.oz)&&x.oz>0).map(x=>({m:adaptiveMinute(x),n:x.oz})).filter(x=>Number.isFinite(x.m));
   const total=events.reduce((n,x)=>n+x.n,0);
   if(events.length<3||total<goal*.9)continue;
   fractions.push(events.filter(x=>x.m<=minute).reduce((n,x)=>n+x.n,0)/total);
  }else{
   const points=Object.entries(stepSamples[date]||{}).map(([m,n])=>({m:Number(m),n})).filter(x=>Number.isFinite(x.m)&&Number.isFinite(x.n)&&x.n>=0).sort((a,b)=>a.m-b.m);
   const total=d.steps;
   if(!Number.isFinite(total)||total<goal*.85||points.length<4||points.at(-1).m<schedule.bed-90||points.at(-1).n<total*.9||points[0].m>schedule.wake+240)continue;
   let previous={m:schedule.wake,n:0},next=null;
   for(const x of points){if(x.m<=minute)previous=x;else{next=x;break}}
   if(!next)next={m:Math.max(schedule.bed,previous.m+1),n:total};
   const ratio=Math.max(0,Math.min(1,(minute-previous.m)/Math.max(1,next.m-previous.m)));
   fractions.push(Math.max(0,Math.min(1,(previous.n+(next.n-previous.n)*ratio)/total)));
  }
 }
 if(fractions.length<5)return linear;
 // Blend successful-day patterns with a baseline; the endpoint remains the full goal.
 const learned=100*adaptiveMedian(fractions);
 return Math.max(0,Math.min(100,linear*.30+learned*.70));
}
var adaptiveCacheOwner,adaptiveScheduleCache,adaptivePaceCache;
function clearAdaptiveCache(){adaptiveCacheOwner=null;adaptiveScheduleCache=null;adaptivePaceCache=null}
function ensureAdaptiveCache(){if(adaptiveCacheOwner!==routine||!adaptiveScheduleCache){adaptiveCacheOwner=routine;adaptiveScheduleCache=new Map();adaptivePaceCache=new Map()}}
function dailySchedule(day){ensureAdaptiveCache();if(!adaptiveScheduleCache.has(day))adaptiveScheduleCache.set(day,adaptiveSchedule(routine.days,day,routine.wakingHours));return adaptiveScheduleCache.get(day)}
function localPaceMinute(day,now){const d=new Date(now),date=iso(d);return date<day?-1:date>day?1440:d.getHours()*60+d.getMinutes()+d.getSeconds()/60}
function dailyPosition(day,now=Date.now()){return adaptivePosition(dailySchedule(day),localPaceMinute(day,now))}
function learnedPace(day,kind,now,goal){
 const schedule=dailySchedule(day),minute=Math.floor(localPaceMinute(day,now)),key=[day,kind,minute,goal].join(':');
 if(adaptivePaceCache.size>40)adaptivePaceCache.clear();
 if(!adaptivePaceCache.has(key))adaptivePaceCache.set(key,adaptiveExpected(routine.days,day,kind,minute,schedule,goal,kind==='steps'?readAdaptiveSteps():{}));
 return adaptivePaceCache.get(key);
}
function readAdaptiveSteps(){try{return JSON.parse(localStorage.getItem('ff-step-pacing-v1')||'{}')||{}}catch(e){return {}}}
function rememberAdaptiveSteps(day,count,time){
 if(day!==today()||!Number.isFinite(count)||!Number.isFinite(time))return;
 const minute=Math.floor(localPaceMinute(day,time)/30)*30;
 if(minute<0||minute>1439)return;
 const history=readAdaptiveSteps(),points=history[day]||(history[day]={});
 points[minute]=count;
 for(const date of Object.keys(history))if(date<iso(add(parse(day),-30)))delete history[date];
 try{localStorage.setItem('ff-step-pacing-v1',JSON.stringify(history));adaptivePaceCache?.clear()}catch(e){}
}
function preferredForDay(day){const start=dailySchedule(day).firstFuel;return Array.from({length:6},(_,i)=>start+i*150)}

const phoneZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
function zoneParts(t,z){const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:z,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t)).map(x=>[x.type,x.value]));return {date:p.year+'-'+p.month+'-'+p.day,h:+p.hour,m:+p.minute,s:+p.second}}
function zoneStamp(date,h,m,z){const [y,mo,d]=date.split('-').map(Number),desired=Date.UTC(y,mo-1,d,h,m);let t=desired;for(let i=0;i<5;i++){let p=zoneParts(t,z),[a,b,c]=p.date.split('-').map(Number),delta=desired-Date.UTC(a,b-1,c,p.h,p.m,p.s);if(!delta)return t;t+=delta}throw Error('This local time does not exist in the selected time zone.')}
function foodDay(day){let d=routine.days[day]||(routine.days[day]={fuel:[],steps:0});d.snacks=Array.isArray(d.snacks)?d.snacks:[];d.condiments=Array.isArray(d.condiments)?d.condiments:[];d.fuel=d.fuel||[];d.water=Array.isArray(d.water)?d.water:[];if(d.fuel.some(v=>typeof v==='number'))d.fuel=d.fuel.map((v,i)=>typeof v==='number'?{time:v,type:i===4?'lean':'fuel'}:v);for(let arr of [d.fuel,d.snacks,d.condiments])arr.sort((a,b)=>a.time-b.time);return d}
function activeFoodDate(){let now=Date.now(),day=today(),zone=phoneZone(),a=routine.activeFood;let prior=a?.day;if(prior&&prior!==day){let d=foodDay(prior),last=d.fuel.at(-1);if(last&&now-last.time>=0&&now-last.time<4*3600000&&!plannedMealsComplete(d.fuel)&&(a.zone!==zone||a.carry)){if(a.zone!==zone||!a.carry){routine.activeFood={day:prior,zone,carry:true};routineSave()}return prior}}if(!a||a.day!==day||a.zone!==zone){routine.activeFood={day,zone,carry:false};routineSave()}return day}
function routineDay(){return foodDay(activeFoodDate())}
for(const date of Object.keys(routine.days)){let d=foodDay(date);for(const item of [...d.fuel,...d.snacks,...d.condiments])if(!item.zone){item.zone=phoneZone();item.localDate=zoneParts(item.time,item.zone).date;item.zoneEstimated=true}}routineSave();
function entryZone(x){return x.zone||phoneZone()}
function originalLabel(x){return new Date(x.time).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit',timeZone:entryZone(x),...(x.zone&&x.zone!==phoneZone()?{timeZoneName:'short'}:{})})}
function newFoodTime(){let time=Date.now(),zone=phoneZone();return {time,zone,localDate:zoneParts(time,zone).date}}
function mealCounts(logs){return {fuel:logs.filter(x=>x.type==='fuel').length,lean:logs.filter(x=>x.type==='lean').length}}
function nextName(logs){let c=mealCounts(logs);return c.fuel>=5?'Lean & Green':c.lean>=2?'fueling':c.lean>=1?'fueling':'meal'}
function plannedMealsComplete(logs){let c=mealCounts(logs);return c.fuel>=5&&c.lean>=1||c.fuel>=4&&c.lean>=2}
function optionalLongDayFueling(logs){const c=mealCounts(logs);return c.fuel>=5&&c.lean===1}
function eligibleLongDayFuelings(logs){
 const ordered=logs.filter(x=>Number.isFinite(x.time)).slice().sort((a,b)=>a.time-b.time);
 let fuel=0,lean=0,eligible=0;
 for(let i=0;i<ordered.length;i++){
  const x=ordered[i];
  if(x.type==='fuel'){
   if(fuel>=5&&lean===1&&i>0&&x.time-ordered[i-1].time>=120*60000)eligible+=Math.min(1,x.quantity??1);
   fuel++;
  }else if(x.type==='lean')lean++;
 }
 return eligible;
}
function mealName(logs,j){let x=logs[j];return x.type==='lean'?'Lean & Green':'Fueling '+logs.slice(0,j+1).filter(y=>y.type==='fuel').length}
function dayTime(day,minutes){let d=parse(day);d.setHours(0,minutes,0,0);return d.getTime()}
function baseNextFuel(day,logs){let c=mealCounts(logs),i=Math.min(5,Math.max(Math.min(c.fuel,5)+Math.min(c.lean,1),Math.min(c.fuel,4)+Math.min(c.lean,2)));if(optionalLongDayFueling(logs))return logs.at(-1).time+150*60000;if(plannedMealsComplete(logs))return null;if(!logs.length)return dayTime(day,preferredForDay(day)[0]);let entry=logs.at(-1),last=entry.time,ideal=last+150*60000;if(routine.exactFuelTimer===true)return ideal;let lo=last+120*60000,hi=last+180*60000,m=meals[i],candidates=[],z=entryZone(entry),p=zoneParts(last,z),base=last-(p.m%30)*60000-p.s*1000-(last%1000);for(let t=base;t<=hi;t+=30*60000){if(t>=lo)candidates.push(t)}let pool=candidates;return pool.sort((a,b)=>Math.abs(a-ideal)-Math.abs(b-ideal)||a-b)[0]||ideal}
function snackTimingWindows(snacks,after=-Infinity,through=Infinity){
 const known=v=>Number.isFinite(v)&&v>=0;
 const list=(snacks||[]).filter(x=>Number.isFinite(x.time)&&x.time>=after&&x.time<=through).slice().sort((a,b)=>a.time-b.time);
 const groups=[];
 for(const x of list){
  const q=Number.isFinite(x.quantity)&&x.quantity>0?x.quantity:1;
  const carb=known(x.grams)?x.grams:0,protein=known(x.protein)?x.protein:0,fat=known(x.fat)?x.fat:0;
  const energy=known(x.calories)?x.calories:4*(carb+protein)+9*fat;
  if(!energy&&!carb&&!protein)continue;
  let g=groups.at(-1);
  if(!g||x.time-g.start>30*60000){g={start:x.time,end:x.time,carbs:0,protein:0,calories:0};groups.push(g)}
  g.end=x.time;g.carbs+=carb*q;g.protein+=protein*q;g.calories+=energy*q;
 }
 return groups.map(g=>{
  // App scheduling heuristic; not a physiological digestion or ketosis prediction.
  const strength=Math.max(g.calories/110,g.protein/10,g.carbs/15);
  const minimum=strength>=1?120:strength>=.65?60:0;
  const interval=strength>=1?150:strength>=.65?90:0;
  return {...g,strength,earliest:g.end+minimum*60000,target:g.end+interval*60000,minimum,interval};
 }).filter(g=>g.interval>0);
}
function snackAdjustedTarget(base,logs,snacks){
 if(base===null)return {target:null,earliest:null,shifted:false};
 const last=logs.at(-1)?.time??-Infinity;
 const windows=snackTimingWindows(snacks,last);
 const adjusted=Math.max(base,...windows.map(g=>g.target));
 return {target:adjusted,earliest:Math.max(...windows.map(g=>g.earliest),-Infinity),shifted:adjusted>base};
}
function snackTimingAssessment(logs,snacks,normalTarget){
 let debt=0,activeEarly=0;const effectiveGaps=[];
 for(let i=0;i<logs.length;i++){
  const meal=logs[i],prev=logs[i-1],before=logs.slice(0,i);
  const windows=snackTimingWindows(snacks,prev?.time??-Infinity,meal.time);
  const target=normalTarget(before), adjusted=snackAdjustedTarget(target,before,(snacks||[]).filter(x=>x.time<=meal.time));
  const early=Math.max(0,...windows.map(g=>(g.earliest-meal.time)/60000));
  debt*=.5;
  if(early>0){debt+=early;activeEarly=early}else activeEarly=0;
  if(prev){
   const gap=(meal.time-prev.time)/60000;
   // A longer meal-to-meal interval caused by a substantial snack is not a late meal.
   effectiveGaps.push(adjusted.shifted&&meal.time>=adjusted.earliest&&meal.time<=adjusted.target+30*60000?Math.min(gap,180):gap);
  }
 }
 return {debt,activeEarly,effectiveGaps};
}
function nextFuel(day,logs,snacks=[]){return snackAdjustedTarget(baseNextFuel(day,logs),logs,snacks).target}

const timeLabel=t=>new Date(t).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
function countdown(ms){let n=Math.max(0,Math.ceil(ms/1000));return [Math.floor(n/3600),Math.floor(n%3600/60),n%60].map(x=>String(x).padStart(2,'0')).join(':')}
let lastRoutineDate='',lastFoodDate='',lastZone='',historyDate=null;
function homeWidgetSnapshot(d,local,target,now,goal,waterGoal,day){
 const counts=mealCounts(d.fuel),optional=optionalLongDayFueling(d.fuel);
 const available=['Health Connect','Manual','Google Health'].includes(local.stepSource)&&Number.isFinite(local.steps);
 const water=(local.water||[]).reduce((n,x)=>n+(Number.isFinite(x.oz)?Math.max(0,x.oz):0),0);
 return {action:'homeWidgetSnapshot',day,target:target??0,optional,kind:optional?'fueling':plannedMealsComplete(d.fuel)?'complete':nextName(d.fuel),fuel:counts.fuel,lean:counts.lean,fuelGoal:counts.lean>=2?4:5,leanGoal:counts.lean>=2?2:1,steps:available?Math.max(0,Math.round(local.steps)):-1,stepGoal:goal,water:Math.round(water*10)/10,waterGoal,updated:now};
}
function widgetDashboardFields(s,day,local,now){
 const position=dailyPosition(s.day,now),available=s.steps>=0,stepExpected=learnedPace(s.day,'steps',now,s.stepGoal),waterExpected=learnedPace(s.day,'water',now,s.waterGoal);
 const steps=stepPaceState(available?s.steps:0,s.stepGoal,stepExpected,available);
 const water=waterPaceState(s.water,s.waterGoal,waterExpected);
 const rows=workoutRows(),challenge=challengePaceState(rows,baseCount());
 const index=diff(parse(s.day),parse(state.start)),entry=state.logs[s.day],scheduled=index>=0&&index<rows.length;
 const workout=!scheduled||entry?.rest?'neutral':workoutComplete(entry)?'green':position>=100?'red':position>=80?'yellow':'green';
 const stale=available&&['Health Connect','Google Health'].includes(local.stepSource)&&Number.isFinite(local.stepsReadAt)&&now-local.stepsReadAt>30*60000;
 const overall=overallDayState(overallFuelLoss,overallPaceLoss(s.water,s.waterGoal,waterExpected),overallPaceLoss(available&&!stale?s.steps:null,s.stepGoal,stepExpected),overallWorkoutLoss(entry,scheduled,position),position);
 const weight=Object.keys(routine.days).filter(d=>d<=s.day).sort().map(d=>({date:d,value:compositionDay(d,routine.days[d]).weightLb?.value})).filter(x=>Number.isFinite(x.value)&&x.value>0);
 const latest=weight.at(-1),recent=weight.filter(x=>x.date>=iso(add(parse(s.day),-29)));
 const coach=id=>{const el=$(id);return el&&!el.hidden?el.textContent:''};
 return {...s,fuelProgress:nutritionDayPosition(day,now,day),fuelState:overallFuelState,stepsProgress:position,stepsState:steps.state,waterProgress:position,waterState:water.state,challengeProgress:challenge.progress*100,challengeState:challenge.state,overallProgress:position,overallState:overall.state,overallSeverity:overall.severity,
 weight:latest?.value??null,weightDate:latest?.date??'',weightTrend:coach('coachWeight'),weightSeries:recent.map(x=>x.value),coach:[coach('coachFuel'),coach('coachWater'),coach('coachActivity')].filter(Boolean)};
}
function publishHomeWidget(day,d,target,now){
 if(!window.ThriveHealth)return;
 try{const localDay=today(),local=foodDay(localDay);window.ThriveHealth.postMessage(JSON.stringify(widgetDashboardFields(homeWidgetSnapshot(d,local,target,now,routine.goal,routine.waterGoal,localDay),day,local,now)))}catch(e){}
}
function renderRoutine(){let day=activeFoodDate(),d=foodDay(day),i=d.fuel.length,target=nextFuel(day,d.fuel,d.snacks),now=Date.now(),complete=plannedMealsComplete(d.fuel),optional=optionalLongDayFueling(d.fuel);$('fuelBar').hidden=true;$('fuelLabel').textContent=optional?'Next, if still awake':complete?'Daily fuelings complete':'Next: '+nextName(d.fuel);$('fuelTarget').textContent=target===null?'':timeLabel(target);$('fuelCountdown').textContent=target===null?'✓':now>=target?(optional?'Optional':'Due now'):countdown(target-now);$('fuelNow').disabled=false;$('leanNow').disabled=false;$('fuelNow').textContent='Fueling';renderExtras(d);
renderFoodHistory(day);syncFuelAlarm();publishHomeWidget(day,d,target,now);
 let local=today(),stepsDay=foodDay(local);renderStepMeter(stepsDay,local,now);lastRoutineDate=local;renderDailyTracking(stepsDay);renderWaterHistory();lastZone=phoneZone();lastFoodDate=day;
}
// Project future rows from the same next-meal target used by the countdown.
function futureMealTarget(target,offset){return target+offset*150*60000}
function partnerSyncLabel(item){
 if(item.sharePending)return 'Queued by me';
 if(item.awaitingPartner)return 'Sent · Waiting';
 if(item.sharedDirection==='outgoing')return '✓ Synced by me';
 if(item.sharedDirection==='incoming')return '✓ Synced to me';
 return '✓ Synced';
}
function renderFoodHistory(activeDay){
 $('foodHistoryDate').onchange=()=>{historyDate=$('foodHistoryDate').value||null;renderFoodHistory(activeFoodDate())};$('foodHistoryToday').onclick=()=>{historyDate=null;renderFoodHistory(activeFoodDate())};$('addPastFood').onclick=()=>editFoodEntry(null,null,historyDate||activeFoodDate());
 let day=historyDate||activeDay,d=foodDay(day),c=mealCounts(d.fuel),target=nextFuel(day,d.fuel,d.snacks),n=Math.max(Math.min(c.fuel,5)+Math.min(c.lean,1),Math.min(c.fuel,4)+Math.min(c.lean,2));$('foodHistoryDate').max=today()>activeDay?today():activeDay;$('foodHistoryDate').value=day;
 renderNutritionMeter(d,routine.extraLimits,day,activeDay);
 $('fuelList').replaceChildren();let events=d.fuel.map((x,j)=>({label:'✓ '+mealName(d.fuel,j)+(x.name?' · '+productName(x.name):''),kind:'fuel',item:x,list:d.fuel})).concat(d.snacks.map(x=>({label:'Snack · '+productName(x.name),kind:'snack',item:x,list:d.snacks})),d.condiments.map(x=>({label:'Condiment · '+productName(x.name),kind:'condiment',item:x,list:d.condiments}))).sort((a,b)=>a.item.time-b.item.time);
 for(let event of events){let row=document.createElement('div');row.className='fuelRow'+(event.kind==='fuel'?'':' snackRow');let a=document.createElement('span'),b=document.createElement('small');a.textContent=event.label+((event.item.quantity??1)!==1?' · '+num(event.item.quantity)+' servings':'');b.textContent=originalLabel(event.item)+(event.item.zoneEstimated?' *':'');if(event.item.zoneEstimated)b.title='Original time zone was not recorded; current zone was assumed during update.';row.append(a);
 if(event.item.sharedId){const tag=document.createElement('small');tag.className='syncPill';tag.textContent=partnerSyncLabel(event.item);row.append(tag)}
 row.append(b);row.tabIndex=0;row.setAttribute('role','button');row.style.cursor='pointer';row.onclick=()=>editFoodEntry(event.item,event.list,day);row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();row.click()}};$('fuelList').append(row)}
 if(day===activeDay&&!plannedMealsComplete(d.fuel)){for(let j=n;j<meals.length;j++){let row=document.createElement('div');row.className='fuelRow'+(j===n?' current':'');let a=document.createElement('span'),b=document.createElement('small');a.textContent=j===n?'Next '+nextName(d.fuel):meals[j].name;b.textContent=timeLabel(futureMealTarget(target,j-n))+(j===n?' target':' estimated');row.append(a,b);$('fuelList').append(row)}}else if(!events.length){$('fuelList').textContent='No food logged for this date.'}
}
let lastMeterMinute=-1;
function fuelTick(){let day=activeFoodDate(),d=foodDay(day),i=d.fuel.length,target=nextFuel(day,d.fuel,d.snacks),now=Date.now();if(lastRoutineDate!==today()||lastFoodDate!==activeFoodDate()||lastZone!==phoneZone())renderRoutine();let minute=Math.floor(now/60000);if(lastMeterMinute!==minute){lastMeterMinute=minute;syncFuelAlarm();const shown=historyDate||day;renderNutritionMeter(foodDay(shown),routine.extraLimits,shown,day);renderStepMeter(foodDay(today()),today(),now);renderWaterMeter(foodDay(today()),today(),now);publishHomeWidget(day,d,target,now)}if(target===null)return;$('fuelCountdown').textContent=now>=target?(optionalLongDayFueling(d.fuel)?'Optional':'Due now'):countdown(target-now);if(!nativeFuelAlarms&&Date.now()-fuelAlarmStartup>2000)browserFuelAlarm(target,now,d);}
function recordMeal(type,food=null,quantity=1,sharedId=null){let d=routineDay(),c=mealCounts(d.fuel);if((type==='fuel'?(!optionalLongDayFueling(d.fuel)&&(c.fuel>=5||c.lean>=2&&c.fuel>=4)):c.lean>=2||c.fuel>=5&&c.lean>=1)&&!confirm('This is beyond your planned daily meals. Record it anyway?'))return;if(d.fuel.length&&Date.now()-d.fuel.at(-1).time<60000&&!confirm("Another meal was logged within the last minute. Log this meal too?"))return;d.fuel.push({...(sharedId?{sharedId}:{}),...(food||{}),...(food?{quantity}:{}),...newFoodTime(),type});d.fuel.sort((a,b)=>a.time-b.time);if(food)rememberProduct(type,food);routineSave();renderRoutine();return true}$('fuelNow').onclick=()=>recordMeal('fuel');$('leanNow').onclick=()=>recordMeal('lean');
function editFoodEntry(item,list,day){
 let dlg=document.createElement('dialog'),z=item?entryZone(item):phoneZone(),p=zoneParts(item?.time??Date.now(),z),originalKind=item?(list===foodDay(day).fuel?item.type:list===foodDay(day).snacks?'snack':'condiment'):'fuel';
 dlg.innerHTML='<form><h2>'+ (item?'Edit logged food':'Add missed food')+'</h2><label>Food type<select name="kind" style="width:100%"><option value="fuel">Fueling</option><option value="lean">Lean &amp; Green</option><option value="snack">Snack / gum</option><option value="condiment">Condiment</option></select></label><div data-extra><label>Food name<input name="food" style="width:100%"></label><label>Total carbs per serving (g)<input name="grams" type="number" min="0" step="0.1" placeholder="Unknown" style="width:100%"></label></div><label>Date<input name="date" type="date" required></label><label>Time<input name="time" type="time" required></label><label>Time zone<input name="zone" list="entryZones" required style="width:100%"><datalist id="entryZones"></datalist></label><label>Portions / servings<input name="quantity" type="number" min="0.25" step="0.25" required style="width:100%"></label><p data-error class="notice"></p><div class="row wrap"><button class="primary" type="submit">Save</button><button type="button" data-delete>Delete</button><button type="button" data-close>Cancel</button></div></form>';
 document.body.append(dlg);let form=dlg.querySelector('form'),q=n=>form.elements.namedItem(n),kind=q('kind'),date=q('date'),time=q('time'),zone=q('zone'),quantity=q('quantity'),food=q('food'),grams=q('grams');
 kind.value=originalKind;date.value=item?(item.localDate||p.date):day;time.value=String(p.h).padStart(2,'0')+':'+String(p.m).padStart(2,'0');zone.value=z;quantity.value=item?.quantity??1;food.value=productName(item?.name);grams.value=item?.grams??'';
 for(let tz of [...new Set([z,phoneZone(),...(Intl.supportedValuesOf?Intl.supportedValuesOf('timeZone'):['America/New_York','America/Chicago','America/Denver','America/Los_Angeles','UTC'])])]){let o=document.createElement('option');o.value=tz;dlg.querySelector('datalist').append(o)}
 function fields(){let extra=kind.value==='snack'||kind.value==='condiment';dlg.querySelector('[data-extra]').hidden=!extra;food.required=extra}kind.onchange=fields;fields();dlg.querySelector('[data-delete]').hidden=!item;
 if(item&&!item.sharedId&&partnerFood?.active()){
  const share=document.createElement('button');share.type='button';share.className='wide';share.textContent='Share logged entry with partner';
  share.onclick=()=>{if(list.includes(item)&&confirm('Share the saved entry at '+originalLabel(item)+' with your partner?')&&partnerFood.queueFood(item,originalKind))dlg.close()};
  form.append(share)
 }
 form.onsubmit=e=>{e.preventDefault();try{let [h,m]=time.value.split(':').map(Number),tz=zone.value.trim(),unchanged=item&&date.value===(item.localDate||p.date)&&h===p.h&&m===p.m&&tz===z,t=unchanged?item.time:zoneStamp(date.value,h,m,tz);if(t>Date.now()+60000)throw Error('Choose a time that has already occurred.');let destination=item&&date.value===(item.localDate||p.date)?day:date.value,nd=foodDay(destination),k=kind.value,arr=k==='fuel'||k==='lean'?nd.fuel:k==='snack'?nd.snacks:nd.condiments,entry={...(item||{}),time:t,zone:tz,localDate:date.value,quantity:quantity.valueAsNumber};if(!unchanged)delete entry.zoneEstimated;if(k==='fuel'||k==='lean'){entry.type=k;if(!item?.name){delete entry.name;delete entry.grams}}else{delete entry.type;entry.name=productName(food.value);entry.grams=grams.value===''?null:grams.valueAsNumber}if(item&&!list.includes(item))throw Error('This entry was removed. Close and reopen history.');if(item)list.splice(list.indexOf(item),1);arr.push(entry);arr.sort((a,b)=>a.time-b.time);if(entry.name)rememberProduct(k,entry,entry.sharedDirection!=='incoming');routineSave();historyDate=destination===activeFoodDate()?null:destination;dlg.close();renderRoutine()}catch(err){dlg.querySelector('[data-error]').textContent=err.message}};
 dlg.querySelector('[data-delete]').onclick=()=>{if(item)partnerFood.requestRemoval(item,list,dlg)};dlg.querySelector('[data-close]').onclick=()=>dlg.close();dlg.onclose=()=>dlg.remove();dlg.showModal()
}
let extraKind='snack',extraSessionCounts=new Map();const limitFields={snack:'snackLimit',condiment:'condimentLimit',carb:'carbLimit'};
function extraStats(d){let all=[...d.snacks,...d.condiments],sum=a=>a.reduce((n,x)=>n+(x.quantity??1),0);return {snack:sum(d.snacks),condiment:sum(d.condiments),carb:all.reduce((n,x)=>n+(x.grams??0)*(x.quantity??1),0),unknown:all.filter(x=>x.grams==null).length}}
const num=n=>String(Math.round(n*100)/100);
function planExtraAssessment(d){
 // Intake uses cumulative nutrients, never number of logging events or servings alone.
 // Numerical boundaries are coaching heuristics, not clinical or ketosis thresholds.
 const gum=/\b(gum|mints?)\b/i,foodName=x=>String(x.name||x.food||'');
 const units=x=>Number.isFinite(x.quantity)&&x.quantity>0?x.quantity:1;
 const known=v=>Number.isFinite(v)&&v>=0;
 const sum=(xs,f)=>xs.reduce((n,x)=>n+f(x)*units(x),0);
 const snacks=d.snacks||[],condiments=d.condiments||[],all=[...snacks,...condiments];
 const gums=snacks.filter(x=>gum.test(foodName(x))),solid=snacks.filter(x=>!gum.test(foodName(x)));
 const gumPieces=sum(gums,()=>1),solidSnacks=sum(solid,()=>1);
 const carb=x=>known(x.grams)?x.grams:0;
 const energy=x=>known(x.calories)?x.calories:Math.max(0,4*carb(x)+4*(known(x.protein)?x.protein:0)+9*(known(x.fat)?x.fat:0));
 const snackCarbs=sum(snacks,carb),snackCalories=sum(snacks,energy),extraCarbs=sum(all,carb),extraCalories=sum(all,energy);
 const condimentCarbs=sum(condiments,carb),condimentCalories=sum(condiments,energy);
 const unknownNutrition=all.some(x=>!known(x.grams)||(!known(x.calories)&&!(known(x.fat)&&known(x.protein)&&known(x.grams))));
 // Unknown nutrient totals must not be replaced by a count-based penalty.
 const snackUnits=Math.max(snackCarbs/3,snackCalories/100);
 const condimentUnits=Math.max(condimentCarbs,condimentCalories/10);
 const snackLoad=Math.max(0,(snackCarbs-3)/36,(snackCalories-100)/350);
 const condimentLoad=Math.max(0,(condimentCarbs-3)/36,(condimentCalories-30)/350);
 const customLoad=Math.max(0,(extraCarbs-6)/36,(extraCalories-130)/350);
 const load=Math.max(snackLoad,condimentLoad,customLoad);
 const over=[],hit=[];
 if(snackUnits>1+1e-8)over.push('Optional snack allowance exceeded');
 else if(snackUnits>=1-1e-8)hit.push('Optional snack allowance reached');
 if(condimentUnits>3+1e-8)over.push('Condiment allowance exceeded');
 else if(condimentUnits>=3-1e-8)hit.push('Condiment allowance reached');
 return {gumPieces,solidSnacks,snackUnits,condimentUnits,snackLoad,condimentLoad,customLoad,load,over,hit,extraCarbs,extraCalories,unknownNutrition,snackCarbs,snackCalories,condimentCarbs,condimentCalories};
}
function extraMessages(d){const {over,hit}=planExtraAssessment(d);return {over,hit}}
// Estimate future eating opportunities at the normal 2.5-hour interval, through the last preferred meal time.
function projectMealPace(logs,day,now){
 const recorded=logs.filter(x=>Number.isFinite(x.time)&&x.time<=now).sort((a,b)=>a.time-b.time);
 const consumed=recorded.reduce((sum,x)=>sum+(x.quantity??1),0);
 const nominal=150*60000;
 const end=recorded.length?recorded[0].time+5*nominal:dayTime(day,preferredForDay(day).at(-1));
 if(!recorded.length)return {consumed,future:0,total:consumed,excess:0,intervalMinutes:150};
 // Use the typical observed gap, bounded by the normal 2–3 hour range.
 // A single early meal is not enough to establish a faster pattern.
 const gaps=recorded.slice(1).map((x,i)=>x.time-recorded[i].time).sort((a,b)=>a-b);
 const mid=Math.floor(gaps.length/2);
 const typical=gaps.length?(gaps.length%2?gaps[mid]:(gaps[mid-1]+gaps[mid])/2):nominal;
 const interval=Math.max(120*60000,Math.min(180*60000,typical));
 const last=recorded.at(-1).time;
 const next=Math.max(now,last+interval);
 const future=next<=end?1+Math.floor((end-next)/interval):0;
 const total=consumed+future;
 // Compare with the usual daily schedule as well as projected opportunities.
 // A faster morning pace should be visible before any actual allowance is exceeded.
 const expected=Math.min(6,1+Math.floor(Math.max(0,now-recorded[0].time)/nominal));
 const ahead=recorded.length>=2&&now<=end&&future>0?Math.max(0,consumed-expected):0;
 const excess=typical>=150*60000&&gaps.every(g=>g>=120*60000)&&consumed===recorded.length?0:Math.max(0,total-6,ahead);
 // Do not label a lone, early standard portion as an established overage trend.
 const warning=recorded.length>=2||consumed>1?excess:0;
 return {consumed,future,total,excess:warning,ahead,expected,intervalMinutes:Math.round(interval/60000)};
}
function nutritionDayPosition(day,now,activeDay=activeFoodDate()){
 if(day!==activeDay)return day<activeDay?100:0;
 return dailyPosition(day,now);
}
function recoverableFuelTiming(gaps,firstLate,elapsedLate,missed,lastTime,now){
 let debt=firstLate*(lastTime==null?1:.55);
 for(const g of gaps){
  if(g>=120&&g<=180)debt*=.5;
  else if(g>180)debt=debt*.65+(g-180)*.55;
  else debt=debt*.9+(120-g);
 }
 const recent=lastTime!=null&&now>=lastTime&&now-lastTime<=30*60000;
 const missedDebt=missed*(recent?8:22);
 const load=.55*(1-Math.exp(-Math.max(0,debt+elapsedLate+missedDebt)/120));
 return {load,risk:Math.min(1,(debt+elapsedLate+missedDebt)/180),issue:elapsedLate>0||load>=.18};
}
function nutritionMeterState(d,l,forecast=true,day=activeFoodDate(),now=Date.now(),snapshot=false,snapshotDue=undefined){
 const c=mealCounts(d.fuel),t=extraStats(d),portion=d.fuel.reduce((n,x)=>n+Math.max(0,(x.quantity??1)-1),0);
 const fuelPortions=d.fuel.filter(x=>x.type==='fuel').reduce((n,x)=>n+(x.quantity??1),0),leanPortions=d.fuel.filter(x=>x.type==='lean').reduce((n,x)=>n+(x.quantity??1),0);
 const planned=Math.max(Math.min(fuelPortions,5)+Math.min(leanPortions,1),Math.min(fuelPortions,4)+Math.min(leanPortions,2));
 const eligible=eligibleLongDayFuelings(d.fuel);
 const excessFor=(f,g)=>Math.max(0,fuelPortions-f-(f===5&&g===1?eligible:0))+Math.max(0,leanPortions-g);
 const extraMeals=Math.max(portion,Math.min(excessFor(5,1),excessFor(4,2)));
 const extras=planExtraAssessment(d),{gumPieces,solidSnacks}=extras;
 const extremeSnacks=false; // A serving count alone cannot establish severe intake.
 const severe=extraMeals>=2||extremeSnacks||extras.load>=1;
 const over=extraMeals>1e-8||extras.over.length>0||extremeSnacks;
 const extraServings=t.snack+t.condiment;
 const stages=Math.max(1,Math.min(6,planned));
 // Judge optional extras by observed nutrient totals, not a projected repetition of a small snack.
 const projectedExtra=0;
 const trends=false;
 const pace=forecast&&!plannedMealsComplete(d.fuel)?projectMealPace(d.fuel,day,now):null;
 const ordered=d.fuel.filter(x=>Number.isFinite(x.time)).slice().sort((a,b)=>a.time-b.time),gaps=ordered.slice(1).map((x,i)=>(x.time-ordered[i].time)/60000);const lateGap=Math.max(0,...gaps.map(g=>g-180));const current=snapshot||day===activeFoodDate(), historical=!snapshot&&day<activeFoodDate(), due=snapshotDue===undefined?nextFuel(day,ordered,d.snacks):snapshotDue;const elapsedLate=due===null||optionalLongDayFueling(ordered)?0:!ordered.length?0:current?Math.max(0,(now-due)/60000-30):historical?Math.max(0,(dayTime(day,23*60+59)-due)/60000-30):0;const assessmentTime=historical?dayTime(day,preferredForDay(day).at(-1)+30):now;const missed=0;const recoveryFirstLate=0;const snackTiming=snackTimingAssessment(ordered,d.snacks,logs=>baseNextFuel(day,logs));const adjustment=snackAdjustedTarget(baseNextFuel(day,ordered),ordered,d.snacks);const adjustedWaiting=adjustment.shifted&&due!==null&&now<=due+30*60000;const recovery=recoverableFuelTiming(snackTiming.effectiveGaps,recoveryFirstLate,elapsedLate,adjustedWaiting?0:missed,ordered.at(-1)?.time,assessmentTime);const snackTimingLoad=.55*(1-Math.exp(-snackTiming.debt/90));const timingRisk=Math.max(recovery.risk,Math.min(1,snackTiming.debt/180));const timingIssue=recovery.issue||snackTimingLoad>=.12;const trending=!over&&(trends||(pace?.excess??0)>1e-8||timingIssue);
 const risk=Math.max(0,Math.min(1,Math.max((pace?.excess??0)/6,projectedExtra,timingRisk,timingIssue?0.2:0)));
 const allowed=Math.max(Math.min(1,extras.snackUnits),Math.min(1,extras.condimentUnits/3));
 const base=Math.min(100,(planned+allowed*0.5)/6*100);
 const value=over?(severe?Math.min(150,125+Math.max(0,extraMeals-2)*8+Math.min(25,extras.load*10)):100+Math.max(3,Math.min(24,extraMeals*12+extras.load*25))):base;
 // Red means a substantial deviation that remaining on-time meals cannot undo.
 // Assess actual gaps and the ability to fit remaining meals at least two hours apart.
 const remainingFor=(counts,f,g)=>Math.max(0,f-counts.fuel)+Math.max(0,g-counts.lean);
 const remaining=Math.min(remainingFor(c,5,1),remainingFor(c,4,2));
 const deadline=Math.max(dayTime(day,23*60+59),(ordered[0]?.time??0)+5*150*60000);
 const lastTime=ordered.at(-1)?.time;
 const assessAt=historical?deadline:now;
 const firstLate=0;
 const openGap=remaining&&lastTime!=null?Math.max(0,(assessAt-lastTime)/60000-180):0;
 const cumulativeGapDeviation=firstLate+openGap+gaps.reduce((sum,g)=>sum+Math.max(0,g-180,120-g),0);
 const earliest=Math.max(assessAt,lastTime==null?dayTime(day,preferredForDay(day)[0]):lastTime+120*60000);
 const available=earliest<=deadline?1+Math.floor((deadline-earliest)/(120*60000)):0;
 const cannotFinish=ordered.length>0&&remaining>available;
 // A late cluster of meals cannot erase a prior point when the regular schedule became impossible.
 const wasImpossible=ordered.some((entry,i)=>{
   const prior=mealCounts(ordered.slice(0,i)),left=Math.min(remainingFor(prior,5,1),remainingFor(prior,4,2));
   const next=Math.max(entry.time,i?ordered[i-1].time+120*60000:entry.time);
   const slots=next<=deadline?1+Math.floor((deadline-next)/(120*60000)):0;
   return left>slots;
 });
 // A single extended meal gap is a recoverable warning, not a failed day.
 const severeTiming=cannotFinish||wasImpossible;
 const intakeSeverity=Math.max(extraMeals/2,extras.load,extremeSnacks?1:0);
 const timingSeverity=timingRisk;
 // Combine only substantial actual deviations; do not double-count projected excess.
 const combinedSevere=over&&timingSeverity>=0.5&&intakeSeverity>=0.5&&intakeSeverity+timingSeverity>=1.25;
 let regularRecovery=0;
 for(let i=gaps.length-1;i>=0&&gaps[i]>=120&&gaps[i]<=180;i--)regularRecovery++;
 const timingLoad=Math.max(recovery.load,snackTimingLoad);
 const forecastLoad=Math.min(0.36,(over?0:Math.max(0,projectedExtra)*0.22)+Math.max(0,pace?.excess??0)*0.05);
 const intakeLoad=Math.min(1,Math.max(0,intakeSeverity))*0.78;
 const observedLoad=Math.max(timingLoad,intakeLoad)+0.25*Math.min(timingLoad,intakeLoad);
 const red=severe||severeTiming||combinedSevere;
 const severity=red?1:Math.min(0.74,Math.max(c.lean===2?0.3:0,observedLoad,forecastLoad));
 const recovered=c.fuel===4&&c.lean===2;
 const recoveryPossible=!red&&!historical&&c.lean===2&&c.fuel<=4&&remainingFor(c,4,2)<=available;
 const state=red?'red':recovered||c.lean===2||severity>=0.18||over||trending?'yellow':'green';
 const reasons=[];
 if(gumPieces>3&&extras.snackLoad>0)reasons.push('Gum contributes to extra intake');
 if(extras.snackUnits>1)reasons.push('Snack carbohydrate or calorie intake above plan');
 if(extras.condimentLoad>0)reasons.push('Condiment allowance exceeded');
 if(combinedSevere&&!severe&&!severeTiming)reasons.push('Excess intake and irregular fueling together');
 const excessFuel=Math.max(0,c.fuel-5-eligible);if(excessFuel>0)reasons.push(excessFuel+' extra fueling'+(excessFuel===1?'':'s'));
 if(c.lean>2||c.fuel>=5&&c.lean>1)reasons.push('Lean & Green exceeds both daily meal patterns');
 if(portion>0)reasons.push(num(portion)+' extra meal portions');
 if(t.carb>0&&(extras.load>0||extraMeals>0))reasons.push(num(t.carb)+' g logged extra carbs');
 reasons.push(...extras.over.filter(x=>!reasons.includes(x)));
 if(trending&&pace?.excess>0)reasons.push('Meals running ahead of schedule');
 if(trending&&trends)reasons.push('High pace of optional extras');
 if(historical||assessAt>=deadline){
   if(!plannedMealsComplete(d.fuel)){const target=c.lean>=2?4:5;if(c.fuel<target)reasons.push((target-c.fuel)+' missed fueling'+(target-c.fuel===1?'':'s'));if(c.lean<1)reasons.push('Missed Lean & Green');}
 }else if(cannotFinish)reasons.push('Not enough time for all remaining meals at regular intervals');
 else if((missed>0&&!adjustedWaiting)||elapsedLate>0)reasons.push('Behind fueling schedule');
 if(snackTimingLoad>=.12)reasons.push('Fueling too close to a substantial snack');
 if(wasImpossible&&!cannotFinish)reasons.push('Regular fueling schedule could no longer be completed');
 if(recovered&&!red)reasons.push('4 & 2 completed — a constructive alternative to abandoning the plan.');
 else if(recoveryPossible&&state==='yellow')reasons.push('You can still finish with 4 Fuelings and 2 Lean & Green meals.');
 if((historical||timingIssue)&&firstLate>0&&ordered.length)reasons.push('Late first meal');
 if((historical||timingIssue)&&(snackTiming.effectiveGaps.some(g=>g>180)||openGap>0&&!adjustedWaiting))reasons.push('More than 3 hours between meals');
 if((historical||timingIssue)&&gaps.some(g=>g<120))reasons.push('Meals less than 2 hours apart');
 return {dayPosition:nutritionDayPosition(day,now,snapshot?day:activeFoodDate()),progress:Math.max(0,Math.min(100,base)),trending,over,value,state,risk,severity,label:state==='red'?'Daily target no longer achievable':recovered?'4 & 2 completed':state==='yellow'?'Off track':planned===6?'Planned meals complete':planned===0&&extraServings===0?'Not started':'On track',reasons};
}
function nutritionBarVisual(m){
 const green='#70bd79',yellow='#efc453',red='#ee8078',gray='#87969a';
 const marker=Math.max(0,Math.min(100,m.dayPosition));
 const completed=m.state==='red'?red:m.state==='yellow'?yellow:green;
 const warningStart=m.state==='yellow'&&!m.over?marker*(1-Math.max(.2,Math.min(1,m.risk))):0;
 let background=gray;
 // A warning before the usual first fueling must remain visible without moving the clock marker.
 if(marker===0&&m.state!=='green')background='linear-gradient(to right,'+completed+' 0%,'+completed+' 4%,'+gray+' 4%,'+gray+' 100%)';
 if(marker>0){const stops=m.state==='yellow'&&!m.over?[green+' 0%',green+' '+warningStart+'%',yellow+' '+marker+'%']:[completed+' 0%',completed+' '+marker+'%'];background='linear-gradient(to right,'+stops.join(',')+','+gray+' '+marker+'%,'+gray+' 100%)';}
 return {marker,background,completed,remaining:gray};
}
// Reconstruct the nutrition color history from logged entry times and elapsed fueling windows.
// Keep the clock marker and steps meter behavior unchanged.
// Continuous color mapping: green -> yellow -> orange -> red.
function nutritionSeverityColor(value){
 const stops=[[0,[112,189,121]],[0.46,[239,196,83]],[0.75,[239,151,79]],[1,[238,128,120]]];
 const v=Math.max(0,Math.min(1,value));
 for(let i=1;i<stops.length;i++)if(v<=stops[i][0]){
   const [lo,a]=stops[i-1],[hi,b]=stops[i],f=(v-lo)/(hi-lo);
   return 'rgb('+a.map((n,j)=>Math.round(n+(b[j]-n)*f)).join(',')+')';
 }
 return 'rgb(238,128,120)';
}
function nutritionTimelineVisual(d,l,day,activeDay,m,now=Date.now()){
 const visual=nutritionBarVisual(m),marker=visual.marker,gray='#87969a';
 if(day>activeDay)return {...visual,background:gray,transitions:[],state:m.state};
 const schedule=dailySchedule(day),start=dayTime(day,schedule.wake),end=dayTime(day,schedule.bed);
 const through=Math.min(dayTime(day,23*60+59),day<activeDay?dayTime(day,23*60+59):now);
 if(through<start)return {...visual,transitions:[],state:m.state};
 const logged=[...d.fuel,...d.snacks,...d.condiments].filter(x=>Number.isFinite(x.time));
 const times=new Set([start,through]);
 for(let t=start+60000;t<through;t+=60000)times.add(t);
 for(const x of logged)if(x.time>=start&&x.time<=through)times.add(x.time);
 const dueCache=new Map(),points=[],transitions=[],eventTimes=new Set(logged.map(x=>x.time));
 let lockedRed=false,redReasons=[],previousState='green',shown=0,previousTime=start,prevTarget=0;
 const position=t=>Math.max(0,Math.min(marker,100*(t-start)/(end-start)));
 for(const t of [...times].sort((a,b)=>a-b)){
   const partial={...d,fuel:d.fuel.filter(x=>Number.isFinite(x.time)&&x.time<=t),snacks:d.snacks.filter(x=>Number.isFinite(x.time)&&x.time<=t),condiments:d.condiments.filter(x=>Number.isFinite(x.time)&&x.time<=t)};
   const key=partial.fuel.length+':'+partial.snacks.length;
   if(!dueCache.has(key))dueCache.set(key,nextFuel(day,partial.fuel,partial.snacks));
   const s=t===through&&day<activeDay?m:nutritionMeterState(partial,l,true,day,t,true,dueCache.get(key));
   const elapsed=Math.max(0,(t-previousTime)/60000);
   // Small events move color gently; larger events move it faster.
   // Advance toward the previous target before processing a new event,
   // so a new snack cannot recolor earlier history.
   shown+=Math.sign(prevTarget-shown)*Math.min(Math.abs(prevTarget-shown),elapsed*(0.004+0.016*Math.abs(prevTarget-shown)));
   if(s.state==='red'&&!lockedRed){lockedRed=true;redReasons=s.reasons.slice();}
   const state=lockedRed?'red':s.state;
   if(state!==previousState){transitions.push({time:t,state,reasons:lockedRed?redReasons:s.reasons.slice()});previousState=state;}
   // Red locks the target immediately, but the visual color approaches it smoothly.
   // Cue the first meal from its adjusted due time without charging a
   // late start against the day's score or moving later meal reminders.
   const due=dueCache.get(key);
   const firstCue=!partial.fuel.length&&Number.isFinite(due)
     ? .46*Math.max(0,Math.min(1,(t-due)/(120*60000))) : 0;
   const target=lockedRed?1:Math.max(s.severity,firstCue);
   if(!lockedRed&&eventTimes.has(t)&&target<prevTarget&&shown>target)shown=target+(shown-target)*.4;
   shown=Math.max(shown,firstCue);
   prevTarget=target;
   previousTime=t;
   // Preserve event timing and use continuous colors, rather than abrupt
   // equal-position color stops at every green/yellow boundary.
   points.push({p:position(t),color:nutritionSeverityColor(shown)});
 }
 const visible=points.filter((p,i)=>i===0||i===points.length-1||i%5===0||p.color!==points[i-1].color);
 const stops=visible.map(p=>p.color+' '+p.p.toFixed(4)+'%');
 const finalColor=nutritionSeverityColor(shown);
 stops.push(finalColor+' '+marker+'%',gray+' '+marker+'%',gray+' 100%');
 return {...visual,background:'linear-gradient(to right,'+stops.join(',')+')',transitions,state:lockedRed?'red':m.state,redReasons};
}
function stepPaceState(count,goal,dayPosition,available){
 const elapsed=Math.max(0,Math.min(1,dayPosition/100)),expected=goal*elapsed;
 if(!available)return {dayPosition,state:'neutral',risk:0,over:false};
 // A short early-day grace period and 10% tolerance avoid premature warnings.
 const behind=count<goal&&(elapsed>=1||(elapsed>=.10&&count<expected*.90));
 return {dayPosition,state:behind?'yellow':'green',risk:behind?Math.max(0,Math.min(1,1-count/Math.max(1,expected))):0,over:false};
}
function renderStepMeter(d,day=today(),now=Date.now()){
 const available=['Health Connect','Manual','Google Health'].includes(d.stepSource)&&Number.isFinite(d.steps),count=available?Math.max(0,d.steps):0,goal=routine.goal;
 const position=dailyPosition(day,now),expected=learnedPace(day,'steps',now,goal),m={...stepPaceState(count,goal,expected,available),dayPosition:position};
 const visual=nutritionBarVisual(m),bar=$('stepBar');
 $('stepTotal').textContent=available?count.toLocaleString():'—';
 bar.style.background=available?visual.background:'#87969a';
 bar.setAttribute('aria-valuenow',String(Math.round(position)));
 bar.setAttribute('aria-valuetext',Math.round(position)+'% of the day; '+(available?count+' of '+goal+' steps; '+(count>=goal?'goal reached':m.state==='yellow'?'behind pace':'on pace'):'step data unavailable'));
}
function wireSectionToggle(button,panel,onCollapse){
 button.onclick=()=>{
  const open=panel.hidden;panel.hidden=!open;button.setAttribute('aria-expanded',String(open));
  if(!open&&onCollapse)onCollapse();
 };
}
function nutritionMealCoaching(m,visual,historical,d,day,now=Date.now()){
 const counts=mealCounts(d.fuel),remaining=Math.max(0,5-counts.fuel)+Math.max(0,1-counts.lean),last=d.fuel.at(-1)?.time;
 const first=d.fuel[0]?.time??now;
 const earliest=Math.max(now,last==null?now:last+120*60000),deadline=Math.max(dayTime(day,23*60+59),first+5*150*60000);
 const fiveOnePossible=counts.fuel<=5&&counts.lean<=1&&(remaining===0||(earliest<=deadline&&1+Math.floor((deadline-earliest)/(120*60000))>=remaining));
 const next=nextFuel(day,d.fuel,d.snacks),optional=optionalLongDayFueling(d.fuel),nextHint=next===null||historical?'':optional?(next<=now?' If you expect to stay awake, consider another fueling.':' If staying up, consider another fueling at '+timeLabel(next)+'.'):next<=now?' Your next meal is due now.':' Aim for '+timeLabel(next)+'.';
 const state=visual.state||m.state;
 const reasons=[...(visual.redReasons||[]),...m.reasons].join(' ');
 const timing=/behind fueling|irregular fueling|hours between|hours apart|late first|missed fueling|missed Lean|ahead of schedule|regular fueling schedule|remaining meals|fueling too close/i.test(reasons);
 const intake=/gum|snack|condiment|extra carb|excess intake|carbohydrate-heavy|extra fueling|extra meal|exceeds both/i.test(reasons);
 const recovery=/4 & 2 completed/i.test(reasons);
 const possible=counts.lean===2&&/You can still finish with 4 Fuelings/i.test(m.reasons.join(' '));
 const snackShift=snackAdjustedTarget(baseNextFuel(day,d.fuel),d.fuel,d.snacks).shifted;
 if(!historical&&state!=='red'&&/fueling too close/i.test(reasons))return 'Your last fueling was too close to a substantial snack. Resume regular spacing.'+nextHint;
 if(!historical&&state!=='red'&&snackShift&&next>now)return 'A substantial snack shifted your next fueling target.'+nextHint;
 if(state==='green')return m.label==='Not started'?'':m.label==='Planned meals complete'?'You completed your planned meals and stayed on track.'+nextHint:'You’re on track. Keep up the steady fueling routine.';
 if(recovery&&state!=='red')return 'You completed a 4 & 2 day rather than abandoning your plan. '+(historical?'Aim for your usual 5 & 1 next time.':'That is a constructive alternative.');
 const condimentOnly=!timing&&/condiment/i.test(reasons)&&! /gum|snack|carbohydrate-heavy|extra fueling|extra meal|exceeds both/i.test(reasons);
 if(!historical&&state!=='red'&&condimentOnly)return 'Excess condiments are putting you off track. Avoid additional condiments and snacks today, and continue your regular fueling schedule to get back on track.'+(possible?' A 4 & 2 day is still an option.':'');
 const issue=timing&&intake?'Irregular fueling and extra food intake':timing?'Irregular fueling':condimentOnly?'Excess condiments':intake?'Extra food intake':'Nutrition deviations';
 const action=timing&&intake?'consistent fuelings and fewer extras':timing?'regular fueling intervals':intake?'keeping extras within the plan':'your planned fueling routine';
 if(state==='red'){
   if(historical){
     const firstRed=visual.transitions?.find(x=>x.state==='red');
     const when=firstRed?' by '+(new Date(firstRed.time).getHours()<12?'late morning':new Date(firstRed.time).getHours()<15?'early afternoon':new Date(firstRed.time).getHours()<18?'late afternoon':'evening'):'';
     return issue+' put the daily target out of reach'+when+'. Next time, focus on '+action+'.';
   }
   if(intake){
     const snackIssue=/gum|snack|carbohydrate-heavy/i.test(reasons);
     const lead=snackIssue?'Your extra snacks added up to a significant deviation today.':condimentOnly?'The condiments added up to a significant deviation today.':'Your extra food intake took you well outside your usual plan today.';
     const encouragement=[
       'One day doesn’t erase your progress. Let’s reset with your next planned meal. You’ve got this!',
       'Hope you enjoyed the extras! No need to make up for them. Let’s get back into your usual routine with your next meal.',
       'A day like this happens. No need to wait until tomorrow to reset—your next balanced meal is a fresh start.',
       'Today didn’t go quite as planned, but you can still make your next choice a positive one. Let’s keep moving forward.'
     ];
     const seed=Array.from(String(day)).reduce((sum,char)=>sum+char.charCodeAt(0),0);
     return lead+' '+encouragement[seed%encouragement.length];
   }
   return issue+' put the daily target out of reach. Continue your planned meals and focus on '+action+'.';
 }
 if(!historical){
   if(!intake&&timing&&!m.over&&m.severity<0.25&&fiveOnePossible){
     const gaps=d.fuel.slice(1).map((x,i)=>(x.time-d.fuel[i].time)/60000),lastGap=gaps.at(-1);
     const detail=lastGap>180&&lastGap<=210?'Your last fueling was slightly delayed.':lastGap<120&&lastGap>=90?'Your last fueling was a little early.':'Your fueling timing is slightly off pace.';
     return detail+' Your 5 & 1 day is still on track.'+nextHint;
   }
   if(!intake&&!timing&&m.severity<0.25&&fiveOnePossible)return 'A small deviation is developing, but your 5 & 1 day is still achievable.'+nextHint;
   if(possible&&!timing&&!intake)return 'A 4 & 2 day is still an option. Continue your remaining meals at regular intervals.';
   const verb=issue==='Irregular fueling'||issue==='Extra food intake'?' is':' are';
   const guidance=intake?'Avoid additional extras and continue your regular fueling schedule to get back on track.': 'Continue your planned meals at regular intervals.';
   return issue+verb+' putting you off track. '+guidance+(possible?' A 4 & 2 day is still an option.':'');
 }
 return issue+' took you off track. Next time, focus on '+action+'.';
}

function nutritionCoachingSummary(m,visual,historical,d,day,now=Date.now(),parts=false){
 const meal=nutritionMealCoaching(m,visual,historical,d,day,now);
 // Steps and water are independent coaching signals, not nutrition color penalties.
 if(historical||day!==today())return parts?{meal,steps:'',water:''}:meal;
 const position=dailyPosition(day,now),fraction=Math.max(0,Math.min(1,position/100));let steps='',waterTip='';
 const goal=Number.isFinite(routine.goal)&&routine.goal>0?routine.goal:8000;
 const available=['Health Connect','Manual','Google Health'].includes(d.stepSource)&&Number.isFinite(d.steps);
 if(available){
   const count=Math.max(0,d.steps),stale=['Health Connect','Google Health'].includes(d.stepSource)&&Number.isFinite(d.stepsReadAt)&&now-d.stepsReadAt>30*60000;
   if(stale)steps='Step data needs sync.';
   else if(count>=goal)steps='Step goal reached.';
   else if(stepPaceState(count,goal,learnedPace(day,'steps',now,goal),true).state==='yellow')steps='Steps are behind pace; Take a short walk.';
   else if(fraction>=.10)steps='Steps are on pace.';
 }
 const waterGoal=Number.isFinite(routine.waterGoal)&&routine.waterGoal>=0?routine.waterGoal:64;
 const water=(d.water||[]).reduce((n,e)=>n+(Number.isFinite(e.oz)?Math.max(0,e.oz):0),0);
 const waterPace=waterPaceState(water,waterGoal,learnedPace(day,'water',now,waterGoal));
 if(waterGoal>0){
  if(water>=waterGoal)waterTip='Water goal reached.';
  else if(waterPace.state==='red')waterTip='Water is significantly behind pace. Sip steadily; do not rush to catch up.';
  else if(waterPace.state==='yellow')waterTip='Water is behind pace; sip steadily.';
  else if(water>0&&fraction>=.15)waterTip='Water is on pace.';
 }
 return parts?{meal,steps,water:waterTip}:[meal,steps,waterTip].filter(Boolean).join(' ');
}
function compactFuelAdvice(m,visual,message){
 if(!message)return 'Fueling: ready to start.';
 const state=visual.state||m.state;
 const reasons=[...(visual.redReasons||[]),...(m.reasons||[])].join(' ');
 if(state==='green')return /completed your planned meals/i.test(message)?'Fueling: daily plan complete.':'Fueling: on track.';
 if(state==='red')return /gum|snack|condiment|extra carb|excess intake|carbohydrate-heavy|extra fueling|extra meal|exceeds both/i.test(reasons)||/significant deviation|extra food intake/i.test(message)?'Fueling: big deviation; let’s reset.':/irregular/i.test(message)?'Fueling: timing off plan.':'Fueling: daily target out of reach.';
 if(/completed a 4 & 2/i.test(message))return 'Fueling: 4 & 2 plan complete.';
 if(/substantial snack shifted/i.test(message))return 'Fueling: snack adjusted next target.';
 if(/too close to a substantial snack/i.test(message))return 'Fueling: space substantial snacks.';
 if(/slightly delayed/i.test(message))return 'Fueling: a little late; still on track.';
 if(/little early/i.test(message))return 'Fueling: a little early; still on track.';
 if(/slightly off pace|small deviation/i.test(message))return 'Fueling: slight timing deviation.';
 if(/excess condiments/i.test(message))return 'Fueling: limit extra condiments.';
 if(/irregular fueling and extra/i.test(message))return 'Fueling: space meals; limit extras.';
 if(/extra food intake/i.test(message))return 'Fueling: limit extras today.';
 if(/4 & 2 day is still an option/i.test(message))return 'Fueling: 4 & 2 still achievable.';
 if(/irregular fueling/i.test(message)||/hours between|hours apart|late first/i.test(reasons))return 'Fueling: keep meals 2–3 hours apart.';
 return 'Fueling: return to planned meals.';
}
function compactWaterAdvice(message){
 if(/goal reached/i.test(message))return 'Water: goal reached.';
 if(/significantly behind/i.test(message))return 'Water: far behind; sip steadily.';
 if(/behind/i.test(message))return 'Water: behind pace; sip steadily.';
 if(/on pace/i.test(message))return 'Water: on pace.';
 return 'Water: ready to log.';
}
function compactActivityAdvice(steps,workout){
 const stepStatus=/goal reached/i.test(steps)?'step goal met':/needs sync/i.test(steps)?'steps need sync':/behind/i.test(steps)?'steps behind':/on pace/i.test(steps)?'steps on pace':'steps pending';
 const workoutStatus=/rest day/i.test(workout)?'rest day':/complete/i.test(workout)?'workout done':/still to do/i.test(workout)?'workout due today':'no workout';
 return 'Exercise: '+stepStatus+' · '+workoutStatus;
}
function coachingLine(id,message,tone='neutral',full=message){
 const el=$(id);el.textContent=message;el.hidden=!message;el.dataset.tone=tone;el.title=full||message;el.setAttribute('aria-label',full||message);
}
function setCoachingDetail(id,message,tone){
 const el=$(id);el.textContent=message;el.dataset.tone=tone;
}
function renderFuelWaterDetails(m,visual,d,day,advice,now=Date.now()){
 const counts=mealCounts(d.fuel),fourTwo=counts.lean>=2;
 const targetFuel=fourTwo?4:5,targetLean=fourTwo?2:1,next=nextFuel(day,d.fuel,d.snacks);
 const mealStatus=counts.fuel+' of '+targetFuel+' fuelings and '+counts.lean+' of '+targetLean+' Lean & Green meals logged.';
 const nextText=plannedMealsComplete(d.fuel)?' Planned meals complete.':next===null?'':next<=now?' Your next meal is due.':' Next planned meal: '+timeLabel(next)+'.';
 setCoachingDetail('coachFuelDetail',mealStatus+nextText+' '+(advice.meal||'Start with your planned fueling and continue at regular intervals.'),visual.state||m.state);
 const current=foodDay(today()),goal=Number.isFinite(routine.waterGoal)&&routine.waterGoal>=0?routine.waterGoal:64;
 const water=(current.water||[]).reduce((n,e)=>n+(Number.isFinite(e.oz)?Math.max(0,e.oz):0),0);
 const position=learnedPace(today(),'water',now,goal),pace=waterPaceState(water,goal,position);
 const expected=Math.round(goal*position/100);
 const waterText=goal<=0?num(water)+' oz logged. Water goal is disabled in Settings and is not scored.':num(water)+' of '+num(goal)+' oz logged; about '+expected+' oz expected by now. '+(advice.water||'Log water as you drink it throughout the day.');
 setCoachingDetail('coachWaterDetail',waterText,pace.state);
}
function workoutCoachingTone(entry,scheduled,position){
 if(!scheduled||entry?.rest)return 'neutral';
 if(workoutComplete(entry))return 'green';
 return position>=100?'red':position>=80?'yellow':'neutral';
}
function renderActivityDetails(day,entry,scheduled,rows,stepsAdvice){
 const d=foodDay(day),goal=Number.isFinite(routine.goal)&&routine.goal>0?routine.goal:8000,now=Date.now();
 const available=['Health Connect','Manual','Google Health'].includes(d.stepSource)&&Number.isFinite(d.steps);
 const stale=available&&['Health Connect','Google Health'].includes(d.stepSource)&&Number.isFinite(d.stepsReadAt)&&now-d.stepsReadAt>30*60000;
 const position=learnedPace(day,'steps',now,goal),expected=Math.round(goal*position/100),count=available?Math.max(0,d.steps):0;
 const steps=stale?'Refresh health sync to update your step count.':available?count.toLocaleString()+' of '+goal.toLocaleString()+' steps logged; about '+expected.toLocaleString()+' expected by now. '+(stepsAdvice||'Keep moving at a comfortable pace.'): 'No step data is available yet and is not scored. Check health sync or your tracking settings.';
 setCoachingDetail('coachStepsDetail',steps,stale?'yellow':available?stepPaceState(count,goal,position,true).state:'neutral');
 const challenge=challengePaceState(rows,baseCount()),done=rows.filter(r=>r.complete&&!r.rest).length;
 const status=!scheduled?'No workout scheduled today.':entry?.rest?'Today is a rest day.':workoutComplete(entry)?'Today’s workout is complete.':'Today’s workout has '+workoutChecks(entry).filter(Boolean).length+' of 5 exercises completed.';
 const follow=challenge.progress>=1?' Challenge complete.':challenge.missed&&scheduled&&!entry?.rest&&!workoutComplete(entry)?' Resume your planned progression at a comfortable pace.':'';
 setCoachingDetail('coachWorkoutDetail',status+follow,workoutCoachingTone(entry,scheduled,dailyPosition(day,now)));
}
// Relative daily adherence, not the worst category or challenge history.
// Missing observations and rest days are excluded, not treated as failures.
function overallDayState(fuel,water,steps,workout,position){
 const clamp=n=>Math.max(0,Math.min(1,n));
 const categories=[['Fueling',60,fuel],['Steps',20,steps],['Water',15,water],['Workout',5,workout]].filter(x=>Number.isFinite(x[2]));
 const total=categories.reduce((n,x)=>n+x[1],0);
 const loss=total?categories.reduce((n,x)=>n+x[1]*clamp(x[2]),0)/total:0;
 // Mild shortfalls stay green; red requires a major weighted deviation.
 const state=!total?'neutral':loss>=.45?'red':loss>=.16?'yellow':'green';
 // The endpoint color follows the continuous score, not an abrupt color tier.
 const severity=loss<=.08?0:loss<=.16?(loss-.08)/.08*.28:loss<=.30?.28+(loss-.16)/.14*.18:Math.min(1,.46+(loss-.30)/.25*.54);
 return {state,position,known:categories.length,loss,score:Math.round(100*(1-loss)),severity,categories};
}
function overallPaceLoss(actual,goal,position){
 if(!Number.isFinite(actual)||!Number.isFinite(goal)||goal<=0)return null;
 const elapsed=Math.max(0,Math.min(1,position/100));
 // Credit actual progress against elapsed-day expectations. No early-day penalty.
 if(elapsed<=.10)return 0;
 return Math.max(0,Math.min(1,elapsed*.90-Math.max(0,actual)/goal));
}
function overallWorkoutLoss(entry,scheduled,position){
 if(!scheduled||entry?.rest)return null;
 const checks=workoutChecks(entry);
 // A gradual, small contribution; completing late is always credited.
 return (1-checks.filter(Boolean).length/Math.max(1,checks.length))*Math.max(0,Math.min(1,(position-60)/40));
}
function overallScoreBackground(m){
 const gray='#87969a',green='#70bd79',p=Math.max(0,Math.min(100,m.position));
 if(m.state==='neutral')return gray;
 const color=nutritionSeverityColor(m.severity);
 const end=p===0&&m.severity>0?4:p;
 return end===0?gray:'linear-gradient(to right,'+green+' 0%,'+color+' '+end+'%,'+gray+' '+end+'%,'+gray+' 100%)';
}
let overallFuelState='neutral',overallFuelLoss=null;
function renderOverallMeter(rows,entry,scheduled,now=Date.now()){
 const day=today(),d=foodDay(day),position=dailyPosition(day,now);
 const water=(d.water||[]).reduce((n,e)=>n+(Number.isFinite(e.oz)?Math.max(0,e.oz):0),0);
 const waterGoal=Number.isFinite(routine.waterGoal)&&routine.waterGoal>=0?routine.waterGoal:64;
 const goal=Number.isFinite(routine.goal)&&routine.goal>0?routine.goal:8000;
 const available=['Health Connect','Manual','Google Health'].includes(d.stepSource)&&Number.isFinite(d.steps);
 const stale=available&&['Health Connect','Google Health'].includes(d.stepSource)&&Number.isFinite(d.stepsReadAt)&&now-d.stepsReadAt>30*60000;
 const m=overallDayState(overallFuelLoss,overallPaceLoss(water,waterGoal,learnedPace(day,'water',now,waterGoal)),overallPaceLoss(available&&!stale?d.steps:null,goal,learnedPace(day,'steps',now,goal)),overallWorkoutLoss(entry,scheduled,position),position);
 const bar=$('overallBar');
 bar.style.background=overallScoreBackground(m);
 bar.setAttribute('aria-valuenow',String(Math.round(position)));
 const detail=[m.known?'Overall daily adherence: '+m.score+'%':'Awaiting daily data',!available||stale?'Step data unavailable or stale; not scored':'',waterGoal===0?'Water goal disabled; not scored':'','Nutrition 60%, steps 20%, water 15%, workout 5%; unavailable categories excluded.'].filter(Boolean).join('. ');
 bar.setAttribute('aria-valuetext',Math.round(position)+'% of planned day elapsed; '+detail);
 bar.title=detail;
}
// Weight change is an observation, never an attribution of fat gain or loss.
// Rough meal defaults are assumptions, not label measurements. 5&1 study: https://pmc.ncbi.nlm.nih.gov/articles/PMC6381299/
// Exercise guidance: https://www.trilivyhealth.com/us/en/coach/ColsdenHealth/medical-disclaimer
function coachingNutrition(d){
 const meals=d.fuel||[],extras=[...(d.snacks||[]),...(d.condiments||[])],sum={grams:0,calories:0,protein:0},extra={grams:0,calories:0,protein:0},unknown={grams:0,calories:0,protein:0},extraUnknown={grams:0,calories:0,protein:0},counts={fuel:0,lean:0};
 for(const [list,isMeal] of [[meals,true],[extras,false]])for(const x of list){
  const q=Number.isFinite(x.quantity)&&x.quantity>0?x.quantity:1;
  if(isMeal&&Object.hasOwn(counts,x.type))counts[x.type]+=q;
  for(const k of Object.keys(sum)){
   if(!Number.isFinite(x[k])||x[k]<0||x.estimated){unknown[k]+=q;if(!isMeal)extraUnknown[k]+=q;continue;}
   sum[k]+=x[k]*q;if(!isMeal)extra[k]+=x[k]*q;
  }
 }
 const plan=counts.lean>=2?'4&2':'5&1',complete=plan==='5&1'?counts.lean===1&&(counts.fuel===5||counts.fuel>5&&counts.fuel-eligibleLongDayFuelings(meals)===5):counts.fuel===4&&counts.lean===2;
 return {sum,extra,unknown,extraUnknown,counts,plan,complete,hasFood:meals.length+extras.length>0};
}
// Evidence-based interpretation: plan adherence, carbohydrate physiology, recovery and multi-day weight trends.
// See docs/coaching-evidence.md. Never equate scale changes with fat changes or food logs with measured ketones.
function coachingExtraBehavior(d){
 const x=planExtraAssessment({snacks:d.snacks||[],condiments:d.condiments||[]}),items=[];
 if(x.snackUnits>1)items.push('extra carbohydrate or calorie intake from snacks');
 if(x.condimentUnits>3)items.push('extra carbohydrate or calorie intake from condiments');
 if(x.customLoad>0&&!items.length)items.push('extra carbohydrate or calorie intake');
 return items.join(' and ');
}
function metabolicCoaching(d,recent){
 const n=coachingNutrition(d),past=recent.map(coachingNutrition);
 const behavior=coachingExtraBehavior(d),yesterday=coachingExtraBehavior(recent[0]||{}),earlier=recent.slice(1).map(coachingExtraBehavior).find(Boolean);
 const carbExcess=x=>x.extra.grams>=10;
 const disruption=(x,raw)=>carbExcess(x)||(!x.unknown.grams&&x.sum.grams>100)||(!!coachingExtraBehavior(raw)&&x.extraUnknown.grams>0);
 const currentDisruption=disruption(n,d),yesterdayDisruption=recent[0]&&disruption(past[0],recent[0]);
 const clean=(x,raw)=>!!x&&x.complete&&x.plan==='5&1'&&!coachingExtraBehavior(raw||{})&&!carbExcess(x)&&(!x.unknown.grams?x.sum.grams<=100:true);
 const consecutive=clean(past[0],recent[0])&&clean(past[1],recent[1]);
 const earlierDisruption=past.slice(1).some((x,i)=>disruption(x,recent[i+1]));
 const hasToday=n.hasFood,hasPast=past.some(x=>x.hasFood);
 if(!hasToday&&!hasPast)return {short:null,detail:'',high:false};
 let outlook,explanation,favorable=false;
 if(currentDisruption||yesterdayDisruption){
  outlook='Fat burn mode (estimate): less favorable.';
  explanation=(currentDisruption?(behavior?'Today you had '+behavior+'. ':'Today’s logged carbohydrate intake is elevated. '):(yesterday?'Yesterday you had '+yesterday+'. ':'Yesterday’s carbohydrate intake was elevated. '))+'Extra carbohydrates stimulate insulin and suppress ketone production.';
 }else if(consecutive&&!behavior&&n.counts.lean<2){
  favorable=true;outlook='Fat burn mode (estimate): favorable.';
  explanation='Your recent consistent 5 & 1 meals support increased reliance on fat for fuel.';
 }else if(earlierDisruption||yesterday||earlier||behavior){
  outlook='Fat burn mode (estimate): rebuilding.';
  explanation=(yesterday?'Yesterday you had '+yesterday+'. ':earlier?'Recent meals included '+earlier+'. ':behavior?'Today you had '+behavior+'. ':'')+'Returning to consistent planned meals supports a shift toward fat metabolism.';
 }else if(n.plan==='4&2'||past[0]?.plan==='4&2'){
  outlook='Fat burn mode (estimate): variable.';
  explanation='Your 4 & 2 meal pattern differs from the 5 & 1 plan in its balance of carbohydrates and energy.';
 }else{
  outlook='Fat burn mode (estimate): still developing.';
  explanation='A consistent pattern of planned meals over the next few days will provide a stronger basis for estimating your metabolic state.';
 }
 return {favorable,short:null,detail:outlook+' '+explanation,high:currentDisruption||!!yesterdayDisruption};
}
function coachingExercise(entry,values,steps,goal,water,waterGoal,history=[]){
 const checks=[...(entry?.checks||[]),...(entry?.checks2||[])].filter(Boolean).length;
 const double=checks===10;
 const previous=history.filter(x=>x&&[0,1,2,3,4].every(i=>x.checks?.[i]||x.checks2?.[i])).length;
 const recentDouble=history.slice(0,2).some(x=>x&&[0,1,2,3,4].every(i=>x.checks?.[i]&&x.checks2?.[i]));
 const details=[];
 if(entry?.rest)details.push('Use today to recover from training.');

 else if(double||recentDouble)details.push('Recent double sessions increase training load. Prioritize recovery before adding more exercise.');
 else if(checks||previous)details.push('Resistance exercise supports strength and lean mass during weight loss. Follow the planned progression rather than increasing repetitions abruptly.');
 if(previous>=5&&!recentDouble&&!double)details.push('You have been consistent with your workouts.');
 return {details:details.join(' ')};
}
function weightCoaching(day,days,logs,goals,readWeight,readComposition){
 const readings=Object.keys(days).filter(d=>d<=day).sort().reverse().map(d=>({date:d,reading:readWeight(d,days[d])})).filter(x=>Number.isFinite(x.reading?.value)&&x.reading.value>0);
 if(!readings.length)return {short:'',detail:'Weight trends appear when you have recorded measurements. Weigh on your preferred schedule under similar conditions.'};
 const latest=readings[0],prior=readings[1],current=latest.reading;
 const isToday=latest.date===day;
 // Anchor comparisons to the most recent measurement, not the current calendar day.
 day=latest.date;
 const displayDate=d=>new Date(d+'T12:00:00Z').toLocaleDateString(undefined,{month:'short',day:'numeric',timeZone:'UTC'});
 if(!prior)return {short:'Weight: '+current.value.toFixed(1)+' lb'+(isToday?'':' · '+displayDate(day))+'.',detail:'First reading: '+current.value.toFixed(1)+' lb on '+displayDate(day)+'. Compare future readings taken under similar conditions, at your preferred frequency.'};
 const change=Math.round((current.value-prior.reading.value)*10)/10;
 const describe=v=>v>0?'up '+Math.abs(v).toFixed(1)+' lb':v<0?'down '+Math.abs(v).toFixed(1)+' lb':'unchanged';
 const offset=n=>new Date(Date.parse(day+'T12:00:00Z')-n*86400000).toISOString().slice(0,10);
 const gapDays=Math.round((Date.parse(day+'T12:00:00Z')-Date.parse(prior.date+'T12:00:00Z'))/86400000);
 const interval=gapDays===1?'the previous day':gapDays===7?'the previous week':'the previous weigh-in';
 const mean=(start,end,get)=>{const values=Object.keys(days).filter(d=>d>=start&&d<=end).map(d=>get(d,days[d])).filter(Number.isFinite);return values.length>=3?values.reduce((a,b)=>a+b,0)/values.length:null;};
 const w=(d,x)=>readWeight(d,x)?.value;
 const a=mean(offset(6),day,w),b=mean(offset(13),offset(7),w);
 const weekly=a!==null&&b!==null?Math.round((a-b)*10)/10:null;
 const sparseTrend=weekly===null&&gapDays>=5&&readings.length>=3?(()=>{const earlier=readings.find(x=>Date.parse(day+'T12:00:00Z')-Date.parse(x.date+'T12:00:00Z')>=14*86400000);return earlier?Math.round((current.value-earlier.reading.value)*10)/10:null})():null;
 const observations=[];
 const recent=Object.keys(days).filter(d=>d>=offset(3)&&d<day).sort();
 const yesterdayBehavior=coachingExtraBehavior(days[offset(1)]||{}),earlierBehavior=recent.filter(d=>d!==offset(1)).map(d=>coachingExtraBehavior(days[d])).find(Boolean);
 let carbs=0,workouts=0;
 for(const date of recent){
  carbs+=coachingNutrition(days[date]).extra.grams;
  const entry=logs[date];
  if([0,1,2,3,4].every(i=>entry?.checks?.[i]||entry?.checks2?.[i]))workouts++;
 }
 if(isToday&&change>0&&prior.date===offset(1)&&carbs>=10){
  observations.push((yesterdayBehavior?'Yesterday you had '+yesterdayBehavior+'. ':earlierBehavior?'In the last few days you had '+earlierBehavior+'. ':'Your recent extras added carbohydrates to your plan. ')+'Extra carbohydrates replenish glycogen, which increases water storage. '+(weekly===null?'Focus on your longer-term weight trend.':''));
 }else if(isToday&&change>0&&prior.date===offset(1)&&workouts){
  observations.push('You trained recently. Exercise recovery involves temporary fluid shifts; keep weighing consistently.');
 }else if(isToday&&prior.date===offset(1)&&change!==0){
  observations.push('Daily scale weight responds to fluid balance and digestion. Use your longer-term trend to judge progress.');
 }
 if(weekly!==null)observations.push(weekly<0?'Your weekly weight trend is still moving down.':weekly>0?'Your weekly weight trend is moving up.':'Your weekly weight trend is steady.');
 else if(sparseTrend!==null)observations.push('Across your recorded weigh-ins, weight is '+(sparseTrend<0?'trending down.':sparseTrend>0?'trending up.':'steady.'));
 if(gapDays>1)observations.push('Measurements are '+gapDays+' days apart. Compare your longer-term trend rather than individual fluctuations.');
 if(typeof readComposition==='function'){
  const fat=(d,x)=>readComposition(d,x)?.bodyFatPct?.value;
  const f1=mean(offset(6),day,fat),f0=mean(offset(13),offset(7),fat);
  if(f1!==null&&f0!==null){
   const delta=Math.round((f1-f0)*10)/10;
   if(delta!==0)observations.push('Your average scale body-fat reading is trending '+(delta>0?'up.':'down.'));
  }
  const lean=(d,x)=>readComposition(d,x)?.fatFreeLb?.value;
  const l1=mean(offset(6),day,lean),l0=mean(offset(13),offset(7),lean);
  if(l1!==null&&l0!==null&&l0-l1>=1&&weekly!==null&&weekly<0){
   observations.push('Average scale fat-free weight is also down. Preserve lean tissue through complete protein servings and planned resistance exercise.');
  }
 }
 return {short:'Weight: '+describe(change)+(isToday?'':' · '+displayDate(day))+'.',detail:((isToday?'':'Latest weigh-in: '+displayDate(day)+'. ')+(change>0?'Your weight is up':change<0?'Your weight is down':'Your weight is unchanged')+' since '+interval+'. '+observations.join(' ')).trim()};
}
function renderWeightCoaching(){
 const c=weightCoaching(today(),routine.days,state.logs,{water:Number.isFinite(routine.waterGoal)?routine.waterGoal:64,steps:Number.isFinite(routine.goal)?routine.goal:8000},(date,d)=>compositionDay(date,d).weightLb,compositionDay);
 coachingLine('coachWeight',c.short,'neutral',c.detail);setCoachingDetail('coachWeightDetail',c.detail,'neutral');
}
let lastActivityCoaching='';
function refreshWorkoutCoaching(){
 const day=today(),entry=state.logs[day],index=diff(parse(day),parse(state.start)),rows=workoutRows(),scheduled=index>=0&&index<rows.length;
 const workout=!scheduled?'':entry?.rest?'Rest day.':workoutComplete(entry)?'Workout complete.': 'Workout still to do.';
 const activity=[lastActivityCoaching,workout].filter(Boolean).join(' ');
 coachingLine('coachActivity',compactActivityAdvice(lastActivityCoaching,workout),/behind|needs sync/i.test(lastActivityCoaching)?'yellow':/goal reached|on pace/i.test(lastActivityCoaching)||workoutComplete(entry)?'green':'neutral',activity);
 renderActivityDetails(day,entry,scheduled,rows,lastActivityCoaching);
 const current=foodDay(day),oz=(current.water||[]).reduce((n,x)=>n+(Number.isFinite(x.oz)?x.oz:0),0),info=coachingExercise(entry,scheduled?targets(index):null,current.stepSource&&Number.isFinite(current.steps)?current.steps:null,routine.goal,oz,routine.waterGoal??64,[1,2,3,4,5,6,7].map(n=>state.logs[iso(add(parse(day),-n))]));
 const workoutDetail=$('coachWorkoutDetail');
 if(!workoutComplete(entry)&&info.details)setCoachingDetail('coachWorkoutDetail',workoutDetail.textContent+' '+info.details,workoutDetail.dataset.tone);
 renderOverallMeter(rows,entry,scheduled);
 renderWeightCoaching();
 $('coachEmpty').hidden=['coachFuel','coachWater','coachActivity','coachWeight'].some(id=>!$(id).hidden);
}
function renderDashboardCoaching(m,visual,d,day){
 const advice=nutritionCoachingSummary(m,visual,false,d,day,Date.now(),true);
 const metabolic=metabolicCoaching(d,[1,2,3].map(n=>routine.days[iso(add(parse(day),-n))]||{}));
 const tone=visual.state||m.state;
 overallFuelState=tone;
 overallFuelLoss=tone==='red'?1:Math.max(0,Math.min(1,m.severity??0));
 coachingLine('coachFuel',compactFuelAdvice(m,visual,advice.meal),tone,advice.meal);
 coachingLine('coachWater',routine.waterGoal===0?'Water: goal disabled.':compactWaterAdvice(advice.water),routine.waterGoal===0||!advice.water?'neutral':/significantly behind/i.test(advice.water)?'red':/behind/i.test(advice.water)?'yellow':'green',advice.water);
 renderFuelWaterDetails(m,visual,d,day,advice);
 setCoachingDetail('coachMetabolicDetail',metabolic.detail,metabolic.high?'yellow':'neutral');
 $('coachMetabolicDetail').hidden=!metabolic.detail;
 $('coachMetabolicDetail').previousElementSibling.hidden=!metabolic.detail;
 lastActivityCoaching=advice.steps;refreshWorkoutCoaching();
}

function renderNutritionMeter(d,l,day=activeFoodDate(),activeDay=activeFoodDate()){
 const m=nutritionMeterState(d,l,day===activeDay,day),colors={green:'#a8e4a8',yellow:'#f4cc65',red:'#ff9b91',neutral:'#b3c1c3'};
 if(!$('nutritionDetails')){
  $('fuelBar').style.display='none';
  const panel=$('nutritionExtra');
  const breakdown=$('nutritionBreakdown')||$('extraCounts')?.parentElement;
  const note=document.createElement('p');note.id='nutritionDetails';note.className='muted';note.style.cssText='font-size:13px;margin:10px 0 0';
  if(breakdown){panel.append(breakdown);breakdown.hidden=false;breakdown.append(note);}else{panel.append(note);}
  $('openFoodScanner').onclick=openFoodScanner;
  wireSectionToggle($('fuelExpand'),panel,()=>{if(historyDate!==null){historyDate=null;renderFoodHistory(activeFoodDate())}});
 }
 const counts=mealCounts(d.fuel);$('fuelTotal').textContent=counts.fuel+' of '+(counts.lean>=2?4:5);
 const visual=nutritionTimelineVisual(d,l,day,activeDay,m);$('nutritionTrack').style.background=visual.background;
 const displayState=visual.state||m.state;
 $('nutritionTrack').setAttribute('aria-valuenow',String(Math.round(visual.marker)));
 $('nutritionTrack').setAttribute('aria-valuetext','Approximate position in the fueling day, '+(displayState==='red'?'Daily target no longer achievable':m.label));
 const note=$('nutritionDetails');note.textContent=day!==activeDay?nutritionMealCoaching(m,visual,true,d,day):'';note.hidden=!note.textContent;
 if(day===activeDay){renderDashboardCoaching(m,visual,d,day)}else{
  const current=foodDay(activeDay),currentMeter=nutritionMeterState(current,l,true,activeDay);
  renderDashboardCoaching(currentMeter,nutritionTimelineVisual(current,l,activeDay,activeDay,currentMeter),current,activeDay);
 }
 note.style.color='#e4eaeb';
 $('extraStatus').textContent='';
 renderExtraBreakdown(d,l,m);
 return m;
}
function renderExtras(d){return renderNutritionMeter(d,routine.extraLimits)}
function renderExtraBreakdown(d,l,meter){
 let t=extraStats(d),m=extraMessages(d),counts=mealCounts(d.fuel);
 const recovery=counts.lean>=2&&counts.fuel<=4;
 if($('mealCounts'))$('mealCounts').textContent=counts.fuel+' of '+(recovery?4:5)+' fuelings · '+counts.lean+' of '+(recovery?2:1)+' Lean & Green'+(recovery?' · 4 & 2 alternative':'');
 $('extraCounts').textContent='Snacks: '+num(t.snack)+'  ·  Condiments: '+num(t.condiment);
 $('extraCarbs').textContent='Extra carbs: '+num(t.carb)+' g'+(t.unknown?' known':'');
 $('extraCarbs').style.fontWeight='700';
 $('extraWarning').textContent='';
 $('extraWarning').style.color=meter.state==='red'?'#ff9b91':'#f4cc65';
}

// Legacy custom allowance data is preserved but no longer used.
function alertExtras(before,after){let newly=after.over.filter(x=>!before.over.some(y=>y===x));if(!newly.length)return;try{navigator.vibrate?.([200,100,200]);if('Notification'in window&&Notification.permission==='granted')new Notification('Fuel Forward · Extra limit exceeded',{body:newly.join(' • ')})}catch(e){}}
function logExtraBatch(items,sharing=$('snackDialog').shareWith){
 if(!items.length||items.some(({food,quantity})=>!food?.name||!Number.isFinite(quantity)||quantity<=0))return false;
 if(sharing&&sharing!==partnerFood.active()){alert('Partner disconnected. Reopen to log privately.');return false}
 const d=routineDay(),before=extraMessages(d),entries=extraKind==='snack'?d.snacks:d.condiments,added=[];
 for(const {food,quantity} of items){
  const entry={...food,quantity,...newFoodTime()};entries.push(entry);added.push(entry);rememberProduct(extraKind,food);
  const itemKey=extraKind+':'+food.name.trim().toLowerCase(),total=(extraSessionCounts.get(itemKey)||0)+quantity;extraSessionCounts.set(itemKey,total);
 }
 routineSave();renderRoutine();
 let privateOnly=0;if(sharing)for(const entry of added)if(!partnerFood.queueFood(entry,extraKind))privateOnly++;
 const notice=$('extraLogged');if(notice)notice.textContent=privateOnly?'Logged locally; '+privateOnly+' item(s) not shared':items.length===1?'Logged '+num(extraSessionCounts.get(extraKind+':'+items[0].food.name.trim().toLowerCase()))+' × '+productName(items[0].food.name):'Logged '+items.length+' items · '+num(items.reduce((n,x)=>n+x.quantity,0))+' servings';
 alertExtras(before,extraMessages(d));return true;
}
function logExtra(food,quantity=1,sharing=$('snackDialog').shareWith){return logExtraBatch([{food,quantity}],sharing)}
let extraPickerRows=[];
function extraAdjustedQuantity(value,delta){return Math.max(0,Math.round(((Number.isFinite(value)&&value>0?value:0)+delta)*100)/100)}
function updateExtraSelection(){
 const count=extraPickerRows.filter(x=>x.check.checked).length,b=$('logSelectedExtras');
 b.disabled=!count;b.textContent=count?'Log selected ('+count+')':'Log selected';
}
// Transport is bound to the same restricted network bridge as partner sync on Android.
let nativeCatalogCall;
async function catalogRequest(item){
 const method=item?'POST':'GET',body=item?JSON.stringify(item):'';
 if(window.ThriveHealth){
  const r=await nativeCatalogCall('foodCatalog',{method,body});
  return new Response(r.body||'{}',{status:r.status});
 }
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 try{return await fetch('https://fuel-forward-record-sync.harrisj1122.workers.dev/v1/catalog',{
  method,mode:'cors',credentials:'omit',cache:'no-store',signal:controller.signal,
  ...(item?{headers:{'Content-Type':'application/json'},body}:{})
 })}finally{clearTimeout(timer)}
}
function foodKey(name){return (name||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()}
function favoriteKey(kind,name){return kind+':'+foodKey(name)}
function retiredSnack(kind,name){return kind==='snack'&&foodKey(name)==='ranch flavored net wt1207'}
function removeRetiredSnack(){
 const isRetired=food=>retiredSnack('snack',food.name);
 const favorites=routine.extraFoods?.snack;
 if(favorites?.some(isRetired))routine.extraFoods.snack=favorites.filter(food=>!isRetired(food));
 delete routine.catalogProducts?.['snack:ranch flavored net wt1207'];
}
function allowFavorite(kind,name){
 if(routine.removedFavorites)routine.removedFavorites=routine.removedFavorites.filter(k=>k!==favoriteKey(kind,name));
}
function removeFavorite(kind,food){
 const list=scanCatalog(kind),i=list.indexOf(food);
 if(i<0)return;
 rememberProduct(kind,food,false);list.splice(i,1);
 routine.removedFavorites=[...new Set([...(routine.removedFavorites||[]),favoriteKey(kind,food.name)])];
 routineSave();
}
// Whitelist product fields for sharing. Quantities, timestamps, notes, photos and identifiers stay private.
function catalogFields(food){
 const item={name:food.name.trim(),serving:typeof food.serving==='string'?food.serving.slice(0,120):'',grams:null};
 if(food.estimated===true)item.estimated=true;
 for(const nutrient of ['grams','calories','fiber','sugar','protein','fat','sugarAlcohol'])
  for(const field of [nutrient,nutrient+'UpperBound'])if(Number.isFinite(food[field])&&food[field]>=0)item[field]=food[field];
 return item;
}
async function suggestCatalogFood(food,kind){
 if(!food?.name?.trim()||!['snack','condiment'].includes(kind))return;
 const response=await catalogRequest({type:kind,...catalogFields(food)});
 if(!response.ok)throw Error('Submission unavailable');
 return (await response.json()).status;
}
function refreshExtraFavorites(kind){
 const selected=new Map(extraPickerRows.filter(x=>x.check.checked).map(x=>[x.food,x.qty.value]));
 renderExtraPicker(kind);
 for(const row of extraPickerRows)if(selected.has(row.food)){
  row.qty.value=selected.get(row.food);row.check.checked=true;row.controls.hidden=false;
 }
 updateExtraSelection();
}
// Update current products only. Logged meals are snapshots with their own names.
let catalogAliases=new Map();
function applyCatalogNames(aliases){
 if(!aliases.size)return;
 let changed=false;
 const book=routine.catalogProducts||{};
 for(const [old,food] of aliases){
  const next=favoriteKey(food.type,food.name);
  if(old===next)continue;
  if(book[old]){
   book[next]??={...book[old],name:food.name};
   delete book[old];changed=true;
  }
  if(scanKinds.includes(food.type)){
   const list=scanCatalog(food.type);
   const index=list.findIndex(x=>favoriteKey(food.type,x.name)===old);
   if(index>=0){
    const existing=list.find(x=>favoriteKey(food.type,x.name)===next);
    if(existing){
     for(const row of extraPickerRows)if(row.food===list[index])row.food=existing;
     list.splice(index,1);
    }else list[index].name=food.name;
    changed=true;
   }
  }
  for(const field of ['removedFavorites','catalogSubmissions'])if(routine[field]?.includes(old)){
   routine[field]=[...new Set(routine[field].map(k=>k===old?next:k))];changed=true;
  }
 }
 if(changed){
  routineSave();
  if($('snackDialog').open)refreshExtraFavorites(extraKind);
  if($('scanFoodDialog').open)renderScanCatalog();
 }
}
function editCatalogName(food,shared,choices,onSaved){
 const editor=document.createElement('dialog');editor.className='catalog-rename';
 editor.setAttribute('aria-label','Rename food');
 editor.innerHTML='<form><h2>Rename food</h2><label>Food name<input required maxlength="120" autocomplete="off" autocapitalize="words"></label><p class="muted"></p><small role="alert"></small><div class="row"><button type="button">Cancel</button><button class="primary" type="submit">Save name</button></div></form>';
 const form=editor.querySelector('form'),field=form.querySelector('input'),error=form.querySelector('small'),cancel=form.querySelector('[type=button]'),save=form.querySelector('[type=submit]');
 const old=favoriteKey(food.type,food.name);
 field.value=productName(food.name);
 form.querySelector('p').textContent=shared?'Changes this name for everyone. Past logs stay the same.':'This food is only on your device. Past logs stay the same.';
 cancel.onclick=()=>editor.close();
 editor.oncancel=e=>{if(save.disabled)e.preventDefault()};
 editor.onclose=()=>editor.remove();
 field.oninput=()=>{error.textContent=''};
 form.onsubmit=async e=>{
  e.preventDefault();
  if(save.disabled)return;
  const name=productName(field.value),next=favoriteKey(food.type,name);
  field.value=name;
  if(!name||name.length>120){error.textContent='Enter a name between 1 and 120 characters.';field.focus();return}
  if(old===next){editor.close();return}
  if(retiredSnack(food.type,name)||choices.has(next)||catalogAliases.has(next)&&favoriteKey(food.type,catalogAliases.get(next).name)!==old){
   error.textContent='That name is already in use. Choose another name.';return;
  }
  save.disabled=cancel.disabled=field.disabled=true;save.textContent='Saving…';
  try{
   const updated=shared?await sendCatalogRename(shared,name):{...food,name};
   if(!shared){
    // A previously scanned, unpublished food has no server record to rename.
    rememberProduct(food.type,updated,false);
    renameQueuedProduct(old,updated);
   }
   const aliases=new Map([[old,updated]]);
   if(shared){
    catalogAliases.delete(next);
    for(const prior of updated.previousNames||[])catalogAliases.set(favoriteKey(food.type,prior),updated);
   }
   applyCatalogNames(aliases);
   editor.close();onSaved(old,updated,shared);
  }catch(err){
   error.textContent=err.message==='duplicate'?'That name is already in use.':err.message==='stale'?'The catalog changed. Reopen it and try again.':err.message==='publisher'?'Check the publisher connection and device time.':'Could not save. Check your connection and try again.';
  }finally{save.disabled=cancel.disabled=field.disabled=false;save.textContent='Save name'}
 };
 document.body.append(editor);editor.showModal();field.select();
}
let catalogRead;
function readMasterCatalog(){
 if(!catalogRead)catalogRead=(async()=>{
  const response=await catalogRequest();
  if(!response.ok)throw Error('Catalog unavailable');
  const data=await response.json();
  if(!Array.isArray(data.items))throw Error('Invalid catalog response');
  const approved=new Map(),aliases=new Map();
  for(const item of data.items)if(item&&typeof item.name==='string'&&item.name.trim()&&catalogKinds.includes(item.type)&&!retiredSnack(item.type,item.name)){
   const food={...catalogFields(item),type:item.type,nameVersion:item.nameVersion||0};
   approved.set(favoriteKey(item.type,item.name),food);
   for(const name of item.previousNames||[])aliases.set(favoriteKey(item.type,name),food);
  }
  catalogAliases=aliases;applyCatalogNames(aliases);
  return approved;
 })().finally(()=>{catalogRead=null});
 return catalogRead;
}
// Only remember acknowledged submissions. A server-side match can also be pending.
const sendingFoods=new Set();
function sentForReview(id){return Array.isArray(routine.catalogSubmissions)&&routine.catalogSubmissions.includes(id)}
function rememberSubmission(id){
 if(sentForReview(id))return;
 if(!Array.isArray(routine.catalogSubmissions))routine.catalogSubmissions=[];
 routine.catalogSubmissions.push(id);
 routineSave();
}
const catalogKinds=['snack','condiment','fuel','lean','food'];
let sendCatalogRename,renameQueuedProduct=()=>{};
let publishCatalogItem=()=>{},isCatalogPublisher=()=>false;
function rememberProduct(kind,food,send=true){
 if(!catalogKinds.includes(kind)||typeof food?.name!=='string'||!food.name.trim()||retiredSnack(kind,food.name))return;
 const canonical=typeof catalogAliases!=='undefined'&&catalogAliases.get(favoriteKey(kind,food.name));
 if(canonical)food={...food,name:canonical.name};
 const id=favoriteKey(kind,food.name),entry={type:kind,...catalogFields(food)};
 const book=routine.catalogProducts??={};
 if(kind!=='food')delete book[favoriteKey('food',food.name)];
 else if(catalogKinds.some(k=>k!=='food'&&book[favoriteKey(k,food.name)]))return;
 book[id]=entry;
 if(send)publishCatalogItem(entry);
}
function collectProducts(){
 const all=new Map();
 const add=(kind,f)=>{
  if(f?.name&&catalogAliases.has(favoriteKey(kind,f.name)))return;
  if(catalogKinds.includes(kind)&&typeof f?.name==='string'&&f.name.trim())all.set(favoriteKey(kind,f.name),{type:kind,...catalogFields(f)});
 };
 for(const snack of [defaultCheese,defaultMentos,...exactNuts])add('snack',snack);
 add('condiment',defaultCreamer);
 for(const f of Object.values(routine.catalogProducts||{}))if(f)add(f.type,f);
 for(const k of scanKinds)for(const f of scanCatalog(k))add(k,f);
 return all;
}
// Recover previously saved and logged products locally. No retrospective sharing.
function recoverProducts(){
 if(routine.catalogProducts)return;
 routine.catalogProducts={};
 for(const day of Object.keys(routine.days).sort()){
  const d=routine.days[day];
  for(const f of d.snacks||[])rememberProduct('snack',f,false);
  for(const f of d.condiments||[])rememberProduct('condiment',f,false);
  for(const f of d.fuel||[])rememberProduct(f.type,f,false);
 }
 for(const k of scanKinds)for(const f of scanCatalog(k))rememberProduct(k,f,false);
 routineSave();
}
function compactInfo(food){
 const {size,estimated,nutrients}=extraPickerDetails(food);
 const short=size.replace(/(\d) g\b/g,'$1g').replace(/^1 (packet|portion|package) \((.+)\)$/i,'$2').replace(/^(\d+) (tablespoons?|teaspoons?)/i,(_,n,u)=>n+' '+(u.toLowerCase().startsWith('table')?'tbsp':'tsp'));
 const [cal,fat,carbs,protein]=nutrients.map(n=>n.value.replace(' g','g'));
 const info=document.createElement('span');info.className='food-facts';
 const portion=document.createElement('span');portion.className='food-portion';portion.textContent=(estimated?'≈ ':'')+short;
 const stats=document.createElement('span');stats.className='food-numbers';
 stats.textContent=cal+' Cal · F '+fat+' · C '+carbs+' · P '+protein;
 info.append(portion,stats);
 info.title=[size,estimated?'Estimated':'',...nutrients.map(n=>n.label+' '+n.value)].filter(Boolean).join(' · ');
 info.setAttribute('aria-label',info.title);
 info.onclick=()=>{if(portion.scrollWidth>portion.clientWidth||stats.scrollWidth>stats.clientWidth)alert(productName(food.name)+'\n'+info.title)};
 return info;
}
async function browseSharedFoods(kind,personal=false,scanner=false){
 const dialog=document.createElement('dialog');dialog.className='catalog-dialog';
 const heading=document.createElement('h2');heading.id='catalogHeading';heading.textContent=personal?'My favorites':'Master catalog';
 dialog.setAttribute('aria-labelledby',heading.id);
 const search=document.createElement('input');search.type='search';search.placeholder=scanner?'Search all foods':'Search '+kind+'s';search.setAttribute('aria-label',search.placeholder);
 const status=document.createElement('small');status.setAttribute('role','status');
 const results=document.createElement('div');results.className='catalog-results';
 const close=document.createElement('button');close.type='button';close.textContent='Done';close.onclick=()=>dialog.close();
 dialog.append(heading,search,status,results,close);document.body.append(dialog);
 dialog.onclose=()=>dialog.remove();dialog.showModal();
 let state='Loading shared foods…',approved=new Map(),failed='';
 const draw=()=>{
  if(!dialog.open)return;
  const scroll=results.scrollTop;
  results.replaceChildren();
  const q=foodKey(search.value);
  const choices=new Map([...approved,...collectProducts()]);
  if(scanner)for(const f of choices.values())if(f.type!=='food')choices.delete(favoriteKey('food',f.name));
  const foods=[...choices.values()].filter(f=>scanner||f.type===kind||f.type==='food'&&!choices.has(favoriteKey(kind,f.name)));
  const matches=foods.filter(f=>foodKey(productName(f.name)+' '+productSize(f)).includes(q)).sort((a,b)=>a.name.localeCompare(b.name));
  status.textContent=state;status.hidden=!state;
  for(const food of matches){
   const category=food.type==='food'?kind:food.type;
   const local=category?scanCatalog(category):[];
   const key=foodKey(food.name),id=favoriteKey(category,food.name);
   const current=()=>local.find(x=>foodKey(x.name)===key);
   if(personal&&!current())continue;
   const row=document.createElement('div');row.className='catalog-row';
   const label=document.createElement(scanner?'button':'span');label.className='catalog-name';label.textContent=productName(food.name);label.title=productName(food.name);
   if(scanner){
    label.type='button';
    label.onclick=()=>{if(category)$('scanKind').value=category;scanLabel={};fillScanFood(food);renderScanCatalog();dialog.close()};
   }
   const button=document.createElement('button');button.type='button';button.className='favorite-star';
   const paint=()=>{
    const on=!!current(),action=on?'Unfavorite ':'Favorite ';
    button.textContent=on?'★':'☆';button.setAttribute('aria-pressed',String(on));
    button.title=action+productName(food.name);button.setAttribute('aria-label',button.title);
   };paint();
   button.onclick=()=>{
    if(!category){
     const select=document.createElement('select');select.setAttribute('aria-label','Favorite category');
     select.innerHTML='<option value="">Choose a favorite list</option><option value="snack">Snacks</option><option value="condiment">Condiments</option><option value="fuel">Fuelings</option><option value="lean">Lean &amp; Green</option>';
     select.onchange=()=>{
      const k=select.value;if(!k)return;
      allowFavorite(k,food.name);
      const target=scanCatalog(k);
      if(!target.some(f=>foodKey(f.name)===key))target.push(catalogFields(food));
      rememberProduct(k,food,false);routineSave();$('scanKind').value=k;renderScanCatalog();draw();
     };
     label.replaceWith(select);select.focus();return
    }
    const saved=current();
    if(saved)removeFavorite(category,saved);
    else{allowFavorite(category,food.name);local.push(catalogFields(food));rememberProduct(category,food,false);routineSave()}
    if(scanner)renderScanCatalog();else refreshExtraFavorites(kind);
    if(personal||food.type==='food')draw();else paint();
   };
   let title=label;
   const masterId=favoriteKey(food.type,food.name),shared=approved.get(masterId);
   if(personal||(!state&&(!shared||isCatalogPublisher()))){
    title=document.createElement('div');title.className='catalog-editable';
    const edit=document.createElement('button');edit.type='button';edit.textContent=personal?'Edit':'Rename';
    edit.setAttribute('aria-label',edit.textContent+' '+productName(food.name));
    edit.onclick=personal?()=>{const saved=current();if(saved)openFavoriteEditor(saved,draw);else draw()}:()=>editCatalogName(food,shared,choices,(old,updated,wasShared)=>{
     if(wasShared){approved.delete(old);approved.set(favoriteKey(updated.type,updated.name),updated)}
     search.value='';draw();
     status.hidden=false;status.textContent='Renamed to '+updated.name+'.';
    });
    title.append(label,edit);
   }
   row.append(title,button,compactInfo(food));

   if(personal&&!approved.has(id)&&!isCatalogPublisher()){
    if(sentForReview(id)||sendingFoods.has(id)){
     const note=document.createElement('small');note.className='catalog-state';
     note.textContent=sentForReview(id)?'Submitted for review':'Checking submission…';
     row.append(note);
    }else if(!state){
     const submit=document.createElement('button');submit.type='button';submit.className='catalog-submit';
     submit.textContent=failed===id?'Couldn’t submit · Try again':'Submit for review';
     submit.setAttribute('aria-label',submit.textContent+' · '+productName(food.name));
     submit.onclick=async()=>{
      if(sendingFoods.has(id)||sentForReview(id)||approved.has(id))return draw();
      if(!confirm('Submit “'+productLabel(food)+'” to the master catalog for review? Its name, size and nutrition details may become public.'))return;
      sendingFoods.add(id);failed='';draw();
      try{
       approved=await readMasterCatalog();
       if(!approved.has(id)&&!sentForReview(id)){
        const result=await suggestCatalogFood(food,kind);
        if(result!=='pending'&&result!=='exists')throw Error('No receipt');
        rememberSubmission(id);
        if(result==='exists')approved=await readMasterCatalog();
       }
      }catch{if(!sentForReview(id))failed=id}
      finally{sendingFoods.delete(id);draw();if(!dialog.open)document.dispatchEvent(new Event('catalogReceipt'))}
     };
     row.append(submit);
    }
   }
   results.append(row);
  }
  if(!results.childElementCount&&!state){status.hidden=false;status.textContent=q?'No matching foods.':personal?'No favorites yet.':'No foods yet.'}
  results.scrollTop=scroll;
 };
 const refresh=async()=>{
  try{approved=await readMasterCatalog();state=''}
  catch{state='Showing foods on this device. Shared catalog unavailable.'}
  draw();
 };
 const receipt=()=>{if(dialog.open)refresh()};
 if(personal)document.addEventListener('catalogReceipt',receipt);
 dialog.addEventListener('close',()=>document.removeEventListener('catalogReceipt',receipt));
 search.oninput=()=>{draw();results.scrollTop=0};draw();
 await refresh();
}
// Values are for one recorded serving. The quantity controls affect the log only.
function extraPickerDetails(food){
 const text=value=>typeof value==='string'?value.trim().replace(/\s+/g,' '):'';
 const portion=productSize(food)||text(food.servingSize)||text(food.productSize)||text(food.packageSize)||text(food.size);
 const size=portion==='1'?'1 serving':portion||'Size unknown';
 const fields=[['calories','Calories'],['fat','Fat'],['grams','Carbs'],['protein','Protein']];
 const nutrients=fields.map(([key,label])=>{
  const amount=food[key],limit=food[key+'UpperBound'],unit=key==='calories'?'':' g';
  const value=Number.isFinite(amount)&&amount>=0?amount+unit:
   Number.isFinite(limit)&&limit>0?'<'+limit+unit:'—';
  return {label,value};
 });
 return {size,estimated:food.estimated===true,nutrients};
}
function extraPickerLabel(food,check){
 const details=extraPickerDetails(food);
 const body=document.createElement('span');body.className='extra-pick-body';
 const name=document.createElement('span');name.className='extra-pick-name';name.textContent=productName(food.name);
 const size=details.size+(details.estimated?' · Estimated':'');
 const description=details.nutrients.map(({label,value})=>label+' '+(value==='—'?'unknown':value));
 check.setAttribute('aria-label','Select '+name.textContent+' ('+size+'), '+description.join(', '));
 body.append(name);return body;
}
function renderExtraPicker(kind){
 const box=$('snackOptions');box.replaceChildren();extraPickerRows=[];
 const browse=document.createElement('button');browse.type='button';browse.textContent='Browse master catalog';browse.onclick=()=>browseSharedFoods(kind);const mine=document.createElement('button');mine.type='button';mine.textContent='My favorites';mine.onclick=()=>browseSharedFoods(kind,true);
 const actions=document.createElement('div');actions.className='catalog-actions';actions.append(browse,mine);box.append(actions);
 if(!routine.extraFoods[kind].length){
  const empty=document.createElement('small');empty.className='empty-favorites';empty.textContent='Tap ☆ in the master catalog to add favorites.';box.append(empty);
 }

 for(const food of routine.extraFoods[kind]){
  const row=document.createElement('div');row.className='extra-pick-row';
  const label=document.createElement('label');label.className='extra-pick-label';
  const check=document.createElement('input');check.type='checkbox';
  const description=extraPickerLabel(food,check);
  const qty=document.createElement('input');qty.type='number';qty.className='extra-pick-qty';qty.min='0.25';qty.step='0.25';qty.value='1';qty.required=true;qty.setAttribute('aria-label','Servings of '+productName(food.name)+(food.serving?' ('+food.serving+')':''));
  label.title=productLabel(food);
  const controls=document.createElement('div');controls.className='extra-pick-controls';controls.hidden=true;
  const minus=document.createElement('button'),plus=document.createElement('button');minus.type=plus.type='button';minus.textContent='−';plus.textContent='+';minus.setAttribute('aria-label','Remove one serving of '+productName(food.name));plus.setAttribute('aria-label','Add one serving of '+productName(food.name));
  const adjust=delta=>{const next=extraAdjustedQuantity(qty.valueAsNumber,delta);if(next===0){check.checked=false;controls.hidden=true;qty.value='1';updateExtraSelection()}else qty.value=String(next)};
  minus.onclick=()=>adjust(-1);plus.onclick=()=>adjust(1);controls.append(minus,qty,plus);
  label.append(check,description);row.append(label,controls,compactInfo(food));box.append(row);
  check.onchange=()=>{controls.hidden=!check.checked;if(!check.checked)qty.value='1';updateExtraSelection()};
  extraPickerRows.push({food,check,qty,controls});
 }
 updateExtraSelection();
}
$('logSelectedExtras').onclick=()=>{
 const selected=extraPickerRows.filter(x=>x.check.checked);
 if(!selected.length||selected.some(x=>!x.qty.reportValidity()))return;
 if(logExtraBatch(selected.map(x=>({food:x.food,quantity:x.qty.valueAsNumber})))){
  for(const x of selected){x.check.checked=false;x.qty.value='1';x.controls.hidden=true}
  updateExtraSelection();
 }
};
function openExtra(kind,shared=false){
 $('snackDialog').shareWith=shared===true?partnerFood.active():null;
 if(!$('snackDialog').open||extraKind!==kind)extraSessionCounts.clear();
 extraKind=kind;$('extraLogged').textContent='';$('snackTitle').textContent=kind==='snack'?'Log snack or gum':'Log condiment';
 if(shared===true)$('snackTitle').textContent+=' · For both';
 renderExtraPicker(kind);
 if(!$('snackDialog').open)$('snackDialog').showModal()
}
$('snackNow').onclick=()=>openExtra('snack');
$('condimentNow').onclick=()=>openExtra('condiment');
$('snackClose').onclick=()=>$('snackDialog').close();
const extraNutrients={calories:'extraCalories',fat:'extraFat',grams:'extraGrams',protein:'extraProtein'};
let editTarget=null;
function openFavoriteEditor(food,redraw){
 editTarget={food,kind:extraKind,redraw};
 $('snackForm').reset();
 $('snackCustom').value=productName(food?.name);
 $('extraServing').value=food?extraPickerDetails(food).size.replace(/^Size unknown$/,''):'';
 for(const [key,id] of Object.entries(extraNutrients)){
  const limit=food?.[key+'UpperBound'];
  $(id).value=food?.[key]??(limit!=null?'<'+limit:'');
 }
 $('extraError').hidden=true;
 $('extraDetails').showModal();$('extraDetails').scrollTop=0;
}
function extraError(message,field){
 $('extraError').textContent=message;$('extraError').hidden=false;
 $(field).focus();return null;
}
function readExtra(){
 const name=productName($('snackCustom').value),original=editTarget.food;
 if(!name)return extraError('Enter a food name.','snackCustom');
 if(retiredSnack(editTarget.kind,name))return extraError('That duplicate was removed. Choose the 36 g ranch snack.','snackCustom');
 // Only change the fields shown in this form. Keep the barcode, fiber, sugars and label metadata.
 const food={...original,name,serving:$('extraServing').value.trim()};
 for(const [key,id] of Object.entries(extraNutrients)){
  const value=parseScanAmount($(id).value);
  if(value.invalid)return extraError('Enter a nonnegative amount, a value like <1, or leave it blank.',id);
  const limit=key+'UpperBound';
  if(original&&(original[key]??null)===value.value&&(original[limit]??null)===(value.upperBound??null))continue;
  food[key]=value.value;
  if(value.upperBound!=null)food[limit]=value.upperBound;else delete food[limit];
  food.nutrientStatus={...food.nutrientStatus,[key]:$(id).value.trim()?'manual':'unknown'};
 }
 return food;
}
$('extraCancel').onclick=()=>$('extraDetails').close();
$('snackForm').onsubmit=e=>{
 e.preventDefault();
 const {food:original,kind,redraw}=editTarget;
 const food=readExtra();if(!food)return;
 const list=scanCatalog(kind),key=foodKey(food.name);
 if(!list.includes(original))return extraError('Favorites changed. Reopen this item to edit it.','snackCustom');
 if(list.some(f=>f!==original&&foodKey(f.name)===key))return extraError('Already a favorite. Choose Edit in My favorites.','snackCustom');
 if(original){
  if(foodKey(original.name)!==key){
   const old=favoriteKey(kind,original.name);
   delete routine.catalogProducts?.[old];
   routine.removedFavorites=[...new Set([...(routine.removedFavorites||[]),old])];
  }
  // Replace only the favorite. Keep the current selection and leave prior food logs alone.
  list[list.indexOf(original)]=food;
  for(const row of extraPickerRows)if(row.food===original)row.food=food;
 }
 allowFavorite(kind,food.name);rememberProduct(kind,food);routineSave();
 const scroll=$('snackOptions').scrollTop;
 refreshExtraFavorites(kind);$('snackOptions').scrollTop=scroll;
 $('extraDetails').close();redraw?.();
 $('extraLogged').textContent='Favorite updated.';
};
const fuelAlarmStartup=Date.now();
let nativeFuelAlarms=false,lastFuelAlarmPayload='',webAlarmContext=null,webAlarmTarget=0;
routine.fuelAlerts={sound:true,vibrate:true,volume:80,...(routine.fuelAlerts||{})};
function alarmBridge(action,extra={}){
 try{window.ThriveHealth?.postMessage(JSON.stringify({action,...extra}))}catch(e){}
}
// First and final planned meal check-ins use only local progress; optional extra fuelings are excluded.
function fuelCheckinText(day,logs,first=false){
 const counts=mealCounts(logs),entry=state.logs[day],index=diff(parse(day),parse(state.start)),scheduled=index>=0&&index<workoutRows().length;
 const pending=scheduled&&!entry?.rest&&!workoutComplete(entry);
 if(first||logs.length===0)return pending?'Would you like to do your daily exercise challenge this morning?':'';
 const planned=Math.max(Math.min(counts.fuel,5)+Math.min(counts.lean,1),Math.min(counts.fuel,4)+Math.min(counts.lean,2));
 if(planned!==5||plannedMealsComplete(logs))return '';
 const d=foodDay(day),parts=[],goal=Number.isFinite(routine.goal)&&routine.goal>0?routine.goal:8000;
 const steps=Number.isFinite(d.steps)&&d.stepSource?Math.max(0,Math.round(d.steps)):null;
 const wg=Number.isFinite(routine.waterGoal)&&routine.waterGoal>=0?routine.waterGoal:64;
 const oz=Math.round((d.water||[]).reduce((n,x)=>n+(Number.isFinite(x.oz)?Math.max(0,x.oz):0),0)*10)/10;
 if(steps===null)parts.push('Steps: sync to see progress.');
 else parts.push('Steps: '+steps.toLocaleString()+'/'+goal.toLocaleString()+(steps>=goal?' — goal reached!': ' ('+(goal-steps).toLocaleString()+' left).'));
 if(wg>0)parts.push('Water: '+oz+'/'+wg+' oz'+(oz>=wg?' — goal reached!':' ('+Math.round((wg-oz)*10)/10+' oz left).'));
 if(pending)parts.push('Take a little time for your daily exercise challenge.');
 else if(scheduled&&entry?.rest)parts.push('Enjoy your rest day.');
 else if(scheduled&&workoutComplete(entry))parts.push('Exercise challenge complete!');
 if(steps!==null&&steps>=goal&&(wg===0||oz>=wg)&&!pending)parts.push('Great work today!');
 return parts.join(' ');
}
// Native background actions are committed on the phone before a watch gets a response.
// IDs survive reloads and retries. Acknowledge only after durable local storage succeeds.
window.ffImportMeals=function(events){
 if(!window.ThriveHealth||!Array.isArray(events)||!events.length)return;
 // Validate the entire batch before changing either log.
 for(const e of events){
  if(!e||!/^[a-f0-9-]{36}$/.test(e.id)||!['lean','fuel','water','snack'].includes(e.type)||!Number.isSafeInteger(e.time)||
     !/^\d{4}-\d{2}-\d{2}$/.test(e.day)||typeof e.zone!=='string')return;
  if(e.type==='snack'&&(!e.food||typeof e.food.name!=='string'||!e.food.name.trim()||
     !Number.isInteger(e.quantity*4)||typeof e.quantity!=='number'||e.quantity<.25||e.quantity>100))return;
  if(e.type==='water'&&(![8,12,20,40].includes(e.oz)||e.localDate!==e.day))return;
 }
 const seen=new Set(routine.quickMealIds||[]);
 for(const e of events){
  if(seen.has(e.id))continue;
  const d=foodDay(e.day),water=e.type==='water',snack=e.type==='snack',list=water?d.water:snack?d.snacks:d.fuel;
  if(!list.some(x=>x.quickId===e.id)){
   const common={time:e.time,zone:e.zone,quickId:e.id};
   list.push(water?{...common,oz:e.oz}:snack?
    {...catalogFields(e.food),...common,localDate:e.localDate,quantity:e.quantity}:
    {...common,localDate:e.localDate,type:e.type});
   list.sort((a,b)=>a.time-b.time);
  }
  seen.add(e.id);
 }
 routine.quickMealIds=[...seen].slice(-128);
 clearAdaptiveCache();
 try{localStorage.setItem(routineKey,JSON.stringify(routine))}
 catch(e){$('storageWarning').hidden=false;return}
 // Persist explicit partner requests before releasing the native batch.
 if(events.some(e=>e.type==='fuel'&&e.partner)){
  try{if(!partnerFood?.importWatch(events))return}
  catch{$('storageWarning').hidden=false;return}
 }
 alarmBridge('quickMealsSaved',{id:events.at(-1).id});
 lastFuelAlarmPayload='';
 renderRoutine();
};
function watchFavorites(){
 return (routine.extraFoods?.snack||[]).filter(f=>typeof f?.name==='string'&&f.name.trim())
  .map(food=>({...catalogFields(food),serving:extraPickerDetails(food).size}));
}
function syncFuelAlarm(force=false){
 const day=activeFoodDate(),d=foodDay(day),next=nextFuel(day,d.fuel,d.snacks),now=Date.now();
 // Stop old alerts after the meal is recorded; after the final meal schedule tomorrow's first reminder.
 const tomorrow=iso(add(parse(today()),1));
 const target=next===null||next<now-40*60000?dayTime(tomorrow,preferredForDay(tomorrow)[0]):next;
 const kind=target===next?(optionalLongDayFueling(d.fuel)?'optional':' '+nextName(d.fuel)).trim():'meal';
 const checkin=kind==='optional'?'':target===next?fuelCheckinText(day,d.fuel):fuelCheckinText(tomorrow,[],true);
 const p={target,kind,checkin,fallbackCheckin:fuelCheckinText(tomorrow,[],true),fallbackTarget:kind==='optional'?dayTime(tomorrow,preferredForDay(tomorrow)[0]):0,sound:!!routine.fuelAlerts.sound,vibrate:!!routine.fuelAlerts.vibrate,volume:Math.min(100,Math.max(10,Number(routine.fuelAlerts.volume)||80))};
 p.quickPlan={day,local:today(),carry:!!routine.activeFood?.carry,last:d.fuel.at(-1)?.time||0,
  ...mealCounts(d.fuel),first:preferredForDay(tomorrow)[0],exact:routine.exactFuelTimer===true};
 if(webAlarmTarget&&webAlarmTarget!==next){if($('fuelAlarmDialog').open)$('fuelAlarmDialog').close();webAlarmTarget=0}
 if(nativeFuelAlarms){
  // Keep recent meal times on the phone for delayed watch taps, even after midnight.
  const since=iso(add(parse(today()),-7));
  p.mealHistory=Object.fromEntries(Object.entries(routine.days).filter(([date,d])=>
    date>=since&&Array.isArray(d?.fuel)&&d.fuel.length).map(([date,d])=>
    [date,d.fuel.map(({time,type})=>({time,type}))]));
  p.watchSnacks=watchFavorites();
  p.recentSnacks=d.snacks.filter(x=>x.time>=(d.fuel.at(-1)?.time||0)&&x.time<=now).sort((a,b)=>a.time-b.time)
   .map(({time,quantity,grams,calories,protein,fat})=>({time,quantity,grams,calories,protein,fat}));
  const key=JSON.stringify(p);if(force||key!==lastFuelAlarmPayload){lastFuelAlarmPayload=key;alarmBridge('scheduleFuelAlarm',p)}}
}
window.ffRefreshFuelCheckin=()=>syncFuelAlarm();
function applyFuelAlarmStatus(msg){
 nativeFuelAlarms=true;
 $('fuelNotifyStatus').textContent=msg.allowed?(msg.exact?'Notifications enabled.':'Notifications enabled. Android may delay alarms.'):'Enable notifications to receive reminders when the app is closed.';
 $('fuelNotify').textContent=msg.allowed?'Notification settings':'Enable notifications';
 $('fuelExact').hidden=!!msg.exact;
 if($('fuelAlarmDialog').open)$('fuelAlarmDialog').close();
 syncFuelAlarm();
}
function unlockFuelAudio(){
 if(nativeFuelAlarms||!routine.fuelAlerts.sound)return;
 try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;webAlarmContext=webAlarmContext||new A();if(webAlarmContext.state==='suspended')webAlarmContext.resume().catch(()=>{})}catch(e){}
}
document.addEventListener('pointerdown',unlockFuelAudio,{passive:true});
function webAlarmSound(strong){
 if(!routine.fuelAlerts.sound||!webAlarmContext||webAlarmContext.state!=='running')return;
 try{const a=webAlarmContext,now=a.currentTime,volume=Math.min(1,Math.max(.1,routine.fuelAlerts.volume/100));for(let i=0;i<(strong?4:1);i++){const o=a.createOscillator(),g=a.createGain(),t=now+i*.43;o.type='sine';o.frequency.value=i%2?740:988;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume*.35,t+.025);g.gain.exponentialRampToValueAtTime(.001,t+.28);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+.30)}}catch(e){}
}
function browserFuelAlarm(target,now,d){
 if(optionalLongDayFueling(d.fuel)){
  if(now<target||now>target+40*60000||routine.notified['optional-'+target])return;
  routine.notified['optional-'+target]=true;routineSave();
  if('Notification'in window&&Notification.permission==='granted'){
   const title='Still awake?',body='Consider another fueling if you expect to stay awake.';
   try{if(navigator.serviceWorker)navigator.serviceWorker.getRegistration().then(reg=>reg?reg.showNotification(title,{body,tag:'fuel-alarm',silent:true}):new Notification(title,{body,silent:true})).catch(()=>{});else new Notification(title,{body,silent:true})}catch(e){}
  }
  return;
 }
 if(now<target-15*60000||now>target+40*60000)return;
 const snooze=routine.fuelSnooze?.target===target?routine.fuelSnooze.until:0;
 if(snooze&&now<snooze)return;
 const stage=snooze?'snooze-'+snooze:now>=target+10*60000?'late':now>=target?'due':'pre';
 const key='fuel-'+target+'-'+stage;
 if(routine.notified[key]||(stage==='pre'&&routine.notified['target-'+target]))return;
 routine.notified[key]=true;routineSave();
 const strong=stage!=='pre',title=strong?'Time to fuel!':'Fueling coming up',base=strong?'Your next '+nextName(d.fuel)+' is due.':'Your target is '+timeLabel(target)+'.',checkin=strong?fuelCheckinText(activeFoodDate(),d.fuel):'',body=[base,checkin].filter(Boolean).join(' ');
 if(routine.fuelAlerts.vibrate)try{navigator.vibrate?.(strong?[500,200,500,200,700]:[200,100,200])}catch(e){}
 webAlarmSound(strong);
 if('Notification'in window&&Notification.permission==='granted')try{
  if(navigator.serviceWorker)navigator.serviceWorker.getRegistration().then(reg=>{if(reg)reg.showNotification(title,{body,tag:'fuel-alarm',silent:true}).catch(()=>{});else try{new Notification(title,{body,tag:'fuel-alarm',silent:true})}catch(e){}}).catch(()=>{});
  else new Notification(title,{body,tag:'fuel-alarm',silent:true});
 }catch(e){}
 if(strong&&!document.hidden){webAlarmTarget=target;$('fuelAlarmMessage').textContent=body;if(!$('fuelAlarmDialog').open)$('fuelAlarmDialog').showModal()}
}
$('fuelAlarmOpen').onclick=()=>$('fuelAlarmDialog').close();
$('fuelAlarmSnooze').onclick=()=>{if(webAlarmTarget){routine.fuelSnooze={target:webAlarmTarget,until:Date.now()+10*60000};routineSave()}$('fuelAlarmDialog').close()};
function renderFuelAlertSettings(){
 $('fuelSound').checked=!!routine.fuelAlerts.sound;$('fuelVibration').checked=!!routine.fuelAlerts.vibrate;
 $('fuelVolume').value=routine.fuelAlerts.volume;$('fuelVolumeValue').textContent=routine.fuelAlerts.volume+'%';$('fuelVolumeRow').hidden=!routine.fuelAlerts.sound;
}
function saveFuelAlertSettings(){routine.fuelAlerts.sound=$('fuelSound').checked;routine.fuelAlerts.vibrate=$('fuelVibration').checked;routine.fuelAlerts.volume=Number($('fuelVolume').value);routineSave();renderFuelAlertSettings();syncFuelAlarm()}
$('fuelSound').onchange=saveFuelAlertSettings;$('fuelVibration').onchange=saveFuelAlertSettings;$('fuelVolume').oninput=saveFuelAlertSettings;
$('fuelExact').onclick=()=>alarmBridge('fuelExactPermission');
$('fuelNotify').onclick=async()=>{
 if(nativeFuelAlarms){alarmBridge('fuelNotificationPermission');return}
 const el=$('fuelNotifyStatus');if(!('Notification'in window)){el.textContent='Install the updated Android APK for background alarms.';return}
 try{const permission=await Notification.requestPermission();el.textContent=permission==='granted'?'Permission granted. Browser reminders require the app to remain active.':'Notifications not enabled.'}catch(e){el.textContent='Install the updated Android APK for background alarms.'}
};
renderFuelAlertSettings();
if($('exactFuelTimer')){const control=$('exactFuelTimer');control.checked=routine.exactFuelTimer===true;control.onchange=()=>{routine.exactFuelTimer=control.checked;routineSave();renderRoutine();fuelTick()};$('settings').addEventListener('close',()=>{control.checked=routine.exactFuelTimer===true})}

$('stepGoal').value=routine.goal;$('stepGoalSave').onclick=()=>{let v=$('stepGoal').valueAsNumber;if(Number.isInteger(v)&&v>0&&v<=200000){routine.goal=v;routineSave();renderRoutine()}};
function refreshWakingSettings(){
 const schedule=dailySchedule(today()),format=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
 $('wakeTime').value=format(schedule.wake);$('bedTime').value=format(schedule.bed);
 $('wakingStatus').textContent=schedule.manual?'Custom waking hours.':schedule.learned?'Learned waking hours (estimated from activity).':'Automatic pacing uses a default schedule until enough records exist.';
}
if($('wakeTime')){
 refreshWakingSettings();
 const saveWakingHours=()=>{
  const minute=x=>{const [h,m]=x.split(':').map(Number);return h*60+m},wake=minute($('wakeTime').value),bed=minute($('bedTime').value);
  if(!Number.isFinite(wake)||!Number.isFinite(bed)||bed-wake<480){$('wakingStatus').textContent='Choose a same-day waking window of at least 8 hours.';return}
  const next={...routine,wakingHours:{wake,bed},wakingHoursEditedAt:Date.now()};
  try{localStorage.setItem(routineKey,JSON.stringify(next))}catch(e){$('storageWarning').hidden=false;$('wakingStatus').textContent='Could not save waking hours. Please retry.';return}
  routine=next;clearAdaptiveCache();refreshWakingSettings();renderRoutine();$('wakingStatus').textContent='Waking hours saved.';
 };
 $('wakingSave').onclick=saveWakingHours;
 for(const id of ['wakeTime','bedTime'])$(id).addEventListener('change',saveWakingHours);
 $('wakingAuto').onclick=()=>{
  const next={...routine,wakingHoursEditedAt:Date.now()};delete next.wakingHours;
  try{localStorage.setItem(routineKey,JSON.stringify(next))}catch(e){$('storageWarning').hidden=false;$('wakingStatus').textContent='Could not save waking hours. Please retry.';return}
  routine=next;clearAdaptiveCache();refreshWakingSettings();renderRoutine();
 };
}
if($('waterGoal')&&$('waterGoalSave')){$('waterGoal').value=Number.isFinite(routine.waterGoal)?routine.waterGoal:64;$('waterGoalSave').onclick=()=>{const v=$('waterGoal').valueAsNumber;if(Number.isFinite(v)&&v>=0&&v<=200){routine.waterGoal=v;routineSave();renderRoutine()}};}
$('fuelCalendar').onclick=()=>{let lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Fuel Forward//Fueling//EN','CALSCALE:GREGORIAN'];for(let i=0;i<meals.length;i++){let m=preferred[i],t=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');lines.push('BEGIN:VEVENT','UID:step-it-up-fuel-'+today()+'-'+i+'@local','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,''),'DTSTART:'+stamp(parse(today()),t),'DURATION:PT10M','RRULE:FREQ=DAILY','SUMMARY:'+meals[i].name,'BEGIN:VALARM','TRIGGER:-PT15M','ACTION:DISPLAY','DESCRIPTION:Upcoming '+meals[i].name,'END:VALARM','END:VEVENT')}lines.push('END:VCALENDAR');download('step-it-up-fueling-reminders.ics','text/calendar',lines.join('\r\n')+'\r\n')};

function compositionFields(){return [["weightLb","Weight","lb"],["bodyFatPct","Body Fat","%"],["visceral","Visceral Fat",""],["fatFreeLb","Fat-free Body Weight","lb"],["bmi","BMI",""],["fatMassLb","Fat Mass","lb"],["subFat","Subcutaneous Fat","%"],["musclePct","Muscle Percentage","%"],["muscleLb","Muscle Mass","lb"],["skeletal","Skeletal Muscle","%"],["skeletalLb","Skeletal Muscle Mass","lb"],["bonePct","Bone Percentage","%"],["boneLb","Bone Mass","lb"],["metAge","Metabolic Age",""],["bmr","BMR"," kcal/day"],["waterPct","Body Water","%"],["waterLb","Body Water Mass","lb"],["protein","Protein","%"],["proteinLb","Protein Mass","lb"],["ffmi","Fat-free Mass Index"," kg/m²"]]}
function compositionPut(date,key,value,time,source,color,sourceCount){
 if(!Number.isFinite(value)||value<0||!Number.isFinite(time))return;
 const d=foodDay(date);d.composition=d.composition||{};const old=d.composition[key];
 const counted=Number.isInteger(sourceCount)&&sourceCount>0;
 const olderBridge=source==='Health Connect'&&!counted&&old?.source==='Health Connect'&&old.sourceCount;
 if(olderBridge)return;
 if(!old||time>old.time||(time===old.time&&(source!=='Health Connect'||counted))){
  d.composition[key]={value,time,source,...(color?{color}:{}),...(counted?{sourceCount}:{})};
 }
}
// One vote per originating app per day, using its latest valid measurement.
function dailySourceAverages(records,valueKey,min,max){
 const groups=new Map();
 for(const r of records||[]){
  if(!r||typeof r.date!=='string'||!Number.isFinite(r.time)||!Number.isFinite(r[valueKey])||r[valueKey]<min||r[valueKey]>max)continue;
  const key=r.date+'|'+(r.key||'');let g=groups.get(key);if(!g){g=new Map();groups.set(key,g);}
  const origin=typeof r.origin==='string'&&r.origin.trim()?r.origin.trim():null;
  const old=g.get(origin);if(!old||r.time>old.time||(r.time===old.time&&r[valueKey]>old[valueKey]))g.set(origin,r);
 }
 return [...groups.values()].map(g=>{
  const identified=[...g].filter(([origin])=>origin!==null).map(([,r])=>r);
  const values=identified.length?identified:[g.get(null)];
  const latest=values.reduce((a,b)=>a.time>=b.time?a:b);
  return {...latest,[valueKey]:values.reduce((sum,r)=>sum+r[valueKey],0)/values.length,...(identified.length?{sourceCount:identified.length}:{})};
 });
}
// Optional local personal profile. Never infer sex or date of birth from measurements.
// A partial ISO date preserves the user's actual precision instead of inventing a birthday.
function profileAgeRange(birth,date){
 if(!/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(birth||'')||!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return null;
 const [y,m,d]=birth.split('-').map(Number);
 const [cy,cm,cd]=date.split('-').map(Number);
 if(y<1900||y>cy||m!==undefined&&(m<1||m>12)||d!==undefined&&(d<1||d>new Date(Date.UTC(y,m,0)).getUTCDate()))return null;
 const earliest=birth.length===4?birth+'-01-01':birth.length===7?birth+'-01':birth;
 if(earliest>date)return null;
 const latest=birth.length===4?birth+'-12-31':birth.length===7?birth+'-'+String(new Date(Date.UTC(y,m,0)).getUTCDate()).padStart(2,'0'):birth;
 const ageAt=x=>cy-y-(date.slice(5)<x.slice(5)?1:0);
 const low=Math.max(0,ageAt(latest)),high=ageAt(earliest);
 return low<=120&&high>=0?{low,high:Math.min(120,high)}:null;
}
function profileAge(birth,date){const r=profileAgeRange(birth,date);return r?Math.round((r.low+r.high)/2):null}
function heightParts(m){if(!Number.isFinite(m)||m<=0)return ['',''];const inches=Math.round(m/0.0254*10)/10,feet=Math.floor(inches/12);return [feet,Math.round((inches-feet*12)*10)/10]}
function heightFromParts(feet,inches){if(feet===''&&inches==='')return null;if(feet==='')return NaN;const ft=Number(feet),inch=inches===''?0:Number(inches),total=ft*12+inch;return Number.isInteger(ft)&&ft>=1&&ft<=8&&Number.isFinite(inch)&&inch>=0&&inch<12&&total>=20&&total<=100?total*0.0254:NaN}
function syncedHeight(date){
 const rows=Object.entries(routine.days).filter(([day,e])=>day<=date&&e.composition?.heightM?.value>=0.508&&e.composition.heightM.value<=2.54).sort((a,b)=>b[0].localeCompare(a[0]));
 return rows[0]?.[1]?.composition?.heightM||null;
}
function profileHeight(date){return syncedHeight(date)?.value||routine.compositionHeightM||syncedHeight(today())?.value||null}
function estimateRestingEnergy(weightLb,heightM,age,sex){
 if(!Number.isFinite(weightLb)||weightLb<=0||!Number.isFinite(heightM)||heightM<0.508||heightM>2.54||!Number.isInteger(age)||age<19||age>78||!['male','female'].includes(sex))return null;
 const value=10*weightLb*0.45359237+625*heightM-5*age+(sex==='male'?5:-161);
 return value>0?Math.round(value):null;
}
function renderProfile(){
 const synced=syncedHeight(today()),note=$('profileHeightStatus'),r=profileAgeRange(routine.profile?.birthDate,today());
 if(note){const p=heightParts(synced?.value);note.textContent=synced?'Synced height: '+p[0]+' ft '+p[1]+' in.':''}
 const el=$('profileAge');if(el)el.textContent=!r?'':r.low===r.high?'Age: '+r.low+' years':'Age: '+r.low+'–'+r.high+' years (approx.)';
}
function compositionDay(date,d){
 const out={...(d.composition||{})};
 function set(k,v,t,source){if(Number.isFinite(v)&&Number.isFinite(t)&&(!out[k]||t>out[k].time))out[k]={value:v,time:t,source}}
 if(['Health Connect','Google Health','Manual'].includes(d.weightSource))set('weightLb',d.weightLb,d.weightTime,d.weightSource);
 set('bodyFatPct',d.bodyFatPct,d.bodyFatTime,d.bodyFatSource||'Health Connect');
// Screenshots are reviewed locally. Keep one contribution per app, metric and date.
{
 const groups={};
 for(const [source,metrics] of Object.entries(d.scaleScreens||{})){
  for(const [key] of compositionFields()){
   const item=metrics?.[key];
   if(Number.isFinite(item?.value)&&Number.isFinite(item.time))(groups[key]??=[]).push({...item,source});
  }
 }
 for(const [key,items] of Object.entries(groups)){
  if(out[key]?.source==='Manual')continue;
  const level=items[0].scaleLevel;
  const agreed=['blue','green','orange','red'].includes(level)&&items.every(item=>item.scaleLevel===level);
  const caution=items.every(item=>item.color==='yellow');
  if(out[key]&&items.length===1){
   if(caution&&Math.round(out[key].value*10)===Math.round(items[0].value*10))out[key]={...out[key],color:'yellow'};
   if(agreed&&Math.round(out[key].value*10)===Math.round(items[0].value*10))out[key]={...out[key],scaleLevel:level};
   continue;
  }
  out[key]={value:items.reduce((s,m)=>s+m.value,0)/items.length,time:Math.max(...items.map(m=>m.time)),source:items.map(m=>m.source).join(' + '),sourceCount:items.length,...(caution?{color:'yellow'}:{}),...(agreed?{scaleLevel:level}:{})};
 }
}

 let w=out.weightLb, fat=out.bodyFatPct, water=out.waterLb;
 const paired=(a,b)=>a&&b&&(Math.abs(a.time-b.time)<=15*60000||(a.source==='Manual'&&b.source==='Manual'));
 const height=profileHeight(date);
 if(w&&height>0&&!out.bmi)set('bmi',w.value*0.45359237/(height*height),w.time,'Calculated');
 if(w&&height&&!out.bmr){const age=profileAge(routine.profile?.birthDate,date),ree=estimateRestingEnergy(w.value,height,age,routine.profile?.sex);if(ree!==null)set('bmr',ree,w.time,'Estimated resting energy (Mifflin–St Jeor)');}
 if(paired(w,fat)&&!out.fatFreeLb)set('fatFreeLb',w.value*(1-fat.value/100),Math.max(w.time,fat.time),'Calculated');
 if(paired(w,water)&&w.value>0&&!out.waterPct&&water.value>=0&&water.value<=w.value)set('waterPct',100*water.value/w.value,Math.max(w.time,water.time),'Calculated');
 if(paired(w,fat)&&w.value>0&&fat.value>=0&&fat.value<=100&&!out.fatMassLb)set('fatMassLb',w.value*fat.value/100,Math.max(w.time,fat.time),'Calculated');
 const lean=out.fatFreeLb,pct=out.waterPct;
 if(lean&&lean.value>0&&Number.isFinite(height)&&height>=0.508&&height<=2.54&&!out.ffmi)set('ffmi',lean.value*0.45359237/(height*height),lean.time,'Calculated');
 if(paired(w,pct)&&w.value>0&&pct.value>=0&&pct.value<=100&&!out.waterLb)set('waterLb',w.value*pct.value/100,Math.max(w.time,pct.time),'Calculated');
 return out;
}
// Reference colors are screening / scale-app comparisons, not diagnoses.
// The tile, trend points, marker and history evaluate the same daily value.
const scaleLabels={blue:'Below Avg.',green:'Average',orange:'Above Avg.',red:'Over'};
const bandLabels={blue:'Below range',green:'In range',orange:'Above range',red:'Outside limit',yellow:'Caution',neutral:'No range'};
function useScaleBands(){
 return routine.profile?.sex==='male';
}
function metricBoundaries(key,m,date,context={}){
 const age=profileAgeRange(routine.profile?.birthDate,date);
 if(age&&age.low<20)return null;
 const sex=routine.profile?.sex,weight=context.weightLb?.value;
 const band=(cuts,levels,basis)=>({cuts,basis,level:v=>levels[cuts.filter(c=>v+1e-9>=c).length]});
 const min=(limit,basis)=>band([limit],['blue','green'],basis);
 const factor=key==='weightLb'||key==='fatFreeLb'?profileHeight(date):null;
 if(key==='bmi'||key==='weightLb'){
  const b=context.bmi;
  const ratio=key==='bmi'?1:factor>0?factor*factor/0.45359237:
    b?.value>0&&m.value>0&&Math.abs(b.time-m.time)<=900000?m.value/b.value:null;
  if(ratio)return band([18.5,25,30].map(n=>n*ratio),['blue','green','orange','red'],'Adult BMI reference');
 }
 if((key==='ffmi'||key==='fatFreeLb'&&factor>0)&&['male','female'].includes(sex)){
  const low=sex==='female'?15:17,ratio=key==='ffmi'?1:factor*factor/0.45359237;
  return band([low*ratio,(low+1)*ratio],['red','blue','green'],'Fat-free mass index reference');
 }
 if(key==='bodyFatPct'){
  if(sex==='male'||sex==='female')return band(sex==='male'?[6,25]:[14,32],['blue','green','red'],'Adult body fat reference');
  return band([6,14,25,32],['blue','neutral','green','neutral','red'],'Adult body fat reference');
 }
 if(key==='metAge'&&age){
  return {cuts:[age.low-.5,age.high+.5],basis:'Age on measurement date · '+(age.low===age.high?age.low:age.low+'–'+age.high)+' years',level:v=>Math.round(v)<age.low?'blue':Math.round(v)>age.high?'orange':'green'};
 }
 // Convert a matching percentage to pounds (or vice versa) at this day's weight.
 const pair={fatMassLb:'bodyFatPct',waterLb:'waterPct',skeletalLb:'skeletal',proteinLb:'protein',bonePct:'boneLb',musclePct:'muscleLb'}[key];
 if(pair&&weight>0){
  const base=metricBoundaries(pair,context[pair]||m,date,context);
  if(base){
   const ratio=key.endsWith('Lb')?weight/100:100/weight;
   return {cuts:base.cuts.map(c=>c*ratio),basis:base.basis+' · at '+num(Math.round(weight*10)/10)+' lb',level:v=>base.level(v/ratio)};
  }
 }
 if(!useScaleBands()||sex==='female')return null;
 const basis='Example scale profile';
 if(key==='visceral')return band([11,15],['green','orange','red'],basis);
 if(key==='subFat')return {cuts:[8.6,16.7],basis,level:v=>v<8.6?'blue':v>16.7?'orange':'green'};
 const floor={waterPct:50,skeletal:49,protein:16,muscleLb:111.2,boneLb:5.6,bmr:1644}[key];
 return floor?min(floor,basis):null;
}
function compositionClassification(key,m,date=today(),context={}){
 if(!Number.isFinite(m?.value))return {level:'neutral',basis:''};
 const bounds=metricBoundaries(key,m,date,context);
 if(bounds){
  const level=bounds.level(m.value);
  if(level!=='neutral')return {level,basis:bounds.basis};
 }
 if(Object.hasOwn(scaleLabels,m.scaleLevel))return {level:m.scaleLevel,basis:'Scale report · '+scaleLabels[m.scaleLevel]};
 if(['red','yellow','green','blue','orange'].includes(m.color))return {level:m.color,basis:'Source classification'};
 return {level:'neutral',basis:''};
}
function compositionColor(key,m,date=today(),context={}){return compositionClassification(key,m,date,context).level}

// Metric details are inline and shared across both grids. The date axis follows the selected range.
let metricPeriod='30D';
function metricSpan(history,key,end){
 if(metricPeriod==='7D')return 6;
 if(metricPeriod==='1Y'){
  const start=parse(end),month=start.getMonth();
  start.setFullYear(start.getFullYear()-1);
  if(start.getMonth()!==month)start.setDate(0);
  return diff(parse(end),start);
 }
 if(metricPeriod==='All'){
  const oldest=history.filter(([date,c])=>date<=end&&Number.isFinite(c[key]?.value)).map(([date])=>date).sort()[0];
  return oldest?Math.max(1,diff(parse(end),parse(oldest))):29;
 }
 return 29;
}
let selectedMetric='weightLb',metricHistory=[];
// Keep the legacy 'orange' key for saved Above Avg. labels. Show the scale's yellow throughout.
const metricPaint={blue:'#52c4f2',orange:'#f3cf59',green:'#85dd91',yellow:'#f3cf59',red:'#ff8585',neutral:'#87969a'};
// Stored categories preserve direction even when the two warnings share a color.
function metricHue(key,level){
 if(key==='metAge'&&level==='blue')return 'green';
 if(level==='orange')return 'yellow';
 if(level==='blue'&&key!=='skeletal'&&key!=='skeletalLb')return 'yellow';
 return level;
}
function metricElement(key){return $(key==='weightLb'?'weightTotal':key==='bodyFatPct'?'bodyFatTotal':'metric_'+key)}
function metricTile(key){return metricElement(key)?.closest('.compositionMetric')}
function metricSeries(history,key,end){
 const span=metricSpan(history,key,end),first=add(parse(end),-span),out=[];
 for(const [date,c] of history){const day=diff(parse(date),first);if(day>=0&&day<=span&&Number.isFinite(c[key]?.value))out.push({date,day,value:c[key].value,source:c[key].source,key,level:compositionColor(key,c[key],date,c)})}
 return out.sort((a,b)=>a.day-b.day);
}
function metricFormat(v,unit){return num(Math.round(v*10)/10)+(unit==='lb'?' lb':unit)}
function metricRangeModel(key,m,date,context){
 if(!Number.isFinite(m?.value))return null;
 const bounds=metricBoundaries(key,m,date,context);
 if(!bounds)return null;
 const cuts=[...new Set(bounds.cuts)].sort((a,b)=>a-b);if(!cuts.length)return null;
 const span=key==='metAge'&&bounds.basis.startsWith('Age on')?8:cuts.length>1?cuts.at(-1)-cuts[0]:Math.max(Math.abs(cuts[0])*.25,1);
 // Include the current reading and leave room on either side of the thresholds.
 const min=Math.min(cuts[0]-span*.35,m.value-span*.1),max=Math.max(cuts.at(-1)+span*.35,m.value+span*.1);
 if(!Number.isFinite(min)||!Number.isFinite(max)||max<=min)return null;
 const pos=v=>Math.max(0,Math.min(100,(v-min)/(max-min)*100));
 const stops=[min,...cuts,max];
 const segments=stops.slice(0,-1).map((a,i)=>{const b=stops[i+1],v=(a+b)/2;return {left:pos(a),right:pos(b),level:bounds.level(v)}});
 return {cuts,segments,marker:pos(m.value),basis:bounds.basis,positions:cuts.map(pos)};
}
function metricNode(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
function metricSvg(tag,attrs){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e}
function readingDateLabel(day){
 const d=parse(day),current=today(),n=d.getDate(),suffix=n%100>=11&&n%100<=13?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th');
 const label=fmt(d,{month:'long'})+' '+n+suffix+(d.getFullYear()!==parse(current).getFullYear()?', '+d.getFullYear():'');
 return label+(day===current?' (Today)':day===iso(add(parse(current),-1))?' (Yesterday)':'');
}
function readingExtraDetails(d,extras){
 const lines=[];
 for(const [kind,items,carbs,calories,carbLimit,calLimit,exceeded] of [
  ['Snacks',d.snacks||[],extras.snackCarbs,extras.snackCalories,3,100,extras.snackUnits>1+1e-8],
  ['Condiments',d.condiments||[],extras.condimentCarbs,extras.condimentCalories,3,30,extras.condimentUnits>3+1e-8]
 ]){
  if(!exceeded)continue;
  const reasons=[];
  if(carbs>carbLimit+1e-8)reasons.push(num(carbs-carbLimit)+' g carbs over the allowance');
  if(calories>calLimit+1e-8)reasons.push((items.some(x=>!Number.isFinite(x.calories)||x.calories<0||x.estimated)?'about ':'')+num(calories-calLimit)+' calories over');
  const foods=[...new Set(items.map(x=>String(x.name||x.food||'').trim()).filter(Boolean))];
  const names=foods.slice(0,3).join(', ')+(foods.length>3?' and '+(foods.length-3)+' more':'');
  if(reasons.length)lines.push(kind+': '+(names?names+' — ':'')+reasons.join(' and '));
 }
 return lines;
}
function readingWeightInsight(p,prior){
 if(p.key!=='weightLb'||!prior)return '';
 const change=Math.round((p.value-prior.value)*10)/10,gap=diff(parse(p.date),parse(prior.date));
 if(!change)return 'Your weight held steady between readings.';
 const recent=Array.from({length:Math.min(7,Math.max(3,gap))},(_,i)=>iso(add(parse(p.date),-i-1))).map(date=>({date,d:routine.days[date]||{},workout:state.logs[date]}));
 const facts=recent.map(x=>({...x,n:coachingNutrition(x.d),extra:planExtraAssessment(x.d)}));
 const last3=facts.slice(0,3),observations=[];
 const curr=compositionDay(p.date,routine.days[p.date]||{}),prev=compositionDay(prior.date,routine.days[prior.date]||{});
 const delta=key=>Number.isFinite(curr[key]?.value)&&Number.isFinite(prev[key]?.value)?Math.round((curr[key].value-prev[key].value)*10)/10:null;
 const water=delta('waterLb'),fat=delta('fatMassLb');
 if(water!==null&&Math.sign(water)===Math.sign(change)&&Math.abs(water)>=.4&&Math.abs(water)>=Math.abs(change)*.35)observations.push('Your scale estimates '+num(Math.abs(water))+' lb '+(water>0?'more':'less')+' body water, suggesting fluid shifts contributed.');
 const elevated=last3.find(x=>x.extra.extraCarbs>=10||(!x.n.unknown.grams&&x.n.hasFood&&x.n.sum.grams>100));
 const consistent=last3.filter(x=>x.n.complete&&!x.extra.over.length&&!x.extra.unknownNutrition);
 const recentWorkout=last3.find(x=>x.workout?.checks?.some(Boolean)||x.workout?.checks2?.some(Boolean));
 const extras=facts.find(x=>x.extra.over.length);
 if(change>0&&elevated)observations.push('Extra carbs on '+readingDateLabel(elevated.date)+' may have replenished glycogen and increased water retention.');
 else if(change<0&&consistent.length>=2)observations.push('Consistent planned meals on '+consistent.length+' of the last 3 days may be supporting fat loss and lower glycogen-related water weight.');
 else if(change>0&&recentWorkout)observations.push('You may be retaining water temporarily after recent exercise.');
 if(gap>2&&extras&&!elevated&&change>0){const details=readingExtraDetails(extras.d,extras.extra);if(details.length)observations.push('Recent extra intake: '+details.join('; ')+'.');}
 const steps=facts.filter(x=>Number.isFinite(x.d.steps)&&x.d.steps>0),stepGoal=routine.goal;
 if(steps.length>=2&&Number.isFinite(stepGoal)&&stepGoal>0){
  const avg=Math.round(steps.reduce((n,x)=>n+x.d.steps,0)/steps.length);
  if(change>0&&avg<stepGoal*.65&&gap>1)observations.push('Activity was below your goal, averaging '+avg.toLocaleString()+' logged steps.');
  else if(change<0&&avg>=stepGoal)observations.push('Activity averaged '+avg.toLocaleString()+' logged steps, supporting your progress.');
 }
 const hydration=last3.map(x=>(x.d.water||[]).reduce((n,v)=>n+(Number.isFinite(v.oz)?v.oz:0),0)).filter(v=>v>0);
 if(change<0&&hydration.length>=2&&Number.isFinite(routine.waterGoal)&&routine.waterGoal>0&&hydration.reduce((a,b)=>a+b,0)/hydration.length<routine.waterGoal*.65)observations.push('Water intake logged below your goal makes a fluid-related drop possible.');
 if(!observations.length)observations.push(gap<=2?'A change this quickly is more likely to reflect water balance, glycogen or digestion than body fat alone.':'The logged history does not point to one strong explanation; both fluid changes and longer-term energy balance may contribute.');
 const old=Object.keys(routine.days).filter(d=>d<p.date&&diff(parse(p.date),parse(d))>=5&&diff(parse(p.date),parse(d))<=10).sort().reverse().map(d=>compositionDay(d,routine.days[d]).weightLb?.value).find(Number.isFinite);
 if(Number.isFinite(old)){const trend=Math.round((p.value-old)*10)/10;observations.push('Compared with roughly a week earlier, weight is '+(trend===0?'steady':num(Math.abs(trend))+' lb '+(trend>0?'higher':'lower'))+'.');}
 if(gap>=7&&fat!==null&&Math.sign(fat)===Math.sign(change)&&Math.abs(fat)>=1)observations.push('Estimated fat mass also moved '+(fat>0?'up':'down')+' over this interval.');
 return observations.slice(0,4).join(' ');
}
function readingLog(date){
 if(!Object.entries(routine.days).some(([day,log])=>day<=date&&log?.fuel?.length))return 'Tracking history unavailable';
 const key=n=>iso(add(parse(date),-n)),d=routine.days[date]||{},entry=state.logs[date];
 const n=coachingNutrition(d),{fuel,lean}=n.counts;
 const extras=planExtraAssessment({snacks:d.snacks||[],condiments:d.condiments||[]});
 const lines=[fuel?num(fuel)+' fueling'+(fuel===1?'':'s'):'No fuelings recorded',
 lean?num(lean)+' Lean & Green'+(lean===1?'':'s'):'No Lean & Green recorded'];
 if(n.complete)lines.push(n.plan+' complete');
 else if(lean>2||lean===2&&fuel>4)lines.push('Above plan for Lean & Greens');
 lines.push(...readingExtraDetails(d,extras));
 if(extras.unknownNutrition)lines.push('Some snack or condiment details missing');
 if(n.complete&&n.plan==='5&1'&&!extras.over.length&&!extras.unknownNutrition&&
    metabolicCoaching(d,[1,2,3].map(i=>routine.days[key(i)]||{})).favorable)
   lines.unshift('Normal day in estimated fat-burn mode');
 lines.push(entry?.rest?'Rest day':entry?.checks?.some(Boolean)||entry?.checks2?.some(Boolean)?'Exercise logged':'No exercise recorded');
 if(d.steps>0)lines.push(d.steps.toLocaleString()+' steps');
 return lines.join(' · ');
}
function showReading(series,index,unit){
 const dlg=metricNode('dialog','reading-detail');
 dlg.setAttribute('aria-labelledby','readingTitle');
 dlg.onclose=()=>dlg.remove();
 function draw(i){
  const p=series[i],prior=series[i-1],before=iso(add(parse(p.date),-1));
  const label=compositionFields().find(f=>f[0]===p.key)[1];
  const date=readingDateLabel;
  const title=metricNode('h2','',label+' · '+metricFormat(p.value,unit));
  title.id='readingTitle';
  dlg.replaceChildren(metricNode('strong','',date(p.date)),title);
  if(prior){
   const delta=Math.round((p.value-prior.value)*10)/10;
   dlg.append(metricNode('p','muted',(delta?(delta>0?'Up ':'Down ')+metricFormat(Math.abs(delta),unit==='%'?' percentage points':unit):'Unchanged')+' since '+date(prior.date)));
  }
  const insight=readingWeightInsight(p,prior);
  if(insight)dlg.append(metricNode('strong','','Likely explanation'),metricNode('p','',insight));
  for(const day of [p.date,before]){
   dlg.append(metricNode('strong','',day===p.date?'Reading day':'Previous day · '+date(day)),metricNode('p','',readingLog(day)));
  }
  const nav=metricNode('div','');
  function button(name,action,disabled=false){
   const b=metricNode('button','',name);b.type='button';b.disabled=disabled;b.onclick=action;nav.append(b);return b;
  }
  const prev=button('Earlier',()=>draw(i-1),i===0);
  const close=button('Done',()=>dlg.close());
  const next=button('Later',()=>draw(i+1),i===series.length-1);
  dlg.append(nav);
  if(dlg.open)(i<index&&!prev.disabled?prev:i>index&&!next.disabled?next:close).focus();
  index=i;dlg.scrollTop=0;
 }
 draw(index);document.body.append(dlg);dlg.showModal();
}
function makeMetricChart(series,unit,end,span=29){
 const wrap=metricNode('div','metric-chart');
 if(!series.length){wrap.append(metricNode('p','muted metric-empty','No readings in this range.'));return wrap}
 const W=320,H=82,L=45,R=12,T=8,B=62,values=series.map(p=>p.value);
 const floor=Math.min(...values),ceil=Math.max(...values),pad=Math.max((ceil-floor)*.12,Math.abs(ceil)*.005,.1),lo=floor-pad,hi=ceil+pad;
 const x=d=>L+d/span*(W-L-R),y=v=>B-(v-lo)/(hi-lo)*(B-T);
 const svg=metricSvg('svg',{viewBox:'0 0 '+W+' '+H,role:'group','aria-label':metricPeriod+' chart, '+series.length+' recorded days; first '+metricFormat(values[0],unit)+', latest '+metricFormat(values.at(-1),unit)});
 for(const v of [hi,(hi+lo)/2,lo]){svg.append(metricSvg('line',{x1:L,x2:W-R,y1:y(v),y2:y(v),stroke:'var(--line)','stroke-width':1}));const t=metricSvg('text',{x:L-5,y:y(v)+3,'text-anchor':'end',fill:'var(--muted)','font-size':10});t.textContent=num(Math.round(v*10)/10);svg.append(t)}
 if(series.length>1)svg.append(metricSvg('polyline',{points:series.map(p=>x(p.day)+','+y(p.value)).join(' '),fill:'none',stroke:'var(--accent)','stroke-width':2,'stroke-linejoin':'round','stroke-linecap':'round'}));
 for(const p of series){const dot=metricSvg('circle',{cx:x(p.day),cy:y(p.value),r:3,fill:metricPaint[metricHue(p.key,p.level)]||metricPaint.neutral}),tip=metricSvg('title',{});tip.textContent=fmt(parse(p.date),{month:'short',day:'numeric'})+': '+metricFormat(p.value,unit)+(p.level?' · '+bandLabels[p.level]:'');dot.append(tip);svg.append(dot);
  dot.setAttribute('role','button');dot.setAttribute('tabindex','0');dot.setAttribute('aria-label',tip.textContent);
  dot.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showReading(series,series.indexOf(p),unit)}};
 }
 // Pick the nearest reading even when adjacent touch targets overlap.
 svg.onclick=e=>{
  const direct=Array.from(svg.querySelectorAll('circle')).indexOf(e.target);
  if(direct>=0)return showReading(series,direct,unit);
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  let best=21,idx=-1;
  series.forEach((p,i)=>{const dist=Math.hypot(pt.x-x(p.day),pt.y-y(p.value));if(dist<best){best=dist;idx=i}});
  if(idx>=0)showReading(series,idx,unit);
 };
 wrap.append(metricNode('small','muted','Tap a dot for daily details'));
 for(const [d,anchor] of [[0,'start'],[span,'end']]){const t=metricSvg('text',{x:x(d),y:77,'text-anchor':anchor,fill:'var(--muted)','font-size':10});t.textContent=fmt(add(parse(end),d-span),{month:'short',day:'numeric',year:span>360?'2-digit':undefined});svg.append(t)}
 wrap.append(svg);if(series.length===1)wrap.append(metricNode('small','muted','One reading in this range.'));return wrap;
}
function renderMetricPanel(){
 let panel=$('metricTrendPanel');
 if(!selectedMetric){panel?.remove();return}
 const tile=metricTile(selectedMetric);
 if(!tile||tile.hidden||!tile.parentElement){selectedMetric=null;panel?.remove();return}
 const field=compositionFields().find(f=>f[0]===selectedMetric);if(!field)return;
 const [key,label,unit]=field,hit=metricHistory.find(([d,c])=>Number.isFinite(c[key]?.value)),m=hit?.[1]?.[key];
 if(!panel){panel=metricNode('div','metric-trend-panel');panel.id='metricTrendPanel';panel.setAttribute('role','region')}
 const visible=[...tile.parentElement.children].filter(e=>e.classList.contains('compositionMetric')&&!e.hidden);
 const cols=4;
 const idx=visible.indexOf(tile),last=visible[Math.min(visible.length-1,Math.floor(idx/cols)*cols+cols-1)];
 if(last.nextElementSibling!==panel)last.after(panel);
 panel.style.setProperty('--metric-pointer',((idx%cols+.5)*100/cols)+'%');
 panel.setAttribute('aria-label',label+' details');panel.replaceChildren();
 const title=metricNode('div','row metric-panel-title');title.append(metricNode('strong','',label));const close=metricNode('button','metric-panel-close','×');close.type='button';close.setAttribute('aria-label','Close metric details');close.onclick=()=>{selectedMetric=null;updateMetricSelection();renderMetricPanel();tile.focus({preventScroll:true})};title.append(close);panel.append(title);
 const choices=metricNode('div','metric-periods');
 for(const period of ['7D','30D','1Y','All']){
  const b=metricNode('button',period===metricPeriod?'primary':'',period);
  b.type='button';
  b.setAttribute('aria-pressed',String(period===metricPeriod));
  b.onclick=()=>{metricPeriod=period;renderMetricPanel();panel.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})};
  choices.append(b);
 }
 title.insertBefore(choices,close);
 const end=today(),series=metricSeries(metricHistory,key,end);panel.append(makeMetricChart(series,unit,end,metricSpan(metricHistory,key,end)));
 const range=metricRangeModel(key,m,hit?.[0]||today(),hit?.[1]||{});
 if(m){
  const classification=compositionClassification(key,m,hit[0],hit[1]);
  const level=classification.level;
  const head=metricNode('div','row metric-range-title'),caption=metricNode('small','',range?(m.scaleLevel===level?scaleLabels[level]:bandLabels[level]):m.scaleLevel?scaleLabels[m.scaleLevel]:'Latest reading'),v=metricNode('strong','',metricFormat(m.value,unit));
  caption.dataset.level=v.dataset.level=metricHue(key,level);head.append(caption,v);panel.append(head);
  if(m.scaleLevel&&!range){
   const strip=metricNode('div','scale-bands');
   for(const [color,name] of Object.entries(scaleLabels)){
    const cell=metricNode('span','',name);cell.dataset.level=metricHue(key,color);
    if(color===level)cell.setAttribute('aria-current','true');strip.append(cell);
   }
   panel.append(strip);
  }
  if(range){
   const line=metricNode('div','metric-range');line.setAttribute('role','img');line.setAttribute('aria-label',range.basis+'; reference boundaries '+range.cuts.map(x=>metricFormat(x,unit)).join(', '));
   for(const seg of range.segments){const b=metricNode('span','metric-range-segment');b.style.left=seg.left+'%';b.style.width=(seg.right-seg.left)+'%';b.style.background=metricPaint[metricHue(key,seg.level)]||metricPaint.neutral;line.append(b)}
   range.cuts.forEach((cut,i)=>{const tick=metricNode('span','metric-range-tick',metricFormat(cut,unit));tick.style.left=range.positions[i]+'%';line.append(tick)});
   const marker=metricNode('span','metric-range-marker');marker.style.left=range.marker+'%';marker.style.borderColor=metricPaint[v.dataset.level]||metricPaint.neutral;line.append(marker);panel.append(line);
  }
 }else panel.append(metricNode('small','muted','No measurement available for a reference marker.'));
}
function updateMetricSelection(){
 for(const [key] of compositionFields()){const tile=metricTile(key);if(!tile)continue;const on=key===selectedMetric;tile.classList.toggle('metric-selected',on);tile.setAttribute('aria-expanded',String(on));if(on)tile.setAttribute('aria-controls','metricTrendPanel');else tile.removeAttribute('aria-controls')}
}
function setupMetricPanels(){
 for(const [key,label] of compositionFields()){
  const tile=metricTile(key);if(!tile)continue;tile.tabIndex=0;tile.setAttribute('role','button');tile.setAttribute('aria-label',label+' trend and reference range');
  const toggle=()=>{selectedMetric=selectedMetric===key?null:key;updateMetricSelection();renderMetricPanel()};
  tile.onclick=toggle;tile.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}};
 }
 const more=$('bodyMetricsExtra');wireSectionToggle($('metricsExpand'),more,()=>{if(selectedMetric&&more.contains(metricTile(selectedMetric))){selectedMetric=null;updateMetricSelection();renderMetricPanel()}});
 updateMetricSelection();
}
function renderComposition(){
 const history=Object.entries(routine.days).filter(([date])=>date<=today()).sort((a,b)=>b[0].localeCompare(a[0])).map(([date,d])=>[date,compositionDay(date,d)]);
 for(const [key,label,unit] of compositionFields()){
  const hit=history.find(([date,c])=>Number.isFinite(c[key]?.value)), m=hit?.[1]?.[key], el=$(key==='weightLb'?'weightTotal':key==='bodyFatPct'?'bodyFatTotal':'metric_'+key);
  el.textContent=m?num(Math.round(m.value*10)/10)+(unit==='lb'?' lb':unit):'—';const classification=compositionClassification(key,m,hit?.[0]||today(),hit?.[1]||{});el.dataset.level=metricHue(key,classification.level);
  if(key==='bmr'&&$('bmrLabel'))$('bmrLabel').textContent=m?.source==='Estimated resting energy (Mifflin–St Jeor)'?'Estimated resting energy':'BMR';
  el.title=m?fmt(parse(hit[0]),{month:'short',day:'numeric'})+' · '+m.source+(m.sourceCount>1?' · Average of '+m.sourceCount+' sources':'')+(classification.basis?' · '+classification.basis:' · No applicable reference range'):'Not available';
 }
 renderProfile();
 const secondary=$('compositionExtra');if(secondary){for(const metric of secondary.querySelectorAll('.compositionMetric'))metric.hidden=false;}const box=$('weightHistory');box.replaceChildren();let count=0;
 for(const [date,c] of history){const available=compositionFields().filter(([key])=>Number.isFinite(c[key]?.value));if(!available.length)continue;if(++count>30)break;const item=document.createElement('details'),summary=document.createElement('summary');summary.textContent=fmt(parse(date),{month:'short',day:'numeric',year:'numeric'});item.append(summary);for(const [key,label,unit] of available){const row=document.createElement('div');row.className='row';const name=document.createElement('small');name.textContent=label;const v=document.createElement('span');v.textContent=num(Math.round(c[key].value*10)/10)+(unit==='lb'?' lb':unit);const level=compositionColor(key,c[key],date,c);v.dataset.level=metricHue(key,level);if(level!=='neutral')v.textContent+=' · '+bandLabels[level];row.append(name,v);item.append(row)}box.append(item)}
 if(!count)box.textContent='No measurements yet.';
 metricHistory=history;updateMetricSelection();renderMetricPanel();
}
function setupComposition(){
 const ft=$('profileFeet'),inch=$('profileInches'),year=$('profileYear'),month=$('profileMonth'),day=$('profileDay'),sex=$('profileSex'),status=$('profileStatus');
 const panel=sex.closest('details'),settings=$('settings');
 const groups={birthDate:[year,month,day],sex:[sex],height:[ft,inch]};
 const dirty=new Set();
 function dayOptions(){day.disabled=!month.value;const y=Number(year.value)||2000,m=Number(month.value);day.max=m?new Date(Date.UTC(y,m,0)).getUTCDate():31;if(!m)day.value=''}
 function load(force=false){
  if(force||!dirty.has('height')&&!groups.height.includes(document.activeElement)){const p=heightParts(routine.compositionHeightM||syncedHeight(today())?.value);ft.value=p[0];inch.value=p[1]}
  if(force||!dirty.has('birthDate')&&!groups.birthDate.includes(document.activeElement)){const bp=(routine.profile?.birthDate||'').split('-');year.value=bp[0]||'';month.value=bp[1]||'';day.value=bp[2]?Number(bp[2]):'';dayOptions()}
  if(force||!dirty.has('sex')&&document.activeElement!==sex)sex.value=routine.profile?.sex||'';
  renderProfile();
 }
 function commit(explicit=false){
  if(!dirty.size)return true;
  const next={...routine,profile:{...(routine.profile||{})},profileEdits:{...(routine.profileEdits||{})}};
  const changed=[];
  for(const name of dirty){
   let value;
   if(name==='birthDate'){
    if(!year.value&&(month.value||day.value)){status.textContent='Enter the birth year first.';return false}
    if(!groups.birthDate.every(e=>e.checkValidity())){if(explicit)groups.birthDate.find(e=>!e.checkValidity())?.reportValidity();return false}
    value=year.value?year.value+(month.value?'-'+month.value+(day.value?'-'+String(day.value).padStart(2,'0'):''):''):null;
    if(value&&!profileAgeRange(value,today())){status.textContent='Enter a valid birth year or date.';return false}
   }else if(name==='height'){
    if(!groups.height.every(e=>e.checkValidity())){if(explicit)groups.height.find(e=>!e.checkValidity())?.reportValidity();return false}
    value=heightFromParts(ft.value,inch.value);
    if(Number.isNaN(value)){status.textContent='Enter a valid height in feet and inches.';return false}
   }else value=['male','female'].includes(sex.value)?sex.value:null;
   // Blank fields are never silently saved while the user is editing.
   if(value===null&&!explicit)continue;
   if(name==='height'){if(value===null)delete next.compositionHeightM;else next.compositionHeightM=value}
   else next.profile[name]=value;
   next.profileEdits[name]=Date.now();changed.push(name);
  }
  if(!changed.length)return true;
  try{localStorage.setItem(routineKey,JSON.stringify(next))}catch{status.textContent='Could not save profile. Please retry.';$('storageWarning').hidden=false;return false}
  routine=next;for(const name of changed)dirty.delete(name);clearAdaptiveCache();renderRoutine();status.textContent='Profile saved.';return true;
 }
 year.max=Number(today().slice(0,4));
 for(const [name,fields] of Object.entries(groups))for(const field of fields){
  field.addEventListener('input',()=>{dirty.add(name);if(field===year)dayOptions();status.textContent=''});
  field.addEventListener('change',()=>{dirty.add(name);if(field===year||field===month)dayOptions();commit()});
 }
 $('compositionHeightSave').onclick=()=>{if(commit(true)){load(true);status.textContent='Profile saved.'}};
 panel.addEventListener('toggle',()=>{if(panel.open)load();else commit()});
 settings.addEventListener('close',()=>commit());
 document.addEventListener('ff-profile-sync',()=>load());
 load(true);
 $('scaleImport').onchange=importScaleCsv;
}
function csvRows(s,delimiter=','){const rows=[];let row=[],cell='',quote=false;for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'){if(quote&&s[i+1]==='"'){cell+='"';i++}else quote=!quote}else if(!quote&&(c===delimiter||c==='\n'||c==='\r')){row.push(cell);cell='';if(c!==delimiter){rows.push(row);row=[];if(c==='\r'&&s[i+1]==='\n')i++}}else cell+=c}if(quote)throw Error('Unclosed CSV quotation');if(cell||row.length){row.push(cell);rows.push(row)}return rows}
async function readScaleFile(file){
 if(file.size>5000000)throw Error('Choose a file smaller than 5 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer());
 if((bytes[0]===80&&bytes[1]===75)||(bytes[0]===208&&bytes[1]===207))throw Error('This looks like a spreadsheet. Export it as CSV and select the CSV file.');
 const encoding=bytes[0]===255&&bytes[1]===254?'utf-16le':bytes[0]===254&&bytes[1]===255?'utf-16be':bytes[1]===0&&bytes[3]===0?'utf-16le':'utf-8';
 return new TextDecoder(encoding).decode(bytes).trim();
}
function scaleDateValue(value,order='mdy'){
 const raw=String(value||'').trim().replace(/[\u200e\u200f]/g,'').replace(/[\u00a0\u202f]/g,' ');
 if(/^\d{10}(?:\d{3})?$/.test(raw))return Number(raw)*(raw.length===10?1000:1);
 const parts=raw.match(/^(\d{1,4})[./-](\d{1,2})[./-](\d{1,4})(.*)$/);
 if(!parts){
  if(!/\b(?:19|20)\d\d\b/.test(raw)||!/\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(raw))return NaN;
  return Date.parse(raw);
 }
 const [,a,b,c,tail]=parts;
 const [year,month,day]=a.length===4?[+a,+b,+c]:order==='dmy'?[+c,+b,+a]:[+c,+a,+b];
 if(year<1900||month<1||month>12||day<1||day>new Date(year,month,0).getDate())return NaN;
 const clock=tail.trim().replace(/^[T,]\s*/i,'').replace(/\s*(am|pm)$/i,' $1').trim();
 if(!clock)return new Date(year,month-1,day).getTime();
 const t=clock.match(/^(\d{1,2}):(\d\d)(?::(\d\d)(?:\.(\d+))?)?\s*(am|pm)?\s*(Z|[+-]\d\d:?\d\d)?$/i);
 if(!t||+t[2]>59||+(t[3]||0)>59||+t[1]>23||t[5]&&(+t[1]<1||+t[1]>12))return NaN;
 const hour=t[5]?+t[1]%12+(/^pm$/i.test(t[5])?12:0):+t[1];
 const ms=Number(((t[4]||'')+'000').slice(0,3));
 if(!t[6])return new Date(year,month-1,day,hour,+t[2],+(t[3]||0),ms).getTime();
 const iso=[year,String(month).padStart(2,'0'),String(day).padStart(2,'0')].join('-');
 return Date.parse(iso+'T'+String(hour).padStart(2,'0')+':'+t[2]+':'+(t[3]||'00')+'.'+String(ms).padStart(3,'0')+t[6].toUpperCase());
}
function scaleTable(text){
 const norm=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
 const headings=/^(?:bodyweight|weight|bmi|bodyfat|fatfree|subcutaneous|skeletalmuscle|musclemass|bonemass|bodywater|visceralfat|protein|bmr|metabolicage|fatmass|musclepercentage|bonepercentage|leanbodymass|ffmi)/;
 const lines=text.replace(/^\uFEFF/,'').split(/\r\n|\n|\r/,100);
 let best;
 for(const delimiter of [',',';','\t','|']){
  for(let i=0;i<lines.length;i++){
   const line=lines[i];if(!line.includes(delimiter))continue;
   let cells;try{cells=csvRows(line,delimiter)[0]}catch{continue}
   if(!cells||cells.length<2)continue;
   const count=cells.filter(h=>headings.test(norm(h))).length;
   if(!count)continue;
   const score=count*10+Number(cells.some(h=>/date|time|weighed|measured/i.test(h)));
   if(!best||score>best.score)best={delimiter,i,score};
  }
 }
 if(!best)throw Error('No scale table found. Select a CSV export containing measurement headings such as Weight or BMI.');
 const start=best.i?text.replace(/^\uFEFF/,'').split(/\r\n|\n|\r/).slice(best.i).join('\n'):text;
 const [headers,...rows]=csvRows(start,best.delimiter);
 const sample=rows.filter(row=>row.some(v=>v.trim())).slice(0,60);
 const candidates=headers.map((h,i)=>{
  const title=norm(h);
  if(/birth|birthday|dob|updated|export|sync/.test(title)||headings.test(title)&&!/date|time/.test(title))return null;
  const vals=sample.map(r=>String(r[i]||'').trim()).filter(Boolean);
  const named=/date|time|weighed|measured|recorded|createdat|weighin/.test(title);
  const valid=vals.filter(v=>(named||!/^\d+$/.test(v))&&(Number.isFinite(scaleDateValue(v))||Number.isFinite(scaleDateValue(v,'dmy')))).length;
  if(!valid)return null;
  return {i,score:valid+(named?100:0)+(/measurement|weigh|measure|record/.test(title)?5:0)};
 }).filter(Boolean).sort((a,b)=>b.score-a.score);
 const dateCol=candidates.length&&candidates[0].score!==candidates[1]?.score?candidates[0].i:-1;
 const timeCol=headers.findIndex((h,i)=>i!==dateCol&&/time/i.test(h)&&sample.some(row=>/^\s*\d{1,2}:\d\d/.test(row[i]||'')));
 const dmy=sample.some(row=>/^\s*(?:1[3-9]|2\d|3[01])[./-]\d{1,2}[./-]\d{4}/.test(row[dateCol]||''));
 return {headers,rows,dateCol,timeCol,order:dmy?'dmy':'mdy'};
}
function parseScaleCsv(text,defaultUnit,source,options={}){
 const table=options.table||scaleTable(text),{headers,rows,timeCol}=table;const norm=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
 const aliases={musclePct:['musclepercentage'],skeletalLb:['skeletalmusclemass'],bonePct:['bonepercentage'],proteinLb:['proteinmass'],fatMassLb:['fatmass','bodyfatmass'],waterLb:['bodywatermass'],ffmi:['ffmi','fatfreemassindex'],weightLb:['weight','bodyweight'],bmi:['bmi','bodymassindex'],bodyFatPct:['bodyfat','bodyfatpercentage'],fatFreeLb:['fatfreebodyweight','fatfreemass','leanbodymass'],subFat:['subcutaneousfat'],visceral:['visceralfat','visceralfatlevel'],waterPct:['bodywater','bodywaterpercentage'],skeletal:['skeletalmuscle','skeletalmusclepercentage'],muscleLb:['musclemass'],boneLb:['bonemass'],protein:['protein','proteinpercentage'],bmr:['bmr','basalmetabolicrate'],metAge:['metabolicage','bodyage']};
 const strip=s=>norm(String(s).replace(/\s*\([^)]*\)\s*$/,'').replace(/\s*(?:kg|lbs?|%|kcal\/day|kcal)\s*$/i,''));
 const dateCol=options.dateCol??table.dateCol,order=options.order||table.order;
 if(dateCol<0)throw Error('Choose the column with your measurement dates.');
 const massKeys=['weightLb','fatFreeLb','muscleLb','boneLb','fatMassLb','waterLb','proteinLb','skeletalLb'];
 const columns=[];for(const [k,names] of Object.entries(aliases)){const index=headers.findIndex(h=>names.includes(strip(h)));if(index<0)continue;const h=headers[index];let unit=/\bkg\b/i.test(h)?'kg':/\blbs?\b/i.test(h)?'lb':defaultUnit;if(massKeys.includes(k)&&!unit)throw Error('Choose lb or kg for unlabeled mass columns.');const ci=headers.findIndex(x=>names.some(n=>['color','status','category','classification','level'].some(t=>[n+t,norm(h)+t].includes(norm(x)))));columns.push({k,index,unit,ci})}
 if(!columns.length)throw Error('No recognized scale measurements.');
 let staged=[];for(const row of rows){const raw=String(row[dateCol]||'').trim();if(!raw)continue;const clock=timeCol>=0&&timeCol!==dateCol&&!raw.includes(':')?String(row[timeCol]||'').trim():'';
 const time=scaleDateValue(clock?raw+' '+clock:raw,order);if(!Number.isFinite(time)||time>Date.now())continue;const date=zoneParts(time,phoneZone()).date;for(const {k,index,unit,ci} of columns){const rawValue=String(row[index]||'').trim().replace(/^(\d+),(\d{1,2})(?=\D|$)/,'$1.$2');if(!/^\d+(?:\.\d+)?\s*(?:%|kg|lbs?|kcal(?:\/day)?)?$/i.test(rawValue))continue;let value=parseFloat(rawValue);if(massKeys.includes(k)&&(/kg$/i.test(rawValue)||(!/lbs?$/i.test(rawValue)&&unit==='kg')))value*=2.20462262185;if(['bodyFatPct','subFat','waterPct','skeletal','protein','musclePct','bonePct'].includes(k)&&value>100)continue;const rawColor=String(row[ci]||'').trim().toLowerCase();const color=({red:'red',over:'red',veryhigh:'red',blue:'blue',low:'blue',belowavg:'blue',belowaverage:'blue',orange:'orange',aboveavg:'orange',aboveaverage:'orange',high:'orange',green:'green',normal:'green',standard:'green',average:'green',healthy:'green',yellow:'yellow'})[norm(rawColor)];
 staged.push({date,k,value,time,source,...(typeof color==='string'?{color}:{})})}}
 if(!staged.length)throw Error('No valid measurements found. Check the date format and CSV columns.');
 return staged;
}
function sharedScaleText(text){
 const data=scaleParse([{text,words:[]}]);
 const names={fatFreeLb:['Fat free mass','Lean body mass'],metAge:['Body age'],bmr:['Basal metabolic rate'],bodyFatPct:['Body fat percentage'],visceral:['Visceral fat level'],weightLb:['Body weight']};
 const normalized=text.replace(/[-_]/g,' ').replace(/\s+/g,' ');
 const units=new Set();
 // Long labels take precedence so "fat free body weight" never supplies weight.
 const labels=compositionFields().flatMap(([k,label])=>[label.replace(/-/g,' '),...(names[k]||[])].map(name=>[name.toLowerCase(),k])).sort((a,b)=>b[0].length-a[0].length);
 const re=new RegExp('\\b('+labels.map(x=>x[0]).join('|')+')\\s*(?:\\((kg|lbs?|%)\\))?\\s*[:=]?\\s*(\\d+(?:[.,]\\d+)?)\\s*(kg|lbs?|%|kcal)?','gi');
 for(const match of normalized.matchAll(re)){
  let key=labels.find(x=>x[0]===match[1].toLowerCase())[1];
  const u=(match[4]||match[2]||'').toLowerCase();
  if(key==='waterPct'&&/^(kg|lb)/.test(u))key='waterLb';
  if(key.endsWith('Lb')&&/^(kg|lb)/.test(u))units.add(u==='kg'?'kg':'lb');
  if((key.endsWith('Lb')&&u==='%')||(!key.endsWith('Lb')&&/^(kg|lb)/.test(u)))continue;
  data.values[key]=Number(match[3].replace(',','.'));data.uncertain.add(key);
 }
 if(units.size>1)throw Error('Mixed mass units. Share one measurement system at a time.');
 data.unit=[...units][0]||'';
 return data;
}
function prepareScaleBatch(text,source,unit,options){
 const latest=new Map();
 for(const m of parseScaleCsv(text,unit,source,options)){
  const key=m.date+'|'+m.k;
  if(!latest.has(key)||latest.get(key).time<m.time)latest.set(key,m);
 }
 return [...latest.values()].sort((a,b)=>b.date.localeCompare(a.date));
}
function saveScaleBatch(rows){
 const updates=new Map(),before=new Map();
 let conflicts=0,count=0;
 for(const {date,k,value,time,source,color} of rows){
  const key=source.toUpperCase().replace(/[^A-Z0-9]/g,'');
  const prev=routine.days[date]?.scaleScreens||{},old=prev[key]?.[k];
  const label=color==='yellow'?{color}:['red','orange','green','blue'].includes(color)?{scaleLevel:color}:{};
  const same=old?.value===value;
  if(same&&(!color||old.scaleLevel===color||old.color===color))continue;
  if(old&&!same)conflicts++;
  if(!updates.has(date))updates.set(date,{...prev,[key]:{...prev[key]}});
  updates.get(date)[key][k]={value,time:same?old.time:time,...label};count++;
 }
 if(conflicts&&!confirm('Replace '+conflicts+' different readings already imported from this app for these dates?'))return null;
 if(!count)return 0;
 for(const [date,screens] of updates){
  before.set(date,routine.days[date]);
  routine.days[date]={...(routine.days[date]||{fuel:[],steps:0}),scaleScreens:screens};
 }
 try{localStorage.setItem(routineKey,JSON.stringify(routine))}catch{
  for(const [date,day] of before)if(day)routine.days[date]=day;else delete routine.days[date];
  throw Error('Not enough space. No changes saved.');
 }
 routineSave();renderRoutine();return count;
}
async function importScaleCsv(){
 const input=$('scaleImport'),status=$('scaleImportStatus');
 try{
  const file=input.files?.[0];if(!file)return;
  if($('scaleImages').disabled)throw Error('Finish the current import before opening another file.');
  const text=await readScaleFile(file);
  status.textContent='';
  $('scaleImages').dispatchEvent(new CustomEvent('scale-csv',{detail:{text,source:$('scaleSource').value,unit:$('scaleUnit').value}}));
 }catch(e){status.textContent=e.message}finally{input.value=''}
}

function waterPaceState(water,goal,dayPosition){
 const fraction=Math.max(0,Math.min(1,dayPosition/100));
 if(!(goal>0))return {progress:0,state:'neutral',severity:0};
 const progress=Math.max(0,Math.min(1,water/goal)),ratio=progress/Math.max(.001,fraction);
 if(progress>=1||fraction<.15||ratio>=.90)return {progress,state:'green',severity:0};
 const red=fraction>=.75&&ratio<.60;
 const state=red?'red':'yellow';
 const severity=red?.48+.52*Math.max(0,Math.min(1,(.60-ratio)/.60)):Math.max(.06,Math.min(.46,.46*(.85-ratio)/.85+.12));
 return {progress,state,severity};
}
function waterTimingHistory(entries,goal,wake,through,minuteOf){
 const events=(entries||[]).map(e=>({minute:minuteOf(e),oz:e.oz})).filter(e=>Number.isFinite(e.minute)&&Number.isFinite(e.oz)&&e.oz>0&&e.minute<=through).sort((a,b)=>a.minute-b.minute);
 let total=0,finish=through;
 for(const e of events){total+=e.oz;if(total>=goal){finish=e.minute;break}}
 const start=Math.min(wake,events[0]?.minute??wake);
 if(!(goal>0)||finish<=start)return [];
 // Before the first drink, use waking time even when learned pace
 // expects very little water this early. Keep later gap rules separate.
 if(!events.length){
  const elapsed=through-wake;
  const points=[{position:0,severity:0}];
  if(elapsed>180)points.push({position:180/elapsed,severity:.46});
  points.push({position:1,severity:.46*Math.min(1,elapsed/180)});
  return points;
 }
 const points=[{minute:start,severity:0}];
 let previous=start;
 for(const e of events){
  if(e.minute>finish)break;
  const gap=e.minute-previous;
  // A bottle log marks completion; larger amounts plausibly cover part of the gap.
  // Keep at least a modest penalty for unusually long gaps, even with a large bottle.
  const relief=Math.min(120,Math.max(0,(e.oz-12)*120/28));
  // Retain the morning gradient on a delayed first log, allowing for
  // time spent drinking a larger bottle before recording it.
  const first=e===events[0];
  const onset=first?Math.max(60,relief):180+relief*.5;
  const severity=.46*Math.max(0,Math.min(1,(gap-onset)/(first?120:120+relief*.5)));
  if(severity>0){
   points.push({minute:previous+onset,severity:0});
   // Give the recovery gradient a comparable span to the warning gradient.
   // This is a visual estimate within the recorded gap, not a new water log.
   points.push({minute:previous+onset+(gap-onset)*.60,severity});
  }
  points.push({minute:e.minute,severity:0});
  previous=e.minute;
 }
 const pending=finish-previous;
 if(pending>180){points.push({minute:previous+180,severity:0});points.push({minute:finish,severity:.46*Math.min(1,(pending-180)/120)});}
 else if(finish>previous)points.push({minute:finish,severity:0});
 if(finish<through)points.push({minute:through,severity:0});
 return points.map(x=>({position:(x.minute-start)/(through-start),severity:x.severity}));
}
function waterMeterBackground(m,dayPosition){
 const p=Math.max(0,Math.min(100,dayPosition)),gray='#87969a',green='#70bd79';
 if(m.state==='neutral')return gray;
 const color=nutritionSeverityColor(m.state==='yellow'?Math.max(.46,m.severity):m.state==='red'?Math.max(.9,m.severity):m.severity);
 if(!p)return gray;
 if(m.history?.length){
  // Let the initial fade run continuously even if learned pace crosses
  // the yellow threshold earlier. Red still takes priority late in the day.
  const paceFloor=m.progress>=1?0:m.state==='red'?Math.max(.9,m.severity):m.state==='yellow'&&m.progress>0?Math.max(.46,m.severity):0;
  const stops=m.history.map((x,i)=>nutritionSeverityColor(i===m.history.length-1?Math.max(x.severity,paceFloor):x.severity)+' '+(x.position*p)+'%');
  return 'linear-gradient(to right,'+stops.join(',')+','+gray+' '+p+'%,'+gray+' 100%)';
 }
 return 'linear-gradient(to right,'+green+' 0%,'+color+' '+p+'%,'+gray+' '+p+'%,'+gray+' 100%)';
}
function renderWaterMeter(d,day=today(),now=Date.now()){
 const water=(d.water||[]).reduce((n,e)=>n+(Number.isFinite(e.oz)?Math.max(0,e.oz):0),0),goal=Number.isFinite(routine.waterGoal)&&routine.waterGoal>=0?routine.waterGoal:64,bar=$('waterBar');
 const m=waterPaceState(water,goal,learnedPace(day,'water',now,goal));
 m.history=waterTimingHistory(d.water,goal,dailySchedule(day).wake,localPaceMinute(day,now),adaptiveMinute);
 $('waterTotal').textContent=num(water)+' oz';
 bar.style.background=waterMeterBackground(m,dailyPosition(day,now));
 bar.setAttribute('aria-valuemax',String(goal>0?goal:Math.max(1,water)));
 bar.setAttribute('aria-valuenow',String(goal>0?Math.min(water,goal):water));
 bar.setAttribute('aria-valuetext',num(water)+' ounces'+(goal>0?' of '+num(goal)+' ounce goal; '+(m.progress>=1?'goal reached':m.state==='red'?'significantly behind pace':m.state==='yellow'?'behind pace':water===0?'no water logged yet':'on pace')+(m.history.some(x=>x.severity>0)?'; earlier or ongoing estimated hydration gaps':''):'; goal disabled'));
}
function renderDailyTracking(d){renderComposition();renderWaterMeter(d)}
function addWater(oz){if(!Number.isFinite(oz)||oz<1||oz>200)return;foodDay(today()).water.push({oz,time:Date.now(),zone:phoneZone()});routineSave();renderRoutine()}
for(const oz of [8,12,20,40])$('water'+oz).onclick=()=>addWater(oz);
// Home-screen actions use the existing dashboard logging functions.
window.fuelForwardWidgetQuickLog=function(kind){
 if(!window.ThriveHealth)return false;
 if(kind==='fuel')return recordMeal('fuel')===true;
 if(kind==='lean')return recordMeal('lean')===true;
 if(/^water(8|12|20|40)$/.test(kind)){addWater(Number(kind.slice(5)));return true;}
 if(kind==='snack'||kind==='condiment'){openExtra(kind);return true;}
 if(kind==='scan'){openFoodScanner();return true;}
 return false;
};

var waterHistoryDate=null;
function renderWaterHistory(){
 const panel=$('waterHistoryDetails');if(!panel||panel.hidden)return;
 const day=waterHistoryDate||today(),list=foodDay(day).water;
 const date=$('waterHistoryDate');date.max=today();date.value=day;
 $('waterHistoryTotal').textContent=num(list.reduce((sum,e)=>sum+(Number.isFinite(e.oz)?Math.max(0,e.oz):0),0))+' oz logged';
 const entries=$('waterList');entries.replaceChildren();
 for(const item of [...list].sort((a,b)=>a.time-b.time)){
  const row=document.createElement('div');row.className='fuelRow';
  const a=document.createElement('span'),time=document.createElement('small');a.textContent='✓ '+num(item.oz)+' oz';time.textContent=originalLabel(item);
  row.append(a,time);row.tabIndex=0;row.setAttribute('role','button');row.style.cursor='pointer';
  row.onclick=()=>editWaterEntry(item,day);row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();row.click()}};
  entries.append(row);
 }
 if(!list.length)entries.textContent='No water logged for this date.';
}
function editWaterEntry(item,day){
 const dlg=document.createElement('dialog'),z=item?entryZone(item):phoneZone(),p=zoneParts(item?.time??Date.now(),z);
 dlg.innerHTML='<form><h2>'+(item?'Edit logged water':'Add missed water')+'</h2><label>Amount (oz)<input name="amount" type="number" min="0.1" max="200" step="0.1" inputmode="decimal" required style="width:100%"></label><label>Date<input name="date" type="date" required></label><label>Time<input name="time" type="time" required></label><label>Time zone<input name="zone" list="waterEntryZones" required style="width:100%"><datalist id="waterEntryZones"></datalist></label><p data-error class="notice"></p><div class="row wrap"><button class="primary" type="submit">Save</button><button type="button" data-delete>Delete</button><button type="button" data-close>Cancel</button></div></form>';
 document.body.append(dlg);
 const form=dlg.querySelector('form'),q=n=>form.elements.namedItem(n),amount=q('amount'),date=q('date'),time=q('time'),zone=q('zone');
 amount.value=item?.oz??'';date.value=item?(item.localDate||p.date):day;date.max=today();time.value=String(p.h).padStart(2,'0')+':'+String(p.m).padStart(2,'0');zone.value=z;
 for(const tz of [...new Set([z,phoneZone(),...(Intl.supportedValuesOf?Intl.supportedValuesOf('timeZone'):['America/New_York','America/Chicago','America/Denver','America/Los_Angeles','UTC'])])]){const o=document.createElement('option');o.value=tz;dlg.querySelector('datalist').append(o)}
 dlg.querySelector('[data-delete]').hidden=!item;
 function done(destination){waterHistoryDate=destination===today()?null:destination;routineSave();dlg.close();renderRoutine();renderWaterHistory()}
 form.onsubmit=e=>{e.preventDefault();try{
  if(!form.reportValidity())return;
  const oz=amount.valueAsNumber;if(!Number.isFinite(oz)||oz<.1||oz>200)throw Error('Enter a valid amount.');
  const [h,m]=time.value.split(':').map(Number),tz=zone.value.trim(),unchanged=item&&date.value===(item.localDate||p.date)&&h===p.h&&m===p.m&&tz===z;
  const t=unchanged?item.time:zoneStamp(date.value,h,m,tz);if(t>Date.now()+60000)throw Error('Choose a time that has already occurred.');
  const destination=item&&date.value===(item.localDate||p.date)?day:date.value;
  const list=foodDay(day).water,idx=item?list.indexOf(item):-1;
  if(item&&idx<0)throw Error('Entry changed. Reopen the water history.');
  const entry={...(item||{}),oz,time:t,zone:tz,localDate:date.value};
  if(item)list.splice(idx,1);
  foodDay(destination).water.push(entry);
  done(destination);
 }catch(err){dlg.querySelector('[data-error]').textContent=err.message}};
 dlg.querySelector('[data-delete]').onclick=()=>{const list=foodDay(day).water,i=list.indexOf(item);if(i>=0&&confirm('Delete this '+num(item.oz)+' oz water entry?')){list.splice(i,1);done(day)}};
 dlg.querySelector('[data-close]').onclick=()=>dlg.close();dlg.onclose=()=>dlg.remove();dlg.showModal();
}
$('waterHistoryDate').onchange=()=>{waterHistoryDate=$('waterHistoryDate').value||null;renderWaterHistory()};
$('waterHistoryToday').onclick=()=>{waterHistoryDate=null;renderWaterHistory()};
$('addPastWater').onclick=()=>editWaterEntry(null,waterHistoryDate||today());
$('waterHistoryOpen').onclick=()=>{const panel=$('waterHistoryDetails'),open=panel.hidden;panel.hidden=!open;$('waterHistoryOpen').setAttribute('aria-expanded',String(open));if(open)renderWaterHistory()};

// Unsubmitted text is never saved; legacy private entries are not automatically published.
const suggestionKey='fuel-forward-suggestions-v1';
function normalizeSuggestions(v){
 const items=Array.isArray(v?.items)?v.items.filter(x=>x&&typeof x.id==='string'&&typeof x.text==='string'&&x.text.trim()).map(x=>({id:x.id.slice(0,100),text:x.text.slice(0,4000),created:typeof x.created==='string'?x.created:'',publicState:x.publicState==='Queued'?'Queued':['Submitted','Published'].includes(x.publicState)?'Published':'',reviewed:!!x.reviewed})): [];
 return {items:[...new Map(items.map(x=>[x.id,x])).values()]};
}
let suggestionSaved=normalizeSuggestions(null);
try{suggestionSaved=normalizeSuggestions(JSON.parse(localStorage.getItem(suggestionKey)))}catch(e){}
function persistSuggestions(value=suggestionSaved){
 try{localStorage.setItem(suggestionKey,JSON.stringify(value));return true}catch(e){return false}
}
// Remove legacy draft and receiving email fields.
persistSuggestions();
$('suggestionText').value='';
function suggestionStatus(message){const el=$('suggestionStatus');el.textContent=message;el.hidden=!message}
$('suggestionText').oninput=()=>suggestionStatus('');
$('settings').addEventListener('close',()=>{$('suggestionText').value=''});
$('suggestionsSettings').addEventListener('toggle',()=>{if(!$('suggestionsSettings').open)$('suggestionText').value=''});
function reviewSuggestion(id,reviewed){
 const next={...suggestionSaved,items:suggestionSaved.items.map(x=>x.id===id?{...x,reviewed}:x)};
 if(!persistSuggestions(next)){suggestionStatus('Could not save this change.');return}
 suggestionSaved=next;renderSuggestions();suggestionStatus('');
}
function renderSuggestions(){
 const local=suggestionSaved.items.filter(x=>!['Submitted','Published'].includes(x.publicState));
 const pending=local.filter(x=>!x.reviewed),reviewed=local.filter(x=>x.reviewed);
 $('suggestionCount').hidden=!pending.length;
 $('suggestionCount').textContent='Pending submissions ('+pending.length+')';$('suggestionReviewed').hidden=!reviewed.length;
 function draw(container,items,done){
  container.replaceChildren();
  for(const item of items){const card=document.createElement('div');card.className='suggestion-item';const body=document.createElement('p');body.className='suggestion-body';body.textContent=item.text;const row=document.createElement('div');row.className='row';const status=document.createElement('small');status.textContent=item.publicState||(done?'Reviewed':'Private');const action=document.createElement('button');action.type='button';action.className='smallButton';action.textContent=done?'Return to pending':'Mark reviewed';action.onclick=()=>{if(done||confirm('Mark this suggestion reviewed? It will remain in the app.'))reviewSuggestion(item.id,!done)};row.append(status,action);card.append(body,row);if(!item.publicState){const share=document.createElement("button");share.type="button";share.className="smallButton";share.textContent="Submit";share.dataset.publishId=item.id;card.append(share)}container.append(card)}
 }
 draw($('suggestionList'),pending,false);draw($('suggestionReviewedList'),reviewed,true);
}
$('suggestionForm').onsubmit=e=>{
 e.preventDefault();const text=$('suggestionText').value.trim();if(!text)return;
 const id=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 const next={items:[...suggestionSaved.items,{id,text,created:new Date().toISOString(),reviewed:false}]};
 if(!persistSuggestions(next)){suggestionStatus('Could not save. Your text has been kept here.');return}
 suggestionSaved=next;$('suggestionText').value='';renderSuggestions();suggestionStatus('Submitting…');
};
renderSuggestions();

const manualHealthFields=[["steps","Steps",0,200000,1],["weightLb","Weight (lb)",1,1500,0.1],["bodyFatPct","Body fat (%)",0,100,0.1],["fatFreeLb","Fat-free body weight (lb)",0,1500,0.1],["subFat","Subcutaneous fat (%)",0,100,0.1],["visceral","Visceral fat score",0,1000,0.1],["waterPct","Body water (%)",0,100,0.1],["skeletal","Skeletal muscle (%)",0,100,0.1],["muscleLb","Muscle mass (lb)",0,1500,0.1],["boneLb","Bone mass (lb)",0,200,0.1],["protein","Protein (%)",0,100,0.1],["bmr","BMR (kcal/day)",1,15000,1],["metAge","Metabolic age",1,150,1]];
function manualHealthMessage(text){const el=$('manualHealthStatus');el.textContent=text;el.hidden=!text}
function validManualDate(date,limit=today()){return /^\d{4}-\d{2}-\d{2}$/.test(date)&&date<=limit&&date>='1900-01-01'&&iso(parse(date))===date}
function readManualValues(values){
 const out={};
 for(const [key,label,min,max,step] of manualHealthFields){
  const raw=values[key];if(raw==null||String(raw).trim()==='')continue;
  const value=Number(raw);
  if(!Number.isFinite(value)||value<min||value>max||(step===1&&!Number.isInteger(value)))throw Error('Check '+label+'.');
  out[key]=value;
 }
 if(!Object.keys(out).length)throw Error('Enter at least one measurement.');
 return out;
}
function setupManualHealth(){
 const form=$('manualHealthForm'),date=$('manualHealthDate');
 function load(){
  date.max=today();if(!validManualDate(date.value))date.value=today();
  const d=routine.days[date.value]||{};
  for(const [key] of manualHealthFields){
   const el=$('manual_'+key);
   if(key==='steps')el.value=d.stepSource==='Manual'&&Number.isFinite(d.steps)?d.steps:'';
   else {const v=d.composition?.[key];el.value=v?.source==='Manual'&&Number.isFinite(v.value)?v.value:''}
  }
  manualHealthMessage('');
 }
 date.value=today();load();date.onchange=load;
 $('manualHealth').addEventListener('toggle',()=>{if($('manualHealth').open){date.max=today()}});
 form.onsubmit=e=>{
  e.preventDefault();
  if(!form.reportValidity()||!validManualDate(date.value)){manualHealthMessage('Choose a valid date through today.');return}
  let values;try{values=readManualValues(Object.fromEntries(manualHealthFields.map(([key])=>[key,$('manual_'+key).value])))}catch(err){manualHealthMessage(err.message);return}
  const d=foodDay(date.value),time=date.value===today()?Date.now():parse(date.value).getTime();
  let saved=0,skippedSteps=false;
  for(const [key,value] of Object.entries(values)){
   if(key==='steps'){
    if(d.stepSource==='Health Connect'){skippedSteps=true;continue}
    d.steps=value;d.stepSource='Manual';saved++;
   }else{
    // Explicit manual corrections update the same day's own readings; other dates are untouched.
    d.composition=d.composition||{};
    d.composition[key]={value,time,source:'Manual'};
    saved++;
   }
  }
  routineSave();renderRoutine();
  manualHealthMessage((saved?'Measurements saved.':'No changes saved.')+(skippedSteps?' Steps already sync from Health Connect.':''));
 };
}


function normalizeNutritionRows(lines){
 const patterns=[
  [/^([a-z]{4,7})\s+(size)\b/i,'serving','Serving size'],
  [/^([a-z]{3,6})\s+(fat)\b/i,'total','Total Fat'],
  [/^([a-z]{3,6})\s+(carbohydrates?)\b/i,'total','Total Carbohydrate'],
  [/^([a-z]{3,6})\s+(sugars?)\b/i,'total','Total Sugars'],
  [/^([a-z]{5,8})\s+(fiber|fibre)\b/i,'dietary','Dietary Fiber'],
  [/^([a-z]{5,8})(?=\s*[:<\d]|$)/i,'protein','Protein'],
  [/^([a-z]{6,9})(?=\s*[:\d]|$)/i,'calories','Calories']
 ];
 const dist=(a,b)=>{let prev=Array.from({length:b.length+1},(_,i)=>i);for(let i=0;i<a.length;i++){const row=[i+1];for(let j=0;j<b.length;j++)row.push(Math.min(row[j]+1,prev[j+1]+1,prev[j]+(a[i]===b[j]?0:1)));prev=row}return prev[b.length]};
 let repaired=false;
 const normalized=lines.map(line=>{
  for(const [re,word,label] of patterns){
   const m=line.match(re);if(!m)continue;
   const w=m[1].toLowerCase(),limit=word==='total'?2:1;
   if(dist(w,word)>limit)continue;
   if(word==='total'&&w!=='total'&&!/^(?:[a-z]?otal|[a-z]?tal|[a-z]tal|tot[a-z]l|to[a-z]al|t[a-z]tal|[a-z]otal|tota[a-z]|totl|tota|otal|tal|btal)$/.test(w))continue;
   const fixed=label+line.slice(m[0].length);
   if(fixed.toLowerCase()!==line.toLowerCase())repaired=true;
   return fixed;
  }
  return line;
 });
 return {normalized,repaired};
}
function parseNutritionLabel(raw){
 const lines=String(raw||'').split(/\r?\n/).map(x=>x.trim().replace(/\u00a0/g,' ')).filter(Boolean);
 const stop=lines.findIndex(x=>/^ingredients?\b/i.test(x));
 const {normalized:panel,repaired}=normalizeNutritionRows(stop<0?lines:lines.slice(0,stop)),result={states:{}};if(repaired)result.repaired=true;
 const headers=panel.filter((x,i)=>!/servings?\s+per\s+(?:container|package|bottle)/i.test(x)&&!(/^per\s+(?:container|package|bottle)$/i.test(x)&&/\b\d+(?:\.\d+)?\s+servings?\s*$/i.test(panel[i-1]||'')));
 if(headers.some(x=>/\bper (?:container|package|bottle|100\s*g|100\s*ml)\b/i.test(x))&&headers.some(x=>/\bper serving\b/i.test(x)))return {ambiguous:true,states:{}};
 const unique=a=>[...new Set(a)];
 const portion=/^(?:\d+(?:[ .\/]\d+)*|[½¼¾⅓⅔])\s*(?:bags?|packets?|packages?|pieces?|sticks?|cups?|tablespoons?|teaspoons?|tbsp|tsp|scoops?|bars?|cookies?|crackers?|slices?|containers?|bottles?|pouches?|oz|fl\s*oz|g|grams?|ml)\b/i;
 const servings=panel.filter(x=>/^serving size\b/i.test(x));
 if(servings.length===1){let v=servings[0].replace(/^serving size\s*:?\s*/i,'').trim();if(!v){const next=panel[panel.indexOf(servings[0])+1]||'';if(portion.test(next))v=next;else{const detached=unique(panel.filter(x=>portion.test(x)&&/\(\s*\d+(?:\.\d+)?\s*(?:g|ml)\s*\)/i.test(x)));if(detached.length===1){v=detached[0];result.detached=true}}}if(v)result.serving=v.slice(0,120)}
 const fields={calories:/^calories\b/i,grams:/^total\s+carbohydrate(?:s)?\b|^total\s+carbs?\b\.?/i,fiber:/^(?:dietary\s+)?fi(?:b|br)er\b/i,sugar:/^total\s+sugars?\b/i,protein:/^protein\b/i,fat:/^total\s+fat\b/i,sugarAlcohol:/^sugar\s+alcohols?\b/i};
 const footer=panel.join(' ').match(/\bnot\s+a\s+significant\s+source\s+of\s+(.+)/i)?.[1]||'';
 const ns={fiber:/\bfib(?:er|re)\b/i,sugar:/\btotal\s+sugars?\b/i,grams:/\btotal\s+carb/i,protein:/\bprotein\b/i,fat:/\btotal\s+fat\b/i,calories:/\bcalories\b/i,sugarAlcohol:/\bsugar\s+alcohols?\b/i};
 const complete=panel.some(x=>/^nutrition\b/i.test(x))&&!!result.serving&&['calories','grams','protein','fat'].every(k=>panel.some(x=>fields[k].test(x)))&&(stop>=0||!!footer||panel.some(x=>/daily value.*(?:tells|based)|2,?000 calories/i.test(x)));
 for(const [key,pattern] of Object.entries(fields)){
  const rows=panel.filter(x=>pattern.test(x));if(!rows.length){result.states[key]=ns[key].test(footer)?'notSignificant':complete?'notListed':'unknown';continue;}
  const read=tail=>{const m=tail.trim().match(key==='calories'?/^(?:[:–—-]\s*)?(\d{1,4})(?:\s*kcal)?$/i:/^(?:(<|less than)\s*)?(\d+(?:[.,]\d+)?|\.\d+)\s*(?:g|grams?)\s*(?:\(?\d+(?:\.\d+)?\s*%\)?)?$/i);if(!m)return null;return key==='calories'?+m[1]:m[1]?'<'+Number(m[2].replace(',','.')):Number(m[2].replace(',','.'))};
  const values=[];
  for(const row of rows){
   const i=panel.indexOf(row),tail=row.replace(pattern,'').replace(/^\s*[:–—-]\s*/,'').trim();
   let v=read(tail);
   if(key==='calories'&&/^per\s+serving$/i.test(tail))v=read(panel[i+1]||'');
   if(v===null && (!tail||/^(?:(?:<|less than)\s*)?(?:\d+(?:[.,]\d+)?|\.\d+)$/.test(tail))){
    const next=panel[i+1]||'',after=panel[i+2]||'';
    if(tail&&key!=='calories'&&/^(?:g|grams?)\s*(?:\d+\s*%)?$/i.test(next))v=read(tail+' '+next);
    else if(!tail){
     const adjacent=read(next);
     if(key==='calories'&&/^per\s+serving$/i.test(next))v=read(after);
     if(adjacent!==null&&read(after)===null)v=adjacent;
     else if(key!=='calories'&&/^(?:<\s*)?\d+(?:[.,]\d+)?$/.test(next)&&/^(?:g|grams?)\s*(?:\d+\s*%)?$/i.test(after))v=read(next+' '+after);
     else if(key==='calories'&&v===null){const nums=panel.filter(x=>/^\d{1,4}$/.test(x)).map(Number);if(nums.length===1&&nums[0]<=2000)v=nums[0]}
    }
    if(v!==null)result.detached=true;
   }
   if(v!==null)values.push(v);
  }
  const distinct=unique(values);if(distinct.length===1){result[key]=distinct[0];result.states[key]='reported'}else result.states[key]='unreadable';
 }
 return result;
}
function productNameCandidates(raw){
 const lines=String(raw||'').split(/\r?\n/).map(x=>x.trim().replace(/\s+/g,' ')).filter(Boolean);
 return [...new Set(lines.filter(x=>x.length<=80&&/[a-z]{2,}/i.test(x)&&!/\b(?:nutrition facts|serving size|ingredients|net wt|net weight|calories|daily value|gluten free|high protein|low carb|per serving|made with|best before|distributed by)\b/i.test(x)&&!/^\d/.test(x)&&!/\b\d+\s*(?:g|mg|oz|kcal)\b/i.test(x)&&!/https?:|www\./i.test(x)&&!/(?:\bnet\s*\d|\bfl\s*oz\b|^natural\s*&\s*artificial|^original flavor$)/i.test(x)))].slice(0,5);
}
function parseScanAmount(value){
 const s=String(value??'').trim();if(!s)return {value:null};
 const m=s.match(/^(<\s*)?(\d+(?:\.\d+)?|\.\d+)$/);
 if(!m||!Number.isFinite(+m[2])||+m[2]>10000||(m[1]&&+m[2]<=0))return {invalid:true};
 return m[1]?{value:null,upperBound:+m[2]}:{value:+m[2]};
}

const MEAL_VISION_URL='https://fuel-forward-meal-vision.harrisj1122.workers.dev/analyze';
const scanFields=['calories','grams','fiber','sugar','protein','fat','sugarAlcohol'];
// Keep original names for matching, synced records and nutritional data.
// Use title case even for short words. Preserve brands, acronyms, possessives and units.
function productName(value){
 const names={optavia:'OPTAVIA',bbq:'BBQ',usda:'USDA',gmo:'GMO',blt:'BLT',pb:'PB',pb2:'PB2',pbfit:'PBfit',mct:'MCT',evoo:'EVOO','m&m':'M&M','m&ms':'M&Ms',"m&m's":"M&M's",'m&m’s':'M&M’s',mcdonalds:'McDonalds',"mcdonald's":"McDonald's",'mcdonald’s':'McDonald’s',mccormick:'McCormick',fairlife:'Fairlife'};
 const valueLower=String(value||'').trim().replace(/\s+/g,' ').toLowerCase();
 return valueLower.replace(/m&ms?(['’]s)?|[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu,(word,ending,index)=>{
  if(Object.hasOwn(names,word))return names[word];
  if(/^(?:g|kg|mg|ml|oz|lb|lbs|fl|kcal|mcg)$/.test(word)&&/(?:\d|\d\s*fl)\s*$/.test(valueLower.slice(0,index)))return word;
  return word.replace(/^\p{L}/u,c=>c.toUpperCase());
 });
}
function productSize(food){return String(food.serving||'').trim().replace(/\s+/g,' ')}
function productLabel(food){return [productName(food.name),productSize(food)].filter(Boolean).join(' · ')}
const scanStateLabels={reported:'Printed on label',notListed:'Not listed',notSignificant:'Not significant',unreadable:'Unreadable',unknown:'Not detected',database:'Database — verify',estimated:'Estimated',manual:'Entered manually'};
function setScanField(k,v,state){
 const el=$('scan_'+k);el.value=v??'';el.dataset.nutrientStatus=Object.hasOwn(scanStateLabels,state)?state:'unknown';el.placeholder=el.value===''?scanStateLabels[el.dataset.nutrientStatus]:'Unknown';
 $('scan_state_'+k).textContent=el.value===''?'':scanStateLabels[el.dataset.nutrientStatus];
}
function scanNeedsReview(k){const el=$('scan_'+k);return el.value===''&&!['notListed','notSignificant'].includes(el.dataset.nutrientStatus)}

let scanAutoPhoto=null,scanAutoNative=false,scanNativeSearch=false,scanNativeSearchTimer=null;
let scanSupported=false,scanBarcodeSupported=false,scanMealSupported=false,scanMealVisionSupported=false,scanPending=null,scanSerial=0,scanTarget='nutrition',scanMeta={},scanLabel={},webMealPhotoURL='';
const scanKinds=['fuel','lean','snack','condiment'];
function normalizeBarcode(v){
 const s=String(v??'').replace(/[\s-]/g,'');
 if(!/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(s))return '';
 let sum=0;for(let i=s.length-2,j=3;i>=0;i--,j=4-j)sum+=Number(s[i])*j;
 return (10-sum%10)%10===Number(s.at(-1))?s:'';
}
function barcodeIdentity(v){const s=normalizeBarcode(v);return s?s.padStart(14,'0'):''}
function scanCatalog(kind){
 if(kind==='snack'||kind==='condiment')return routine.extraFoods[kind];
 routine.mealCatalog=routine.mealCatalog||{fuel:[],lean:[]};
 if(!Array.isArray(routine.mealCatalog[kind]))routine.mealCatalog[kind]=[];
 return routine.mealCatalog[kind];
}
function scanCatalogIndex(list,food){
 const id=barcodeIdentity(food.barcode);
 return list.findIndex(x=>id&&barcodeIdentity(x.barcode)?id===barcodeIdentity(x.barcode):x.name.trim().toLowerCase()===food.name.trim().toLowerCase());
}
// Package-specific values, never applied by brand or flavor alone.
// https://smartlabel.myproduct.info/028400801553-0002-en-US/index.html
function verifiedPackage(code){
 if(barcodeIdentity(code)!=='00028400801553')return null;
 const food=scanSearchFood('Doritos Protein Nacho Cheese','1 package (1.3 oz / 36.8 g)','Doritos package label',
  {calories:190,fat:11,grams:10,fiber:1,protein:13},'028400801553');
 food.sugarUpperBound=1;food.nutrientStatus.sugar='database';food.nutrientStatus.sugarAlcohol='notListed';
 food.kind='snack';
 return food;
}
function catalogBarcode(code){const id=barcodeIdentity(code);if(!id)return null;for(const kind of scanKinds){const food=scanCatalog(kind).find(x=>barcodeIdentity(x.barcode)===id);if(food)return {food,kind}}return null}
function renderScanCatalog(){
 const kind=$('scanKind').value,box=$('scanSaved');box.replaceChildren();if(!kind)return;
 for(const food of scanCatalog(kind)){const b=document.createElement('button');b.type='button';b.textContent=productLabel(food);b.onclick=()=>{scanLabel={};fillScanFood(food);$('scanStatus').textContent='Saved item selected. Check serving and quantity before logging.'};
  const row=document.createElement('div');row.className='saved-food-row';
  const remove=document.createElement('button');remove.type='button';remove.textContent='Unfavorite';remove.setAttribute('aria-label','Unfavorite '+productName(food.name));
  remove.onclick=()=>{removeFavorite(kind,food);renderScanCatalog()};
  row.append(b,remove);box.append(row)}
}
let reviewedMealText = "";
let nativeMealRevision = false;
function resetMealReview(){
 reviewedMealText = "";
 $('mealReview').hidden=true;
 $('mealEditPanel').hidden=true;
 $('mealCorrection').value='';
}
function fillScanFood(food){
 $('scanFlavorWrap').hidden=true;$('scanFlavor').value='';
 if(!food.typical)clearTypicalPortion();
 resetMealReview();
 scanMeta={barcode:normalizeBarcode(food.barcode),source:food.source||'saved catalog',estimated:!!food.estimated,notes:food.notes||''};
 $('scanName').value=productName(food.name);$('scanServing').value=food.serving||'';
 for(const k of scanFields){const v=food[k]??(food[k+'UpperBound']!=null?'<'+food[k+'UpperBound']:'');setScanField(k,v,food.nutrientStatus?.[k]||(v===''?'unknown':food.estimated?'estimated':food.source?.includes('Open Food Facts')?'database':'manual'));}
 $('scanMealEstimate').textContent=scanMeta.notes;$('scanMealEstimate').hidden=!scanMeta.notes;scanControls();
}
function scanControls(){
 const busy=scanPending!==null;
 $('extraAdd').disabled=busy;
 $('scanSearchButton').disabled=busy;$('scanSearchQuery').disabled=busy;$('scanTypicalOnly').disabled=busy;$('scanTypicalPortion').disabled=busy;$('scanTypicalGrams').disabled=busy;
 for(const id of ['scanPhotoCamera','scanPhotoGallery','scanPhotoMode','scanAnalyzeMeal'])$(id).disabled=busy;
 const editing=!$('mealEditPanel').hidden;
 for(const id of ['mealConfirm','mealEdit','mealCancelEdit','mealCorrection'])$(id).disabled=busy;
 $('mealRecalculate').disabled=busy||!$('mealCorrection').value.trim();
 for(const id of ['scanLog','scanSave','scanBoth'])$(id).disabled=busy||editing;
}

// Food-name lookup never guesses nutrients. Both sources provide a named record and
// a clearly stated serving basis; missing values remain unknown, including total carbs.
function scanSearchNumber(value){
 return validNumber(value)?Math.round(value*100)/100:null;
}
function scanSearchFood(name,serving,source,fields,barcode=''){
 const food={name:String(name||'').trim().slice(0,80),serving,source,barcode,estimated:false,nutrientStatus:{}};
 if(!food.name)return null;
 for(const k of scanFields){food[k]=scanSearchNumber(fields[k]);food.nutrientStatus[k]=food[k]===null?'unknown':'database'}
 return scanFields.some(k=>food[k]!==null)?food:null;
}
function scanSearchOFF(p){
 const code=normalizeBarcode(p?.code);if(!code)return null;
 const perServing=offProduct(p,code);
 // Prefer the explicit serving only when sufficient data is available.
 if(perServing?.serving&&perServing.calories!==null&&perServing.grams!==null&&perServing.protein!==null)return perServing;
 const n=p.nutriments||{},get=k=>validNumber(n[k+'_100g'])?n[k+'_100g']:null;
 let carbs=get('carbohydrates-total'),available=get('carbohydrates'),fiber=get('fiber');
 if(carbs===null&&available!==null&&fiber!==null&&get('polyols')===0)carbs=available+fiber;
 return scanSearchFood([p.brands,p.product_name_en||p.product_name].filter(x=>typeof x==='string'&&x.trim()).join(' '),'100 g / 100 mL (check package)','Open Food Facts (review package)',{calories:get('energy-kcal'),grams:carbs,fiber,sugar:get('sugars'),protein:get('proteins'),fat:get('fat'),sugarAlcohol:get('polyols')},code)||((perServing&&scanFields.some(k=>perServing[k]!==null))?perServing:null);
}

// USDA reference foods describe representative foods, not the exact product eaten.
// Keep the per-100-g source immutable and scale only using documented portions or
// a weight explicitly entered by the user.
const typicalDataTypes=['Survey (FNDDS)','SR Legacy','Foundation'];
let scanTypicalBase=null,scanTypicalPortions=[];
function isTypicalUSDA(p){return !!p&&typicalDataTypes.includes(p.dataType)&&!p.brandOwner&&!p.brandName}
function clearTypicalPortion(){
 scanTypicalBase=null;scanTypicalPortions=[];
 $('scanTypicalPortionWrap').hidden=true;$('scanTypicalGramsWrap').hidden=true;$('scanServingLabel').hidden=false;$('scanTypicalPortionStatus').textContent='';
 $('scanTypicalPortion').replaceChildren();$('scanTypicalGrams').value='100';
}
function portionChoices(rows){
 const out=[{label:'100 g (reference)',grams:100}],seen=new Set();
 for(const p of Array.isArray(rows)?rows:[]){
  const grams=p?.gramWeight;if(!validNumber(grams)||grams<=0||grams>5000)continue;
  const amount=validNumber(p.amount)&&p.amount>0?p.amount:1;
  const unit=String(p.modifier||p.measureUnit?.name||'').trim();
  const desc=String(p.portionDescription||'').trim()||(!unit||/undetermined/i.test(unit)?'':amount+' '+unit);
  if(!desc||/^(?:undetermined|unknown|not applicable)$/i.test(desc)||desc.length>100)continue;
  const key=desc.toLowerCase()+'|'+grams;if(seen.has(key))continue;seen.add(key);
  out.push({label:desc+' ('+Math.round(grams*10)/10+' g)',grams,desc});
  if(out.length>=16)break;
 }
 return out;
}
function scaleTypicalFood(food,grams,serving){
 if(!food||!validNumber(grams)||grams<=0||grams>5000)return null;
 const scaled={...food,serving,estimated:true,typical:true,nutrientStatus:{}};
 for(const k of scanFields){
  scaled[k]=food[k]===null||food[k]===undefined?null:scanSearchNumber(food[k]*grams/100);
  scaled.nutrientStatus[k]=scaled[k]===null?'unknown':'estimated';
 }
 return scaled;
}
function renderTypicalPortions(rows,unavailable=false){
 if(!scanTypicalBase)return;
 scanTypicalPortions=portionChoices(rows);
 const input=$('scanTypicalPortion');input.replaceChildren();
 scanTypicalPortions.forEach((p,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=p.label;input.append(o)});
 const custom=document.createElement('option');custom.value='custom';custom.textContent='Enter weight in grams';input.append(custom);
 $('scanTypicalPortionWrap').hidden=false;$('scanServingLabel').hidden=true;
 const preferred=scanTypicalPortions.findIndex(p=>p.desc&&/\b(?:medium|regular|average|nfs|not specified)\b/i.test(p.desc)&&!/\b(?:small|large|mini|jumbo)\b/i.test(p.desc));
 const whole=scanTypicalPortions.findIndex(p=>p.desc&&/^(?:1|one)\s+(?:cookie|piece|slice|bar|muffin|roll|egg|apple|banana|sandwich|serving)\b/i.test(p.desc)&&!/\b(?:small|large|mini|jumbo)\b/i.test(p.desc));
 input.value=String(scanTypicalBase.measures?.length?1:preferred>0?preferred:whole>0?whole:0);
 applyTypicalPortion();
 $('scanTypicalPortionStatus').textContent=unavailable?'Portion information unavailable; choose a weight in grams.':scanTypicalPortions.length>1?'USDA portion weights. Actual sizes vary.':'No household portion reported; use a weight in grams.';
}
function applyTypicalPortion(){
 if(!scanTypicalBase||scanPending!==null)return;
 const choice=$('scanTypicalPortion').value;
 const custom=choice==='custom';$('scanTypicalGramsWrap').hidden=!custom;
 const p=custom?{grams:Number($('scanTypicalGrams').value),label:$('scanTypicalGrams').value+' g'}:scanTypicalPortions[Number(choice)];
 if(!custom&&p)$('scanTypicalGrams').value=String(p.grams);
 if(!p||!Number.isFinite(p.grams)||p.grams<=0||p.grams>5000){$('scanTypicalPortionStatus').textContent='Enter a weight between 1 and 5,000 grams.';return}
 const scaled=scaleTypicalFood(scanTypicalBase,p.grams,p.label);if(!scaled)return;
 fillScanFood(scaled);
 $('scanStatus').textContent='Typical food estimate from USDA · '+scaled.serving+'. Actual recipes and sizes vary.';
}
async function loadTypicalPortions(food){
 scanTypicalBase=food.referenceBase||food;
 renderTypicalPortions(scanTypicalBase.measures||[]);
 if(!Number.isSafeInteger(food.fdcId)||food.fdcId<=0)return;
 const id=++scanSerial;scanPending=id;scanControls();
 $('scanTypicalPortionStatus').textContent='Looking up typical serving sizes…';
 if(window.ThriveHealth){
  try{
   scanNativeSearchTimer=setTimeout(()=>{if(scanPending===id){scanPending=null;scanControls();renderTypicalPortions([],true)}scanNativeSearchTimer=null},25000);
   window.ThriveHealth.postMessage(JSON.stringify({action:'lookupFoodPortions',id,fdcId:food.fdcId}));
  }catch{clearTimeout(scanNativeSearchTimer);scanNativeSearchTimer=null;scanPending=null;scanControls();renderTypicalPortions([],true)}
  return;
 }
 scanSearchAbort=new AbortController();const controller=scanSearchAbort;
 const timer=setTimeout(()=>controller.abort(),15000);
 try{
  const response=await scanSearchFetch('https://api.nal.usda.gov/fdc/v1/food/'+food.fdcId+'?api_key=DEMO_KEY',controller.signal);
  if(scanPending!==id||!$('scanFoodDialog').open)return;
  scanPending=null;scanControls();renderTypicalPortions(response.foodPortions||[]);
 }catch{if(scanPending===id){scanPending=null;scanControls();renderTypicalPortions([],true)}}
 finally{clearTimeout(timer);if(scanSearchAbort===controller)scanSearchAbort=null}
}

function scanSearchUSDA(p){
 if(!p||!Array.isArray(p.foodNutrients))return null;
 const get=(ids,unit)=>{
  for(const id of ids){
   const nutrient=p.foodNutrients.find(n=>Number(n.nutrientId)===id&&String(n.unitName||'').toLowerCase()===unit&&validNumber(n.value));
   if(nutrient)return nutrient.value;
  }return null;
 };
 const typical=isTypicalUSDA(p),name=[p.brandOwner||p.brandName,p.description].filter(x=>typeof x==='string'&&x.trim()).join(' ');
 const food=scanSearchFood(name,'100 g',typical?'USDA FoodData Central (typical food estimate)':'USDA FoodData Central',{calories:get([1008,2047,2048],'kcal'),grams:get([1005],'g'),fiber:get([1079],'g'),sugar:get([2000,1063],'g'),protein:get([1003],'g'),fat:get([1004],'g'),sugarAlcohol:get([1086],'g')});
 if(food&&typical){food.typical=true;food.estimated=true;food.fdcId=Number(p.fdcId);}
 return food;
}
let scanSearchAbort=null;
const scanSearchCache=new Map();
async function scanSearchFetch(url,signal,options={}){
 const r=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',...options});
 if(!r.ok)throw Error('Food database unavailable ('+r.status+')');
 return r.json();
}
// Keep variant words even when a logo or its qualifier occupies several lines.
function packageText(raw){
 return String(raw||'').replace(/[®™©]/g,'').replace(/\s+/g,' ').trim()
  .replace(/\b(?:s\s*)?nack\s*p\s*ack\b/i,'Snack Pack')
  .replace(/\b(?:[zc]er[o0]\s*sugar|sugar[ -]*free|0\s*g?\s*sugar)\b/i,'Zero Sugar');
}
function packageMatches(query){
 // Conagra 027000419199, 3.25 oz Juicy Gels. The multipack code is not a cup barcode.
 // https://smartlabel.conagra.com/027000419199-0001-en-US/index.html
 // https://www.directionsforme.org/product/32576
 const q=packageText(query).toLowerCase();
 if(!/\bsnack pack\b/.test(q)||!/\bzero sugar\b/.test(q))return [];
 // A shared lid identifies possible gels only. Other products still use the online search.
 const rest=q.replace(/\b(?:snack pack|zero sugar|orange|strawberry|juicy|gels?|gelatin|cups?|oz|g|fun|more|pack|made|with|mmm|(?:delicious|[ai][li]{2,3}cious)(?:ness)?|low calorie|the|of|flavored|and)\b/g,'');
 if(/[a-z]{3}/.test(rest))return [];
 const named=['orange','strawberry'].filter(f=>q.split(/[^a-z]+/).includes(f));
 const flavors=named.length?named:['orange','strawberry'];
 return flavors.map(flavor=>{
  const food=scanSearchFood('Snack Pack zero sugar '+flavor+' juicy gel','1 cup (92 g)','Snack Pack label',
   {calories:5,grams:1,fiber:0,sugar:0,protein:0,fat:0});
  food.nutrientStatus.sugarAlcohol='notListed';
  food.kind='snack';food.flavor=flavor;
  return food;
 });
}
// USDA Standard Reference 28. NDB number, name, kcal, total carbs, fiber,
// sugars, protein, fat per 100 g, and [household measure, grams]. No imputed zeroes.
// https://github.com/alyssaq/usda-sqlite/tree/1e457b599af101ce463a195867574eba16c81acb/data
let referenceIndex;
function searchWords(name){
 return String(name).normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'')
  .replace(/['’]/g,'').replace(/\bpeanutbutter\b/g,'peanut butter')
  .replace(/\b(?:crunchy|chunky)\b/g,'chunk').replace(/\bcreamy\b/g,'smooth')
  .replace(/\bunsalted\b/g,'without salt').replace(/\bsalted\b/g,'with salt')
  .replace(/(berr|cherr)ies\b/g,'$1y')
  .replace(/\b(tomato|potato)es\b/g,'$1').replace(/\b([a-z]{2,}[a-hj-rtv-z])s\b/g,'$1')
  .replace(/[^a-z0-9]+/g,' ').trim();
}
function matchScore(words,phrase){
 if(!phrase)return Infinity;
 if(words===phrase)return 0;
 const hay=' '+words+' ',parts=phrase.split(' ');
 if(!parts.every(t=>hay.includes(' '+t+' ')))return Infinity;
 const lead=words.split(' ').slice(0,parts.length);
 const order=words.startsWith(phrase+' ')?1:parts.every(t=>lead.includes(t))?2:hay.includes(' '+phrase+' ')?3:4;
 const variant=/\b(reduced|fortified|omega|sandwich|special|dough|mix|babyfood|powder|canned|frozen|dried|juice|sauce)\b/.test(words);
 return order*1000+(variant?100:0)+words.length;
}
function referenceMatches(phrase){
 if(!referenceIndex){
  const data=$('usdaReference')?.textContent;
  if(!data)return [];
  referenceIndex=JSON.parse(data).map(row=>({row,words:searchWords(row[1])}));
 }
 const found=[];
 for(const {row,words} of referenceIndex){
  const rank=matchScore(words,phrase);
  if(Number.isFinite(rank))found.push({rank,row});
 }
 return found.sort((a,b)=>a.rank-b.rank).slice(0,6).map(({row})=>{
  const [ndb,name,calories,grams,fiber,sugar,protein,fat,measures]=row;
  const base=scanSearchFood(name,'100 g','USDA Standard Reference (typical food estimate)',{calories,grams,fiber,sugar,protein,fat});
  base.estimated=true;base.typical=true;base.ndb=ndb;
  base.measures=measures.map(([portionDescription,gramWeight])=>({portionDescription,gramWeight}));
  const portion=portionChoices(base.measures)[1];
  // Keep the 100 g base for all changes. The preview and initial serving must agree.
  return portion?{...scaleTypicalFood(base,portion.grams,portion.label),referenceBase:base}:base;
 });
}
function catalogMatches(phrase,items,source){
 const matches=[];
 for(const item of items.values()){
  if(!item.serving||!scanFields.some(k=>validNumber(item[k])||validNumber(item[k+'UpperBound'])))continue;
  const rank=matchScore(searchWords(item.name),phrase);
  if(Number.isFinite(rank))matches.push({rank,food:{...item,kind:scanKinds.includes(item.type)?item.type:'',source}});
 }
 return matches.sort((a,b)=>a.rank-b.rank).slice(0,8).map(x=>x.food);
}
function selectSearchFood(food){
 if(scanPending!==null||!$('scanFoodDialog').open)return;
 const kind=$('scanKind').value||food.kind||'';
 resetScanEntry();$('scanKind').value=kind;renderScanCatalog();
 fillScanFood(food);
 $('scanStatus').textContent=food.source+' · Values for '+food.serving+'. Check serving size and review before logging.';
 if(food.typical)loadTypicalPortions(food);
 if(!food.flavor)$('scanName').focus({preventScroll:true});
 $('scanFoodForm').scrollIntoView({block:'nearest'});
}
function renderFoodSearch(foods,unavailable,typicalOnly=false,append=false){
 const box=$('scanSearchResults');if(!append)box.replaceChildren();
 for(const food of foods){
  const b=document.createElement('button');b.type='button';b.className='scan-result';
  const title=document.createElement('strong');title.textContent=productName(food.name);
  const details=document.createElement('small');
  details.textContent=(food.typical?'Typical food · USDA':food.source.split(' (')[0])+' · '+food.serving+(food.calories!=null?' · '+food.calories+' kcal':'')+(food.grams!=null?' · '+food.grams+' g carbs':'');
  if(food.source==='Snack Pack label')b.append(title);else b.append(title,details);
  b.onclick=()=>selectSearchFood(food);box.append(b);
 }
 box.hidden=!foods.length;
 $('scanSearchStatus').textContent=foods.length?((typicalOnly?'Choose a representative food and serving size.':'Choose a match to fill the nutrition fields.')+(unavailable?' One database is unavailable.':'')):(unavailable?'Food database unavailable. Try again or enter values manually.':typicalOnly?'No typical food found. Try a simpler food name or uncheck Typical food.':'No matching foods. Try a brand name or a simpler food name.');
}
function searchSourceFoods(query,off,usda,typicalOnly=false){
 const foods=[],seen=new Set();
 const packageQuery=typicalOnly?'':packageText(query);
 const snackPack=/\bsnack pack\b/i.test(packageQuery),zeroSugar=/\bzero sugar\b/i.test(packageQuery);
 const usdaFoods=Array.isArray(usda)?usda.filter(p=>p&&(!typicalOnly||isTypicalUSDA(p))).sort((a,b)=>Number(!isTypicalUSDA(a))-Number(!isTypicalUSDA(b))).map(scanSearchUSDA).filter(Boolean):[];
 const offFoods=!typicalOnly&&Array.isArray(off)?off.map(scanSearchOFF).filter(Boolean):[];
 for(const food of [...usdaFoods,...offFoods]){
  // A single overlapping word such as "snacks" or "pack" is not a brand match.
  if(snackPack||zeroSugar){
   const name=packageText(food.name);
   if(snackPack&&!/\bsnack pack\b/i.test(name))continue;
   if(zeroSugar&&!/\bzero sugar\b/i.test(name))continue;
  }
  const unique=food.name.toLowerCase()+'|'+food.serving.toLowerCase();if(!seen.has(unique)){seen.add(unique);foods.push(food)}
 }
 return foods;
}
function showGelMatches(matches){
 renderFoodSearch(matches,false);
 const cup=matches[0];
 const preview='Juicy Gel · '+cup.serving+' · '+cup.calories+' kcal · '+cup.grams+' g carbs · '+cup.sugar+' g sugar · '+cup.protein+' g protein · '+cup.fat+' g fat · '+cup.fiber+' g fiber. Tap your flavor to fill the form.';
 $('scanSearchStatus').textContent=preview;
}
let photoLookupId=null;
function hasNutritionEntry(){
 return scanLabel.states||scanMeta.barcode||$('scanServing').value||scanFields.some(k=>$('scan_'+k).value!=='');
}
function photoKey(name){
 return packageText(name).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
}
function reviewPhoto(food,message){
 if(food){
  fillScanFood(food);scanMeta.identified=true;
  if(food.kind&&!$('scanKind').value){$('scanKind').value=food.kind;renderScanCatalog()}
 }
 $('scanStatus').textContent=message;
 $('scanStatus').scrollIntoView({block:'start'});
}
function photoProductMatch(query,off,usda){
 const key=photoKey(query);
 if(key.split(' ').length<2)return null;
 const matches=[];
 for(const p of Array.isArray(off)?off:[]){
  const food=offProduct(p,p?.code);
  if(!food||!p.brands||!food.serving)continue;
  if(photoKey(food.name)===key||
    [p.product_name_en,p.product_name].some(n=>n&&photoKey(n)===key&&key.startsWith(photoKey(p.brands)+' ')))matches.push(food);
 }
 for(const p of Array.isArray(usda)?usda:[]){
  if(p?.dataType!=='Branded'||!p.description)continue;
  const brand=p.brandName||p.brandOwner;
  if(!brand||!(photoKey(brand+' '+p.description)===key||
    (photoKey(p.description)===key&&key.startsWith(photoKey(brand)+' '))))continue;
  const base=scanSearchUSDA(p),g=Number(p.servingSize);
  if(!base||!validNumber(g)||g<=0||!/^g(rams?)?$/i.test(p.servingSizeUnit))continue;
  const fields={};
  for(const k of scanFields)fields[k]=base[k]===null?null:base[k]*g/100;
  const food=scanSearchFood(query,g+' g','USDA FoodData Central',fields);
  if(food)matches.push(food);
 }
 // Do not pick a search ranking winner when serving sizes or values disagree.
 const food=matches.find(f=>f.calories!=null&&f.grams!=null);
 if(!food||matches.some(other=>!sameServing(food.serving,other.serving)||
   scanFields.some(k=>other[k]!=null&&food[k]!=null&&other[k]!==food[k])))return null;
 return {...food,name:productName(query),barcode:''};
}
function finishPhotoLookup(query,off,usda){
 if($('scanName').value!==productName(query)||hasNutritionEntry()){$('scanStatus').textContent='Kept your edits.';return}
 const food=photoProductMatch(query,off,usda);
 reviewPhoto(food,food?'Matched '+food.source.split(' (')[0]+'. Check the serving size.':
  'I couldn’t verify this product. Scan the Nutrition Facts panel or barcode.');
}
// A typed query is independent of the scanner's busy state. Only the current
// request may append results. Selecting a local match cancels outstanding work.
let activeFoodSearch=null;
function stopFoodSearch(){
 const request=activeFoodSearch;
 if(!request)return;
 activeFoodSearch=null;clearTimeout(request.timer);request.controller?.abort();
}
function clearFoodSearch(){
 stopFoodSearch();
 $('scanSearchResults').replaceChildren();$('scanSearchResults').hidden=true;$('scanSearchStatus').textContent='';
}
function searchFoodByName(){
 if(scanPending!==null)return;
 const q=$('scanSearchQuery').value.trim(),typicalOnly=$('scanTypicalOnly').checked;
 const status=$('scanSearchStatus'),key=(typicalOnly?'typical:':'all:')+q.toLowerCase();
 if(activeFoodSearch?.key===key)return;
 clearFoodSearch();
 if(q.length<2){status.textContent='Enter at least two letters.';return}
 if(!typicalOnly){
  const exact=verifiedPackage(q)||(/^doritos protein nacho cheese(?: (?:1 3 oz|36 8 g))?$/.test(photoKey(q))&&verifiedPackage('028400801553'));
  if(exact){renderFoodSearch([exact],false);return}
  const matches=packageMatches(q);
  if(matches.length){showGelMatches(matches);return}
 }
 const phrase=searchWords(q),seen=new Set(),request={id:++scanSerial,key};
 activeFoodSearch=request;
 let pending=typicalOnly?1:2,unavailable=false;
 function current(){return request===activeFoodSearch&&$('scanFoodDialog').open}
 function add(foods){
  const fresh=foods.filter(f=>{
   const id=foodKey(f.name)+'|'+foodKey(f.serving);
   if(seen.has(id))return false;
   seen.add(id);return true;
  });
  if(fresh.length)renderFoodSearch(fresh,false,typicalOnly,true);
 }
 function done(){
  if(--pending)return;
  stopFoodSearch();
  if(!seen.size)renderFoodSearch([],unavailable,typicalOnly);
 }
 status.textContent='Searching food databases…';
 if(!typicalOnly){
  add(catalogMatches(phrase,collectProducts(),'Saved food'));
  readMasterCatalog().then(items=>{
   if(current())add(catalogMatches(phrase,items,'Master catalog'));
  }).catch(()=>{}).finally(()=>{if(current())done()});
 }
 add(referenceMatches(phrase));
 const cached=scanSearchCache.get(key);
 if(cached&&Date.now()-cached.time<300000){add(cached.foods);done();return}
 request.finish=(off,usda)=>{
  if(!current()||request.finished)return;
  request.finished=true;clearTimeout(request.timer);
  unavailable=!Array.isArray(usda)||(!typicalOnly&&!Array.isArray(off));
  const foods=searchSourceFoods(q,off,usda,typicalOnly);
  if(foods.length&&!unavailable){
   if(scanSearchCache.size>=20)scanSearchCache.delete(scanSearchCache.keys().next().value);
   scanSearchCache.set(key,{time:Date.now(),foods});
  }
  add(foods);done();
 };
 if(window.ThriveHealth){
  if(!scanNativeSearch){request.finish(null,null);return}
  request.timer=setTimeout(()=>request.finish(null,null),35000);
  try{window.ThriveHealth.postMessage(JSON.stringify({action:'searchFoodByName',id:request.id,query:q,typicalOnly}))}
  catch{request.finish(null,null)}
  return;
 }
 const controller=request.controller=new AbortController();
 request.timer=setTimeout(()=>controller.abort(),18000);
 return fetchFoodSources(q,typicalOnly,controller.signal).then(([off,usda])=>request.finish(off,usda));
}
async function fetchFoodSources(q,typicalOnly,signal){
 const term=encodeURIComponent(q),usdaUrl='https://api.nal.usda.gov/fdc/v1/foods/search?api_key=DEMO_KEY';
 const sources=await Promise.allSettled([
  typicalOnly?Promise.resolve([]):scanSearchFetch('https://world.openfoodfacts.org/cgi/search.pl?search_terms='+term+'&search_simple=1&action=process&json=1&page_size=8&fields=code,product_name,product_name_en,brands,serving_size,nutriments',signal).then(d=>Array.isArray(d.products)?d.products:null),
  (typicalOnly?scanSearchFetch(usdaUrl,signal,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:q,pageSize:15,dataType:typicalDataTypes})}):scanSearchFetch(usdaUrl+'&pageSize=10&query='+term,signal)).then(d=>Array.isArray(d.foods)?d.foods:null)
 ]);
 return sources.map(result=>result.status==='fulfilled'?result.value:null);
}
async function searchPhotoProduct(q){
 if(scanPending!==null||q.length<2)return;
 clearFoodSearch();
 const id=++scanSerial,status=$('scanStatus');scanPending=id;
 photoLookupId=id;status.textContent='Reading product details…';scanControls();
 if(window.ThriveHealth){
  if(!scanNativeSearch){scanPending=null;scanControls();status.textContent='Install the current Android app to enable online food search.';return}
  try{
   scanNativeSearchTimer=setTimeout(()=>{if(scanPending===id){scanPending=null;scanControls();status.textContent='Food databases did not respond. Try again.'}scanNativeSearchTimer=null},35000);
   window.ThriveHealth.postMessage(JSON.stringify({action:'searchFoodByName',id,query:q,typicalOnly:false}));
  }catch(e){clearTimeout(scanNativeSearchTimer);scanNativeSearchTimer=null;scanPending=null;scanControls();status.textContent='Food search unavailable. Try again.'}return;
 }
 const controller=scanSearchAbort=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),18000);
 try{
  const [off,usda]=await fetchFoodSources(q,false,controller.signal);
  if(scanPending===id&&$('scanFoodDialog').open)finishPhotoLookup(q,off,usda);
 }finally{clearTimeout(timeout);if(scanPending===id){scanPending=null;scanSearchAbort=null;scanControls()}}
}
function resetScanEntry(){
 clearFoodSearch();
 if(scanMeta.identified)keepIdentifiedScan();
 photoLookupId=null;
 if(scanSearchAbort)scanSearchAbort.abort();scanSearchAbort=null;
 if(scanNativeSearchTimer)clearTimeout(scanNativeSearchTimer);scanNativeSearchTimer=null;
 scanAutoPhoto=null;scanPending=null;++scanSerial;scanTarget='nutrition';scanMeta={};scanLabel={};
 $('scanFoodForm').reset();clearTypicalPortion();$('scanTypicalOnly').checked=false;$('scanSaved').replaceChildren();$('scanMealNotes').value='';
 $('scanPhotoDetected').hidden=true;$('scanPhotoMode').value='meal';$('scanMealNoteWrap').hidden=true;
 $('scanMealEstimate').hidden=true;$('scanMealEstimate').textContent='';
 $('scanFlavorWrap').hidden=true;$('scanFlavor').value='';
 $('scanSearchQuery').value='';$('scanSearchStatus').textContent='';$('scanSearchResults').replaceChildren();$('scanSearchResults').hidden=true;
 $('scanFoodForm').querySelector('.scan-catalog').open=false;
 for(const k of scanFields)setScanField(k,'','unknown');clearMealPhoto();
 $('scanStatus').textContent='';scanControls();
}
function openFoodScanner(shared=false){
 if($('scanFoodDialog').open)return;
 $('scanFoodDialog').shareWith=shared===true?partnerFood.active():null;
 $('scanFoodTitle').textContent=shared===true?'Add Food · For both':'Add Food';
 $('scanLog').textContent=shared===true?'Log for both':'Log now';
 $('scanBoth').textContent=shared===true?'Log for both + save':'Log + save';
 resetScanEntry();
 $('scanFoodDialog').showModal();$('scanFoodDialog').scrollTop=0;scanControls();
}
function validNumber(x){return typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=10000}
function offProduct(p,code){
 if(!p||!normalizeBarcode(code))return null;
 const name=[p.brands,p.product_name_en||p.product_name].filter(x=>typeof x==='string'&&x.trim()).join(' ').trim().slice(0,80);
 if(!name)return null;
 const n=p.nutriments||{},serving=typeof p.serving_size==='string'?p.serving_size.trim().slice(0,120):'';
 const food={name,serving,barcode:code,source:'Open Food Facts (review package)',estimated:false};
 // Only explicit per-serving data. The 100 g values are not interchangeable.
 // Use gross carbs, or available carbs plus fiber, never net carbs alone.
 const get=k=>serving&&validNumber(n[k+'_serving'])?n[k+'_serving']:null;
 const round=v=>v===null?null:Math.round(v*100)/100;
 let carb=get('carbohydrates-total'),available=get('carbohydrates'),fiber=get('fiber');
 if(carb===null&&available!==null&&fiber!==null&&get('polyols')===0)carb=available+fiber;
 const fields={calories:get('energy-kcal'),grams:carb,fiber,sugar:get('sugars'),protein:get('proteins'),fat:get('fat'),sugarAlcohol:get('polyols')};
 food.nutrientStatus={};for(const k of scanFields){food[k]=round(fields[k]);food.nutrientStatus[k]=food[k]===null?'unknown':'database';}
 return food;
}
function sameServing(a,b){const norm=s=>String(s||'').toLowerCase().replace(/(\d),(\d)/g,'$1.$2').replace(/[\s()]/g,'');return !!norm(a)&&norm(a)===norm(b)}
function applyLabelValues(parsed){
 if(!parsed||!parsed.states)return;
 $('scanFlavorWrap').hidden=true;
 clearTypicalPortion();
 // Never silently retain database numbers after a photographed nutrition panel.
 for(const k of scanFields)setScanField(k,parsed.ambiguous?'':parsed[k],parsed.ambiguous?'unreadable':parsed.states[k]||'unknown');
 $('scanServing').value=parsed.ambiguous?'':parsed.serving||'';
 scanMeta.source='photographed nutrition label';scanMeta.estimated=false;scanMeta.identified=!parsed.ambiguous;
}
function missingScan(){return !$('scanName').value.trim()||!$('scanServing').value.trim()||scanFields.some(k=>k!=='sugarAlcohol'&&scanNeedsReview(k))}
function lookupResult(food,code,kind){
 const same=barcodeIdentity(scanMeta.barcode)===barcodeIdentity(code);
 // A separate barcode lookup may finish after label review has already
 // started. Keep the displayed serving, missing states and user corrections.
 const reviewed=same&&scanMeta.source==='photographed nutrition label'&&!scanLabel.states;
 const prior=reviewed?{serving:$('scanServing').value,fields:scanFields.map(k=>[k,$('scan_'+k).value,$('scan_'+k).dataset.nutrientStatus])}:null;
 const panel=same&&scanLabel.states?scanLabel:null;
 const manual=same?Object.fromEntries(scanFields.filter(k=>$('scan_'+k).dataset.nutrientStatus==='manual').map(k=>[k,$('scan_'+k).value])):{};
 const priorName=same?$('scanName').value:'';
 if(food){fillScanFood({...food,barcode:code});scanMeta.identified=true;if(kind){$('scanKind').value=kind;renderScanCatalog()}}
 else scanMeta.barcode=code;
 if(prior){
  $('scanServing').value=prior.serving;
  for(const field of prior.fields)setScanField(...field);
  scanMeta.source='photographed nutrition label';scanMeta.estimated=false;
 }else if(panel&&!panel.ambiguous){
  const printed=scanFields.filter(k=>panel.states[k]==='reported');
  const pack=verifiedPackage(code);
  const verified=pack&&food&&sameServing(food.serving,pack.serving);
  const wholeBag=/^(?:1\s*(?:package|bag)(?:\s*\((?:36\.8\s*g|1\.3\s*oz)\))?|36\.8\s*g|1\.3\s*oz)$/i.test(panel.serving||'');
  const matches=food&&(sameServing(panel.serving,food.serving)||(verified&&wholeBag));
  const agrees=verified&&!panel.serving&&printed.every(k=>String(panel[k])===String(pack[k]??'<'+pack[k+'UpperBound']));
  // Never combine quantities across serving sizes. Don't erase a database
  // result on empty OCR. Printed numbers, bounds and manual edits take priority.
  if(!food||(!matches&&!agrees&&(printed.length||(!food.serving&&panel.serving)))){
   applyLabelValues(panel);
  }else if(matches||agrees){
   for(const k of scanFields){
    const state=panel.states[k];
    if(state==='reported'||state==='notSignificant'||(state==='notListed'&&$('scan_'+k).value===''))setScanField(k,panel[k],state);
   }
   if(printed.length){scanMeta.source='photographed nutrition label';scanMeta.estimated=false}
  }
 }
 for(const [k,v] of Object.entries(manual))setScanField(k,v,'manual');
 if(priorName)$('scanName').value=priorName;
 $('scanStatus').textContent=panel?.ambiguous?'Multiple columns detected. Verify the serving and values before logging.':
  scanMeta.source==='photographed nutrition label'?'Nutrition panel applied. Check the serving size.':
  !food?'Product not found. Scan the nutrition panel.':
  missingScan()?'Some details are missing. Scan the nutrition panel.':'Check the serving size before logging.';
 $('scanStatus').scrollIntoView({block:'start'});
}
async function lookupFoodBarcode(raw,parsed={}){
 const code=normalizeBarcode(raw);if(!code){$('scanStatus').textContent='Take another photo showing the entire barcode.';return}
 if(scanPending!==null)return;
 const existingId=barcodeIdentity(scanMeta.barcode);const changed=existingId&&existingId!==barcodeIdentity(code);
 if(changed){scanLabel={};fillScanFood({barcode:code});$('scanKind').value='';renderScanCatalog()}
 if(parsed.states)scanLabel=parsed;
 else if(scanMeta.source==='photographed nutrition label')scanLabel={};
 scanMeta.barcode=code;
 const hit=catalogBarcode(code),pack=verifiedPackage(code);
 if(hit&&(!pack||hit.food.serving&&['calories','fat','grams','protein'].every(k=>validNumber(hit.food[k])))){lookupResult(hit.food,code,hit.kind);return}
 if(pack){lookupResult(pack,code,pack.kind);return}
 const id=++scanSerial;scanPending=id;scanControls();$('scanStatus').textContent='Looking up product…';
 if(window.ThriveHealth){
  if(!scanBarcodeSupported){scanPending=null;scanControls();lookupResult(null,code);return}
  try{window.ThriveHealth.postMessage(JSON.stringify({action:'lookupFoodBarcode',id,code}))}catch(e){scanPending=null;scanControls();lookupResult(null,code)}return;
 }
 let food=null;
 try{
  const response=await fetch('https://world.openfoodfacts.org/api/v2/product/'+code+'.json?fields=code,product_name,product_name_en,brands,serving_size,nutriments',{signal:AbortSignal.timeout(12000),credentials:'omit',referrerPolicy:'no-referrer'});
  const data=response.ok?await response.json():null;
  if(data?.status===1)food=offProduct(data.product,code);
 }catch{}
 if(scanPending!==id||!$('scanFoodDialog').open)return;
 // A barcode and a panel can share a photo. Retry the same web image in
 // label mode if the online lookup lacks per-serving values.
 const current=scanAutoPhoto;
 if(!scanLabel.states&&current?.photo&&current.codes.some(c=>barcodeIdentity(c)===barcodeIdentity(code))&&
   (!food?.serving||['calories','fat','grams','protein','fiber','sugar'].some(k=>food[k]==null))){
  $('scanStatus').textContent='Reading nutrition panel…';
  try{
   const raw=await scanWebOCR(current.photo,'label',id);
   if(scanPending!==id||!$('scanFoodDialog').open)return;
   if(scanLooksPanel(raw)){
    current.raw=raw;scanLabel=parseNutritionLabel(raw);setPhotoType('nutrition');
   }
  }catch{}
 }
 if(scanPending!==id||!$('scanFoodDialog').open)return;
 scanPending=null;scanControls();lookupResult(food,code);
}
function mealResult(obj){
 const correction=$('mealEditPanel').hidden ? '' : $('mealCorrection').value.trim();
 if(correction && (obj?.detailsUnverified || obj?.photoDescription)){
  $('scanStatus').textContent='Your correction could not be calculated. Keep your first estimate or try Update estimate again.';
  return true;
 }
 if(obj?.photoDescription){
  fillScanFood({serving:'1 meal',notes:obj.photoDescription});
  reviewedMealText=obj.photoDescription.slice(0,2400);
  $('mealReview').hidden=false;$('mealConfirm').hidden=true;$('mealEdit').hidden=false;
  $('mealReviewTitle').textContent='What was on your plate?';
  $('scanStatus').textContent='The scanner returned a description, but no nutrition values. Tap Correct meal to identify the foods and try again.';
  return true;
 }
 if(!obj||typeof obj.name!=='string'||!obj.name.trim()||!Array.isArray(obj.items)||!obj.items.length)return false;
 const food={name:obj.name.trim().slice(0,80),serving:'1 photographed meal',source:'AI meal estimate (user reviewed)',estimated:true};
 for(const k of scanFields)food[k]=validNumber(obj[k])?Math.round(obj[k]*10)/10:null;
 const hasNutrition=scanFields.some(k=>food[k]!==null);
 if(food.grams!==null&&food.fiber!==null&&food.fiber>food.grams)food.grams=null;
 food.notes=obj.items.slice(0,20).map(x=>typeof x==='string'?x.slice(0,150):'').filter(Boolean).join('\n')+(typeof obj.assumptions==='string'?'\n'+obj.assumptions.slice(0,700):'');
 if(correction)food.notes += '\nYour correction: '+correction;
 fillScanFood(food);scanMeta.identified=true;if(!scanKinds.includes($('scanKind').value))$('scanKind').value='lean';renderScanCatalog();$('scanMealEstimate').hidden=false;
 $('scanAnalyzeMeal').hidden=true;
 $('mealReview').hidden=false;
 $('mealConfirm').hidden=false;
 $('mealEdit').hidden=false;
 $('mealReviewTitle').textContent='Does this look right? '+productName(food.name);
 reviewedMealText=[food.name,...obj.items,obj.assumptions, correction || $('scanMealNotes').value.trim()].filter(Boolean).join('\n').slice(0,2400);
 $('mealCorrection').value='';
 $('scanStatus').textContent=correction?'Updated nutrition estimate. Review the foods and portions before logging.':'Review the identified foods and portions before logging.';
 if(!hasNutrition)$('scanStatus').textContent='Foods identified. Nutrition values are unavailable. Review the foods or tap Correct meal to try again.';
 else if(obj.detailsUnverified)$('scanStatus').textContent='Photo estimate ready. Check your meal notes and portions before logging.';
 scanControls();return true;
}
function clearMealPhoto(){ resetMealReview(); $('scanAnalyzeMeal').hidden=true; if(webMealPhotoURL){URL.revokeObjectURL(webMealPhotoURL);webMealPhotoURL=''}const img=$('scanMealPhoto');img.removeAttribute('src');img.hidden=true;$('scanWebMeal').value=''}
function prepareMealEntry(photo){
 const canAnalyze = !!photo && (!window.ThriveHealth || scanMealVisionSupported);
 $('scanAnalyzeMeal').hidden = !canAnalyze;
 if(photo){const img=$('scanMealPhoto');img.src=photo;img.hidden=false}
 const notes=$('scanMealNotes').value.trim().slice(0,500);
 fillScanFood({serving:'1 meal',source:'manual meal nutrition (user reviewed)',estimated:false,notes});
 if(!scanKinds.includes($('scanKind').value))$('scanKind').value='lean';renderScanCatalog();
 $('scanStatus').textContent=canAnalyze ? 'Photo ready. Tap Analyze photo for an editable estimate.' : 'Enter the meal nutrition manually.';
}
async function analyzeSelectedMeal(){
 if(scanPending!==null || !$('scanFoodDialog').open)return;
 const img=$('scanMealPhoto');
 if(!img.getAttribute('src'))return;
 if(!MEAL_VISION_URL|| (window.ThriveHealth&&!scanMealVisionSupported)){$('scanStatus').textContent='Meal analysis service is not available yet. Enter values manually.';return}
 const correcting=!$('mealEditPanel').hidden;
 const notes=(correcting?$('mealCorrection'):$('scanMealNotes')).value.trim().slice(0,500);
 if(correcting&&!notes)return;
 const id=++scanSerial;scanPending=id;scanTarget='meal';scanControls();
 $('scanStatus').textContent=correcting?'Updating the nutrition estimate…':'Analyzing meal…';
 if(window.ThriveHealth){
  try{
   const previousMeal=correcting?reviewedMealText:'';
   let nativeNotes=notes;
   if(previousMeal&&!nativeMealRevision){
    // Leave room for the user's change in the 500-character legacy notes field.
    const prefix='Previous scan: ', separator='\nMy correction: ';
    const room=500-prefix.length-separator.length-notes.length;
    if(room>0)nativeNotes=prefix+previousMeal.slice(0,room)+separator+notes;
   }
   window.ThriveHealth.postMessage(JSON.stringify({action:'analyzeMealPhoto',id,photo:previousMeal&&nativeMealRevision?'':img.src,notes:nativeNotes,correcting,previousMeal}));
   return;
  }catch(e){scanPending=null;scanControls();$('scanStatus').textContent='Meal analysis unavailable. Enter values manually.';return}
 }
 try{
  const payload={notes,correcting};
  if(correcting && reviewedMealText) {
   payload.previousMeal=reviewedMealText;
  } else {
   await img.decode();
   const canvas=document.createElement('canvas');
   const scale=Math.min(1,1024/Math.max(img.naturalWidth,img.naturalHeight));
   canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
   canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
   canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
   let data=canvas.toDataURL('image/jpeg',.78);
   if(data.length>1330000)data=canvas.toDataURL('image/jpeg',.6);
   payload.image=data;
  }
  if(scanPending!==id)return;
  const response=await fetch(MEAL_VISION_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(90000)});
  const result=await response.json();if(scanPending!==id)return;
  if(!response.ok){$('scanStatus').textContent=result.error||'Meal analysis unavailable. Try again.';return}
  if(!mealResult(result.meal))throw Error('No usable estimate. Try another photo.');
 }catch(e){if(scanPending===id)$('scanStatus').textContent='Unable to estimate the meal. Try again or enter values manually.'}
 finally{if(scanPending===id){scanPending=null;scanControls()}}
}

// The single photo picker uses on-device barcode/OCR on Android. On the web it
// reads package text with the existing vision service and estimates meals only
// after checking for a panel, a validated UPC, and product text.
function scanPhotoCodes(raw,codes=[]){
 const found=new Map();
 const add=value=>{
  const code=normalizeBarcode(value),id=barcodeIdentity(code);
  if(id&&!found.has(id))found.set(id,code);
 };
 if(Array.isArray(codes))codes.forEach(add);
 const lines=String(raw||'').split(/\r?\n/).map(s=>s.replace(/^\s*(?:UPC(?:\s*[- ]?[AE])?|EAN(?:-13)?|barcode)\s*[:#]?\s*/i,'').trim());
 for(let i=0;i<lines.length;i++){
  const line=lines[i];
  if(/^[\d\s-]+$/.test(line))add(line);
  // OCR often puts the outside UPC digits on separate lines.
  if(/^\d(?:\s|$)/.test(line)){
   for(let end=i+2;end<=Math.min(i+4,lines.length);end++){
    const joined=lines.slice(i,end).join(' ');
    if(/^\d\s+\d{5}\s+\d{5}\s+\d$/.test(joined))add(joined);
   }
  }
 }
 return [...found.values()];
}
// Local UPC-A fallback for browsers without BarcodeDetector and curved labels
// missed by Android. Measure each digit independently as the scale can change.
function scanUPCRows(width,height,pixel){
 const patterns=['3211','2221','2122','1411','1132','1231','1114','1312','1213','3112'].map(s=>Array.from(s,Number));
 const votes=new Map(),row=new Uint8Array(width);
 function read(edges,start){
  const scale=(edges[start+59]-edges[start])/95;
  if(scale<1.15)return '';
  for(const i of [0,1,2,27,28,29,30,31,56,57,58]){
   const w=(edges[start+i+1]-edges[start+i])/scale;
   if(w<.42||w>1.7)return '';
  }
  let code='',error=0;
  for(let k=0;k<12;k++){
   const offset=start+3+k*4+(k>=6?5:0),unit=(edges[offset+4]-edges[offset])/7;
   if(unit<scale*.62||unit>scale*1.45)return '';
   let best=Infinity,digit;
   for(let d=0;d<10;d++){
    let score=0;
    for(let j=0;j<4;j++)score+=((edges[offset+j+1]-edges[offset+j])/unit-patterns[d][j])**2;
    if(score<best){best=score;digit=d}
   }
   if(best>1.3)return '';
   code+=digit;error+=best;
  }
  return error<6&&code!=='000000000000'?normalizeBarcode(code):'';
 }
 for(let y=0;y<height;y+=Math.max(2,Math.floor(height/400))){
  for(let x=0;x<width;x++)row[x]=pixel(y*width+x);
  // Find transitions halfway between neighboring light and dark peaks.
  const edges=[];let peak=0,previous=-1,sign=1;
  for(let x=1;x<=width;x++){
   if(x<width&&(row[x]-row[peak])*sign>=0){peak=x;continue}
   if(x<width&&(row[peak]-row[x])*sign<18)continue;
   if(previous>=0){
    const mid=(row[previous]+row[peak])/2;
    let j=previous+1;
    while(j<peak&&(row[j]-mid)*sign<0)j++;
    edges.push(j-(row[j]-mid)/(row[j]-row[j-1]));
   }
   previous=peak;peak=x;sign=-sign;
  }
  const seen=new Set();
  for(let i=0;i+59<edges.length;i+=2){
   const w=(edges[i+59]-edges[i])/95;
   if(edges[i]-(edges[i-1]??0)<w*4||(edges[i+60]??width)-edges[i+59]<w*4)continue;
   const code=read(edges,i);if(code)seen.add(code);
  }
  for(const code of seen)votes.set(code,(votes.get(code)||0)+1);
 }
 return [...votes].filter(([,n])=>n>=3).map(([code])=>code);
}
function canvasUPCs(canvas){
 try{
  const {width,height}=canvas,data=canvas.getContext('2d').getImageData(0,0,width,height).data;
  return scanUPCRows(width,height,i=>data[i*4+1]);
 }catch{return []}
}
function scanLooksPanel(raw){
 const s=String(raw||'');
 const nutrientHits=[/\bcalories\b/i,/\btotal\s+(?:carbohydrate|carbs)\b/i,/\btotal\s+fat\b/i,/\bprotein\b/i,/\b(?:dietary\s+fiber|total\s+sugars)\b/i].filter(p=>p.test(s)).length;
 return /\bnutrition\s+facts\b/i.test(s)||( /\bserving\s+size\b/i.test(s)&&nutrientHits>=2)||nutrientHits>=3;
}
function scanProductText(raw){
 const lines=String(raw||'').split(/\r?\n/).map(l=>l.trim()).filter(l=>l&&!/^(?:no\b|not\b|there (?:is|are)\b|i (?:can't|cannot|can not|could not|see)\b|(?:the|this) (?:image|photo|picture)\b|unable\b|image shows\b|visible text\b|(?:none|n\/a)$|no text\b)/i.test(l));
 return productNameCandidates(lines.join('\n')).filter(l=>!/\b(?:no (?:visible|readable|legible|product|text)|cannot (?:read|identify)|not visible|not a product|appears to be|no packaging|plate (?:of|with)|bowl (?:of|with)|photograph of|picture of)\b/i.test(l));
}
function scanPhotoType(raw,codes=[]){
 if(scanLooksPanel(raw))return 'nutrition';
 if(scanPhotoCodes(raw,codes).length)return 'barcode';
 if(scanProductText(raw).length)return 'front';
 return 'meal';
}
function setPhotoType(type){
 $('scanPhotoMode').value=type;
 $('scanPhotoDetected').hidden=false;
 $('scanMealNoteWrap').hidden=type!=='meal';
}
function showScanPhoto(photo){
 const img=$('scanMealPhoto');img.src=photo;img.hidden=false;
 $('scanPhotoDetected').hidden=false;
}
function searchPackageFront(raw,candidates){
 const local=packageMatches(raw);
 const q=candidates.join(' ').replace(/[®™©]/g,'').replace(/\bcer[o0]\s*sugar\b/i,'Zero Sugar').trim().slice(0,80);
 $('scanSearchQuery').value='';
 if(hasNutritionEntry()){
  if(!$('scanName').value.trim())$('scanName').value=productName(local.length>1?'Snack Pack zero sugar juicy gel':local[0]?.name||q);
  reviewPhoto(null,'Kept your nutrition details. Check the name and serving size.');return;
 }
 if(local.length){
  const shared=local.length>1,food={...local[0]};
  if(shared)food.name='Snack Pack zero sugar juicy gel';
  reviewPhoto(food,shared?'Check that this is a Juicy Gel. Orange and strawberry have the same nutrition.':'Check the serving size before logging.');
  if(shared){
   $('scanFlavorWrap').hidden=false;
   $('scanFlavor').onchange=()=>{
    const picked=local.find(f=>f.flavor===$('scanFlavor').value);
    $('scanName').value=productName(picked?.name||food.name);
   };
  }
  return;
 }
 $('scanName').value=productName(q);
 const favorites=scanKinds.flatMap(kind=>scanCatalog(kind).filter(f=>photoKey(f.name)===photoKey(q)&&!f.estimated&&f.serving&&validNumber(f.calories)&&validNumber(f.grams)).map(f=>({...f,kind})));
 if(favorites.length===1){reviewPhoto(favorites[0],'Matched My favorites. Check the serving size.');return}
 // Only send short product text to the food databases, never the image.
 if(!candidates.some(l=>!/^(?:[zc]er[o0] sugar|sugar[ -]free)$/i.test(l))||q.length<3||candidates.join(' ').length>80||!/[a-z]{3}/i.test(q)||
  /@|https?:|www\.|\d[\d ()+.-]{5,}\d|\b(?:receipt|patient|prescription|address|phone|email|account|invoice|order)\b/i.test(raw)){
  reviewPhoto(null,'Scan the product barcode or nutrition panel for a closer match.');return;
 }
 return searchPhotoProduct(q);
}
function applyRecognizedPhoto(type,raw,codes,photo){
 $('scanFlavorWrap').hidden=true;$('scanFlavor').value='';
 $('scanSearchResults').replaceChildren();$('scanSearchResults').hidden=true;$('scanSearchStatus').textContent='';
 if(type!=='meal'&&scanMeta.estimated){scanLabel={};fillScanFood({});}
 if(type!=='meal'){resetMealReview();$('scanAnalyzeMeal').hidden=true;}
 setPhotoType(type);scanTarget=type;
 const barcodeList=scanPhotoCodes(raw,codes);
 if(type==='nutrition'){
  if(!scanLooksPanel(raw)){$('scanStatus').textContent='Try a closer photo of the nutrition panel.';return}
  const parsed=parseNutritionLabel(raw);
  if(barcodeList.length===1)return lookupFoodBarcode(barcodeList[0],parsed);
  scanLabel=parsed;applyLabelValues(parsed);
  $('scanStatus').textContent=parsed.ambiguous?'Multiple nutrition columns detected. Enter the correct per-serving values.':'Check the serving size and nutrition.';
  $('scanStatus').scrollIntoView({block:'start'});
  return;
 }
 if(type==='barcode'){
  if(barcodeList.length===1)return lookupFoodBarcode(barcodeList[0]);
  $('scanStatus').textContent=barcodeList.length>1?'Multiple barcodes found. Photograph just one.':'Barcode not read. Try a closer photo.';return;
 }
 if(type==='front'){
  const candidates=scanProductText(raw);if(!candidates.length){$('scanStatus').textContent='No readable product name. Try another photo or enter the name.';return}
  return searchPackageFront(raw,candidates);
 }
 if(!photo){$('scanStatus').textContent='Photo unavailable. Take or upload another photo.';return}
 prepareMealEntry(photo);setPhotoType('meal');analyzeSelectedMeal();
}
function startFoodScan(action){
 clearFoodSearch();
 if(scanPending!==null)return;
 if(!window.ThriveHealth){
  const input=$('scanWebMeal');input.value='';
  if(action==='scanFoodCamera')input.setAttribute('capture','environment');else input.removeAttribute('capture');input.click();return;
 }
 if(!scanAutoNative){$('scanStatus').textContent='Install the latest Android app to use automatic food photo recognition.';return}
 scanTarget='auto';scanPending=++scanSerial;scanControls();$('scanStatus').textContent='Waiting for photo…';
 try{window.ThriveHealth.postMessage(JSON.stringify({action,id:scanPending,target:'auto'}))}catch(e){scanPending=null;scanControls();$('scanStatus').textContent='Photo source unavailable.'}
}
async function scanWebOCR(photo,mode,id){
 // Reuse the deployed text-reading modes; no new cloud service is required.
 const response=await fetch(MEAL_VISION_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode,image:photo}),credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(75000)});
 if(scanPending!==id)return '';
 if(response.status===422)return '';
 const result=await response.json();if(!response.ok)throw Error(result.error||'Photo reading unavailable.');
 return typeof result.labelText==='string'?result.labelText:'';
}
async function scanWebPhoto(file){
 if(!file||scanPending!==null||!$('scanFoodDialog').open)return;
 if(file.type&&!file.type.startsWith('image/')){$('scanStatus').textContent='Choose an image file.';return}
 const id=++scanSerial;scanPending=id;scanTarget='auto';scanControls();$('scanStatus').textContent='Identifying photo…';
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();
  const canvas=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
  let photo=canvas.toDataURL('image/jpeg',.9);for(const q of [.8,.65,.5])if(photo.length>1300000)photo=canvas.toDataURL('image/jpeg',q);
  if(photo.length>1300000)throw Error('Photo too large. Try a closer photo.');
  if(scanPending!==id)return;
  let codes=[];
  if(typeof BarcodeDetector!=='undefined')try{const found=await new BarcodeDetector({formats:['upc_a','ean_13','ean_8']}).detect(canvas);codes=scanPhotoCodes('',found.map(x=>x.rawValue))}catch{}
  if(scanPending!==id)return;
  if(!codes.length)codes=canvasUPCs(canvas);
  scanAutoPhoto={photo,raw:'',codes};showScanPhoto(photo);
  let raw='',type='barcode';
  if(!codes.length){
   raw=await scanWebOCR(photo,'front',id);if(scanPending!==id)return;
   codes=scanPhotoCodes(raw,codes);type=scanPhotoType(raw,codes);
   if(type==='nutrition'){
    const panel=await scanWebOCR(photo,'label',id).catch(()=>'');
    if(scanPending!==id)return;
    if(scanLooksPanel(panel))raw=panel;
   }
  }
  scanAutoPhoto={photo,raw,codes};scanPending=null;scanControls();return applyRecognizedPhoto(type,raw,codes,photo);
 }catch(e){if(scanPending===id){$('scanStatus').textContent=e?.message||'Could not identify photo. Use the type selector or enter values.'}}
 finally{URL.revokeObjectURL(url);if(scanPending===id){scanPending=null;scanControls()}}
}
async function reprocessScanPhoto(){
 clearFoodSearch();
 if(!scanAutoPhoto||scanPending!==null)return;
 const type=$('scanPhotoMode').value,{photo,codes}=scanAutoPhoto;let raw=scanAutoPhoto.raw;
 if(!window.ThriveHealth&&type==='nutrition'){
  const id=++scanSerial;scanPending=id;scanControls();$('scanStatus').textContent='Reading nutrition panel…';
  try{raw=await scanWebOCR(photo,'label',id);if(scanPending!==id)return;scanAutoPhoto.raw=raw}
  catch(e){if(scanPending===id)$('scanStatus').textContent=e.message;return}
  finally{if(scanPending===id){scanPending=null;scanControls()}}
 }
 applyRecognizedPhoto(type,raw,codes,photo);
}
async function readNativePreview(photo,raw){
 const id=++scanSerial;scanPending=id;scanControls();
 let codes=[];
 try{
  const img=new Image();img.src=photo;await img.decode();
  if(scanPending!==id)return;
  const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
  canvas.getContext('2d').drawImage(img,0,0);codes=canvasUPCs(canvas);
 }catch{}
 if(scanPending!==id||!$('scanFoodDialog').open)return;
 scanPending=null;scanControls();scanAutoPhoto={photo,raw,codes};
 applyRecognizedPhoto(scanPhotoType(raw,codes),raw,codes,photo);
}
function applyFoodScan(msg){
 if(msg.type==='foodScanCapability'){
  window.partnerCameraAvailable=msg.partnerQR===true;scanSupported=msg.available===true;scanBarcodeSupported=msg.barcode===true;scanMealSupported=msg.meal===true;scanMealVisionSupported=msg.mealVision===true;nativeMealRevision=msg.mealRevision===true;scanAutoNative=msg.autoPhoto===true;scanNativeSearch=msg.foodSearch===true;scanControls();return;
 }
 if(msg.type==='foodNameSearchResult'&&activeFoodSearch&&msg.id===activeFoodSearch.id){
  activeFoodSearch.finish(msg.off,msg.usda);return;
 }
 if(msg.id!==scanPending||!$('scanFoodDialog').open)return;
 if(msg.type==='foodNameSearchResult'){
  if(scanNativeSearchTimer)clearTimeout(scanNativeSearchTimer);scanNativeSearchTimer=null;
  scanPending=null;scanControls();
  if(photoLookupId===msg.id){photoLookupId=null;finishPhotoLookup(msg.query,msg.off,msg.usda)}
  return;
 }
 if(msg.type==='foodPortionsResult'){
  if(scanNativeSearchTimer)clearTimeout(scanNativeSearchTimer);scanNativeSearchTimer=null;
  scanPending=null;scanControls();renderTypicalPortions(msg.portions,msg.portions===null);return;
 }
 scanPending=null;scanControls();
 if(msg.type==='foodMealEstimate'){if(!mealResult(msg.meal))$('scanStatus').textContent=msg.status||'Meal analysis unavailable. Enter values manually.';return}
 if(msg.type==='foodBarcodeResult'){const code=normalizeBarcode(msg.code);if(code)lookupResult(offProduct(msg.product,code),code);return}
 if(scanTarget==='auto'){
  if(/cancel/i.test(msg.status||'')){$('scanStatus').textContent='Photo cancelled.';return}
  const raw=typeof msg.text==='string'?msg.text:'',codes=Array.isArray(msg.barcodes)?msg.barcodes:[];
  const photo=typeof msg.photo==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(msg.photo)?msg.photo:'';
  if(!photo&&!raw&&!codes.length){$('scanStatus').textContent=msg.status||'Photo could not be read.';return}
  scanAutoPhoto={photo,raw,codes};if(photo)showScanPhoto(photo);
  if(photo&&!scanPhotoCodes(raw,codes).length)return readNativePreview(photo,raw);
  applyRecognizedPhoto(scanPhotoType(raw,codes),raw,codes,photo);
 }
}
$('scanWebMeal').onchange=()=>{const input=$('scanWebMeal'),file=input.files?.[0];input.value='';if(file)scanWebPhoto(file)};

// A completed scan can be closed without logging or marking a favorite.
function keepIdentifiedScan(closed=false){
 if(!scanMeta.identified||(!closed&&!$('scanFoodDialog').open)||!$('mealEditPanel').hidden)return;
 const name=productName($('scanName').value);
 if(!name)return;
 const food={name,serving:$('scanServing').value.trim(),estimated:!!scanMeta.estimated};
 for(const k of scanFields){
  const amount=parseScanAmount($('scan_'+k).value);
  if(amount.invalid)return;
  food[k]=amount.value;
  if(amount.upperBound!=null)food[k+'UpperBound']=amount.upperBound;
 }
 rememberProduct($('scanKind').value||'food',food);routineSave();scanMeta.identified=false;
}
function finishFoodScan(mode){
 if(scanPending!==null||!$('mealEditPanel').hidden||!$('scanFoodForm').reportValidity())return;
 const kind=$('scanKind').value,name=productName($('scanName').value);if(!name||!scanKinds.includes(kind))return;
 const food={name,serving:$('scanServing').value.trim(),source:scanMeta.source||'manual nutrition entry',estimated:!!scanMeta.estimated};
 if(scanMeta.notes)food.notes=scanMeta.notes;
 const code=normalizeBarcode(scanMeta.barcode);if(code&&!food.estimated)food.barcode=code;
 food.nutrientStatus={};for(const k of scanFields){const el=$('scan_'+k),v=parseScanAmount(el.value);food.nutrientStatus[k]=el.dataset.nutrientStatus||'unknown';if(v.invalid){$('scanStatus').textContent='Enter a valid nonnegative amount, or a label value such as <1.';el.focus();return}food[k]=v.value;if(v.upperBound!=null)food[k+'UpperBound']=v.upperBound;}
 const quantity=$('scanQuantity').valueAsNumber;
 if(food.grams===null&&!confirm(food.gramsUpperBound!=null?'Less-than carbs will be saved as a bound. Continue?':'Total carbs are unknown. Continue without guessing?'))return;
 if(mode!=='log'){const list=scanCatalog(kind),idx=scanCatalogIndex(list,food);if(idx>=0&&!confirm('Replace the matching saved item?'))return;}
 if(mode!=='save'){
  const sharing=$('scanFoodDialog').shareWith;
  if(sharing&&sharing!==partnerFood.active()){$('scanStatus').textContent='Partner disconnected. Reopen to log privately.';return}
  if(kind==='fuel'||kind==='lean'){const id=sharing?crypto.randomUUID():null;
   if(!recordMeal(kind,food,quantity,id))return;
   if(sharing){const entry=routineDay().fuel.find(x=>x.sharedId===id);delete entry.sharedId;if(!partnerFood.queueFood(entry,kind)){routineSave();renderRoutine()}}}
  else{const previous=extraKind;extraKind=kind;try{logExtra(food,quantity,sharing)}finally{extraKind=previous}}
 }
 if(mode!=='log'){const list=scanCatalog(kind),idx=scanCatalogIndex(list,food);allowFavorite(kind,food.name);if(idx<0)list.push(food);else list[idx]=food;if(mode==='save')rememberProduct(kind,food);routineSave();renderScanCatalog()}
 $('scanStatus').textContent=mode==='save'?'Saved to My favorites.':mode==='log'?'Food logged.':'Food logged and saved to My favorites.';
 scanMeta.identified=false;if(mode!=='save')$('scanFoodDialog').close();
}
recoverProducts();
$('extraAdd').onclick=()=>{
 const kind=$('scanKind').value;
 if($('scanName').value.trim()||hasNutritionEntry()||$('scanServing').value.trim()){
  if(!confirm('Start a new manual entry? This clears the current form.'))return;
 }
 resetScanEntry();
 $('scanKind').value=kind;renderScanCatalog();
 $('scanFoodForm').scrollIntoView({block:'start'});
 (kind?$('scanName'):$('scanKind')).focus({preventScroll:true});
};
$('scanName').onchange=()=>{$('scanName').value=productName($('scanName').value)};
$('scanMaster').onclick=()=>{clearFoodSearch();keepIdentifiedScan();browseSharedFoods($('scanKind').value,false,true)};
for(const k of scanFields)$('scan_'+k).addEventListener('input',()=>{const el=$('scan_'+k);el.dataset.nutrientStatus=el.value.trim()?'manual':'unknown';el.placeholder='Not detected';$('scan_state_'+k).textContent=el.value.trim()?'Entered manually':''});
$('scanFoodDialog').addEventListener('close',()=>{if(scanMeta.identified)keepIdentifiedScan(true)});
 window.addEventListener('pagehide',()=>{if(scanMeta.identified)keepIdentifiedScan()});
 $('scanKind').onchange=renderScanCatalog;$('scanFoodClose').onclick=()=>$('scanFoodDialog').close();
$('scanFoodDialog').addEventListener('close',()=>{stopFoodSearch();if(scanSearchAbort)scanSearchAbort.abort();scanSearchAbort=null;if(scanNativeSearchTimer)clearTimeout(scanNativeSearchTimer);scanNativeSearchTimer=null;scanAutoPhoto=null;scanPending=null;++scanSerial;clearMealPhoto();scanControls()});
$('scanClear').onclick=()=>{resetScanEntry();$('scanSearchStatus').textContent='Cleared. Ready for another food.';$('scanFoodDialog').scrollTop=0;};
$('scanSearchButton').onclick=searchFoodByName;
$('scanSearchQuery').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();searchFoodByName()}});
$('scanSearchQuery').addEventListener('input',clearFoodSearch);
$('scanTypicalOnly').onchange=clearFoodSearch;
$('scanTypicalPortion').onchange=applyTypicalPortion;$('scanTypicalGrams').oninput=applyTypicalPortion;
$('scanName').addEventListener('input',()=>{$('scanFlavorWrap').hidden=true});
$('scanPhotoCamera').onclick=()=>startFoodScan('scanFoodCamera');$('scanPhotoGallery').onclick=()=>startFoodScan('scanFoodGallery');$('scanPhotoMode').onchange=reprocessScanPhoto;
let previousMealDescription='';
$('mealConfirm').onclick=()=>{
 $('mealReviewTitle').textContent='Meal confirmed: '+productName($('scanName').value);
 $('mealConfirm').hidden=true;
 $('scanStatus').textContent='Review the nutrition and tap Log now when ready.';
};
$('mealEdit').onclick=()=>{
 previousMealDescription=$('mealCorrection').value;
 $('mealConfirm').hidden=true;
 $('mealEdit').hidden=true;
 $('mealEditPanel').hidden=false;
 $('scanStatus').textContent='Describe just the change, then tap Update estimate.';
 scanControls();
 $('mealCorrection').focus();
};
$('mealCancelEdit').onclick=()=>{
 $('mealCorrection').value=previousMealDescription;
 $('mealEditPanel').hidden=true;
 $('mealConfirm').hidden=!scanMeta.estimated;
 $('mealEdit').hidden=false;
 $('scanStatus').textContent='Review the current estimate before logging.';
 scanControls();
};
$('mealCorrection').oninput=scanControls;
$('mealRecalculate').onclick=analyzeSelectedMeal;
$('scanAnalyzeMeal').onclick=analyzeSelectedMeal;

$('scanLog').onclick=()=>finishFoodScan('log');$('scanSave').onclick=()=>finishFoodScan('save');$('scanBoth').onclick=()=>finishFoodScan('both');

const healthBridge=window.ThriveHealth;
function requestHealth(action){if(!healthBridge){$('healthStatus').textContent='Install the native Android app to sync steps, weight and body fat.';return}try{healthBridge.postMessage(JSON.stringify({action}))}catch(e){$('healthStatus').textContent='Health Connect is unavailable.';renderDashboardHealthStatus({connected:false,status:'Health Connect is unavailable.'})}}
// Never infer revoked access from a slow read, no steps or unrelated native messages.
function dashboardHealthState(data){
 const status=String(data.status||'');
 if(data.type==='healthDelay')return {text:status,action:'refresh',label:'Retry Health Connect'};
 if(data.needsPermissions||data.stepsAllowed===false||/steps permission missing/i.test(status)){
  const text=data.connected?'Health Connect needs access to Steps.':'Health Connect access is off for Fuel Forward.';
  return {text,action:'healthPermissions',label:'Manage permissions'};
 }
 if(!data.connected){
  if(/unavailable|could not be read/i.test(status))return {text:status,action:'refresh',label:'Retry Health Connect'};
  return {text:'Connect Health Connect to sync steps and body metrics.',action:'connect',label:'Connect Health Connect'};
 }
 if(Number.isInteger(data.steps)&&data.steps>=0&&data.steps<=200000)return {text:''};
 if(/steps could not sync/i.test(status))return {text:'Health Connect could not refresh steps.',action:'refresh',label:'Retry Health Connect'};
 return {text:'Health Connect is connected. No new step count yet.'};
}
function renderDashboardHealthStatus(data){
 const el=$('dailyHealthStatus'),button=$('healthAction'),view=dashboardHealthState(data);
 el.hidden=!view.text;el.textContent=view.text;
 button.hidden=!view.action;
 button.onclick=view.action?()=>requestHealth(view.action):null;
 if(view.action)button.textContent=view.label;
}
function applyHealthResult(data){
 if(!data||typeof data!=='object'||(typeof data.connected!=='boolean'&&data.type!=='healthDelay'))return;
 const view=dashboardHealthState(data);
 $('healthStatus').title=String(data.status||'Health Connect').slice(0,300);
 $('healthStatus').textContent=view.text||'Health Connect connected.';
 renderDashboardHealthStatus(data);
 if(data.type==='healthDelay')return;
 $('healthRefresh').hidden=!data.connected;
 if(data.type==='stepsSync'&&!Number.isInteger(data.steps))return;
 if(typeof data.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(data.date)){
 let d=foodDay(data.date);
 if(Number.isInteger(data.steps)&&data.steps>=0&&data.steps<=200000){d.steps=data.steps;d.stepSource='Health Connect';d.stepsReadAt=Number.isFinite(data.stepsReadAt)?data.stepsReadAt:Date.now();d.stepsDataOrigin=typeof data.stepsDataOrigin==='string'?data.stepsDataOrigin:'Health Connect';rememberAdaptiveSteps(data.date,d.steps,d.stepsReadAt);}
 const validDate=date=>typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&date<=today();
 const weights=Array.isArray(data.weights)?data.weights:[];const fats=Array.isArray(data.bodyFats)?data.bodyFats:[];
 if(!weights.length&&Number.isFinite(data.weightLb))weights.push({date:data.weightDate||data.date,weightLb:data.weightLb,time:data.weightTime});
 const store=(r,key,value)=>{
  if(!validDate(r.date))return;
  compositionPut(r.date,key,value,r.time,'Health Connect',undefined,r.sourceCount);
  const day=foodDay(r.date),m=day.composition?.[key];
  if(m?.source==='Health Connect'&&key==='weightLb'){day.weightLb=m.value;day.weightTime=m.time;day.weightSource=m.source;}
  if(m?.source==='Health Connect'&&key==='bodyFatPct'){day.bodyFatPct=m.value;day.bodyFatTime=m.time;day.bodyFatSource=m.source;}
 };
 for(const w of dailySourceAverages(weights,'weightLb',1,1500))store(w,'weightLb',w.weightLb);
 for(const f of dailySourceAverages(fats,'percent',0,100))store(f,'bodyFatPct',f.percent);
 const composition=Array.isArray(data.composition)?data.composition:[];
 for(const [key,min,max] of [['heightM',0.508,2.54],['fatFreeLb',0,1500],['waterLb',0,1500],['boneLb',0,200],['bmr',1,15000]]){
  for(const m of dailySourceAverages(composition.filter(r=>r?.key===key),'value',min,max))store(m,key,m.value);
 }
 routineSave();renderRoutine();
 }
}
if(healthBridge){$('healthConnect').hidden=false;healthBridge.onmessage=e=>{try{const msg=JSON.parse(e.data);if(msg.type==='update'){finishNativeUpdate(msg.status);}else if(msg.type==='fuelAlarmStatus'){applyFuelAlarmStatus(msg)}else if(msg.type==='suggestionResult'){return}else if(msg.type==='foodScanCapability'||msg.type==='foodScanResult'||msg.type==='foodBarcodeResult'||msg.type==='foodMealEstimate'||msg.type==='foodNameSearchResult'||msg.type==='foodPortionsResult'){applyFoodScan(msg)}else if(typeof msg.connected==='boolean'||msg.type==='healthDelay'){
  applyHealthResult(msg);
  const info=dashboardHealthState(msg);
  document.dispatchEvent(new CustomEvent('ff-health-read',{detail:{ok:!info.action,message:info.text}}));
 }}catch(err){}};
 $('healthStatus').textContent='Checking Health Connect…';
 $('dailyHealthStatus').textContent='Checking Health Connect…';
 $('dailyHealthStatus').hidden=routine.days[today()]?.stepSource==='Health Connect';
}else{$('dailyHealthStatus').hidden=true;}
$('healthConnect').onclick=()=>requestHealth('connect');$('healthRefresh').onclick=()=>requestHealth('refresh');
setupComposition();setupMetricPanels();wireSectionToggle($('coachExpand'),$('coachDetails'));if(healthBridge)alarmBridge('fuelAlarmStatus');else $('fuelNotifyStatus').textContent='Browser reminders require the app to remain active.';renderRoutine();fuelTick();setInterval(fuelTick,1000);if(healthBridge){requestHealth('foodScanCapability');requestHealth('refresh');setInterval(()=>{if(!document.hidden)requestHealth('refresh')},60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)requestHealth('refresh')})};document.addEventListener('visibilitychange',()=>{if(!document.hidden){renderRoutine();fuelTick()}else if(nativeFuelAlarms)syncFuelAlarm()});

const shareUrl='https://jkharris27.github.io/Nutrition-App/install.html';async function copyShareLink(){if(window.ThriveHealth){window.ThriveHealth.postMessage(JSON.stringify({action:'copyLink'}));return}try{await navigator.clipboard.writeText(shareUrl);$('shareStatus').textContent='Link copied.'}catch(e){prompt('Copy this app link:',shareUrl)}}$('openShare').onclick=()=>{$('shareStatus').textContent='';$('shareDialog').showModal()};$('closeShare').onclick=()=>$('shareDialog').close();$('copyShare').onclick=copyShareLink;$('shareApp').onclick=async()=>{if(window.ThriveHealth){window.ThriveHealth.postMessage(JSON.stringify({action:'shareLink'}));return}try{if(navigator.share){await navigator.share({title:'Fuel Forward',url:shareUrl});return}await copyShareLink()}catch(e){if(e.name!=='AbortError')await copyShareLink()}};
$('restoreInput').onchange=async()=>{let file=$('restoreInput').files?.[0];if(!file)return;try{let b=JSON.parse(await file.text());if(b.version!==1||!b.workout?.logs||typeof b.workout.start!=='string'||!b.routine?.days||typeof b.routine.days!=='object'||Array.isArray(b.routine.days))throw Error('Invalid Fuel Forward backup');if(!confirm('Replace the records on this device with this backup? Export current records first if needed.'))return;localStorage.setItem(key,JSON.stringify(b.workout));localStorage.setItem(routineKey,JSON.stringify(b.routine));if(b.suggestions){const restored=normalizeSuggestions(b.suggestions);const merged={items:[...new Map([...restored.items,...suggestionSaved.items].map(x=>[x.id,x])).values()]};persistSuggestions(merged)}location.reload()}catch(e){$('restoreStatus').textContent='Could not restore this backup.'}finally{$('restoreInput').value=''}};
$('backup').onclick=()=>download('thrivestride-backup-'+today()+'.json','application/json',JSON.stringify({version:1,workout:state,routine,suggestions:suggestionSaved},null,2));
// A single Back action returns all transient app UI to the dashboard.
// The old native bridge name is kept as an alias for already-installed APKs.
// A horizontal swipe inside an expanded dashboard is equivalent to Back.
// Leave screen-edge system gestures, scrolling, forms and pinch gestures alone.
function setupDashboardSwipe(main,events,hasLayer,collapse){
 let start=null;
 const reset=()=>{start=null};
 main.addEventListener('touchstart',e=>{
  reset();
  if(e.touches.length!==1||!hasLayer()||e.target.closest('dialog,input,textarea,select,button,a,[contenteditable],svg,[data-no-swipe]'))return;
  const t=e.touches[0];
  if(t.clientX<=20||t.clientX>=events.innerWidth-20)return;
  // Horizontally scrolling regions must remain under the user's control.
  for(let el=e.target;el&&el!==main;el=el.parentElement){
   if(el.scrollWidth>el.clientWidth+2&&/auto|scroll/.test(events.getComputedStyle(el).overflowX))return;
  }
  start={id:t.identifier,x:t.clientX,y:t.clientY};
 },{passive:true});
 main.addEventListener('touchmove',e=>{
  if(!start)return;
  if(e.touches.length!==1){reset();return}
  const t=e.touches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;
  if(t.identifier!==start.id||Math.abs(dy)>18&&Math.abs(dy)>Math.abs(dx)){reset();return}
  if(dx<-24&&-dx>Math.abs(dy)*1.6&&e.cancelable)e.preventDefault();
 },{passive:false});
 main.addEventListener('touchend',e=>{
  if(!start)return;
  const t=Array.from(e.changedTouches).find(t=>t.identifier===start.id);
  const dx=t?t.clientX-start.x:0,dy=t?t.clientY-start.y:0;
  reset();
  if(dx<=-70&&-dx>Math.abs(dy)*1.6&&hasLayer()&&collapse()){
   if(e.cancelable)e.preventDefault();
   events.scrollTo?.(0,0);
  }
 },{passive:false});
 main.addEventListener('touchcancel',reset,{passive:true});
}
function setupDashboardNavigation(nav,loc,events,native){
 const marker='fuelForwardDashboardLayer';
 const marked=()=>nav.state?.[marker]===true;
 const settings=$('settings');
 const dialogs=()=>[...document.querySelectorAll('dialog[open]')];
 const openDetails=()=>[...document.querySelectorAll('main details[open]')].filter(d=>!d.closest('dialog')&&!d.closest('[hidden]'));
 const expanded=id=>$(id)?.getAttribute('aria-expanded')==='true';
 function hasLayer(){return dialogs().length>0||workoutExpanded||calendarExpanded||!!timer||!!(selectedMetric&&selectedMetric!=='weightLb')||expanded('fuelExpand')||expanded('waterHistoryOpen')||expanded('coachExpand')||expanded('metricsExpand')||openDetails().length>0}
 function collapse(){
  if(!hasLayer())return false;
  // Close without submitting forms; existing dialog close listeners still run.
  for(const d of dialogs().reverse())d.close();
  for(const d of openDetails())d.open=false;
  if(expanded('fuelExpand'))$('fuelExpand').click();
  if(expanded('waterHistoryOpen'))$('waterHistoryOpen').click();
  if(expanded('coachExpand'))$('coachExpand').click();
  if(expanded('metricsExpand'))$('metricsExpand').click();
  if(selectedMetric&&selectedMetric!=='weightLb'){selectedMetric='weightLb';updateMetricSelection();renderMetricPanel()}
  if(timer)closeTimer();
  if(workoutExpanded||calendarExpanded){workoutExpanded=false;calendarExpanded=false;selected=todayIndex();render()}
  // Also collapse hidden nested details, so the next expansion opens cleanly.
  for(const d of document.querySelectorAll('main details[open]'))if(!d.closest('dialog'))d.open=false;
  if(historyDate!==null){historyDate=null;renderFoodHistory(activeFoodDate())}
  return true;
 }
 $('settingsOpen').onclick=()=>{if(!settings.open){for(const d of settings.querySelectorAll('details[open]'))d.open=false;settings.showModal();settings.scrollTop=0}};
 $('settingsClose').onclick=()=>settings.close();
 setupDashboardSwipe(document.querySelector('main'),events,()=>hasLayer()&&!dialogs().length,collapse);
 // Native Back is dispatched by the APK. Browser Back uses a single history entry
 // for all transient UI, rather than one entry per nested menu.
 if(!native){
  let returning=false;
  function sync(){
   if(returning)return;
   if(hasLayer()&&!marked())nav.pushState({...nav.state,[marker]:true},'',loc.href);
   else if(!hasLayer()&&marked()){returning=true;nav.back()}
  }
  events.addEventListener('popstate',()=>{
   if(returning){returning=false;sync();return}
   if(!marked()){collapse();return}
   // Forward into a historical overlay should not resurrect stale UI.
   if(!hasLayer()){returning=true;nav.back()}
  });
  const observer=new MutationObserver(sync);
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','hidden','aria-expanded']});
  document.addEventListener('toggle',sync,true);
  // Register immediately after a user interaction, including dynamic dialogs.
  document.addEventListener('click',()=>queueMicrotask(sync),true);
  sync();
 }
 return collapse;
}
// A manual update can replace this document. Restore only that check's Settings view.
function updateVersion(doc){
 const label=doc.getElementById('settingsVersion')?.textContent.match(/\b\d+\.\d+\.\d+\b/)?.[0];
 const script=doc.querySelector('script[src^="app.js?"]')?.getAttribute('src');
 return label&&script&&new URL(script,location.href).searchParams.get('v')===label?label:null;
}
function versionDelta(a,b){
 const parts=b.split('.').map(Number);
 for(const [i,n] of a.split('.').entries())if(+n!==parts[i])return +n-parts[i];
 return 0;
}
function setupUpdateCheck(){
 const settings=$('settings'),button=$('checkUpdate'),note=$('updateStatus');
 const key='ff.settingsUpdate:'+new URL('./',location.href).pathname;
 const current=updateVersion(document);
 let timer,pending;
 function clear(){try{sessionStorage.removeItem(key)}catch{}}
 function show(message,ok=false){
  note.classList.toggle('update-success',ok);
  note.textContent=message;
 }
 function finish(message,ok=false){
  clearTimeout(timer);pending=null;clear();button.disabled=false;show(message,ok);
 }
 function upToDate(){
  finish('✓ You’re up to date! Fuel Forward '+current+' is running.',true);
 }
 function remember(){
  if(!settings.open||!pending)return clear();
  const expanded=[...settings.querySelectorAll('details[open]')].map(d=>d.querySelector('summary')?.textContent).filter(Boolean);
  try{sessionStorage.setItem(key,JSON.stringify({...pending,top:settings.scrollTop,expanded}))}catch{}
 }
 let saved;
 try{saved=JSON.parse(sessionStorage.getItem(key))}catch{}
 clear();
 if(saved&&Date.now()>=saved.at&&Date.now()-saved.at<90000&&/^\d+\.\d+\.\d+$/.test(saved.from)&&Array.isArray(saved.expanded)){
  for(const d of settings.querySelectorAll('details[open]'))d.open=false;
  if(!settings.open)settings.showModal();
  if(current&&versionDelta(current,saved.from)>0)finish('🎉 Update complete! You’re running Fuel Forward '+current+'.',true);
  else if(current===saved.from&&!saved.target)upToDate();
  else finish('The new version didn’t load. Please check again.');
  settings.scrollTop=0;
  requestAnimationFrame(()=>{if(settings.open)settings.scrollTop=0});
 }
 settings.addEventListener('close',clear);
 settings.addEventListener('scroll',()=>{if(pending)remember()});
 window.addEventListener('pagehide',()=>{if(pending)remember()});
 button.onclick=async()=>{
  if(pending)return;
  if(!current)return finish('Couldn’t verify this version. Reopen Fuel Forward and try again.');
  const request={at:Date.now(),from:current};
  pending=request;button.disabled=true;show('Checking for updates…');
  remember();
  timer=setTimeout(()=>finish('Couldn’t confirm the update. Please check again.'),15000);
  try{
   if(window.ThriveHealth){window.ThriveHealth.postMessage(JSON.stringify({action:'checkUpdate'}));return}
   if('serviceWorker' in navigator)navigator.serviceWorker.getRegistration().then(reg=>reg?.update()).catch(()=>{});
   const res=await fetch('./index.html?update='+request.at,{cache:'no-store'});
   if(!res.ok)throw Error();
   const target=updateVersion(new DOMParser().parseFromString(await res.text(),'text/html'));
   if(pending!==request)return;
   if(!target)throw Error();
   if(versionDelta(target,current)<=0)return upToDate();
   if(!settings.open)return finish('An update is available. Check again to load it.');
   request.target=target;remember();show('Loading Fuel Forward '+target+'…');location.reload();
  }catch{if(pending===request)finish('Couldn’t check for updates. Check your connection and try again.')}
 };
 return status=>{
  if(!pending)return;
  if(status==='Interface is up to date.')upToDate();
  else finish(String(status||'Couldn’t confirm the update. Please check again.'));
 };
}
const finishNativeUpdate=setupUpdateCheck();
if($('settingsOpen')){
 if(location.hash==='#settings'||location.hash==='#about')history.replaceState(null,'',location.pathname+location.search);
 if(history.state?.fuelForwardSettings){const old={...history.state};delete old.fuelForwardSettings;if(!window.ThriveHealth)old.fuelForwardDashboardLayer=true;history.replaceState(old,'',location.href)}
 window.dismissFuelForwardDashboard=setupDashboardNavigation(history,location,window,!!window.ThriveHealth);
 window.dismissFuelForwardSettings=window.dismissFuelForwardDashboard;
}


if(!window.ThriveHealth&&'serviceWorker'in navigator&&location.protocol.startsWith('http')&&location.hostname!=='appassets.androidplatform.net')navigator.serviceWorker.register('./sw.js').catch(()=>{});
let previousWorkoutDate=today();setInterval(()=>{if(today()!==previousWorkoutDate){previousWorkoutDate=today();closeTimer();workoutExpanded=false;calendarExpanded=false;selected=todayIndex();render()}},15000);

if(!window.ThriveHealth){
 const button=$('installWebHere'),status=$('installWebStatus');
 const ios=/iPad|iPhone|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const standalone=()=>navigator.standalone===true||window.matchMedia('(display-mode: standalone)').matches;
 let promptEvent=null;
 function hint(){status.hidden=false;status.textContent=ios?'In Safari, tap Share, then Add to Home Screen. If you opened a link inside another app, open it in Safari first.':'In your browser menu, choose Install app or Add to Home screen. If necessary, open this page in Chrome.';}
 function refreshInstall(){button.hidden=standalone();if(standalone())status.hidden=true}
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;refreshInstall()});
 window.addEventListener('appinstalled',()=>{promptEvent=null;refreshInstall()});
 button.onclick=async()=>{if(!promptEvent){hint();return}const event=promptEvent;promptEvent=null;try{await event.prompt();const choice=await event.userChoice;if(choice.outcome!=='accepted')hint()}catch(e){hint()}refreshInstall()};
 refreshInstall();
}

 // Optional Google Health sync for the existing browser app. Native Android retains Health Connect.
 function mergeGoogleHealth(days,payload,now,today){
  const changed={steps:0,weight:0,fat:0,additional:0};
  const dateOK=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&s<=today&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
  const get=date=>days[date]||(days[date]={fuel:[],steps:0});
  if(Array.isArray(payload.preferredSteps))for(const row of payload.preferredSteps){
   if(!dateOK(row.date)||!Number.isInteger(row.steps)||row.steps<0||row.steps>200000||!['Samsung Health','Google combined'].includes(row.source))continue;
   const d=get(row.date);
   if(['Manual','Health Connect'].includes(d.stepSource))continue;
   d.steps=row.steps;d.stepSource='Google Health';d.stepsDataOrigin=row.source;d.stepsReadAt=now;changed.steps++;
  }
  if(Array.isArray(payload.rows))for(const row of payload.rows){
   if(!dateOK(row.date))continue;
   for(const [key,min,max,counter] of [['weightLb',1,1500,'weight'],['bodyFatPct',0,100,'fat'],['heightM',0.508,2.54,'additional'],['bmr',1,15000,'additional']]){
    const m=row[key];if(!m||!Number.isFinite(m.value)||m.value<min||m.value>max||!Number.isFinite(m.time)||m.time>now)continue;
    const d=get(row.date),old=d.composition?.[key],legacySource=key==='weightLb'?d.weightSource:key==='bodyFatPct'?d.bodyFatSource:undefined,legacyTime=key==='weightLb'?d.weightTime:key==='bodyFatPct'?d.bodyFatTime:undefined;
    if(old?.source==='Manual'||legacySource==='Manual'||(old&&m.time<old.time)||(Number.isFinite(legacyTime)&&m.time<legacyTime)||(old?.source==='Health Connect'&&m.time===old.time)||(legacySource==='Health Connect'&&m.time===legacyTime))continue;
    d.composition=d.composition||{};d.composition[key]={value:m.value,time:m.time,source:'Google Health'};changed[counter]++;
   }
  }
  return changed;
 }
 
 function startProductionGoogleHealth(){
  const panel=$('googleHealthPanel');
  if(window.ThriveHealth||location.origin!=='https://jkharris27.github.io'||!location.pathname.startsWith('/Nutrition-App/'))return;
  panel.hidden=false;
  const service='https://fuel-forward-health-test.harrisj1122.workers.dev',sessionKey='fuel-forward-google-health-session-v1',verifierKey='fuel-forward-google-health-verifier-v1';
  let token='',busy=false,disabled=false;
  const read=k=>{try{return localStorage.getItem(k)||''}catch{return ''}};
  const write=(k,v)=>{try{if(v)localStorage.setItem(k,v);else localStorage.removeItem(k);return true}catch{return false}};
  const status=s=>{$('googleStatus').textContent=s};
  function controls(on){$('googleConnect').hidden=on;$('googleRefresh').hidden=$('googleDisconnect').hidden=!on}
  const setSession=value=>{token=value;write(sessionKey,value);controls(!!value)};
  const b64=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
  const fetchAPI=(path,body,auth)=>fetch(service+path,{method:'POST',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(60000)});
  async function sync(){
   if(busy||disabled||!token||document.hidden)return;
   busy=true;
   try{
    const res=await fetchAPI('/web/sync',{start:iso(add(parse(today()),-29)),end:iso(add(parse(today()),1))},token);
    if(res.status===401){setSession('');status('Reconnect Google Health to renew your session. Saved readings are retained.');return}
    if(!res.ok)throw Error('sync');
    const refreshed=res.headers.get('X-Fuel-Session');if(refreshed)setSession(refreshed);
    const payload=await res.json(),changed=mergeGoogleHealth(routine.days,payload,Date.now(),today());
    const current=foodDay(today());if(current.stepSource==='Google Health'&&Number.isFinite(current.steps))rememberAdaptiveSteps(today(),current.steps,Date.now());
    if(changed.steps||changed.weight||changed.fat||changed.additional){routineSave();renderRoutine()}
    const d=routine.days[today()],source=d?.stepSource==='Google Health'?d.stepsDataOrigin:d?.stepSource||'not available';
    status('Synced '+new Date().toLocaleTimeString()+'. Steps: '+source+'. '+(payload.preferredSteps===null?'Step source unavailable; saved counts kept. ':'')+(payload.missing?.length?'Unavailable: '+payload.missing.join(', ')+'.':''));
    return true
   }catch{status('Google Health sync unavailable. Saved records are unchanged.')}
   finally{busy=false}
  }
  $('googleConnect').onclick=async()=>{
   if(busy)return;
   busy=true;disabled=false;
   try{
    const verifier=b64(crypto.getRandomValues(new Uint8Array(48)));
    if(!write(verifierKey,verifier))throw Error('storage');
    const challenge=b64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
    const form=document.createElement('form');form.method='POST';form.action=service+'/web/connect';
    const field=document.createElement('input');field.type='hidden';field.name='challenge';field.value=challenge;form.append(field);document.body.append(form);form.submit();
   }catch{busy=false;status('Unable to start sign-in. Open Fuel Forward in your regular browser with storage enabled.')}
  };
  $('googleRefresh').onclick=sync;
  $('googleDisconnect').onclick=async()=>{
   if(busy)return;
   busy=true;disabled=true;const previous=token;setSession('');write(verifierKey,'');
   try{const res=await fetchAPI('/web/disconnect',{},previous);status(res.ok?'Disconnected. Saved readings are retained.':'Disconnected locally. Review Google account permissions to confirm removal.')}
   catch{status('Disconnected locally. Review Google account permissions to confirm removal.')}finally{busy=false}
  };
  async function initialize(){
   const hash=location.hash.slice(1),grant=hash.startsWith('googleHealthGrant=')?hash.slice('googleHealthGrant='.length):'';
   const pending=read(verifierKey);
   token=read(sessionKey);controls(!!token);
   if(grant){
    history.replaceState(null,'',location.pathname+location.search);write(verifierKey,'');busy=true;
    try{
     if(!pending)throw Error('browser');
     const res=await fetchAPI('/web/redeem',{grant,verifier:pending});
     if(!res.ok)throw Error('redeem');
     const data=await res.json();if(typeof data.session!=='string'||!data.session)throw Error('session');
     setSession(data.session);status('Google Health connected. Syncing…');
    }catch{status('Could not complete sign-in. Connect again in the same browser. Existing records are unchanged.');return}
    finally{busy=false}
   }else if(pending&&hash){
    write(verifierKey,'');history.replaceState(null,'',location.pathname+location.search);
    status('Google sign-in was not completed. Try connecting again.');return;
   }
   if(token)sync();else status('Connect Google Health to sync automatically. Access currently requires an approved Google test account.');
  }
  document.addEventListener('visibilitychange',()=>{if(token&&!document.hidden)sync()});
  setInterval(()=>{if(token)sync()},300000);
  initialize();
 }
 startProductionGoogleHealth();


// Optional encrypted shared records. Local records remain the source while offline.
(()=>{
 const endpoint='https://fuel-forward-record-sync.harrisj1122.workers.dev/v1/vault';
 const configKey=routineKey+'-shared-vault-config-v1', baseKey=routineKey+'-shared-vault-base-v1', recoveryKey=routineKey+'-shared-vault-recovery-v1';
 const enc=new TextEncoder(), dec=new TextDecoder();
 const native=!!window.ThriveHealth, sharedIdentityKey='fuel-forward-temporary-test-identity-v1', disabledKey=configKey+'-disabled';
 const codeValid=code=>typeof code==='string'&&/^[a-f0-9]{64}$/.test(code);
 const pending=new Map();
 if(native){
  nativeCatalogCall=nativeCall;
  const prior=window.ThriveHealth.onmessage;
  window.ThriveHealth.onmessage=e=>{let msg;try{msg=JSON.parse(e.data)}catch{}if(msg?.type==='foodScanResult'&&msg.id===987654321){startPair(msg.barcodes?.[0]||'');return}if(msg?.type==='testVaultResponse'){const entry=pending.get(msg.id);if(entry){pending.delete(msg.id);clearTimeout(entry.timer);entry.resolve(msg)}return}if(typeof prior==='function')prior.call(window.ThriveHealth,e)};
 }
 function nativeCall(action,fields={}){
  return new Promise((resolve,reject)=>{const id=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');const timer=setTimeout(()=>{pending.delete(id);reject(Error('Install the latest Android APK or retry'))},35000);pending.set(id,{resolve,timer});try{window.ThriveHealth.postMessage(JSON.stringify({action,id,...fields}))}catch(e){clearTimeout(timer);pending.delete(id);reject(e)}});
 }
 function nativeNotify(action,fields={}){try{window.ThriveHealth.postMessage(JSON.stringify({action,...fields}))}catch{}}
 function rememberIdentity(code){if(native)nativeNotify('testVaultRemember',{code});else{const existing=localStorage.getItem(sharedIdentityKey);if(!existing||existing===code)localStorage.setItem(sharedIdentityKey,code)}}
 function forgetIdentity(code){if(native)nativeNotify('testVaultForget');else if(localStorage.getItem(sharedIdentityKey)===code)localStorage.removeItem(sharedIdentityKey)}
 const webLink=code=>'https://jkharris27.github.io/Nutrition-App/#ff-sync='+code;
 const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
 const b64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')};
 const unb64=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
 const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
 const clone=x=>JSON.parse(JSON.stringify(x));
 const deviceFields=['notified','activeFood','fuelAlerts','fuelSnooze','lastScanDiagnostics'];
 function snapshot(){const data=clone(routine);for(const field of deviceFields)delete data[field];return {workout:clone(state),routine:data}}
 function valid(x){return x&&x.workout&&typeof x.workout.start==='string'&&x.workout.logs&&x.routine&&x.routine.days&&typeof x.routine.days==='object'&&!Array.isArray(x.routine.days)}
 // Merge records conservatively; concurrent edits of the same atomic field stop sync.
const canonical=x=>Array.isArray(x)?x.map(canonical):x!==null&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const own=(x,k)=>object(x)&&Object.hasOwn(x,k)?x[k]:undefined;
const unsafe=new Set(['__proto__','constructor','prototype']);
function mergeRecords(base,local,remote){
 const conflicts=[];
 function walk(b,l,r,path){
  if(equal(l,r))return l;
  if(b!==undefined&&equal(l,b))return r;
  if(b!==undefined&&equal(r,b))return l;
  if(b===undefined&&l===undefined)return r;
  if(b===undefined&&r===undefined)return l;
  if(object(l)&&object(r)&&(b===undefined||object(b))){
   const out=Object.create(null);
   for(const k of new Set([...Object.keys(b||{}),...Object.keys(l),...Object.keys(r)])){
    if(unsafe.has(k)){conflicts.push(path+'.'+k);continue}
    const v=walk(own(b,k),own(l,k),own(r,k),path+'.'+k);if(v!==undefined)out[k]=v;
   }
   return out;
  }
  // At first pairing, retain a populated collection over an empty default.
  if(b===undefined&&Array.isArray(l)&&Array.isArray(r)){
   if(!l.length)return r;if(!r.length)return l;
  }
  conflicts.push(path);return l;
 }
 return {value:walk(base,local,remote,'records'),conflicts};
}

 const pane=document.createElement('details');pane.innerHTML='<summary>Device Sync</summary><p class="muted">Sync your own records securely across devices. Start on the device with your existing history.</p><button type="button" id="vaultCreate" class="wide">Enable Device Sync</button><button type="button" id="vaultOtherWeb" class="wide" hidden>Connect web on this device</button><details id="vaultConnectOther"><summary>Connect another device</summary><p class="muted">Keep your private link to yourself.</p><button type="button" id="vaultCopyLink" class="wide" hidden>Copy private connection link</button><label>Private connection link<input id="vaultPairCode" type="password" autocomplete="off" spellcheck="false" autocapitalize="none"></label><button type="button" id="vaultJoin" class="wide">Connect from link</button></details><button type="button" id="vaultSyncNow" class="wide">Sync now</button><button type="button" id="vaultStop" class="wide">Disconnect this installation</button><button type="button" id="vaultRecovery" class="wide" hidden>Download pre-sync recovery backup</button><p id="vaultStatus" class="muted" role="status"></p><button type="button" id="vaultConflictLocal" class="wide" hidden>Keep this installation’s conflicting fields</button><button type="button" id="vaultConflictRemote" class="wide" hidden>Keep shared conflicting fields</button>';
 const anchor=$('settingsBackupGroup');if(!anchor)return;const health=$('scaleSettings')?.parentElement;if(!health)return;health.after(pane);anchor.append($('vaultRecovery'));
 let config=read(configKey),busy=false,conflict=null,discovering=false;
 const initialKey=recoveryKey+'-initial';
 const status=s=>$('vaultStatus').textContent=s;
 const controls=()=>{$('vaultOtherWeb').hidden=!native||!config||!!config.create;$('vaultCopyLink').hidden=!config||!!config.create;$('vaultSyncNow').disabled=!config||busy;$('vaultStop').disabled=!config||busy;$('vaultCreate').hidden=!!config;$('vaultCreate').disabled=!!config||busy;$('vaultSyncNow').hidden=$('vaultStop').hidden=!config;$('vaultJoin').disabled=!!config||busy;$('vaultConflictLocal').hidden=$('vaultConflictRemote').hidden=!conflict;$('vaultRecovery').hidden=!read(initialKey)};
 const digest=s=>crypto.subtle.digest('SHA-256',enc.encode(s));
 async function keys(code){return {auth:hex(await digest('fuel-forward-auth-v1:'+code)),aes:await crypto.subtle.importKey('raw',await digest('fuel-forward-encrypt-v1:'+code),'AES-GCM',false,['encrypt','decrypt'])}}
 async function seal(data,aes,revision){const iv=crypto.getRandomValues(new Uint8Array(12));const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('fuel-forward-records-v1:'+revision)},aes,enc.encode(JSON.stringify(data)));return b64(iv)+'.'+b64(new Uint8Array(cipher))}
 async function open(data,aes,revision){const [iv,cipher]=data.split('.');return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(iv),additionalData:enc.encode('fuel-forward-records-v1:'+revision)},aes,unb64(cipher))))}
 async function api(method,auth,body){if(native){const r=await nativeCall('testVaultRequest',{method,auth,body:body?JSON.stringify(body):''});return new Response(r.body||'{}',{status:r.status})}return fetch(endpoint,{method,mode:'cors',credentials:'omit',cache:'no-store',headers:{Authorization:'Bearer '+auth,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(20000)})}
 // Separate from device and partner sync. Only a paired publisher can send
 // named product facts to the automatic publication queue.
 const publisherKey=routineKey+'-catalog-publisher-v1';
 isCatalogPublisher=()=>!!read(publisherKey)?.secret;
 sendCatalogRename=async(item,to)=>{
  const cfg=read(publisherKey);
  if(!cfg?.secret)throw Error('publisher');
  const {type,name:from,nameVersion:version=0}=item,time=Date.now();
  const key=await crypto.subtle.importKey('raw',enc.encode(cfg.secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const proof=hex(await crypto.subtle.sign('HMAC',key,enc.encode(JSON.stringify(['rename-v1',type,from,to,version,time]))));
  const response=await catalogRequest({action:'rename',type,from,to,version,time,proof});
  const data=await response.json();
  if(!response.ok||data.status!=='renamed'||data.item?.name!==to||data.item.type!==type)throw Error(data.error||'failed');
  renameQueuedProduct(favoriteKey(type,from),data.item);
  return data.item;
 };
 renameQueuedProduct=(old,food)=>{
  const cfg=read(publisherKey);
  if(!cfg?.queue?.some(x=>favoriteKey(x.type,x.name)===old))return;
  for(const entry of cfg.queue)if(favoriteKey(entry.type,entry.name)===old)entry.name=food.name;
  write(publisherKey,cfg);paintPublisher();
 };

 const publisherPanel=document.createElement('details');
 publisherPanel.innerHTML='<summary>Catalog publishing</summary><p class="muted">For the catalog owner only. Connect to rename foods in the master catalog. Connecting publishes new food names, categories, serving sizes and nutrition from this device to everyone. Photos, notes, portions eaten and log times stay private.</p><input aria-label="Publisher code" type="password" placeholder="One-time code" autocomplete="off" spellcheck="false"><button type="button">Connect publisher</button><p role="status"></p>';
 pane.after(publisherPanel);
 const pin=publisherPanel.querySelector('input'),link=publisherPanel.querySelector('button'),publisherNotice=publisherPanel.querySelector('[role=status]');
 const publisherChannel=async code=>{
  const {auth,aes}=await keys('ff-catalog-publisher-v1:'+code);
  const response=await api('GET',auth);
  if(!response.ok)throw Error('Read failed');
  const {revision,payload}=await response.json();
  const data=payload?await open(payload,aes,revision):null;
  return {data,commit:async value=>{
   const result=await api('PUT',auth,{expected:revision,payload:await seal(value,aes,revision+1)});
   if(!result.ok)throw Error('Write failed');
  }};
 };
 let uploading=false;
 function paintPublisher(){
  const cfg=read(publisherKey);
  pin.hidden=!!cfg;link.textContent=cfg?'Disconnect publisher':'Connect publisher';
  publisherNotice.textContent=cfg?(cfg.queue.length?'Waiting to send '+cfg.queue.length+' foods.':'Connected. New foods publish on the next catalog sync.'):'';
 }
 async function flushPublisher(){
  const cfg=read(publisherKey);
  if(!cfg?.queue?.length||uploading)return;
  uploading=true;
  try{
   const channel=await publisherChannel(cfg.secret);
   if(read(publisherKey)?.secret!==cfg.secret)return;
   const items=new Map();
   for(const food of [...(channel.data?.items||[]),...cfg.queue])if(!retiredSnack(food.type,food.name))items.set(favoriteKey(food.type,food.name),{type:food.type,...catalogFields(food)});
   await channel.commit({items:[...items.values()]});
   const current=read(publisherKey);
   if(current?.secret!==cfg.secret)return;
   const sent=new Set(cfg.queue.map(x=>JSON.stringify(x)));
   current.queue=current.queue.filter(x=>!sent.has(JSON.stringify(x)));
   write(publisherKey,current);paintPublisher();
   if(current.queue.length)setTimeout(flushPublisher,500);
  }catch{publisherNotice.textContent='Offline or busy. Your foods will retry automatically.'}
  finally{uploading=false}
 }
 publishCatalogItem=item=>{
  const cfg=read(publisherKey);
  if(!cfg||!catalogKinds.includes(item.type)||item.name.length>120)return;
  cfg.queue=cfg.queue.filter(x=>favoriteKey(x.type,x.name)!==favoriteKey(item.type,item.name));
  cfg.queue.push({type:item.type,...catalogFields(item)});
  try{write(publisherKey,cfg);paintPublisher();setTimeout(flushPublisher,300)}
  catch{publisherNotice.textContent='Storage full. Food could not be queued.'}
 };
 link.onclick=async()=>{
  if(read(publisherKey)){
   if(confirm('Stop publishing from this device? Unsent foods will stay local.')){localStorage.removeItem(publisherKey);paintPublisher()}
   return;
  }
  const code=pin.value.trim();
  if(!/^[A-Za-z0-9_-]{24}$/.test(code)){publisherNotice.textContent='Enter the private one-time code.';return}
  link.disabled=true;
  try{
   const gate=await publisherChannel(code),invite=gate.data;
   if(invite?.role!=='publisher-invite'||!/^[A-Za-z0-9_-]{43}$/.test(invite.secret))throw Error('Invalid invite');
   // Test local storage before consuming the single-use invitation.
   write(publisherKey+'-test',true);localStorage.removeItem(publisherKey+'-test');
   await gate.commit({role:'claimed'});
   write(publisherKey,{secret:invite.secret,queue:[]});pin.value='';paintPublisher();
   const existing=Object.values(routine.catalogProducts||{}).filter(f=>f?.name&&f.name.length<=120&&catalogKinds.includes(f.type));
   if(existing.length&&confirm('Include existing foods from your master list? This shares their names, categories, servings and nutrition, including personal and partner favorites. Cancel to publish only new foods.')){
    write(publisherKey,{secret:invite.secret,queue:existing.map(f=>({type:f.type,...catalogFields(f)}))});paintPublisher();flushPublisher();
   }
  }catch{publisherNotice.textContent='Could not connect. Check your connection and unused code.'}
  finally{link.disabled=false}
 };
 paintPublisher();window.addEventListener('online',flushPublisher);
 setInterval(flushPublisher,120000);setTimeout(flushPublisher,1000);

 // A pair has a separate capability and key space from personal record sync.
 const pairKey=routineKey+'-partner-v1';
 let pair=read(pairKey),running=false,noticeTimer;
 const token=()=>hex(crypto.getRandomValues(new Uint8Array(16)));
 const partnerPane=document.createElement('details');
 partnerPane.innerHTML=`<summary>Partner Sync</summary>
 <p>Tap to log for yourself; hold to log for both. Meal details are shared; photos and notes stay private. On your watch, hold Fueling to log for both. Open both apps to refresh delivery status.</p>
 <p id="pairMessage" role="status"></p><div id="pairSetup"><p>1. On one phone, show the invitation.</p><button id="pairStart">Show my QR code</button><p>2. On the other phone, scan it.</p><button id="pairScan">Scan partner’s QR code</button>
 <div id="pairCamera" hidden><video id="pairVideo" autoplay muted playsinline style="width:100%;max-height:32vh"></video><button id="pairCancel">Stop camera</button></div>
 <label id="photoLabel">Or choose a QR photo<input id="pairPhoto" type="file" accept="image/*" style="max-width:100%"></label>
 <label>Partner invitation<input autocomplete="off" spellcheck="false" id="pairInput" placeholder="FFP1-…" style="width:100%"></label><button id="pairJoin">Join partner</button></div>
 <div id="pairInvite" hidden><p>Have your partner scan this private code within 15 minutes. Anyone with it can join until paired.</p><div id="pairQr"></div><code id="pairText" style="overflow-wrap:anywhere;user-select:all"></code></div>
 <div id="partnerMissing"></div><button id="pairRefresh">Sync now</button> <button id="pairStop">Disconnect</button>`;
 $('suggestionsSettings').before(partnerPane);
 const notice=document.createElement('div');notice.setAttribute('role','status');notice.hidden=true;
 notice.style.cssText='position:fixed;bottom:12vh;left:50%;transform:translateX(-50%);background:#e1fff4;color:#10352f;padding:12px 16px;border-radius:16px;z-index:200;width:max-content;max-width:88vw;box-shadow:0 3px 18px #0006';
 document.body.append(notice);
 function toast(s){
  if($('snackDialog').open&&$('snackDialog').shareWith)$('extraLogged').textContent=s;
  if($('settings').open&&partnerPane.open)$('pairMessage').textContent=s;
  clearTimeout(noticeTimer);notice.textContent=s;notice.hidden=false;noticeTimer=setTimeout(()=>notice.hidden=true,4700)}
 let publishedPair;
 function pairUI(s){
  // Keep the partner credential inside the phone. The watch only needs a
  // pairing identifier, so a delayed gesture cannot target a new partner.
  const current=pair?.ready?pair.id:'';
  if(native&&current!==publishedPair){
   nativeNotify('watchPartner',{partner:current,secret:current?pair.secret:''});
   publishedPair=current;
  }
  $('pairMessage').textContent=s;
  $('pairSetup').hidden=!!pair;if(!pair?.ready){$('partnerMissing').replaceChildren();delete $('partnerMissing').dataset.entries}
  $('pairRefresh').hidden=$('pairStop').hidden=!pair;
  const show=pair?.host&&!pair.ready&&pair.expires>Date.now()&&pair.created;
  $('pairInvite').hidden=!show;
  const code=show?'FFP1-'+pair.secret:'';
  if($('pairText').textContent!==code){
   $('pairText').textContent=code;
   $('pairQr').replaceChildren();
   if(code)drawInvite(code)
  }
 }
 function drawInvite(code){
  const QR=inviteEncoder(),qr=new QR(0,1);qr.addData(code);qr.make();
  const n=qr.getModuleCount(),canvas=document.createElement('canvas');
  canvas.width=canvas.height=(n+8)*7;canvas.style.cssText='display:block;width:min(100%,245px);margin:10px auto';
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#000';
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(qr.isDark(i,j))ctx.fillRect((j+4)*7,(i+4)*7,7,7);
  $('pairQr').append(canvas)
 }
 function startPair(code){
  if(pair)return;
  stopCamera();
  if(code!==null&&!/^FFP1-[a-f0-9]{32}$/.test(code))return pairUI('Use a Partner Sync invitation, not a personal backup code.');
  const p={host:code===null,id:token(),secret:code===null?token():code.slice(5),expires:Date.now()+900000,out:[],seen:[]};
  write(pairKey,p);pair=p;$('pairInput').value='';pairUI(code===null?'Creating private invitation…':'Code received · Connecting both phones…');syncPair()
 }
 $('pairStart').onclick=()=>startPair(null);
 $('pairJoin').onclick=()=>startPair($('pairInput').value.trim());
 $('pairRefresh').onclick=()=>{pairUI('Syncing…');syncPair()};
 // iOS can read frames from the camera even without BarcodeDetector.
 let readerLoad,camera,cycle=0;
 function reader(){
  if(!readerLoad)readerLoad=new Promise((resolve,reject)=>{
   const script=document.createElement('script');script.src=location.pathname.includes('/web-test/')?'../vendor/jsQR.js':'vendor/jsQR.js';
   script.onload=()=>resolve(window.jsQR);script.onerror=()=>{readerLoad=null;reject(Error('QR reader unavailable'))};
   document.head.append(script)
  });
  return readerLoad
 }
 function stopCamera(){
  cycle++;camera?.getTracks().forEach(t=>t.stop());camera=null;
  $('pairVideo').srcObject=null;$('pairCamera').hidden=true
 }
 function decodeInvite(img,w,h,decode){
  if(!w||!h)return null;
  const canvas=document.createElement('canvas'),scale=Math.min(1,960/Math.max(w,h));
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const hit=decode(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height,{inversionAttempts:'dontInvert'});
  return /^FFP1-[a-f0-9]{32}$/.test(hit?.data)?hit.data:null
 }
 $('pairCancel').onclick=()=>{stopCamera();pairUI('Scan stopped. You can also use a photo or paste the code.')};
 $('photoLabel').hidden=native;
 $('pairPhoto').onchange=async e=>{
  stopCamera();const input=e.target,file=input.files[0];if(!file)return;
  const url=URL.createObjectURL(file);
  try{
   pairUI('Reading invitation…');const img=new Image();img.src=url;await img.decode();
   const code=decodeInvite(img,img.naturalWidth,img.naturalHeight,await reader());
   if(!code)throw Error();startPair(code)
  }catch{pairUI('No partner QR found. Try a closer photo or paste the code.')}
  finally{URL.revokeObjectURL(url);input.value=''}
 };
 partnerPane.addEventListener('toggle',()=>{if(!partnerPane.open)stopCamera()});
 $('settings').addEventListener('close',stopCamera);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&camera)stopCamera()});
 $('pairScan').onclick=async()=>{
  if(native&&!window.partnerCameraAvailable)return pairUI('Install Android 1.8.3 or later to scan here, or paste the invitation.');
  if(native){pairUI('Take a photo of the partner QR.');nativeNotify('scanFoodCamera',{id:987654321,target:'partner'});return}
  stopCamera();const current=cycle;
  pairUI('Allow camera access, then point at your partner’s QR code.');
  try{
   const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
   if(current!==cycle||pair){stream.getTracks().forEach(t=>t.stop());return}
   camera=stream;$('pairCamera').hidden=false;const video=$('pairVideo');
   video.muted=true;video.playsInline=true;video.srcObject=stream;await video.play();
   const decode=await reader();
   function frame(){
    if(current!==cycle)return;
    let code;
    try{code=decodeInvite(video,video.videoWidth,video.videoHeight,decode)}catch{}
    if(code){stopCamera();startPair(code);return}
    setTimeout(frame,260)
   }
   frame()
  }catch{if(current===cycle){stopCamera();pairUI('Camera unavailable. Choose a QR photo below or paste the invitation.')}}
 };
 $('pairStop').onclick=()=>{
  if(!confirm('Disconnect this device? Queued shares will stop. Your own meal log stays.'))return;
  const old=pair;pair=null;localStorage.removeItem(pairKey);pairUI('Disconnected on this device.');
  if(old?.ready)exchange(old,true).catch(()=>pairUI('Disconnected locally. Your partner may need to disconnect too.'))
 };
 function isMain(type){return type==='fuel'||type==='lean'}
 function sameMeal(a,b){return isMain(a.type)&&a.type===b.type&&Math.abs(a.time-b.time)<600000}
 function foodFields(x){
  const result={};
  for(const field of ['name','serving'])if(typeof x[field]==='string')result[field]=x[field].slice(0,200);
  for(const key of ['quantity','calories','grams','fiber','sugar','protein','fat','sugarAlcohol']){
   for(const field of [key,key+'UpperBound'])if(x[field]===null||Number.isFinite(x[field]))result[field]=x[field]
  }
  if(x.estimated===true)result.estimated=true;
  return result
 }
 function foodLabel(x){return productName(x.name)||({fuel:'Fueling',lean:'Lean & Green',condiment:'Condiment',snack:'Snack'})[x.type]||'Food'}
 function findShared(id){
  for(const d of Object.values(routine.days)){
   for(const list of [d.fuel,d.snacks,d.condiments]){
    const item=list?.find(x=>x?.sharedId===id);
    if(item)return {list,item}
   }
  }
 }
 function enqueue(p,event){
  p.out.push(event);
  try{write(pairKey,p)}catch{p.out.pop();alert('Unable to save the sync request. Check device storage.');return false}
  return true
 }
 function requestRemoval(item,list,dlg){
  const p=pair;
  const remove=both=>{
   const index=list.indexOf(item);
   if(index<0){dlg.close();return}
   if(both){
    if(!p?.ready||pair!==p)return alert('Partner disconnected. No changes made.');
    if(!enqueue(p,{id:token(),by:p.id,type:'remove',target:item.sharedId,time:Date.now()}))return
   }
   list.splice(index,1);routineSave();dlg.close();renderRoutine();
   if(both){toast('Removed here · Partner deletion queued');syncPair()}
   else if(item.sharedId){if(p){p.ignored=[...(p.ignored||[]),item.sharedId].slice(-300);write(pairKey,p)}toast('Removed from your log only')}
  };
  if(!item.sharedId){if(confirm('Delete this food entry?'))remove(false);return}
  const panel=document.createElement('dialog');
  panel.innerHTML='<h2>Delete synced food?</h2><p></p><button class="wide">Delete just for me</button><button class="wide">Delete for both</button><button class="wide">Cancel</button>';
  const [mine,both,cancel]=panel.querySelectorAll('button');
  const linked=p?.ready&&(p.seen.includes(item.sharedId)||p.out.some(x=>x.id===item.sharedId));
  both.disabled=!linked;
  panel.querySelector('p').textContent=foodLabel(item)+' · '+originalLabel(item)+(linked?' — Deleting for both also removes your partner’s copy when they sync.':' — This entry is not linked to the current partner.');
  for(const button of [mine,both,cancel])button.style.marginTop='8px';
  mine.onclick=()=>{panel.close();remove(false)};
  both.onclick=()=>{panel.close();remove(true)};
  cancel.onclick=()=>panel.close();panel.onclose=()=>panel.remove();document.body.append(panel);panel.showModal()
 }
 function queueFood(item,type){
  const p=pair;if(!p?.ready)return false;
  const id=token();
  if(!enqueue(p,{id,by:p.id,type,time:item.time,...foodFields(item)}))return false;
  item.sharedId=id;item.sharedDirection='outgoing';item.sharePending=true;
  routineSave();renderRoutine();toast('✓ '+foodLabel(item)+' logged here · Waiting to sync');syncPair();
  if(item.name&&['snack','condiment'].includes(type)){
   // A public lookup sends no meal or partner details, and never delays syncing.
   readMasterCatalog().then(foods=>{
    if(foods.has(favoriteKey(type,item.name)))toast(productName(item.name)+' · Already in the master catalog');
   }).catch(()=>{});
  }
  return true
 }
 function watchProgress(item,stage){
  if(item.quickId&&item.type==='fuel')nativeNotify('watchShareState',{event:item.quickId,stage});
 }
 function importWatch(events){
  let send=false;
  for(const e of events){
   if(e.type!=='fuel'||!e.partner)continue;
   const meal=foodDay(e.day).fuel.find(x=>x.quickId===e.id);
   if(!meal||meal.sharedId)continue;
   if(!pair?.ready||pair.id!==e.partner){
    watchProgress(meal,'changed');
    toast('Partner changed. Check your saved fueling.');
    continue
   }
   // The phone worker and WebView use the same ID on retries and handoff.
   const id=e.id.replaceAll('-','');
   if(!pair.out.some(x=>x.id===id)&&!pair.seen.includes(id)){
    if(!enqueue(pair,{id,by:pair.id,type:'fuel',time:e.time}))return false;
   }
   meal.sharedId=id;meal.sharedDirection='outgoing';
   if(pair.seen.includes(id))meal.awaitingPartner=true;else meal.sharePending=true;
   send=true
  }
  write(routineKey,routine);
  if(send)syncPair();
  return true
 }
 partnerFood={requestRemoval,queueFood,importWatch,active:()=>pair?.ready?pair.id:null};
 function destinationFor(meal){
  const zone=phoneZone(),localDate=zoneParts(meal.time,zone).date;
  const d=foodDay(localDate===today()?activeFoodDate():localDate);
  const list=isMain(meal.type)?d.fuel:meal.type==='snack'?d.snacks:d.condiments;
  return {zone,localDate,list}
 }
 // Keep incoming named foods in this user's own favorites; do not favorite generic fuelings.
 function favoriteIncomingFood(meal){
  if(!['snack','condiment','lean','fuel'].includes(meal.type)||typeof meal.name!=='string'||!meal.name.trim())return false;
  const key=foodKey(meal.name);
  if(isMain(meal.type)&&/^(?:fuel(?:ing)?|lean (?:&|and) green|meal)(?:\s*#?\d+)?$/.test(key))return false;
  if(retiredSnack(meal.type,meal.name)||routine.removedFavorites?.includes(favoriteKey(meal.type,meal.name)))return false;
  const list=scanCatalog(meal.type);
  if(list.some(food=>foodKey(food.name)===key))return false;
  list.push(catalogFields(meal));return true;
 }
 function addIncoming(meal,manual=false){
  if(findShared(meal.id))return true;
  const {zone,localDate,list}=destinationFor(meal);
  const nearby=list.find(x=>sameMeal(x,meal));
  if(nearby&&!manual)return false;
  if(nearby&&!nearby.sharedId&&confirm('Link your existing '+foodLabel(nearby)+' at '+originalLabel(nearby)+' to this shared entry? Cancel to keep it separate.')){
   nearby.sharedId=meal.id;nearby.sharedDirection='incoming';favoriteIncomingFood(meal);return true
  }
  if(nearby&&!confirm('A similar entry is already logged. Add another?'))return false;
  list.push({...foodFields(meal),time:meal.time,...(isMain(meal.type)?{type:meal.type}:{}),zone,localDate,sharedId:meal.id,sharedDirection:'incoming'});
  list.sort((a,b)=>a.time-b.time);favoriteIncomingFood(meal);return true
 }
 function showMissing(p,room){
  const box=$('partnerMissing');
  const missing=room.meals.filter(meal=>meal.by!==p.id&&!findShared(meal.id)&&p.seen.includes(meal.id)&&!p.ignored?.includes(meal.id));
  const signature=missing.map(meal=>meal.id).join(',');
  if(box.dataset.entries===signature)return;
  box.dataset.entries=signature;box.replaceChildren();
  for(const meal of missing.reverse()){
   const row=document.createElement('div'),label=document.createElement('p'),add=document.createElement('button'),hide=document.createElement('button');
   label.textContent=foodLabel(meal)+' · '+new Date(meal.time).toLocaleString()+' · Missing from your log';
   add.textContent='Add to my log';hide.textContent='Dismiss';
   add.onclick=()=>{
    if(p!==pair||!p.ready||!addIncoming(meal,true))return;
    routineSave();renderRoutine();row.remove();toast('✓ Partner entry synced');syncPair()
   };
   hide.onclick=()=>{p.ignored=[...(p.ignored||[]),meal.id].slice(-300);write(pairKey,p);row.remove()};
   row.append(label,add,hide);box.append(row)
  }
 }
 async function exchange(p,stop=false){
  const {auth,aes}=await keys('meal-pair-v1:'+p.secret);
  const res=await api('GET',auth);if(!res.ok)throw Error();
  const {revision,payload}=await res.json();
  if(!stop&&p!==pair)return;
  let room=payload?await open(payload,aes,revision):null;
  if(!room&&(!p.host||p.created)){p.ready=false;write(pairKey,p);return pairUI('Invitation not found. Disconnect and try a fresh code.')}
  if(!room)room={host:p.id,expires:p.expires,meals:[]};
  if(room.closed||(!room.guest&&Date.now()>room.expires)||p.host&&room.host!==p.id||!p.host&&room.guest&&room.guest!==p.id){
   if(!stop&&p===pair){p.ready=false;p.created=false;write(pairKey,p);pairUI('Invitation expired, closed or already used. Disconnect to start again.')}return
  }
  const joining=!p.host&&!room.guest;
  if(joining)room.guest=p.id;
  const batch=p.out.slice(),now=Date.now();
  const aliases=new Map(),deletions=batch.filter(x=>x.type==='remove');
  if(stop)room={closed:true};
  else{
   room.removed=(room.removed||[]).filter(x=>x.time>now-30*86400000);
   for(const op of deletions)if(!room.removed.some(x=>x.target===op.target))room.removed.push(op);
   const removed=new Set(room.removed.map(x=>x.target));
   room.meals=room.meals.filter(x=>x.time>now-30*86400000&&!removed.has(x.id));
   for(const event of batch){
    if(event.type==='remove'||removed.has(event.id))continue;
    const existing=room.meals.find(x=>x.id===event.id||sameMeal(x,event));
    if(existing)aliases.set(event.id,existing.id);else room.meals.push(event)
   }
   room.meals=room.meals.slice(-300)
  }
  let acknowledge=false;
  if(!stop)for(const meal of room.meals){
   if(meal.by!==p.id&&!meal.received&&findShared(meal.id)){meal.received=true;acknowledge=true}
  }
  if(stop||!payload||joining||batch.length||acknowledge){
   const encrypted=await seal(room,aes,revision+1);
   if(!stop&&pair!==p)return;
   const put=await api('PUT',auth,{expected:revision,payload:encrypted});
   if(!put.ok)throw Error()
  }
  if(stop||p!==pair)return;
  const wasReady=p.ready;p.created=true;p.ready=!!room.guest;
  let changed=false,received='',deleted=false;
  for(const x of batch){
   if(x.type==='remove')continue;
   const entry=findShared(x.id)?.item;
   if(entry){entry.sharedId=aliases.get(x.id)||x.id;delete entry.sharePending;entry.awaitingPartner=true;watchProgress(entry,'sent');changed=true}
  }
  for(const op of room.removed||[]){
   if(p.seen.includes(op.id))continue;
   const hit=findShared(op.target);
   if(hit){hit.list.splice(hit.list.indexOf(hit.item),1);deleted=true;changed=true}
   p.seen.push(op.id)
  }
  for(const meal of room.meals){
   if(p.seen.includes(meal.id)||!['lean','fuel','snack','condiment'].includes(meal.type)||!Number.isSafeInteger(meal.time)||meal.time>Date.now()+300000)continue;
   if(meal.by!==p.id&&!findShared(meal.id)){
    if(addIncoming(meal)){changed=true;received=foodLabel(meal)}
    else toast('Similar meal found · Check Settings → Partner Sync')
   }
   p.seen.push(meal.id)
  }
  // Recover direction for existing entries from the authenticated partner room.
  // Keep it on the local entry so edits, backups and expired room records retain it.
  for(const meal of room.meals){
   const mine=findShared(meal.id)?.item;
   if(!mine)continue;
   const direction=meal.by===p.id?'outgoing':'incoming';
   if(mine.sharedDirection!==direction){mine.sharedDirection=direction;changed=true}
   if(mine.awaitingPartner&&(meal.received||direction==='incoming')){delete mine.awaitingPartner;watchProgress(mine,'both');changed=true;if(direction==='outgoing')toast('✓ '+foodLabel(mine)+' synced on both phones')}
  }
  if(changed){routineSave();renderRoutine()}
  showMissing(p,room);
  if(received)toast('✓ '+received+' logged from partner');
  else if(deleted)toast('✓ Partner removed a synced entry');
  p.seen=p.seen.slice(-1200);p.out=p.out.filter(x=>!batch.includes(x));write(pairKey,p);
  pairUI(!p.ready?'Waiting for your partner to scan…':p.out.length?'Paired · Sending…':'✓ Connected · Last sync '+new Date().toLocaleTimeString());
  if(p.ready&&!wasReady)toast('✓ Connected! Hold a food button to share.');
  if(batch.length&&!p.out.length)toast(deletions.length?'✓ Removal sent to partner':'✓ '+foodLabel(batch.at(-1))+' logged · Sent to partner')
 }
 async function syncPair(){
  if(!pair||running)return;
  const p=pair;running=true;const initial=p.out.length;
  try{await exchange(p);return pair===p&&p.ready&&!p.out.length}catch{if(p===pair)pairUI(p.out.length?'Saved locally · Waiting to sync':'Waiting for connection · Will retry')}finally{running=false;if(pair===p&&p.out.length>initial)setTimeout(syncPair,100)}
 }
 function shareMeal(type){
  if(!pair?.ready)return toast('Pair in Settings to share meals');
  if(type==='scan')return openFoodScanner(true);
  if(!isMain(type))return openExtra(type,true);
  const d=routineDay();
  if(d.fuel.some(m=>sameMeal(m,{type,time:Date.now()})))return toast('Already logged within 10 minutes');
  const id=token();
  if(!recordMeal(type,null,1,id))return;
  const meal=d.fuel.find(x=>x.sharedId===id);
  delete meal.sharedId;
  if(!queueFood(meal,type)){routineSave();renderRoutine();toast('Logged only on this phone')}
 }
 for(const [id,type] of [['fuelNow','fuel'],['leanNow','lean'],['snackNow','snack'],['condimentNow','condiment'],['openFoodScanner','scan']]){
  const b=$(id);let press=null,skip=false;
  b.style.touchAction='manipulation';b.style.userSelect='none';b.style.webkitTouchCallout='none';b.style.webkitUserSelect='none';
  b.addEventListener('contextmenu',e=>{if(pair?.ready)e.preventDefault()});
  b.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return;
   skip=false;press=pair?.ready?{x:e.clientX,y:e.clientY,t:performance.now()}:null
  });
  b.addEventListener('pointerdown',()=>{const current=press;if(!current)return;setTimeout(()=>{
   if(press===current){b.style.outline='3px solid var(--accent)';toast('Release to share with partner')}
  },550)});
  for(const action of ['pointerup','pointercancel','pointerleave','pointermove'])b.addEventListener(action,()=>{if(action!=='pointermove'||!press)b.style.outline=''});
  b.addEventListener('pointermove',e=>{if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>14){press=null;skip=true}});
  for(const event of ['pointerleave','pointercancel'])b.addEventListener(event,()=>{press=null});
  b.addEventListener('pointerup',()=>{const held=press&&performance.now()-press.t>=550;press=null;if(held){skip=true;notice.hidden=true;shareMeal(type)}});
  b.addEventListener('click',e=>{if(skip&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation()}skip=false},true)
 }
 pairUI(pair?'Connecting…':'Pair once to share individual meals.');
 setInterval(()=>{if(pair?.ready&&!document.hidden)syncPair()},6000);setInterval(()=>{if(pair&&!pair.ready&&!document.hidden&&pair.expires>Date.now())syncPair()},3000);
 addEventListener('online',syncPair);document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncPair()});
 addEventListener('pageshow',()=>{if(pair)syncPair()});
 if(pair)syncPair();
 // Only explicit public submissions leave the device. The public staging
 // feed is untrusted. Status and release information come from GitHub.
 const board=$('suggestionsSettings'),box=document.createElement('section');
 box.innerHTML=`<h3>Community suggestions</h3>
 <button id="boardReload" class="smallButton">Refresh board</button>
 <small id="boardInfo" role="status"></small><div id="boardRows"></div><button type="button" id="boardMore" hidden>Show more suggestions</button>`;
 board.querySelector('summary').after(box);
 $('suggestionSubmit').textContent='Submit';
 const outKey=routineKey+'-public-outbox',votesKey=routineKey+'-public-votes';
 let sending=false,loading=false,reloadAfter=false;
 const hashText=async s=>hex(await digest(s));
 const dayUTC=()=>new Date().toISOString().slice(0,10);
 async function publicList(key,change){
  const auth=await hashText(key);
  for(let i=0;i<4;i++){
   const r=await api('GET',auth);if(!r.ok)throw Error();
   const {payload,revision}=await r.json();
   const items=payload?JSON.parse(dec.decode(unb64(payload.split('.')[1]))):[];
   if(!Array.isArray(items))throw Error();
   if(!change||!change(items))return items;
   const data=b64(enc.encode(JSON.stringify(items).padEnd(36,' ')));
   if(data.length>100000)throw Error();
   const put=await api('PUT',auth,{expected:revision,payload:'public.'+data});
   if(put.ok)return items;
   if(put.status!==409)throw Error()
  }
  throw Error()
 }
 function stamp(item,state){
  item.publicState=state;persistSuggestions();renderSuggestions()
 }
 async function flushIdeas(){
  if(sending)return;
  sending=true;
  try{
   for(const entry of read(outKey)||[]){
    const item=suggestionSaved.items.find(x=>x.id===entry.id&&x.text===entry.text);
    if(item){
     await publicList('ff-public-ideas-v1:'+dayUTC(),items=>{
      if(items.some(x=>x?.text===item.text))return false;
      if(items.length>=100)throw Error();
      items.push({text:item.text});return true
     });
     stamp(item,'Published');suggestionStatus('Submitted. Suggestions are checked about every 5 minutes; delivery can take longer.');if(board.open)loadBoard()
    }
    write(outKey,(read(outKey)||[]).filter(x=>x.id!==entry.id))
   }
  }catch{suggestionStatus('Queued · Waiting for connection')}finally{sending=false}
 }
 function submitIdea(item){
  if(item.publicState)return;
  const entries=read(outKey)||[];
  if(!entries.some(x=>x.id===item.id))entries.push({id:item.id,text:item.text});
  try{write(outKey,entries);stamp(item,'Queued');flushIdeas()}catch{suggestionStatus('Could not queue suggestion.')}
 }
 board.addEventListener('click',e=>{
  const item=suggestionSaved.items.find(x=>x.id===e.target.dataset?.publishId);
  if(item)submitIdea(item)
 });
 const saveSubmission=$('suggestionForm').onsubmit;
 $('suggestionForm').onsubmit=e=>{
  const before=suggestionSaved.items.length;
  saveSubmission(e);
  if(suggestionSaved.items.length>before)submitIdea(suggestionSaved.items.at(-1));
 };
 async function getIssues(page){
  const path='https://api.github.com/repos/jkharris27/Nutrition-App/issues?state=all&per_page=50&creator=github-actions%5Bbot%5D&page='+page;
  if(native){
   if(!window.partnerCameraAvailable)throw Error();
   const r=await nativeCall('communityIssues',{page});
   if(r.status!==200)throw Error();return JSON.parse(r.body)
  }
  const r=await fetch(path,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(18000)});
  if(!r.ok)throw Error();return r.json()
 }
 function boardStatus(row){
  const tags=(row.labels||[]).map(l=>(typeof l==='string'?l:l.name).toLowerCase());
  const status=['Declined','Implemented','In development','Planned','Under review'].find(s=>tags.includes(s.toLowerCase()))||(row.state==='closed'?(row.state_reason==='not_planned'?'Declined':row.state_reason==='completed'?'Implemented':'Closed'):'Submitted');
  const version=row.milestone?.title||tags.find(s=>/^v?\d+\.\d+\.\d+$/.test(s));
  return [status,version,row.closed_at?.slice(0,10)].filter(Boolean).join(' · ')
 }
 function showIdea(row,votes){
  const card=document.createElement('article');card.className='suggestion-item';
  const label=document.createElement('small');label.textContent='#'+row.number+' · '+boardStatus(row).replace(/^Submitted/,'Published');
  const body=document.createElement('p');body.className='suggestion-body';body.textContent=row.body.split('<!-- developer-note -->')[0].split('\n').slice(2).map(s=>s.replace(/^    /,'')).join('\n').trim();
  const button=document.createElement('button');button.className='smallButton';
  const key='ff-public-votes-v1:'+Math.floor(row.number/50);
  function paint(items){
   const own=(read(votesKey)||{})[row.number];
   const ids=new Set(items.filter(x=>x?.issue===row.number).map(x=>x.id));
   button.disabled=!!own&&ids.has(own);button.textContent=(button.disabled?'Voted ✓':'↑ Upvote')+' · '+ids.size
  }
  button.textContent='↑ Upvote';
  if(!votes.has(key))votes.set(key,publicList(key));
  votes.get(key).then(paint).catch(()=>{});
  button.onclick=async()=>{
   button.disabled=true;
   try{
    const mine=read(votesKey)||{};const id=mine[row.number]||token();mine[row.number]=id;write(votesKey,mine);
    paint(await publicList(key,items=>{if(items.some(x=>x?.id===id))return false;items.push({issue:row.number,id});return true}))
   }catch{button.disabled=false;button.textContent='Retry vote'}
  };
  card.append(label,body);const note=row.body.split('<!-- developer-note -->')[1]?.trim();if(note){const reply=document.createElement('p');reply.textContent='Developer · '+note;card.append(reply)}card.append(button);$('boardRows').append(card)
 }
 function reviewItems({rows,pending}){
  const open=rows.filter(row=>row.state==='open'&&boardStatus(row).split(' · ')[0]==='Submitted'&&![1,2,3,4].includes(row.number));
  return [...pending,...open.map(row=>{
   if(row.number===1)return 'Optional 2½-hour fueling timer';
   if(row.number===2)return 'Compact phone widget with quick logging';
   return row.title.replace(/^\[Suggestion\]\s*/,'')
  })].map(s=>s.length>60?s.slice(0,57)+'…':s)
 }
 const thanksReplies=['Great idea — we did it!','You got it!','Love it — done!','All set!','Consider it done!','Good call — it’s in!','Thanks for the idea — done!','Nice suggestion — added!','We made it happen!','Ask and you shall receive!'];
 const knownThanks={
  1:{title:'Exact 2½-hour fueling timer'},
  2:{title:'Quick-log phone widgets',reply:'Android is ready! iPhone is still in progress.'},
  3:{title:'A more encouraging start button'},
  4:{title:'One Submit button'},
  5:{title:'Refresh collapses expanded sections'}
 };
 function thanksItems({rows}){
  return rows.filter(row=>boardStatus(row).split(' · ')[0]==='Implemented'&&row.state_reason!=='not_planned')
   .sort((a,b)=>String(b.closed_at||b.updated_at||'').localeCompare(String(a.closed_at||a.updated_at||''))||b.number-a.number)
   .slice(0,4).map(row=>{
    if(knownThanks[row.number])return knownThanks[row.number];
    const title=String(row.title||'').replace(/^\[Suggestion\]\s*/i,'').trim()||'An app improvement';
    return {title:title.length>75?title.slice(0,72)+'…':title}
   })
 }
 // The release feed is maintained by the repository's GitHub Actions bot, not community submissions.
 function releaseHistoryFromIssues(rows){
  for(const row of rows){
   if(row.user?.login!=='github-actions[bot]'||typeof row.body!=='string'||!row.body.startsWith('<!-- ff-release-history-v1 -->\n'))continue;
   try{
    const match=row.body.split('\n')[1]?.match(/^<!-- ff-release-data:(.+) -->$/);
    const items=JSON.parse(match?.[1]||'null');
    if(Array.isArray(items))return items.filter(x=>typeof x?.version==='string'&&/^\d+\.\d+\.\d+$/.test(x.version)&&typeof x.summary==='string'&&x.summary.trim()&&x.summary.length<=180).slice(0,30);
   }catch{}
  }
  return []
 }
 function releaseTopic(line){
  const lower=line.toLowerCase();
  if(/donat|payment qr|support button|sharing qr/.test(lower))return ['donation','Donation button and QR improvements'];
  if(/snack|condiment/.test(lower))return ['snacks','Easier snack and condiment logging'];
  if(/hydration|daily progress meter/.test(lower))return ['meters','More consistent daily progress and water meters'];
  if(/update prompt|update notification|update checker/.test(lower))return ['updates','Fixed repeated update notifications'];
  if(/splash|suggestion acknowledgment|daily update summar/.test(lower))return ['splash','Simpler splash screen and suggestion acknowledgments'];
  const clean=line.replace(/[.!]+$/,'').trim();
  return [clean.toLowerCase(),clean.charAt(0).toUpperCase()+clean.slice(1,90)]
 }
 function recentReleaseItems(history,current){
  if(!Array.isArray(history)||!current)return [];
  const seen=new Set();
  const valid=history.filter(x=>x&&typeof x.version==='string'&&/^\d+\.\d+\.\d+$/.test(x.version)&&typeof x.summary==='string'&&x.summary.trim()&&x.summary.length<=180&&versionDelta(x.version,current)<=0)
   .sort((a,b)=>versionDelta(b.version,a.version)).filter(x=>!seen.has(x.version)&&seen.add(x.version));
  if(!valid.length||valid[0].version!==current)return [];
  const day=valid[0].day;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day||''))return valid.slice(0,3);
  const groups=new Map();
  for(const item of valid.filter(x=>x.day===day)){
   const [key,summary]=releaseTopic(item.summary);
   if(!groups.has(key))groups.set(key,{version:item.version,day,summary})
  }
  return [...groups.values()].slice(0,6)
 }
 function showBoot(){
  const splash=$('startupLogo');if(!splash)return;
  const status=$('startupStatus');
  const key=routineKey+'-review-cache-v2';
  const responseKey=routineKey+'-thanks-response-offset';
  const responseOffset=(Number(read(responseKey))||0)%thanksReplies.length;
  try{write(responseKey,(responseOffset+1)%thanksReplies.length)}catch{}
  let closed=false;
  const dashboard=document.querySelector("main");
  if(dashboard)dashboard.inert=true;
  function dismiss(){closed=true;if(dashboard)dashboard.inert=false;splash.remove()}
  function renderThanks(thanks){
   $('bootThanksList').replaceChildren();
   let replyIndex=0;
   for(const item of thanks){
    const li=document.createElement('li'),question=document.createElement('span'),response=document.createElement('span');
    question.className='boot-question';question.textContent='Q: '+item.title;
    response.className='boot-response';response.textContent=item.reply||thanksReplies[(responseOffset+replyIndex++)%thanksReplies.length];
    li.append(question);li.append(response);$('bootThanksList').append(li)
   }
   $('bootThanks').hidden=!thanks.length
  }
  function finish(items,cached=false,thanks,releaseHistory){
   if(closed)return;
   const current=updateVersion(document),recent=recentReleaseItems(releaseHistory,current);
   // Keep the bundled fallback if the release feed has not caught up with this interface.
   if(recent.length&&recent[0].version===current){
    const list=$('bootRecentUpdates');list.replaceChildren();
    const day=recent[0].day;if(day){const date=new Date(day+'T12:00:00');if(Number.isFinite(date.getTime()))$('bootRecentHeading').textContent='Recently updated · '+date.toLocaleDateString(undefined,{month:'short',day:'numeric'})}
    for(const item of recent){const li=document.createElement('li');li.textContent=item.summary;list.append(li)}
   }
   if(Array.isArray(thanks))renderThanks(thanks);
   const count=items.length;
   status.textContent=(cached?'Last check · ':'')+(count?count+' suggestion'+(count===1?'':'s')+' awaiting review':'No suggestions awaiting review');
   $('bootIdeas').replaceChildren();
   for(const text of items.slice(0,3)){const li=document.createElement('li');li.textContent=text;$('bootIdeas').append(li)}
  }
  $('startupSkip').onclick=dismiss;
  const previous=read(key);
  if(!previous?.items)renderThanks([knownThanks[5],knownThanks[4],knownThanks[3],knownThanks[1]]);
  if(previous?.items)finish(previous.items,true,previous.thanks,previous.releaseHistory);
  async function check(){
   try{
    if(native&&!window.partnerCameraAvailable)await new Promise(resolve=>setTimeout(resolve,500));
    const board=await readBoard();
    if(board.failed){if(!previous?.items){status.textContent='Suggestions unavailable'}return}
    const items=reviewItems(board),thanks=thanksItems(board);
    finish(items,false,thanks,board.releaseHistory);write(key,{items,thanks,releaseHistory:board.releaseHistory})
   }catch{if(!closed&&!previous?.items)status.textContent='Suggestions unavailable'}
  }
  check()
 }
 function isIdea(row){return row.user?.login==='github-actions[bot]'&&/^<!-- ff-idea-[a-f0-9]{64} -->/.test(row.body)}
 showBoot();
 // Show public submissions while the scheduled GitHub publisher catches up.
 // Only GitHub supplies developer statuses. Queue text is rendered as plain text.
 async function pendingIdeas(rows){
  const known=new Set(rows.map(x=>x.body.split('\n')[0])),result=[];
  const days=await Promise.all([0,1].map(back=>publicList('ff-public-ideas-v1:'+new Date(Date.now()-back*86400000).toISOString().slice(0,10)).catch(()=>[])));
  for(const item of days.flat().slice(0,200)){
   if(typeof item?.text!=='string'||item.text.length>4000)continue;
   const text=item.text.trim().normalize('NFC').replace(/\r\n?/g,'\n');
   const key='<!-- ff-idea-'+await hashText(text)+' -->';
   if(!text||known.has(key))continue;
   known.add(key);result.push(text)
  }
  return result
 }
 async function readBoard(){
  const rows=[],releaseHistory=[];
  let failed=false;
  try{
   for(let page=1;page<=10;page++){
    const list=await getIssues(page);
    rows.push(...list.filter(isIdea));
    if(!releaseHistory.length)releaseHistory.push(...releaseHistoryFromIssues(list));
    if(list.length<50)break
   }
  }catch{failed=true}
  const pending=await pendingIdeas(rows);
  if(failed&&!pending.length&&!rows.length)throw Error();
  return {rows,pending,failed,releaseHistory}
 }
 async function loadBoard(){
  if(loading){reloadAfter=true;return}
  loading=true;$('boardInfo').textContent=' Loading…';
  try{
   const {rows,pending,failed,releaseHistory}=await readBoard();
   $('boardRows').replaceChildren();const votes=new Map();
   const active=rows.filter(row=>row.state==='open'&&!/^(Implemented|Declined|Closed)(?: ·|$)/.test(boardStatus(row)));const items=[...pending,...active.sort((a,b)=>Number(boardStatus(b).startsWith('Submitted'))-Number(boardStatus(a).startsWith('Submitted')))];
   let offset=0;
   function more(){
    for(const text of items.slice(offset,offset+4)){
     if(typeof text!=='string'){showIdea(text,votes);continue}
    const card=document.createElement('article'),label=document.createElement('small'),body=document.createElement('p');
    card.className='suggestion-item';label.textContent='Published';body.className='suggestion-body';body.textContent=text;card.append(label,body);$('boardRows').append(card)
   }
    offset+=4;$('boardMore').hidden=offset>=items.length
   }
   $('boardMore').onclick=more;more();
   $('boardInfo').textContent=failed?' Recent posts only':items.length?' '+items.length+' active suggestions':' No active suggestions.'
   if(!failed)write(routineKey+'-review-cache',{items:reviewItems({rows,pending}),thanks:thanksItems({rows}),releaseHistory});return !failed
  }catch{$('boardInfo').textContent=' Board unavailable. Retry later or check for an Android app update.'}finally{loading=false;if(reloadAfter){reloadAfter=false;loadBoard()}}
 }
 board.addEventListener('toggle',()=>{if(board.open)loadBoard()});
 $('boardReload').onclick=loadBoard;
 addEventListener('online',flushIdeas);setInterval(()=>{if(!document.hidden)flushIdeas()},60000);flushIdeas();
 // Refresh connected sources without replacing the page or resetting input.
 async function waitForIdle(isBusy,action){
  for(let n=0;n<80&&isBusy();n++)await new Promise(resolve=>setTimeout(resolve,150));
  if(isBusy())return false;
  return action()
 }
 function nativeRefresh(){
  return new Promise(resolve=>{
   const timer=setTimeout(()=>done({ok:false,message:'Health Connect is still syncing.'}),16000);
   function done(ok){clearTimeout(timer);document.removeEventListener('ff-health-read',handle);resolve(ok)}
   function handle(e){done(e.detail)}
   document.addEventListener('ff-health-read',handle);requestHealth('refresh')
  })
 }
 const refreshButton=$('refreshAll');
 refreshButton.onclick=async()=>{
  if(refreshButton.disabled)return;
  refreshButton.disabled=true;refreshButton.setAttribute('aria-busy','true');
  // Return to the compact dashboard before updating connected sources.
  window.dismissFuelForwardDashboard?.();
  window.scrollTo?.(0,0);
  toast('Refreshing connected data…');
  const tasks=[['Suggestions',async()=>{
   await waitForIdle(()=>sending,flushIdeas);
   return await waitForIdle(()=>loading,loadBoard)&&!(read(outKey)||[]).length
  }]];
  if(native)tasks.push(['Health Connect',nativeRefresh]);
  else if(!$('googleRefresh').hidden&&$('googleRefresh').onclick)tasks.push(['Google Health',()=>$('googleRefresh').onclick()]);
  if(pair)tasks.push(['Partner',()=>waitForIdle(()=>running,syncPair)]);
  const missed=[];let healthMessage='';
  async function check([label,action]){
   let timer;
   try{
    const ok=await Promise.race([action(),new Promise(resolve=>{timer=setTimeout(()=>resolve(false),20000)})]);
    if(label==='Health Connect'&&ok&&typeof ok==='object'){
     if(!ok.ok)healthMessage=ok.message||'Health Connect did not refresh.';
    }else if(!ok)missed.push(label)
   }catch{missed.push(label)}finally{clearTimeout(timer)}
  }
  try{
   if(config)await check(['Records',()=>waitForIdle(()=>busy,()=>sync())]);
   await Promise.all(tasks.map(check));renderRoutine();fuelTick();
   const report=[healthMessage,missed.length?'Still pending or unavailable · '+missed.join(', '):''].filter(Boolean).join(' ');
   toast(report||'✓ Refreshed · '+tasks.map(t=>t[0]).concat(config?['Records']:[]).join(', '))
  }finally{refreshButton.disabled=false;refreshButton.removeAttribute('aria-busy')}
 };
 // QRCode by Kazuhiko Arase (MIT), bundled from qrcode-terminal, modified for local browser use.
 function inviteEncoder(){
 const modules={},factories={};
 function require(name){if(!modules[name]){const m={exports:{}};modules[name]=m;factories[name](m)}return modules[name].exports}
 factories['./QR8bitByte']=function(module){
var QRMode = require('./QRMode');

function QR8bitByte(data) {
	this.mode = QRMode.MODE_8BIT_BYTE;
	this.data = data;
}

QR8bitByte.prototype = {

	getLength : function() {
		return this.data.length;
	},

	write : function(buffer) {
		for (var i = 0; i < this.data.length; i++) {
			// not JIS ...
			buffer.put(this.data.charCodeAt(i), 8);
		}
	}
};

module.exports = QR8bitByte;
 };
 factories['./QRBitBuffer']=function(module){
function QRBitBuffer() {
	this.buffer = [];
	this.length = 0;
}

QRBitBuffer.prototype = {

	get : function(index) {
		var bufIndex = Math.floor(index / 8);
		return ( (this.buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
	},

	put : function(num, length) {
		for (var i = 0; i < length; i++) {
			this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
		}
	},

	getLengthInBits : function() {
		return this.length;
	},

	putBit : function(bit) {

		var bufIndex = Math.floor(this.length / 8);
		if (this.buffer.length <= bufIndex) {
			this.buffer.push(0);
		}

		if (bit) {
			this.buffer[bufIndex] |= (0x80 >>> (this.length % 8) );
		}

		this.length++;
	}
};

module.exports = QRBitBuffer;
 };
 factories['./QRErrorCorrectLevel']=function(module){
module.exports = {
	L : 1,
	M : 0,
	Q : 3,
	H : 2
};

 };
 factories['./QRMaskPattern']=function(module){
module.exports = {
	PATTERN000 : 0,
	PATTERN001 : 1,
	PATTERN010 : 2,
	PATTERN011 : 3,
	PATTERN100 : 4,
	PATTERN101 : 5,
	PATTERN110 : 6,
	PATTERN111 : 7
};
 };
 factories['./QRMath']=function(module){
var QRMath = {

	glog : function(n) {

		if (n < 1) {
			throw new Error("glog(" + n + ")");
		}

		return QRMath.LOG_TABLE[n];
	},

	gexp : function(n) {

		while (n < 0) {
			n += 255;
		}

		while (n >= 256) {
			n -= 255;
		}

		return QRMath.EXP_TABLE[n];
	},

	EXP_TABLE : new Array(256),

	LOG_TABLE : new Array(256)

};

for (var i = 0; i < 8; i++) {
	QRMath.EXP_TABLE[i] = 1 << i;
}
for (var i = 8; i < 256; i++) {
	QRMath.EXP_TABLE[i] = QRMath.EXP_TABLE[i - 4]
		^ QRMath.EXP_TABLE[i - 5]
		^ QRMath.EXP_TABLE[i - 6]
		^ QRMath.EXP_TABLE[i - 8];
}
for (var i = 0; i < 255; i++) {
	QRMath.LOG_TABLE[QRMath.EXP_TABLE[i] ] = i;
}

module.exports = QRMath;
 };
 factories['./QRMode']=function(module){
module.exports = {
    MODE_NUMBER :       1 << 0,
    MODE_ALPHA_NUM :    1 << 1,
    MODE_8BIT_BYTE :    1 << 2,
    MODE_KANJI :        1 << 3
};
 };
 factories['./QRPolynomial']=function(module){
var QRMath = require('./QRMath');

function QRPolynomial(num, shift) {
	if (num.length === undefined) {
		throw new Error(num.length + "/" + shift);
	}

	var offset = 0;

	while (offset < num.length && num[offset] === 0) {
		offset++;
	}

	this.num = new Array(num.length - offset + shift);
	for (var i = 0; i < num.length - offset; i++) {
		this.num[i] = num[i + offset];
	}
}

QRPolynomial.prototype = {

	get : function(index) {
		return this.num[index];
	},

	getLength : function() {
		return this.num.length;
	},

	multiply : function(e) {

		var num = new Array(this.getLength() + e.getLength() - 1);

		for (var i = 0; i < this.getLength(); i++) {
			for (var j = 0; j < e.getLength(); j++) {
				num[i + j] ^= QRMath.gexp(QRMath.glog(this.get(i) ) + QRMath.glog(e.get(j) ) );
			}
		}

		return new QRPolynomial(num, 0);
	},

	mod : function(e) {

		if (this.getLength() - e.getLength() < 0) {
			return this;
		}

		var ratio = QRMath.glog(this.get(0) ) - QRMath.glog(e.get(0) );

		var num = new Array(this.getLength() );

		for (var i = 0; i < this.getLength(); i++) {
			num[i] = this.get(i);
		}

		for (var x = 0; x < e.getLength(); x++) {
			num[x] ^= QRMath.gexp(QRMath.glog(e.get(x) ) + ratio);
		}

		// recursive call
		return new QRPolynomial(num, 0).mod(e);
	}
};

module.exports = QRPolynomial;
 };
 factories['./QRRSBlock']=function(module){
var QRErrorCorrectLevel = require('./QRErrorCorrectLevel');

function QRRSBlock(totalCount, dataCount) {
	this.totalCount = totalCount;
	this.dataCount  = dataCount;
}

QRRSBlock.RS_BLOCK_TABLE = [

	// L
	// M
	// Q
	// H

	// 1
	[1, 26, 19],
	[1, 26, 16],
	[1, 26, 13],
	[1, 26, 9],

	// 2
	[1, 44, 34],
	[1, 44, 28],
	[1, 44, 22],
	[1, 44, 16],

	// 3
	[1, 70, 55],
	[1, 70, 44],
	[2, 35, 17],
	[2, 35, 13],

	// 4
	[1, 100, 80],
	[2, 50, 32],
	[2, 50, 24],
	[4, 25, 9],

	// 5
	[1, 134, 108],
	[2, 67, 43],
	[2, 33, 15, 2, 34, 16],
	[2, 33, 11, 2, 34, 12],

	// 6
	[2, 86, 68],
	[4, 43, 27],
	[4, 43, 19],
	[4, 43, 15],

	// 7
	[2, 98, 78],
	[4, 49, 31],
	[2, 32, 14, 4, 33, 15],
	[4, 39, 13, 1, 40, 14],

	// 8
	[2, 121, 97],
	[2, 60, 38, 2, 61, 39],
	[4, 40, 18, 2, 41, 19],
	[4, 40, 14, 2, 41, 15],

	// 9
	[2, 146, 116],
	[3, 58, 36, 2, 59, 37],
	[4, 36, 16, 4, 37, 17],
	[4, 36, 12, 4, 37, 13],

	// 10
	[2, 86, 68, 2, 87, 69],
	[4, 69, 43, 1, 70, 44],
	[6, 43, 19, 2, 44, 20],
	[6, 43, 15, 2, 44, 16],

	// 11
	[4, 101, 81],
	[1, 80, 50, 4, 81, 51],
	[4, 50, 22, 4, 51, 23],
	[3, 36, 12, 8, 37, 13],

	// 12
	[2, 116, 92, 2, 117, 93],
	[6, 58, 36, 2, 59, 37],
	[4, 46, 20, 6, 47, 21],
	[7, 42, 14, 4, 43, 15],

	// 13
	[4, 133, 107],
	[8, 59, 37, 1, 60, 38],
	[8, 44, 20, 4, 45, 21],
	[12, 33, 11, 4, 34, 12],

	// 14
	[3, 145, 115, 1, 146, 116],
	[4, 64, 40, 5, 65, 41],
	[11, 36, 16, 5, 37, 17],
	[11, 36, 12, 5, 37, 13],

	// 15
	[5, 109, 87, 1, 110, 88],
	[5, 65, 41, 5, 66, 42],
	[5, 54, 24, 7, 55, 25],
	[11, 36, 12],

	// 16
	[5, 122, 98, 1, 123, 99],
	[7, 73, 45, 3, 74, 46],
	[15, 43, 19, 2, 44, 20],
	[3, 45, 15, 13, 46, 16],

	// 17
	[1, 135, 107, 5, 136, 108],
	[10, 74, 46, 1, 75, 47],
	[1, 50, 22, 15, 51, 23],
	[2, 42, 14, 17, 43, 15],

	// 18
	[5, 150, 120, 1, 151, 121],
	[9, 69, 43, 4, 70, 44],
	[17, 50, 22, 1, 51, 23],
	[2, 42, 14, 19, 43, 15],

	// 19
	[3, 141, 113, 4, 142, 114],
	[3, 70, 44, 11, 71, 45],
	[17, 47, 21, 4, 48, 22],
	[9, 39, 13, 16, 40, 14],

	// 20
	[3, 135, 107, 5, 136, 108],
	[3, 67, 41, 13, 68, 42],
	[15, 54, 24, 5, 55, 25],
	[15, 43, 15, 10, 44, 16],

	// 21
	[4, 144, 116, 4, 145, 117],
	[17, 68, 42],
	[17, 50, 22, 6, 51, 23],
	[19, 46, 16, 6, 47, 17],

	// 22
	[2, 139, 111, 7, 140, 112],
	[17, 74, 46],
	[7, 54, 24, 16, 55, 25],
	[34, 37, 13],

	// 23
	[4, 151, 121, 5, 152, 122],
	[4, 75, 47, 14, 76, 48],
	[11, 54, 24, 14, 55, 25],
	[16, 45, 15, 14, 46, 16],

	// 24
	[6, 147, 117, 4, 148, 118],
	[6, 73, 45, 14, 74, 46],
	[11, 54, 24, 16, 55, 25],
	[30, 46, 16, 2, 47, 17],

	// 25
	[8, 132, 106, 4, 133, 107],
	[8, 75, 47, 13, 76, 48],
	[7, 54, 24, 22, 55, 25],
	[22, 45, 15, 13, 46, 16],

	// 26
	[10, 142, 114, 2, 143, 115],
	[19, 74, 46, 4, 75, 47],
	[28, 50, 22, 6, 51, 23],
	[33, 46, 16, 4, 47, 17],

	// 27
	[8, 152, 122, 4, 153, 123],
	[22, 73, 45, 3, 74, 46],
	[8, 53, 23, 26, 54, 24],
	[12, 45, 15, 28, 46, 16],

	// 28
	[3, 147, 117, 10, 148, 118],
	[3, 73, 45, 23, 74, 46],
	[4, 54, 24, 31, 55, 25],
	[11, 45, 15, 31, 46, 16],

	// 29
	[7, 146, 116, 7, 147, 117],
	[21, 73, 45, 7, 74, 46],
	[1, 53, 23, 37, 54, 24],
	[19, 45, 15, 26, 46, 16],

	// 30
	[5, 145, 115, 10, 146, 116],
	[19, 75, 47, 10, 76, 48],
	[15, 54, 24, 25, 55, 25],
	[23, 45, 15, 25, 46, 16],

	// 31
	[13, 145, 115, 3, 146, 116],
	[2, 74, 46, 29, 75, 47],
	[42, 54, 24, 1, 55, 25],
	[23, 45, 15, 28, 46, 16],

	// 32
	[17, 145, 115],
	[10, 74, 46, 23, 75, 47],
	[10, 54, 24, 35, 55, 25],
	[19, 45, 15, 35, 46, 16],

	// 33
	[17, 145, 115, 1, 146, 116],
	[14, 74, 46, 21, 75, 47],
	[29, 54, 24, 19, 55, 25],
	[11, 45, 15, 46, 46, 16],

	// 34
	[13, 145, 115, 6, 146, 116],
	[14, 74, 46, 23, 75, 47],
	[44, 54, 24, 7, 55, 25],
	[59, 46, 16, 1, 47, 17],

	// 35
	[12, 151, 121, 7, 152, 122],
	[12, 75, 47, 26, 76, 48],
	[39, 54, 24, 14, 55, 25],
	[22, 45, 15, 41, 46, 16],

	// 36
	[6, 151, 121, 14, 152, 122],
	[6, 75, 47, 34, 76, 48],
	[46, 54, 24, 10, 55, 25],
	[2, 45, 15, 64, 46, 16],

	// 37
	[17, 152, 122, 4, 153, 123],
	[29, 74, 46, 14, 75, 47],
	[49, 54, 24, 10, 55, 25],
	[24, 45, 15, 46, 46, 16],

	// 38
	[4, 152, 122, 18, 153, 123],
	[13, 74, 46, 32, 75, 47],
	[48, 54, 24, 14, 55, 25],
	[42, 45, 15, 32, 46, 16],

	// 39
	[20, 147, 117, 4, 148, 118],
	[40, 75, 47, 7, 76, 48],
	[43, 54, 24, 22, 55, 25],
	[10, 45, 15, 67, 46, 16],

	// 40
	[19, 148, 118, 6, 149, 119],
	[18, 75, 47, 31, 76, 48],
	[34, 54, 24, 34, 55, 25],
	[20, 45, 15, 61, 46, 16]
];

QRRSBlock.getRSBlocks = function(typeNumber, errorCorrectLevel) {

	var rsBlock = QRRSBlock.getRsBlockTable(typeNumber, errorCorrectLevel);

	if (rsBlock === undefined) {
		throw new Error("bad rs block @ typeNumber:" + typeNumber + "/errorCorrectLevel:" + errorCorrectLevel);
	}

	var length = rsBlock.length / 3;

	var list = [];

	for (var i = 0; i < length; i++) {

		var count = rsBlock[i * 3 + 0];
		var totalCount = rsBlock[i * 3 + 1];
		var dataCount  = rsBlock[i * 3 + 2];

		for (var j = 0; j < count; j++) {
			list.push(new QRRSBlock(totalCount, dataCount) );
		}
	}

	return list;
};

QRRSBlock.getRsBlockTable = function(typeNumber, errorCorrectLevel) {

	switch(errorCorrectLevel) {
	case QRErrorCorrectLevel.L :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
	case QRErrorCorrectLevel.M :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
	case QRErrorCorrectLevel.Q :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
	case QRErrorCorrectLevel.H :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
	default :
		return undefined;
	}
};

module.exports = QRRSBlock;
 };
 factories['./QRUtil']=function(module){
var QRMode = require('./QRMode');
var QRPolynomial = require('./QRPolynomial');
var QRMath = require('./QRMath');
var QRMaskPattern = require('./QRMaskPattern');

var QRUtil = {

    PATTERN_POSITION_TABLE : [
        [],
        [6, 18],
        [6, 22],
        [6, 26],
        [6, 30],
        [6, 34],
        [6, 22, 38],
        [6, 24, 42],
        [6, 26, 46],
        [6, 28, 50],
        [6, 30, 54],
        [6, 32, 58],
        [6, 34, 62],
        [6, 26, 46, 66],
        [6, 26, 48, 70],
        [6, 26, 50, 74],
        [6, 30, 54, 78],
        [6, 30, 56, 82],
        [6, 30, 58, 86],
        [6, 34, 62, 90],
        [6, 28, 50, 72, 94],
        [6, 26, 50, 74, 98],
        [6, 30, 54, 78, 102],
        [6, 28, 54, 80, 106],
        [6, 32, 58, 84, 110],
        [6, 30, 58, 86, 114],
        [6, 34, 62, 90, 118],
        [6, 26, 50, 74, 98, 122],
        [6, 30, 54, 78, 102, 126],
        [6, 26, 52, 78, 104, 130],
        [6, 30, 56, 82, 108, 134],
        [6, 34, 60, 86, 112, 138],
        [6, 30, 58, 86, 114, 142],
        [6, 34, 62, 90, 118, 146],
        [6, 30, 54, 78, 102, 126, 150],
        [6, 24, 50, 76, 102, 128, 154],
        [6, 28, 54, 80, 106, 132, 158],
        [6, 32, 58, 84, 110, 136, 162],
        [6, 26, 54, 82, 110, 138, 166],
        [6, 30, 58, 86, 114, 142, 170]
    ],

    G15 : (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0),
    G18 : (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0),
    G15_MASK : (1 << 14) | (1 << 12) | (1 << 10)    | (1 << 4) | (1 << 1),

    getBCHTypeInfo : function(data) {
        var d = data << 10;
        while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15) >= 0) {
            d ^= (QRUtil.G15 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15) ) );
        }
        return ( (data << 10) | d) ^ QRUtil.G15_MASK;
    },

    getBCHTypeNumber : function(data) {
        var d = data << 12;
        while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18) >= 0) {
            d ^= (QRUtil.G18 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18) ) );
        }
        return (data << 12) | d;
    },

    getBCHDigit : function(data) {

        var digit = 0;

        while (data !== 0) {
            digit++;
            data >>>= 1;
        }

        return digit;
    },

    getPatternPosition : function(typeNumber) {
        return QRUtil.PATTERN_POSITION_TABLE[typeNumber - 1];
    },

    getMask : function(maskPattern, i, j) {

        switch (maskPattern) {

        case QRMaskPattern.PATTERN000 : return (i + j) % 2 === 0;
        case QRMaskPattern.PATTERN001 : return i % 2 === 0;
        case QRMaskPattern.PATTERN010 : return j % 3 === 0;
        case QRMaskPattern.PATTERN011 : return (i + j) % 3 === 0;
        case QRMaskPattern.PATTERN100 : return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 === 0;
        case QRMaskPattern.PATTERN101 : return (i * j) % 2 + (i * j) % 3 === 0;
        case QRMaskPattern.PATTERN110 : return ( (i * j) % 2 + (i * j) % 3) % 2 === 0;
        case QRMaskPattern.PATTERN111 : return ( (i * j) % 3 + (i + j) % 2) % 2 === 0;

        default :
            throw new Error("bad maskPattern:" + maskPattern);
        }
    },

    getErrorCorrectPolynomial : function(errorCorrectLength) {

        var a = new QRPolynomial([1], 0);

        for (var i = 0; i < errorCorrectLength; i++) {
            a = a.multiply(new QRPolynomial([1, QRMath.gexp(i)], 0) );
        }

        return a;
    },

    getLengthInBits : function(mode, type) {

        if (1 <= type && type < 10) {

            // 1 - 9

            switch(mode) {
            case QRMode.MODE_NUMBER     : return 10;
            case QRMode.MODE_ALPHA_NUM  : return 9;
            case QRMode.MODE_8BIT_BYTE  : return 8;
            case QRMode.MODE_KANJI      : return 8;
            default :
                throw new Error("mode:" + mode);
            }

        } else if (type < 27) {

            // 10 - 26

            switch(mode) {
            case QRMode.MODE_NUMBER     : return 12;
            case QRMode.MODE_ALPHA_NUM  : return 11;
            case QRMode.MODE_8BIT_BYTE  : return 16;
            case QRMode.MODE_KANJI      : return 10;
            default :
                throw new Error("mode:" + mode);
            }

        } else if (type < 41) {

            // 27 - 40

            switch(mode) {
            case QRMode.MODE_NUMBER     : return 14;
            case QRMode.MODE_ALPHA_NUM  : return 13;
            case QRMode.MODE_8BIT_BYTE  : return 16;
            case QRMode.MODE_KANJI      : return 12;
            default :
                throw new Error("mode:" + mode);
            }

        } else {
            throw new Error("type:" + type);
        }
    },

    getLostPoint : function(qrCode) {

        var moduleCount = qrCode.getModuleCount();
        var lostPoint = 0;
        var row = 0;
        var col = 0;


        // LEVEL1

        for (row = 0; row < moduleCount; row++) {

            for (col = 0; col < moduleCount; col++) {

                var sameCount = 0;
                var dark = qrCode.isDark(row, col);

                for (var r = -1; r <= 1; r++) {

                    if (row + r < 0 || moduleCount <= row + r) {
                        continue;
                    }

                    for (var c = -1; c <= 1; c++) {

                        if (col + c < 0 || moduleCount <= col + c) {
                            continue;
                        }

                        if (r === 0 && c === 0) {
                            continue;
                        }

                        if (dark === qrCode.isDark(row + r, col + c) ) {
                            sameCount++;
                        }
                    }
                }

                if (sameCount > 5) {
                    lostPoint += (3 + sameCount - 5);
                }
            }
        }

        // LEVEL2

        for (row = 0; row < moduleCount - 1; row++) {
            for (col = 0; col < moduleCount - 1; col++) {
                var count = 0;
                if (qrCode.isDark(row,     col    ) ) count++;
                if (qrCode.isDark(row + 1, col    ) ) count++;
                if (qrCode.isDark(row,     col + 1) ) count++;
                if (qrCode.isDark(row + 1, col + 1) ) count++;
                if (count === 0 || count === 4) {
                    lostPoint += 3;
                }
            }
        }

        // LEVEL3

        for (row = 0; row < moduleCount; row++) {
            for (col = 0; col < moduleCount - 6; col++) {
                if (qrCode.isDark(row, col) &&
                        !qrCode.isDark(row, col + 1) &&
                         qrCode.isDark(row, col + 2) &&
                         qrCode.isDark(row, col + 3) &&
                         qrCode.isDark(row, col + 4) &&
                        !qrCode.isDark(row, col + 5) &&
                         qrCode.isDark(row, col + 6) ) {
                    lostPoint += 40;
                }
            }
        }

        for (col = 0; col < moduleCount; col++) {
            for (row = 0; row < moduleCount - 6; row++) {
                if (qrCode.isDark(row, col) &&
                        !qrCode.isDark(row + 1, col) &&
                         qrCode.isDark(row + 2, col) &&
                         qrCode.isDark(row + 3, col) &&
                         qrCode.isDark(row + 4, col) &&
                        !qrCode.isDark(row + 5, col) &&
                         qrCode.isDark(row + 6, col) ) {
                    lostPoint += 40;
                }
            }
        }

        // LEVEL4

        var darkCount = 0;

        for (col = 0; col < moduleCount; col++) {
            for (row = 0; row < moduleCount; row++) {
                if (qrCode.isDark(row, col) ) {
                    darkCount++;
                }
            }
        }

        var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
        lostPoint += ratio * 10;

        return lostPoint;
    }

};

module.exports = QRUtil;
 };
 factories['./index']=function(module){
//---------------------------------------------------------------------
// QRCode for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//   http://www.opensource.org/licenses/mit-license.php
//
// The word "QR Code" is registered trademark of
// DENSO WAVE INCORPORATED
//   http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------
// Modified to work in node for this project (and some refactoring)
//---------------------------------------------------------------------

var QR8bitByte = require('./QR8bitByte');
var QRUtil = require('./QRUtil');
var QRPolynomial = require('./QRPolynomial');
var QRRSBlock = require('./QRRSBlock');
var QRBitBuffer = require('./QRBitBuffer');

function QRCode(typeNumber, errorCorrectLevel) {
	this.typeNumber = typeNumber;
	this.errorCorrectLevel = errorCorrectLevel;
	this.modules = null;
	this.moduleCount = 0;
	this.dataCache = null;
	this.dataList = [];
}

QRCode.prototype = {

	addData : function(data) {
		var newData = new QR8bitByte(data);
		this.dataList.push(newData);
		this.dataCache = null;
	},

	isDark : function(row, col) {
		if (row < 0 || this.moduleCount <= row || col < 0 || this.moduleCount <= col) {
			throw new Error(row + "," + col);
		}
		return this.modules[row][col];
	},

	getModuleCount : function() {
		return this.moduleCount;
	},

	make : function() {
		// Calculate automatically typeNumber if provided is < 1
		if (this.typeNumber < 1 ){
			var typeNumber = 1;
			for (typeNumber = 1; typeNumber < 40; typeNumber++) {
				var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, this.errorCorrectLevel);

				var buffer = new QRBitBuffer();
				var totalDataCount = 0;
				for (var i = 0; i < rsBlocks.length; i++) {
					totalDataCount += rsBlocks[i].dataCount;
				}

				for (var x = 0; x < this.dataList.length; x++) {
					var data = this.dataList[x];
					buffer.put(data.mode, 4);
					buffer.put(data.getLength(), QRUtil.getLengthInBits(data.mode, typeNumber) );
					data.write(buffer);
				}
				if (buffer.getLengthInBits() <= totalDataCount * 8)
					break;
			}
			this.typeNumber = typeNumber;
		}
		this.makeImpl(false, this.getBestMaskPattern() );
	},

	makeImpl : function(test, maskPattern) {

		this.moduleCount = this.typeNumber * 4 + 17;
		this.modules = new Array(this.moduleCount);

		for (var row = 0; row < this.moduleCount; row++) {

			this.modules[row] = new Array(this.moduleCount);

			for (var col = 0; col < this.moduleCount; col++) {
				this.modules[row][col] = null;//(col + row) % 3;
			}
		}

		this.setupPositionProbePattern(0, 0);
		this.setupPositionProbePattern(this.moduleCount - 7, 0);
		this.setupPositionProbePattern(0, this.moduleCount - 7);
		this.setupPositionAdjustPattern();
		this.setupTimingPattern();
		this.setupTypeInfo(test, maskPattern);

		if (this.typeNumber >= 7) {
			this.setupTypeNumber(test);
		}

		if (this.dataCache === null) {
			this.dataCache = QRCode.createData(this.typeNumber, this.errorCorrectLevel, this.dataList);
		}

		this.mapData(this.dataCache, maskPattern);
	},

	setupPositionProbePattern : function(row, col)  {

		for (var r = -1; r <= 7; r++) {

			if (row + r <= -1 || this.moduleCount <= row + r) continue;

			for (var c = -1; c <= 7; c++) {

				if (col + c <= -1 || this.moduleCount <= col + c) continue;

				if ( (0 <= r && r <= 6 && (c === 0 || c === 6) ) ||
                     (0 <= c && c <= 6 && (r === 0 || r === 6) ) ||
                     (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
					this.modules[row + r][col + c] = true;
				} else {
					this.modules[row + r][col + c] = false;
				}
			}
		}
	},

	getBestMaskPattern : function() {

		var minLostPoint = 0;
		var pattern = 0;

		for (var i = 0; i < 8; i++) {

			this.makeImpl(true, i);

			var lostPoint = QRUtil.getLostPoint(this);

			if (i === 0 || minLostPoint >  lostPoint) {
				minLostPoint = lostPoint;
				pattern = i;
			}
		}

		return pattern;
	},

	createMovieClip : function(target_mc, instance_name, depth) {

		var qr_mc = target_mc.createEmptyMovieClip(instance_name, depth);
		var cs = 1;

		this.make();

		for (var row = 0; row < this.modules.length; row++) {

			var y = row * cs;

			for (var col = 0; col < this.modules[row].length; col++) {

				var x = col * cs;
				var dark = this.modules[row][col];

				if (dark) {
					qr_mc.beginFill(0, 100);
					qr_mc.moveTo(x, y);
					qr_mc.lineTo(x + cs, y);
					qr_mc.lineTo(x + cs, y + cs);
					qr_mc.lineTo(x, y + cs);
					qr_mc.endFill();
				}
			}
		}

		return qr_mc;
	},

	setupTimingPattern : function() {

		for (var r = 8; r < this.moduleCount - 8; r++) {
			if (this.modules[r][6] !== null) {
				continue;
			}
			this.modules[r][6] = (r % 2 === 0);
		}

		for (var c = 8; c < this.moduleCount - 8; c++) {
			if (this.modules[6][c] !== null) {
				continue;
			}
			this.modules[6][c] = (c % 2 === 0);
		}
	},

	setupPositionAdjustPattern : function() {

		var pos = QRUtil.getPatternPosition(this.typeNumber);

		for (var i = 0; i < pos.length; i++) {

			for (var j = 0; j < pos.length; j++) {

				var row = pos[i];
				var col = pos[j];

				if (this.modules[row][col] !== null) {
					continue;
				}

				for (var r = -2; r <= 2; r++) {

					for (var c = -2; c <= 2; c++) {

						if (Math.abs(r) === 2 ||
                            Math.abs(c) === 2 ||
                            (r === 0 && c === 0) ) {
							this.modules[row + r][col + c] = true;
						} else {
							this.modules[row + r][col + c] = false;
						}
					}
				}
			}
		}
	},

	setupTypeNumber : function(test) {

		var bits = QRUtil.getBCHTypeNumber(this.typeNumber);
        var mod;

		for (var i = 0; i < 18; i++) {
			mod = (!test && ( (bits >> i) & 1) === 1);
			this.modules[Math.floor(i / 3)][i % 3 + this.moduleCount - 8 - 3] = mod;
		}

		for (var x = 0; x < 18; x++) {
			mod = (!test && ( (bits >> x) & 1) === 1);
			this.modules[x % 3 + this.moduleCount - 8 - 3][Math.floor(x / 3)] = mod;
		}
	},

	setupTypeInfo : function(test, maskPattern) {

		var data = (this.errorCorrectLevel << 3) | maskPattern;
		var bits = QRUtil.getBCHTypeInfo(data);
        var mod;

		// vertical
		for (var v = 0; v < 15; v++) {

			mod = (!test && ( (bits >> v) & 1) === 1);

			if (v < 6) {
				this.modules[v][8] = mod;
			} else if (v < 8) {
				this.modules[v + 1][8] = mod;
			} else {
				this.modules[this.moduleCount - 15 + v][8] = mod;
			}
		}

		// horizontal
		for (var h = 0; h < 15; h++) {

			mod = (!test && ( (bits >> h) & 1) === 1);

			if (h < 8) {
				this.modules[8][this.moduleCount - h - 1] = mod;
			} else if (h < 9) {
				this.modules[8][15 - h - 1 + 1] = mod;
			} else {
				this.modules[8][15 - h - 1] = mod;
			}
		}

		// fixed module
		this.modules[this.moduleCount - 8][8] = (!test);

	},

	mapData : function(data, maskPattern) {

		var inc = -1;
		var row = this.moduleCount - 1;
		var bitIndex = 7;
		var byteIndex = 0;

		for (var col = this.moduleCount - 1; col > 0; col -= 2) {

			if (col === 6) col--;

			while (true) {

				for (var c = 0; c < 2; c++) {

					if (this.modules[row][col - c] === null) {

						var dark = false;

						if (byteIndex < data.length) {
							dark = ( ( (data[byteIndex] >>> bitIndex) & 1) === 1);
						}

						var mask = QRUtil.getMask(maskPattern, row, col - c);

						if (mask) {
							dark = !dark;
						}

						this.modules[row][col - c] = dark;
						bitIndex--;

						if (bitIndex === -1) {
							byteIndex++;
							bitIndex = 7;
						}
					}
				}

				row += inc;

				if (row < 0 || this.moduleCount <= row) {
					row -= inc;
					inc = -inc;
					break;
				}
			}
		}

	}

};

QRCode.PAD0 = 0xEC;
QRCode.PAD1 = 0x11;

QRCode.createData = function(typeNumber, errorCorrectLevel, dataList) {

	var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectLevel);

	var buffer = new QRBitBuffer();

	for (var i = 0; i < dataList.length; i++) {
		var data = dataList[i];
		buffer.put(data.mode, 4);
		buffer.put(data.getLength(), QRUtil.getLengthInBits(data.mode, typeNumber) );
		data.write(buffer);
	}

	// calc num max data.
	var totalDataCount = 0;
	for (var x = 0; x < rsBlocks.length; x++) {
		totalDataCount += rsBlocks[x].dataCount;
	}

	if (buffer.getLengthInBits() > totalDataCount * 8) {
		throw new Error("code length overflow. (" +
            buffer.getLengthInBits() +
            ">" +
            totalDataCount * 8 +
            ")");
	}

	// end code
	if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
		buffer.put(0, 4);
	}

	// padding
	while (buffer.getLengthInBits() % 8 !== 0) {
		buffer.putBit(false);
	}

	// padding
	while (true) {

		if (buffer.getLengthInBits() >= totalDataCount * 8) {
			break;
		}
		buffer.put(QRCode.PAD0, 8);

		if (buffer.getLengthInBits() >= totalDataCount * 8) {
			break;
		}
		buffer.put(QRCode.PAD1, 8);
	}

	return QRCode.createBytes(buffer, rsBlocks);
};

QRCode.createBytes = function(buffer, rsBlocks) {

	var offset = 0;

	var maxDcCount = 0;
	var maxEcCount = 0;

	var dcdata = new Array(rsBlocks.length);
	var ecdata = new Array(rsBlocks.length);

	for (var r = 0; r < rsBlocks.length; r++) {

		var dcCount = rsBlocks[r].dataCount;
		var ecCount = rsBlocks[r].totalCount - dcCount;

		maxDcCount = Math.max(maxDcCount, dcCount);
		maxEcCount = Math.max(maxEcCount, ecCount);

		dcdata[r] = new Array(dcCount);

		for (var i = 0; i < dcdata[r].length; i++) {
			dcdata[r][i] = 0xff & buffer.buffer[i + offset];
		}
		offset += dcCount;

		var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
		var rawPoly = new QRPolynomial(dcdata[r], rsPoly.getLength() - 1);

		var modPoly = rawPoly.mod(rsPoly);
		ecdata[r] = new Array(rsPoly.getLength() - 1);
		for (var x = 0; x < ecdata[r].length; x++) {
            var modIndex = x + modPoly.getLength() - ecdata[r].length;
			ecdata[r][x] = (modIndex >= 0)? modPoly.get(modIndex) : 0;
		}

	}

	var totalCodeCount = 0;
	for (var y = 0; y < rsBlocks.length; y++) {
		totalCodeCount += rsBlocks[y].totalCount;
	}

	var data = new Array(totalCodeCount);
	var index = 0;

	for (var z = 0; z < maxDcCount; z++) {
		for (var s = 0; s < rsBlocks.length; s++) {
			if (z < dcdata[s].length) {
				data[index++] = dcdata[s][z];
			}
		}
	}

	for (var xx = 0; xx < maxEcCount; xx++) {
		for (var t = 0; t < rsBlocks.length; t++) {
			if (xx < ecdata[t].length) {
				data[index++] = ecdata[t][xx];
			}
		}
	}

	return data;

};

module.exports = QRCode;
 };
 return require('./index')
 }
 function apply(value,before){
  if(!valid(value))throw Error('Invalid records');
  // Always preserve the pre-sync snapshot before modifying either local record.
  write(recoveryKey,before);
  const oldState=state,oldRoutine=routine;
  try{state=clone(value.workout);routine=clone(value.routine);removeRetiredSnack();for(const field of deviceFields)if(Object.hasOwn(oldRoutine,field))routine[field]=oldRoutine[field];routine.notified=routine.notified||{};localStorage.setItem(key,JSON.stringify(state));localStorage.setItem(routineKey,JSON.stringify(routine))}
  catch(e){state=oldState;routine=oldRoutine;try{localStorage.setItem(key,JSON.stringify(state));localStorage.setItem(routineKey,JSON.stringify(routine))}catch{}throw e}
  render();renderRoutine();fuelTick();if($('wakeTime'))refreshWakingSettings();
  document.dispatchEvent(new Event('ff-profile-sync'));
 }
 function resolveAtPath(value,source,paths){const out=clone(value);for(const path of paths){const parts=path.split('.').slice(1);if(parts.some(p=>['__proto__','prototype','constructor'].includes(p)))throw Error('Unsafe field');let dest=out,src=source;for(const p of parts.slice(0,-1)){dest=dest[p];src=src?.[p]}const last=parts.at(-1);if(src&&Object.hasOwn(src,last))dest[last]=clone(src[last]);else delete dest[last]}return out}
 function reconcileVault(before,remote,baseline){
 const base=baseline?{value:baseline}:null;
    let local=before,peer=remote;
    // An unstarted installation's generated challenge date is not an edit.
    if(!base){
     const fresh=w=>Object.keys(w.logs||{}).length===0&&w.start===today()&&w.remind==='20:00';
     if(fresh(before.workout)&&!fresh(remote.workout))local={...before,workout:clone(remote.workout)};
     else if(fresh(remote.workout)&&!fresh(before.workout))peer={...remote,workout:clone(before.workout)};
    }
    // Health imports can arrive independently on two installations. Reconcile
    // the same dated automatic readings as atomic groups rather than mixing timestamps.
    local=clone(local);peer=clone(peer);
    // Profile fields are user edits, not automatic measurements. A blank
    // legacy installation must never erase a populated saved profile.
    for(const field of ['birthDate','sex','height']){
     const get=r=>field==='height'?r.compositionHeightM:r.profile?.[field];
     const set=(r,value,time)=>{if(field==='height'){if(value==null)delete r.compositionHeightM;else r.compositionHeightM=value}else{r.profile=r.profile||{};if(value===undefined)delete r.profile[field];else r.profile[field]=value}if(time){r.profileEdits=r.profileEdits||{};r.profileEdits[field]=time}};
     const l=local.routine,r=peer.routine,lv=get(l),rv=get(r),lt=l.profileEdits?.[field]||0,rt=r.profileEdits?.[field]||0;
     let winner;
     if(lt!==rt)winner=lt>rt?l:r;
     else if(!lt&&(lv==null||lv==='')!==(rv==null||rv===''))winner=lv==null||lv===''?r:l;
     if(winner){const value=get(winner),time=winner.profileEdits?.[field];set(l,value,time);set(r,value,time)}
    }

    // Explicit waking-hour edits, including switching to automatic mode, survive sync.
    {
     const l=local.routine,r=peer.routine,lt=l.wakingHoursEditedAt||0,rt=r.wakingHoursEditedAt||0;
     const winner=lt!==rt?(lt>rt?l:r):!lt&&Boolean(l.wakingHours)!==Boolean(r.wakingHours)?(l.wakingHours?l:r):null;
     if(winner){const hours=winner.wakingHours,time=winner.wakingHoursEditedAt;for(const dest of [l,r]){if(hours)dest.wakingHours=clone(hours);else delete dest.wakingHours;if(time)dest.wakingHoursEditedAt=time}}
    }
    const automaticSource=s=>s==='Health Connect'||s==='Google Health';
    const stepFields=['steps','stepSource','stepsReadAt','stepsDataOrigin'];
    for(const date of Object.keys(local.routine.days)){
     const l=local.routine.days[date],r=peer.routine.days[date];if(!r)continue;
     const ls=automaticSource(l.stepSource),rs=automaticSource(r.stepSource);
     const empty=d=>!d.stepSource&&(!d.steps||d.steps===0);
     let stepWinner=null;
     if(ls&&empty(r))stepWinner=l;else if(rs&&empty(l))stepWinner=r;
     else if(ls&&rs&&Number.isFinite(l.stepsReadAt)&&Number.isFinite(r.stepsReadAt)&&l.stepsReadAt!==r.stepsReadAt)stepWinner=l.stepsReadAt>r.stepsReadAt?l:r;
     if(stepWinner){const fields=Object.fromEntries(stepFields.filter(k=>Object.hasOwn(stepWinner,k)).map(k=>[k,stepWinner[k]]));for(const d of [l,r]){for(const k of stepFields)delete d[k];Object.assign(d,fields)}}
     for(const [valueKey,timeKey,sourceKey] of [['weightLb','weightTime','weightSource'],['bodyFatPct','bodyFatTime','bodyFatSource']]){
      if(automaticSource(l[sourceKey])&&automaticSource(r[sourceKey])&&Number.isFinite(l[timeKey])&&Number.isFinite(r[timeKey])&&l[timeKey]!==r[timeKey]){const winner=l[timeKey]>r[timeKey]?l:r;const v=winner[valueKey],t=winner[timeKey],source=winner[sourceKey];for(const d of [l,r]){d[valueKey]=v;d[timeKey]=t;d[sourceKey]=source;}}
     }
     for(const k of Object.keys(l.composition||{})){
      const x=l.composition[k],y=r.composition?.[k];
      if(!x||!y||!automaticSource(x.source)||!automaticSource(y.source)||!Number.isFinite(x.time)||!Number.isFinite(y.time))continue;
      if(x.time!==y.time||((x.sourceCount||0)!==(y.sourceCount||0))){const winner=x.time!==y.time?(x.time>y.time?x:y):((x.sourceCount||0)>(y.sourceCount||0)?x:y);l.composition[k]=clone(winner);r.composition[k]=clone(winner);const fields=k==='weightLb'?['weightLb','weightTime','weightSource']:k==='bodyFatPct'?['bodyFatPct','bodyFatTime','bodyFatSource']:null;if(fields&&winner.source==='Health Connect'){for(const day of [l,r]){day[fields[0]]=winner.value;day[fields[1]]=winner.time;day[fields[2]]=winner.source;}}}
     }
    }

 return mergeRecords(baseline,local,peer);
 }
 async function sync(choice){
  if(!config||busy||document.hidden)return;
  busy=true;controls();
  try{
   const k=await keys(config.code),base=read(baseKey);
   const res=await api('GET',k.auth);if(!res.ok)throw Error('Service unavailable');
   const row=await res.json();if(!Number.isSafeInteger(row.revision)||row.revision<0)throw Error('Invalid revision');
   const remote=row.payload?await open(row.payload,k.aes,row.revision):null;
   if(remote&&!valid(remote))throw Error('Invalid remote records');
   if(!remote&&(base||!config.create))throw Error('No shared history found for this code; check the code or create a new vault on your original device');
   if(base&&row.revision<base.revision)throw Error('Shared revision older than saved baseline');
   const before=snapshot();
   let merged=before,paths=[];
   if(remote){
    const result=reconcileVault(before,remote,base?.value);merged=result.value;paths=result.conflicts;
   }
   if(paths.length){
    if(!choice||!conflict||conflict.revision!==row.revision||!equal(conflict.local,before)){
     conflict={revision:row.revision,local:before,paths};status('Overlapping changes: '+paths.slice(0,8).map(p=>p.replace(/^records\./,'')).join(', ')+(paths.length>8?' and more':'')+'. No records overwritten. Choose which conflicting fields to keep. Nonconflicting fields are retained.');return
    }
    if(!confirm('Resolve the listed conflicting fields using '+(choice==='remote'?'shared records':'this installation')+'? Other fields are retained. Your pre-sync recovery backup is saved.'))return;
    if(choice==='remote')merged=resolveAtPath(merged,remote,paths);
   }
   conflict=null;
   if(!equal(before,snapshot())){status('Records changed during sync; will retry.');return}
   // Reserve room for a recovery snapshot and baseline before a remote write.
   write(recoveryKey,before);
   let revision=row.revision;
   if(!remote||!equal(remote,merged)){
    const payload=await seal(merged,k.aes,row.revision+1);
    const put=await api('PUT',k.auth,{expected:row.revision,payload});
    if(put.status===409){status('Another installation updated records; will retry.');return}
    if(!put.ok)throw Error('Save unavailable');revision=(await put.json()).revision;
    if(revision!==row.revision+1)throw Error('Invalid save revision');
   }
   const latest=snapshot();
   let applied=merged;
   if(!equal(before,latest)){
    const late=reconcileVault(latest,merged,before);
    if(late.conflicts.length){
     write(recoveryKey,latest);
     status('Saved shared records; overlapping local edits retained. Reconciling again.');
     return;
    }
    applied=late.value;
   }
   if(!equal(latest,applied))apply(applied,latest);
   write(baseKey,{revision,value:merged});if(config.create){config={code:config.code,create:false};write(configKey,config)}rememberIdentity(config.code);status('Last synced: '+new Date().toLocaleTimeString());
   return true
  }catch(e){status('Sync paused: '+String(e.message||'unavailable')+'. Local records retained.')}
  finally{busy=false;controls()}
 }
 function connect(code,create=false,automatic=false){
  if(!codeValid(code)){status('Open or paste your private connection link.');return}
  if(config)return;
  try{
   if(!automatic&&!confirm('Enable encrypted Device Sync for your own records? A local recovery backup is saved.'))return;
   if(!read(initialKey))write(initialKey,snapshot());
   localStorage.removeItem(baseKey);localStorage.removeItem(disabledKey);write(configKey,{code,create});config={code,create};$('vaultPairCode').value='';controls();sync();
  }catch{status('Unable to save sync configuration; existing records unchanged.')}
 }
 async function discover(){
  if(config||discovering||localStorage.getItem(disabledKey)||document.hidden)return;
  discovering=true;
  try{const code=native?(await nativeCall('testVaultDiscover')).code:localStorage.getItem(sharedIdentityKey);if(codeValid(code)&&!config&&!localStorage.getItem(disabledKey))connect(code,false,true)}catch{}finally{discovering=false}
 }
 function parseLink(text){const v=String(text||'').trim();if(codeValid(v))return v;try{const u=new URL(v);if(u.origin==='https://jkharris27.github.io'&&u.pathname.startsWith('/Nutrition-App/'))return new URLSearchParams(u.hash.slice(1)).get('ff-sync')}catch{}return null}
 $('vaultRecovery').onclick=()=>{const b=read(initialKey);if(b)download('fuel-forward-pre-sync-recovery.json','application/json',JSON.stringify({version:1,workout:b.workout,routine:b.routine},null,2))};
 $('vaultCreate').onclick=async()=>{if(config)return;await discover();if(config)return;connect(hex(crypto.getRandomValues(new Uint8Array(32))),true)};
 $('vaultJoin').onclick=()=>connect(parseLink($('vaultPairCode').value));
 $('vaultOtherWeb').onclick=()=>{if(config&&!config.create)nativeNotify('testVaultOpenWeb')};
 $('vaultCopyLink').onclick=async()=>{if(!config||config.create)return;const link=webLink(config.code);if(native){nativeNotify('copySuggestions',{text:link});status('Private link copied. Keep it to yourself.')}else{try{await navigator.clipboard.writeText(link);status('Private link copied. Keep it to yourself.')}catch{$('vaultPairCode').value=link;$('vaultPairCode').type='text';$('vaultPairCode').select();status('Copy the selected private link. Keep it to yourself.')}}};
 $('vaultSyncNow').onclick=()=>sync();
 $('vaultStop').onclick=()=>{if(busy)return;const previous=config?.code;localStorage.setItem(disabledKey,'1');localStorage.removeItem(configKey);localStorage.removeItem(baseKey);if(previous)forgetIdentity(previous);config=null;conflict=null;$('vaultPairCode').value='';status('Disconnected. Local records remain on this installation.');controls()};
 $('vaultConflictLocal').onclick=()=>sync('local');$('vaultConflictRemote').onclick=()=>sync('remote');
 // The fragment never goes to the web server. Remove it before storing or using the identity.
 const incoming=!native?parseLink(location.href):null;
 if(incoming){const clean=new URL(location.href);clean.hash='';history.replaceState(history.state,'',clean.href)}
 if(config){if(!config.create)rememberIdentity(config.code);status('Connected. Checking for changes…');sync()}
 else if(incoming){if(!codeValid(incoming))status('Invalid private connection link.');else connect(incoming)}
 else{status('Not connected; enable on the installation with your existing history.');discover()}
 controls();setInterval(()=>config?sync():discover(),15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(config)sync();else discover()}});

})();

// Experimental RENPHO coverage check; no routine or vault writes.
// Enable only after the privately authenticated HTTPS service is deployed and verified.
(function(){
 const panel=$('renphoSettings');if(!panel)return;
 const endpoint=null;
 const status=$('renphoStatus'),controls=$('renphoPreviewControls'),code=$('renphoAccessCode'),button=$('renphoPreview');
 if(!endpoint)return;
 controls.hidden=false;status.textContent='Ready for a private connection check.';
 button.onclick=async()=>{
  const token=code.value.trim();code.value='';if(!token){status.textContent='Enter your private connection code.';return;}
  button.disabled=true;status.textContent='Checking RENPHO connection…';
  try{
   const res=await fetch(endpoint,{method:'POST',headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'},body:'{}',cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(120000)});
   if(!res.ok)throw Error('Connection unavailable');
   const data=await res.json();const allowed=new Set(compositionFields().map(x=>x[0]));
   if(!Array.isArray(data.metrics)||!Number.isInteger(data.days)||data.days<0||data.days>31)throw Error('Invalid preview');
   const found=data.metrics.filter(k=>allowed.has(k));
   const labels=Object.fromEntries(compositionFields().map(x=>[x[0],x[1]]));
   status.textContent='Connected for preview: '+data.days+' days; '+(found.map(k=>labels[k]).join(', ')||'no supported measurements')+'. No records changed.';
  }catch(e){status.textContent='Connection check failed. No records changed.';}finally{button.disabled=false;}
 };
})();


function scaleParse(lines){
 const text=lines.map(l=>l.text).join('\n'), values={}, uncertain=new Set();
 const aliases={weightLb:'(?:body )?weight',bodyFatPct:'body fat(?: percentage| rate)?',fatFreeLb:'fat free (?:body weight|mass)|lean body mass',fatMassLb:'(?:body )?fat mass',ffmi:'ffmi|fat free mass index',waterLb:'body water mass',waterPct:'body water|water',skeletal:'skeletal muscle(?: rate)?',metAge:'metabolic age|body age',visceral:'visceral fat(?: level)?',bmr:'bmr|basal metabolic rate'};
 const date=text.match(/\b(20\d\d)[.\/-](\d{1,2})[.\/-](\d{1,2})\b/)||text.match(/\b(\d{1,2})\/(\d{1,2})\/(20\d\d)\b/);
 let day='';
 if(date){let [y,m,d]=date[1].length===4?date.slice(1):[date[3],date[1],date[2]];day=[y,m.padStart(2,'0'),d.padStart(2,'0')].join('-')}
 const source=/fit\s*index/i.test(text)?'FITINDEX':/ren\s*pho/i.test(text)?'RENPHO':/samsung health/i.test(text)?'Samsung Health':'';
 const norm=s=>s.toLowerCase().replace(/[-–]/g,' ').replace(/[^a-z0-9.% ]/g,' ').trim().replace(/ +/g,' ');
 const labels=[],numbers=[];
 for(const line of lines){
  const words=line.words||[];
  for(let i=0;i<words.length;i++){
   const w=words[i],b=w.bbox;
   const add=(a,z)=>({x:(a.x0+z.x1)/2,y:(a.y0+z.y1)/2,h:Math.max(12,a.y1-a.y0),confidence:w.confidence});
   const match=w.text.replace(/(\d),(\d)/,'$1.$2').match(/^(\d+(?:\.\d+)?)(kg|lbs?|%|kcal)?$/i);
   if(match){numbers.push({...add(b,b),n:+match[1],unit:(match[2]||words[i+1]?.text.match(/^(kg|lbs?|%|kcal)$/i)?.[0]||'').toLowerCase()});continue}
   for(let j=Math.min(i+4,words.length);j>i;j--){
    const name=norm(words.slice(i,j).map(x=>x.text).join(' ')).replace(/ (kg|lbs?|%|kcal)$/,'');
    const field=compositionFields().find(([k,label])=>new RegExp('^('+(aliases[k]||norm(label))+')$').test(name));
    if(field){labels.push({...add(b,words[j-1].bbox),key:field[0],unit:field[2]});i=j-1;break}
   }
  }
 }
 const edges=[];
 for(const l of labels)for(const n of numbers){
  const dx=Math.abs(l.x-n.x),dy=Math.abs(l.y-n.y),h=Math.max(l.h,n.h);
  let key=l.key;
  if(key==='waterPct'&&/^(kg|lb)/.test(n.unit))key='waterLb';
  if(n.unit==='%'&&l.unit!=='%'||/^(kg|lb)/.test(n.unit)&&!key.endsWith('Lb')||n.unit==='kcal'&&key!=='bmr')continue;
  if(dy<h*.65?dx>h*19:dy>h*4||dx>h*3)continue;
  edges.push({l,n,key,score:(dy<h*.65?dx*.48:dy+dx*1.5)/h});
 }
 for(const {l,n,key,score} of edges.sort((a,b)=>a.score-b.score)){
  if(l.used||n.used||values[key]!=null)continue;
  l.used=n.used=true;
  values[key]=n.n;
  if(l.confidence<80||n.confidence<85||score>3||(!n.unit&&key.endsWith('Lb')))uncertain.add(key);
 }
 return {values,source,day,uncertain,unit:/\d\s*kg\b/i.test(text)?'kg':/\d\s*lbs?\b/i.test(text)?'lb':''};
}
// A report uses a left label, optional status underneath, and a right-aligned value.
function scaleReport(lines,width,height,pixels){
 const text=lines.map(l=>l.text).join('\n');
 const labels={weight:'weightLb',bmi:'bmi',bodyfatpercentage:'bodyFatPct',bodyfatmass:'fatMassLb',subcutaneousfat:'subFat',visceralfat:'visceral',musclepercentage:'musclePct',musclemass:'muscleLb',skeletalmuscle:'skeletal',skeletalmusclepercentage:'skeletal',skeletalmusclemass:'skeletalLb',bonepercentage:'bonePct',bonemass:'boneLb',fatfreemass:'fatFreeLb',metabolicage:'metAge',bmr:'bmr',bodywaterpercentage:'waterPct',bodywatermass:'waterLb',proteinpercentage:'protein',proteinmass:'proteinLb'};
 const rows=[],nums=[];
 for(const line of lines){
  const words=line.words||[];
  for(let i=0;i<words.length;i++){
   const b=words[i].bbox,x=b.x0/width,y=(b.y0+b.y1)/2;
   if(x>.59){
    const raw=words.slice(i).map(w=>w.text).join(' ').trim();
    const parsed=reportNumber(raw);
    if(parsed)nums.push({...parsed,y});
   }
   if(x<.09||x>.31)continue;
   for(let j=Math.min(i+5,words.length);j>i;j--){
    const name=words.slice(i,j).map(w=>w.text).join('').toLowerCase().replace(/[^a-z]/g,'');
    const key=labels[name];if(!key)continue;
    rows.push({key,y});i=j-1;break;
   }
  }
 }
 if(rows.length<3||(!/body\s*metrics\s*report/i.test(text)&&!rows.some(r=>['musclePct','bonePct','proteinLb','skeletalLb','fatMassLb'].includes(r.key))))return null;
 const data={values:{},uncertain:new Set(),levels:{},missing:[],report:true,unit:'',source:/ren\s*pho/i.test(text)?'RENPHO':/fit\s*index/i.test(text)?'FITINDEX':'',day:'',stamp:text.match(/\b\d{1,2}:\d\d:\d\d(?:\s*[AP]M)?/i)?.[0]||''};
 const date=text.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2}),?\s*(20\d\d)\b/i);
 if(date)data.day=date[3]+'-'+String(1+'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(date[1].toLowerCase())).padStart(2,'0')+'-'+date[2].padStart(2,'0');
 else data.day=text.match(/\b20\d\d-\d\d-\d\d\b/)?.[0]||'';
 for(const {key,y} of rows){
  // Read the badge below the label before inversion. Never treat the next row as this row's badge.
  const badge=lines.filter(l=>l.words?.some(w=>{const b=w.bbox,dy=((b.y0+b.y1)/2-y)/width;return b.x0/width>.135&&b.x0/width<.39&&dy>.032&&dy<.127})).map(l=>l.text).join(' ');
  let level=/below\s*(avg|average)/i.test(badge)?'blue':/above\s*(avg|average)/i.test(badge)?'orange':/\bover\b/i.test(badge)?'red':/\baverage\b/i.test(badge)?'green':'';
  if(!level&&pixels){
   const scores={red:0,green:0,orange:0,blue:0};
   for(let py=Math.floor(y+width*.038);py<Math.min(height,y+width*.126);py++){
    for(let px=Math.floor(width*.18);px<width*.355;px++){
     const i=(py*width+px)*4,r=pixels[i],g=pixels[i+1],b=pixels[i+2];
     if(Math.max(r,g,b)<85||Math.max(r,g,b)-Math.min(r,g,b)<55)continue;
     if(g>r*1.45&&g>b*1.35)scores.green++;
     else if(b>r*1.65&&b>g*1.08)scores.blue++;
     else if(r>b*1.5&&r>=g*.95)scores[g>r*.46?'orange':'red']++;
    }
   }
   const [first,second]=Object.keys(scores).sort((a,b)=>scores[b]-scores[a]);
   if(scores[first]>width*width*.00012&&scores[first]>scores[second]*3)level=first;
  }
  if(level)data.levels[key]=level;
  const candidates=nums.filter(n=>n.y-y>=-width*.025&&n.y-y<width*.091&&reportCompatible(key,n));
  if(candidates.length===1){
   const n=candidates[0];data.values[key]=n.value;
   if(n.unit==='lb'||n.unit==='kg')data.unit=n.unit;
   if(!n.unit)data.uncertain.add(key);
  }else if(y+width*.065<height)data.missing.push({key,y});
 }
 return data;
}
function reportNumber(raw){
 const m=raw.replace(/\s+/g,'').replace(/([0-9])[1iI|l]b$/i,'$1lb').replace(',','.').match(/^(\d+(?:\.\d+)?)(kg|lb|%|kcal)?$/i);
 return m?{value:+m[1],unit:(m[2]||'').toLowerCase()}:null;
}
function reportCompatible(key,n){
 const u=compositionFields().find(f=>f[0]===key)?.[2];
 if(u==='%')return (!n.unit||n.unit==='%')&&n.value<=100;
 if(u==='lb')return (!n.unit||n.unit==='kg'||n.unit==='lb')&&n.value<2000;
 if(key==='bmr')return (!n.unit||n.unit==='kcal')&&n.value>=100&&n.value<=15000;
 return !n.unit&&n.value<=150;
}
async function readScaleReport(reader,canvas,pixels){
 const lines=(await reader.recognize(canvas)).data.lines;
 const data=scaleReport(lines,canvas.width,canvas.height,pixels);
 if(!data)return scaleParse(lines);
 for(const {key,y} of data.missing.slice(0,6)){
  const crop=document.createElement('canvas'),w=canvas.width;
  crop.width=640;crop.height=220;
  const c=crop.getContext('2d');c.fillStyle='white';c.fillRect(0,0,640,220);
  c.filter='contrast(180%)';
  c.drawImage(canvas,w*.63,y-w*.028,w*.32,w*.113,32,8,576,203);
  try{
   const result=await reader.recognize(crop,{tessedit_pageseg_mode:'7'});
   const n=reportNumber(result.data.lines.map(l=>l.text).join(' '));
   if(n&&reportCompatible(key,n)){data.values[key]=n.value;data.uncertain.add(key)}
  }catch{}
 }
 return data;
}
// Combine overlapping scroll captures only when all common values and metadata agree.
function groupScalePages(items){
 const groups=items.map(page=>({pages:[page],data:{...page.data,values:{...page.data.values},uncertain:new Set(page.data.uncertain)}}));
 for(let i=0;i<groups.length;i++){
  const a=groups[i].data;if(!a.report)continue;
  for(let j=i+1;j<groups.length;j++){
   const b=groups[j].data;
   if(!b.report||['day','unit','source','stamp'].some(k=>a[k]&&b[k]&&a[k]!==b[k]))continue;
   const common=Object.keys(a.values).filter(k=>b.values[k]!=null);
   if(common.length<2||common.some(k=>a.values[k]!==b.values[k]))continue;
   for(const k of ['day','unit','source','stamp'])a[k] ||= b[k];
   a.levels={...b.levels,...a.levels};
   Object.assign(a.values,b.values);
   for(const k of b.uncertain)a.uncertain.add(k);
   groups[i].pages.push(...groups.splice(j,1)[0].pages);
   j=i;
  }
  groups[i].pages.sort((a,b)=>a.number-b.number);
 }
 return groups;
}
function scaleNativeReader(){
 let pending;
 return {
  terminate(){if(pending){pending();pending=null}},
  recognize(canvas){return new Promise((resolve,reject)=>{
   const bridge=window.ThriveHealth,prior=bridge.onmessage,id=String(Date.now());
   pending=()=>{bridge.onmessage=prior;reject(Error('Scan cancelled'))};
   bridge.onmessage=e=>{
    let m;try{m=JSON.parse(e.data)}catch{}
    if(m?.type==='scaleText'&&m.id===id){bridge.onmessage=prior;pending=null;resolve({data:m});return}
    if(typeof prior==='function')prior.call(bridge,e);
   };
   bridge.postMessage(JSON.stringify({action:'readScaleImage',id,jpeg:canvas.toDataURL('image/jpeg',.94).split(',')[1]}));
  })}
 };
}
async function scaleReader(){
 if(location.hostname==='appassets.androidplatform.net'&&window.ThriveHealth)return scaleNativeReader();
 const cdn='https://cdn.jsdelivr.net/npm/',base=cdn+'tesseract.js@5.1.1/dist/';
 if(!window.Tesseract)await new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.crossOrigin='anonymous';s.integrity='sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F';
  s.onload=resolve;s.onerror=reject;s.src=base+'tesseract.min.js';document.head.append(s);
 });
 const worker=await Tesseract.createWorker('eng',1,{workerPath:base+'worker.min.js',corePath:cdn+'tesseract.js-core@5.1.1',langPath:cdn+'@tesseract.js-data/eng@1.0.0/4.0.0_best_int'});
 await worker.setParameters({tessedit_pageseg_mode:'11'});
 return worker;
}
(function(){
 const input=$('scaleImages'),panel=$('scaleReview'),status=$('scaleMessage');
 let queue=[],url,worker,index,total,session=0;
 function release(){if(url)URL.revokeObjectURL(url);url=null;panel.replaceChildren();panel.hidden=true}
 function finish(){session++;release();worker?.terminate();worker=null;queue=[];groups=[];input.disabled=false;status.textContent=scanned+' files · '+total+' new or updated readings saved.';scanned=completed=0}
 input.onchange=()=>{queue=Array.from(input.files);input.value='';if(!queue.length)return;input.disabled=true;index=total=0;next(++session)};
 function reveal(){
  if(!$('settings').open)$('settingsOpen').click();
  $('scaleSettings').open=true;
  requestAnimationFrame(()=>status.scrollIntoView({block:'center'}));
 }
 if(location.hostname==='appassets.androidplatform.net')window.addEventListener('message',event=>{
  if(typeof event.data!=='string')return;
  let packet;try{packet=JSON.parse(event.data)}catch{return}
  if(packet?.type!=='scaleShare'||typeof packet.data!=='string')return;
  try{
   const bytes=Uint8Array.from(atob(packet.data),c=>c.charCodeAt(0));
   const image=packet.mime.startsWith('image/');
   const file=new File([bytes],image?'scale.jpg':'scale.txt',{type:image?packet.mime:'text/plain'});
   if(!input.disabled){queue=[file];input.disabled=true;index=total=0;next(++session)}
   else {queue.push(file);if(panel.querySelector("form"))status.textContent+=" Another file is queued."}
   reveal();
  }catch{status.textContent='Unable to open shared file.';reveal()}
 });
 function action(label,click){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=click;panel.append(b);return b;
 }
 input.addEventListener('scale-csv',e=>{
  if(input.disabled)return;
  session++;input.disabled=true;index=total=0;scanned=1;panel.hidden=false;
  const {text,source,unit}=e.detail;sharedCsv(text,session,source,unit);reveal();
 });
 function sharedCsv(text,id,preset='',massUnit=''){
  let table;
  try{table=scaleTable(text)}catch(err){status.textContent=err.message;action('Skip file',()=>next(id));return}
  status.textContent='Review CSV · Choose the app and check the dates and values.';
  panel.innerHTML='<label>Scale app <select><option value="">Choose…</option><option>RENPHO</option><option>FITINDEX</option><option>Samsung Health</option></select></label><label>Unmarked masses <select><option value="">Use file units</option><option>lb</option><option>kg</option></select></label><p></p><div style="overflow:auto;max-height:35vh;white-space:pre-wrap"></div>';
  const [source,unit]=panel.querySelectorAll('select'),summary=panel.querySelector('p'),preview=panel.querySelector('div');
  source.value=preset||scaleParse([{text:text.slice(0,200),words:[]}]).source;
  unit.value=massUnit;
  const date=document.createElement('select'),order=document.createElement('select');
  date.add(new Option('Choose date column','-1'));
  table.headers.forEach((h,i)=>date.add(new Option(h.trim()||'Column '+(i+1),String(i))));
  date.value=String(table.dateCol);
  order.add(new Option('Month / day / year','mdy'));order.add(new Option('Day / month / year','dmy'));order.value=table.order;
  for(const [name,el] of [['Measurement date',date],['For dates with year last',order]]){
   const label=document.createElement('label');el.style.maxWidth='100%';label.append(name,el);summary.before(label);
  }
  let rows=[];
  const save=action('Save reviewed CSV',()=>{
   try{
    const count=saveScaleBatch(rows);if(count===null)return;
    total+=count;next(id);
   }catch(err){summary.textContent=err.message}
  });
  save.className='primary';
  action('Skip file',()=>next(id));action('End import',finish);
  function refresh(){
   save.disabled=true;preview.textContent='';
   try{
    rows=prepareScaleBatch(text,source.value,unit.value,{table,dateCol:Number(date.value),order:order.value});
    const labels=Object.fromEntries(compositionFields().map(([key,label,u])=>[key,[label,u]]));
    let last='',lines=[];
    for(const m of rows){
     if(last!==m.date){last=m.date;lines.push('\n'+last)}
     const [label,u]=labels[m.k];lines.push(label+' '+Number(m.value.toFixed(2))+' '+u);
    }
    preview.textContent=lines.join('\n');
    const days=new Set(rows.map(m=>m.date)).size;
    summary.textContent=rows.length+(rows.length===1?' reading':' readings')+' across '+days+(days===1?' day.':' days.')+' Latest per metric each day. Check that all belong to you. Unrecognized fields are skipped.';
    save.disabled=!source.value;
   }catch(err){summary.textContent=err.message}
  }
  date.onchange=order.onchange=source.onchange=unit.onchange=refresh;refresh();
 }
 let scanned=0,groups=[],completed=0;
 async function scanBatch(id){
  panel.hidden=false;action('Cancel import',finish);
  const pages=[],progress=document.createElement('div');panel.append(progress);
  while(queue.length&&session===id){
   const file=queue.shift(),number=++scanned;
   const line=document.createElement('p');progress.append(line);
   if(file.type==='text/plain'){pages.push({file,number,data:{}});line.textContent='File '+number+' · Text or CSV';continue}
   status.textContent='Scanning image '+number+' of '+(scanned+queue.length)+'…';
   line.textContent='Image '+number+' · Reading…';
   const data=await readPage(file,id);if(session!==id)return;
   pages.push({file,data,number});
   const count=Object.keys(data.values).length;
   line.textContent='Image '+number+' · '+(count?count+' readings':'No readings found');
  }
  if(session!==id)return;
  groups.push(...groupScalePages(pages));
  next(id);
 }
 function showPages(group,id){
  const {pages,data}=group,nav=document.createElement('div'),img=new Image();
  nav.style.cssText='display:flex;flex-wrap:wrap;gap:5px;margin:6px 0';
  img.style.cssText='display:block;width:100%;max-height:33vh;object-fit:contain';
  const note=document.createElement('small');
  panel.append(nav,img,note);
  function show(page){
   if(url)URL.revokeObjectURL(url);
   img.src=url=URL.createObjectURL(page.file);img.alt='Screenshot '+page.number;
   for(const b of nav.children){const active=b.dataset.page===String(page.number);b.classList.toggle('primary',active);b.setAttribute('aria-pressed',String(active))}
   note.textContent='Image '+page.number+' · '+Object.keys(page.data.values).length+' readings'+(pages.length>1?' · Matching rows counted once.':'');
  }
  for(const page of pages){
   const b=document.createElement('button');b.type='button';b.dataset.page=page.number;b.textContent='Image '+page.number;b.onclick=()=>show(page);nav.append(b);
  }
  show(pages[0]);
  if(pages.length>1){
   action('Review separately',()=>{
    groups.unshift(...pages.map(page=>({pages:[page],data:page.data})));
    completed--;next(id);
   });
  }
  review(data,id,'the selected images');
  const count=Object.keys(data.values).length;
  status.textContent=completed+' of '+(completed+groups.length)+' reports · '+pages.length+' of '+scanned+' files in this report · '+count+' distinct readings. '+(count?'Check before saving.':'Enter values or skip this image.');
 }

 async function next(id){
  release();
  if(!groups.length){
   if(queue.length)return scanBatch(id);
   return finish();
  }
  panel.hidden=false;status.scrollIntoView({block:'center'});
  const group=groups.shift(),file=group.pages[0].file;completed++;
  if(file.type==='text/plain'){
   index++;
   try{
    const text=await readScaleFile(file);if(id!==session)return;
    if(/[,;\t|]/.test(text)&&/[\r\n]/.test(text)&&/(weight|bmi|body\s*fat|protein|muscle|water|bone|bmr)/i.test(text.slice(0,32000))){
     let tabular=false;try{scaleTable(text);tabular=true}catch{}
     if(tabular)return sharedCsv(text,id);
    }
    if(text.length>32000)throw Error('Could not identify a scale CSV. Check its date column.');
    const data=sharedScaleText(text);
    if(!Object.keys(data.values).length)throw Error('No measurements found. Share a results screenshot or a CSV instead of a link.');
    const raw=document.createElement('pre');raw.style.cssText='white-space:pre-wrap;overflow:auto;max-height:28vh';raw.textContent=text;panel.append(raw);action('End import',finish);
    return review(data,id,'shared text');
   }catch(err){status.textContent=err.message;action('Skip item',()=>next(id));action('End import',finish);return}
  }
  showPages(group,id);
 }
 async function readPage(file,id){
  const src=URL.createObjectURL(file),img=new Image();img.src=src;
  let data=scaleParse([]),timer;
  try{
   data=await Promise.race([(async()=>{
    await img.decode();
    const reader=worker||await scaleReader();
    if(session!==id){reader.terminate();return data}
    worker=reader;
    const canvas=document.createElement('canvas'),s=Math.min(1,1600/img.naturalWidth,4500/img.naturalHeight);
    canvas.width=img.naturalWidth*s;canvas.height=img.naturalHeight*s;
    const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,canvas.width,canvas.height);
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    let sum=0;for(let i=0;i<pixels.length;i+=400)sum+=pixels[i+1];
    if(sum<120*Math.ceil(pixels.length/400)){ctx.filter='invert(1)';ctx.drawImage(img,0,0,canvas.width,canvas.height)}
    return await readScaleReport(reader,canvas,pixels);
   })(),new Promise((_,reject)=>timer=setTimeout(reject,60000))]);
  }catch{if(session===id){worker?.terminate();worker=null}}finally{clearTimeout(timer);URL.revokeObjectURL(src)}
  if(session!==id)return;
  return data;
 }
 function review(data,id,description){
  status.textContent=Object.keys(data.values).length?'Check every value against '+description+'. Clear incorrect entries.':'No readings recognized. Check your connection or enter visible values below.';
  const form=document.createElement('form');panel.append(form);
  form.style.cssText='display:grid;gap:10px;margin:10px 0';
  function field(title,options,value){
   const label=document.createElement('label'),el=document.createElement(options?'select':'input');
   label.style.cssText='display:grid;grid-template-columns:1fr 45%;align-items:center;gap:6px';
   el.style.cssText='min-width:0;width:100%';label.append(title,el);form.append(label);
   if(options)for(const o of options)el.add(new Option(o||'Choose…',o));
   el.value=value??'';return el
  }
  const app=field('Scale app',['','RENPHO','FITINDEX','Samsung Health','Other'],data.source),other=field('Other app name',null,'');
  other.maxLength=45;app.onchange=()=>other.parentNode.style.display=app.value==='Other'?'grid':'none';app.onchange();
  const date=field('Measurement date',null,data.day);date.type='date';date.max=today();date.required=app.required=true;
  const units=field('Mass units',['','lb','kg'],data.unit),fields={};
  const ordered=compositionFields().sort(([a],[b])=>Number(data.values[b]!=null)-Number(data.values[a]!=null));
  for(const [k,name,u] of ordered){
   const el=fields[k]=field(name+(u&&u!=='lb'?' '+u:'')+(data.uncertain.has(k)?' · Verify':''),null,data.values[k]);
   el.type='number';el.step='any';el.min='0';el.max=u==='%'?'100':k==='metAge'?'130':k==='bmr'?'15000':'2000';
   if(data.uncertain.has(k))el.style.borderColor='#f6bf63';
   const level=data.levels?.[k];
   if(level){
    const badge=metricNode('small','',scaleLabels[level]);badge.dataset.level=metricHue(k,level);
    const label=el.parentNode;label.append(badge);
    el.addEventListener('input',()=>badge.hidden=Number(el.value)!==data.values[k]);
   }
  }
  const note=document.createElement('small');note.textContent='One reading per app per day for each metric. Two or more apps show their average. Manual corrections take priority. A single imported source fills gaps in synced data.';
  const save=document.createElement('button'),skip=document.createElement('button'),warning=document.createElement('small');
  save.className='primary';save.textContent=groups.length||queue.length?'Save and review next':'Save reviewed readings';skip.type='button';skip.textContent=groups.length||queue.length?'Skip to next':'Skip item';skip.onclick=()=>next(id);form.append(note,warning,save,skip);
  form.onsubmit=e=>{
   e.preventDefault();
   const source=app.value==='Other'?other.value.trim().toUpperCase():app.value;
   if(!source||!/[A-Za-z0-9]/.test(source)){warning.textContent='Enter an app name.';return}
   const key=source.toUpperCase().replace(/[^A-Z0-9]/g,''),day=date.value,old=routine.days[day]?.scaleScreens?.[key]||{},changes={},replace=[];
   for(const [k,el] of Object.entries(fields)){
    if(!el.value)continue;
    if(k.endsWith('Lb')&&!units.value){warning.textContent='Choose lb or kg.';return}
    const value=Number(el.value)*(k.endsWith('Lb')&&units.value==='kg'?2.20462262185:1);
    const level=Number(el.value)===data.values[k]&&(!k.endsWith('Lb')||!data.unit||units.value===data.unit)?data.levels?.[k]:null;
    if(old[k]?.value===value){
     if(level&&old[k].scaleLevel!==level)changes[k]={...old[k],scaleLevel:level};
     continue;
    }
    if(old[k])replace.push(compositionFields().find(f=>f[0]===k)[1]);
    changes[k]={value,...(level?{scaleLevel:level}:{}),time:Math.min(Date.now(),new Date(day+'T12:00:00').getTime())};
   }
   const count=Object.keys(changes).length;
   if(!count&&!Object.values(fields).some(x=>x.value)){warning.textContent='Enter at least one reading.';return}
   if(replace.length&&!confirm('Replace previous '+source+' readings for '+day+'? '+replace.join(', ')))return;
   if(count){
    const d=foodDay(day),prev=d.scaleScreens;
    d.scaleScreens={...prev,[key]:{...old,...changes}};
    try{localStorage.setItem(routineKey,JSON.stringify(routine))}catch{d.scaleScreens=prev;warning.textContent='Storage full. Could not save.';return}
    total+=count;routineSave();renderRoutine();
   }
   next(id);
  };
 }
})();

// Measure the overview only. Expanded panels retain their normal reading size.
(function fitOverview(){
 const main=document.querySelector('main');
 let frame=0;
 function fit(){
  frame=0;
  const expanded=main.querySelector('[aria-expanded="true"].section-expand,details[open]')||
    !$('workoutDay').hidden||!$('timerCard').hidden;
  main.style.removeProperty('zoom');
  delete main.dataset.fit;
  if(expanded)return;
  const bodyStyle=getComputedStyle(document.body);
  const height=Math.max(1,document.documentElement.clientHeight-parseFloat(bodyStyle.paddingTop||0)-parseFloat(bodyStyle.paddingBottom||0)-2);
  const size=()=>main.getBoundingClientRect().height;
  const fits=()=>size()<=height&&main.scrollWidth<=main.clientWidth+1;
  main.dataset.fit='normal';
  if(fits())return;
  main.dataset.fit='compact';
  if(fits())return;
  main.dataset.fit='tight';
  // Recheck after reflow because changing the available width can wrap labels.
  let scale=1;
  for(let count=0;count<4&&!fits();count++){
   const ratio=Math.min(height/size(),main.clientWidth/main.scrollWidth);
   scale=Math.max(.45,Math.floor(scale*ratio*1000)/1000);
   main.style.zoom=String(scale);
   if(scale===.45)break
  }
 }
 // Reveal user-opened content only after the collapsed overview has unscaled.
 // Do not move the page on background data refreshes or when a panel closes.
 let revealRequest=0;
 function reveal(card,panel){
  if(!card.isConnected||!panel||panel.closest('[hidden]'))return;
  const root=document.documentElement,bodyStyle=getComputedStyle(document.body);
  const header=main.querySelector(':scope>header');
  const safeTop=parseFloat(bodyStyle.paddingTop)||0,safeBottom=parseFloat(bodyStyle.paddingBottom)||0;
  const top=Math.max(safeTop,header.getBoundingClientRect().height+safeTop)+4;
  const bottom=Math.min(root.clientHeight,window.visualViewport?.height||root.clientHeight)-safeBottom-4;
  const available=Math.max(1,bottom-top);
  let rect=card.getBoundingClientRect();
  // Prefer the complete section. If it is taller than the available screen,
  // prioritize the content the user just requested, without shrinking text.
  if(rect.height>available)rect=panel.getBoundingClientRect();
  if(rect.top>=top-1&&rect.bottom<=bottom+1)return;
  const delta=rect.height>available?rect.top-top:rect.bottom>bottom?rect.bottom-bottom:rect.top-top;
  window.scrollTo({top:Math.max(0,window.scrollY+delta),behavior:'instant'});
 }
 main.addEventListener('click',event=>{
  const control=event.target.closest('.section-expand,[data-day-index],.compositionMetric[role=button],details>summary');
  if(!control||control.closest('dialog'))return;
  const card=control.closest('.card');
  if(!card||card.parentElement!==main)return;
  const details=control.matches('summary')?control.parentElement:null;
  const targetId=control.getAttribute('aria-controls');
  const wasOpen=details?details.open:control.getAttribute('aria-expanded')==='true';
  const request=++revealRequest;
  // Run after the click/default action, even when the browser defers animation
  // frames (for example in a background frame or a web view). Unscale first.
  setTimeout(()=>{
   if(request!==revealRequest||document.querySelector('dialog[open]'))return;
   fit();
   if(wasOpen){
    if(main.dataset.fit)window.scrollTo({top:0,behavior:'instant'});
    return;
   }
   const panel=details||(control.matches('.compositionMetric')?$('metricTrendPanel'):$(targetId));
   if(details&&!details.open)return;
   if(!details&&!control.matches('[data-day-index],.compositionMetric')&&control.getAttribute('aria-expanded')!=='true')return;
   if(control.matches('.compositionMetric')&&control.getAttribute('aria-expanded')!=='true')return;
   reveal(card,panel);
  },0);
 },true);
 function schedule(){if(!frame)frame=requestAnimationFrame(fit)}
 new ResizeObserver(schedule).observe(main);
 new MutationObserver(schedule).observe(main,{subtree:true,attributes:true,attributeFilter:['aria-expanded','hidden','open']});
 window.addEventListener('resize',schedule);
 window.visualViewport?.addEventListener('resize',schedule);
 document.fonts?.ready.then(schedule);
 fit()
})();

// Support dialog: external script required by Android WebView CSP.
(function(){
 const initSupport=()=>{

(function(){
 // Original provider QR crops (lossless WebP) are embedded for offline/native web updates.
 const methods=[["paypal","PayPal","@jkharris27","https://paypal.me/jkharris27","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"],["venmo","Venmo","@harrisj1122","https://venmo.com/u/harrisj1122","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"],["cashapp","Cash App","$harrisj1122","https://cash.app/$harrisj1122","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"],["zelle","Zelle","+1 970-948-2204","","UklGRp5MAgBXRUJQVlA4TJJMAgAvcsMrAY1AbNtIkgTX/idV/gF3z+x07wUQ0f8J6Jz2wnht5LPq6nSfY8Y1nE9yboQkQTIBkCTr9j2hz2f+5Pao56tb07avpLt96NtO/q5oD9sry/nnCrsFxG5hoNUWxR76kpN8GQAB8+UVu/5DpfATrXndf+DWkOf9vt0NIHG7+oDTqr1s6keqDtztXcov5F0C+Pnsxv013NgueT5VfyGaH1n9lXXCspIqE2uDk1XiiK2yjpr0R5GhlapFJUFM5wOdbjUtn1VXdzbpLn23WKovzZWXVNut3Y3tuIuVxIzOd0lnx2v2vIIjAvkE3sN9SRnFi2tN+S0IWFqLFCbMRhDFVQHFs8xk1YjMcA5Y61Bkcgi4g8PIDFFhyXPAKZ5FqVVMRRUGsFSXqDgyGQGcLskBnkQVZU35Jc5RYQsGlNl0GUfgHKG0FiHOgZmi66bgOMFDdnA2R7Zg4IDheE0c48EUdkGFA9QBrCUlqOAIKoqKLDqJxyCCS8IJURFHFJaUQWE4jeoqBC+uNQUoETmFwhozQTyJygYhqAgqAsGOa7b+Z5Qkr5v3zVQrqIW6UxyrUIV94kENVft44JSdmBzuFMVAorDVlvyKL38CnUhuJMmRJNdfuhMhnsdvSKFRSOSxnmIdtbtv2a1tu1YzyBm2nggvHF1NwOnTcv9FuQRIAty2jeb/L9y+OO5t0xsJoP8M3Ehqs0dnKYLllHyBIMDISPKQx8mrK5FlaMDLRBD7lcoLyPVB0M1SKPlaWjCys2UcgVyiHLtEyddkybWRozwm9dlZyiSj1ixR4jX52lw5XqdoXa7H3sbx2liJVTK4Yt8lS+wSmwtHiXrsXlFriX1iJldi7/jjcr7xI7mSK8fM7XHil28mpnX6Z3NOoE90CTgwBwb+HhgxaHSybg43B3nLQoVEp/EI/xFBAGLewNuz18UQgCDStkdNNO0EoCWaw295i+gNEFdsNbkWwAxrG1/YyODECPABWXup27CntE99m6ZrNdussgf+MOTak4EuifczsFtxy6TELp3a4z59LpBN6018zHgTTvTdxghA5zoHC1iwV3ttW99hVOyc7UTLAH60z+ldGAMx8U3900gL6ADo4Gfbph/c+UzngLB4pqVXcRmTeWYgHI9wloBunMMprVJMcTgZMAFc+KSwVYAPk1XBhny9Czgn6iimbKLu8TFbKNNC50E8Hm3tgM3eHriaxq9h8By8SbPNyVIuL7NN32vLXQI9hkLzev21r2TTwEnv+FLBtTjVtZsIpofZaL1LTK4GzO7GUgKDZ+T+sOh4M8WCD8kenvLE4QXdinDj5lJGIp4t/yIg+kxi+RTJ4Y+y1QgaUd2XH6n71svGNvImEonyV/M1bGHCyAfodr/5y9J8ragcfcaHiX8+TM3MgcEH2aPUfcTH9LuJVVFp5FnfXdrbOPZ2NstdJM6axxbJlaxZKLlv1D+VH7USi5VAjOggAgRIEDz+vb2/vX3f1bsiMI+DtpEkKZnij3p3+5k7ABExAb6eUT87liOKZSoBEpKQ98KfJxurWfnNPE2CtBJIICQOJgiJo5n9WKXawwq9+k73JrsVe1xs96LukjX7O4IC4uQ5ej4nLnR25+7off3/Z7Mtx1FyTpM11rhly5bddsvIlt22bDnnnNN/kMPf4Uf2I/8FOeecZcsz1lijGVmyZHU4djvMjGY80oxGubvPeXBd91W1dzttOb0Zhm45/FiOiwt66EYOh+1yKIrC6AwMzRHHuChwOA6DaNrhZjnN4oOQWwzmx3Jc3NCY7nE47C6HotCD3gxMc0Q/qXLUNgxDtxxultMsfjCoGz35sByXbw6mDw6HLRa4KJMWA0Kc7idFOWljjOhG4IvlOOtnGtE9DsVymsUNe9wHgTlbbIeicNAeGMQRjbkpJ20MYmjkcLEcFxeNaCHMYg8OxQ2L4WAYDkfboSgctDGDfJoG3yzH2XbQtpEguXPMnj+l3wgEUthqxwRwfv9/uRzbjjfTYYYwMyf/x/1X8xcwMzPnMPPG7sGCWrVchudZyvFb0dY5o596Zj1hbm3VYLdKNQnTgZLDzLDUwa1PwMrop86otaQwbW3VxKrgHoWhnBkzLPWs9ZuEk496Zi1d2qMO1MBy0OFcLjl4+d7ZI9/Z/oW5dNlaUl+YHfDEcnjEUPLs4ij0qGetJ4xWB62SrIhzzrloOcycLHkHtxy0bSRIzkLbJ/ZHfIugbds4P7Tzp/TGBPh//2/aJbdxruu6l2c9a229cvG+/ZT//w9IftxX7mR313r2Z7uX6/vDWep0tzwdFbN8YBQ0QwicpSPZhtWC0bM0jAeZK8s9C2Fcs1QCgWBIzNpeynI5QmH0cIw7gu/ZH0TgLOJAEOzZCOFYxoFRI6Ni3GPheJNVIOJVEFoIvLSXg+BERo3RdOaBULMKDTpSINBm6oeOxQZyaE/FKC+E8UBGw1gZwhAUE8oZpLJ0lnZyw6mKTQg8mninhY6nJwQx6lkODJ5MGs6ZUTqLOdMgxsQQhOAlDYFloWM8sxTGtJKKofYsRIMzDEEQIxuT8sIIj5eDQcED35IkOZJs25aImkdWzzk3xgf9/zedp40xhnN0VbipR0mSFNu2bcshMltrfYyxYMNl5v//I4bFa885R++tKiM8JsDz8v+uZUl39frj3euNvJf+/7/ES8fIe+/r8JZrRMTakYY6qZT7cqzcYKsVDEhByW6K6AST6GSrZLKxWPLem0n0kh/ybrB7wYRslGxShMxiIrflXpnj5mpW43g3iN7mB8fK/UjZYJKSbl2X1CUai3ltXFsU2ZmsXjXkjxns09sDjpEP8tpgQjbq2izYncW63t/7Uo1J9LJzrdxg9zaDukZ2k9cGE3ajekmRncW6VqaQO2YSp5c4aNtIkJJ5ZN9H/sQ2ExATQP8v4D15b75Hvlfei1fyQt6d9+MdeDXPgdIrM5RwhhHGgFL+sxhLur0xVwENGGSaa1Zxh/Ww3nyH28aGrXgxhdG8wR/0/wQ+hA/lAzj5MbyEj+VH5kfjo9H9MMjn8XwmL+LCS/KOfHd857wbbXXjsZdRhgGgtSYpShkKYqiK9joBD1kBppiomtKSfOEmClcY/Umc+Qg+ILPnTtO2ryG8imkIA3gu78F3xHfCm947783v8PBBmrwrvl6OUZqUZrwi0ZGTwl1OUTwobqjiAStP0qozzFopkyLChEsk1KjaFYBXsP2JfFyq1i+m2kofxYfx0DPNEhL5vbh+43d4f77m5RvX2/tIObXPzY5KLzWQ5iRyI9kR3JQpsymsKH/plZXEXVkwg1KKgnZaZNo8kgMOF4CbQlwB9GvCWz6Ol82LjkbfIS/l5LU7J+/UuK/Z9Se+M74DLr8T78zdraqVxXPyvJEov9YAyISgyxr0W2UP+e446KJy2ISGcoVTOsaDJdG38E/WdLoZbs4kh4PgigAQp/cdRNq1d6attqfTj2S/r+vfMa+7/Du8L5NJ1ZASSRYl2eCMVEN9lXqXkqJzIWt9dkamCzu3G/9EB21+Z6gsBJKTNz3H3ff4A14iwBVCA88ZIVf3Tl0Iux/MlQaQgTTLTz/77CM31ia5eU6ugijHBgiD4C4pHXZRGrmv6wgKrYK2zzKQCM0e07hFptsyJVJimwN/Dx9leww7xBVIJajyKbYmTX1l+nIigHgnvlPeh8t/0oshPqUHr4pSbeCFtDXM2px3N/gqo27072k/DIxQLMOhLc+p1ou1Qm7tHKn/5XIPjbqaKxadlk7duxdePh+fD+cTSR1cf/qzH3l/bshhr8LHPAHC/8BRE+FlKEA4CWEQSrjTtfp9q075c43UJs7WotD2VCON7EFXtQa3REzlZjIMPabnMLvBFU4xv365fWXqj+bRmGHyHrwPX/OBJ85GKbVIHNdsjIqvIATbFV4eLoMRwnGCEJMayoACt1UgueD8gjblzJmhfAy11+p18bVv2viONFx3TNZTjS2LrTi3NE9MJ7yiIaP5C7h8gytXdgPMn31/viMeOeUgEMe+QXj5ukK5fe/SBwgnBWFlWJBGsnbZ4ZypMJXS4VEmXeNztZBblkOOt5SOpbNhNiivLr4STzIrOTRyrBfBFQtAbbz+yMGZcPIWvIif4wsuvwsp2uJYlDFajxGMEwaHGwpcXo44UZqhMXbFXGxPMCoG2LauswBgC7QBFgUBwjAI/6BDG3WwkhUJGsuYPgNSwB6SepQKI8jgMA4C+yZPaRxFGIwKxwibzTCcrEZcBbAvCoFma5wAU61JCJRAZeSYvHmlfVh6UUJLM2/u8bh6mPr0yvJoapG2harEknHgyWXz0hS4gvkcQG2anc3+0RG8mO+B74brAd0HxyRKqSAI6kFrLgRCHA3Dw0dDzRuAictHAyGIiQ7FC1ETLdQQJ2OpgKPg6FHEcQw8l9HVpRpQVfe1mayGOHvWC7LfwFddq2MkkxFNByFDQEKFFGxQDRMy09NaT+OEDgOEIYIwPHp4md0QiLlIJiUI4RGOjOjw0eAwAkCisNm8yUceNhmDAJgCku1rJiyoRjwIEUYRTvHO4SgIz/qhuTEWQYgqkomFAIGdH+DsHOlCdmdIVDCvDvkiU9iO48OvbqVLI53a9ga+K4VudTYC3YwromrvY+192PpByFx/x/lOr++SSRASx6BKEWowvKsCXBIx4QvfsL1bRBJhCWNGFrIKezFVY51lrF4OGkAI+ExFVfr04zpH3y4Db2cASFpjEEDsUsWzy8f+cMmfWzL2MlXmf2JvqYQ1VSBR1SU4c0Y+LI9JUI/8AbOty04my8XBu2yN8UKgOhaA5naFauefJq+fKC05MqnZe1lwGEq3EUMDQRgiCr1oKLebhKzHvshkp1jT+zC5welbHK7y3G5AMUWkqmIBEJLUdQ3F9/Z3Mn+p56U/bdmC5iNehtVkIgQBhMniM+TDb/zpN1+bgjYMW0bjpct0Md8k+1qrnZkrdQdhwhZTSTWZEFBNvMpNc2WWueEebyXhaZoKhtB7UC5b5yoeWbTbSPzzXTkbTrPkCgk8+fy596686dJb/8iXXW+68Fxajk3bDc1QqEaC8qLMXd6r2C7zVdnPSBojlfaZcdkgF2Z8ZnA6qoJLXH4JUj3C7suM0IPiyWtnbegjk8wdRsSqeBS0LpznkBpoFUDpdKn5ks9cC9arNA8jZBuF0Uk92vz5x2C++vj1/djlnBv2eG3orPOnxXmX7TKqpnVzpGswGKmG8VXr8p+ew793+roXIUKEYQgSAAIAJfO4+6eL908idXqdfzzv6196zmYX1ckJPeAVjveW++sl338b2U8mGUWYlzJqNa9jbQpEm8zN2c/YX17795/dfwO5X535gBwGJjESjRxW5HtdfH/b9l486ppn56yc7oQmaf7gQe+B9YhVCTs5F3Q6c0JRIMT2N5QQAkkTNCW6duFW4tmfushVti+87x6nU+cXDilDT1zLanL800YpQSQKBOEVDu2078wLeB/enXflu+ZlOXsBHZMoKDTgAT8oXzhJZe+h+8+yX+yiwnWIF9YsO9vOymj7xp7V7YcVYg9Dl5tGA0KNjAbJ1xuyv1NXsOZxnsq8MBeYICXueJDdn3OmXDWWiemFGx509Bj3aQyvYw2YYAWTTBF0vjTAx9D7688sO5724FWdnjV5r/HK3P6qSILq5Ch1K1hVZg2yRsIS4xZfzv/py+S/Pa//lqXMZUgiDB4QQAIh5oxChRwyWpMq8t58/7HVX7yRycpYPfP79bwseaQaTgaeWGHKnIH7a9/3PyqGCgpI3/ASGYRJsvsdsmgJ1PFn5v8m0gedf1PZv/CYYmL7cGL+raViC+++3gbOkSzumN0NeRiWwsGgTAaZgapbnEN3k7d9CKDVdgFoMCMQlzLhq2lpsa1tYV/kJeuYbJlFuZy/ymk94a45TzW5LR2BcYVU6Q9+6fEd8348cO/j+SBi4hiFIRLq6BcUZw/f7eTL9yut7V3mmay6jZuK+GT2Snsmd9mlbDsOmZikIL60lD6KIHZ9DSup/aDIvQblDz/Zukj9gOB4AfywID/CtCraDF3lm04sOCxjbzLv0IQjNGrJUe/AOz+cfQxWvk7jSuIrq8mZrsK4E8aXQoB4kkiOiicnABADwXjxhJaAWm1SyIBVT4okVYqeTy+daZusAyvshQH9YcMbF+dZug8nLnnnJz3vne6oMGjUzpZCh8VmV7KsyPd0bhs9xrliAFjdHpIQxBP8eUl1o3/pnlWfjpiZWubCgHLkQm+HLX3Y0TKcD7+G9QjADLY7ilD50Loui7uKAbcEt5XJsfkc8YLBcliGS0663OTceSiaa98yKcu8JvA8A5bPeAvWZU7Al8zJIiOT6uoPRoBRp2YMuUtW0izz6i2MuVI4V1B4we+1n8QnovT4h8Ixal0hDIoX7u/bMUN/+fuQdxan1CsyKL/6SLhNgRnK/Akmr5STEd21DHQtZldMKsXC7VExw9tzfBQzx6D1WGM6R7QWLKZrfLJHZP4qKt7E5eo4ceCdHDPrcsARsb3Qx9J4Uqzz+bQu4hhYOurPSHHAxQ6u0MTYqbSbGotJE7oKMalsOeqkQBEQxNtxFGBiOQ4VaWynUvVRSmtAKU0KiMcYP6wDAGOW6oCCjsdTCnXsb1OaXEwxi0ufGonMd/jcaXHN8fvA8cDXs7TL5R65LNtrwTmBVVSPxeSpR9fIqcFnCYst7YDvXX2bWLYAsBIAa+pJMg4ACom2cIYtnmItwmIvNofgqVg/w331oa6KacFV5z7kDPfLgTVMYiwDFjSFHnQMi0orMt/4thG9hcQTZIyGULLzatvxi2sx08D2qngnUtBExaJw+KR0nLrkDuPOZzZUNz9uvm2TYprf7566lrhv8lvGHCuZ4R19xYTn8rb7+SRexQvY+kg+JMcq0ETOVh1S5KdjW0uXZFtdIN8xG0MYdVT1Ko+p6Bk+ZEMXxQlqtSUKOao1VcSKqFU7tv9kghh11ajeKpCE1VUm0ARC1BoxVpAo6AAxpCSz2tgrSm9411wie+o/X9bGiXlzZm5njAl65R08ltg/4FGlJTWzn8Qz6eXfF5/kFQLIyBn7FXdVuD3uLMoqgQq8fZMmJg8tmnGkigM0W0CwugAATFRlqBm+tWpU2Bs04mDU3oYogFqNJQAQRr5YbYTAEQLJfAxoJe0g1qhzKoQCVMQRgoWjiMe79a6YBWp+VWmFQNUbaLNmhhCYERBaKc8xEBdyKNYK3LrWCLL2oYqqFL6clw5eXpxVCCvHlZmPet/ujt2wiklODpwgH1x9tnPqOBeCMU6bP56/npUEVG2eiQZHfKAwfhhdL9qclbJSTGZjcn8IDdS9ckwhuT9nEJW2aC2hmYgm13ixN/NTyAHDAJGotT/RBKhUKwbQABDNPpEKV/DSaskHYsdc74ukkgtSLVmI2JzZMyMugZlWggYJAIutpLEaIz6F2bQwwpGyIn9YGtlpaotOT9njGgafXVRl5YQeWxxeLRm797EzN3Mk7SsopLT7Sl7I1+Ta/RyrSHOWNTfTkyF+Dm3ZP+i5z060QZ3DWPc2sv0UW7PqJUo8ZzizGQ4zVyo6ohoRDVjMT66lYP9JFctQ3X1KI9aHVV3UR0XJCi/wx9BcMgOAr+RM9R4xEDjGGEePGgtet4IFyIkbWxtiBBdZxKIWH3HOgoyqQo4XxGq/HNqYq0gSE25RlXYmyTccHuXlSYCjeOA8R3x1OsKv/I0lf2UlV6u0N081JFplAIjiCBz4o7gVzuhqOKMaMVvi+rYPafJrQn8gA7YUIhYViSBAEIcnGqJoHUUSxcFMHIOiE7ICcwTFF7VljXei3g5Z7U8HdSwsKEZrvRDIwB2+mxeGBojjMXYKQCDhWFNSreOoPnyDgNHOeZ7DY81REsSxlsY3Vs01ETmL72spz6yd1d1kQ/vsba2HC+edKlt6o+c4x4NTNGLD9019l+Q221KLa2bxSGY/Wyjn0OyzvUeWBrE6PiadBLXDf/+rYwoXuWqNQxK4wxIpuW6d28X3075fnOtXMXUTN35W6YjyLPu4eLuC8tTaW3Jvlp+lsD+vRTJqb13FnERM1pQ/8pPZ2ZlrglAjud65p2sepd5swCh+eYSnajj0IpZuyMLEdlR2jCIC6IRvRZoZ1ujTJOL6zjOsQEymfo+ZZAtT9G0edWGfH+sGGb5cyt58tIfzvLK50uFjgn/vuX5TJq+uKs3dO1/8RRGKdOgHLYRXRER6FXpRvR+qdayid98shX9vh/vt1n1aTc6+IMjYBsfMETaHrIvcjOWt3LAUDIK/cIVVpygQgAZf+wc/Ry79obXmcXydGGaAQRPgZUx2JOo7S59xsVsbo593e8mHu/TlNRyB1LIJTSNO2LTIxE1GI+IsyOD+NwUlgeUD1lUmX3+5tfPtWGc3+Dq4g2CAiXIZsFUKCSntLHKTrU0/McuOh5Y0LwMA+BaV2kG+0wU6Dc9IYF4V56YVj6jixQkAovCHlbGvrpGlhFRwdcQxtn6tvZeavZlfVTHDhBM5T1hrb8hn2Pp4ZSLNfgWq3pCi7Tv+oCZmZuNIJGcPyawm+ZJUZX/4hIXhq+OUP1J98sXqLLyBJ8T94SWlvKzXWfDTwqOxsWIIh+qlP7XXEteVYfqNVTBbZIyqMYqZN/GDkiwDLg1lz9Po83CjzaBA5Y8cfjcn/KGrZj6EUw0X8Bd6bKurkHayTX5v8gdTvC4971T3X2lSvFjaJlzoHxr7ZD77v+R86w1SWexTJEwizrC35sw2f+b2N7LTzzEWX8TAqTIsf7jbrTxpr4SS84Pt78znIzUyaU4dqPEgHgMIYzO07te3zddd2ijbbQootauCP68oRrr9S7/Io9zoFYUdb1Lx4YX+SMvofeqsry+u8M0zHOPXpHAquoMWR+5NpjUUS6hc3U+h2LSkuQUCBmyN5WW2nAOwLJYn3MgdiS7pd1lIft+8uWyel26Z9tdk7DtFd9siacPXw0F/8x7u+SbOs6snN+3tlXvbdoTLmNp4eEnqVzkrq/cFng5m5/5K6QWCBLiiOnsx80fy/RyzYLka+hznvbxl5pCYPMobvtnrLiJmOGIZbmhtWJQuzHKoOyhADXLgZpW6tub6XW5Tzkh5OltnoRWsbbq+4w/UQvCrhw+ci1LVfyDNGl/dtAMq4n/mVb5oYSElOlSneZ0Ac2jEDTIBXGvbcX+7kiHIrtlMqhb9vj5X5pw3mDt8h8B88wyXWk0EUKY60shN1PBm80amssMMOLzMKwTwVeVWKT3VEXVQt3PwZ1QKPxMrgmgyEUOGpakC+UDPcUihOWFAG6fClPpa+cQuxW6j0zqu/VOlcEBtkd+8N1jvkvYW5ROnoLKmmElJOys76mynb9fETCKS5kLliAp+OBhvIV5RodtB8gk2sFFXpuOnrRdwD4rRtqCwVVmkYJfVKbO2fYmQo7p3euQXvJ9VNFv3/owO2CM7ik8wZsx6lLEsnOqT/UxF+MrKrKG6zthF6mV8tvBB+edZCvqBR7i06LzKys7i2+LEAYH70WOnaf3SN691stV8P/dH2LUPrfK88Nd6cfGw8HJ4H3bGFnLZy1NGW+it+Sjvg/FLtve5g85WasZImi+ZZZLcLPTXxdHmh05HXhbTD4hVJszEtspS2TDLiY+TxNwYgLVj9UzniLzzMQfbeJNE7km5HqpdvzqjT16jjYwcD2ZK8Kd4hyf8AecbFX646XhEuBtZ8QSHDeppedmzzO5IJQgAVWewDdAJ3/BWhKPXo0YCOopbgD9aqHy5yBoQbl0Jys3p+QxKtawgj/MkzYGxCg9biYWMyhhu4fThwvz4Us5Da8k17Gfppns2Zb14ZGs4HkrIr/U7HWPyOJee3qfVFZY0n7w389scq84FBEANa2QgiaksmS3d83a66FJULXOuFGOBpzvQvdsLJfST5iqH5S87swxmSA0uKulK44OY1Htbyy4qP/gn7c1uo83ZTjAc+Hdvs/scz6w9u8un28tnSskIKTUpdUM2MqmP75WdxGyEMS/vCUgz4HxQySq/z2Hvkl0uXOI5dmUdWiLvK7/pgNmJ5OY1QVZALfMijuIJaAJLH5CT1Okr+qUxMF3mtCDGipIaRHHbwAdDtzPD9TyylPB2GUf6N/qQMbev+Mo5MhfL/tCLRugvLmW+S8nwqNLJ6JQUsSmyrCy2zReanxJX3JHDoa+Xrz9vYzNi54ZrjtPqzxphRqDPuMbbyik7sR0TdebVYTI/02LFrH7SAyIqtUaiEj08TeZrx0ykqpQxSccim7F3ZFAbWo+U/ej3dhTdlNnpVlmHAc2ZGenTcb1PsXj4vGlnDTBlF+iB304KjmJgp1NvNS56/60ggzcE6wRLpxa8WvUOv9EQGknu+dgek4HrUFducR2/iKu5R1iPfiflyshXbEjWM+U7Q1UF9j1duVxH9Y66GKk8agv1f6+K0MaS6Yr+5Iub7yKat3Whbp0f5z20DpZqJ2WXjAfQB28j5YkH7cIam67sqHOXmFhhbpP6oR/FIACscgCE4WcZtRA8JIZtalQ+KWbBxnJg391x12FP0NNKN0OZoVNOqnYLozhm3O4HW3yVmdKON3Q5bsELUxrO7V2s7iTTs0uUxhI4pEKmSEyBgoQtYwh4Gw2DWlxbBhb8UfHP5utCPQT/7iJp3SFFvuYtQ68z/+R3TbVfxeBfJeoP+OOzrf7kEXaF+sp5fdlZw7c39s1mPoH5+iIe9nX6et7cmzlHsHAE+IUoosYVFDOfv4x3zkt58JgFIeDDVFaq8tKVpBIPYdOdmpPaW6zQiiHATXKGVX5AsEXEO/qgoXX/HsumPJHNym3RwUIFltqu3eRT65vON0f2Csys539EvzD0p8lAEg+lYRalxpXim5cNI4JyHXurM8nztl6cwN77v+1AXZy0TGTBFLQiPuDypYXmnRnE74iZzzSwtEVRCzBhBrmsEKu0wx+asYriHW7EMB+l23fwmpn9/snIR+IPlu0ua/1sY7p827G9F/6Qw5ppdj7JaEhVBkOflBd8b2/gbBms9FmfkFEjbQ/4i9/oxfmsrLBMKsf6uvmSnRiuj/iN71U+8JtPNl1pR8i8Os6xnK4sr6wAw2QuaR5rMqkXejp+2f6+ctt8mVfsLEt0dIuEFQ8M2t5imtG5KvNJuvgoq2K6UA9Wrnd20Rnz0vy0dckQq3dSWXIVSWHO1XZira0iNUibI6xDhiPAPfSXxto9KktHeKtsOl9lchet31L9zoP4x3BLjng54tVdZESHY/8USX+8VMwuXRyQ0HblI79fd0z70q/Ll3zmOV31/sTXQrGlC6WAtf20lrlig/2ueH0HMmF5yNRvFz2eElZRbwY7//j0cfTd3KS8qTQ+8TzZqmNgzCNl0j+4Ei2MzQGDCtVglsV1HxSOvfsyb/s5tue8rE7Kze02jl30QWsa+JEM4+GntrFp32Q8VlrnBmJDoazchd/xkteb81z3To4D0ZBkpZBKAwABYPW2VZnUeEBwPxJj4Y+Kzxp6yr30b7NjA2dcf9Xi1QXh0H9ZEfCsHqqDO82Z50p0jDAn7JRttq68JEVJNGI2Sa82/Mj57lSGd57+Z6iS0jVu4SHZ3McKkldYXsAL0UsGHbOQmF6QIrCnUsgT5YEjNyrilVL5vfP3XjoeLIF7eEmaIq28Q+fIe72xn/22EZ3DtzWtrLBisWTRMNkWDLfLi3SSy+510mvGMFvG5ZYc5lAf6OsMNr3hGtEtP/M1JVGO3NavHWS+AXF6WOuNmQ4W4IyL72OrLSfC9QEXdn1ChrlpKKe/078jWOZxzsnssgccceYkK+OJKe0AEWSatMiQj9hWfA53MWU5NlREhHmgdB8ynyXQG64P/ur3d65LOTzi8okrTESvuud3beu9Zb5MxKrePLpZmXKNTsthcDFXKXC3Bl0y7Eh9SXqZmesOtiSKx552RNkZlMWl790lunV+lQNLRzeeu7Kr4vLaTtpe9p7dexFwyhtyUwwf13vItkZdq24qn+peScyYgtgm/vhK61XZ1jrf2RdmlKMqYqj+x/r8smQW5ddWoikUCymLaOSA88jJz0xnPqb8zq9sKQCwb/hHLHDVN624K2fM0lnbpouf7IoCTw0FIyTzlLBYyTpFrm7V+UOZRLe5LIeyAjPlJ2mYaVjj912wCJ4ud+rcSZczc9k0Z7MZv5JdpMyM0bB2eia705Q+Xzk44654SF1CMM4TGdVvtoIhuOHUQ6JUIcFnV5z+e28rSuS9e9jZjyz95BQDqcKxwCAwM5OwXWfKauRGiuCvWm+fl0f+ZJj+vsM/9lOEgoAh9djx5r1p8qf1ZGVU95Z9cNwjA+nHZf5AfGxD1YXNIoqnmKwzGnGEMQNRJ6ABgapYRaXH77sJfCf3IFV2i7RYO2WidrnsKwYnwwxb/oiOqc7eRrE/FElqlzWdgWnwfo+ds2VRnNpsfd+87MAddk/5+3uhRRVkkXaRp6OIIY6uoMB9lVA+VgkQxmTm8p+Pp/vn8tilaquRVT8trcw+bJRb2GnL3isIj7lCTGJXeZbfGgBOciwzzpcdyxz9O/3SrT9nIBjq9uKhToedffB7jY25kSv3eTBd2RZnf6PSzjq/unmnN/lEMr+LWAM+hswIcpDpZDpZZT156gzoXX2zBuqK2TD818ztczgpvzwO5x7uGcCSxboKqusgwyJmv44IrCCOgLix2liVaIWRM5J8Sa7nwwZFZWpkn0W/MWPk/LM8lDL4y609lZ5fl+rd0dMRDfhRcElhrGTUuJsPOPAVBcVnDbTKFwa2SN77XKa7XR6G3zu7r//etuwhH5/j0B+V4fQuds2KytvtWOYXeJ/DZdnLbP7ZXtIFTOLcVE4YdclRMfUDR5ZiZmqd4Eg5Dz1qhCpOF1AerNnTAzsSvogE/sWbs4v5NmANu7LMup9OcXf2Njlep3xQ6pP04F6dsBOdngHUUFXMM+XDti26i8nSX70Y0EvKcCkTgEHBSek0Gj41lMXzrHS5XrntTO9rvYG8VQnKM6bqObs0qFT9793h1fuWfxDxt5zaH85Q9K/mbNbh6zLigqFinMpy7VSH3THkG1hppe2FGG+NhS9rlru9jq+utk8L4bkGs0sXga+YxaAEN93b9rUJP7XTkz39vHJRqEtw6Go49mLblSktLntPGlwLtKE1AESsoLAVelMnfqMnBu772h90PkpNf+GLhqHX8roofYSoyieDn/V3Fpniuht0cq9d2Fkv5hkpC6liVsFHf8z72XNlKyN6g/2D1X1ttuaQNbxkosYSGYglBcByUqXhN9P+yKjKWQPdfSddJfG5tmcD/d5VIQeF9NFnDWcNgV7YvWQzBFIbjtsp0bXxFmm7+aNGhoMsycdQxPn1X0utfkcmsilJv73sctjMEIbGFVVlZY5dGUEYhZbs+Hy3W37Iwi3Nxs0wlqviF5pP+1O7N7+VH5gVYjKivLLs/vM9z1XW8Nx6A7CnUy+YJMiQO2CqxONhOwOk+bHm07/MfqvKopgEt7jqMB1NZ1ty7Z09nVLDerP1vx5e+5YZWCCzucd7btdVvo9Q6Iz9Ub04I8z23Pwq2VZm62oz2s+1FFWm0cJESXDUrisOpPmvG3MTkq0h14DzopxlTwyy5HQ70PWk239O2u4MqCy4SsrGUi7SDldyyMCTKh8W33La8qKbfV52B0qRVCMVRGNPcXY/fZHoR0O2UXVF5slray1RU6R3C2kXmUxvkLtVaZMxB6mWE22DW2BRD6et8kfSE1YIWI7drVLOqc6tNdlrZ2do+rlNm3EWjT4fGBg9Rm0rZjn+eZ39/LmLhhwS25AnMqNM7Qujc6TlyyKswNdvYHWHZiOvZMbvuJqB0TJI7eSDE07rf16GxfCIubDTInFj731wj+62uk8k3OapFM6GDi0n9YaWrywHBs4VlsgYMyiZz/B5gKBAjOaGCmFiHnZIW5SqCiiFr0o5X5gDNiLiq9/oO0V7JEtUTC/5pcGk0Y/oiN5yWixIKYq98TDTtxle+cGR9CINTgtAMsbYMhLNKbAC/qgyS94Z4VSarsn6Xd2DFPDQ1y2VO2lxFDIpUkXjCMv6EedQa9c8R3SMYBe5/3bf1e88rJ9OZRizzEy927sBmmXYdUiBXmIlRjOh5AGrFmTtR6WuMrxRNufp86oUJ+2EjCEnFX2TUv3wehur/A5hI88erx/gD+/8NOvK+IQt8kt7aFHf3c62LXa7kuuVxaJEimKvjyuxsfAHDFyRFceynCAKpZnrOR+ZIVu9tZRsKgZBQf7v2MO8NnZSYa+2DJ82llhAa4RHoTmaskxybnDuHqvNZ/HePDwp+/L7GDxzSdGvvdZKCqaMfXp3e/9+bjO7C3TATi+5/FkUGa1XjCQD1GDXwKiIMlnpgXWz5EWVW6VMw/Vea7rl53cuGJcgVWrJefz2QXPxT9yxFTHAVITtZKSueUYW1Wza2qY+nINCeygsnOnAmdggxqocOQuvYxvT5FY92LPd7JKonj3YOsEhiY8pnFXMxb7vLMzJdbw6W7b6QrHN9sj5IQwtN9r94YDT33nr2jzN+MOMRiI+uOlu1jG3bJDu9KhMfi26mOdj097evDZGW1eOLnTMyHbtFhfsk8KLn7RihllnPXudr1d6vO1efCULNy/T1U+Gqkc7bOTVnUXHnkx7p1RkNuU4feZ5inPNi7TVNG8siVLvLpmvnmlHrnQbf3ULgQaXAHZ/gFWXpx1QrBwiR39GWvrP8O+Ho5m36hn2bvl2n3cpcnaxfVhzp9qsrIzLG8POCRumA1uUQcndJIvRtRirrFEWeW1m6FaVqkwb5sdX83y9Wfq9VvYubzt3V55qCgjfcOcD/pAOuSr6ySwGWTcpGW3LbLld3Phx00adiYQSGQXGjwBEHvgppYNL+PpDLqjWTMxWLnZ4b92H1PMn2CWNnHBg41hWwdNd0TnU2tgoqb9ai12VSEx52RubwfZWUUp11mmRlgZscMwVX9AASGiZALwESxikgFcNQjSpsMvVyHRu+cxuZz0rDVMM99dmncWm6Gs2ugepAVNqZ1eds7IijrGQWhkPLd5itwnytTV8tjfwLivKt//Y8tBVbyVxNDyK8IqKxDEtKYR1ge5l092X1mUHO0v1p79OYWb4rC2DoXRZ/+BmRq6JrXP909ZFHJepmy3Ws9fo9LaZr+8lm5+kfwCf+enOqpg9rP58Vr3ZmsNos7yKGSqF6NnyPHZj9otRw3mIdXqaZ6Tr61BW2ZQ066KIPm29bHyd26TJVKJZS9Jpf49beJXnOr6m7aUa5pli95C1ygZEYon23RYjHkdrmltsPfElH24iQ6az3/+i3ENBz0cp4ytj6QR9PzDa67vXjF7H+uXCyn64YTnzsS3CLBGFG8mwtMUKI8O8enx07/rz/DbxLndV+sh6Dvup1Cm762teIh4wZy+sfLLl+JqXtxm3UnRqmbZNp+gx5rislvvEYGfYnzNEKsKvyFzDh59VpLY+tKKOLZsx+fr9mY3TGmnt4VaaYdLNw4FlXAQP8E4GpLazzFrXH7uRlnkMnNAqn2M3PKf42NklvJzbF9zVOfOkMkOOX3qaIMYUgcqGhi43D5TDwTvmyJi2Kaeb7+0xOfKK3plM3U8NKMkqChOmTgd/tyRdZaoxk9zCyBni4VmU0C7NZjDPQ1aqBZt+M88qS7+pJ882esQP2C+ccGuHxdbm0nv6xQ1ieJAivcBeFc3I7tcZ02IkoMjTQf0ddyQpcn0Cz52C31WUExjtjwaYMpLlK372heSc2OkULgaw5XhaqvnTP18OK6zhbRumq6xJky7H61fJeiVffRyPLVKaV0mVKQfzp4/layZYxco5ilvvAFtef5TDGhIkNZC89X885DYm31bupEQKdRCf9jgHn3GPHVjF8/2sQlQphx0Dd2BxZneMEwvpGyn/AUu5zQ+JZOWxfPEZPBGRR/kh/AEHeFdQBUBvH6D1tL0UwJj7AtKlP96gKjMjciAcPrnYFI767y4Me5yO7bVRqjAL5VsVQHURi8GaMpPp2ng5lTvyeyW19OdtGT7PPjnMElk+/cA/LuzbuNCNj8461qaSeD+LICEmblpmrs88WdaO+FBD+g9rYquScUwapIjdZApLuDRfyN20WloQzxEWz2KHJeSCxjU1qpqtCBMlcUQ2LXtzxhqmRiNq07YfiSN7YC6C5xc57tW6aH3FkdP7UyqaSZ8IuZcA8ELn2oOn703JdJhKzKvK3t7rfXJoLBIjSbPp8SD8vX4tFekPt+iEwdAHRpmGduZwpc1azONLUmyX8VwGm0Wf44AKRxhuGcYfUHb5B47MU4Lz89b2FHL8n+3vk2nGzb5+2hyT3/WN33cIZ1gLqb5TdHeUuo+hpGSGDouUY2XudPL2wpL1Qak7H/dbu1R+NLLj9Lise0ISo0RplveI02YKFbOlkiYXveZzHcbgnWJSoON1nlQmRT9KPJ3RSFowmTnPL700RI5k1M/mjrw64bX8iFSDSyBJDsogdWE4H+QFeyXRfPCEGVHWmjSBsfSHBzmLZYixvNPyw4233W659Xn+M3bEUxXq/dxIGk61jEx1HjUk44SQkSvcy37vb3POfXQOO+zzWP72RR55l5LKx/MsUJ/noaIxZQqZzjrL3r+WXP4f32SLB8Lhn/vXVfrcNFucpx+Uip+YOjReNVmC7UwAsMoZO5VTqA6ZV53N31ahvfdxQp0WmbS7Ikryg71dxsyX7PZGLYBDGMW1rxMAtWYEWvoT1siYrADvGqpGMTQZkWiUqM3V10z5tuxcyx4f+dMKyY8fif+ugSM3ppvS/crOWi9z79xNRSnwUYqVcRdsf0cyFVUJ5Fcv+LNyv23fdk3asq0V1wozjrWRuk2Ey7SxxMdXtst31RAFHDHLTiQpEb/yH3D2Xey5F355ufn4lCcj0s2P+7/7105JMa+PWh75iIxgnyg2rxfdNHimcbkCROPUljRL8xUvv6YFMrEROcnWpABMbLrEuVGG5cYFG3Bv+ZZK8em+kZKOblPiwjts3V6InHBVBLn6x32uxfkC93XEIYUssA6+O6UKi/Li+Wx1+hViwApuwC6ESJlUaKxLPcfZNaU1q63nLWcx7Muv/q8INx+IIlosIBd+fCZg9xq5b9dH5Rl6uk6Yf+8UsPo2paGz6/IJa4xvpNNZaKvPK4QDlQMrYcp0e7m7KkvPWMhOZ5w1u3lVTsrbrjpDEcFVAgDm+LRJjN1y+Mp+25NZlKWGA7ot7DRtLbpl3muYKs23ypSDhjIG85lZPCSKd7pG6YtnG+b/zq585T3khNQiwNFSnRplXbqfsCpGxJjGgYBB1BLwImJaJLLz0i9J7+2u39/JMi/F5BnmoYyKobfysXRM9Ape+qP5GsbmBXDq7iGmHJQWb9kwj3XrvHD3KnfcikmpPkaUVJ2a9apy2lGmelquVehVyPPr+L9uPjMtr83vsaNU3qn+uN+VxSQzSm+ZBs3tWa6JpRzU31oxIu6wirXLSUUO7daV86BGOP4rmzKdLsWZovCNWdmhKahcRVLj4IiobuaaJBexYhy2h60Vo5ZDLL1rRxtjb18IIKhPa+t9MTrH2+qVpdNGyK5YZFc+r+F407wfvaefj4HzYm/Oy+qcr9tFKcsiIyITWGobeUzLXZRzmvrl0iXIWt8Xbq9zSjkVbGaZ1puDUJh9tPMaC7y1kmVeINYnKYdnsdpPntCI+GrOwxXBE6KzlVWeNGiOC4c3CT6Aa21jjjxVQo4RlYF33Q4A8RhxbSlQS+TM86569lTW+lcGuT+X2GXaepLJ7X+nEqTvIwc3aJ7ZtpF3/Fxs8qfdz9fXs6ubI19U9paRPXvuVV8oMxLJ+qq7ISdixFmZ2gclj7uqDGjx47k6yZZn5JnvnQL22lWyyxPmtT/cw4mPzLQRv1gSnxyaJWEIFznTh43ozs3UIxJ5i3HcnJAKauzFmv3tXGa93lVYWNAM7d87db6Ex2INusrpiiwAcZTWf+O/IVHaSS9/ww+6fwS+MmANMTwiAPBKTjNov/TC7NHXKp3p23vYYYj3aQ0LNruzRnUUr/Ma05K8vPGfXAyY/HEmKNk/o7u6IMUuSrRDPNaTqODDkC8JM0GDGsylewghagC3eX1PwCFlRKVruE8TxePUmdBv/789KlDN6yigCR156xm/fCMbGMo59V8gyVcJWyQJdhPap5gpyw815lsf/tvO23nQd+fzJd/0F08g6D7whsYVVcvsNCj0dpwNy+rWRfAItJUPL2+/2T9/JLVJ39ngnHeQ37iOI4x5iTErl2nBJBjhaiJ8BXlw56vOuuW1xLaOC/jf3/phJZbMbTI3ZojD3cNZZ85NuR23MaMUSwxQQxJBLXPMHA22io8xxFrg5CDNTONddw+FTaP8R+25DG+Ofm5qJYbpVNm1FQzb/dZIv1viDZkw/R4rY0A38BsrqjBD5cXDL2Ylv0wgWLbO9jrvSU9R2KHQoCquX5XuJTFTZzxgL1lxJQsT0VEz8dx+OtJhgiNiJYc3Go0seEQgZEYRNCy2kUErFsiU/AkPai0+ESBUmLhStx07FP/x2Tzdomz/ppFTlUT+lHFg57rOyOlcfC3/4nMrI4PrxC1M8JLEcZapwZeCrPiR2cHxpVZIcgbwD99CJWtmqDMjJL8FOlObkhMz4ZWvOGZLOdJ7ZHT0e3MdLM1J/PTa7WrXkb03Fq3N+ywU5cQkrHPNHPek6QvjjuRzRUgsF2dSHZfmufw8Djqmb2cwsX1YI9MurqjJB/kqV4nnNrrLtMNiBeu9EpMEgJoANetRnmLbA56y/mKKbiw5tXO6ekCp7S/fmHbx4aaZgZYYpoFvG6/eZhdrRgsjwI1OAJzEZCkAStRP90OxFqtTxwDEqn0LgCnFNI+F4Y5cSdhiJaNJa34lD5jN8Sm2Qxf06CyrjCW7OlpbAoD9AShwZZ/2+7CQ2e7iPkfk4EiPHH511/xpU/Ih3smKKeFIQgVTRixbj3FGilNe5UeMMsAz+e0u+oK0xVSIkVVxealUwCG2s8YrmgC4dsFvZOxQRVRw+SyPVHokWeTSaKfS60mv8o0EL+IjoXi5C345+FkOFb8ch8445AD3C1GEKlUH2kB9u0JEEcBhLEr/gRVeR3SqzPCWKdun5xo2/Xv9i8b78PJMzfuXPeeqvdeY2BxtUIJqLrFSydsGY6cs6AROp4TK0rFLuyuPuGqSbVzuiusvDCNo1nBCqShUag9TMhFo4fOPLR7EUZY5TWzmDptYlhIfS08vVYHZ2dXxmODXy9dXQ7Z6se3YuT/Oc5ey/pLBU05cERxnFlbeNu/u7Q5c6TjA3Sc/QwsRBDKJyblnFTVW7U/a3JAAgAgJC8QtSvOamDsTUglV4vIwC2pT8mD2dGM2vl90IqnnWXo6qgM1RqtAQB926DVHQtilUT3jiA25IzvyJiNLzgj6MZXsYVpc5s6Rs8y4aDbaXy0VWnw8pWSz7ZzpBF3YbP13i+5fvbMupIojJFxEidlYTSbykyKppH4gZZWYCoerDbp74vyI/UDln6HWZrglbaTSY3+zlC7/ls8TZKSUqLXIwG4ensDo6E5VO00GGgpRUzEK8d6a0NdTSUKsVBxpxe+HfMDLZS2K5OvdsGu2RWGM0csrLEMTvlU6j366f+9zyRqQC7olZ5WGlbfdjTfEC1kB8AJV5uwOE09ewMqE/pYZ/xkyMKQpI2/vv9GMhsoSrsTFppwAq9BEJgDMLyuOpLnv4J3XGON1cJmrzA1PkiM2TiHZcQwf+13DwZbGYVs0FYeO5wTu79L5nO3f5DlvIOAGe3tFh9aY9OiEKEACgXnFpan+PLOXxWU9x/CPMnug08ddaYxUqpaAZud6faQvqeWLtXptn4YtBpxigF0y7+euiuAdZVO5GEoGsAediOIGWy6HDO3mxb6ZNrSSYyBkCyZAcrclU6Nf/8s5G4bHC+3ixXtjEJQZHhA4Ktarqy1MfCapxrt5JWJW5HqLT1e6/e4fPeL+YSetyspJ+ZVvOpzUC7/3P19+zNbuaRE2g3sTqmJjpYNnNWXhJ0YtQMsfaIS8frtnrNBuySUfGVCKJ0otkhhKg5WNFsCRIshLGkQA0PopYu4vNJWD4rw6D6djti46q2qaX35NK22WPikuRrK+URk4B/ZFao5xLLoKVf/SO7LPePP4K5zbncx50tsYjRdV2BIRokgpBmPUtJip3Zze/liuHVVwV0693e2Y8pmdrfV9OF6DtLnM2tZgK/olrsua55Nt36/pEOaGZ7xVEbtHzBjLpFYHoHRNYYVkvIplAlTe2SaGqeWaeLl0ehmjl8CqiJe8IHEWrf0BCxEZAFAAOFpacka/uexj4KLU+5xyvVnTWDOrlZ8pupyjEGCC1BRwmyVTKSd3eZk157Oy2Jgs/hULrVVlZDKv3NAJK3BADG27OmomwCySWhIltVHADGtsYahK8Uyr7DhMDzOvrUOiOdw15YdC/Cie8G7dJzYVX9Bc1d4hitlLAZ7tHtx2vYlqAt5plEZxUygS78Ef7QnaMcTzhPIQAXtjjURQboriFVnKGqYwh/NL1jafw1beei+PCoNy9bfKQBSkEUdgRfjCqlKcHSGpAiAs7KYAH5vSn+g4X+wsmDbFR7LM/FLND53i/f6+b86WHIXboxWUhqj3mgszw0fG2f6uPjKIeZY388t6QXfNuf/PX/2tT/eHfmFAnFBzJwjY0r5mtpe4i8q0s/bVc60z862msXLjCl3JSe36IaY0wyP+woe+5gHHu1lAsLpaTQCSqCW1JNH7GUPB8k/LRkJVjAeOmrFJTGVhsWImFIwIhIeauKhKPCqu+3XQATv1A/2Z/kU5dPL0R2aP5dlwV490cvlNZfcD/uA0KxQAsBIJrB07k1p5QTlVyvqIH0iFlc6w/w954rWdaz79K209AL/j4MMyKw8zHFvl2rbN0bf+Vv5QlFjWVQBIeIUI8y1fBjUeMYk4ipWmokUjXkIphqJYkWI842B2BXwVsQAUzia1MRDsLQwHnw+2LUjmMsecD37UcA+5S8uyVkprtDiIIJJMV/qUd6+RHEEJ8dI0TntEhwY4uleg1QckVYkrO+WhrGNEAOEYS4wAs7WaWCGKl5iyhY2p4zBucnXyuf+4cdaiADzerYyM0TnouAtlhWKFHxw5lNMFzaRLiVASJ/12E2a1uSSIQGa4sb+XO+MltE/LWNM3Hsfy67hKlbZrpG1IktKxUUpyQeDMTg7j1hl2JYGDvuQfZhPOwI/FqgYKmcBotuDhaTSw19zM8ICvDMPCxRL4va7Muei0yVgXtbmzr+zrbPMUnFtWSWASeakpzfAz0u9kPkjnOX0x3Rdx/H3TzYOorrjY/he9FW+dpKpBYcwypBjNK/xR35J3e8XI3F9UynierMs6Sv2wMSfq8pPyskQs+YbOeCGRRlaKt2TEnFqLoYATggyIIkJUb3NFWrGiXXumlWQQBxVdmbiVtUrnsk+EuyrWS1KKqyrPNK50yi9wXXx9MPVM7/CWvnZf+DMLvvw627bmXKhyzs98328V+YO9HOlRAJRRpnPb1gcXC8f6jiVzhDadcSexJbUrRnRnaRcUworlU8WxKT7eXhhnelc8M7D+YIxWdU1CcdyOY1rJ04eewgoClmNdP31xHxVStQ7PiISqZP+xKq8CBDjFljErj9AgTu7iIEowZsCRDIYGA3cRzMedk177wZo6/XtGvq+P8I9EEQEhARmGMAM726683l5ZzJhhhrbtVFso1JYoOnBWrLxWQVSky6KgpbnkTTRzTxy0Y4yuzWO5ZQt7YIl3mHWj9s98WLrgrqbSS1TOcCyxF5cJrtGHhgJWA1B6UqqKaaAYDQtP27n906nQbOQkfpXc5QTiB9b3beUXc57CjxRjT/tth4csOzqdG6+fpZNSt+dHYWzN+gNcJUQMJftwR68Rzn/UuClPievk+WTvEY2MToNvLbKBAsLGygpfzOx97q8yCmOTGlRbHirS5aO+PHgqc3CceUzohN7VVteQVfTp80pxtdVEVhur1dl5XjC7Ok0WuVbmUx/YhUADZPOOP6Rd/0TPOCsqbZe56ymxPzGWVJxYOr13ARbT4fGIXJbZI8pV7hSfZaTdY8vjdnkH1k//txkrX2Xy9eeaa5ZxWOVTvAojYnEUcU8oRaBmGhGDSnHWzDRljmtjkU7//1PMtyrwdCfFgPsSk//jk/yaqCZLUbfX2MDseHPTYlc8b7Q7ZlJOcVhh/dgtI0blZHdPmrMWvHGz8lwNkGnX9ajWdRRHBkhzcetf90Ehfo/Azsnf7pYG4xR/ya/5Vy35XoMDcvdll0fr6r8tc/saeeGGHiWWpCRiCaNJa4j1bZFISDRec7sBC1mlPHg+yofe12W+NvpH+74NFx+ZlwR4ZuZ68SLQB2YQB3pK8U78dCZmeM1UhJZqawCQ0h+OvL8fpn27Q2cnPaNXlFyluuCX+0B0pBYFM3tuN4TgGE2S/Ykd5d2Ge5ipXJROXPGBzzJDXkbCJNzt1a5JpWcbVPialVxRZ2n251OYXJegxsOIFZi9jSqO2Nf1lkxFwiffqlJ4E3OWQT352LV+FN1oOLf7bB6wHT+ora4g9tTlJhw69dorPBQmabEpD1ECF/HuH55OvWJH2bPP1GpuUjH2T2fff+Z7dYyyPjKAefmO24e/1dHuEt57eeuhqU3W42Z755nlDx2em+eWZXD4HyxVmVH+g+w9H2kuRSHa7cX4EFkUqVABDLKGSwqndtfY8r1ZIuAaYyQOrLQry22pvqifnfJ76rlT2DF9xv+NR8/0zZZ5GbNNR+mJjF7hVXuKZY5yRCkS/jgn8mmvKl0NOO5K6MzDLnYm89VLr9yBDGucbpCNn3+I5czu/8juvs2Vp56x0fTHw65y5M/vzENTuvbbrd+f+X3n9YXwQcRtFxN3U/ThdUGe8FVdjsK9nDBYQ6Q5JKBaZIkiklEIY5mz89t+53eV+xwZbyGl/LB5mmd9B34Sn5j7n/2+N/cKq3h3M22Q2F6atOnb6sP/0qZq8xaLX95V/s6P4mrLbi+8dr/WGqPVUot8TKVyG5rnyZd9YhMPMeyp8359QLq8q/JuGlgkBRzpi36rX0kfa4edvt/9q/tbTV/dKaUMGNA31eqEbgZESVIwac/SX17wo+gunA85ZTYfZ+2VImlgDXjDBBv8naTEpXw4U1PQwDRYoZWWB/M6TtiyOspHzric5fTht4X9K1Lhe20G5OPPLx2RJ9zLFmybO0Zk7LF79aSyw45NHuUsFxWrwUnfxSWncvNK+2AzELLOQq9duOGHHWXXPX/AmtQgMuwHWJLHdYK8vB5cijv6EGM0Wy3I8Jn2OWljdNno922+/p60D+P8gXyZ4JlM3EiB3/EdwWXZmSi1MRPTgEPD6qF0AfZ6FbVJFYiKnkK//oaSHy97niWoa/mDqedt/u10uL7o3asrn2IwDNn65uO2J7Uyz6NMF4qLAm++lVh+ZOdbiznc+W8y2r3kM1Z2Z51nvusf9u0aHMssVs+zQGaei9FVnoQUsoaKQ6skzCb/HnEoXCub5Wbm+bYeCKmVYj2JOi4ZCPrDzxacewWZa8UTw8+PF0PFbCD6a3qxczE0Z7UCPduv1kYdsGgNS7+WiSjmv94eBvf7431itSTMD8hSvvA6W6pN0j/LtdxxdmuXaLvBp6xr8vsfvc65eZ4eoofxjTXFtikJFtiQ6tMC+1JDAfeyzvem0Q1vYrJWy9+7I/nVZUaWm9QlqYpKZ0k3wzbcG1FnyCvdlRZ5T4axNBNLJ9OvxNKe9ROLcDCoLCrMmlPp2hSZuoJKkccEmGC7zqEoTGwdp/fpZvq2BwUr1hykgWQUtWhLDmzCVxRKWPAul7F50Mtjn1sK47fcAwagVeN7xzOrUiOOF35Mp3Gj/qocDxRlXi+WXuLQdj85DXNcPz9mPazm13Sw0j4GIDl7nNc7W7ximaB9OEJSAwAXlWWlP4z57e3yat2x2Rqe+a+5uBTSjZahFHKym5fSPDef6qR7laDX9lgH899xuHvj1FCqSKXONigj5AMP8pXH5efkViloD1My1Tua46Bxr9ScRaLKZRQv1ciwSlwHFB5UpEwn2y87H2l81ybwmLoATUr6neaZUqxpmE6p9xuyE7N+TTYwudoAVili9eQAkRgEOmDRMHsYlR0JCcbXGojK3mCDY5v/7doct966LN4lo9DumNOZXT3zMMPhwePKITwyGEGfLSXtMYA5SA8yd9syZfPoPmaZm9siA8vxtV7HXLwwCiGKb8HTIuSEmp22FuSrsxVPAtPucrpZhhqCW5h+ea8/Ko2+aQ973bBC3GSLc7E/6U749homHCNoCCghDzkmY72SwVLHdi4euRjymODtZrximb+rOKVB9HNFKQsK+OQgu8+nG8387dn56nTnLedkC9zcKkNnMfy8541x+jqd6g4uuO+Ux3SPqG1FqfaHLJkVzJTVdgcOMlg85pGfqotWAKPxGJ4xOi4wpgTLz0rEiqPcvXqEzdN67mK8RW+RJZZblc3nS8INl72jNEsITozADOdn5kRhN1byImtV3+ThIk9ZgcAi9wj2d2MJ0Ao1oAa2ZAEWwp+WrT1npHAcc5iPfENy2rvbOTBf2FteYHiWmRrieKb77tTR315JxdEJDgnI5OZrPdA47GGR9TqpZsJeuwPKZkT2qyLow4WAaWN312fnsQg+6TV+Y/8ONy/iXbv8B4maYUz9Jo5P3+sDXy6bL/0ZP2RlC0zWAJBTKX3olrJ8dkZS6O+qnNkK2JqPf77iYRhLMWVPZYqlH9IJrD2dJPtZ2XfxU9umhm8NjrcFpZEX+KuEeXJbncHSsTTrppeaN4eIc6uslmljVmboD2Ude2lJTPlZ3/kYb30D07DVCXTlZ4ZKx9JVvhpUA9SALBIHL3PnZVmTMQYrExiR5W2+oRNeUtBqTHKLFXJ4a7bLOCVW/ekhU2iPED3D108WmQ5wYdV5kiLrVR+96bXL8g+lsm6MS+vMOta6UX9Pvxm0t5Z9jtN6vl9YmUxXKspG+ZY94tNc0ytncq1QIXc8LSwD+RUU4yR+Yw28wLPNkuAdEn+iSRa8Yeemm8kk2fVNQ2JjehB+p8qBTa0PeyoL2GEf59/aXwf6UyyromSVHo9LsOJtHschLLDWP9/KZtZLODSY9zOTEqhcwxW9yBhIjjd27scTuHiDv8eoXvgTbk4pmeWGojKa/dnz1d3VOetHfEqReXjem9r3+mG2ywTnutfJPDgmM3LVB0uWryUSCRnZmza82nUj08YUlb5qtWK2MXpM28s4woiFS+5LySg2m9xeF447U330tmCI2ka21JI4zSJb8mBt9sfZcWeWUG7TZEBz57cbmRyP3sOtTF/bClJUWrlMeW2WTzi9HxpgZQ0AEnC4RMh+kfc2dpXEjzJPLFZuVpkptJ7nnTFWojqSbWUGBXpb+Ru6x5ZyWgX1BD8ylhTwcMGT/oTdCClLQwiWEN5IcZTz5GD6wpuzqRhw+oqRLsH+z3fnteZYYP8ow2W8R36/azRmFItF1nNkhjHkiH43ESf+Rg6oIIde2pY4yxP+IS95xJpRK0RK3v5OKrJ10dxZ9hSufPBnSOtOTbLGB5KZzab8VBqmUSbyh9abDvrLzWb44vY2e1AOuoqqIhxHhrTIhZ3alnmrs/iUD+ITvmTt8sAUBvSVUbw3q28RxTVVH1BgQX+tUnUs8WvLn+rur+cSU1cGPo9ti4fvlJUzLDViyWM/3ZHKs7JRTh/zqhPGolbUTD4XCbvgx+v4YTmG7xK3i/7LkggkhkKKCxvkZ1KmQnnrAipMfY2FSFnszIvcyHYJxu8nExXwB4uAVcwiizopLIQ7cOq3MtQWw9TYoj9AFP07d5RR2c1GZDFHOnaR7jIdK0qn5rb1cr1ny2xhruLTH9cFyUMX4siJfFMg5pYluCeVyQJb9V/8e/nayHvNRXZzOwlMNLLvyc7kp9zyn/PJtlalcZ6IJvPH/q3inGxWr3JMqfALWRQ5/j68QxkcJbr36hX/ckr9l0rpn+aMXrtwc+qt/DkpHlnpcDv2weG5DdcUmzaViQycffgB5b2Lbrfb18YlD1gY2yIn01O1Sv3TCoBmmhwished4pgZdKD327Zoxn80r6gypv9XXUpCv2RmJCoR7uaCFTyz6DNGYGsn5YdOKREDbdRf3yUsNdDDZaPn1DUlIH/srf2vm93CxA8z6A/N99pAni3BS2VNgT/79w07z2/MvT6bHz1VppstXXiQAy+uwK/uWVfe8aT3yLDZjElyJrOrKApMhS75kCfmFSMZ0l2kDr029y7jfzgVz3xiybjE6Jnf32tSzMs4VR4USXFyQqyZ0IYRjiCpIuuyU37xPUdkwWWCCEjYGkBLVv+bTtXD8jE5VlHu8b1FyqNOS8lKsaAJVEJbRLmD/eWC45PdPakkhYwdPpCdgaHsXvCHbPs5MjZW77Y4LO+Qa4eVmmNN2bCHx0qp7VRluhJRQ1HnRVqyocAf7ZltghZS32K9nruxO3/PZcpdfyvpEeB4hDCulikj6sosctlSlP5lcSpKUDQnN7e+zdq+vlbGO12lzrTabHPzPLd8ZnD9F7/PVqoUy5R3FBNoGMommXsZqAvnypuM4FMF5IJ83ugHTJfVVs7AjcemFZt0JZllXq5jWLGZvpi7MlWZ/atXdWyYFDmvq7u0kREPMhs920qRkQEJ81KYjnZ2Jo2yxX9ycSkjKp7vUkoMMOWgrYvizvow9xvWt+dbE4HpOffVOiuHUsf/g0d0/nV/JNsvNW/1tM9T3Zn8VgpuTl9c/T995JxMHU1vzkPdTnqnx+fA4NG5St2rZDjQKncn40nP6qwzdlZlcAn6MVsJ+SmlHu/HDmdrXuXUb/8Lo9s//M09xxemTLj1zkjw1w8tqD4RxcYi65UVXUXvskOV3I856Bu4biqvj40rYWd78vHH/QoOsuPrYxYQTjjrC/rBRuEs3DErFSmZcGxVn85J2iotxKAn/MPKVf9nPJ3+XQFHE2IFH8B48dW6hz1BtskLUTjWtmqbGracQbAsy0zR5Vm36QLdW6zpH/Tf2no8dOhRkVgh/hfOufyRuTgVbNUPA2UkVW05Npc/r2Nn3WoNxWLnxA396MbvsqUz4uV9y4zPe3yey7R9OQAuqQtqdXUXtzhPa2PDc/J66PPiTD9vT23a/Md5FAFgkjltGXKVZtZVXSK36HLMKiLqxK18TQUF4Qle1WhMwrULe/ff2ZTzT4QEzIan83RvlKk5sWvTsMAqRczVDaXRUKuPGTDSimhgdtL4Qax1Ujb97eHDv754eVBGKbl2ue5HeZIe/vDHgP5jP6Tk5eaVcARMe/cwqYmNO/AZUfy3CL4T/uuiGoIDR4XQg7ta78qUoAV0fveP7C4snPscuiKG2dJ8a1Kp2tHOmr0upkdCh6dz7A9qWDxmFfwq09OxtCapUQoYtgjPMOlSDnZaeys9X+JQvvaG5qrnB2uWvZqcjblHnl049fl+IxFDMJweJ/978j/JHlnRVucfodGyF0ULBjGYTrvnDH9lkzdzPeAXg0IOU0SOU8nr2wxjez713cySBBCPIgl0NWt20n+gG8mP+mYNiFt2GTXRUmS3N/TdI92djrjMGmZX2N6MzGFGyt7XhneP3bHxAjfV32fpGQEXAfvlp5pzZ5jcKC0/8HrB8gpHUsX3yGr4TvHa1b/HfeRYPEBuu4uTclmmU7+1j+PDyim3Gy1WRtY9OT433KTqrvdZGG/7cOQxS65k18m7pTqO9TFrjRWmMn6PBcVYaBlLV7l1dKDTX7rhXQRJceQcsRxrVatUXcRJf9v0who7mcFdzoG5xAQTsJrRrDD2kbqdDlmU8e6RmT1GUhSV3f08ik99Z02BYAueveW6e35A1imDnyOzBkalPDxLJDfyKunoe903Or+RP3R/YaMaZBf0R3vxLbBfmDtpfubfOuc+jID/QvHX+AtP9DXfxe8uPKsLrKfynLzzi7e1BoNKSt4Q5gWbhPbGCHs/rw017VdpZxgOT8rWZ8QkY4ZuikiQZcysvxV3Vhmujtti8YCfJVnc4eFR3lCYcEWKWzcO3bfn+0ePIGcYIuno9QPeO2f5bNH+oRYyYG3+u95fCbYNC4O3u5a9w8tOuou1Lni1RwYORvooD6mUg+xbPZW1dxezBl4Mt7ncs/6eGiVKVFxa2135tC6sqeca0gyEIMTX4qWPaVUcDR6WBt5YIibAoadIGttsZxm7lEvKUMEqNvPdjjB1Y1m8140EZXCCQQEgI9biZi5ezS/mWSiKa3jUEmjvv1hM/JZHScWEKEUoxR2pFCuu97h9cdvdSRWhDS2iUuHHeDQ1n0HAV+Tsjykwlqmd/NO8vpEZUZYLR94R40ZfitUdRnlHTAKIMTo+wavYKDqNH8m1MXSAF8Jke4IxZidLZ6pneJXs+IGsZcCRTCBlV/vwy8zEh3LxgDdYihZkJjYvP9yYTmotHs3NSeJgX19JTegdEpq7JQGHqT2p2BjIHT/5mT/Fi2tRjCNZkphLqtmgRGiZRFGtKcrUjREtU6NSyJ+s1GotOffbr6S11wV/GGHZjZxdldvFjk2dk/SgU3+g4hn0AVWHHgdAjZM3EjiS7kk5pmCUFruKZ/zSxTsjxUdU/Lm2FFsBpyTjZ2j9MSeAiFe135KTrOFKRJXCa3mjCBClAUyQ4r6JVW80t9gDv3JpT37Puygwmo4o5BMefs8rd5HikaHIREbxcyxlxbJx5TeQZRQBQBzxVssfZH+QZvLaX9/AcnMH+09GCV+AghmqWMFSHtuZocITkWhQM9O/pZWSgWZtraNf4zMfc8LHT2Cghjhb+oQHXsJeknqgwRHLPC+zJHGjqZ7iVis7iVFMYWHBOOfnGNEb2YorYbOAoYYTuMujn+i3UAOrRZOarrav49pYmuECB0TkhGYk8tQH106SOE4DjNm6Q0ijUDUCYDBB8LIrgV0CCCOGp0XBEyrlqkkSo1vqaVaReKWnw6Bdh9rfineLpMXRUcWWdyGWQXOBV0stTDSOkCQ/2wj4+i53ZK6/JYFQV/+W9Byv/rzPBoB4bveT2cl+v0BwNA4QB6LE7juWePiCUyEoauz6RJkY72IOTuh4ziQfKeCuLz4RI4ojhfewFR/IjKJLf3hjgtHWlRDh6SBUy61nHX9ZM3nZiRPNE6IiU+rD8XY7mWLdVtbzNLN3Py8n3slaxzBxzeg64tZXW+JdUrCVL5sBOAoEgrEUgYjPSPLBBJoR0MSdOyHUYSLNJ3GIGNGdVi3miDQT7JZiRfTZPyU68VrDfp6AHPnlCexChLhmGAvYQEYvdku2PBHFALRC+KalW63Lqw1AoMZqLAUvwQvRbO7FWalJUYMIUQs1izYcQ0gAvRoHsvbraNddtVZUs2b0Ii+fcrrZDOcsxzakP5iYu3Z9EZZRa8WgQszYl6ucIEhYlDwleNnLomYNhXMYKxhIz4J1mLM/CLCbn44/7wEukmYDqyFmYrQiXi3PC9DCHLALo3+NkbAGo0MgQvisxgOCAKhqnMQ0rwPEQCMOVhEDcQAgnkirBh40m2i+tlHlCjtN59hd1+KunaIECQRBnHoBGQR4LZUJghjAwkcKFNx2IrqNiQalG415hvR+xPGJCHOIEJ6GurOxwtHMzTVaBwgRA4cWsLCiWsYyuXHXifiEd3jlLWUfI+5vxq4q/pMX3WrDwYaIv3BejUwc1gMnWbB/aax9YEugrtRqCF43TjaA/cFpjlsBjFXA4VP3Sh1EEYC5aiwk2EKCWoQoiqER3klgtaXjpdqJE6KIzOI0wWh5MTiMGYVkNj6xu5ZEiE7EEV4O0QJrAlEH15potuYLoBVxFEZhi0Wn6lEVQATEdhtIlpRADTAEIALYMr75basKkVwAVLQIRamOEEBMoNnC9G1RbC98fOt0gAjkzKw04xm863Qj0jcBUkLtj2piwQSaKkwSYBmjNXA04QVGzwEImnOY8HSjCdTBGABaAXwB1KYaQIgVJEATIQA9FtDQmAYaQCME9DQAKI0I4ypgGkBDhwAQIUxqLQ2AiNIYPYXRy4AGQoy+uQkALUCChRpO6hgIZPCUn1Jhl6e/71BQuOhod6Zz6Q2L3r1S2yNyhPoWuGt/ggkraKVVqMMGoBvXQiFmaFqjvQcK0HW06grTQENrQCvoVWgoAHMNXHsGGmiEwHQITAGYBm8wfm03ADCFg7sxjRXVQAMh0AgBhBhXhwBCBQANINQKUItoa7SgoTCPGQUAISABoBAvIQTDaMfgZymcJALeCDSBBDUAmEayPF4buBUAWlpjfDVKj1JKYWyt22PditErSaIVRusJHFEIgUWMViqEBjRG8TbQQNhsQAGYBrCIcUe1ocZQY2CMPWOc1qPUGdR1C00FDeUntOUNK8pd/WJaOUmadHk6irUk26u81/Cg0qcfkkCC7dBQCtAaQFugG5WKoXUbANQBKAUNKADTTQUNALqBUGPMEBpAiAlehwlX9agqalOogS1YEo5qIMSEGVLQACaA0YtoAy2Mngdppca6EdA4o1QIADGK7AbQAtAAQozb1rqBEOPHozSgFIAQdTU3SmuMbqMOoAGEmNy21hizgVCpOibY1k0AsYCoY8wGgDBEFQBWUZ/CpdnAmIoMOAL2IrjaC2RZtn/j/4unNgRdTM/NQ3r1dUY4fE6BXTk2O2DTdbY6zjIAllQdz1IMHlcKYQwCbQ1AJagDqjGNGNAa49ZjIMEiEALUNIXAmGEjxtiro5QCdBMIAfBi1M1A4xBEB6AxQsRAiImGY0x/b4xZHwW0AdQxWikA0Bqj2yCMMRtACOBmvCv3pChsxwQ1xtYaChhLaVw6ChOCnojC5IaNUZf6OOPrw4f89HSlHGSyYo3qAb05P/RHlav3/jq+iYMQ260BIGwAgFYYcxEAQoyroQEojH0Tk2ONuwfQgILCpPIOxlYKQDiqrkdNtgL0WNBQwFhqEe+6dlnWGFsD0LjcR5OE1csURyAzKg54hq4zMJP5FRZhO65IVU8p5nLcFbafhP4kDMLt0WMgJgJoTK7GmHqs1RVsv8L44faEGB1iwkrpS2GyCWKiLew4G4512Q9iBLBsC6bgetANj/jEpwebEeJa//znTB8NMG5bMdiGwthNIAwBsMW+McLtGD8cdRDj7wvHu4yrdv2ytoN1HACwLlJzG4FodRcfXdlxm0rsSnbr7/EOghDBOJPLiiq2uwomJrDdB/ddTnaEj/FurxMTQ/BKNj72wy/aC5nRAcbXakLTAAFMarWKajJpCR4/MUYc4Kh5+cxnhc2d0ziioAHgeG3pOKCRJKP27caYIYBknAZC4GCSAED14Bj7xtkHHEySUWiEQLVav2zoHejGjPdW71zFGTS0Uph4FY+vGqMKNDCmnmKM1kBtnIlWq0iSSageRDW5DBwE9j2+AbDaWB2jhWoVk51UkWDMxhjhGJPaQLh9j7+Z4D8E7Op4SRV6YtXJCCeSTEo4KknGCgEk1cdTmGiCy/TkjJlgwsnjPZzw/wn/n/D/Cf//hFgL6Nt8LLBWCGtAFlaJgvBtwEaIFVIMWHh9E1SOEHkr8LkgEveBpJXlNVklvgb5+bRHAT696VfjlJEOv9C0xGpJTUOs0qYoP4r5tfEWpL8uUgfv/QuZVC/loK1YUf3qecW8Ih/L9GUcvIg1gY5wRG9/JB+F3pmDd6KiOqw8vXVtv3kXLh+06isuPoJr+/ldOTUzGHSUYCxLhUMI9k/41dXbIhD0bHbh7taLadOKQvjvr30A8dL7MZtMOPK7+TB+XD6GtXfk7qVTFYfXh/Po/vndJ74zDh7M6if8BJw79+jB5fdmDRBHib4vm6S9HQpHZYfuk7Vnr8UiM9lKk0leUbzw4nx9cGqW2yOf3YzPbUzyO+Rls5UOLz6O6XTba2trz5u2n9hc+0Bu1dXZrQe/NUePpzen43F7kFMCVBwILn4phLKJqy9EZtPl/ivn1z317rxgfkttrihT6naRJm2o0hEPh+xdtzuzxGGeF4tEPsgh9+NX1eL8dpyufdp6Qj5aIN35sfkQ3nku/8EvO2arACoIhN+mXzXzXx3JaKWjB7vdvzqvqbq6zkqaJuM6oBmyj3w0gYRz4jC3goEmT1I/eu2ZerE/T7/uzoMcJQpem37tb7J96sIv8fcmhtPHyfDMr/WIKmerL8ZKE4C4qLfvfHx+3b+22/qqACN3qC8bUIktr93DKtinT2spVNcvXMrN20OwtSQvzXoIFjwXq5vVywILq8PIaEkxApbbDmt9Vctkow5rKeAg00LGh0odJsSqXXs3pg/d+jVuryJjZGQBto0GZ0D93EZ9GFCPqCXZsvA6q5JBRGkpeu3q/kbKa6fum6dAvazBnXZaDqOBGFWxQcdBXv4gtf3oS3BZfTnIsUTH8x/KfnP/0NXNg7JdpwSvKUgGG0eDJJBBbp1RCrGTLUiHakl7/9up65cuXDu5vZ+RuL2aMNhI0tIA26gsgMsMP9l2tBExxI7TRBmJ7oHu4rVkGj+vhLB9GvVDwgJFiE+t7ogERn0EkEBYAOG1RoDVzVaHYpICFdOW1yZh2acrDt6NSw9vnAvrtTadBAhEQIdKWD3WtQRj7+xZqNs669o8dDkgQFh0OspgZED2aUAhtFhiVSDgNpvI6ucGi+0q7c5mzK5adF9fFbYlYTB2P7G+elN4j80ISDiAQB1fLcsYJHuftRInYiqziERAxz+2D956iImTBYgNcSbsjk3XuP+WxZVnHj13ZWN/n+fX6cR4sb29vn7xl+b8+vZuDEiAZhdng1Edm9D2mzw499BialBfF/ftCiYSzWJxPsyvsxvHdYTq7lYd+zHxzsHLr/9Lc7fXcPvg+W/Dt+aXnIMZKJ6c/aV47v35S3Lu3LXt7eZtOQnCePehNzzzisrOAnz+zvlHT+ruBIXx9qN3JrOG5qGN/VvpnWuiPhJRoP3ziyZcdDW7PqfNBlw30+l0vC/SZHKhmkzonL71Vl0TF9vnNxa7i8ZpKyUhIyNjZaXF+Vt3zsSDtprc2Q9NhvZL3X7q5XNtI91NjK8889a3nju/MUYIAc2iftXU9RjH2KHJ5PrZdXboEaeLevvjr43tO7vjAEwySE9d++j5qGtcn51ub1/Z3d+tG1VVQqjZ2B7X83+sWmzfScls/Y3SjUSfzXj/mTv101uLaxvjdpZ+iXebSYIwrhfjeiqnSbu2NomA+nD8mIzHuwd3q93tMZAnk3mVpI64u/s/bW+fj1DXg43pPmvePVjx4eFOp0Ic9q+u1Bv7N/JxEHnbFON9fCFmXR7BiHT/CyKC9ZdtuuXSNpaI2eqrku+KLebD/k/9kAzbbjw+PNcN6iTr4KXjQT0ae3bcDtNodLi61Y07KiseL54N+czeXuo3L72cb2yF7cmwsXO9cXi4M0pSL365/A9/Wf+SeDO52kQPQNriA+Np+aU5r7ISxfRPGNo0GPp8/aTu8q9bQEDBbe1P8ZVZrV558eQ+UN+8V6utKzfefq2NL78+bf18eXvsr5ycDL/f7/q58zVmrQcwXojSnXZ8BnDJl1eba8eye4x+aOt5SIMATfklSMrECwnd+72LRZVJbf/oXyPi87K5XC28YK2wIUCEw870l9f70sPDWVYWW5/5ZXL6C3FmIPkH/qXm7Pjo8KAdThzdjZdWV8d1Mkg4mb5p+7EgMAzBTL4Cq9XojmBD6+xt29cKyHgyyla5IcEHb/+v+iI7vL5/c2ngdTm7/Ib5OiKY+yc3bwab7K32h8M6cP6Nk5+PMLAavvnNMUwO852zaaHK7kvyXCIk5lPzN1XaG2KfrCaTBhAMNNy6Ob/6s0TmxTSFcLm4usoNPhsAhoX7d1JrDRCb6nL1kw7eftTRR+8tuuS5cyIAL7899/6HtfoC/Yt38HEQ05/d5m4xWkRTvn7/+OtHjBHCwUeelH445SASOVJX+n8RfZqq3cl10nglDagPD9/1eIKT44vjt784CJvjxKYYaHSjS6pEu9LMLt4YD6bJk927/b1ulkaz2LRLKZ6OtZUjKknk9n/4gZ1lnO2FjgC4p++1y6+rf1/eZJS2xRPvc6Jr/eRiRJzlDJh9o26a57r4j+JlD6pvLlv5XbGXXoSV5u7Jg9/B1P12OJzk3/DcNKpHZIopxZ2lNWoYQ+bN3uqgkQPAuKIPIi44HXW/GNF7j4mxf69faaPFHlOhLY1I9t57TOsJAUbB1eNt6yYTXbp5/5bMRpfGCyPtfo+zfnO0NfjI11ht09bdKOfVjWzfe2v6NJWlLts2U6r3L3xnvpz0PynDhtJSa1UIJiXmNrvM8kwIfb00O4u8q5e6QAyLPL7QZeCD5Y5aWroa65SCzRwSPn9SBkG9ddNSfl5Ma6dVl2eN92mcj7kPqDPBxKvViogFoPVoGOpXZXKpCsOFg09iXHWIa/xFHdJgjNVd9Ky7byZr1dlZg3w1YgAwYee2mxz/CFwTx0FUXP5qKmytm5i/cAckApDgVBXjYZrMmtWhaVtbJJ0BBafGo4164Pbu7cWze+/Fp73hdcLNcPdts8nSndVuEK/e3p7Vd3bSSFVimxzkgWNKaThrD9aXTgdnxkG3FxdXfOnBRo5l2BlmZ+mzvGlIxLdbH+hWXzcrXYSd24EOVtX5ohuene0/+H7NaMEAWUWQJioAEAV2EqfyMi8O+03bbG9q9cHR6XDCAr3JkBmOJdDee7Ki30pxM/mZ82EIAbbn0leVYHh0tlxmPwea//dPAODCvE5VPjqvmunZchqq/EeW9w8AEhKA2Ux3gsp/ZvwMcH1qU2coDT3u9PS1NGk2j4c/b+qtB2K4fnal78f28rLXdn/pfDTZW926lemzZQH3jZ4vP828DhYDcLAqjEa6SefD6ZadNXnuYYy1Zr6sr16f5HY6HB/RbNRkBDKtU+nT7uOrvZIuhsvb2ehsaAYgKjMCxDdlFIQ0NWJ2fm+18N3l4aLvx1tzr7OZ9lqwsTj2xcW9bDLbq0yxnC5DTCa5EFA7t8iTBWi4fzSv5datpvQunI1jkjQCCt86Pcqs6s40x0VEDz9TPzOUnJuKCQKCkOCZP2E+b/PJ3qSp06D6soGI9GYw2Ki72C4er6zkn2t+w1c+X+0kYr8/HPZnozun3aA9Xp/NdnwuD3IVGjTU/usSkvr95uRXnC/ZGZ2btjpe7K/3HzsXBx29k5ijHY56pSPeYa4/8C1RVotzn5qjrQCe7HWZrtOdna9d5X6RM+FjT7DiLAoRgACjhHEC1PSH7XDloD3z/b73YTsTlSmk9Y/7mNm7nrVqfjZ3q298zhmAOGu6rKwMhjvjsVTlv88TEEIY/tHhxmqv7OLwbLhMqyTLOwIAIVKe7VYtXL7/JZsGpMFAwzSqfZ3YtJODldHe+I5Ts7i4Ozmsb4zNtU++WbA/HP10iHq8XLL58GFXtCYMQMohhFWuy3RYj6eUd2XDQOiDGg7bw6uLTu3Mlxf+XJdVJJjehuVYJlcnRMtpOpTfZFnXMgB0hFeIsfRCxqZAOp2mNr9eVY0dTneWkiWTCQkNEgT9+CK9e6tb+fF82gLxercmtX02SqKndnyxHHK1dx6z1O3MY5k0DFjbI9N5d8bS8Q7BaaMYwx1Ji7RtmfLER6z91O36fLW63mQWEYo+Wovc/7rPe/OcECbMti/Gd+afa7IxfYZLj662meRmuPnUbvZG11UysXn7b9po0NDP05XJr3l6Z+MjrxFmw8XtxZQPqQ0qpC0VpkfS+7sTGFHDrYt8lY0pTNM+3NrbGwWlta3326f75Bvo+709z8oLlBpPwDoUDIOUzEITlsLtlUt37uSxJ+1KVCVhl/42yfV4ll0O7/XFPfv9uEuAyKMFSIThU7vzZkbh+2UIotv+qdnVDhS0ULG1b4JuPgGQEImoVPX99OpzL4npjxQQlSMLZIea2fDS4bnB9lf+nM2TyeSp3S3zvTj5VCwu7+rGgLp2aVITS1glA0DrOPpGevLgGfvKG3a8VVu7WgEiWtmk1FVCBJ/eHp4t0VxmAESMOcz9xGjTNx+9Wf+a+pY4ywbw//PzL9GnnLXNqMzYhrowaSE2mx0uFgrwVH9gaytrDl84wMYCEfFM1WEXIJm9fTEf61HlBZSPqDGGWBq1U8+38kZjFXU6H5skzT14XOvFSFcbDcc9BcQ+02r/1XZneWRjvuhKARlCcbF//XD2/rwVT4ZIYOjF/87qss79pBE6uXt5RlwaINM1zbkXlqKFtfbP2T5p+3sj5jMRsdAsPvOYfobH1sHt4xVcd+7oWTe42LeuOZ+wqOVyazq6FQpX1KFVH39OnydD4Tgf3/69L/Z+m9WuMoyBCYZFhgVQHO5+wfd+7Mbps2lz+wuuuxIIpvl47hSI5ez2svalLgE/WXSZMMP0hDd3LiTTCUEIikZXcxW1IC0u9p3TMRKEDJFQuKgDRp9+KRX7xDaEAJCMo+RhHLznXOzfo2uHF9dPhl09iH0LnVwdeUOA8EfnZR4UBi+T8uqB/HcY26LffHXqqMs8wEYoa+7qMohp9Phb4GyoRyUDAKFLkgVEYmNv70/Hby4FG1/LL7/q+eyPXy2qvlzECAkFVJ+6nep3mkwmDpLJzYv5xUW19wkZADAEZPpWro1RC/+Bs6e3klEXGdI8dys1SpN4W+9cbJmZ99kiL5aFqssKcG3q81WeJB8PAXnORbtWzYfuk9qbKi/Fi5rqOrnco7wFQ4lXQuCS7TAgz/BRGPYN4wwxN2FvqxPF/cWVk9im0zQfYIEZaHrKTEsxtO3iijRcevW1EkOuZFzb3hwuSjJHy/3p+VU73P1107cym8y8UYFoYYqzZeEm7r0vmhv3QQB2DwhryYhSlIXixOnoFjlv7vQ/NMx198TvVSlByiDjfRvKLLLERvWOgzNcigj7ZSwjAcJBXZ6DlWXpwnLfpj7TLAQIwMN96Var61Hm9ZMYUBGBavmQccCjdhJ2D4bdqKPfm66p8kCGBNwvm855GUTAOj86PX7L89cQID5622adhwCg0jdl54DOH9020+X5gsUQiSRdLsKITe+Oduo37zmWDQ7K8pVMt4HL0hvfF0YNqW4WhzMVHBuqVD3fGi9Cl3jaSAgQnWVlI4aMUul4HnxZRkFMS6VirUj53DhX9l3kSTIcDk3RJESpbX1VjfTxEIDg3/vCH3uZcC8y/jXzK02d8M+IQ5IwjKFq7tqQ8jNAIyFs0+6TVg13T4ab/Safm+7cysM46mK6tv/0hyTraPxTW8drO5HFtl+PmX/FemMp7ka37aibpsVmsrlUv45yAWOIZSGTS6XtdFlMqyYZvq/u9crvJTxOoy1jzGS4r5S+U9IugUhwgPVAKol9FkDT+Oz3++1G/X4T74eFahJ/0gpG2V58zmW7s0P1LAPSgutiOGwhOk+uTpQXzyQAILNSCstWV3FaB4fcGxaAXO/6sfn4xy/ZLnsjQgIhRKmdx9NBS+NlHk+D4Rd8NMP8lU9bmjQ2gpQohqBNqn3KcQASScf8J+z/OhK0pf+rX3N1pQlQXvi9N0axb6NJnHDS3y66xJOAEKo8qOAMJk1ozfj3bgUD3tHam+ANWDwAQ/28yc4XVKccvt8rTifpbeMM6QwbEkiIGorOPRv0jzSIdjwEfENwdVguL5TUvBjdWiSuV1WeN2pr2LpVp+GKYvIcB0jHQwC89w/TyV6j+mX9q86vqu0+nudlFpQIfWP9JO4NghwDD/Dg4E7apn0zmO22SyifmZJIAPtr1/K9UX48yLUcAiHmPH8sXxt0asP+ghOyGzvFrgfu4MkOdzjvdLfc2knRZKHue0dZ07AiGJDJou/HRqiMYgggDHr/ybS/ABA76un1rhuGe4//sGWqk1z7Sf5jHxFAblTUujQo6riHHIkUPqaOVotzUl5AAEiYoRsjD+RYYJQADCEARHZZ9+b8Z0PpXSoQIWxoSAbVg1awRq08fI1C0A8OEAtHw1rAEKu9ghgMSv3Uy9S7vq9KlKtEjCcGBLihMzIihv/nL3JapIG8B5hFpIxKxIAzov/Vn7BsjQwAZhGAILi/TSzPf9B4bspF30NOwVl0aR8oetAG6/tGjDFyzDGjPrUkEnffLeaJP6GNLiRP3FnlGr4x5tm/zpO5uClJFpVVpnsu6Yt0vAQ6lmWzas6zVN3eUgUuKyEr9I/GcgicQIADwYMPXoRarU4PT3d2osPKpIkg2Cd/jfO0W0goS/0UW7vWvGktDAY2CyQk3EAyFUXQqj2zna+q+b2j0JVN3bsiIFaZdwIAkpXaFUNSyStPEgEy0DaxYEC2xzv3Fz4hLiywz1zNnYafFwCkyqRPewfTKVOf2bK81TWLRdmmbzKJYQEI8B4hgA/gIRREAJAAgC2WbrUgG1edAAQQBAi4vwaYT32xMRa1aCD4+ttrAJ/uR3iwARLdOXXtZCD5VpjDXy7O86QhLJfumXcE7LE2LTMQhOTYg4ILMBkLGIKssQYeiKBPFX1t3csDAIbWAASS04/1RGVWLpYOwIPsE9H1/6sbUma4QpM1SnCDBTqX2jqA5If+5y/Sd58frpoy+z0/+6Q7RVSO5EaVkLRv9jGBD6GrFmRt4jgorUXp46LKD8t6Oh0XwY1umWmSaTz7htrdJgAC0Pu+x42jOllaOrqzFZY8WV9pHTNFPfuu1AQDMWcNCQlhzRN0uWsmmWICw2zUQ2ASH+3+sJNRtfPRoxibJlGtuIYR2RghQLxXSve9LwkgiBB2j4UAAUS31gJgT0fxWj8uIOZKRj/1DNQzxwyAtAQJYLJ2uL+cNOdXm1GuMK6X2VJ7QAgSGWQEEHTSs3Lso2CtubcfL5MsUCICwrpCcQEgjdfcNmCcu7xphXt5PNBL1dZ9TDRbqCTqJjgMaGy9PKtn30T/1OX5JXx577Y9Vgf3SQAYzx5KGABiiTo1GQMwRF6pawcAJGpt6xRWDgYREAAC5MEBPylGKLJ3DADHJNrYG4Kg4xWIZxGAAAaLUcbo7FfUUaj5MGnOR/kflA5NO1QBTPdXb39e4Z1Xq4Z2/ILvJmFuOW5K5DP9bBNNNPP53GrdaEVESoQOQIAAgPl1klq/uLHlLuQ4HPZnASQD7GcJG1tJjgmMmG8lK4YEFuVRqQwQfMbFRdrLIq9vzqsVAqAgHjAEwwAgMEJaICe4wiCIZFHqDl/fX2MehfDAEN+IAgCGiQzAbdGXcXWYPfsiW6tsWogwCOuyMASARGMIIuQha6JCVmG6Yy3nFTYzQ6DolNQiiJo2effRexeqJe549NKhK9JPDaJqF/sq/02qEgHi6iIwSLAuCciA1nhjBER0eiACnG6rYwJACgwREqZBIBAiADgBCQhgEeUJ65IAIEV0BYBhgACIgEFiPMZFeGHyj16WoqMt5lYCQPLsNv1BVT0eOi9BdU1Xlb07fgKAwMxJlSyfPrPeZ2WWMvXHEMATCGSon4O+5h+9cpR3Q5jN2v7MFggExkJgiirMv8CiXChCsisALv10aueqqtQv7+nhqv9qAAIIEQMCAAQQjCa2RjxOdkGQddz9k0xAmKLTsjCaEygoZm8IAIgNRACaL1U1mbxUvTtNjbOpC3UjBAAECAYUFmxIKpaxm9l7N9OWR6s1BIEs93AyIAAjDMvXRtnd8ze/BW7eG5PoD9196ePplsOAYp2DubwcZWXaQtVKFcGfEnaPDUOIyJg1hBDAWgjrE4kAQFDIWASDkxApAujACJEAECI2sg6RiJCAcIUENliXCAaAUJqO/V9X7r3UuN72JixTxvr5Kuz09Zy9Kmd6EqfmeEkQ8RCQ17GktOidOX2jidT35QefSLTzONkVEznMbfNU/mCUmja0TQPRTvHVCxRNZfFQmoQpNQIXqK51UaRmysn8nrn7mh1DfBRIG4JpyjVp8KQpC8qVkOcZPTUEQMzHomvq6ChAyABiHikN8BUMgNSW7BudOrOUzJ9fQlEvWBKcIQGBMLghxoYEMaqaxMj7y+WF5HmOdeXeD7tHuaU2UTkmd8mX0RVF25KMJnmZ9DtqECjbRu7OR1YZJYUhZygK4YBEANuTzmDgQzCx8eLFrDn9CSkQ/YMDUkKnd8qSxQwiHkYgAEBghiFxqk4yAg5OW6u15kz6AWQNp5ayZw/o4PSPviMdkWTWtW2YfK9/akHG9ZKmhsWw0DFO4ygO571atqOq6nj7LUf5uIg8b5Uh74kAZYHed+ZEKGpr/4BPqpnOgPunxzDwypHPOze0NM1mParBWqPcquCHSuox78wShm0hXAyb61frJYC8sWk9ReIzAti2RZbnUSkVT7eNwOIpkLEhK0yu6wjGCUgRPC9wvVBHBFFpmzSV59CzUmSaTMRISFvJNYtgY5L1ICAAJAAJTDYbRfj5zvzm8K/7n+uS1rn2yiPYXyiQ57YGeN+3rc6b1chwSVQsx7UMQiLOM3INJWRrA9JkQHhwRwCkLZKMGOr5kye+86pxCttr0PfP/0nMRpQPSz8rs6+Jx4MALIY9DnZJqWvx+5Fph63KGwCnqOd61XkmCwhAWCsk1NY+e5F233nikxdtlXQNO6WM8z+pyVwflEkLPyImAHTQdAjLM5W66tYE9QM2+HhIap2IffYVQAQm5Y6seIAi5JeNZYorMbsnoGsHwUdAJEjD2cz1aEpMFgIZU1RBlv0QKJnewoBwJSLF2u7PlZJWv/bp6Q++4Z/5kXlv03mb6E6AtK+baqHFO0M3hNsiE+kC27Qvy1ywBIogMGI+xfahBHcg1be6WqmgbcqAlIkoRWaZ9pVu2GxAGJAg2JARdLJIRGh4sTWukGUlQ0hkekvGAlRWKp+hnEerXEgDWPbPbw+yVoiNEIHSfl5VJawHTggklLp5N1LK10/Kcbdo0AoAkpPefazR+H62t0r9dbcuuxf5LxgMoCD04L55Sp9wF027HJqy2r2Bax+sQ7foPPDENgYPLkXX0AmJcz2NKiG0AoKQ8OnBte1++Mz3azxAAD78nWMoih0h89olwvPbxHFRGc7Tlu74hoxx0i5N9sXayyNnMg9mJyjdhn5YT4/0DL0bFjILysOQ09J45OCEBRjw8jVMufkwTALf5Lxf9MNssuh0Jm83e6ftTh1qlbnaLef3plhcfvtJRz6oVvVHzpsAX/SLwyZoMJJE0czZJcr09+pKU+/YX96q2NcmQIst5qJIfGVKjNgKrTegENYVACJCwlXVRMkuhvXbp1iNul2182vlW08kEb/a84MiiSjZmYpywc2jrrQBBKiFSwgNIL1Q2ztlFcMpP9oT54UAEBHU+F/9lvjmqLxLpRyNDrNi+bKhG0Tiirr3XQprL++Wk09PGDcGoSzadFyH+J29NHnUk+VWIb0xIun84mIak8Y6+SBAGxFI9f1yjsQr67LD6//i820LIg/Vz4M6MG+NdKOu1wwIgP/j1x2Mh3pa9Li8tUhKPFaauts3zSTLwP0yRMurr9Bhct9njPiDny6KGtIW+7f385caY+u5ObuZcxOmqyxtEAzG5Zjetj8MgZAtSjO/sPPsp8fCuhJkdKOLneHwrA+1cjsfne/S4acnTdzd9bGo06f3q84a1dvLqwkRsC8eQhMgWua398tK+tLr2S2f8Bwxh613ptZza7PzRSwdsxBkDW0AEoGsXUdIa/Zaz9KtnXEan8sF9a85rYikt5KIpAgJwCWiaNM6jtBHMikQffQi7Dfy4KWrl3MiQ9phdNgoNgAIYK5fHX36/K52tdy6OrmezdPtv+BYMaQ+G1uFBEu396HZ5GfD3QgagLpGpW5+lHpkNjtc5GU9boe/htMzMcXtjwa7+Hg+nAaDQUng26U7G5ZlKJrL0eVXSQ2HjvPGpUf11FRpu5x86LcJTgEE4C/Qd946anpRqNXlrVWJx0zJzpep7ZQINDdxNNmb5cZz1PB1oebBFu3Ucj6poFwfLi7ilE8Pt5phxAIQgATonpSUkOZgQEIgEK4ikOYCIBvFtq77ZFX1tQZBGrI+7th+2Id22EdOnrulOy+mjGlnz6bjNIZ2tDgfNX1K1DUlFSTNQ5G73+R/dVGPU6I4qc4nUtsezTmncm+rzkLG5Wte+j5iXTJMMBsAIBDWEgCRGK917NPh8tvquMrYjYsk42s2krFiAYGRDBjreffdaQ0KQhZG8iRiY47m2vdr3xwbZUwyWpUqBgMAAgAmyHjrScDT7OOLLJ2b5z/v2SUBRzE7dapN6A4Pq/jxqwQeJI9m+3f/vjfZ2VAmzeoTnyshNW+trV175iLNXvLtHAKhjQCIf++3fv6eaUoIyXMrXYXCIOSj8g/44Ue3CaS70XXUzgLiBZ8XfN5oc/Q0pHntL5qdGtDxkoZUe+9MAd0iW51fvTrr3pZtASdNVal0uTNuCyRVNZtEj2DPr6xMRqt7Zx49vti3AsJBFi1rwJpoHdyGauqIjkM10cE8/VWSRQIUU4ymDZ6TXHvx9A/Lt4pmpetP0jv87T2EmtWK6+HReNinzWpvcXUUfaD7rOWwXF78q/dCbK4/l0Uaz4ODhTG0gTn7PgJpFt+rmi/HHwCp5+4uJuqm9cibCnH/W2Hne2wfzg4/tHhzaFLnAS+OyYRsHR9YrGIFGEggCJT3lEWT8e17Xvzk3xzO68apBuQYnHJMKrSR2k5dXF5DRu2vHdOOJRiRVqin1YwFtA55/WVplveO9qee9j7+M0ANp0ulDGCIxIw+cqsIr1rMJtdXsOmZxVOGAMovq3uvzvfLvdlolqnnMgwem9ULYXrvXqGa/DzB65qTnJbz5bTofZXtHU7CMsWVj/5Hv+VZfbSkcrR3mMfhhYCqZO+DO1u39/vq+vXRQp5ekgYDAEkWi1dT37z2nkydMo6Peu+1pGFasxddlVd/Ft3K5PN/xCCOJpI0Lq2H1nE3OW8+x9koij0+mfR30oMrg8mmh03zJtFNT9t66dUkQLnrtrwzZY5dPdj6+ZjmnORxWpM8CQCuw6De2OgG3RwEb/Cx9kWt38MXKT7LJCA/yU1G02EByfTo8NZokRsieN0tpG+n4zb6u3nWqX45rh1xPT7cOxxlzQnEkTm/NH/CH91+3092TdNNcvdtP8ayakxS3m7Vn4Dja3crrVL0dTh523nx+FpivQsADDWONJI8g7l2knE+amcME0vdcBhemO/8zvljZ0UhbRr2nY02smMMs4I1Cof02xAWdl3SKHJDBEXWeZcWnBxqEAACKOPFF2I47tsxx3h9ZD2mebMeofvQp39x3LSpL1eTPXOTP/lfeFYRC6Q81/VwabHIFqNsPMohNACVPrsVzuxOIZ02mUROzoV5fuYcqmbx2uGo7wECDRYXifzDf3Rbe73aiz5wEPjRiMgetX3Pi9Uij0URemtojWpka5nG0eRQE+Ex0hc+Ua6SilgMGIonmU6e3TYgkq6L2ShvkkVyuWpG5D/Hn+Wk+3xvXG8Snl1NPw8PVrYnm6+Mdfr1+Abk+O5fMDJAvfE+/L6IDx69kSp5cOnJ3ws/8GvPlQf5DUunly7Viyvbu2B39erp4d335sLqeA5rM0N6mHecfgogAKQbzeWi6laj1WVSzrJnAfUggvVhFxIPFqMKL8i73wMPxsvO41u/Vw62bjw2QnO5luPoMsFy+L3gv95hIWBnaQUAukVWdVqi/OfV2/MrqLya1+N2qu6YL9LHO5GtI0AIFJv3vLT6Yrw0OXjWLN7/v7so/pBbGZiysvSjRfJ1JnbeJ6u95uztXcurF/a69ZXtBiBvbUz3uouLu/14t666167GqMFk7dFyeYG9zmeeiACANB9OPEEJ1c76LmuyWx4EQEQ35//2xTwq7eY07M3J1wqBRSjhMlmVhhTD7hQJCWFQ0jT7MmTgGNp0/AfcCK9nTa5Go6SaTPLFalVFh02U7MGfNMvZG+3TdjkWiFA2Qncoyse0TkXM1Xz+Zl8AJBRI7Yx1c3irenaXHyuRbrQYNUyeJQDIfLx/IASwl26SJYvZ4WyWL1Zs8fkmvbgcD+R2eHZz88Kjs5OTlRjvLX3pH4CajQ0D3u92fvf8vglLqxvV0uGZNx78fmZvZ1y/+Pbp1+SFvHKw3Vh2np4uPWj2TmtirrZ7whoQo0e4CExYS/EbeNHsne+dT87zRfW5+YJxwIPPCQDuJntNVOLjjuqFbzV3Tt9wTbm78HunPzg996nMPZ/+yI8fTp9GR/E3EYKY+a+ZH7wNgDA5L5MMMG+N+0xP51Xf9sOX2Vx9LeFwu18HL/yLPz0OffeTfsKpkP50mrajGRMTsu5y73KRlNY0k8lqc7MZ+t6n7Rzd8crJYl8CDTZuPKgvrk+8uBjy8upzk5GGGGMvdpbFfHWeZYwN/aoZjSIbZdyvlh9XNrGURYNTACCfjARCLEEdDVuDjWNXzrKmE5Zpv0xZCFc46ha3Gm+cdfU/7Dx0mazKvZeS1ShfTTIPAYSuhMxPWvxBVUfMbrj7a2WoiAjSdLNs5gmwy2mRXx0dzZ0FRDiYdL7Dk9lkdW0bj40KUJrk0tAbDxQxODQN3XjngNZG4i7mC99UTaeFDDVN09x7Meskhk+YfOXGYPYJr4nJ06Mr3TS9+ulnQc9yuv0MdF011aM98Kh+9fK1jXSu++B8wUe+JorkcR7tOaf8hkRlgnEKkl11XC4VNvRZk3Srhda6KbPPG2GQJxBl8N21T5AQWWdNUi5idy27O9x8Qamr05ykFJt8VNchJKWPHFPbPmEEBJD5N3+kjuJF9bU8/5uMXNEbYzz9o38fQusAECiWeQ7Z0/ePZdam7KMHEwwnZTKJDHp5pJONOGvy079p7cOj3eGsCQa6rj3dSpuTPuuz/vK6XiR9SkDT83Ja4OqkEaYN0GjhPHauVW85rukY/lnCHRbiaPSCPbxGmbqXn/9bANAasUnZkY4EY54xJwIBaKCsunawyvpgTW/EnNBP03nXJZNG52X0WEO4IhK/KKEjnP/YAzkRiETfxVJ8lFj3LC//U5d/wg92XkjAan847ssPjZosgh4rIfHw+v7XEgCIsOCzB2sJIOZrRGXkL3D0RoiEPt+f68dNzMjPmsB1m2ueHimt3UsY8NNLtrqkSmgwjUk5PYvjWH7lkW0Lk/MbuCaeVTX8H9/T1oTrXwb997z72olsAFD8HBMze+9BBICw1nu88/mPfs1n5YEL8hQgkgSCT30N6tK1OQEHpKMoALsHYBF5ICdYn3wpWTCAGHhDpycPbkC6vwAQIxACsM2Rd49f4AOBiR2BPEDCQCTEGNXBOyZ6YlTEdJ3kGCmtu9a+d830182tL0cpCAUhE0rFL+VLcJk8AG8Ebl4QnNz3n3rSeIbsegAMQIgkJgQY9+BEtiEgrC/iNYggThQIm/iJ+PINEAURIRDAX+DP9Y9lrX/sHhMRNpUksvuaKCfGyolgfdIlAXjmhry8/UZ8/j+6a04EzGg/utVi9KW6nggeKxUcCNjjgEAAINiYAAjTT/tpkTUDhLVCSV3GLJAzNoDSAL2B8pQHgJmrBhYClHLiuq+b8vQsc7QF5tumKrL/EpzzD4cyNADwWeY9rZkwuND9+3yAAzEiAKHnizyExFh7IPcPyGBbZIMDURlFEQi2ibAtJwLQd2YJSgxjfeLTYwAgj/UJAiZ/jRn0t5D3xjEtGFJH1a4z1x35hB+oJp02sC/Idk1QBJtNbmVgDEh4A4RtEQEBZAjri4B0s+b5/xu2IQBOtyEAAbhzjV8+eGB+KASbS9ETjDEgAEzs2bNnJsamM/MBQEaJYEBmEJ0A2/C8DWNEYMxwfvaBGA8/NDHgx0ogBACEtQSANgYAIhCDCAAIIGJPRVFqQBQF0hqA5oRET/HQxlldp7H4tp/40N18puY4wKBETAQibExrQSckQgDhYSkGJD4RQLAxG0QAhA0JQgDADBgGBAARAxACQOsRCAQiBkBEIAADGFVBlL5uyW/tEJU4sSF1jsrZF+L9ZRfFD0BCAAgbswAQEaPAngQAHYsBCJADMkJgAd0XHONABJtMxwKABBCAAAKI8NAa9gCISXCFQliXBNiVr86wKN6cLm2+mv3p33gayGMmD891QASAqvwVZTtYOxziY/z+y8MkWKHBsNkkeHQUhuAKSdasZcHAhCsnPEwFW7hYOl2AydiacvnQc+eHHCIGJVwpYX0B8ToACBCsKzg9AAgPTwIAwjqbTrIBEdalKxn44CMS+mmxsxya/GfDl+PzpmLBY1DrPtqhdqlsezk7X+XtuBAheTi8S/iwsVYPu7Dc2f/BHxsSRrlfnZeHq5If+IE2VyBggmATSQCA5OEx4EOxlgQPz/sw6XiZ2PT66O55mWWCx07poaK12JCIMI+qpvnTw0Q5tEPL+Us/PRaLD4wthEADYpNpA3ok0BXQZtAAtAk0ABFhY6KHRowuXM7lzV8Ev0K007rp7l4/lOs5nj/GQy3aW8mgaB3aSECuUydIy136rKyhTaPBiAgPIQkTG2P49IQGoysj4HQ7nabwq8VHbuXaK34M5V1MK6JhrhpTOhUEhG/jnD6IxP3y3X+PBucsycJnZRShh4r0v/me939zPDeKes3AOlGrpkjbr872X7DmUVCuvQhNk36unxQ8HJko5pfns7LpvMivVyOfXsWqKuq+VVYE3wY6CMk5ZcnXcCQpcP8fngYWw4SHWKC/9PnMxcXo4/ra7u7BIAQcvpRUw6f/hGfecejR4tivDm/Fer6fGnroDuib6N/3xeAsP4/REwi/nq2bC58dQ9Bk1mbL6JiDNta7C4ETktqqym/Dy4ar37qZhjx5Mu2IPi1vffb21rz5fRdPvXmFcIoXFmE8bavZ533rIXCMu7fWotqqat94lcLWjpP1i4IscYyaiHE6RTGnJKUsAUbLpHQwDUkp74i+jSZbZIcvYVsrApCaOpD4vE9jCI2bfUGeZIki18aAOEa1wAqAJaIkhjTlKiZpRyx9nggXbVbSUOckSUMAxIBIiaI3gempYw8ZEH2a4RQog8CoH2FBvrnKyikLDGJYDaIcfRgAFoPf5AhekhL48DhyqrDTsczhqwFp5REn/H/C/yf8f8L/J/x/wv8n/H/C/yf8f8L/n/x3xw7L4GghsAH3shCYLCIpdcujHXRhISDaRDpF6tVp4SpBrmIXMeJ5s2OVrgHFCFII7iK1suxKSEi62WVz1GPzH9hkk9lt2HxwtQnGDiEgGeVocpVIVVIW1k110agHm4AMO6QcG0vEWtExQyWN520F7ZPtKohRUW0aww6RzZT3ViNtTrGpA+BJnkyqfHO1/TTRaY2GdMp0Vd5RiiSUagdwbnOuWOcq3cVIqDBCGAGr6xVNiFbKdNZOuX7jJla3EVNh8FNuGoWIJm0GhxjCrK2qNuXN9f40GtIZgokiWqJKhkjTzKtZ285ykvae8+yNiqibI1/4Z2hQslJqkyMJHMipPZCrnNr5Z+3c3BwR6dk4/BG/pYyzUhI9RaOUUNtqdjCvknb2RkfiU5vE2yBSSgDq1tXQtl6bV5OqvZk0IuKmedUgTJvaRBeDenVP1cFscvXJtSwJQKMbPu2LTJFllLMEFiAGqckkzb+qZIxGOeSfNMXGkslVoqvMoFPVttVi2qDECIdfU9OLddPiKmcJUocTGDwAUKpcNymTADRy4dOOX21RN61ThpwYVtXBIiuNZCjWebHRxAxtSomu7tDyEEMAtaQRjDitm/2YQx1STsruNpTCSoQUbWm0ItZM67oJ0cpyAg9PZ4r1fo1IGqlogqeL2IATh6GZhmZch6ykUQkTmkUTxk0ES4eDQgyR2DinNCLhV1Ud6rppogTmsABs5EAiehTitSFOm9g0tVoOZ0mQ20kmhuCRBts7X41mt55GkSQhHS4gEFmuGzPKKPnXvRjrug5RSuLwtw3jRh5lIH1re7GwgiVWSDGNoBGGGFJUEwM2K0gAPLqQGMemSbihxX358DKd9ohC2wYpqIlKYsUUCISkEQTbOQUI0UKsKHQQGzR68IWbEJomBJFWGkmCenfkQNrck6SIAbHCAChMkz1ikFYRyKy4AmybZgwaLcCAxAosTARjJEZkBUTZQgD2yIBQArRS2QIBJEYHnWyRWJk7kCQQGh2IDSCzkiFAAo8MNPuLxTQ0K1i/jsERVPq73dTNYjdGQF28wgAI3E0OMVD+3wyvmPH2IkTEEbKxEC75/Qz/zHijEVhHAoMNmDK/2aMO1TSII6IFNMGmbXN5Dyku6hDFETIKkiS9cZOyvm0UpuYI3G7ulfRSbhMyR1BhZCQE6UHZLtspS63EEVggPPmdrxpUsssTYhJHKGAy+3lVvqtmuc0cYQXGxGjH2dyrKtulSVVV6UjT1USw55WrbEr1mszJrY5QFijnPJkIleraeUriCIUkpbbNOcZSXVRuE0v1Cud+EEhVEqSynIEGkpZ0JBVAS55XuSSn06EJTYgc8ZsAKaeSHI6pjUc8OTo0uSyX0sSdRzrAwZDLarb7UwXiiG/AsZFCOc1fuH7K/ThG68hnxURkWu9M3Y99O5bEliqnpokc+a2YVBNv1rEfNf9eE8thvuiL/bRSE2I88nV1iB7X7oMQGpfCbMx6DzuDgoR6dvgIJAtj4mK/DtjulkgqhcnR0X1M5AQSQ21UZvRXLDplFOvdRWN623YpjD2Z3usc2GY4ZRlh5ixcsD7sASYtFnXTR3l8M8JOj4vbjYiAey8DsYUcHSKdnABbdpdbR8liflmMYQgLESCbZxAYIKrZXayXz3Cgz0VAAjGExuc39nc53dirSaZo9S+vE3dOxxsDz48bLtueFt2sM3i4eryYNn3YZTFwH9OpzZBE+a0/JrdOamfn6KjrCnKsL76CxeyNC4c70zAfEudPt0VNs8XlBAA9LOR6f/EWq1u0XQ6Li/06dov7CxLDkjTd/yY/OufC4bl4eDihVM3k5HjTF0bTuht5boyQuqOiXzW6qhgPV7sZB9Pdu82hKoeFumm6henGlK5DAfrCnzQ/yrHhnDqRy3ATn35VnLuBEfMpokS5SBHsBfQwiW4W0x7R0aUwhxBCYyDU093gIbLqr7y7LTOKqsucd5sktfVYCpoPUoElGNJkNOHhGt2Mp0238riBtsNpkVq7Y0j9R8T7Joa2DSKC6LRXjZAYtLGBNGuMh4QmTO/U7mbbpTBAAqw6TBhiR69LOMlglminFDSYTpmkwPA6jPensUtT16uUy7/wzxBmGqJldjLLbA2RPK3HdZd6WkeVwUSMIuFXj19xzPOKAcLLg8DDgkMzbW4D6zQRl8HAlsBPxZRjXjlW2jj994A3u46mFG5E15iJWiEMaEWR69o81YQQSmMJg0LMYqU08soSY93Ym9k2Kol1DzFReYXAsKIo7O9Pm+B/L9qiHO4Q5QcvOpESK6NsxIriup7WsfnFjCmLNZG8alktR60x2l6EBrkspmmdEkpZK4m1osgxxKZmmhLlcEW5NiinFWWl9bium2YMKomhSIiQkziKVRxPg4NxSYxoHHOO6SgmzeLunWluIrgkBoRIar2CeGACgw6DWNfNdLxvhF0Oi9jRuZVXDCUQXppxh9HwUU/rpq5BlMaNLclaGZL3cwxVkO0lhEiemUocjgaD5NJYSoCNvTIQr5zfOFNPkVli24a1y/PLcycPnyoi4BhdEnObkknNVFoZAuG/Pje+M8N0qpdzsu5eun4QxWGYWgzBpjSuqg21zcqoyPbUYWpQB6AumgafTRPaeQNo2JxapDH26ZKYRW5zXa8QYIVtg5O7ie5GaZIkDkdDqiDEaJXDZAuyg1YGJ0J7EEFmgCEoBsnDh0Ul15af875KYYTcpsnUGmtFQPnuu5GvH4j1zW7rPbJW75w/X58PbQQPm9qWaZwtUj5UlMNzQrLbcVwZyJOz70bVypt0X+0Bmp47E/Y5HJUSxg5JLoUptkkRyLFeIVTN59WTq3Ab2AT1smqmV4IUhYaMSdTNVdcxoVIYKGWcct02XhnCpfZn+O2ujkUCsGI/MTTTOtQTI6FhahNxNdea1dElMStBbEkxrAxu2weVEmwKDHI3C8YxORoIZphVJb7w6s2LSpGSuCHBzZ1MbFYEOebKlkVX0dupCQJkMEOd16a3v7FwijmVw9IkxSlOKTWKKwIg0a/7kG16JvDQmBntm4NX502aSqUwtXIDmwnbK8WKm6tx5WSqqCiiS2ApIIFSIjbSUckcGcBCnSUwsiMIUkrUQyZhdQgMkgFbyyEwCDw00TkrYKISXUUZPGED5DYxlYcKgFmScNc+3JeQO2SDhsPk3KSAE6YFUQoXooue3ElTD93Kn7OVgk1neazfb51BRx0pQXLTLcuUw53cg0qZo02nTKKhi1OOcikMSz1ShfHRBUqq6vWLXVBMlMOVFNyNnDn6VFa06S5K4nlC3ZePJgQpkusn/81ebSiJYURPvVGAjhpMbnPrL/yax3SXKaNfFZaPGiDlVs3F2KtMLvehlqNKa5anQB8pqhwmg3ohDVtyh1cqtVVssOi3JLbkNExEEJPWV5cgaVmErIjRcOTKkTK6ZsLq41ApVW0ekrXCgNVD+1NSLSu5l3sJiCI086moPBQzpgL1UWWSSmFL1ttoqxYNhVHgNqZNY7p7/thjZ+LZ2QvLTe7Vf6qU5uuf0jo0DGOeaUE5XYD6QeS2chwCggnAjAhg1BFPfY883kxOPfHwqflUg4izxx67tOWHzpx71BoCb803wtJUDluyaQ8ykpbPu1R8XldVXiyyAOP2se+Da06Tg3nViKWbdOmxg8nav3h+/NaNbLRcykrVV1tdUmk9CbHsFAyFwLGaXTjIxgjA1dal4NmszWawqTq4KzSrkln+5EXMuCynBNjLBGNYhUBnZxeE6K3ZqRBmKThKAzEzg3JiCBpcgyjFSxJVlVPSQEQBfg339bBsPOugnSh3kROgygkBRkuSlQUg0HKpreZVEyWV4rpKSm0aDIWgvUAobG19I33R897u7KXrWxP6NnKXASd3DKPa6mBrJsrzhtZWmwZAPgSrCCC4qfmnvv7J83fj3sPz3N8yi+EUIVXVQZVxeU6ScisNQGCXO2k7jkrMYtV8KXI9+065d9DSU8snrOGostqchVSe68zzNiUtiSDDrZ0ihUDKw8su21v8ge9Dm9Vj5XQ1r1pM+T61VZvQFUC4DmaoPMQ0k1U3yYfP3piJFbfxbNa6jEeqJorB0EACMGjsFGsqF6O9w+nw8jyvROQ2J1slvHaSkiEDAawTW3JQpFnrGF1/6iAzeC/FwyN4brU5ixJ+qnI1ixhckB9edmAYo009LEw9y6y0jllClPWVcptdAbhqFrOu15lvaynGfUistKryLMmU99+Wc9XRIETSJRQro8S71CkXRCuOJ7O2zUnlvdPPq0meNzwAAOKMkXljDYyIMV5xEqbNoszf5nlVMmQQgddagoEYiMGKO5lnkSj1K2Vl00SANhZiFgOBEQIRtMLMcrrw6yTK/mrqOkKiuyUEIBAr8sE8S6W/OK0DfRpWNOHfrqXsLxKWQKkbIEBColO9fPglWdI/xCigwRagHj3FimsBe2kkADCd8spmIrx5nfK/QJIMQt3UG8AriByj9EcwOmgBmBU9V5XMSGGvtHJFJpPJiEHX1CatUFJKQbrJyKGdqomQVyJjGTx6wDqpxV5hLDDB5IQYRdx5MKfJgYgriQKazYlNEOo+YoCu5jyTiF45aFvaGdEWI4u6mZuUCXHFiGvzlGdZm4w07qSUkrFXiNmFWVVVbWLEMU/ahG2vBO1k7WDWtkmMQLqeTpvQ4cPIEO9O6prIiGRoakfjw8dKbY6VG2NGJqMTUjx8pDYxPzhvRUYnbUkQG2MdBlZlV7N9MWLZodiEmA8D5ZSc1pomjljYaC9hUQEeGoFIuW0Dq3tOjF5AckgKTcAeFrttY66ixT9gWaMYGMUGhxi6WMsm5TZFyfYqZtTSqCuJ8FRwxGDQMgjJeZKYaOEQbTSC0XPn0OdneM3fc//aVrjNwhpcVDtpTWicsG1GMPvQn3n7vr/nf3KSNGulYC3JHQmSU5vlGLDNiKZ6G4GSOFBNgriUCLQpVW0bxjnXwdGMfhrYY0/6C5sp4CYuIYOUspFTE2D94qgI2tv0PNQdNBGQDahLJrYJi85VMwqq7usPKoR2NpPGU6lpwEmT1tUkNE0tcBc0EtJT66z70174+axVAzGqITmhFrcRR0ZTr952yvKDm6AQnGRsJtUkA+pmNFrCjvOed3LrhtQ6Rjkl3dwREt1Np0ZFbgMXiUExppyMpIRtv3oEStJNbSYjxKioiWDU4DrGqsXEXJnaqtVZkZSontwcGTHi3wPhBlJSiKRcqRYKTUhJSZWSpPmBR0bAJABXchISIhEkbCuRlJWEqhkjJHhiQC3CrrIBZBBIaPO33BHISSMjsoTwb/nPSexdlROdyRAxrMPeqgA2GRnp/c9hQDL9mp7rwCYjJwKjTVvd3IF6jJyqi0GA6akuXpJGRYZ7xERdtCQt6YT/T/j/hP9P+P+E//+a4PRRlgENQkCPdl5mQcLow4Tvf88Et3csGUDeRTISxnhpawX0KGashCnVw6pWC7K/54H630NSmwB6F0luXFcT0NJIrGIYZvaPTgv74VocknMuPLxTs7BmEX/PAvb2G6bj6tLZ+hl518jhzvlzcT47O8VLMsN0Z0jVaqEjPSrtt6+fpbj68zH1w8/n3rqRvjkflBZ/zwFev3rl2vkrevprhidl7bs+8VqzfedOtba1sb603qXLV/VoNVrhUdla3LyscOPOxzz78JuefPSOfhFe34jvSfDqYnonpTZXQoJ3jfP2uHY7mcTNtCRK7RCELM8eneTJSpil0cZP4+Gft082s7uzzPckuLn3635jArma4F3mqHoa2gmRpYtTEFOGWD46EXfDsDmVBrUfdnVkGieB73lwdfPB7ZSweZdpmmQ3beUBGDYmsI4W/lHJqQmzcZunth52aqYvqtAqfs8DR+nJ0dh2f0J4dJTNQqerqzHsnsyi/HArk0tSf5spD43Q5ggGlIFE9v1rnq62cXOlbx5CqyzhLjyYDCYgALSRACSyDgloDQEQCPDggGgDAW+CDEZXJIMICeRhMJQiECIAB7sAhGgg51kA0BoRgAAhEGCfPQZAIBHI6QEIEMK1+9OjO4mNd42MCgZzX2sqsSN7SoMwMqx2yIDAoBIvrxVsd4+0LV1ANBgBgkEJANE6IGwo4kHAMQYkQOiKaDChK6FBCASCPAQGs7c5BAQCYe0pASA8OBbaKMPuMTYkwlrC2ihYnwi0jbUkwk//hCe3O8aj+2uUCsQ1ekopJcRwCjCw8GpKpcgj+7J7glCTtLSecKd1JhsIyREhhwCcBg6BAUJTxijSg2oRCCCgsqSMccVp8H3PMMY3Ko5whc5627KIrNGQVuihkAwaAtOz1IBAjEAg2T+lGYDQmuCerAVJFyHULlkMjO58SaQ+aJ2Y84hU+TRlGKG88XG/O17JGmy9S2W0sy5MZBsQdV3tNZM8FPFq8ru+MifdO3lnngXFPD5MWAUebYd57eo0q//oE4DLsutGJbQXWmN2v+P4W6E5b65m9dTZeU1GJ1nXrRZOGEURitYFh4zK1aTjBgLQANK6YlmItZxlqwXpP4iOaQAb0umyd07owbGOSZJvTa08BAyr4eky1ENO/1dvRIlZmTWLRHt4rKX2ZjG3o+dunb4j/9OPheXcqTzTty5J2pv7KD5+NSFVL+t6OLSjS3/+JYCb35qnunjr95hfhfLlhWb9eDacRXnyO2Kpq5nWF+ZpKC5vX159cevcTpzElV9qPlqz+nBrNN2RQUUdxKV9L6aWp6wgxFJnUb/4NdcOBAS5/8G35DN1WFSc1GmfslgSX2al8ESnVCyz3tUGwo2QTvIyI2x88tbD/3xv+tYbQEhE5/4TCwzgaq92esA4usMgvn9wVlizeUMbdu/Ma7SU0ncuAqgsMx+y1et8sA7bfr/oZ1erd9fbaa/MFNlo0rx3W4Zt2hp/mFsf5lbVpuTYzMpE/4n3x7u/R76/Sq4/vaDJsZoZQ1hq2lE9je2FtTwU/dfPwsbp6WDSb1ZSfze10werS7Io8D/5fZ1lmMtFl0FkOTwrQvn3nX/d52sJIDqp/9/k0pbnrtSrRdl4uPl0WXs/6ZZHXRbOVxUZrsd9a7mrugYPDtZ7Jv2Hf93jQqM7bwQsRa1cXh6WtF4/VWPbLCYudlA1m51tfOCscPJIM09Oh0WT+FGZeaF0Pq5h4uhHNrQOnEtCH8vlbUV6VS1KiDEOQj5NLRkdh0esV7NVaQGTqqjYbO5y0F/WGvCTJxfXNR0dplSDhv1+0zSa3KisIaDpN+p3/Vk/P/gdZrWzrHZIkS+U7hde0yzxvvSUDotlYe3q7r9pIkMgZKR11NY7XbZaZLl36XKcou5G/qiQxWRRRV2my+EwbWmVVxxv8HrR/pXDocm4nHQJtcslp3TRXU4yv8ZNXTv3eRarhoRC2yvjbrZK4REuxsyHw+hnedZ0CPYoTXey5sGPnEVaR9kghho6OqNqkVQLIyrAEJTA1p1Pdy78rEkmmdepEnzki54tDveDXtMBrO0e3x5u5I2l8Ri1/X68FhpdupEZhjBziKPx+vpkcHp6OqpTXDFRBR5hO7JG2WUGRtjBvvv/8sN7Uc1EEQDioIzpoWNyqcULhKm306O+lWTUTVaGiFgAGd8uLHcjL7ROSOt5tsq6SSZRQ5l26MZDaMpzApAWS0ryvYo9CeCDQu+ajPAQe2lyRUTIyMfcG/EkuzcoTC9S976u0ryOIBAtp7QoZ6syGqJgaalABjDcT9NkVlWNCPmQOicpBbduoijGg761dLSRxp0Au03tZDa/MBTLCzaz2e50sLS0s2OSQ1z5yOsU+jHRyaLMajJKjO4+M/+Hz/pQ02UFASBwjLHnxeFdHwikNNvlzeJiB5ejw1slAZCMyV3cnKY9nzeEddNhO1ydnx8+lzkYEk6Pdo4KW8RbHRDg5stu7/I9e94AgCEMQ/rc3orkIUhiZ2meiQCIbADmPNPVuWtJ2BwgqffPznZ48YlnXz9YA4BxtmXvvnY58c4b8e38x/0XBICYrHg13XvP+Z63TFIrWwcAIcr75+XBgxuXlkaDTVJOjpODrTxpGQZw1ubi7e61t+7kEOVwstJ/3EWeEP9h30u0Ds5DiWjSn/y+P27YKjQLEAAQWUrdJCnzIALJoNi1O8s0nV3OGiNKBKS96pefefIiafL7JwQht3SS6dmh18RsgiaRYXpvOW2ykRYJzvajLlklDDGCxkdbuOvnXUayac3Gwj/ppsH90HyZOmYZQDiTvEmotCEEH6NCP166efxwtn3/DgDZ3fYopuq1Rbbg3nnfKvv8DcLaMO6rxaKhxqdgF0J4GdQTrJOLccrp1nQp9zPR3Wg2S5MtnMQQqps03aSfz71APybIoYl+RA/w780ZvpaX1QERh+88e+aebdOuw/rExhg/u2XHyuD5OwwuvVsWgUbnnIpyhoRYa1f/87VtmtPPfQQA2qGV8+6wsimUcswxq+JtuxymunvF3zEGQXcZiGAUiNl3GnvZrseme3Hm8Wtvzo3ofzjdWSoAkHWETt8oR6NxGxSUYdIoDadpHdjTHawVsCnn5rWRGwbjTvnJ05MTEZCAQjD61kjaH/dkABmBOaF0jaKJTdN1h1OChx12yt08V1ttI4Yyt0PVeWOpe3P7CVEUTYF+Wum0uwhtlGQlrHvibwE9gG8OymZcu6JpZD0IweUf/uvGloI5FrAutbVt2yV7rX3CqTsPcMejMnU7BE0EAETZuteL80mDdPfJQCTH/6bu7EV/kY7MU6VSRKzKUrY/cgNMMFBN0o08HWxeHN95w8Yifev1JfTtcJ6CmWkd4FiabhFSCwggVDbRtIW0quG4Dna3KTWjqnK9uUY/FKf/NzkRwBAIbOnWojYnDw4gJAK4pHcKAdXTQd85cA/i587XMnsMqdGw7nYGfrqJtgqPsItuG5L4jNgYIREhyHHWhGBdCJneAID3/1QfFViEILqMYS6gCVNr5MQQSdRaCfoh+aeIAVg7dLcmiYpKOe1hsEuvPCW+7QtJJHoSpYwEc01HJgAgD87k4HTznlrceTSO65sskdJ5awwE65Mc7FKWAYAYAKwjc5y3EkwWac3B9kcoVj74NGAbhG0BQBCAgu68Nwo4BgASQAhYLkm0r06Pt5PdsPSVyx/DD9N97uX8RgMaCvBw4+eatf7TfjxSrkfW+hRaAwJEiHAAyDHw4MXMud5EhXKQUjUUIQwhgLLY98yn3491ug2YYzHIRGVQFi5jAOKMqHIRtRHzBgAG8IZwN4d1xD5j7YxN67qsOgaBhEmJJ5HN25meOekUDOrLqFYzCW0AnEKiCEiIAAhDNFkDZTRh3VNI1Rn74H1kGEIgbChc5nFusDEJAJcD5K+kidt3+xd+Ur12L+mn7zve1l7SkBi08WuG3bfxSL1wFyFc4e4BSIROXrlDsU7hI4TW7OJYIkkC4wECAB8D7d7YViOlAJAAMDHCOBISEOBIiBQrNXWkABFwNHGG0pFPfcm+bJr+1eET9smuidn940hgPLS308FdwqRlibVxBTZXSLBWYoRYwqBCVHb0pIgICBsKAJ1lurUDgGCqT0+Thtu7u6267nPzvd/OyWvPuXRzxwINSTfqujY8YjdYArANEAhE3liIgAjrbAuT52CEsTEZ2qY7z0YYDKjFmAfbEGLABDEU0/HWXAAhAokQj26tSt+3XUPeT1bDo6N/eN4jK6t/qhFiED0U2rz+Nb/61sR4CWp+8a/eI5KBaB0GreOjGCdCIFqHBMjykBovuGLWiWrVIFdqPuZcbR9c3T2/ezqeLn1l7u5JgmEBNBgx+Z4JjABGHAggAkIbEMnEuOxSXNfj7ESVhMO76hkCVAYpRiumhAkhZt2q4U4gIgKRGIqLie+yueoUg2d7RWt3CqlTE3U0Knrmh8JLAy092GkaVdPBxct3sonuISDa0dEWMD70AUaMMYS1BADcBSu4ckVpFBvN34P4RWJwf9a389QLPLFEvn9H8PDdU9W2yaUBkrRvbV8TakAE5ukLpQUVlanrOlFd4JiYo7huJwsaNBAIpFkAAQhEEn2ZpU4VPeHZTyzOpdRFO7dmuVwimEwLk2wabT0ehDDIzOHixpYlUbkdDneb/kRpN3DQ7dbO0hKMYEDJhJSArsx0KDL/x/JGEnWE8XUxrO2yr2XyB33+E1kePp82qyaVKAmKEEI9VmFsZCimVqZsb6aVnFYA6kGeg61k5hgyFYdyLVlEqTLBWiOiyOtoQj9XAXKs42KURVXX4+l8PHacUVkL0+aRslIOBlXhcGPUgStYbWya7aZpg1sjxHSZ2mWJwYW9t4ZwxTHTKfohAElMurxEsMXFcjosair/sIXWJA8XpVRVySUBo0Jdp1RSmbrglTWg4BBFDipIupexKsHyNXAvIcfOFYQF0OUaGxJ5EMToIyMiRE2MVQmfdZy2tu6tsurpqcVDKbpk5jrq+jmjpLLg4cGwbTdSt8TwNKVIUXpnAIhZR4QAU+pa+MpgkIeB+ScBc9LFvAF5n6ahrnv1/I/MuoofLqipvgalQVuMt8Jq1YwWzB6RBOboF8S+EUhrksquyVQ2kCqVK6rHAAeDk5EXAPeBA+DBNnD6onWtg4DEZ0K/yTecvFuUwdnldN4uf17sDw09BPNrhGx6b54cnKBLO4ero5E6Zsb03sU9QwCEABAAMgBhE51sGc0bCCDe9XmX5KMKEtpiPnxbbFVdZoY2zyD1ivbz3i8FkBCkniurqr2ck0zrWGYQ9WruxUBU3F9jHvcXNKeqndIwMppVJgTcwNoDAR2o4Ppn1B0AkNe7L5hq0WnWsmuX06L9Qz7Qp6CH1xxNGK7MnO9978ORcpdSo8Fbv3cVFYQgWEuCR7ToJnZNVzUl2lBj/g//YBmttIA2jdv0a6dD5TIA5MHnRC7O6DpfPtdI50lHLFTq8sY7QbmL1/c1tzXhakLW8kKJ7r1Y70qszT8MAbaxewMAkzGAhzqRNSB/ja7prOny70Us0/4XwD/y6sXLeARrttI0df0L8uO7nah2aLP3sliVuhcAu8cA4RFMAAhE5J99/eDzZ1UttJebf08xrbKEmDfNq1180dEOiFKg+JBaq9q9w2ZRso8sHPXzH+tXHQtIEqCec9tfg2ooSPTs5FGbpjCZB3B6QKcAIAC2IQdYDyC+fz9m+Sj3mRsvfz78Id8cQ5JNMHqYkDfvUp8++AG//ZihM/YCWukuCoFEAIAeQQPSff7c8dzl1ajd2VLWNWXG2LzYpfvt1eRSALDdS0xtNSqFRRhCz+KYPVpHgKi4z8P92cRg6KxQZCEAB1i7SwcPAMLAnn2mGSVsvbX1e39L3CPIlT2M2/VB13QPfvgMNcYiZbxpa0cCEAYkyCOGiAACPxvv/N+arofZGZcwpX8IKCmqlFWOCl5cBAA20bZBSEii3YsF23poFvYVpTUDBr39xTCwtk2/47cfGRyLEAQ4FnkDkAEEAAgUtc7UTn2x9YF7pw/oERRmm/lwZ+mHfkJD+SkFCktHBsDxAI9wIjCI/m/+WkbKLD95YIiJroQAAk6hdHMp6lr8kQASSwOABCAcSOhvb1kBEb33WeOhX1aKlkWpXlcfLl208305Hi12MeCDD+7SiyTYPTACEAEAAaRYb11cHL15dCB4BMtGsC963jFuOW0N49FRRHYBAggA/DVdAArwBBG6gk1Vl7LgGijrAS8eaym0b96sBRurdP+hA6IE4ILGO2P15tkONzL6kacHDBAgOFj+H1/O2RgxDKL7A7TtzrAPbnmBzbQeNmAQwj3U8uz2Th00iOgRJ0Ty/DZFgAACEdORkiSajB9sY3Pl2OpHKhFwFGHVutJ7BwDGyfL2R89sVMaUfViNGzvZumJ6O2NaxWgAAUkI5qvPewR8/22PtY4iAyLG7J62fT1tOdg00GY8jD80P6rGB3kz1xlwMMPpR4/6PuBRsp2md75gFEt4Fg67wappH78QP1LBbGOTtwlf7LAdgYu3Y1mAGvaQdFkPZaUJJq3rnS3RXqtIH6Ysfb/Xlbq/2N/3Nv2t/qMeIDKpQfb9RjOCOn33xVS5Xpk0tW0xn87nLUXpogc9cqy/48bpye7m2ZbBGGjbut5/uk3+ul/lPCDQo8DL7dHRrz7LeQjO2XQ5nF5c2MlscenmDzaLBKaUSEI680ba5XCKywaw052tIymjj6b0MakggebBAtJ8yCrAx21kyXC6M56O+/tei8+ghl6SSXVJeHccXmwplxoT+rS+mA7HZ241CYtFJDzcXbJswF85WpodDC/uMloChcnF9OY0a37CL6kejwZk+q03b5/Vzkga1Hx+cXYv3du7WrXDbWyyELB7Sak0AAjlsWrqfn9pXQRs0c69H5lXL3qEiGA5av96bJRrVUv19UkWVUWsY8QRZRAw6pIu8PKetC0cRHzmQ5WnJgNYZUZSdqlKi97aNuWym8yyDCKbkzAkRzSnqJGM9Jv+Ls7yGqSNbi/2149XdJwFdZ3GWZ6MnwKREK1DBqLFbEIkQ4wx5bmYKG+QEQEOKFo7TUXZuq3bloLTsyoJRy02XxJdJaU2jmepNADQ5IcdvfqqrX9vGEZbNuX55d30T/u9L9z36YxYMAxjmjSpmuh72vRVxUqNRerAlKZlXzy9dXGUqtQqCDJpKB+dJ8zgUMKLsyI2GDaBJ6vy8LzJAMjmtJtt2Ixi7pNh/2Sz63Z+nt8jS2h4cvzE2Zu387RrrM06y29d36vao6JJRlkEIMVFb60+H0XPVzBtZsiDFIPm5KXVEQB81jy9v5UaJSRKBe198zPgalw0bvNOt7ERXeu4t2iuFHpCIENCRACUvlo8/YGd8bCoAU6Sl67eveq+Jf7Vm9PfKTnUsK+F6WF+sJGYw9KSVg+Feok4HnXE3RQAF9LPyRPj5dkHzurhsmWKOib5Sh96AoiYBdPUtbVTMYvl+ey5W+el9oRNjZoePdgZEecht8M4rE8H6be/BhS/4AsXj594fbPZzKDe8Id7M53pIq0636whkhBMNeH4+b6SOF0idptNjsxRJgqZ7QMBVD77q+Ti1WVIa1Zz7VdafyVu5WUJ2RQhAAfP0/sm81PRW2eKPFLKe6UZ65JW+XPf57/5PucUgBgn59VK7WztuMlpAJS61a/P74/ZpTNfE1UQ6dEXpMMrGasHPr1yo80Xz8Y3XQOBLaKcrS/GbZoGMtCT1SKbZAICf5bRrGKLVMQIeZ9l8XJUecLm5o1f81f/Rpwcbp2OXVCl8cCrPw9Hh2MiIHj6zSsH23ez+g2q6+b1RntT7s1yohewpmxWs9XIA8ZfwfjcjcF4+4lJdDVC9TNjgm7rQgCAv8nzbadHllTNSnkqCXuJ1gabu6veYCOfaJWICXTxwl//q8X4RFXoGcfsNfM6HOX5xfXeKmUA6EyXjX7+fYVBeZgEvDjau/XZSRsjKuvcC6NmWo9sKmxd2tior648/a+i9+62BOeCQXAQ0ouuyRZEAOjHsq/2rDNiSCCUMSUlfbaxyenH/KNmu8PBeLx0n2vMUdPpg3OrIhWKT39wYrM7JAaTu6SJxBwvr2Z87UTW6OZydp4ZeBG6gr3R1mhzve85AOfJ3uVwWmOtf69J2yBEJCLSeGIhCG3OtlIcvZ+1LV3XT30XbLfh7vPKxd3uAYJIwkL31wD0VKZWxgS1pqTTa5/9CKzDCylRzIPVpg2DkSrR7SxFUo2MyrQ07Sv344dGFQCIeflEKZE1pdel+WkkBNAhKMMzT0IAIpD3p3eIN4tnxzvDkDRavsbcNWYq1YneMYZhICRhZQyAGm3ENwKAAO91lzEBuIJ3XVsahoyZc5l3vQ9mHT74a7aViBgYQ2sEwoTNFT88+LD2VSvUsXNwPd6+OEfFHbafEPKRqCQhAAJc2949EDEA/LVt2d0GG4P7MgKTBjROuVoeW7ax6K2sLuU2iHIBAUh2j8VgrSfyhM8ygQBAM8MIhLCW6HSbQGs3w0EDEQWguZDrutMRVUOMEhJ2JICvccxAABEB0F5/vgEBCFdYa5TMPEoXFTYk/46zLYAIBJBIp9vE7zBoc2DxF6DhrZlwh6gm66syBfzuNgCj3pInJF80CKY02PAAx2ACAMGGBAFM+QBMdUsZLNQLlEE8pJ6ZQQQARIwrJ2y2OkqvmfmUlJhvYmYQiD2DsJY9EQAiwhWuiZyZTwI8bYBTXDEDhCuUdaQu4nfOkvLSgVAHacImqIjDyydknFv+PdWXIJmR/XHgjdaVNZtuwNUE5q/0al4e5oRHW8LgIgIhoC/scPFcvnp4lrh9taN7ERfeFzwjdWmYdJNM2/dBaLDHgMmkgRXIKdWvJknybrmuX3eTIl8wvDmllw/Yl5Nb9IXIuXAgrKXHjpT0r86NQGfZ5V6S+O9kntBOKvSA4mbbf9B0Wb4ob/lDmRo81hzED2/fiyS+Wq2qlW4eyEoU/K1r0kA6S3wzkSL84BuPNYlhaUURJMsXKGdumlKi2Cc0XcHio9bZZTbcWoYHjzV9ls+34TtvQVnm80ybXzsvPKrNgg8om0SRgHymvErViQjoMSXyCl0sCYCYGer2refTKP7L1QwEEUnFFtYIHnMmotWHv58GRFC/7z/0sRNKgNWlrEqTWvHDFCJCjzmJx4d/xofAFJx1TzxvYFT4Eadgwc2ryhynDhfXxyRJb0w7lAIdg0G6mXY4bh1sOiWlcsDxb2HRpzUSw2jOCf+f8P8J///G/j+6FNkcay5mf+1hY4Q1L0ZzWF7QQyL0UOxugwbaxcFDYZV8BCABDSS4UlnHyKpmoiSjEi+PTTLVrBKDVclg0LwpoyEb0SACQACAQBvJNj0ERhiVeIj+OCISGoSIBhOS5WsgsEEVtP/sAnYCMNIyRCmBRGUZAcKyqujH/SAAe568B2ijgQkAHWBdofWOYYg2ELQEKSoBdirpqD61QVXrGVq2ymgZjCBv24zU41pUH37WynhjLBUg3Hnm8d04oNdqttkfHY6qQTsbksYjIao+/Ss1cjc18+xa5QKtKZvIntZTNrWGBID+mjf4hYP14GxrQBDKftI1pP4I4/1a6eAgR6EyzvTmcr/Pv1i8Rszyl80vMSqgpoEguHmzWVo63BmrimP/A7m9daM7l6OA7XN/w/fDD8vGjTCgc+3xycbX5EFXyfHk/PouTz4zovqbL95NO9M94vyEYdgZWqs4Kc1oVXm/jumXyzbtg1ol/hPlqCReI6jHfTEsOG/yb6rJRGDUx96ZP2j7Vn72gQmIEm56dlG0Kjlch3j4S81ZkDLF4KQm6y2Dw6VM5X5/dnFjY68DkOs7v9GPwJdfxFoD8WLlp/7AwQvUlYizxfPb4TPBqrR7cda95cduKc+L9H0aXMouRO250V1CAMJcqA1KKU5Dl5Tx66cEAwht2opJjWSxQZbfJugn/pTj8fRauHT3YG5KuLI8u2i/EIsRrWP88DMWZXSQQQRmJlGHMZU1aoYng1FyKtCE3Tux2V8k9WNQR4DPXxksjaksJpvtxB4iqoZY99slWub1k/98W4fZ5XWbxem0XabcVR1B+v5I9rpm0VHa729JlXUZswQT2l4m55ev/MpZni1Nzq76ahbT/fr6ZJITqYRjQ1j+D83PjMMs3A9MANmLNvEdywMAAsAYY0C0uQ4xpggsL+SCs26Pu0EIdEIibz8Uw5mNNmFbXTBGEV5ZC91u6sZWFaDLefhlmZhsqUy0dfe2kCIxGtsVhD5WBIvJnq60cjv7w7lc3oLypLZud1+GWzP2pObLnaf9bJQRUZhOiZr3XJV3RMbze/t6eo3Uy9Nd7+7P2vlcZEq4YXkxdvneeTSmdUFRZgtbZqXY77hzNu0V2vHOeJyanHXtfgiToTQY3HvNrK+6GyshhWETh3p5jRsa5/1b2soGuvm+Ot1sLOxWNaJphm3bDKaD+AlvC6476roevOjhLDRpPI79EFJdd13GDPsn69vbux+8UAVg+35sMiFmEsCMj9qyef14d1snmsEkAoDm0zaT7Noxp2PbPTchMsZLujM9eypXWT3YP7k49YDHQdb6ZgnHXnwrjHG+mpGyfR8cvy6pa5poP/hMrxKfUR0gaLS1/AU/SYzF0ASBlqMdxUjCtF2dZ+LSI/ebaN00mXp63rBGQ1ifTq6po7TJsk7Pi8Ui2rrY17lOi1YFRIEYVI3qixo6q9Nh62MU52KTRVvXhFGCQQlf5yxi1xikEBI9Go5vV+fZ/5uNbrrJxFkWEi7/rI8sOZTfWXw6ltlLC0NggzAcnrW60gMM/1X69GvKpYQH7wgeh+tu3rbni/NMeHnT9oXJ3BBtk00fhND5pKFizkQ/7keqICAzNDZVIWnqswuAg217zXo5HDriTutsYadL20X22Ej985/cLtAhaVsVViFti159A1e2aJetJ3FOiefp0qi+G6mLIsx7Us4hck9urBf7twYCnnrlE3kTlorEcAd6ta2S8o0S6EZ5aYMRE3P39udXP/O6oU7E1mZ2VVuE4Beq7e2rcVIGv07vxMW7E3ckjG2hx+GE+U49uUw8U7scD4cX0zmULZZA1izEx8SFaTD/YLpUNu2/bVsM02aVxfriYlrXxdwCbvw92lZRUoGyTgVXLLtcaAPIyQ9OQ1FYtL2Ss3r467hn35WpvdhaFsX3GIY0nS6HzryMpjQ783S8HNZ1GtJ2DtPmd2+pK8BB1rFxRoEoIr3nFlWj2eNawmQMBIi4L8Ea/6x5XwBGSVTBEEXWcjFE3mCtUHoWri8yrdqg8PjcdHlhZq/5DLD9cDgt5k6lshzDNIsmF7z8JNK+jUNneq7r2hrfldTF/YvQFkfDhtJ62SuDLCcR3bDq7QVXJQbcJVenrnfOwCwvOKhQHpYhFPPltKiX1qAeO6v8h/MqW/4B7XC4dDbYou4N+DzFFZO/D+BEhKPPhvvLKq8ikycf74s5AYBGDNleHx//2kexnC+8k1PBwSsvfh39Shma11/kNRTmLW4lWSPWWpA83kbwfJsOp3J52RiW6Fj7Jpi+TlU+WohVSvqPLRph7ltJVR2S89ULi8Z3TBKzTrXoSWy2N9NJeRa0uf9GQ/00DefXTmiDSFRVIbidFECTxFmnJ9R58hw9S5ua2JTdYpLF0hv9gsrK4Po+deWi8s2qakrDAA0A3MGGxtf3+tFeyUTwBAKEAHzqdZ8S3cC1YEzMPRlzB8B35oP+iF5sDk4BY8KyOLze2dRaq7U87obwseGwVz75cPngGjWLKh9lwE4R6Pxu4mNbLHup8sp7XvYXpk1e+vTeYtZEQkxWk5VQX9feX3/tcDWqdnrIMajxF7Xv7gg29Fk5W0RKd6aBsuT66Ops1llkMZ/tLWg5HiLevXp3tZfk3vIimay60hapNaMPXW+avPnD/s3dO9jsdlj04fKywSlhwO3dd57WVWX5hAviWcOQgZAQR7Qtlf5rGVCFApqfHofzfScG3tDjbSBuuEz9qPrDjCagLJtGhVpJhFY4z9s6VZyVFcwFm4AsNnk+awwT7nz9WSTGXLSLXNXJZJU3lXKKGLJo5mOEFQbkJIu+t7ZNKNIf91VerRqJhsqYw9F3/HVHsqwrzyddAub4epmLcQWTIp0n+SL/w06vHWCz3XI692Z12RAN9Em7Dal0qVzvdMKGRQAhoNGFa1diCLDtPJ/kSZYuH+DE4HG4YofLoMtOvwKAWDyP7833RkqpsRktlIhIFp1XtyWOOqPSNrn8MPx9eeeUvqWjN+1L72nPim6xqESRISKv9XRKIwxMPktrm4bZV8JvjatLXX6eP8egSNp831953jGcrMrpVK7mJoPIrpa4fLVuzrPQq3s/A5Ly9NltEtDm0PzmPMtH5ywE2kDIDOerc268ci2oZDndPrkPAOS961ndeQVA+w/+PVc/tFguBW/NfTw4AD3uBiFtUXp9XxsCvFb9xU06nJnSvRmS7pU7JEIUUEjd3U2U75c8yyMJeRLXjy/k+nvaM0d+VO3iDQhQQtIhr0CDsDdtUN689KHiVZvnWekJBBL7a8zTcdGtkukZDhevk+ABX3uGLm6rydXS2OLpnv39Y8Emi7P1bVPdmunT+0TYcFd9amgndyuqjXEwGnKAU6wjgOH+2Ugu9E+Yu1d12lv/5F8AAOZxN8TifKb1G9sMAUw/nJ81d2d52f8SmE7oC5IRCcS0BZvLT3c6LHfsZVcSAND86do0Vw+NtfO2qxovIIA0VApVYlChME39S4vJrJ23pu4uP9cAoNLhvZ3FrS9GU57ta/KrCDBLvb8zp6vnulRbt2+O9xoQaCMBDUDL5VFbnV+uCMAA23Xf2w9dNaE3IIIiXCnBiDvjvPpN/k2xL7tPnRIOBP5xN5DUcZl5ENYOlzvDYfbcl6Ch/ugoK7VnD6BtDZeHzyWlm26pUVmWAiL1r96M1D2XU5neHlf/vj+HCGs1OQuKAtrIXDvZuXf5/r1Zbk0/nvP7szWhHd4bn780qsqtm8ZKtycgYHnRT/mlWx2F/bOzea80AAS/DmNDMezmdp7mr+2xAQjrCtA75+TWc9nYiYANBMK00e42iNTur5NpXH2RvpG4DZ8S8QIA/LgbUq0SnSkAICJRrqVyskfMJiwNQ4QAQ7qrqjzJ9bCdZV5HIRBSoSwZ5YZUakdffxoRAILMWBYSkIBoHWwfvG4q7kaajfe67KIQ4EzqQn7Z6MwsY557zQRQasiVe6sy9ulsxcbmkD/ghxe0RprZe9+g9eyFUNblL41gQFifHrxvmUp1q7tM54AwRAEgAQgkWOvRYmi765fDNBUBn2IbEEOPtwEIMIINqUzKRdcZ3che9h2/R/FgWwBKqkX0uivZZ80i8ywMgKqcq0R2s64ZNdKRYEMh7AI4hmDdayf/nctbKBJBkmUTXVkGAbqJscrLHFwuZl0DEBFJUnFeNpnvdDm/Pss9gF8u3xzLuQHIlH/1V0RjLdsdZ3jxO81iZgxhoxvDdtr91VepLtzuAQmufPsveDHY7xiku/UVz1vOMBiCbO+CCI/HFXiPjXez0leZBjecvfKEcydCAHTZNRlx9JTlGvrOBwkgiVXTdSYkSVf5DoZoDZGQO75/ikEPXv678glCI8JVk2c6YI2P2lelbkhlue5EY62JecySSM9mXteX1esCUJiOtwKBpNMrAiBiLkIm+Wu3ViwgrC8Uhi2H5KfHdXshZhsSIUHubxOtowjH7zweIa1J4uIF0wcF4eyOuODJZ/x4G4jXxBu8oEgn8eCzhyiPB/aZO4K10fhZKebl087rrDFv//rcPwBgLT7PlEJstCYByToQMgANhDs3viY3IIIvS5MEL4S12i8AIsryPmsAQHDKSHwijt9xvh+7P/0VvAHI6kMXBQQMe88BgOqX6cs/6Xf6eDPxAGj9XevqcT37Bxbk5wEApIxY2qeEPAEQY01T+qUvFJHdaYvCRwV/93py+2kVLt9fPd6GM2PFbEARySuvv+3LMOLi4HfGyXrEFEmH3WOOCT8v/zdZA6+NZ8/MxI0YEqyVIL4RKPqc52sHwGnpRTwJkGmOBuv5LHYAfJl1yq8BiIkaj106RmNeuHYHAK0uC0MAfF8YABKGY+3KnwdV3ngSENYlmfZ9e/36hJdWARA20VNvWSIDINi0Wjik7iImfT1tRQigxXU1LpZVnh8+zkYyaSUSyTogzQfHBwAMGSJsLAQBDk7DteOX79B6gIKQByC7ckxY1ziOzQNzA3+BALQBhCAEeSB4A4MaIgDGMXlaIwBgzP3t+8cQIsNY645cEACCQgBph0aS/9TIKGOd8oR1xc6XPHtpZGP7yScFAAjReOuE/P0DCKF3zSwYpWalzvolvX4iAJk2+DILtsXjbLOm7VNkESJrAO89E4EBweAEISGIMDaCACAIAMK6pJz2nRpm2FTBWhpgQwMQQFgrgIAAwsbyyRMjECX8vpcBFLUZ8/t/dpS1/eSJrAUIz3zqiX9+Hj70DwRQakQMTu9I6UWwEyj7gjAANXSrQ55jL+s67wxuBEXA/KzM88a0F4+3iZpSF8AeEFkDAhEIm7GuYBMFIKwvPrWrRBEeVoK1AwAgDCjYPZEHByI4/QhgXOtcrJJF5/reQADhiPDO51uff56kO9exK8KnRLC7Tdp73aQ7Y5vF7JROUsb5Hu+osisXJIAIQP08hE7rYMPja5RkpW+dEo5ChCt9REBCWiUijyLrCgTAiVA9DUP9Vx9yry76G4a8EGfRhx+8c5H8TiNmNW8DiPwBM/uodXXxC6KYdbwN43Dny3XO3yN8veeaZxasS6R602kv1j6+ho2OsVjGlksCCAARaIOHowC0zsbG1jRamGm2OZsvIAwqIFy5ANg2bHupU1zdS35l/bpRRpQRH71ncnZZl4erSs0Lq0gotjHJDTeLbuujQ4pYhHmz+l6J/8MeuFe6F7KTDYSKuc8zpw0eX0vgkslOg8vxiLwikmBqGlWLMR5lBOtTv5Qk1nb5KQsCRDjq5NJ86llIIHfRK8HaNNN7l8xJ1RmbfnRMtZ9MXjsfq29raJcOEGk9AAKCcXi8LSNjuGFIM7MRPZzWH0CUoKDZwvQPs4fhegReTrOsd/3QWQIgJFqP3tN8RsEp7pe9W0dCFm9djoTzibHTm1NbxL3z99yyvRjePQEEG8ua4/uPtxHyuPaHlcN/FRM8GopydZJVSWEebQbsJj6u0jZAxBC8GDF26ktzPsqs2D7QGminQgtwLPPE3v/qpDnXnki5l+/QCQYk5nzGO/0zIo+zAQh3VnF/P4vu0UD1qVroLlHh0YrOZ+WqMmIAJyCAXLi3fOafqpK9LsAIrQehjyqBf2q3nI2+s3dCzvVDq04EAxPrq+9pj4ZPbD/+BiqOkovbJrOAPAq08brXyuFRu8lHJUg5ggAAm5AiNR/+zl2ixRiCWYfANdL7T10j/+LohaiEzLANAYCwDEK8WnWpMaDH2RAAv3j93e2FPZoqesRhfnF+uDd04VGL9LWn6ME2syUPGDIIxst2ZNIBzAJaR7iFaowQst/dsS/FKaME69IAAOLrdyAHeBzuafmTvv7zllMPi3tjkUeYiBtStnd12ppHLxzvHpMwCwhgAXD/hgCeyYtgQAoEHADCvA3lr50AgKxzpU+R8Xhc7p2YlKz3nYAeYUaIPO11hcOj+TH+j38BBt7GWu8FgxPWp22haLbxELLg8bhyTPRsdbWdIuCRbpycr5JQOPNoRsApNpWwuSQgCOEhpcflACDkVWoXCSCPLFY+z2NqDX59kfxvvlGGwxke6ZRlZcZDg3clCfJ4JbN+MUyrWqDDinjxnwntJB9VlJgtgLfBYUestf5paTSiuwTi8DaYxAn/n/D/Cf+f8P8J/5/w/wn/n/D/X0uk1sPE+itRBj1M/D0dGVTBqBqBVNBDEZevgUl/JcgWWFUCuZJjO1BJXOZhbPQ9SayuC2MdHjJFWyXIqBK4AOphaw7CIMBz0nxFp/nTHALpoUKAcMg9EpVtRLk1N1vzI8wcbRU0b/6w4wLI6z8lWnSow0M1qHM2ENYzJJH1qWtUdb+vkv7SoBNYJ/0kVKV714sCtbOoavZOnqf+BIjzIIvTXOn+d03DQz0a3FvDanctF3J61+uqwEd+dChJo4HnooMmgQqxUhrlnCpZHGeLVId5Cv22modpN7joscLj18YC0XW4dh6sCtHffiJJslL9XmzEVKF/cb0RYO3cOYRoP7HeRapq79wgJXxydcVVTPrK3/RHXUvz4e3tdebVakc3Lsmgsrh7ta+HqD76+QbD/eHlJiXSkNVLq09fz6CS/vHNkAB3h0fMMbbnFweUq9rGjQ0qx3RyPkp4aTY/9srLsxx6aX14VuOXvzYtemBaP7NdicPRS0c7CDaff6kBrHzj1/21qTo7PgkUP+Z7bYwT4mD3IHJ/rcLyx915y4ug4fF6JfDR6ph59cntvrg/D3zV597S6VJNxeuLV40fmtHRDzfw+MXfhrWICKtHU5neWj/+yLVl0PDjLizN5eqsH6IK+1R+5+mlJVTlXvMd8gUrL0bY+7mef5s1D7Cyvp3Va53h3dv7xh85UsEj4pc/GZp4WHRLV85lrMkH8M2ZzEAafPyHo17W7IPmOySWvPnck4cgHTx/kfROKq6duXHD4MWb60EVEuF3et79Mz0v8eCp27A2D/7JS90zv153rYKPX7+YeUi1dWF1BAzP/9KJ0W5H3ejKg9fJvdqzT71ZC6D28I2nqNriy8NJoLiwv1bB00s3dkTVa+HsL5ntQWvf+l3MhplHhdt3b7vuNcx68w/DB2RM4Tt+/K0Lgd1Fw9TsPHmjAybvz1+ERSKo+/1yXAV2/wo5P0tG5vDRGwDbLx8PyVVYffdvDLQrL98Oci/E9751FNN8aP25beY1MTw9+trPW1CvdPOpg+yHJIxv3apttU+c7UeEvHdrtRO9t2+uDwHUrN65IipaHL90QnaB665AOrqwV43h2b/cvDlacfU9h9bcrHj1/Alxnrw88APxXy9wsWPC/kbdgTqG02Uan3YStMcvXxw3QL7ZYFVoJosCrNG4/phrFpuzfkvtKvXW268nXv2hWT+hqtHGaU0EzUVMFqPmJXt3Z7T16tcAKtH2blQVz02MDndAsDgLjkpR48MvWb6/hgBBXB+GAtoYjelpRMyT9X7uACJUihur2aAe1nD3Z7glxenqgHkUrGxGt4CsJS2nAT9et6jYAW0nCXAcnlQiayQDicmwPwS6GXPsh2Qhh3pEsZs02abokoFfJ3i26adKQLuDxDzG2PWZqwtOijvLJHo64GBVmE/HQU2xm0RZRm39qVgYA6Q4s0s8yr0EUux2W0UBicqK9Yg5JjaVcOruP6t5AHeTSAJiiuAhkQDt7kdc9BCmBCC1GhYPSyApLy+Aw2Q4CeDUVrIYmggmunuNQTZgkNMgdoYwCVkYJ1wtNaM+oLnEdhww6uUUU+1siHUYDnMUdJ0gunaOrqD5cAoqeBhFREHcv4bpXAugiQTAtDkbiA42WFKtpKhIvxpBROGcU+rRNy0wXMPZUOe5xA/JfgTIIbexiupHA0ohTaOB8dQUv5MxQNq6MRmS/vqKC060ac2JaBMBYl2pXBjYXTmxYtdtJWRIPjzKGfzyzfVg4vjcAFxF4XnFIXNPuT6luny49bpXQwz17P05H5C7SzsC8s5hrVQhzsPCmzZnJKNoinKz/itEa2ZpdQNAGBnkxP0FwXDlpA0SaPW9Wa0d88nJZqzm3dsz4e7jfmczLYg0m4aYiCsH/RZpZ2s0h/uveQNFZ87eVY70mwejFOuTi0BnEWR1sPbYPA6F2sWVplAUc/Q8lGr9ahDdbOPOIBIh5NXxad/4+ImztVj7N/74GlExxfXJeu7m5jQIe9XysDtc+h2dYU1MOt5+ajOZvLHVQfLSnUTV/Xl49e52S9EqMScXLWPOLC0/yxzXjDW8O0uAvuzTHj33IPWT2vOR6t3VbbfUw3ftHYqiMMVwtu9A3FldUpWF/YWFey6oOTi19dL8hurr9mC8+uTHzv41imUfPHZjLWoYGG5f3u31cE3Hi7cDaONcl4BkLt1a6id4Bd+cizNYPnemU6wC20/95p/G3BXSpTMY9YJ848zHtdlYi78IL/WTma4eHQKcXjgKVdbm5tR+II0KPc3KzYsWjC5deZF5NMPLZ41hLV34IVdawez526iK4+yJzWyawwdHGdHT5uz5ISbvPDjKVarmtnrka16tW/ezOhjitz5z65lYLJEuP3spMITO9eOPt7IePoJw9Yl1aMarWykZRLzwxkF/CX1b/ny8Yp7Fo9FpRlUCtx9fH7Rzg3BuBBhUEkm3Hh3nVqnV7W/MFw3B9aNfm2z5Db+75+edjaAK86mDy4E5Hp+9uZmlBzcuDCwkWwULjLX5xMVZimZcvzd/IG7sLsHZ82eprHjxiduCcOmNW8kGuQTOPndxhMLeO/aw5gPaP+l1xAnLr7D797yBgjluPTyzhgDa43Ue9rOzQyF3KREhoNOjejCD28//UsnJXh0kuQqsLL5mUs9HHIxN9bBzJ+cW193xUzfb1oxW9wDxO54bUTykr8rTH+mFaurfbrKJ6VLumMfEbGU9A+rXX4sz51Jf+WA9BFeBxd1ZoBt1pztGFGWAzc0TEu300sigeQiku3cnavrSgKz06G5dMOVWFsPop70QHl4i5Jkhuc6R0pQ06CJeGeZhSMPcZc8h1P2QNQ/UkbmmNEqtyJ7F7bFNpyxgLU4H8aFZbq4z57YRpOhRmg9jhiDwZDTeecMrY+cwM5UdbNSPg7Esl5Q3rtsIUGczv3kv/c4p9OWBQd0UTOMLc6qh4MXQBOGHkXGwgTZJIBSljpSgv5IolVTFeDhU47lJYq65jvIAmXEz6efkNncJ5KykSnIFubDPwlwcGgOkcQdgC5cYhPCJkIDUTcOL9fJrujBhjnEYJSWnLjqBjEq8GQV0cUyap/Rprds0BL/uVW9nAEmFEVis1KaqDCKKh9w8DGU+zGqNuRsMBok5CjOfsuU5YDDgHCWKssxfUbQ6ussU7tY8WKrmeZlnC1wmXCJXKcpzsqpVlx8mFgJb8zDXmCrM8xqYOcrMWZii7A9rINyjMJbBGNQtTMe7GoDiaKmuKXcPJ0M3PrOuhHL/zsZ8paPOVdwm/dQFC4+3IskpnPRdwKNVSLkJJw2IrtHpoFPEm/3WQF5NJbnf78dKlnamgzaKze1cmAwbAVZOp2D1VzwkK2x8v2uA6J3y3qBVIjae7FZbWo0J0K4brB4uRISYBw+mtTDN2cU6uHBrXI+Tma00BeG57BsDyQIMLM7nQURVeSvTXbhDKoDmPry4MvU8mHT2LoMUb/mNl4xwrNfXSfOzs5VAgAsM2ts/g2f30c7pYT+I3eNGhZhOd2qHjvWVITItg9FpHRPxYBsZHx5OXYhrP/LAquDlazrcCkjNbAigg+MWQB5cGoPQ7rFT67x6yBzz0ZRAgnhwU1aF0dEz55NBb3rtxvIacxTzvPPYyMD04Pk2CTfD/qU3jgM6vhh4eHpzc3c+UpuvBQpvK1zcbjU3S+Hee2dnECx/tefMpSBjpe3j0M1LOpyuJgyoZNos3uQeaGPpcAOGu5PjVgDp8PQo4rS4fgIQlFbv5LYjbB4cRJmdnUsU/YN+9R/RKoJVYAFd2WrqFMNv88slCS9/9PmVVCBfulRIV+9akXrph+/MgaM7Kii//G14eWb1Gjx4crsD9AnvXor3FuYiISR5DhuPXRLE05Uv2pwKBc/eMeka0ut3F1vA6KFqz+5uzoO7oG+yABdcsHvz5YaiK6Xop5+9/uDOINa2vveP22qWtdbe/4zjwPyce3TPVEyL48UVio9+XexE3v5AjrFAevDakfMnrA3fuZgiDPr1Y+e6pTa1d5/ftUh77xkbcP7Cs5d3C6TCPgtbly7UjVP/R8ywom4+v54N2dPXno6xtrcv70bH6ZUzP2mtipg+djqSQP6I006mwu9yvhG/wTVDGl658ZpMZVO0zFzTja/Px1qu776Cs8qCxK1PX0LufmGemsg89Mtr8eYH4XZutIP231swVuE1PH9RJdUVmTz9dW9aA2DjF5ojfM14bTbzvJhzVzZUJeJf7YNT8PTKjYA3tp9ajAAeXLgzMGvafj/6AIH0woUUUVx/4iRZo70HWwJIu09djDI91+TVMxujGu3+NguI/InPHw+TIZzcOXNHgK8vNkp469EfalAPfO93nZ9/1vJXBaxvxo0gKuZ/9q/TdAa14weOqgTsM7+Xfs98A0zrb8XVb06KiTA8+gPy3ryQG3ef+NyiAAOW5m+BePb89lJJrCLnfNFkCm6rnTUzFVwJEdd+f2UvSTieLkVF4W4WqW4VZOXB1CAsw9qrN4Y/g6Km9SjDpD+MBmQG45FNWlRjQSR1q4M+amZtKxNG084FD052SRGwAFJ8w489bVuI3yUhA7HptwLs0agGSLv93Zyc6nq8tk/VkH58RlIzOJdtjEucf4fnzFAUk+K1/TnsS4ikuXTTrXM4pcP+dn9WxxT22q0XYnB9tGgZkHmIY9POhiWqFLW0/ev24aIKPGzkQqrkhOcZa0kmZSRAuXl6oUoiBzAYj0cCJjmHAf7Qsxx4jQW4rrMDKTYtMqYmdcaapRZD8jgwciK1s2hFUj0CUNvUTWi7Fg0oevl/mcddECl8wquSIcdNNUBS4xGI6BlRpG7MPuUG0ovpxX0JrJQCxQyCtPDqEUXpXvhBAoIKhrQGoP5r/uzTqlJUPTWQmpUQVkhuUj1u5FoNYBQTKmkbWCZpTu5PsjwnpxCmrxzcSy6qaM38ioRZsiA0WIbk17QqqODcHh0Os4HxycFQWN1OAl0DUSq3TSNRjxUBOTYNgng4rbPB/dxutwa6EUUlEmAxVlPLPjmhBVgQJiU8/tx7C1gxYsD025iM3WUMoT9MrRDOX/IuAUrLFIBkA3H77FEQApVEY6yxtpZizCgoPvu+A9D9euf6ruKlvaU6KqSdjZFTQHEpxt0GuuG52CUNm4NdLBHdJ9rMa4OYzxjpZURhLTxPZpCW25PtFDJYDrGAAHR65s5OFKh9+fw2xMFgaYs5rhwcDESY7nTIQL8/O0my9x5dHViEbvPu5ZVs540tLMAygDZ0NKYZtM8/cTIugCnW09VrgCVTOtu9DVx7040dgDRZnFFMg/H3e7FAdZl49/lTYWxKbUCxPXzs0QiQZu1/+f6LKI5/3A1UaePSAEma3ng0dgJP0+WPpnNeeWYnQbNy/m4rQN36UMyzzLyKPiWKb8/FICPcH07t4kUtzbAjiart6tfj0thA3L363LqVcn16qmo+OJ4l4emFQQQsr1ycoEF74T03IibWK297aZJSHO3tYECgAvlor44K4fLj240BkcD26MFWtmxEeX9xpQ2jN3WrpxiGw/WTbFtt/l3NjilVFeQv2H58KqKJZaKY+qcff8ODiJWv/lCBNf7NPtNyBepLhGS09OhHzVJyVJeeX4qQtt+zF6C++c6rCcDcfJMR0jw8tJsdEFV4VbcYtNV/+W5TR2MSKjGQwur78s5UUPvUL8pLrdDGk0dYVVi/OekbRneyokDh5vmZbL/nR99aGViZ3W/Bt2TFJq8+UAFRVOzefS6Dw7flL8Z6C2AhYw+uHC2JCmbziYMYyPXeSIbw/MsEGWv16Ep2SfUUvmMe/yaMBNg9BFh+8Invw5IEMZ89dw3E0dfn909jqg6euSPITx99/O+HWQYU1r/IMeCNb8RjEXdP/EV5f2SjOHj+u8V8WDXFuzwQRW0+tT6cDUCKVHV35uM/fgw48bZvwbchd028dOcSVLv73GYN7Y0lBOD26subydEf//vgyZnlUTP5yb84s9SQtwY5FnouP/tr/1/GsUnxF+ObcntsigInL+1dGViScQGa5y4nJoPxUS1MuHh+VwgzevIoM49m923TurNNLwA5P/g98dnTJsjyxUNFJ62+D9vNwJVGq8lwfePzbmvQTyytf/JnHHdR4Yvfl4/tt9Lbfgme280ASx/AQfowIxVvgxazzVmrBLYqEUfvxQ1RzMfPbeZWabCxlKisyfFMkJZquQCz7b7s7saDSxE5drObL292lke1APW6xm//HBG7enj+7npKEtkxphRpN37cixYV5d3FtiNOd2osNSfDSTZSZPUwIUDVSCyShZkD9PceOx012aR2JWNEXn2hzdXULS9A1t4zygEGi95+qUPN8FZNjRafv13HQvv8TALpw0Jp0Al7GAYRkCvJGnVv9xr7CyH2adsuN4MkVXKyW1CbRfkwRSBpQC2r7WI/xJjs2hTlMnUdjjnHWaPGRkDIyWrHX+P5QRhhXGCIQ5cblBJGsU8kWRo0I+Y3zjKl1ZxCPaqRkONbsjM4jy3jCqrTAliDp7VgiHE68GZOavqndo4ptpPsQmgHfJi1u9hFH6DY0pqiBbgEp3G3IFhAbT8qEZ0zc+wLQIlebig9pDPIedJKRvRUGVxLSZEuzJIiFlhG/pjrrzwZ7i3Ipry1jJyEAEIDFtSg+TCRpqy6zJBTA0ILAlCumaMEBqcXKQbekmcxoEBO2cAkWIDGbm2wPyyUCh2JFI0BLAw4dWCQFCModF2YC22hsgNgWWQgJMeI6W1C16OnjQBTtPngdC8iCM6UWwYjBCAigE3IiaJVrRjnJDuCO8hUv7Y/h55CJdnPErGFEwg0A7AJdNjf80fFJAARseUUhCg6g2PKsbGq5dqpmqNAMXlSP70AzbjJtRTUI+Y+EYGkZMA5ktwLGSciay0Dl2FR1coFKQzlHNG9a8xVShhXsWUg009RhaQSf8hZm4PfsIYA2wWlGEcIkClmUgQUQ0oS3/NoGq+mwspBTNFUdDKgdrbSru2r0s6dVVUjgnE32j3bBGhHi92dW6FzQVY8PlkUEWJX79SYedRkO0ZSPZgyv663phTj8O7FV+aeqevDVM3pdDDCApdpdzECDHcnOQjCYLCTC8PvklmTKqXTjQzE4UFfQNTseBPTU7z9h9cCYR0m/D2PSKMHtbGGJweoUrncX195Na6iOy9sDQ0IlSWQ1a0ev6YxPL0wqZ9cJFE08uWn1h1rSJru1cyj6a9vRsl5Y4rnw/XhTh0Fzv0P5OU3ifji9MGgUor11rhLgClPzeJByexqlEAaH27Awv7mr5Avsytx5s5qBvfPnn3LdRRoz6+gggXw4uFpF0XM6cYY+Xse8dLRXrK1u3hsJ9tSJdg8Pt7/0FTiyc9ezaJolTgJiFt3vwW7dWL5u4XmFnUs2Ha6+0twPCQL69ZeqqQyrOePA5bvPGB+dW6rHkQgn/+kuxNkv3ujUiIeHp4LSaZ3nBzcNvLK3d1Jt89C9z3y484tZZbV/+sejGIlvw9fH4C0+9T78YZXJkDdvxmQRPnyr3lhqcFW1KMRCel7kpCWKerSC1tWSifflgObuZuDD+L4NTW9DZ/32R9rihJVg5//1twEcDv98B+yEygX7Zv/wryCLvcj2nnmTLLAKqnYv/rErmKuz+3Mizw+9+jGJAHe/QnfhC6hwYVbqUwYhzR68lwdqejB4vV1Y608tyh/SFhbvnfu3UsCJs/fDAILq9D+RusGOPiBn/P4RwoHvTTEgBHgS89sDACz8uQq3xOiJc+Xlwnv3doKiXTy8lnmt33qZqyDegh9XT7qTjLgaJck49TFf8gH8pNHARJHfOZRKwPC+PXvz0tdQDice6YDZM9B/eOLw6xhOurwPEB3dGEj7q/htPhZn3QCru98rXnWKqRojMbP7BGTSWU0k8sXweLy67MD+13curG6fw12nzo2oIgAPP2sqwDefudnfNNpRmZYTyJVFwZX7gjkblL/qPmSMaA5GRVhMYpSVROJZfdIO6GNCk2r+ZkE6NdGPajPveWVSQA2gJKFPBznZiIg9/ttGo2SiU7gEG+3AuSu7kTRGFAP2hiHUaRBYq5WoRmM1j71VQGYnKx0yfF1/6ffwUNPySikOM45Jlzm+ldqngV7uJv60+Q4yMNx10je7ExhGKYCOOl3CYvh7uZKggizVi4zpC53TcYpjt6wZow9pzzqG8BWtWgXYsSIC3OMKHnZtEQtmIbdMC9qW0oNohgHX5kparmwBgbHfDgcpgZG7TDUp5CQQ9L+Qn+460TRn3pNIgVTXQw3wVR3CUaQE686+yyANJkR0X1v9JAVDWKpo6gSsdA0AGYIQTqpl2p99ecni/5QhdilFYpplmR8P01uNxJRBqusmLNkDMtKzG+YTZMKuBqhCBN6MJ2poCoK0llrueA20SSPJM9HqU3RJWmyG1RgrWCKSt321lZKoP7euNnuB2m6kxNrud9SHtNiiLFrdvaiXMUaj0fJ4Cb1SsDCvZNdgJRhAQN5aerEZswrPby0ATGHxc3JEDClHq/uTUGCoJisbjI7+wX3rDiqKQ66MaXdRkJGcencpB45oNmirAqkbBA8znxrWtcGlFQtDu7F4gumO+OOYqwCD75qHjgrBEiDEge7MwWpOxSA5B6uMsfh7U3FJKWkkliIcenk9MJOsmaDvdlz5+I0MljdsSXTc7j5nROIKZ5ukGKl6dbAFqEbRfeIpv6EtHI7GiJ5jdLpdIOoaZhNepxuDEakcPDS2WZgI5co/KjfXS5RmmglO6zf/XYJ0YONvRSB3w6rq6kk3jqVF+5reu49w9CZmQ6eaCShHoiHOG9cIgqwqzleyNz+tMJLlx50KriSUv30PSOzjNbJ8XGqidM7Mg/P2xeTsKOpbOWTS++b//I1077ldfG5HVrqM4eZqsZnF6O7drB6iqnc7t0aRYBklUXAb/hOOd4cAiYRhYRu/PxzzcTh5V47d6ZEOH7qnRlETw1/7a/DLZeYovTmD2QlExjdEcB463DqkmdyTMv52t4zb00BaNuXltazeTifXqlNQZViio8ccJXCe+O9OFfHgiqR6stfomJ55ZUP4LayPT7DwzRevXtbDhBQmQV619v2PvwPMk0yWnv6NZ/RH7R0d27tVIL+S5dNCvnWHkGuMr10ZWRRWYb44srFs7tUtU6v/CN+EGh4c4hKpu++0Dhx9gf/jNu13At/7A/59FaAFQF3fj++Cc9HQvh5eaNAXnrjlVziC0uy2nT6iS+NaSHt/qwlHs4iP3lnQFGximKKX+IAFV1i484FMRfj26+ZycMTa1nMxbPrhBTvLAk/LHT8/MqQJInKTv7RF96XiEl/0Hn5z8xXnKh1fe7ORgYLy4Daq0/tJmJ8MFKkorxz49xGoKJnKIncTS6+3BdWDzF6L36+GeDOx4FSn7uwM1Csz37OV8iWUInaK9+It3ZGGAEa+oP4pjwR6rrZWqI4ePTcqKSulyzS/Y2PnQgT8soLO9jG6GEB3Z1zo1GBVMXEcJBCZk87SEKgAgo0GjH3hJTmiGWVT0wx5GQens2syQKEy2SwPJke2ia9a4eVRZI1GCRRWSebSk5dSslVgNEoUXSJxgIITusz5rj8lQMBamIZaTCKgrgyaQ3gHoO9sahaD2fbDU4ml2gwmJZ0gzfsr5GuvX01Gmjf8F2ymjAP63pctyWqQk7xyRc8b6SwFqSSNOo0N5DoFNLALK9gcFJCeB7kCsIW7XAoQKJ3IcWDjQ3vm7W8o93FmIjdUodIjrhg3IKdEqUGgUwcDARry0IFHDEM5ahYzdfqESwvNI5WyfW3j1PE7M5mBaUS4HBqMErLLNg5zY5b2Ymeg9G4ROlFgPTiiEK4N/3KP9EwR/XynCQEGtR1KKmu6L030ikSqGDSrJ9nKjgleT7cxe32fhyQodsYpiwzHEYzj/JhF3EcBNpZANPtRAnalaYguZ6aaE43V5og8qhpTk+FdXsz2rkdnxsrFnK70sAgjuuUo1HajNERYm0y91/9PbLSqpCnuQbRBbsawzbA2nB07ysTRf8dfdLGrHh6mKPQZBjKYk6QrPjr/KNQ1izXR52Atm0ikLI6irFtG6emHuUOTE2+r0p6+jWTRgWNp56DJ7uDNgMZueBKEAEMiVtRFMzx4Ko6gxFmPkWPa1eaAcnsbBwGJ00uTpjf8eFGihmnuHgSDIxPlxKk7c3dAtbhaW0TT9fP77ZC421feGNEzdWr6yHFeOHGOQyk3eMJVuhWN8ZGRs3ZmQzOEVBcWW8o+tN+2FIBNBetrxvIv/GGSvTR601Qq50bV0ZAs72OSkpjHi5+tFEkxVsXVonQv9oHkJcpTZsXJ6jpVs/tUBSm+nfNcV8AHpx5oEqmWVlpkg0IFeIcSg1Zb7izb6tQ6iZnJ6ZUlHue1q/G+cpx486tGK3ZbLuZD8XpzmoXu5i64bfl9YsAO2duDCBNDk6akm7j9DBmxbOPvzxIxi2feWupRcOzj68PHHzlPasRoJvMrrbY6XRrY1aDSMeLE8mU6kNysDJJhdlbbjww4GSqKx4XxIMtik4nZ0NixqVHSyazzU2XieLw7CTHEM1o79znMUu6+rbLLdV3X8E6Vjz3sY8mxDxO7jbJoLD8u80zq66C+icru/UQBOah9Nrz2ZrXplBuL97dzjbY7qF5IfmJiOfF9tEnfvikc774AezmIM/Np49dajoc/fRfJH8BnIxufdTn2TSbLx+DsLT16I7TKHxLvhnvT50SjU+/+FPGnRW+Bd+ExYY0evKHvBck4OlrT50fSlF3Hu1G99FCPDl4STHSe/2l9WzI9f7vIg/GFgLLFaztly9GNGrOvLBU0P1fPr80F814duMnfvxSgyaX7/ZxSfn61eNNkpTDOx77OddCbp74xigHIanMx297G+Th+7Ad6pgA22BjBNb62btRQPrcT/nRNtguscJTzw1CLUejkjRPYX/tCw6iiiWeuDlxEgkeInR+hXk2p1/8KbujmFaeu5tl5mx+1H/3XMwtMYb3LHV5CEuf+ImS8vbrF6MMrl94oXZs0uN/TtYzZuDDT//E05p08kXfnItS7L706/MYAn/u5nNXWyLceWNOrwqY3Xeud3aZFc4/P0zGnn3vRx90y9eYx/D8+UbMlp68MbCAtcnzzyfGYfWzP30sFJ5/ClF59sTVhiSGO+/Ne95jcvgJo5AEaK3HxW/O58hd83vjamKOFsXtp84mA+aPwKYsTLmIT1wcNgLTU5VUZpjE2cMtRfPJQSsAM7+qwCTOF/XGgzOWUzNcD2Ie9HHdYOzojoMfN44tMLrxqFOsd3e/GwGQ08bSwM5p++btLhr1p2fudMFqb19c6Uw3+lpsGXAdZ4tRONWrhxMB0np/N9O73ZwFQLG/Nd5hLc7H5u6EZG9MlyjG3Cy2udndyc9camoxG540lGp/QUSxPkkyatJ46clZM45HUwKV48rN5+XkqxOVLN/v0XNyEilGnTRIVHS7uZnrTWHhHq7gMkFYqyYqmoLakANYMqhgUC/KbDsy7x7VOwJia1tgVRN5lLLtpL2PizGBR9OlKJouDpEBUh4kYtptJxEj8ukUA7PhMIg0Go8FKAw8iykHdZ1SBGhiG1GvdP+jYwQSm3kk5lE0ywst1HadCstrH5IvcJsVpt0SLOv6zFS0LLOLgboZdYOdUPtwKubY9ieG1I8mUapqkWGTDEonQ0RVhTicdCNLplQmoRL1AkIzQ3KxZMXWAhKVDSrrGc38O6AcJQZuI8Ygo16oGSUsrHclwKhLY9D99D0SKU2dyDipoQFMm9QlSJ5FoK0H9xYAlH+DBYxcR1ICE2Km8jtbAiCGdQLLgFXBSh+aBuNQZ4rXeBoH0Q6S67jGxm5bRSQaBWSwpjUDrEFXwQgUNxtZaoKZ58aUOtSwtl8BgmkA7BIbCwQYVUhjSRTIioApd7WH1p6DKRdGlApACBeQLYqmp83yGkguwcgICwFYYIoykGJ8NpbEhUQ0WMmiKIPcS9gCIyeKwhSFAGHJgKJKSmUgJgQx4wpFxUTRssFgUzQVE8UUjYHr12PBJQKES8CUusQgkJmjjZmr6WlU/EiONR8mVZclwBnapIhC7Lz8rAyRtjaOiqk2ELtgyxBeGYuUUBaseQ0z5/sLFhjLaiUrF0CoQBLONF2M9JQxIIOIKTsb1OxfGyZIDpQ3KYKcBlHJcuxCj2RBiuSPXAMkkwqRhRIbFVIAh5iMbIztYAQmZYhIT5sI0IkkYgqKkZRIlKZkWHZK9SA6GTCgucy/IE7cuPh5MG66Dxu+tCQk6q3H1i3kwdHuy4SU08d1YIazbRBZHk0B2Qf9ICCGcOfSyGhvjCh6To+DQXCwQsxivEFR9Mhf+ZPIGtabu8gF5whGgED1akoC/PgXfJdEiQzRxrsrjgAenzkzhNDGCQYtrw12RlFdaHc/C6P0cz4tFxx8glUQMojm6vP2uFlvIkB//SIlDFfPWO4uDf+yGamV82575hdi0NJs3JzEKA7PrZY479XI1tKlW8GZaIpp3mxAQt0M4ZG5nYqe+JN+1UHfHybyhZ0EkC6856oCZI1W3h9qW7/WGywYbv8GH5wkwaAbATFvnoRJK0i7K+feMW3RmSUzz6ZYN+3kONQRuq0y9foBp9hLuyu7y9cAIwNyAcinSwMDdM0vnaEsJBvor5wMRwYxunJmB8zdTYqP3/+hN+ogyxcbBPzGl9wKPGgvWxSTDXZeeeopwqj5QBZTAJrz34ZRyfDgzBtN6jauPuGYQDGce4cD8fT9uLlTM9n69CNZOHNmB5R9eObWqAGXed5E0fSrNz1wIIre/BtvjcbpYWGXqEfafewQBN2Nz1tMHW7S6fOfP3CMe79KBhgefMbQIQbS9LEUQbuXj1V3Js8m7x4mmUfnr7xr28Xjtmk9urRaZsrT3oVByMm3z74yYj67nUurAYhtczVEIRtkmpWDk4bi1qc/OTbi4gQZeHzpzDnhfPL8EECrNw6TIQ1vL8ZU0nvluW9Fnii884Bie/ezDAlS/8YnZg05XPzWxGHtVMeTZ2ZhIC99W642gdGV1z4zMhC2b4wpHr43n12gbP5dor7S3cdmFLxi6cKdUdDDRCBQmZoztwyw+ug3wkOsrnsFn3+zDjkebgmb3XdeFFIO4clTgHjy/EtbTashG2/8+iypg1un2bDMGljzEdV/6Ww/1q4vHQosykX3woVRZFYv/tQFSgXYJYbBnRdqC7yx+UFEUzHefWkmBN77jT57aI/71/smQcfq6o3Dph1cPGkQjJ+8kQ14sHLXBhmVNeuf1Q2y68WLBjP5/D83IxeGr/3yI6ntLn4LXq5nkuvu0Y+9YZxe+kV4qUuRWz/684YCcrxSUj94X477GaSC47ypxKAe1oWvPlHBA4OtC9OZHw4iJcDRZXhpdVAYP8MwIAaTTz7/WUGKGwMBNDdvDwVW3sklk8uTzVzbzeAPzadfIKLBdNiJh3CY2ssXY9d6fK7OkapxcOnOOLZ1f7GlqnAypQ8uLEWAMJxEKl+9PGwEcOVjP7aGtj0IMQGkT/21T1uDdt/0qggGVw5TBmj7Q1MqMBDXv1QjmbgOgv4TP1Ag0A+585mQ+MU5/owYRQynf3De+m6i8yd/6dmmze27P/PMUgQIS+8q5K33YTPFIFEU8++CwD1gfuomha82GEXNh4DlhYIlgBgNQipzXXcU82E79NiOR+PZYrI9HRlQbCcYIEgFhg6hDc6zqcdH/Q7GBtBCEFZBZS6L5HDSpEiTcwIUEbC8kOJq3U9p3Hz/r/KAQQgiIvLqhcL48Ok1wHVwmXChmfSnNpCXxku4I0TK641Ekn3/gyPgXv3THLS8sNxNHu/Re1LnUdOmdpgA2vaghYQ34s6WyYONdnuW5Bwvxq1LM6jf9cvGGDa2BlGF/JbrFjCdLY1TBMnMr+yCBBjUSxYFcNposvFckpIVsTEoF7y8YLAkG0DxQ9LdAxgbO0LM7YoAUeq2NSScyuTZrOuifO3v+AnT0ahj/8Vk7GtRQi4AAkIuMdhDZySccExNbcwyz8ZPrb2A3hZTXIZrDJoIJk4+txPAq1+3DFwzUQXXtCq0QLRino6JKfQ7ej470PKzcmg6R9LrYtdxb8FS8BxEO0MJmSgDYWYD3s0avfp6Frsn5IYUd0jTvl0/HoadnNvRNADsc90CKy/JyyzYNuRuHqJBRKfW5im71w7sFEBQA5oLxPYk/bBXHYh5MB0YEGCk2WYLIMY/uaNUJAAPhAKknVGC1J7sAkYsLSVLRNsg/1wz+F6knEnLBxNb7cZpsoyJ2/3xEKneKQHqeppMiqSI2D05iHgNYAEMAhbAYjAWioPhMS1k/zCKy/tgUN2860sAYlqdGnDc/anfNQ24HnUq2M2sXQN3Py0//Swmc+/6dek6mHKXgCG2eLAxyIb2YEjp7mZ/0e5ojh44t7J31D/byvX2ACA2s6DCdR9+qgVG6Bpo4f8ehv1WnpPa8ekIEs1iO7JDn55cVyE0z2F4M7zaQM7nlqKEKbp/sOKC48bP/FFl5abndG+aIPQPZhGiiNM7p3IwIgM47d7k1Qv4O2R3UieGNzcjpfHk8vvTxGY0OCUHQGH1tMtgZMWcXn9+UVQUBhnA+cxAmP7mSiuw9kuKBe5/7w3AeXWnjhjCndc8n00YnztTF3R/+B1zkE1MR4fPAna+bh5KeWOrru3cLm7HEg5uxwQcvuNSg0z21ffjpMv21lhqk4fDzT4g3/+1Ly1ReZ/t27tNZm7D6YVz0/vX0J1bNn39nicXxVX/Ka10EUZxY+l0bMAg5OPbwwSguPWrqhLCgLy0tRUzDosXg5DR4Mk7IJAwsR72T1rWDL9ifuQu0Lzt3/3sl5W0kye+NQH3b5whAIqDOxdmTpCiJU8uvvmuSKhT4enrgvvXMrRxaWspRmjODnct4oBSRxDUJ99r4xBDfXRqIeHRyhcJhcHX4xM+roC+9OCkVWpPlx50gEBUFy4xCLDG5/YmkNr125R683gX+vWdW29th7XToPkWXD7AsPpg0ACzuxcHgPW6d3y4hXo9vRbu/sB+7DwnvPXpZi08/cM+sm5NG6uX4h/1oYMLKqu9+AEEIYI33nEOi1KrvXxzk2I88+Q4W1V6Hz66Z+J486XbAZDrW5/53iApAUaxC1cnZMOv8/zuzHD5L5encaF54ifsxdSFcw8QJsXRpTtLgaJsda/5Jrw+AY6xsACwAODB4E4NMLl5dxgtu6znsK7PjFOQ07kXVgHByfOPNqjd+YPwwaH02slzV198UzuavheXksVDr7jz5FECDs5fdAnPn91tlcKtb8hrV7tWoT/8QL4x6w4prh4mpcjt5yYG5O633RVV19InvPSLsoKYs4Zn/hURvbp70zNv3WiTe8GX/OMXRRWEi8+Bwc25Gw949RoIDO3zN4MMCkuPXhLVFTHy6qN7GHYvX6aocPg+/GhhSwXaFC8OseDs62dA024HAchnP6PGYbw6wEDXDm7c2AkCI2Dy0g98QoXWhcqDwaEKzfprZjXOquLCdHUkYHD06Glb8tSfmr8QrRSPLhsL8ObrL749NuPBC5cy82xUQXj6xgcJxZObl2NJWnxqEQ/Ck9dv1SDi5vvxFds54hsjEEyeuB0B4vj5GZXF98hzP+G4i+C5hAtf1MdrtM98k90J/cY/6MfMOLmwOhmttCMwWhprgVJB2j0xxTSoR2kOPb1zSEixP2ltSTEd3rnE2lcZcElyXrm/AEgHmzW0saXnZN1y3YyTMDTk8TQNomNnWzHuXl0xoIQFyeoaC6h3l8Y5At62AbuKoG7rcQII0x20ti8Y3T/YTWrPNKJoT2LYHbjZ6KZpvuYY2dGSIvLikNIYV9qkEB+cHkbLKYXzu5MEPuwAtNIMJUBx3dXM05s3b6fOzFXtcSsATxcbVejH594iCmvjYAO4y1ECUYx2GYnM/CYl7S+AYiMMSJ3eLkRPxQULCMQI0bGH2okQVsaAIcuyIAFSO5xRngwgEhiIShQdh86WmaOIidLa8BYE9UI77GibHrIJFlZtDHrIQBLLXIMYS9xgwF7aaCnuvzITMARKY9smEDAbVgPdD7FJoDk1IRbkSFQ/amIsrlBfFhjnOlKxL3BJjF1XSXbZW655/6s+Jim2MqV1ohJYgIdCYCoqCIyUEGA6gSi10myYSpwMRMAgsExPR2MqylSuJb+aNZxG7rdD4nBIeUwhWkSyeDjKdF1LXiCJYQluCwpdhgTLa7EPAiEDGBtDbAJWtTBs1cxDbGahQAzU9F3XdVThYxWCu7nEVmDoQtJko8qgbYiAYWPIHEMueTxpDciTSASZVCeJigIBKA0pTe6BKFoRQJAFGAQi2lIBhAEjMIAqUHQPRwCXGZNYAxIoY3ITylyzmRTwbMlO8xNTL0OEoXK69qrsjycNPQ1YzkbGWgiBAEhRICLlueuYq03Rc4i4piga3F+klYufNkrLqhfmkuq1NyGQQxNTiKBCTok6G4jMkuaQBzEN7bdciwD9pa7tQHGUA6L6m8IC4LSlGQiie/Q01UX8BPhx97ouYUBqW/OQqk4umBRNbwXP6NqEnFoGdaafNWwDuOua0YCgNk/CaGjUpbl0HQRAOEGKoW4asc9sOpCMoYkgyxKAFpRTmxNuIkAkdyVW8pzmXakEUlRfhiTbBc9iu2vWup2f8+Ic6sHPdQQQBrMnFoehptTkS890FpD76zMqP32tPpc8VvudcwCIwd7YBpwfHGJV++BcrgunN7amJpwMdxvNobdcoNn80MzCT466cOkUGVLTbg8fCnfdxlYEkKneLj6xLZDzxXRnmDTcGjy/lIzw6WuPApZeeiKMgdOdudTj06iBABlwXtlu71+DN3yvJUrH24sBi552N7gUEqT1EwzUR7ULDFeXHi4PoUBSkWPi9mLOkTj4XjtWpbz6adNXL1htXHkFJ21nl6QQ3v3uzgBxuNugCo7d6WCaszU8trCWBqeJYnc0SlT39mwzZnThyZ0AefH1UVSXe/Q+uB0yNJfesdeEDNbtE+aqEpfA0t4oiuK+1iqoufv8Ziqku6PHlsW1aXyqFhB97tFzzSh4/fLxJEE92htY1XZWB6E1gA1vedtw5YPPDxP82OlhAsFKd3CAUZWtpXe9KkB/fVOGnZ0NivfXbiT0YawI7t++3Ap05s6A6oMXtkZrJsrnvxXP7aZWJXjjsz99R4a0ubsdqKpn+d/+gNU0NDwfBUzvbI0NivFLT5nLzasHyaR3fNQDJUYv/YTIQ2qxeH43kMdbn3KhSxYx3L0c5Gpz1I0LnSld21cvp5X347O2MYJ26X0RFu23gILijS9/rJZ89wc+v9JhLpwbUX3p0dNMALCBZ8Pu3Q+OgPzklpFEuH11FgC5ZD9d+1qsfq8GdPDyAcDpzzvfOxeuN68d8Ui/mSw+cVLydViq5vrOp0cnKw8+gE/+nHE2Kvs575tPWWoTxMOLd2Ml0v0f8NatGJTWf7W4gJi++2hqgcOtPatavPvS5miI3/ND3odgT7/iQj3UfJn9NRievbw4sv1534h3xwQQbj435KHMj70gVJCvU1RB/ox/yNW65Oj7fFS2pyc/6z/RFEJ442/71nq4EW//Jz5/0/LgPVdSJTF+8ozpEoCMYt78Dnn66TUxuPVMMobx+fdjV6b3NXznhdU2SNuv4ATkS4/tvCrL4HG9tzE3PzQGDKgPFT3rMDxenCXFpdHpnlWF/dVfdSkihs32+/N8UMY2KHzJe96zY8Ddyve/Xs3PpkePWjlfPbgOUB+dSwAxLg1wicp0fHlIRk++9mgs4mt3EHNUienZHmwPJ6J+4zOXHCMx928fRBVcJqvgXqd3dmI0JqRBBBwA8uSll46jJYU3jj98Gki/TnjNemfT+dx789igbQbHL/2M3DdH48NxJXjDD7+hTsaAcKp3n15+5XN/jcOjw47Sk+3tBsDLawjQ4QsDCPl48UTg8a+6+sqTwBrqY6xqC/sdKQKeQ0pZhapWFxc+m0INwZYHY1qjHnL63GYULQahm4TQtLIBpI2lpxcods39tUpipOzO2v9fQlzWp3VdxBAY3Hv6GgisMgJNBB1OZ3iwVMvJ1cpluST3D9IGIRyOUwKT27ZvAzIqGAskcAF1tXWNe1EYQEKCMFxvayOFSbfUBfJ037MMxDAa55TCaHbQ5mzt1lPm+CWDplOMMthYecgCC5amIIxmMSID8TqScJ4GdxnPQsTCg9E1g9pQ7wvABeH7PB5RbXsOiiG4mpEFWKno6WxQBMg5CfdizQMENJFZv8MgFXLKn7sMqHl8zRG8vJZUgDoZi+uxSd2a3QkhWrpkwMgYAXGWLNTlPDLqOjHvZkFgOzYC5x0BKYoPzdMCBXqnaCyjEpKkZaSkj7yGrGSzvyDUnwGKwd2PCqSv/LH9ScRYgzqxvGavdMHQ5aQ5MEjLaxYikRxjJGp/AasetaYYcQCUIAbbkUOwsIZWTJ25R3GBNYoyENG1fC3hFphDVOoS9rJxF3CKgIJdAHmIQbMDRUs9bOGSLvvWuUmeRgzg/u3F3WsGYgQ5Z5ZW6SlI0D9pW4jkOuJIxo5GXdzaMCImD878vIw6ayuctaw8qhU1H8aUanRY27k+mQAiMuh+VM6QNtdtoGu6rTqBZishRDA13fICy2sfOfnOTyTm4dY0IaVuZwoIZnePPzhyF3RKQ9HdqxeSWTo1wt3JAXOVFiyAuLg7aN01yQtGSkQA19O6k0U8OJGjUt3VW8mGw70bI2l2tFFbhXI7Hgc3chyf1ZnbA4hzwdqdINaMYolYXcK0N5awHvFJLYr4YOUkY3qLcnfx6MlzWBjAKbz8/CzR04KlKzH1KG9u7+ZIamMNNlJscyLknY0lltfsmA5vPbmU8MbFd3aov3NjFJLnA6JLuq1DJaImBxQT9dZUQNzdnAgQg+lRFk6Lx0PASWgN1vhuuWxh2NupdZ36dCknwPnkqedJpHC0gQwp2mn5q/+9laWdnZBQf2WCUSVE0T44mYyi1TUeGIfIoIBHW5JiOtjs9wfJbkar04EF0zMfO4hpcqtDVJVvX564n9SvZ/WFkBo8FzX17XVR2dPRVpZ5z5nRMo/8GtDs5OIQVME9Ukg/P59+5ZRGKqDZR/zARr0gNpd+L/N1s1TJGp5fjIAwlgzI8NVpT28c5muQFC995s2UID+/14JX9zqs+emZHhx1luPwdglo79bIoWv/td8hM4CGwbkzitLm7auWwYmi1V58SnTD1aOjGpOOLtUG8MknvTPCcHBrylxv3chRzHZ3mWf74u12V7UtDAhcUm8dJWOtP9/PNol47twSiNNP//ixiF+XW3IlWP9Ano8AKejDB1Fzwye3T6ic4tKVvaik92avvvYIUGk4fuIgm/nspyd/9DukSInTR37T/CLz3QNg+KoA/oJ3/x8nMVWB9eevZsCiehO3bj0YGQQXvs+mA3r5I477eOP0jmQeQpH33r0XrfDyxR7dhccGkXvNL5eb6xaYpVuXRsH44ssrVO/fPN+S2sOtC2PhwepjD55mDbj7Tfn8Frk+M1CsNnr3DQXkl2bI86J48fJJk2QZUdlntpSMV566mKJw2124swr4zBefH2Sncxss7Ffy1Y/4FpBAsfvCH/Ixr3mLr8/F05WXW1RF3nnhhqz0++TR7EeIPLh7dsXMp8fN4Ud9LO5wAX3XvB/vn6vZoJhiIX7eL5+crArWwcXFHJmzgvaOtiQM6df619ZxKP+sy18UokI3TeYhPndjCYi7E4Mgjs48qGNeC1dvzhQhxdOtc4PWam7eRViKGGGtnD3YTIGlS7dqJ+cLh92LmNgdfMS3YZhcp9OMSsQarzqKe1sPlGB7M1rMpxPrZ09QBOFq7TinKLUn68dtzMQ8uvGgiwmffvhuFGnnkHtUtOLZb8337SxSPNRnD2IGM8eQ1vuZqmbj9NKYNn/erTGPEKuJw5hwwQIEBkGou6OlQG/F43UbIFkG4tWTxByHw2EAsACDMPIgD1cHgHD8P/0Cs4CJo7A9tDwAPUQpdx3gaAwYdpaiIU1OKPcqcSDttkPm2LR9ycQ9Uaw3UjLIzfa2E3GUs1zS8/6X1CNgYJt5dn27EfOoegQC2s0oGRE5h4B37bQSsc7M0d361RpQ3tPpBgLNhX6MzDHcIe6v+c6O9IiPDAgPm5RNUZGiAIPSSBnvs6ACrWOkNDoVmgg2IKuki/0Ako2MiEKmsyTZwlYNxnWzXmMn0VM2RsiooDLVtVqEKZeXBwvi/loMPSTT4XHbNxCFykI/p0hqUl0Sux91XQCzCHafnERvA9fu/faff+OHZFnXo5j/hnJXgzrZgPoBAcQ0SMD9r/rkL7m37OvYlYxj07YR1OUUBoral9YKtgoi2gbhXkppYXmfWjzy222MJmMBjhYQmrASC4fjlEAhNOfVza7FvDFOQE1cUsnmrBUpTg4WN4YQqbsjFRwRpLqrs1PCsT+JRrPQ72dHkBaWE+CTbq8G5WwXgprNRkA+F1xbQ92aKgGIVFMqQPhZifs/bO1+BCFbg+U1Q4IW5LBNC6gbHB6N+8lhPYKgTguU1k1DBJAQRIZhM8QOFn4QLLj+SZ+m+VIajesc+82wGVZyHJ+OBVgU3cThdidz7SPbk9sWEK0KjA6Op5cGbhns7hzudIiiQZODUAYxwqjrb2EgxcHN9l541ldnjwB5585gl1IjyLOLQ4DR0kYtgdP6+Zv9EaTDn/OsID046sfCaLi42Soq3H1ppzGK6VJ/XMCFmO9sNAmTxge3ZxCYrIQJGUh/XQTElTuf3hoQJbk52AzIWj132CaT2jPnOlwyV5nicsIy1WVwWl+UAc+OXrsXBfSPEQ9t/2pIBhQTuPnep8nzIrxxDst592pD9bRxOqKngZHXdxHwnfL8X2JqAdhUzbO482htSM2DkWR6++AkCDAgrCHntiyDOUjbJnD+JDzyw+m5rk4lYNDw4noE6o0HKQNm5aMfDwN7fOU0GdLWg6kK/c2TgyjL5785WwWFN37mGYtyxXpvbylIeHdz8wDM7O5Kq84gSji58Z5MVTUriycynL71Sh8Y9ffuZD5Mxs27m8mQusM3vhYZnb3NQ6z+y9uShQGUV28MrPmA+x/3zAiTdo/XW1XKG4djATJF1fe/Q65SXHkFx4qA52CfXPjCjDA7ZzpirnCychzpLTdp7wZFM7l6nIn+pMuby4/4TG8dHkYnpUQ0jvXs7st9ZL3j3EYbiV184hfnW5KamI4u/KuRGLxwoY4C8uyl5xUVV17+EV0niOP34Sq2yuD0wp2YDOjgidsABy8/v6FAlZ3H9rqCUYF4+bpxFw4//EubBCJfmKL50EPhQvPSwUkCUrvzU75wPI1x++XduQgMwmVO548X+51BBa9eulMbQHN73dbRY8Mm5pXzV4mgHtaD1x62oneafXAOVhDW2Y/+rIwBUbn2mTduxRrSZOfJ7H1KBXHx/dlNgI2VoE6XdrAg6uD5xVnd+fveTAu2H8mRR+ceq52Cg5HBXf+l2wDd6RuTkz31E1/xUptb8p07Iwseu2IDpO2rx20yk5eos6Nc/+wZkrFKpreOBgYn3727YmDz+c1hE4FUph/y5MeXCAPO7eWLuxB9+vE/cSZQHJ0O+DAZb38Qu9ngfOXjvxRF0sUwl7l78tJ6oigD9aUrHfOcTt89jcRu8fFdKqt98MxGpGKI2g4Ut3/gf2Kc5yEsfZ9HPz5FUDO4UMdrVgGIZ89umuo7dYlpnlpsUPyKl2Yyj/B2S2mnsUjCAtOuTAppegoibU9nt1f6ucV7S07Y49UOwGl3neJwnbFmSAyHyMhgoM6jpSigadvdwnCznTFwlc29O0mAEYAc+iuMhqyeProZhciDDuvDAKzPBNAunTkEOTd+qNDJSS6xjDe6uhOeFzbGwaM6pIOTajBaGqQqzvQpnd29vWTm5u5k5wpB5ESKomKYhd1YyWkqsJDDykoU8fZkiB7hEXkp6Gm8gBHIKcQI5C6Om6j9a41m/Tp2KLx9zaKOsS6g2IeINNOJSNjDN2EqhqWNKBt33gaE4ySlFhCkQjM6fRpeFUxRrbSLG9BO3jDet65Z4uEvN4miGh/yMZ+Yx29aeOj6MdmWZLKYjd+wBpqfWmlgu+n6rmQNYpcMy2slyiFEIQiTdjMKUkE9FKbd0sZQBsH9a8gIsFIctqmCoI6Jnk2bHDUZJpAe0QESXEPYAEKKBtRFEiy8+nqaRTk5IUBkUZ7VWsYRk4yZXad6FiCR1EaKtmQgQluIMX0aRRVY1vUQiYJEEh+mQysw0Oh0AVjgITdgiJYBRV4n5j1JGCPFKiQjqgpjAyw7tqZnhTiM0r3XgYFrVJVNqQUYW5ILsinGyCPJKgACsCwE/LBXfRZiJIhQU95LsikVBpmiygyRREXZwohS2cKI6muA+bBtlVhEys3+j9tnzkIYsHpVNFhELbxa8/YwF4iq7mFik3idIAGxmmwVUsQCsBBGptx+5CfGe9daUqE8339lkqi6nGPcsVroE0rKJaiF2lgAOdMPgxA71TkmGmmYrF6YlAZhIuTUxdYmpb4bq25SLpl7U/tpPR6znToMqhC9D1/tabsBbWfsHPTmjEVOrcTYfUAIDcKzH3qIb3mcXLg/fByRSP1uQKlSIRGIJaRMYBA/5FDu1qrWDnIVYVIS4Ey0yszy9TITuxQrVeyGXQjDnA2gCmJSTx0B1yHXjXBKMwHU/S5ZYjgdPfJD/BWy7RQrvXi4VC25ezCyYuq/9LFtqOK8deVcxnm4eELRaXI8bGux8dg5C7crm4jK9em4S9lOnNwGE3fPPtFG4nRrrPl59UL8FbPe5Ki8Os41lX3yy6cV+MoLUwRO8XhiQbe0NO5sNm83ACZcfQUo+nNPdwr+Ljlo6+hg1RsjDFo9kgXR7eKKgLS14ZRoVr5rejTbm7GSNb6RK5h6a6OjqOni9RIDC/QwfK/h/ODZ7eBI0aAeMB7XgMD10uHAMceDuxQjg9WPu0caXjnMj/isP7t4XLtKasKdaXIVubtTW87Dd15ux66gL/u13r2XaHM8XrHB+GDY7KYUl157haFyc9KnokwaL42natSMhk+MNgFvn/+kDrdLG4fz9Cxhchy6Fh3udZ7D8baIb3nbY1e2KD/fRol6Y6euQ25vjlYK0Dx/PUfUbp2zE2G2shmEYGlnBJAeHIJJs9Ru94OIXNhpO9GfrPQYLg5RlTiqp9MeBupzh8OS0c7F5woG01vgUTM/oT7YTupHAQIDKhEPZEChPtwZRXdPf1CmEwGNuge/m3Otye2Z00d8vLO5vngQqeh07sEIwCAXdLr3881r1PXXP4B3NhOq5isff6WLUx9sH6wkA16/PMltCpe+Pm+UcLi8myuA4uGFjeGgcyJ+1k+wjFa+LV+RYFRfOkrz4/0Pze2L/UZxdOnc0hz6ty/O1D0+evIbsNpkMAeb/QgM9s6MkrX7SWNUMnn+WzDJ09no6MEoWf2ri01EQqd7Hcj1gxs1gtRuHxy3yTxYujQIMLm7nmVhLS4et1TN2jq9hCxDsrxx7kEs6bj4zQkCjJDKiqcr82JYP79eywAGAS5Y515IBTRYvTSKuf2Q/MABGOTBo+8znybFw1ud9QiPmufv7pIqEPKZrtDb2rry41WPwtVvzDdlOK6i754Lv8ZndlZ/dvl5U4zHT6x3Lc07fvb7UMt59/aQ6p5++pmmJXZOf17G5Ba2vwVLHbRHb91jntea199t1vblo2cOK1mz118cilfl7V/+rzgMApg9H2w8eON7zTXF+uDfu0TR7L4/f/2ZujB+6523L5h496WVzkLBdxLA9MlL2Ym4o+efuC3Lqy+cqwP4cmtK11/Bxewq9oP35jTq/gKSZUZPfi3kwuiLfsTLETAFMCCj+ML6vEC4ffluziUCU/GFHUrjzpN3Msnx39tRPv3CHz2+/6rE07eOMegRHEjHl9vsCgppkOUyGWDpUr3kzS6++VtjuwLp3HueFGEUnz8rG+SV44u5pj3ze8g/qovSwW7oJUPd/PZ5cK4bJpPClTEBfPX1LQm2Hiwlq4fAqQez4+PmY0BL53aY4/bNNg3fUD/z2jsBwGnXGO79mv/qEYTtF2pkgOFTo8RkNNg7twB48+KBADwalGjrTLYl5d2XTyQcz9zAqL/SWiWTiytUVesbZyjGRLF+sDUoYfXlz5IBgwwSRMA7u5qfuHJ8QirpKWEIW6lEcfTgdEDbhSuHCEjh8NHPHMdEGvFIrwhsxo6qrlM2gAAV8miUhnS7J0FWBec0noJSaGIjA7TDxpDSDzjsd1FuY8FyK4pLoa41xIN+TkhoeJJSDHUXO1G0RWWraRu7awejTGWFQVwJchhsdDvBIA8HFK/Vb19o0eqgQxTjygbEnCZ5wyJO2hrsyEAU42AMhlmdd8GRHMd1xG4C5e0wdK6APc6yJIdEFAOnqRGkur/SxTIDMUJKgtYWJEXPQW0/glQQGGIgyYMogQEPRnKKQXUJ1IPVH3V9n4XUoUd2IA67GIV75Yw6EVKM9OxqPKBtZ83AFQjdqBOhoXMAMMykCH7Xlzy9JhsXwIxt2nqY7CnE7ke9y6REypOcGhpNKd677pSqQeqTJ0DKqeD7CwWP+kGQYjPaCerMq/kecTAo1QsaOw9iotx5BqidkgANQzIEkSlNHqdl7P0f1rbKDrkbTICU8P3H0f5Cim20qlA3SqS1qBxJRuNuAEa2+sllgoASxIgGIRgck6rF3DQOyCoDO8tWFxCAUVezr8fpIgZMTIPP5RFi79VdhNTLkGRo3vyrW2VFq9vqnn0TFUXbNE7OtAGZogCcFlgzGFkgtLSKCYOVl3e/bC0TGz4k514g493UAHHSDgOO1zUYjRFYvRDGGASE/ttOCuRwdKsOaal/9Xhz1IrraEgColMi+WS76TEYHQJOwwlFKQQhcFmYbHoBeDbsPDp2sn3SvvPt2Lsn7wQWlj9t486hqeiUb78UpBh3/s6/k+fpRGhCSBRbiC1FY4A83onKMFmZFLoHU1cxzXBliMGAQeSN0QBo2uGkADjxIuQORLmtR4h0epo7YLnHGgphmevx+5/EVEUMBr/WW/qq4OnwP/c2AcKYUhfm0dPpUiKHyVO3X9NEUuuVM7/rPJ3g+KXNr4pJ7dU+BiePd5irsSi1cP9kVtDJ0jO3BnIMZ//S87g3haVOgE0E0nB7gku6B1c6jC5uloBNsUzN5HYjIOrOY+eGMafh5uxNHQy3V2IGr/nwyQeDWIF69/zlzei62fr//wIfWpLvDulpKhrJGztd+tQ1zt40wM6V1VhFjrPdXVPR5NVxnSHt3nSPciUqikeKR1tncjCoB1j3vtrjwPmJqaiojV/lH/aaj6HqpP/hH7kgjEAGEcFVZFR2dLQBMV18fz6AmGDQtZP3/O3jvbXlf8jn3LQIm2ePo5DwpUtY1SJFgwQ6fr4RSPXGe96x0TLhFXzpeloygCkmMKTJ8zOKYvDaZ8Yx1LPFXtWd+09sUsxx6z2vHcfs3c1ZBsLx1d1sEs2Nz74VUpWGix/IE60633jHb5gHpM2zNgJsI/cAoUtHp/pugfUvRYadf/Nj2RW4xvYTDdV17jf9tBbi+vGuqzkKBEKSHjF6cOvQggXWgH0M/LhXHi1tvvwJC1WA+plf+98Wq3j86/zSGYqeAtNzbR8Bpme6cOWBaLrHf1F+4LCzPBy85zMftFnxBx8B6OpLJxbgpcM95uxCT198/QFg4uhTfo2NkJfCz/omXGRIUSWl7tqX+iWw9Ok/BLtePNtHnhuOT7zUJkMIr/1XvCemwW7/7tDAyuUnnMBqP/0nfnykarf8M/4CeW5pNhm/+2d/cTdTu3nTCEBKmIrR9YX34rQxafFPD8WjL/56EVW7cPWJA3kOv5vsgPzyzfU5PDL91bhzZgwYlgEjxLLcDhdfFSrLg9/sx7+ayvnbZ6W1ejy0Gl3ZM104/6XvxwBQf/xH4vPe3X/LQnzPVgTo371tGxKrnSJg1Kuq5ZWb6wKcxh/7DdigjfFtf4mcH0RhMLgHKff7uGT6zM+GqNnNhnk+eU1fQMeVL38sR3v389+0vADh7tk+BjWPfkPePaxi85fKL87dlEhPfj3OZNDJiZnvvPfoRhtJt5cQ8tLvOp/SVXHy4uJZqnxVnP63X2tGFv3J2as84h3zYEoEm/J47dUREP2n11SJkL9fqqRhDq8Kc5RBeL9MvXIeJZO0exJpImoHw7TRDIhd42TcDy3FQJ1FNcnuBaEJFOXuVDnWrXZXCGOjCFi93LZRAKIe/U5A9axLnp/oWQSBwsa0G6m/NPvg4wVgdNBQGruN8aAKLKzMNHTXH+91rSAZG82DnNI0SCYlit1grxJN2h0iqr/lcBhh0NyWHvGCwf2FfZBKBD9onzVY1torEyvBvcGHhv0qa76/xsM11QnwYHOYMKlpPK67jjgYJUD0WwQiJVHihEHMWawUiIPBWAv7pNlmdgSLBO5FjJQA6iAlm3l2GwTQqhtlp2QtUByiEqHRW2KlNeeDYQJ3edQt+3WyKZUkcC9wqrFRHwQMBl01pMaulrqQACvPmG8/ciShdJ1l1kqKywvANRtR/dkECwXvF2ABwMKai500B5LA7mYtSeD2ft29/XXEOnctQDSAUaI8UWqSy1SQo2OBMOjoMGFCFEWDCi5UVsfyGtgqE66EMQZIL96jarBoBBDf/tWf/bUqBE0CiP6041nA9BRzFZl8jwWLYlfXbyhZA8v7P2w5MEd1LAPXFXEFAzZ+pAlYQ14TRBXW9hcoxv1rzFX0XCtzAeWJCRVsmo45FUVwVqS4IK4BsaG8BGyVaAyi3CnQ5C7kwpCi1arjHrYG4BLAkLHn4CyugQyI7IY5W5T6Da9eqCJFIiaiayxQtEo0qYWIyR2AVTC8eqGpZpRbdA3e8iEhYobjtFACCF17ut/iKobAiwlaCwFyEOl+WpMiGERI+ZGjMPyEF5NTl5MLTzvFITTjT0tzKnVEw1iIFLu8OTicKpcYpKZrI6oWm+Y+C13cSVGA2V8AUBq5K1hgk2j6LsSTcZ99WOtGG8451LPN2kjdyAnQbEeb/XZ5oRmaqoKQp9mkOGyDSqRI0cMve1bJ0w2rktphpJhif6KaQFpSIdQjBrYJnDQtZlB3FggtJQPE9WEXwBQF7Zf8pDG4l4IDJMO1WnVU65NGAqLqN6zJ91/8c8zWtAsVFDVsJDAIwHiivBBcWxSF+5sdywuT8EjQdv/NE4vTvVoFDRd3BdSDB5oXvelXzEFUoVRD3166clvTkgjJrJzYVO7PJsM1hl291GVTVXujOhVKTWxmsxnCfj5FFojt4JmvCSk7zVYsoB4fUYx7+fKD1m5u7lYCT6f1QM6xv7IrF8qtg9mb+6Y799rTtorU9m83AuT+yocnA3uHAnYGg5GiLO++P2c3IgymqxRDPVrNUc4nd89aprce//k/Ty5R0TkN+4sUt6Y5g7Zfwe1sII12fs6PZd956cqjOVbAzFYsqiq0tzcVYn2+xSU6ft6dXpWXj2d+hMeabJ4422mwtRQFzs36VYsu7G0szQtri3edCkmAU31SvxAVSwxCLDKHwcHzTtSbW+eys3sZpyurk14pIy8eR4CzzcpgCGkj3Hnj1EHN9tDI9dZWNGBGs9eP7Lx5lbn60mFXO4bbi1gVnMLx3Q2iuwuPrlI1qju/EgHM7kFYrMfD03SUjXzmaNgmJbj6+oO+UvCDjXHB2jjdSUGjl/+yXJ1Byi7zxs+dR783sF+mhsHlH3lt4R7kC0ttts5ePB8ABT/5jLV2/97S0XtIVQgnxxiEYgm7i5OMu3AcAAS7T/0Tv0T5A+YD2W7bR3ziyy9Ppolw49E6YWD2/LGhf3jrqJuf8PLdNpmeiu7q90WZ0ggJdl9BW1fz7dtXI3HndEtYvYAHLyxR0YjFpzYLL19cz50Z9E8/6qNWv+BVUbN+cVjD07/xrT0BhG74zWkF7bdlZS6jc491reDqEzO5inYvnp0lPH4fvvxBqkJeOX/WhcjKE1dzePpLRi+cu7cGevTGIAHouY99WxRsPHmOosKZM1vDmubyL8JzINM7fPqn/PyHqil+5GtuI+DBo6f9yOC3/IvOSy3F8d/+fXMGfti9K5942S7IgFP78lknqqZw8/JMybw/MwyObL6Cb5qvSp3aX4zLfR7puf2as6+f2XQ3vg4btoDdpy4OUdKFFz51bR6s9uWbu6a3u3DjZ38jurrMIOfFq6Z6vHr7qiGMjwRGFW48Nn3XWi8Iw/WXNhXRyTsXuwzN7urviy9e4lMXws1hBL7G83OdCzcMOO3+e3/EbuoaFhulWEEenXk0NyJefWpGqRG86cXJ2Zu7HXH8pe/LD7imKk198fEgA2y+dLZuPySj8aPnMvLh6mPjRijWb/uKb0Oy2Hn0jEVx+nX5eZn2Z+3ZT35/lKwKzWd+Q57pFirYw5e/x/OT9yUuPXMq4Q84f2GeiAL89B8qDbDsjS8cepgAi2J4YhMgLbxJJXFy/Pyuckjru8IQtfLST+iPU/N9Xwq1H+HZ/O5nexsbnS5tOAG0s9sTkdK5na8eq5rBpHCwElSIRojmscN3n9oFgzFx2EICYRAwuzyUcv9whCKA1iL319D3+2mjVwZAJXHcnV0PAJOVgzbKOR9eemHrQ9InzSJx+dr98ZmBDVEr3RO3O6zYpEhFo429JWkWDvqTbLDdKvtVyc3m7jBCuvDun+noCJIC1JOVg6ZFEiuLQysOd47Gr4tYD3YGFLvFt5019uHOeBQTpDi9NLC7vPj8K+ha4RJBvvTu3zgYYwxo9OzsQ0+0zdZeiteW0y+b5y92Lly72oJSnF6BgCTsAm0s5De5zL54kMBqmmRZ1vBystR8AMeJR3gtdrEAaSyKboYdQK73F6guEOT+Cr2VcTvsDg8jpfdZwAosL1BqURr6gMjJLqCOZ4Fn8060MaWpmeEIJjSmVEuDOEhp2ITl/NPZ/9w6Abh9e2qHdRuxo6vIo4zspXTQJwDiDQtCifqkSVYcjacKSYnlBZMFwxMA2zgME4p5vLwGKdVJgJ3j8TApIk0FIL3rWYfsbnMzCqwSg0erXUi6txAjgO24gNhfiHnwhp+8vzZsNhsB0uYukPLHvCqAkSlVmEWISe6BQjsU0AAIRw2zo9thG7H9SA7yICYsCyyw0qRVhOjBNVeLrWRSUKcSk5sh4C5nDJh64f51adKm/TUBGriguPB2ALURGVCYjCKQ6iwJlUEybW2hoVSQtbCPff+6QwC6LiHDdMyw30WDqWwaBIq57toOoP+itt/+eBz0BykK3I1JYBaCNDTX31XnEJAkbBNFcw1wjBSFmSYDYkipnh3GFOW6joBcIqAdWklK9RvWANr49PcILC+om3YLQN6lM8VcY6EXEUB0lAxyNEWZnk4d4AHJgO04tAlN0/KIbzodRFIcTPpgBLQJwIg5xpPNFuDKmYEBj5qrMywrLvyYkIHl75rvlPuhEUnXbac8PU0ljP9+U9lt2J2oJG1vd7MausMlUdEaHO60CGwjlIa5v47h2sH6AubZeisDmGuKBDOPw93d68soPHm0YUzMs+ePv3NSHce3btQhpLh7gECo/Q75zTt0j3ffqTEuRmus7XWKze4sAFbY29urHUM86ask/IyP3G2XmJ3bOiJjFRxhsP3EQRdYqE9/KEXHlV01jyf/0HftAEwHSwnAnBsgQJQme/sgR8f6dJydqJgY7HSOqh0Bqxum491gEW0kPZJjddNLKYl0cJGHOh5cRYr5hS/togC2F2eAHPZlgZ9d+R8cxFaIYjy8MbUK/pW/dzS5Xj/ZBTBx/WQm470HHVWFllbHpqpm6x+JkHYvThK+/zO36gJgEHOX65OLH5mseOG9mUYD9eJrDtoU25/0G17puqRJu40FkH7ZWUSIt76QZQMGbNrhpFAfXG0AEbfe+sIkSZODCaX+kf2hIU8ffSaCXADTXD1/bIdwujXKhRS/Q042E/hXviMLNi5N24KGp6a6muP1toN09APWqF4fHUooxQJKcfJtuWhAEo/wPpXShTODvjXcPvsQWc0rOBCw9PV4xwbFdHCyPUmOlPvpFzc/kOeEKVUzvXWYARy/94MHotHk7npA4HB8e3MwJO0d7qUqoAdXdiqFwcniOsBw+/gA/LqlnRdcNs+mv373u+fV9uGVDz/TZpCPvzWf0cUuvu5Lv3wn1o6XLzpR/Hd//mILsxvv+MKREuUpNNLLDTK7i1eHyTLpzDfgArHO29vDMlb+OR8an9T1pU85J1G1/gC+BVejpL2j8RSwdHx3ve7s0ytTEBuXDlMh8+hqNWt49exkZHdbv+bW2rIqxPHR0TQq4hKk85c6HhH2bf3Qcy8Muqzdm7vIDwUc3D4fRBj97M8+dYH+a+4qgm1svMblr/hmkFIZjB99TAW0d+mC6PLNm7eHMuCLr1kfCa++dY/Kzpdu7QW5l+vZUxOwwt3nV4T04I1To16qZgAdXL79G4Dzz/7iB0EijBc/+Ut3Uzfb+qjv84BAurwSCtZ3yUuXa9HWn/ITD6UeMRNvvxwAxefOh+xA2n3rN+S9GdnTyfNDBEQd/EPOphziW3/2x46Hcg+jT/qF+SBQDKfvvgOwvP8/vvvUZhdTuPF15ntZ+Af8LnNYG8BXpnNgePnmMEZ06d1L+wLhEgaP3qqDUkOpVL8/fxYeKYLu0tYomHhiHurN9fUg4ujT34fPfVqg2ezqipPpqeSVV/BFzu6R3/W99rqCuqUzHcDw8gGmeHw2JFvnLuVqpKPVJbsCkROMaG5vNwBLdzZ4iNur2zGmYffGLz1qBQv3zr/mZqPWG1/62Bin4cqbFijdXN9uRDj8vHcnKirH3XUDDK+u9JGt9sxnPqo0nPS37y8IfO9VWbm62I1iXP3Sd7fZVpnQE9+Sq8kpDx78/BOuibW14crdIMy537gG+Lhbp0OB1W68pZrgX/vLJAXcXTmHAdSjWz1Ka8vZpAIefNKOHzF6unvdKDy9NmiiUw+D50OhmQGD6XRfgF98U2hNuQA5zfq0RiXx2iCXoHSYYBjqzSGlHlqxgVwPqonB+AuuJSWwxPIrIyJgJQ2Hjcwod/NlWYDhwB2R6e9sFu4B+9bJidJw0IU9KxPa65SHpolQa7Ca76/12Ne1/bVPWLAgtP0IwnmwU9uvfrbxggVc6w9JWDFt5ZTYX8Ng0GbjJqZ+HtdrlKZ0kiMQ6gGgzDQDOAxSNZO/a/qSk1PdAciUqx7U97MTCQOT8al5hFhcyylrwfcfbxOAiF0dSW6jkQVYMWQUGnetSO96XY1Q+uAzDDJZsQe4vyuDC6JNg2QBKGUjoHEhEYcNSiR1JUECnNz/OR8X7ajYxTexUA9Te/91QGiDhUzBmOCEVCGlYdckI7ubBXJXLygDyx8a2l1i1+YNUgTZPbrQGLR8bSdRjN6/Dss/jIiAFFsiQsSNty8gh/sLAmjq4VA2jKZdjNB6BAnwsAmywK6duL8Qhl2LIKc6Auoo1f3IXOPTHxwCRHU1EEPOBcWUE2+4bojOETZy6uIjRFgYxGsmzW4ESKMzl0Iy8aRPebO73XTWXT1os9qNhbvPxySUJjtXhnTcOjX7ZRhDLERqREWRcq7BIKelVVGjvQ4Lhpu7ERDp8Hf8vMEkDS/arRn0u70fBeA2AXgy6xuwdPTYgKpZu7ubUZC7nZGg3+/zLEbKg6OT3O3emt4+GyBtrOayNjpG4iufP87sswaY4XdL8xq0du/HZnXQAhEww92PbrWGrkcX4qg7lS12D9JMfPXnd3ymI1HU0tGZZPl05bmphLuTkzO3clIzvrg5jIKUXfLsgauJmLoQZW9OQiPy6qWjZIB2uMk1zOxqM2hh4HhunOIjQ711cj5mg8L0tVdGNnl7vUf//HHbKdzceC1BcYPnLtmOxNt7rx3K3WMbZq1HdTN3U+p4eOG038GZHYqbB7OSYX7w/QY45vXjs29/3MS49MwdsJDBeHKyggGmz9xJlSCdbYbCo43DAXEUD7YpivrOeDunZqt5/UaXrAfP7JSJ0n3KYxe+XX5qjCzrwo95FhCY0sn5WW0qbvRXz8kAd2+POn/I6S6MKO22nnxGcayd2c3wMW9LMYT+g3dEKxy+gpvT2oAB1Pr2sBrIFhC2Vw4G2M+8NVsQ6/72LkTd/+UT+rMBTMaD8TRZfiTJB8cnCPDppz86MLFb/8Kn958F4ub1l/yGeG1z8LEkrPxENjim9vQ9csqXtjKal/mVwWL10881GR477HE7ClzXSw9GgA/ej9fXmKCND/+oJUQJSrdPbitJqalf+5k7sUr07vrJEKi3TsdS69vrJTC4dDpJdhdeSjl58HXYZd43bx8QFU83fmYNmN67B4stRZUkb9wQwMGv8/kp6zVculOWDl/4xGxpfPuXIL36cdQ1zWuHbYSdL9ruAgUBzuOXJ9WM1yj64Grbh/Gttx4ByGF7gvBrbl+MQaC4cTQSjxSrhMtPnQwMald//c/O4Nn573HiGkC7/kU/C7/mXRtf+lO67Nz/NnzOushoeObLb3WxC0vvXurxsBV3vhGXBsC5rZKT68cAatOF3/Q3tuTtH/EBvBj3iWnnD0ofQGABL7+zEZhu42d/QzaCKgQf3DzbItePvZBbxfr8CrIQG3euiH43+1Z8xWLKYeOn9LHmJXP1f3E15tzeebA3wOplbr+8HgRIAjTLP/7nGYo3766EoLj02IUy3fkhF3HS3/wvnpcGw46QRu/4xLGNnvjnXdRQxphi9+bNuUQJTLz45iab9J7f9rUFQns+mERz9c0Bw7g/vdKBHyEqb7cvb8qAb7zn836HGGbrj1PatU990bD9JUYXDj9za0i3+6eYz7+aLdT/8tXP7ohhutqZh7ViuvPxbwyGbgkBK3e3Wxm1S3u/1pJILL7mF+WbzxDUfs25GLAodzt8vk90NKef96WjWEXozYso0p27MUCx2by/QOnSuRumP76qN9+MMZ5+IDPm2dp9YruLMm+9gRO4DDY/iO1sAFPI+eefGkWp/5d5foVDgI0zD8q8+o5dOfMtWPwsHBSarT8sr73QdO5+y2/Na5TorTC4uYKrLNOzubu9Psbtaz/xQolnJwGezq/M7avrY4rdNPEIcztsKKoZrR4GGOjpV6XEabaystKgbVZ3THe8sLnZOaHdSb3agfIb9hceXinmpaVzM6EuU4zDmQXuonYSoN3d2+PW5MnmblvJ7u8qOaVZvXXYUTWmoBMD3aBLQIrXjQpsBfDSE+n23VrtXhPnCzYn2YoJtkT1djgTVR1GGWS6LzgA0qCrMZjlbmlLmo02ZsfOLSkutoMHw0SdD/opGYEAHGZiniemkb30ABdyboK1QJxokiQcNxKPPDe0lNa5A7zgEhHa9X5yjN45DORPZbKbLUQ32ugss39dDy/wvaX6Rz0LxgLYNQbYPP3UBQR5pdlMQPxuMST3kELbgFAaLo2SqjhtToc2DJdGZF79oXl6QRRjpzGgQQrNZoq7TYvmRzjtkprc4YJRDwdKbJcoZhnUNDIQ6g5A/PTlEZDUNu0wgaL51KUY3b3hCyFEgQRCYTJvYTMl1HVdtoAEthMtfYYYK0t+hEkGgyGiAqikmBI4EkmQujq2FqQQnC1YWObhb2IEQURClDrFNcBCKIKINnM2GMUBqYoYTASyiDJracEuAQzOgDDR9twW9imXkZlHtyXlBiOKArBM+b4ygAahHyn2Pzh/vIOTdd1qAYPB4LadL1I0RnGUKNoSRVkBzCPcQoXedowyCAzYlIa2BQH7PMztZUFKAEoUXRDICLnAQysZVakswGKOCcAYGVEqwEBkXyUpGisoWfsLgHEZuAoguyBboroKqOuGySime5S2EfNQXiMmrIIFWClQFOKR60hoo5Rd4zJ1GPkTPiT7gmtN6odRHoQwnWYDa3k0SgaFup6txC6m6cMO4u5uWoY1ACuMuoJJYTKIhOHmMmCM7UqukMIsBUIvsRQ6MGJ/AVCcVOvqL2AwJYZx15+1AufIaJpouvhdM7GA5RfrhM0sT0aRV18bMRiHHkDbxtBjgCWch60MZrlMIVjQ9LukQkrpWZLh5wyvjyE20bFEUjURllIzjmADBAkwxASeiwrWI0HLv1yOVUd3S6v0lA3yd8rVr/Lchxh1deONs9zy6LiLQHf05OVs4fxg8aXOCktnDl1mPzxIP+4PM5df3xoQkrx0WmOK2wd9E3TzVwyByrILVYcnK4pUtY+2omWxBiS2T5pKqbvsC+9OChtLVz+QAKDz+ZmW1C51T+wgiM92p6MgiBeHb+MHvTKjF96oJlWIHbcPcCGPHgyAfHLcj6JqPLndN/ZT2whjm/sY+JIbtU3aXO+7B9XNp37u3otvEqVWd3KABcg8gr12vC5BXjrEKgEBHKzfF2BtbzwT26ivyVJyMun01o9Mvgbd1vZfJm8gevWZR2UVHq6q7x3cfWJCUYi0dNiVpOZkZZhiMzq7glwJk2K1/uZmo0rS3lakKICwudJPVRw3fWfzDc/Genz8nA3iavdkkNo6PzWQgVyvTiMmLA6/DPT23/DJ7k3qteZ7179DfnVR7AYPBhGnle0mUtkn57dx1OWzfbcAoX2cp5+F0blBSMTZyibz/bnj049p6Cmt3Hbike3T1ubJwUUn4qUH9BYyu3dnx0a0KZ37FCfHncdSkuie+eLNhBCv+Q1+4ZFCvffFn7LEw1oOd78ZWw4CA4QHX4sMwoS7l/uKbXppgnkoTXv5+b6sXu72zk2p2m6f386u0uy0X951Jszej2EESHnn+wwQw+FHtCHgkXce67A4WH/ZLfqZH/95p9crxPp1z//mu7sl7a29M7EdzFYunrV7CTj51ryCHAfhuW3LBdb++MM1JR5ceTDBS9tPXS2TVC1Rv3DJuXYZXH3CWPPkEoMe2UEKH8D5Jke1D8ZYZaXN1U8KMuTw6B+YT5RzHFwhWaT35jeZCIHfcf5bzquyv5Cv/BEweljR+pflF6FLpmccHQoZHBZfvpmWn9XdFaxKspOrQLj88ncj4QrkC6naE080VFV/72/yE1dTzCc/4T9x2QVu/UafMrU9+/d+EyYIYtzbSWBOXrods8PSN+JHjyO9hYYvvz+U5o13n9a03e1XcEJ13f2mfESOr144WKTnvhBw593nQpBvX79dNveYP/bCoBE9fXeXR8Db5uYw4cE4y1Rur25S7MLXZ3RlSaPQsQy423gvghHiF5jJXzp9SR/btCBj+6FZxj3Q7vWccA+POlHq3dtRj38kfVGuMoyY4/GisXpBt0TltHl1mFyh273QnnkhOC9u3H5JhfjY4LVLtjfTB3Eik4IfjFAKhN2zllm68MaRKxDV3F2RQc6jvenIkXh3fQ5eufv6hIdtH5dZAN55MBwMYuyvTBp5XtDpudEQUEl7e2I0B2M9shTl0FqK1EkYTKtBwbuDmGTS5ubGUR2Suw4D6lINCdeDLrZ5ONzs38c8DF+EWSRFApooox7KScgFzYjx+6PcRyWNaxA4tXOIw75zSjIq5HYaZAxNykCeOAjAJfVuP02nkbyUmxMAxTYtTSP5uB7uCgixSzLCm52Qm408inIPJ/ebaSNj2vGoaXMiDDbnQAx9Ozoiik51QsJ1N2gCtVciBkOMqGC7jNqDmOKH5j6I/lJkjnUbwKBHkEChrichp9wBRm0aWkBXrwQB6qaJoAExdAaZd10Do2GDHEejWfuiYnoY3L/WdSnkaBxbB1CPlJIoD0MBxEi547CJZA8GsZoJijYOTslgpzw2CnnYHwA4OhZ6t1nOCQhKAGaQEdz/7kkC3GmGcDKhaQTjJGWrB/ua7tQ5R9CgHo0Ty9cScw6bE5FSF7qSIEcAKTz9uVkx1gkgxRz6jjjlRNHKUkzRuvf2Z/H9T3vT98gnFK4plbitJkGmYPbqaAzYhpSkJrYBII+2BFDnveOnpk0dBg9G2djbHx5BeHD64Gjk5NnkgHsLD4OQ04ORY0ooYarqYHfWqIRIqXp0K3dP1ZnDF865irEs2pDa7d0okOOD6Rhr0vYRoEhbxcTFmCYN9d6lrdoAzUofaManYxk8YrY9kQUQAaflBVFxjfr0jevZoHxppzYvkjyX+6MbTyZAdiHF0ZUBBk763zWvyjKsPrmaANO+fHcCcTz6lV80ODltX+1MqH/e+e0+HVzjB5588FP40OMgwLmu7hIpmrvTnfBp97ATBsfxcDEWtHo4tkz06uSpGFMeP3kFQTxYH8rRCnde+yARGxZnPCwXGG9Mc4pITqrE+uvPivnV8Oo7L3nI9MkHY1VBAKpDmCwOZUhhtd7pDPnsCoAtKpt2c7FVF0cXbk1bgdPweIic1nZWswVBs91JIwuQIaZrINwjMj1za6gWPL6SAYs0l2dPH3uHASdK485WAqPJWe6b9sYzNyLG7t+9vCm62dKP7zBybm/32yDqH7vaAe3w+MsKijKodX32LjK4QBKj0yfrNyUSRhi1m2d3x0D35GlK0Yq52/7mDEPOR59isNqzt/sUfeOzX7Bz7l/ts/Zw6Lx1ZitHMHgOz/2ipFbzNHv9T96CuPQ+fOlRrrQMrEXq9vmnSJjIxo1LKYrJ+mJhzvLs4t3JQK7f+tkPZJB3DyKQdetMAojLP+Op21hUFAnTMzF990dFG0+bN56+6UUczVzj1ls/EyTkkrT0wsgAi6+fJItHv/wFq9i+8ysORIpHD1b3FwDay1eHKUrnLowEXr+7XUAAzh2XzmKK5vqNewMjU+7UvjwDSBc+T0YOo6c++QPwMOe9Pxothval51N+JYU7v8aX1gRvPtXysFScvvFS10/ehzVAve7/ErnSMc8OT33frrO7T/81bjWVSlOT24tPTQyY0a07tVFzezYvVnv+/ERy/sLf6EEjcB6eNWg5vVeeTBhZK09dtFxBAOplTz/vN+prgJff/MLRdcvMXVe+IQfZAgEoWLd+TEtnjl/aFrSv/fXfPQiK7nY//2Nfkkg3XjiKEvCR3y7n+7mRLzzzMa+KWPuPnZ+4UJ6G6XVbLFmFT0hHd3YCEVxC199sjcjjGzsBE+rPufr5rcwLd4cUb1+cWEB35rE3dg6aHEcs4YeKVO/dCQnWwOAALsnvOUTyfBgvfltwjoOvw1t3oqqsscCrjtOzTy9unxTE4MxRNISVxgmMKikQFy/2cdx5b55cDQLoT56+Btfr8Z2xEgv7j28f7DYplgiXoR5yd+MLo2UadXUN8tzy1mv7CXrFyGh8HWBxcTGb+s4bn0S2mbz85okI3dLWzkIC84nHl+Ogi/n00gBreXJzW70EdI/NFPtTyIUP0hKATamIRIMH07YG4bSh2bAObUQFt0NRjKPRQKQcjTselkuvvhayWIY1it5fAPwxqzma+VXsJyy8Ma3lCrL2AS2n3TZSqkHdDlB80+MAFnNUbFph53paJ4AY28eBlJfetJZgf//xtm14CJXqKXB/YXkNKSTmNR8OweBlFkji3rUPzb01IMZ+AtfjpTYpi6a/O0wOWYOUKYY2REBZX2IgzmIyqGBINCzZCRU8KWElg5ZhofCmuGaALhmJ+9emGjZNCG9KFEMQwuA8TRGcYnz1Qon8EOnF+/Ia5RJin9KcmGd7JkDkwVuu7VdgAS2veX8ht0N6DkI2+LoLc5cbgBQ0zi7IlHfdMrD8Vf/omv5DARoYlmGBZEpVIl3rQb1RwfdAa14D6EMQpLG0sLy/IM2aYGRGiVI7pACpDgloQ8YCFwAzQFH0CpAQsLDPMlxnLRrAShSvScTQRH+PtKkADlECSCmJ4gLG5KYmVnECAY6SLEBrCBbApvjTlxFEyfOFiQD2YMFrVcTTX/3vB7GGcA97HBE2Fstrc4rIBpw6UqGirgGskRp3LrOAKFmVuL8mriFwMiC3JXMWpGfpmWKhbh0t4uje9XssmLptMcDALoFATASPAMSQ6kJyD2EgRmWr0OlTaMEgg5izEhHaRoWYUjQSdoqityHlJlVSIFkgIFIi5rgvA5LAnpMKIMApB+5T9bryPnOUCAiBTWVhDIjCQ+g0VAdgUITojKi4HNdET9nCy2TNC1hUlAEZhN2udRYwzFkA9r2FMmGDE8XOag0IiUjRdJeRQakRhe8nfHRfyaNRvreGeSglink0igkBw5XNFgzCUcph53DUBVDBMQ/7CCC1s5ZIRWEXNK47Hp4Os3C9kt/y2//7OwqI48M2JhTDaPviIESPBp2oXo8TAu325YcEhAsajQYtkdmiG1UIb/q4wQAMxElfTm4n0QUlzcGzIWAVDpMKI42NNXvN06I4qGsBaXGBUiOKcRIiinlAeRrVGZPC+R4+lYSipwsKXt9e+4zZMIGnq5+LeIhVqLcGtTHi9uXFkEzV1deOBtGUq9ntU9r0d2cQKgAqeLo10sMjbA/dVnvxt3dO68LpUcjZtnc/kM0YIe3s1HPI458XyHjluNVDVCrXh+Ns1J5/aljHXjJLR1tZYMX+7c3OkcvHThEwc+kvnmRbVhpfmMpwuDFyinlz95Xn/lphNNioLbt/YpX0DMfDGGRtHCIX8uhw4Ey7fy3gjnxqq6nE+FpT9MSL7cFiSDH1d14YGc2HkISMROmDcyAjXX3nTVwiJyNdeMfPT0w9FA9WdnNJnJzdFalSKqG+MLIeFhxfbaic8oOtjDzYOd1QxDWXLz9/AvjOr/V2V+sebOHUza6utDwcnceHP+C6rNnbzs9MRcW9j/2Er6SozafOD/rkxyfJErbnwOz863OI0I2eiVhi58ZhPxFXjtvswrWfcyGZ8fD4dpAqsX5xlk09vqUoMN2lLZw9uzLdl0HeunA5BjtduxZzsZPazedvNuD6xp1DHo4i3/pa1AZCffYb8wHIKliAwxu/+D2TLpW56z8xo7Q7f3Y9Ut0UdefOHg9HM7z91OKhq7g+87d7nXX/xTtnTt1KcbT4g39xQjbdjZ//TK0K8s5jD0wYbJ9d3314sPTanyklNj/iL8isdgXaR3+TZAEx3v2Kl8Kwji+fyGI+Fz/p29D2AU7fl01A7D15GiKj3adaAPF3fPLcCNp+OPumNSqacPHlkxq/eu/nf+5ROnjhQnYrHv0Fx3TdeuDpgzHpzpX9JhU7or398jBG50sXduZNGERKFPODC4eQ0PDyV7w/rSgXRL/2p7y7TZTaafv8sIzFl7dd4h4ggL2vxZH1EJlie3x2t6XUgEK+8Hfr4Fq480xHZybd1W/BR/QHeOnoN+vgekEAHr1wJTum3dt3Z+EhETkAaHrjThY6+YiP2BYVNfy6nF9bXgPvx9tf9NEz1764HZPLVEm7n/Vb9sPUbh78IZlQXH10J4l8e/26Adz9o/63eyal52cxli0vALQvX4wN8Jv9C8All66MTRdPvv1Oj6cvVRNp/63BFL2xf3syTcSdw2zNlxKSyCp0pxvZGNi+ebGVS4QU6seWtpIhmpSJbmKZJ4tRgEAlJgYB08MpD7Ep9fpBCoAsUYw3lgClH/NDV5u+NAqLl6/2waONUwnsZAA5PWDJyx+SODsIgEHzBCJi4mjjQdcn7b5+fUal5vJKe+1NeYFrafL8+9MkKe7azGv/5hN95OSjxVByeLQUonZnTcgFpY2tBofpFyws0FMGNFmcddYrMxjLFOvTnc45xCvjaYc8uzRBQSwaFT40KU3MAOoWVEX7JddTYxFN00CQUjcQwP4Hp22aIKrGeEkWCNkiNCpDeYVSuSCIBlKSH6pkRHE2qYVJBvBAzSCBuda96atnYEM6SGrwICZFJSlgil0cmDXSbqTn/fm5npuUQTF1rUYQh8N+pcSsD6wZ0CwqEhEWILx8HRcEFjHiKMuMcgSN8KsXkNzGewvLC342vWVspy4blSx/jSc1SRCaJiaEJAGWU2fQxHT3bD6/ySamAA5WhuiowBwXSpz6zrnOYdzOhgG3qaa4MPZw0LmSnHj1GkS736Cuo+KgEGctJc5LMUHKiYfadZJBNlgptP0CkrJirCWuEQXLC8RkpwltDs6Z6SAL4qy2wNRNg4whfGiW52NBinVnjLIAutgfJFeg70ikPCfZECyDmjctLCB6GptS28pBRKQFsLPjghZQzIMp2KLn2qtfDBk79I1tdUkygId9WdSxB7O1GQVxPl2aZmgvP79YG1cqj2l967UNg/45PulcUFSKNuC09LubHx9QhdyEJyAmVk6+fd6yEdDOVirReHQoxMrJsKRrN27EJaFLH6OHSGwcjQKAbZntqxQV1EWWXwREMS3U5xxGycPjD2Qyio7vODc1oC6sb/qe12IdRMSbt/vdwnx4sHl4bmRAMoLB4XgUVUHx3VtKawZSvTeqc9tocZMIze3vmBFq1Sulo0Es0A6vhrX7FCU6hjkqGg1W90aAUIlJP3ynU1C72G8ANjY2ZCH6T1wOua/0+J1etaJzAbR+MeXRjUGQJnefOGF+23r78Jk2DpqdyfOrE5meikcv/Hzzuaai00FLwvLZ70+bmo1LdS6Je0cdxHr3eBIKIR89tpMEl76ShzhOT3c6J0AY+sPJegFIC/tO9HTo6vGZLjpN3nl3FpXSg/dhHAWkk83ImkgpoEg8vl0zv2GwM8pEese9G4nK8bGN7AR6Oh7tJYu0ebZvYHcy6QOojLi3kwFMPDnYfrtKQKaoZHcX3k3ltPy5h4ejtlO4um4gPfhXP20At899AC1d0C1QN9hbtYofN1U+c6cOKDz+OWez58UjbXz2YDgKcfLNACrAY98gj3VVTN6+yTXg5OVNghideVBi7+09EKHevHq7BRR14xtwKQh9+sZDxeDMuRQ7A8hpcPHuYg+W9SwV3/Ti6MKNLqCTj3jnOg4b7/ioR1uBvHkXgxyEYLj58nGaF4Vu7xKJ2Ovw6FIXK/nGhfQmnkWvTDx94yhAPrl43AKTJ+5mnEx58uENyr3+xGYWwoiI7WTFFPwNGVaD7sadOnQKi8eLBh39PGdPBur1z/rolaSY/p5depqdSDG8ceXCRj+SfzE+5/k0B9uF8KlP/gHyhcQ6Pf9N+Am7U1fp/6749T9vqArq6g/khOLJU08koekL70UqKD+4sge52b57nvJbX/ye3Rr/XFy6vwbLXyVo3rrHbqVOlNrtyvux0gvUQ+w/y6ULdxzRymd8E3Yzit+In70UAefNi1R/6XgyS/PhzMYpMkhGEJ68tURVxdGtrGuIpCsPLkzCqL741EWA4c0Poi9ZBoRrdg5TlIHmpScGNCARLRJJWLj7P85lbfy9f7dTx5jCzS+SjHd+99myAM5+xrdgPRFHj097YaRiiDs72cDlz5pM54ABNPnc3+vsvSdD/bbwxGJdaXDu1oWRK4TQKgDW5m5/1uLp3k4ukKc3apOG7dlNZCDufN5rZzWMpq8KD3G8tNWpVQnS8fawl0XFteS0NxiPlA5uvn4iNeM7T54WIA2dAAkD8eTYkVL3UAFFdUTRO5170FQLo6mvIUjdzmq3FGJeX4wtpn9xaBBFA+6yAKFmvZk0CcAAFiCI4e4uuAqv/gVmw7LjSX8SZW2dcwTImy8/MUvAdlTsZhCFsMmDWZcZum1NZVlgnL9sZqYKb5+mvoeOvTTM0y5ZvWTRs5nlzl0KKkMbgNpZSJSat9RdRh8TVWY8T4Kxo1yCMru9xBzvv1jXbcT9ScQw3qijAKsxRSMsd5PNpViiHi6BVBv38lte7GJQiQDC2JRLo7evhUD2xEBoHaia3NWBUrUhOBZUwBTdbcQWU9F69l2sGXnYWCarmaZCZDZDWI70FsVxN8B2aEKJaSNJwYOAMqnfkX/O54axxur3a7sXpC4JEZKffmXukdZWVJc4NDk7grsyUgd0Nf1+El0z3nvd+DSJlC14PKXOArWoUS8XcjOlJaa3PCvjFppeoCYrxjgyjnFtgLCM2yhISjKKuU8w1z/VjJqYUAMRQGkYC0oU1dC1yTm1zeDpeA0twChR9IyBHO/ZGNtdygv7r3MwMxmIE3obhmkQshLGqN/kbAg2WAOCzL3rtJHKMfma1D3tvDZTjYEswNghEEROdhdljIoiJOimO1mFPDyexQh5Y0+xk5v8wtIaiLT1tfOdZuzYy91wJTg5tbcnj3sNUh4c5cJ4ZyM5hf5kl8rW+HSUxcK9drA1VkasIeDVX7KxlCwgrGyHXqXe3I42+aeNcw22qerOcfOgcYQsW0jupofItJPNmQBE8T6DK1dGFgQnF9ycrBTyxoNswEohYdtXv3NkAOGChge7CXNvTZiI0+G5fD0RUcwRMKWiPIxOR10URVuCzd3YGEaHS0IsqHmwgVUhKR5sRj1OunBrfH1ZmuzGCIh6Y2ngWPvaObpbrLNTGBXr6WEO++BnvXJgm8H4nNTYbu+Mnhbg1X/HSef7C+yzwD48G84OOyLx6qSz5XZcL21YYnp66qFSczCrhsYbG1/yytN8ncMCq/eoem1pp/M+a651sDlRla71wdUwTnhptWMeE/Fgu22QlIFCPd0B1J5MWoGJLrzpg7Pz7lvvejNKghJ2N1cMOR7uSYCiBcK6uN1R1eqvXAyyoSz3b10aeX9NdjLzKOcLY5JLQCZtX50BjFYHWgbn112qERVFuz3pU8d0541LX3aPF1eOgwBifTh9Nenjnv6xZ7KQO0AUzPHSmdM3fbUHnFauXm2Q84XxagIPwoVLNclafex9mSUvG2EE8exKtKzJyfmTWobp1tYqQP3gQq4jB5eHc2Dn3Ory29fSJ1wbPfNjAaMSRrceaA1D86v/MlmRKyTvrt9eifLgzIXxfBC1fnFzODa40JrRmT0gh5s3dwUoUXxxuPWex37VQYghmpTAaXjxbEBhcOsou5ABgkdn13+lBUA94OTmJzmBwAgYfF12tsKzQExGYBmEy8zRzg21qYrWr96W5Qfn9lgDfHKjo3LU7OJdNc3y5/5e8/Xn0Gv0t1+OWBDHZ85NH9fKh+RTJxTW/vG/m1l9HCDvvoKXDXRfk3eMYrRot25cQ2b6nr8JQyxeFcQPY3+4chEQk8svxQS0ce89W4XTd78XzTC5fb6pJk7f+IDHpdDVL2wg03vrrT8PBpzDXzavn1HVNC/dDZa198zqvMDzL82yjUok4pkpxZvPrxR65nb6KT965M4gyjefOB/B0zdeylEAMhAHJ69/nDlufyA/IgkUCyJsfPZbt+5dBzO/1s5jZ0LsFeW0+P7syrD16J1sgObGYTXUPPH6ttP1we95vhHnBL57ECmmpceuLMjRX6MqrrrfyVndyQa8sr0yLLkUBVjjt6QYOvKFxplI6TIabTYWieHLK3UEmmbvaC8qsXOhDl0cNA1zXTo6V/dFHgx3akzFw/FRbYTTycvNHOLixZhbd0tbp/PhPFxfPxk0wgi5ddybdoqKnJyfZJcJUhh8+Vvzi69GFhgUFg+2owwbj9WmcjxhrgfrXxQLLqDZ9A/FjcGLIGzhuaW4+gtRW+4hxO2bDcD4zikqaFRHVSIeX5yM8ODJZ46MBtsRl3RLF6Yh1OHZC6io0qeNHcHE3N8F0CiMWsmWk5RE3ukPMwgkwBq2AmvY1rudYeQ6ZgF5IGR95IfEgHqZNBhF5JSCbXpb6VPTdaJRaHAVBTkMhwlpqQbwnBRjSwRjyXRS2wnATT9JqGAQG8Pp9/vup5VlDDiNZkOKdU25BVLr/esFVYiTlURFNbMmjCiVRVHgXjDIsVYsCEUiT/PmQlqiBXAg5jmE2GBZ41UHuVEjIYCRWnUEt8UVqhMCGIR+gVB3QQiUrQzqNkIAm3InSq02YqjtjqJUJys6RlE9dXISxAGisutOsMza0x8atVWM3NiWYtcBMq4GeNhFQQQRwYmiCQRbLgAGja7fezWSkReMuqY1kGr30PLCPgr+qk9EVLTScNi5Smhm6S3oupEom6uVk1TYh1dGEBfaAsppGVhQFpWFmqgW1E25p7WYbIrWcn7RaV9txIVVuUAiFlRTG8AL9MwZBAZTUbFRYyAyUAEswXXmbgSQjCtZC4DWYE12JSciGOyQM1jMVU1ElJq5yhhcIpqc0rV7rC2vAQgbIkAckADBiywA2BhUAcWGogpg6jUsRCSCAPVjlDPdV0FOvNlIAqfMPDsGgnAX0AKCMriWwQtdRTFtBFguqSgQYAEu6SlQLxFpEWAnSIBJMkhzEKZUFj2XAdF7gTk7h2Sb0I1AdDFWE8vPtrhEKczF9DQYK5GuwTV6WhjITSqpqtBRNROTKea2YExnkTBEwID7EdNZL0BAolRinkXXmmLquOblBZavlYhI5hHrfr9JwOBjriXmaAE4xX7bzqFcg1EWoOkgjAK0ebi9G4VHP+oagjBryj7hS8YdgMqcaCZtHTEG1lDZvpnWc4DxNLUppM2TYSClrp6LpgMrCqTNEAANpsklPdthn/mNlGoyySEBcTQFDMNdEqiHuzAlGadpFqAuTI5nObdimgHSaETfOTT7cT1e7dFV2AbJKmlmbS+BFKdjA+43alkwa4DAqkeFGNzXalG0fbV2IB0eZea3zcPbDfY8tDtbowQMTh80CLpw9oM4zhGmv1YNMFzcjQVfO92YFnoaL05msTZr94Dr9NSHnLd8r525hKOdLif8/PvRCPv0sNrT/HaenZ1BjU2MZycAg43VrpKjj0/mqVz9cHMolEIabx0aFC8OZ1Rb2qGYN24EhKNuP7e5W6fm9IEKeWujUj9NG98+/dbr9H2TuYb1zb56gIZpNDjt3BIOTnZrKk93ljrmaDZdCN12u3swk9wtfdxOmXtZFsjDsycdnecgSOl0FWC6sxOTgHTzFWzHDndLl1TY3G7BqO7ODVRFgZP1YehgGWC/1750ujWXdHo6Tk3uP/HypnE63Kr2qtxLS0cjNYjY7B4XutXDzqqA2vXt+FAQDtYjNmJ8upFJ7m/vDk3lnSNFwdLh9A3XhaJefv4gDXNeWipZOlyqYj/WxvmGzf525tRuH5iKTrFe3TEQT47brmCwIKQHe1igXrKlQmhVm2fXFy3FO0/uWBVkFOXlNTpvvvyysOZg8OFbj8A6vXIpW6jPUz/4o53U3rhyOJA1uflyI4C089ZVqmn72zJMQzHX692zp3tYVTw9c2ecY9r9iG/J84J0eKFaXlj7eefd45BISlefOGlkePRJIlXHv9q3z3keQtO+gqvGxDqs3jkahKTtu7eHyRUUNm4J5NML5357zyuPcOpf/6Z8IIOZBofnBPLGoy/U9O1bV3B2P2KOVrh6fkUVkMePTQHCzefdGMAGSOmFFzojST2IphhOxKfOB6LTjXcPmLuvAV68ut5P/bmA4tadcwPw0oUbh0NM13/8P3G+blM8/bocGZg8dTXI4Hjl3FElv+FVefn5zRHzaD2YUlWKowvnskcOn/TJt4Xy6Wk18aHn0UcH7ZSodHz7cgNMj65suFL8bnn9xYcCwuWnWoET0zc+sPDK2bsI3KvdOu1aQffCu58W0ITzv+UTzZiwtCSA/No7sT9tbwPqZ4C+/dQJFdVocCoQ4anzw0ipMKTVB0cbzNEUxCZsrjfT5Ho0rq0yWSbZlGp7uNvWnZVcLXZ1N+2crJ3ptLGuv113r550wcSlBwDNwW4UwHQwGKtSCge7kxznpqhRJxdkgBTrjcNu2Kbh+tXNhGejWq4Ca92DaWhwTLO83SJPxyx1gFHB6fv/srEQRvMUVxaDgBTG50ZeXmjj7rpkEkYA7dJGbcNoK6W1+3jA5dsrKbYaDErqT/3KWX95e2GZfrW0uLloRSMMMI39UY4gdq+24zIQ6ue9JTCK6pWKIzdSY7keIEAQE4Z6GPPTzwIxtf1BCxG7glCsN4QQ7/qSqORXnYC3zdDEjQyWWwPIk/HUVE0LbZQcwJCqQJcUBCJSDLSHdQTScH2YTN2JOeZ6Vo8TtF46mwDidOSwf93srxXwGrtGDGOap7YRRSflAdfC2MejLjaRbIdCJwRGKee3RHBoV1pQ29V1jLI3RrG/gFlqvD8XNwFA0V0Cx9RhsBKxaaG1OmRQM5qSonIU7uJKqBACGgA1gcFQQG63xogQ+nDNAAoxStjjQQVQM+wPBYlXJsuwNjK1XKfYNcEZUAgGlKIHlYDY0BokYjWQDNZGEpCGddN3xkoyaDBrqhlSGjagGhJgmihQq/GnUb40aBql2WnNfA9SBNQO6uNZF41G0VHEPKVcVkYhNTiKtWUkjHO/yQkjYq1+LJpmCTl8cOYiXDtN+8MmUnQcLVlymLStgDwwCPCkSSFF8uSCgLR/SqYwjqYF795OXQQ8feEMQDM8oaY0CMzgQdepl3G9ePPsUBgiAu+uHr2xcwez75L9CBChAHaegxxpmU8DAvKDZCWl0F2dIBMHl5YSXhnONispavM4tIiOdKUzwMlx8PXBePBx7zICuvG5lrT56OpontLg0gDA8fYTi11ITg9qgMFoNM0qWMkp9EN/ggV08c5Ygv76ugB/xUmgf6ldAmfbOZ0eddAPw92VaCDpdM9AWNkMhtF0NBDG9e7luzNna/ex10UgbzzSFkcaDA2EycrtbBx1dOHJZIiLM4oGURysHu3GXoJu8fUHrQEZSUmT0/dcElHDb3fASJGeSZ6Du67veSmaFO/kS41sPFzfBUirezmS0ubVWSUI27NZ6KLDINWHirJOjvtZLas/oEYAeXWrEZM755KXr83HYG8pGVCzePNm4+mwPhwU4tGd0AAoEYnp0z7hdj9mfA9Wu/Goy8PNzU2Dd49X0hIQ4L62ZmkOjC9lE5dOtjdViKOj0Sg18uZFBWjGZ6YGCJ/wQXkpJNeKX/DMgVHa+JoP58IIVOjOX46NIDcbn/J5Y5AvbmJRFLbcPXqnwyoDfPaTPwCqOvmtn/jW0MY8eWr5mgG7TDCX4vyhyOprD1vBsD7ZnYEYPTi3M0RavH1cybm9+fLuyKiJeztjYWY312eRNt+6MAIQH/dfPdeQ2403DtbuG81Fzk+eS1G4G7/mF+WpYd2OBjc6DEs3fsF5kar6tx08HwIIXv0b3jmcteT1yweWaV5apG+LpcrXT1KsIrpbl2pQs/3EzICcb10ZNR3tyxdXkkl3zkwp1r9CPuOLNnOYjSZ/f05A2n/gTyqSStvbT6yY4p3v83l7xKa5OGOO3aM3RrVcZmif/5wvapILRmga3/q+fGwj6fiXCebDsrz6zFaTIHWzJ/oA9blzqxm3t19BU02++fIsTxKN9y7VAAfrL7U1+MEbxwX4fz96aagBXEr7zGt969EOUOvnvwlvjjkORkedDNNLf6N/f6rihZO7tgs//e/3np3cJJrrVyPy7PL7477kJRE/e9OugrsLN1ZN0NWbtymt77zQhbcshIvnDxLWnTNbqRCPP+Iz1rPq/I3+/ycaAfXBWRVNHB83NSjNpu957Jp518pisCoocjq6w0S2C+Dp2eu3g4Q6g2HoJx87anDaHPJh2mZvMDqcOSl7s7GArT0EXXNzUkl4drbvAR613VSF7uxJQ+za062xBVr4+x2uArjO1rzo6BCJ1K9nrzkvp8nWqAPoVr/fIBQcC1x7uu9kAa/emW551NdsfRubycmwm7ukGGVQPz6YxWpr93cOO1xzfBDKRju/8jU/vqYvu9lYMF1dckHp9a8ZYuf0pi+oE9H29eLJswLQjepXHlKdaKkCpOz8Lq9pv7CGhv2+cbRtACPfgBqSrQ9LyBqn5QVisu4vUNSgA39I9tWfg5ohwjhGUWxNMDmREsXlPMrLYk1JzK/iNBuc46yJhCEpU3Q95r4A1lxYxlgAGtQGNGtIBvdNX4NtTeX99IbpAiAOnGyA+nMXlpfvPT2TAXU1pW6GQ4NVb62NEyBmVtGEhqGEQbfGMnbCVeTU2QuACsXYb4QEJQJGiZywedjLlYBDlCFGFihNg4TihxwxrARqZkSKptRNE0zKMecSoQRrxp4nPF0SONEOh0miZ6xrXrcMLCAZbDtRmu6ZNYgRARoO1WUZxZx/+v8pAVGNQZg4rvdroz4F6lpgYDhsHFE7uUELYIpnYwwYu/bavkVPYYpyZmEfFnqoizEaU+7YpbX9LloSMZIxuCAUwb2k5ahqSpFS9wj3rr0qCSR6CoE+d9JSnjACO6FY6O3WEJmKnklrzKucEKmedkpAQM4GkAskkxYoijk/myDTtTECxgyp5KiSfQFYmHJB+mE/6Ks/H3qGAA5jGwFywDAKGwfqKKaTABQwXqZUBllWwXXjtyZKXfDIgaqWArEmEkk5EbvUyhg1zVT0ViDRpBR7KQRUwsARTPrCGlE9Gnz/xS6WKAxzjiTcmerCBnnoQSybZyeklBzaH+QYBTVDZRCmtIstUSW2StSraKVRYx6eJmOiIriEggXIBTXO4V66P+5mADHRWwZEFEV1Hi3JAI2vHiSDAASm3RhZVtwdhusuAyN1I1yFmH/rFI0MxoM4GGCANGxOXIE4SHH1aDDslYeTNhac6nGHcTchUdnDyVBwfdRRdGqbXYK7ONpr51Cu0MxicDWXqFdev7e3mYmnv9XxkkFNPT1aDcY6aQuTfqQpyMynuxhGNQ/XdjwF2v7NWUIuGKzUXuqRT04GAXlag5EplyOPePt0fArgvHj+eQQRg0Fa3am7FibbM3pLIpyORVXl9mBzmCdCwrZ2xkuUDncnEwAJgRp3mw+e7NQrxINFSvPS0mHI0ZsnbRhVatZ3E9DfOCohhs2Dfkpde3qK5ySIcXO7EQ/t5RcfayUGJ09MBaY9ei/24qDZmO1eNaDN7T7FpHlJk6TR0lzUn/u6sZptdPXsU1EgkYCk4YMlsIAwuQgppumWLJteeiRs60LXCMgHr+D5XcotcB5v5GR5cnI1qkcxdS/UbRWHvLh90CVjEApcOAwFpdtXZ7FAgYjad28q9fLByWZQIR2dS4qJ40UnKqfdmysidflCGdw+buETPm26Nw/FePt2eKhmo6+LYNS135qBDF289XlHo2hvXl0JQHv1ZpcNeH5w5/EZudoyzi4sRaGLz13GgDFAn0sbIAMr27uzLqjbewCit6WgR7zSuRcOLXDe/k98K3ZTiRGEenolGzF7+eVGrjJYerKjcmrPPr+tjlITNp6pKQ3Hd48BTKmIj375jl1h+/WLpui9124FOS0uMsdw9fxVSDtbl3o0Tz0fkr976jOHzG9c/EAO0hxcph7aePSn1ED73E+ICQjtW3/IO0Ztvdm8frEB7559fpdSuYequO7a8S3xML335CqKo+t/Lp4CsB0ADXTuAVGAmifOD3OLfufzwwXu9cj4YPXGYTJ4cPCzPqJPqTB0w0tHCUWGT5xNiZ42/XOnqZKIK+dvOyIQUrOzl0scVy5etcDGhZj/9Z/+1lkuCCmsnD9rGbk+98IAU19tXFCZ1dy9OUyE4ZmNMvWv3u0nxfhgPE8+Pns1u5rKXKb46D/3h9QRT/5MfNE6gLj0Ue8DWXnl7s0gq3/3uJ8Kjsw9gtq8NyW5UuxPfSj++r/ZRgvd8z/h/ckYSClGK9WrOxQt7j7XkmP948c5mkfW02Ca769B7GYH2y4rVZMGyUCcDGWXGYh1TgJcFs1w1iciUVTOXQlptqhkimWDdmdrtyyJPJtESrvBKJtr94ZPvyqFUgNMhjaOOZcIb09AXRpJZe6lksWmprLMHBU2u3ODQD5h+24y5G5wuhOTc9PvO4F3ZykZwO6hHrYh5FGSVWkZZ4OkhHdPto1AIgEteZBMMewOg7PTIEkI4x565Ct2Y71oEP1+oxIXHECJQpvDUGVFMWeFWUKYcuGymCZRqaSYQhcOf4csdYAFqpm1Biy3g3HiB7ch7F9zDyFiTHGIspLAAG0fg0RFueBYIM46V3JCJSojtuqWIvntaTYDiGk6yMYwswLQDANFkZJL2jIpA7LBzL/7MJ+W6KQ2fPRHGgsizilaghJ7qIQVQRSVCiIFP+JFdHhl9kFhVI8jIJIFJIdhg3BKsVMvQUqAU2xCW5BxNIBL0niQgrBQjHKsEFNHfxJmkOtXvwikaIpO6jfJyIN/1U8GiKltG6cUk5SMEoBwHOScMUgu0VBNC6S6doHYqEpKTdOGgssUh3pXZ/RsOwwRwLGO0W9YC6uDkIEYKA1uhwApLRWkYRhSrOucXSn2pz4U9vsR0PANXYtB0hJYJKkERQPGoQVLuy0Ip3BYt494bd4evklAOnzsVipBgHLcPd6Uod6adp3LRCICCE3WtwtgAGEw4Lx32gmBqa5hNxg/9U4CnLt0TUBEGERojjcDL6aln/lvA/D+wvH2kEQ9PUUCI0rT6YPOIBBg5cXjA4Bu70YXBCAq5+HFzWgqO13DQDSl3t2eBf8qrzwbX5czqVDx5HhWGO2tGiCFzdt9kKdHOylWUn/uwzz++nUcu/owJ2NIpw+6yFyN8fF2BLRyu0+xizsPEFaRlU4uzpKBuPTGOwODAfahGXzi5koEuHQUTW+jAjF7fb2VmbvTnZ/Dgpm7kAaX348mwRvfuEdV01/fnaXk9mh1WvLicP3zP+EtHxI4vSRTVRytGgSmsP/syRfFgjfevWHm/mWP1+u3mUdReeUf+3jiC3hw5sqPuq4Kng5fnoA8OpPjPlz3p/3UzROEObcaUJXBp0ffn0UjHT4gWWAubWXmU2F9ZQJw9ZiiwnjvlEe6N29f3O0Mabb6Qz5zRM810Iu/4nn+Yl/yxq0boavQO+TZy+u78yEvPfhVp1HzQBe9+C3ATvye5veTN+Yq0Ny+uijpTf/qS+cKMLn7j/Va66U7ezlWggv/1U+LGFQgpbPfmJ+VbA6/7nzKVomqPavdxadm81B0hW+X86D4tfghr/3clqrtydW7AONbZ/J1QfuG3/rd2xHY+l2wGhIPi7/hF+ZiNuHBFSyA7vTSDaw5iXDx8oohHpy9aoDm9NwIg0GFFWfPL0aB2ge/7Tdg6h7Fp7efW4/A4bnXdq3mpjB5BWcNIHAVOL3zmDwf7uw/N9+Gp9SZ32/+6JOtKuK517eCx2+8YxpToXn+PG3r+lKWqiiO3/oLPv8noilXp7fdqFME/f+/ET//XCvMcaCTl27PZAyomu0ex7/1L5WgQbj0vnzxTlNJV8+fNSmOrjwziALHXzYfyIoiHF04o+WFeVNf/+Kfh5frRs3eQAbB9MytOmZUwUQgtzffFmTi8RNlebCTy0RxfbJtAU6nD7ZqehrctLu7AGlnNA7MPcV+/wCZefTWEvPcDd++/pSn1q87obJM/7hW6C/VWyyvFbrF3Uk9Ur+TqD4Y/Zw6JkAGiLqwUdsQB1duxYJdkFUYOm/Ohsyr6R2+Q5ocId65NPIayypz3d4eymZcT43xxrA9DpLiYGk6+tDwMHS6cvagQ1gCUGz3dgywvMDacgEJTOz3+4D7F3MuEPMg8Eh3bEM20O0/20kYU9qFgSiZdhqDABUMBrmJchRgOUWQcCF3KltekCEKIRun7oPTb/IJOQtVQTEN+7LUdek/+V8uRA3dyEmi1CWmneRpo4hjAvwJL2qsiDxaGoxQlFDBsoFoBsN2DskgyI493DYSTltf8nTcRy4jmhZMHkcEKPZtE8mjJr5rAXCZJc8LnqWTkRxRFMXUdXUUSPxT1wqjuq67wSD3A8XYSIAgB4oCC2KyHnnqFAwovjK5a8H+SQslsJEB48HO2IIm4AKpToDq0DeGZNWjFuGZEc5EYWze8myC2LmPMZp1dUj1EO0OsSrYOQrnbjclfhDFNjgHQAAm16mgdjxmGHPLIL7hRQPqCCKSR8pJj7/a/SBAqR1nyKRwgqvRRgc6D9yjDRhICd6wQKrrkoSSshnalMy6cUdqFJusZrjP13je0mFAxDa6l6uQNt03RYOAbmnJLPPD7odXJabl131CqqdLg6XR6aoKHmoYZSANUkZh1DYAbuu2lW12h2D7EaE0XZ0KoJ09dzMY5cMHsgpRIINtIJxsD43A062NBJgcAayNw8GojelkvZFhtrjbgtGLP/O/NRX3rs/WJ0MNvP9429x6b2x0a4c5ptWlsZEObtO5gDC95Z3DnZLhXv3Salu3o6Nf+VkEJielCBjwf/lN3ynrQ4DlhenpKlgmmeq7v/oXRnA8d4gAAwjU/uc+sn8dBjurdcHa2BoZ0uQDeD4HoZQePPYgglY+6apfNH/H1V/vGoA5OV4xuKSy9kDCVDX4Q9N9x/ODh420cK997jvkTaqNTU9hsEenOzVRPj4hgWra7WPl5YXn11skPTK0tDGmmE+ev9iCx6/b6rAKpnKzu9kIA6OdDVHV9Xhj1EVbm8dBMNxcaQQ43ds7BYXh5mQoGZrhna9Dm9GFjag5HJ4KD3S8wlqJLaqm8eqopNnpnhrHpI0btx4wd3mtXdnsJ8P12eHqjpjX/hceGFod7SBTtf3lM2kSHuwcJgNoejhFDNafuhwTkH307g0656vPnU0ZBqdfWRfwyeXbUcyjWUk2c7e/c56atdb/oI1P/bog5tH1zmodrbi+SduBaFa2Y17w+e3AI8ZnzpwGQRzd/IhvTis8Pre6tbxGUSIFJO4tiOHlm42ijVZv3QBwD8XVNx72x64vnz2Lof/y5YyFGL171XDvw5//z31l+Mi1cO9L4nvTqUPvOY25Wjz31mmU08llBJjeBsHg8NaOAVRvfnOsUOcv/iFYhWi7h2WvP3+QWda1/tJjh1MjA3Kl3cuXSQymqwOZcpmYVu6eH3iZtVtXsgVweu6Wsc5+0bdkcamFnJ/5qMc0zpOXPvYVCIWlC2dkQL74S/CclKSCKyg+WI+JOVuD4fEX3V3+kOzre2Twi3Lz8UBlq4TxmVtQN/2rB7x6AWKavLy9Gd4SvinPDx8x0o33ZjwUkH7kXzjfiolQOvPGZBVMVUvXP4gmsbygcPTog86ipyKn7zhyQIuvXzdm5aWzkaREePKFgXjW26+/HAcLiPy+/Je21MHO9xNV5e7owpngYVrcjKkgXFZUjEe3zgHE6fYvzC/GSdfG0R+OBgzGVeTM889N8EJ49Y/Nv8D8/5lP03xbnh9AqG+NbJUB1u7zF/1lCwzuPDYWRhy+5yiqDYuf/APVdNbizsf/+leYhMHln/DmPoTRO24hjDn+xfkiRczcn9yU54Zh8Ss+S8ushfSf+ECconGvcjlduLIUYx2v9nmW4uT9uC0i35jHW/wIUbexVQPEwXfP256fIfKNUzGv4eQgijWcRuNpTdUUTkenTsn57CJAMzvYTQh79GDDwMlv8F2eYbfAvdBx67UrGepP0/K1CtCdO4yydTCMzKtPb2QDpLvhpdt1Ozk92ycm5mqFuHmAYpsWQv2v3kAgsKtA2F0fJmDcpVgFe/Fi/KEwGi2NKB1tjXE3vvry8+0wiXG8cesoNUkr1++SnEY7pxTF7vnHcYyeU9xrmefF3/pxakM4v97X/TXmMV1ahZi9OaRobc625VfFT+1G9AhRynUq4Ha3nyCMBhGsedBs1hlQqJcSVW2NsohOoXUhzDSIDnbqaoGdXjOrm33U1sO8cSgpJdaMjMqcluxEDJ+w0EPgCtQDAbjbYzbpCKFtmEc5eyVEpbdf83BQi3lV21c0DAZGgAADtP3O2P29mEBAWqr3F6Kb9eBpHxgunWZnGO4edLLqkQFBnJwcJNsU1UvQxnly84m7nUFhMoxc30dJc8kpixSH4AK6/8HPm3IUu7OWR5LrAqlpBArqxDy7pTQqpyrIDJa1BgYb1AwTJADVINzGBBCakNBAyywwZ6WE2P9hzLe6ApJC0xGaNxnNDUgxEFiI0FInWwbkKuAQkUUSc4xNxOSUEkUn0hqii5NkgUlZZNRGQpswmd4t9Kgue36gaZuSftw385wlkMP9awX0kSAUSfgRpFzWBgyN67QwT4QImMZdNUS3kASKoqgQwZCia8CpNREgBlDmWaLkuZCBBeY/pUJIim5x+8qI+bUgUIxxAAIwc7TAjtKcICBSEqUy5Q4EgNSORDKpSTFCcCpLcjBzNw9lG9uChyGpIAFSFWcSQFyIArHWRADL6JEex1RwDqLUJANSZH9hPgJJIBRSCswlCqCO/ZKEKc356QWsMFKk2KXIuwL7CxkEwr0eSpvIiAg4Eyh1xPMShyOSAdd99ejtsmQZqN0KcBdDKpgUMSnUZQirJNmFWn0I2Vl9kEN3rwyZysIpE208X470THmNewsUJZBRwXXqUypwQYPYkKLRsu1Hdjid0mHPVughlWDmNy9tkADaOBtWE7ZADKajJDTcbnvMNheE06DuKI3NynZsYLqRmE+D5pLH4wHAwcutCqP1YRlifrWxQQYT6E8wvbvxaEBpu90XoOk4UfRwMxbSztRZwZu7GAFhuy+cNToNFN0fRhBcOs3JrXY/JD0wye6FvDTIWdbBZJ7y+NKDTpDacxuJZ5dLAI3HSxSDN3cxourWgI64l/KCeYTX57pRjsTZNip5yPPhErJwHm431UCmmJdORzj3F1cAjE5Wdo27UZcVQfjk9R/IrMM//LfayPMxn3m8swGE4+fWKcbtm8MSCc3Nit3qOBlQmg13hQouTE/HLumvr1g4d3dGBhSH29tJxHSuq5PTZPNAlM62+8apm64asNr+2VZO7eFrz3XIs5PQQ1S3B6NTZcTsfH8+RF76WryQ687d7MKWMIALHu+MCs7Dgz5zjHujcYLHjjJ6ZCcxGr3QzRLcXuFhubavB+cGQYZu++4sG7mHIZWMLzyYoDae3DWAmVw9NikvHSXJQDx+/Etb4P/xmRcMMnqowoMXgjBn35/LApw2t5uSokAkSciSENa5vYGzFOLkarBAYENYvdOpZDa53SIPLm11EUhhZWW7nxRXpw/GE/DZA4rWyuKxoNm6NMaAfXByteua7s4bn5lFD9rLsQfgKsg3tjb6Ca180V15bqAHr31fEFb7jr0OBBFsc3qhsyDH/vpBmXqcnh6FCJ9+Q0h6JAemZ850KO0eHDw89hlduTR2ArRyNTiZikYlW0/utdBtvrTYFohXz09A/eljAjA89YMPMfo+s8TDUR5cOTeNJD76Z52nqMkraLHK5lO+8MJGBJyHzzuKcnlw47f6OAPOzZsXg0V94UIdBU6bz9/EZunRBzXy5PakBH61v3zWkxXGT2ZKffX8ZghKz/zE9yQTNu+6SnXnB08eDpFubjC/uvL1uC1bgV/j3R0JsAF07taqECbeHiLTW/yA7/1CNHrnM1PxSG9359d+S5fcbH/i/TxvBgMSgM9cWcJAur2JAaOycjF9L46E0+TluwmMuPjURMhLpyXA7c/RCPhNJrIeMgODrQercure/BmvV6FhJSIhCVVT2b2d//1vEQDFyW4UIBSBvPXY6eTeGig8dRMi3a07Aohp5YltRTO+cokB6h80yIXvkeeOE0pLp/RYeWkyG467Mz/7sSSnZmUeBAa6vSurbSBtns5JJXHrwxsZDQefcobK6cqVAYDTcDNYVI0/9NFzikqf/ULNI77a+NQXP8GaTr7bubeAAQuQUgSWr8H91xGwCP3ucw3+ObcaEKRI2xlqWvcQROSlnWQIw1kjADebfYgajzu7oOEkNDjlwYYAeS4qsTNyBAj5wahNYRjObgOodQxiXpuQ4X6M03PnhERMCYgyRiZs/I6e/3K9EI1n3gwCrY4sSIqz2TAk0w3GysizIYnibNa0InaDFAHZs+Esdf32dO8oNcphdyjtw5piNggpgMAabLjGTGpULUZl2VE3UjTkGCbRoBJZ46Vsg9X2g6is5d9Z6kTUjTo8ApTf8HeM5tWvTHwNiKIBBwECLeQ0TIruCAD1Vzref1WEEAlBnfu9wBnG2TJ2bAMGAjQ2MUeJYhzGFLCyNwBybmM1wEKKuMbGqesQHnrYCMAhMs8JoWtGPyksL0gIJRAytkjd07G2BG00pXVCODmoNaBRdEA5vulxlaQmRJzIojxE57odDlJXv2HNMdkGiDEiQ0SUa6OtBYxxtewAosu8mjXo2hRtRE+lusYGQjSVrZxz3r/OT+ri036kB9Zyhuvtd0sTQUx3u9OJ0u4on2w2QcBwZxQEsW1CAAwgMIKE+vmQch2PArKERUxH05iIIKtFSSQgghINWHHymu/fhxwHNdXNdnKyiGHcAagLyCn1+6IYseYp7C6utMkGg8DCkuVRh0xO3LsO+yzIGgL3eHZ/QeD96/VGq1ZdX0Twl32PpzGC3GwkI7CEQY4OtmhC9nVjK7IA1NPDOrkLu30LF7yZDHQzVM39tjWQWJMRSiGCpaVQ0kwiAlByixTTaQms7QYtmO8a10mP/JTGg+FuhMjg9ui1M2n3UOdfH/qFnY1BakR/exNTVEk04Fp5YwcZrGZxJfejJIHC0pOPJksyDkIgQAIbQPjqE4sZ6MYZV7Em27PYKtbj1/yYjQJZJJNjIBZAzPOXLV5+Bf0EAiFswLR1e7Sao1FiQbAAxAigV+XemgDWlurDepjy7vYMQfMzVloD8ugwAQYLYXCk2F9ZaTEQZcC+8sbVkFqHzc0myoL+y2qdvLHLHNv+wUygKCyMnSSDpqvCajcP+hSTgzJBg6Xpp14DRHt2Ymd/YG5/2Q/jEWIfXOyPAOXZ4I0ttFO/foMWDVndyckiHNxNmhsxHD1Ysine7Z+kLDBAOr31qITAqc0y2JEkbCsB6OL/+uoU2DgzCFTV/V8+mwdKUtBbdh4EIJIolVU27776bThnIPWISBDTIO/ZAiNKXbaGWdsHa++0G4Q6bG7uguH4rrORdXgoYUCGQu/juwwALIrtnTc+MCHNtncbDLRX20kU3hniaqxfjUJOFCPYIBJLN6JF3D5oUkG0EUUNLtWfhsDanB0b8V9ffM0rj+1HhOLt5ycyKHR3vo+gG17+/JlkunF3I4Npn7jZ4EIqCSUejU67FEsu3lx3pvel7/PG1SAgGlEqDCYZMDz3zXh/LNpzVxJVrbXFV7BYdybOdq6cgkxvmYf4u+WpH7EjQL2EIA9X72woYeautbdyDxDT114a1t3u8HIf0PDuE43ACjuPMr/5+APZzLEgSuv34etzKZG7g+euAjLN2auLg2SfHlDZDJ+63To6xhJRrphvPUAwevmJExdAmLr1na/L2BQ3n7+d1MaPuOhneYTYt584wZBnd/7I/JTajut/fn5x7qZahOHRuYSs3SeutpmeCbtEQaskFzz7AG6rxgWn4blvyJePDCiBMWDm6G/DV9wdmnC6I7mXWb52+/n1ZCDUFw6F6RmSeIj1wZz/CExpiSnmOP7aTMX8LidMcfWFPZLT5tWnF4D28tmZALy1Ks8L60+sGwGoxJ/3o69Ed2nxiYvCAMfv3MzCj21WQz778iYYQPS07HxhCVA8vnscCwInQ7pxa8kqeeosAX/y21bwI0UnV2MNuP+x9YWpI3dHVy87JddtPUogT2YTZ4MBi979UU2k5GQysUU0KObT1UcTRaVoSjUHFl9qbNQNkgVYGGuNg34/N5BirgfZBvOq81UfOeTkh4i4flllBgE20dlxmmRVEi7paTYOGTgs9ZsFC4bHT39wZEQYjzrbveSCcGjiYguChAocPrYaBNu7QwmT4vZmSBGPJzKoF5oc94VIomrEg6Uk4/5wMXaFSJKIpK1xjgkW9oezgxjlyytG0iNCga4NAMNZ0NtfFcYjRdOH0CFRDCkOVXAPySIneqY4y6mxKErdILlk/7oAWZmiFEtS3PUsgRNQAIQQaTPFBE5ZTggW7v04QBFcxXhuiRlzAEQk5sRcDQZLCND9V6bbaHHoQECrtTYKkxNi7obUDGscMVEA7gZdJ7Uhx0ZYgIbZOAaKRmVurQDIlFogBK0odbAFINsIpxEJEG94swAri0d8YyRiBaBfiP1+SMlDmTZljJVBEGMkUG6DaFsJ5dSDlCPJALLatrYAA4WQU0olFCU0HA5NZYU2RZxDSxNRTqkjyVbbv/+sUVcnVSHUCe4/W8mNTXWlTpBSxFa1Tk5ENQ1R4Nx1HY77b2tkUMwpU5pUEh3LkpyTcYx9GyvnUBBdpwTOIRMNRDsCyiZCoo0FQ8wCjMCQomKLQblLEZKbYTSgVjVGNDXRYK7nLED4kR4z3J5MohjvbFDu7ecPbdbTo4912QhRKrdh7IIgASu3DzA2PbW0OlCyQSS0/fLLYMMCCA0Ho9UporehbhAYhAuc3I4xNvXoHDKuHc+Nu2yF/8X78Z1SL9zLl966R8V7H5oPzk86t8EClSNzHp2eg2Yczq4YY1DZ+PA0iRBe/kAmGPi06eEOpLWDxSYA4xceHYUSUHLKk82LKsk7S6uO0snKgYHRpdVhgXZz8/410Mb0UmNDxACShXG9eXM3R4y0tFUDwiBiN0yLxwby6dZGAzpZ7FPotHQ0wOpewTt3bdIbPPrYC1bkyrgz9iM5kHbvNpI5vFRi4rfL73d+jvm0dS58XsJUl6ngdP7xrgVV4HRp1Y0SFo7d5nMXJ6Ji199YXcpWr6KiqGj6v/p3Tl/Z8egSBhoNds7lT3idZk+d7X//r/JJ9c4LXxNXWPuQ87s7L66+nVTJzH3w6Atm3B+eLJrqfrCXInnl8ZsWKAxPH9QZSNt3nxb8tDNPDqwywPSvMkkG4tIVgdPs5SjAq1uDkrR9k4Tjzh2cayOqGneXBxjAerAl0zu19Wx7pQV8eI4ahdu7jWVopzemYG2efW426oh9nbu1NXBKr70wFY/0xsuXY45Khw9KYOX/8TkjTDf62Jo4l54Cga9/zvshU3nnhT1HLIr14o/4pOAqKWzcudPx0DbfMcdXs1N4cEUFuz5zJb8yiac/IJ9x9kOyFkdvfF8uVfm9T/xRr3kfPhdVmrs8eOyLk7sw2z7fn8PWpT0gTb4V34yhANrDO6sjQfPUxVdF9ujL37kRhAADqH/34gwgeeO1S1GkyUvryNq5sVqX5PWr1y3C6a3VmLKpbkjvzye/s4S8dXRE1VjPjs8PZfJjP89cyzDZvXtA0YOjGxsxMnzum3J12seJB1/4hSjpS38+aj/is3nzqZgivjECYZi8gt8yQTz32T/xjvSQxM/60yKBe6l98OmnjUApGnP583+WVGbjHPZuXZIrqCRWUjj/8m6KXXxw2jUUN848Om1aNZ//W94eKLYf/ms8SlUlb01dTZ4LbHz4z96Ik52Tp27Pkq0eYuPJczWuDz75J8wU7UF7+J7vvQ8cX32qC3jpp3z8A4MBATFP3nlZBswLl4467OObLyPFnceu4AJXF5sa8oNL507bRmV2BARKP+JMCjJofOmFQ1cJuXnqiQY5n/nvbgDhV/uArCQD6LVPRo/Z/Qmfs7mSUKcb34jvg9Bv9MzTy4/wCG42fcvdRqJompenA7PyDG898xDlxwbRMr2dxz8fybUo9/bLZ0+SS4pxkO+cMkczR7N5EzvFTKkcz512Xex+4Mt3F0X0rXPVklKdxUMq6p13IJzvrjRUz3cObZi9/Fw/G2Ldnf4Ay2ovh1kNp5eu7IiKHjbDswgU6/rcwMR8st1EJ6dLe5TONhuDUv3zzce1icqWgOnXYWQMsi8dRSp64ObqIsXR1ikx5V8x67uR4tLqUk2kf/dtmyMgDE/fcW6cnR7bGlx7hAfITd8Q645IMcZ+trzbjcekh8LdoCamKnSDJqauh7MnfVsV3I1CRNXmUf1GikxxwaRW04xTmAwNrqexSoKUOx7qemkJs7zWDftWJaUx93i8ObCiAI1z3F8A8qwZEDVeakKVXA+bSGkahwhyzSxi6pRKnALl73rWriJEYTweKCYDZBn1InvoZCBPhy0pkutJWTfsBrSJYXfQFbxRL02iqdMCj/CaliGmKMrbNgiRR6Nw/xpJ1VQoGmILpqJadUuiVEA3GRpXSCvHETFnlbhg1A+AUpTK6MaxMwq7Aei8NK5isA2qpLmF+mP8496woLjLXFPtVwWms35oKcb89gXAQzEBplPqMoGdxiGBjGLOozYrtLIBuowAYaugr/EkoR4ChMGkgCIlubakMpnRpinmsQxpNksyyHGaySmO9s8zjpAYr7UZ0alip7p7lFo8xIJEpKqI4iHfj2lOD7UwRYtilKo8LIV5iIXp6bX9gii3mKMpTbaobPFhUMxVgMECkC1TKuZsRFHtEiyhhwIhG1fAQughEEj0tAqOuJpLDOplyg3GCM3laV0r8xxUVtTCPsjGYFRFBfey0gJCLhOolwuopKeIBWOpTPOnMhF7lVqACqJomXIbwFhCBfcQoGIpTXdyiSlVc3yzP0gQc14aCAizpq8SFdDo9FKnFGaz3RK14aCOQzw+TQVbuEqiXf8ls6Q2NZ3HS11htPVoGysYDO7Uxts9emq0CophcnbiKh7Mxr9monRDY9fqIW9uxoJoJ79MtBxTPHOlXxPTZLvMzWSSgXRjp+sAx+HFuyM3g3opFfqTVsMkXOdug/ncv3aaUspq2stXRwZkpBIDxqlOp4DYbGZKKG0MolxB7p/MRikodmE8TYr01HgwBkkhXT0fg8fDyeUAqK3Z2KhiIs2rDKgIiuMHUxdwSZo8f3vWLoDiaG8DIC6uU1177zW/cbLzcHvXgOHX/c5ZUTLd6o+5xrz27z7Rpag2pTO/yngNvPPkmdoVyhWl7YO+5jBeHcvSzbNnKyWnvZ1cEHqw2ppyD+LL5yma9uZzVmo3XrgzsKHfQ/u/fBaDWWoefXdCgK++fNKEDh1OC93JxVYGtYeXmE+LdHQYk7X7QZxtBCB6G0BmazUDDK8OHcn5wTRQ2Zsr/dZafrYd7W3YySXCp3vZwqSDu1f7Tk7XZxhsdrfvyNEHz16iKE5L58YlKpF3776zncTkrj/+3j8sY4Xz61IVxyu/x+xByF5c78sA3/n5Zc86NXFn9Xt18xGYvfRJQRl78LHvOAJ0+syXdlQ2gEnHmyuuIgarO1OTdf6L7qYquR0fnu4ULB79uWlblcXp7BV89HEyQHv+W5Kch4dfm2cetDHNTk7K+JDcXp8kZnuv/dhxBOzFD+BiaDr7ziENxMXbDYCawa15Yc2DM6sBtPtJzw2ZT2dzeul3ROHkYhMiPlpNuBKbx81u0KuSm/HRDlH0DKsPphagzVfwbWlTF3zpXgeBO9cekiLXf6kvuFsUDR69M+0ngFSIiR/8s84PEkSf+02PasTK3aeSq6ThC7/t5+GBV85fbgREfvPzZ9PT+UNz6Xeb7xfTPDitfNJfYF7XZNTwm/xNiAlGn3k1qoJIJeFrsPLcxbp1LxhcuLQBDq//5Jeo6jbe+tg6JhCHjx2NAz1D8xMGFCMHH8C/czO9KuPpF3+f0yG059cxyDq+efHeWupv/OhvwKeaNVS/gp/1A2c14da5aQ1eOftUqA346AxWmXspiktXjlAcXPxP/OA3AGuFuFzQNZZBC3rh9FyU0/abF8fA6h1RPV596vKGtM/ax/zaI2EMMrzh58udBzkad5u/5UecpNaf++8e0Gk2fpz5j2tyeOD1ARVEenDlkFIV0N1vxSfNchOl0eDWEVizm3cnY1eAO1/8nk5N25y/SPnxEw2P6/6X/FYXzHzEzTfvOCTnyAdCUWe+Hpq5AkKFmLev7yKqxkuPaRpT+0mf9HqVyEBM6dKtmtLT6dG56DLn+Kdhiij233YYlDV+X95xmKR4saV8eP7uh0buDr/0nV8ZZFJ4/ic/rpTC0lbKQn5uexYEalYfZV7lvQcPBkPp7Ee8+btH4AILJWYNVKetx5IFV2/eHSVY7ZijfvW/VFbqyALpNac1VT/t9NENgJivftFn3a5dv/1U22P84+f8fs7x2W9iWUWPXHC3NEolpQ4+uIhBTTdY6gDCSWpaQC7L+dxpZ0btcR8Z5NlKMrwqebCUCnI1NJlcbTOK7c7BiQEOzzWAsEpMMSZdVdNKVZgejoeKcXh5pcwInMcpvuvTSurp9GAn9ag3x4miSbMDMdk92jkXlJ2bxqlEk/4MYv6a7K3BMrHrX5x1bZA7JNROVlIyOI2mPVQisIwiqx01+k751TYTpcJUVDuZDvYonuB+VBirWty/9ium7TQLybEeqcwCnB/kKFDbn1wVw8k0SZZBzfb0S92uObPdUPCa1M8Y0si8uFwlDjZPmlzbZtAJR+FmPJPtlFVoutHI2l9wS2uKMewmmdwlgChVEMZx5laZFIZBErD8Jcs2cfnZ6EK5wH1MaYoJSCmNQop8SH5q64JrtZBS0Phf9YNKWKpTdBnuBl2J3A5PUKJ/eJgMzfJ1UzpsgkBh9HP+jZCAdnMSBxEggmNqQpJJySq53w0xxLYOHZ1IrkdE8+qTQDFGk0BORErDRiIh+pMcLSuVuZC1EJs29LtMJNWSsNQhUG0RAY1ut0I5txFZYIXxT9omTadgowIHNK3VRbtp2VcFMrMUU2MIbT8kDdDAShZL46EBLzEJ8MogOZZBi6BRV8gbdZsMuB0GAzlPcwPErp2sIyAkQO0kylWC90apBmLM28c4WXJIqHvLTk0xpd2hcIgxvIkISjajFpXFldYl4BYQ/ZmpE2HtkPLctEB0ztf2Ad3/HoFYB2m61CCnlX60AdoOAXnnwSQk0Kg+bmoiisikN3yaQkHUG8E4NxMXTBzujoe4W8oYS5ILuD9RUG4Pt3KTDXKqQfbJdtsCdayTQCGNl6KUmyZgAdgoQD2m+PWlepAgThaZo5NBQOxvTxIR7S054+5wJ1HU7GQI+wtUl0EYxPh0KSOgWTw4QO5GN7a6Vo65Gz//geSADn/qqoBPPJkFASqh79UvPY0t5MHs+Zc3k2XZQqOf9P+/VLa5stLimPrbw9ZgZSkoxpI0bG4PcQnCQH17c7eVNzZGP2qtxJINMssLABIQk3VnlHE62ZwFAGMM8GmHbzyJCRhsvLQ7TDkigPS6nZryw6WlpGY0vDnL0QC317sIGm9hZHqn9c1dk/Tg3/y9UyOwLHBqX385YojYAuLomUe7KPe3z7BEqfBJ1ONLNVKzvkmqVnXzYCWFRuPVMeC8sbdT0kyu9gXIrlJ5cLgqA+jlTwLD9MJjpEyIGt992yDCjWdCZ+gfL1JwWfajj55zFsGTJ16eJFlWik76tR57wYA1vH3QJBNODnZjDVgGi56zu0NKBWAxPDigaRXPHCWDqKqF/QJgbC9tbEwzhO3brUxvM77xxlkQxG788nbTJlRQO76RcMnSnamldvPgxCkC3l6f1DbpCqaiFTa3h8kxXfnNLjW1SCZGDOHl9+ekA8P9BYOn9aNPHoYcmv2HduW+CuHpuUeFaI63mWdr/ebVNqHxpRonDy7cGAQBeXa5oWiqWmAQYnzhxlJJ887/pxDtxqd/AxJSaLXyrWkUrU/8KTKEk8u3I4BK3PGOn3gr1KZrd38xviUHLTJKkcgXfvENiqm9e34I+KnLu3UGCDbqlVc+aaUMDKCD9efjOOLVFz5OVBYLrGFYM4A5vHGpNvDEzSGVvfOlPzu2hq5d/5xXkGNMAhUeE6U6unKo2PVPrp5FAO3izYsjp3DuHGBhBCi2F89vCg/e+A15YRCjARuh2Ud8xdksCa0BpN2dn/iFS1H45DdZAKjDKoi6F24Momg3GzQ/aPP5q0FdrFdTipAeu5Io6vg7hn3WQIoVqnr67tVRye7PupEANt6HHzJoElb+z37Eza5BfzB2BeTF8+tBBpckJu/5mzy5axjE3V+cb87EhoisED/vJz7pAu3N17cGn3++P+gXSBj3SM1ig8uKVnv+qZCI4wfnVquY6gbI4ycvyWL74uVQLY7fs9IMgdx80Sd/UjeiaJwGq72uHG1lQr34/O3WhXD7qV3JvjJFprcJz99tUKwf+ykXhJFlsNR8Cz7n2wMGuaDhhY//qJ3o7Lf+13VHdxdEOjzsWjHuN8y3fbxikvO4i4B3Lrkk7X7Bsngo8+FRX4DaS9ku7D3T9Tu72+8WnxgHuNwmg/q3+4mqyTd+5i8wERHT7sWnNscREMmJjRe2KA3HfUDMbrdGYIyEymhaJ1wBdHYzSaTpkayCEYBRr6KUx1tdgDS73VRj/7QLLXbd727OTCxghTToNT2qg/DJLAwp3byKgY0BpnKc3DYE3bqx1VfG+VXZT2C4+1x/FIGognN35s7Upt0db8u9iuLUpbo19z4kmjeaSJDd5QygQcKF8Pbwv4TlNWue1LlOgEW/X0PUIKW2vk+89sr8SYbZNjAbPq01aKJdSV36L3e1zKTzxCkasJKQpwMXgrthABzabpgtDIhEeVRCqEQGjJuhhJXGiTIQnosYjmKXIyk2KcoVklMedh1w/8VhM1Q0UgTjQI9QjwIphgAg7L76EkRRXSG6L5OmS1FAyPcFxBT6MQYw5a7jYUoxN2qwAHfIgFT8QE5d5DrzLruVKEoA9tsFXPPj9JTnBZJEaU4zgDCQvMb99HatNDLEEDOgNIyVgB+LEHKaNDLlEcZ1SgWyZkHYDha2KHUPAWKuDgFSh5i73AvQwM4456alshb2k0H8uNCFoTDChcqxzsa5iRRlAwIzV8U2gUI8JVNuwGqyd6ncDTKdBWNSpF9RDAvx0MrYKBnAr762kKgoFu6ZirJxskVlL18vOEcyXBMSgHL3rACCcMElQgMPAJGaQA/L1IlYSDQZUjQYg0tMReGCUS8UIclYLkiAC3NUopha4UromumpTkEyc7VqQCi4xCWRnq4ARASp6bwPa4AoulU2RiUKsRZCOUQifZrgWPzYFpWNBMjLC7isXEoGv+5DzzC5yrXw9ICKuQvBseb+WiWz1hkYzGIK4n7CLvSWsIBOTaQYyQGwYte1PYra7QTsL6DaSYCNQGBQBdmhANQIFyyi2jbh5cdJKWWEM81cHMkReTYABFbZ8vW1+yVyaMFAwqrkHK0oKwIGk2X3UiWDYsfmILzzHvtrlCbqkI1lG4RxQx2koMo59bJCShS/2h72XUndzjQxr3mjHoCfvn1xWMkaTHdc0g2mmZzauM01Kgp2fs6CUNOfBGTm7ulqNmDFyaRBXTNZHA0NKKx29DJpe5PiWuDWHSQzzx6025MgQB4MdowKgCbbBzNYw+QHDxQ1aIcrc2Fz2EQUjwYI09vN8NfNgJtB12KKprI1WZSJebAjZOQ8XbVAKkFziMSLm9tc2weX4b3HckDd5rYNoNf85v0cc0iP3ZuJfuMT93Lxw93NRtU2Dnc0H/Lg3KAGbd9+27BzhVjn0z2KyqMHnVPSbL2pqwCj73UqiMPJcPlF5rPe2KqjUDvsb05Iqe0/1SZA8uEDxx7g2cpJwd3ozKOjGBNgNDdoV04aStPGg2T3QGdfwWLGpDh4z2OCfn82mUtzcdhPOO0cKYoq79w8BpFm9WCYQsmc+5uLEfJgK2FAg9Vn3CnRY+7h1/nnHestVHS+8MJ4AGH3ZJdi+rLNlZmEHvv7726rHx65W/iY4fCpyahKmqULl+bFDA5fCDl26Sc/dWAq1w8+d9+F4dalO+0wanKMVSkvXVgKpjs4jq9KrOZoQOMzpwgg3L7YpHbGev/5gQANrtRUHc6ONwvaPf281x62LSIlPDe1efOpoQzy4MLhhodlVvMBfNFJNhD3vh5vzbjzS/25HPfPBmB6ZwdZFbT5fFzJCXJ8sAKgOSmcXFxJ1O3hXkDG8oN3H2ZMKnMVgdT/dvm2XFXI0bFE7t744VtBGn63/NYHJaHZvt2k/mj82Z8y0byHg3ng4TakYgdmZ8+2k1jBee/Cg9rzIHfPXMht8u5X/OQVKoq4cecexahzz2xFpbR9EVE5XbiwA11aPxsSrgQIOPfCaaJ08bkD5PT8xe0u4Dzb2avrEHvIz99dFEA9/fIffWoBZl5DuP36TUp3XjiHa5WgyUd87Nm+BLrw2Z+5FMn9m62Tq+jg7kUHMzg3wlR0mj1xXjQgHhxLFvP4/PnGhOb0XMSA05VvxGPBoLK5OrVv+wvwUqZNVglh5yd++aUIo7/3Ey0GmD13Nsht/Y3+/we06JEy7exL/I87FLtmcvts6FRBbXrhQRJojSjAZVC/cCZPSO3HfkajCu40mlKetrZOkdLBbnSuxOGVU4GOVwLlUg8Bnl54kF2I6y9PILebT2wnRw2ajZGS6GlOXt4GUBh9/PsycmKOwj1ie3y5kQsbl85ZHaVOw0/6/HWBzOlHfXgEN4vRlNoJoHnqqmtcnw4oGmICmJ2/nQh27QczzHzq4PkDoN6bitJ04zPfmyZAAjwPdfO2b8Nt2aZcrj/vM89NLJ/cPTCA2ot3GxG7P/JTLjTuQVKOp6664AGapp8gorIQDsdUlhFIMafMyEkH2yG5FwzzSCVquyO1KSq2iOqDPO40jLGxk7m2T51BqN9PgHKcpoIdmghGu7FNWcPcDGQJXIDQTCQg59UuW71sQ05lRlEnOSaAEJemcH25hPRd8v2HuxkphfHGUooym20qI2aM3J9km9ypBOQgWXg3JEBh1MSE56Ebbrc1uU0ZWWAtnR62gMFyBYfc2bg7WDnokJKEATQ9jVMxI6+AwQqTIMV8dnIQUw/juPO3N7n42Y0Yxh66YOqYSpYXSowikpw0yMAkNjMzr06uEYCZa8oWUoqAuH8tNUFdizZqivVUAE7xJIAh7oIiiJSNEbikTTbQaulTr4mKyyzEaFIBnLNmwwCIrrNZVtnyfjuJGJTqrsuA0tOPq+CUGzLQH0pOFqWyalqSQttEQcKkhJmzaEwb3SVICCDx9rpNkNwfdVSU3vR4Er52bzsCBKwEMoOuNtTNZmds5FmIpFFoD2Ki78/Kovg9kg2h6QdRjLJM8nWIAhGXpgHw7vpKgtHh1ojqoYekbbKY15TAaGU3RXBqNre2lmakjRoL2mE/ClLQUk1RD7Al2wCinbU2QENpCrPvHlN1YZ/TQaJUkHIcpCyctbm5LpYp/3HLnzZOQRBpRjUJ8IINRL/l4wYGvDtrINLTxNse0Hq0umeRRJKLc4IEcgxBsybZAHpdrgVNvwlWBdc/NGXgng6TIToymSSiyGMEYTzNAis0TT8SW2lOP3uwSQHcbexsEPHs9gwjMCSAewuWAU33NsK4SdtPPadojW7dmqpKkqWC5M1FltfmpxhDs76SLbVWvPTGWujCFODpD87xiQCTH6wCYmO0kzs7ptqtRA7ri0Oq2mFle5JwQaD8odlZ3aFqeLA1RhC88ubF3byGSvy6w1MlbBE7Y4Qo3/8d//0LdqazxMrkIJrKB+2xnBl/bV6YrgwUgQhiztERpNSG2eaBwQDGoIOD4IjdQ2l6roOowYOBupjqGNYX22QiNRZxvLMqI4/6x5uNcius3M1wkSJYTMcPRk4Mrx609BQCrREF2KeHO4PWmr35+SCF+rWvHcUqYn+Nott08lMXvtrzqjN/SesHJ20Ois7tY/0o9FttILh2cn6YDB45XwGcTk9/i8cjRk4CWwd320oQf/n8yIBVMDjm8d5Pel0Vzp0TRm0T3/w/CF6zS+LS0h7JAClSPS38/S4tYal/dreh+ubNGUhbT77QdQRhjOQ5JcCGVC9eJGJAmPsvwuz8psD0mm7sjZC8dXioCKHu395uESAAPbhjC6xwdtGkRIyicO6euZQ7aXj2+d1epRalZunWjfEsafaf+IomqZ3+7NfvBFXAay4bdovfPr6n+VM6eOJsTK2S4xu/z/SkQ/+ALQAdXL46TAYGN05xIjx46w9vmwRggNQeX704h/4/+HIQPRWH0/zYv3qgCunoyR0D1Gd/wrdIijGWCF06SkGFuWv6dbjUJNBzl9u5vIL1BqcHr//Mrg4GMIg5G0CQ8soH8REGkETp+adOJFOxu/PkFMfuxoUHmiRiN7z8RHSh6HTmwiEGtc3tp4bEbApo10evHQSRzt5cnwMhl0hbLzzoe8DNX4wvCuD0E7/POFaSVRLrcHtm8RB68ez60J2swb/+fXi0CfBxv7MTE9z/Tjl7MQjU59xIGM7d2mo6gQW2aa8+P5vLxcsT3IM02Nx68FiyeunoymkQsHHzZ33WbpZUwHpwWAeKUkSVWD13S7KP1y8HuYI5OHsT0u6Fb8SX1k1O8we4YC5eFDnQ084HT92uo3opcOnOVkz4wZXVZgAwOXu2T7kgnf7aP0AUw92nGoyFeqgwQtNBF1EczqIMCGzsaISEnKfvehwxO9kdJtPtHHZiPjVY/h5pbUAVXI32p67PYiKmabN0avA/bCBgrdltBGApJ2PqpS4mAwjAsT9hrtttNj2t3B9Pa8oNdKNxMuA0OTk4yZhyt42NKDWgChvTIEx/FihVmcJmm0yYHm5hUV0l7iUMuJ31JQMuAE1/KCprPBCk/c/d6UIGRa1sOhlsZHL+SR3ITnFzaIywXDzVGXBuZkSwHckikwmOEaywNN5/VZzDD/yyoaVuPBhT1ZZdSMv/S9PTKtMc8tsmMyDmzeGgdkaJotq+KSqLBOBTBoCTIyAUh20yrhJnoB4Q1ey4hwBGmaIIze4sm17R9JQQVc14EIV1QrkBA6GJlqlHSyj2ciEUlHohw/5C3p0RAQskw6ZoAdsq8XRKgrWUkQFSv0+AmDPFwdsXJAvCLFBUInXDKoYkSBlIg0QdDe1hWD+NDBbD6l7EyOOL3z51bsLH/dve9bnEFCezplLoBt2gwHV7UyEk192gZNjESiGfrExaAU3fqXaid3TEBckY0S3WMZhBG8ejRCa1UVGoCm2gpwFCkoC2jQFEWqoLkGIT2qgePYXDLBIV6zxIJfAJX0irQTeOCKhHAow824XEpN4EYYNAuEs7hXbW5oLAgg95fvB0aymqlaJj47YGZrQR8jS7EBleVaQddxuJUtVLmxu2TxYFxPQsEQnFUQ2ypovJ2Di2ca0qiPoMp6tjCRNuzJ7bMN3dcGUxJLBX/jm/ZFKO7Y9547nkFPzE88NKioPVwxK0u71p8HRvozBcXKFym57fjQCK5vH/INVlAQYMaPN4aMDuHny/NQQx8dDKMsWwud4Aees0uSAQiHkMi9sY16dbZe5/h0yilfLWEoBOjzpj8ObiEGCyvYLpmVDc2BsJeNNn/OoLBVPU0zr62tyo28T+42we87oIihTr1dNswO3lJ1aE0+FWXRCv/uGrCOv8RwdKXUL34BAnxzvXphiCDu4dFE5L58ZI6V77aZsfwAh7WF84Gb/F8CF5+dvlK77/Etatr8MGqP+BPBeSezlHtlZrJ5ZfmXzw635FGhCnN0bIGt7drKbhK1gRMsAyD2ny4uS460y/7g7/t5GH9fKvmKszqR2Pt3YsHkLT3l4Mydlbd1Rw+o75kYYUw9aphiKfnuuW18D17vN9MP3LbbZ6GGL9aAZ4VY4/Y1gAI9Czv8qtc+MwcJQWLyLTe+nO2AKnyVN3t6HuH27sFOBzd3YOZyg89/IsggwJfO1XGt3YQSHF8+fPzBPK40vzu6lgGp97oW6Rr6fJ1W9G2OfZwelH1UqG+u434f3Ove+Wr0K+9LM/b2B3k1+Mz1lMVPT+j71waWxYsD7jL3MOusY+feZcFEyOX95VFTh7F1F+r5pwLxnM8XMnXRIx7hxdmBoQ+OHx0efPhxQzZ25NeUjl44sXhYLeeDQq3E/bTx2jNj64cCjw6pXD8f/yVQdg8fgmwOTuzX5yDyAt3blV2L58NRSEsD3Yv/MN+fJhK9Zyc3cXq8KNS1sArvvfnG/GOsnhxpk9AXL+p/932xDT7NvwLXlpDMtrYPbZ99JehxGP/9ff+guHPTbD2hNPUDD7ymOHsgnT5/+M/IRN0V76IV98IWBiuPvJ78da3/nGz/76JDsPf1G+KYvJvcSnTa+ckQXJ63/prOQWD279u+4Bu+dfjnIFj3bPGxe8sF+t6IIoRi2+tBtm0LX1O+7UyaK6HwIrPHc5SCG88YXaquJKAqz4Cs5OINfvxYMlC9b4hzx/WVJ8cFonQf3ojfG+gW798t2A2Xz+Yl+9hMKVC1vCmj1xHgEIbHjD//9T3pthjijMbrfIPeTVFx5YQNr9rM+5nOjSucc2AJxe/bWfM13dafKDf8Jtqi5/blodRIg8/l8/FSLI+asXTmnjVFHAeGt4dyZmd3TmUpJdc7z4y2W2ZHPpwsBidvasqNowmJ4CaP/NX3aQDHHnU9+egOH6sLaq1KEfxcNz86S/FE2Xw2A0ordV8lCKuDtrE2HQDaY8xO3JJAmP2BJAYrg7Sw52LQnC9Cg5YTO7jQysnGQAFyzC+DQXtD2hsj80p3fGg04ozQIWpQJ3WyMMuL16N8j9UXeJonjddKNuhLafb/uwZlks4NokgLi9f+0gHXr4SxTnk0nRlHIXAeoRs12l2HRLO1EQ8qQdtmTn02kLjrPGVRRm9bhDwEIcpqEkpp8WENihpaKVlHiY2nE3DCBJYZQrgNH8xQTWLNmR3MZx/ZDRZGgYZ8r70RGRkgDGyRaIFvUN0PQppgJBXWADRD/iSoPIjrocZdxUAOM06Ap0k12ITcqpNgLEaNo2qT3RsDNVO2KJ8m7I6yRXIbUFEyirkEdxNkFuu1hTmvq79AUaC+hmM2IFi+HIkvG917Xqx/Sh54etDGonSzFExV4C0MNAADHSRhEIdY0FBqEIBs2LZQsxGs4IJkxHPORhCMadeqTYjwlQScxvWcgISG0AaCNCIAxE5+hOgEKDCy5pGBxGbKyBnQBkQNaoQyBo236ESBi0WeDUxZgzr37nTAGwBYaGUtHsC4maGVbhhAwIIySwsQqWjCwMYMmqQERRlMoRec37a5ie6oXFw9H0lgEhEEVhSj0foqcFwrL1kBVl6AXCVI3JMsgSRgZjMICxlU2pTFEYEAokzFwNGAGWBcKQEIAAGRaQBRZmHiOIkERRHC1cYgFxICUVlKmqiIUNEomqCasteVUSKZAUsQCE5CoY+yGSlctMMbUpNAknp2SKSaD5iHJMYMXcBZBa4x4dKcyHIQmMeyhmo16B7IiEjADkJIom8pA6SIEMBpWkFHNyEL0lQA4xEUSpBe4MIBAIUIxlVZAguA1xb1VFkBluNo2FKU/1xelji1L/3Oq0EtCcTJxQeOEFq4JCGycrur4PSuMlVK+1H5xNQHQb00TV1IbFmR4aPN7rSspTo6tPNJ2VNpYAkbeWIM5L119vKU6PAOvu1WEAIvV4TPA8aLS0ZDAruz3y6NSq0J799pm5UA/GEngwOrWEHNr1dr5kgM3NMFRnBC7krTt5lJl504CApaUukeLd436I4AKIez9tXPB0tFEWt3cBa+0snSHk7enF9c0iSKTh3SZHektn85ldyefGcS6+ejsP7MGtWzmqlzV4/D+3yStPQuK0fhAbid96waB0Y6lVFef1pxZ5aJ0PpwNXCYOT2+fbRtZ0B6A73Uhmfp1+hXzHsyYYHO6kSM1Tz+1mQ1K+MwB5bubcVjCRsw1GWOM7OVaZ3HwFZIN2uwvJiMGdZARhsL47keen6NxcHNZtg+gZL/1u81udDNkYXqb8a7C6k02MV8/fVm0qri3tFLRzwxChnp2cBKC73p4dG2b5o+YX2/sjblIM++rdYaaqht2nJ9StPpbm0l697b44fMf/94eLipGPvHnAAiBOrxwSnBd/6cRskY/ObbhK6C7/4nwA8aFBh0d7QRVcz77oNdvZcenSYSHvHB5pfpSG/+ADgMHO4Van2eT8Fy0mANeXumzLc+Jzf8DRGBRvbwIWT//QK0fLC/TU9ms+kHWDNTg910VgdOkcRBArx+umopfX5pD6/4uvSDbuofCO38NsDTqa7YsWILrT1QdgX/wRN1OycFmcninh8MGeEI7DlYsT4fRr/TlrUyCln+hW/SQF8eblmwedAAmBwumn/01A9xae2ZjL+sWbcaBh/DV+jVFbJbe/+XdKn2SAc6+tPWjSysU338vW6YUXIlUj35YLSmr1UKQL70mmYvLmL8on91OQr+xhiDfefWjyPDiny5ttYfTohRRJ9ff95IudQXH1QgYzZ8Wf6zx6IUQPVi62lkALZ/Z+nvlpbXCP8BfkF2GWAcejSx0kTy+9dtQGvLS4/dQJwipjgYoCh4sfe3dzOrJ6EF/7B+bKMEnbV0Oi6BfekQztR/9iPJ8mmASZ4s4Ig1bfeAqgfnv+eePMT/1dgw7Qtbr9Jq8ZiuL0QdzuYixgAc3ON+CxU8e3dZvRqZJm53dXWth7H353WbIqwJqjBViHZ7ai8MZOyqBmttJW8otf8MRJi5h/ubu0t0TVJvU/6QM4jqOonQyy9i6dguchNjFNXEiPbXWdtf3yR1z+7RAhdUtb2cxr98LqW16VNAwrjglAoxd+eIvpefKaN293Brw6ULI9vnMupg5itztyMr1tVyhq982zrmmS5RLFd3/5o8Po+qClPD+40ZnB5vMfcTZ1MRGRAXmnA0gPzg0MeDq8e9wnhXT53qQaQ67O71Ich/UUAYwMitOjpQA1/ev7VHZmuz8gNqs7S1RW+6YXQ6LYjQ+ZmDp3MnF5IbhS/D9t9h0o6t6cXABpsBML+7AAHm3+skwyrTytbSDleUrD7H5IgOpTN4oeHgwFMIyDhObldan+SgWlEBOlGg2QZBUUV1ZmAhRV50CKWm3kGlxvm4dWs5kcbasEn17BGYbukXI3lSfjzZV1dRhR6jTNJV2aClDbdxOdnbaaSRXwJN9piqM+3TBAIqQcsemoM7rXvvNDTyqJqT8YNVFx010fqXvgWIkmRLzPmmLu7vNpliQDotwsr8VIHuY2YIi8gbdFXCWmstQluoLBQOjCbiNI3YCSU+ZXoxifvm7jV7urXxlqbfZlwIFc40IsJEXswiB3OGcaVKI6378mieG9euFpfY80E0VHY0AKjKLqbojv650bo6EhyfMiD5UNOAoSSONm1IFjLw86QYrDWUiNACE5WjkncMxLFE3abFHDQC3OEGltFUU9Yz4dGKAdnmyCPzR1PVJJGowzRt7djQifrGyoGteBBWJbdzuve9rX7pnSXvJsNyR4sV5KxsDC//hveTtGSGWDndoliPJrFPcXZALG9XSE5eFsnhD+bpk1dr6mBE6hvjS2ACEjYLcfAY0PUysgDIctQNPMogrAmkF5L1nP4shcm36DjF7jBzuneZhYHad5IdXjhCCrmU0sjPefBURVGehGNQkrx2YySbI12uiAHFZcgHon92sir5gvDKaY7lY3uoLz7P24KZTe8mk/Hgus0dFhsBguToJMPDmZUN2iKEb1xs6LC/vMCb5rVlZM7AZjIZDiT33iA2jGRiVxfNjhEkAFlwCmmFenow5/5PDN84V8vhnWKTpGpNi98OTYFGWKaXN9VhhsLaUCk/bLrmcT+2cbygUQufEbAyQbo0qzi8lAy9GDd4+aUN8ZyJoHp8Gd00Y417vh6gxg4QeBAVQmA7ge3MhGcRT7u1eDTDqaDgTtya+0YEB0G6uD2OXZr3ESBC6i0tGD8TAh6u3XvD8TEV/3KKsYxOneTjMehIPN46Eh7D7fdq4kl9BNTm/ssM/cHZp/8JtF3Y4udBGD27MfyJnNGlJJqJ8ZRMqFMKhkDTAInz7WNdr/7T7rlw2aFzYnd2WMAO2OPv7JLRMhU3ToX14BiDcejILBuXn5QwIm3NwMbcwFcsxp91J3VBdiofLu8eYsZejirStfHju1L1xiftvVFw5TM6KdbZy9HQ3sJ+YqQCn+qz/13FDJw853D4ZAXr0z2pWmv+5f5omJ4mB6Y+x2WN+5xe0dEFbhpKMze6J48VvwSdsodjfe3VmATx87iiGpf/4mEcJLt3fNvEZ+5v/31JoH6eq3y20I4fSZDGD01C/KaT+BSkZbdzrm3QbcPbi0Wnst/IzfxsyvODh/MWJhwOOlr8P3uRJtUEnqVl6+OwRG5x4cZoqzp16ZfaB96vIQuQRF541ntjJCZq4rr79tY7rpo+++NMmpuXEGzQs7n/egU8QpXn5qkgxinp++cOZcm1Cb26eeiimiSxcGY+h/x5yNqDB+7FyGun9ym4uimE7nHhsHwPXKN+GThpLSpccEIA/ei61xdGpfOo8ivvx8VME91KNJZ/b2xHzq6vMr4HhuR4oA6fbn1M6QSobnDlVN4F6Ak0eXLp22uPmRmyHNj3Vw9W5IgAAi78NPORomQVShG6wv3twUXjp3Y6NVYbL+tAqvP4tFURDa8eDWuXtrIFzNtM/fTOpDGrzxmc+cJcXphudp9euxM1JfjHfv3j6RmUeVyBu/m3w/Ree27t99OeRAvnClztC+/DOWKcbxlTODqHrl1oLnAriIiqOjFIVJJ8frHW4HS10uAD/0t0gKaXgyDEBsdvsFpR62S2r/HXeyNR9hdxiMqDvKPbxaZ4NKrDwHQD2EoiJxfIpQPRm+6RqeD2jj7tAIJER3uDWICZALxrNdgP74KANGYRYBQn83plhClEi5nr4uIiNcBZrZLISBNPSVnUttMn61mN/pkZSEHPvDGQ+hn/1qn+8FlrsQZk1sZfLeYAg5fMixEewv/KSf1kXatN24Q0WUUpJAxmHWB6wNlXXLKd5bsGOKhWHtCJiKBkPmep3mx1YAHFKZ3KahMOXZ4iHPigkS8bqZZweIBiwMeTwAAXh/gejRLGARu+QEAidK0zBSbiDZr/tBXGMe1Q5TdIZA4mM+ONpf8Ocyz0pvuK5MjElDW/OHnlVOsl99ndBEwDllIN573BSvubu3Bs7rb+5SSNcyA4rdrE2G4FzipHT/mi1JQ4DYTxRdodz2mPm11AdROQ7BqATxEMqFPHCE/fA4Zt772WBRGkYdHRjQgjApOEWok0kUTc8G4YJsEfNbltcM1lyQIxhQ2704QMtrab7cPWuMcBryUOd0b40FRk0LkLvIPixcdxlayBbmYhTFc7INTS16Oibhuh6SKCqt8dNfdRhsBgxgl1R0Dwb9ZM1HMtGAcC8w4DLPxQgwJEJbFwh+1wILomhkrDL1yLMGwGDA8e0LgGB/gWLcCDMg5Nyjp1IFwDDpXiegCy6TwfQsuBYZnsWap5juLVCMw0FJyGheJNCCaep24e22cCeugakoAFFMqw4Duwv9XhCB4FiHKLjn67DcEcZKncGABSozckSgLk4o9ZuuV0N5LByDqSoz73ra18JQoDpoCREGzNYMDlEYYsqdSxyCBXI9qFNrBDbK4RMdMLAgGXcxjdusmPuzepjQq3s8O9Op7FSwILWp3XUmtSNZBpwGjr2AtPb93Q5TIiWjeRDIlCrlpssEdnPcL2jtPlw3KSMUgyFaTv47TpuOmJqYeMTce/UoQ7N7UqXYzq5euy9gAcBQv/ZcEuWFygZI/eGQBJys9Ieoim48OBJdvz/ZdYWHdGF2VbIVwujJGwqdhv0hFsOmP4kCyHlrZNDkuG0Hjs2ofvIBKVFun31illxAQGoPVy8stcJ3j2cB+3oP0qVnuoAKgCyeu6tgwukpppgPN7oqZv/sb/76Ye7apV/lxXvX5sO6dr8gBhsbrQSbT5zExwuwAGg6TofAR75t3WAGw8GFO3XI+GDCI+fd6aEMWj9AZVbJ5sl3OSnRU/belcfUV5k8BxXC8ttWsKzbTxwHKsdLrz2FUIfbBwk/HHSyuJslD/ob/7df4Ay+RkQ4O1nYB20ufqdJrLH/+Is/YEuIsLsyk0mBrTMPNkxRuB4+8dQM31sADHT9pWce/KgXnU/OXv7PfWUkukzeee2lLqVYIS++vDhp8ODwlKK8sXQoVyB+wq+Ym69Ajmn1mS2zfG15LhWtbnQ0jnJ++fXnx6nEAvz0b3wGs/Z/2l2cOSYrLv2Gz9Sf8CLx4CrokbKl01t1C+HgNgaBEUazl0+GkqtsfQMeHXQ95nXt/rPrl5GdXv7kD4TKymc+6haE0eQ1KwLwQ+W0ePdqjZzjzn/wY8+5T1q//NZs5YtPvfMe+6xZz+xhFM/e3u2GSqm58fV4Yy2XJNrZ6z/iauJVARAQNfqof+HP9dDSvPQt+PYJKNEj15/38RuilxM335/nTmqot5ZKYOvOalQVvzLPf7t8M0IK3TOfoq/+7K9he55EvvTgqLHTt+aLjiMuFOW1O3cy7Ne/2ruPhTA7H/+Z0+tBYXGRxCPlox/2m50ihbMHbQcWYIDw/GuuGUAYSGH06//ocWMw2KmgHi4sb7TnDyiuvILjavb78Gu8YPDN28etxUPu5Wvb19fr1pql0b/iJ05bpdnFyYKtsP7UxQVAfvulr8sIiOef69ctMQ2P/rZfnIIKGMdvyV+Aq12kaJl+3vri309+2rJT+835618dmN6erf6Qb0QdKbXwiMs/651tgo0HHS7Z+PSjpqAS1/4Zn3wdq/1+7507+8yrrQLozK3Vpk3pnf+QJ3JUL+L0wqVTIPxSuXjVo6gmHH2fn5icnZ485ZHze1/zuTGKdtj+/u2akSGlFvDm+ZkKBlDQ4ac/mWtKjaAjkAqmqGE82AWszbu3k6toeuU9t5Iju8fH0cyncnAV1nxydhNMl5YefeuOpfbqEGT3r14UxfzgRo25/8vnYj8ZTcPplfemAxdIobn5RWczCZARnabPvPXf5trhiU86DgKEkRROP+8dNXKZAryTnxGCPd6oTenSua3ahogBIh/Ez7ipcYo/9NwpgILK5IKpu9Bj9dYYx/zcZ62HiAtCqFs6twHEzZdXEnjEFd7xoG2hdkyPlPnaGz6XBuFrxhgpWIZ2uLObCuWtdjTKMxVEoWZYEFEJwGtveNMCQNJBoqJiWBphQWpCzsZzsqkuYpNjK6Fm6jp3XnhDDsjyJEwpmlGA5GfbYerXuPntkqepk4gG3LUrjVwWYxKEJb0O1MyCBeCYIiK3ozp39IDkmokztHWSSzLqQKY80W8iMzQIA5n0uqcfL7NRwf8gJwMxL7Wxzma20p8aLJBQmIxObfZfFZqRhkJxJW1MhwmnFOpHyvDrTILOT1+XCu7UAPT7wgUVpLjRdR09Bc3ykvD+mnMCY97AAsUmJlfBMdW1PBDDRpblOSjFthpOPlBABO2eW2qy9m2IKKB+iRzHne+zFvrIIOKqSEok4v34opp2CBFSjEQn2tVppwj9E2OKyjHAoF5KidICTPstEZJEeRqngJxTTIVg7QYJSx3W8ps/N/dAhk7NcIAAE6bCiWHrvqCmjbZhKYS3X0fRjiBLQw26sYCkWPLK9VDFR4KEkAizj24iIMLqVAZ1D3KJXIhurm6vUKoSup8zFWukzbM5GczoKFsQTaxixpPt1iiHdxw1KYi50A53Z7ES5DtNjSGMX7qdZ8aho5UGW3eWXLBZJ7RL7U/6mTEZcDqO2GzOhnFNMx0OCBI4Dc6JyODlxd0mUe/dmEqAhyf9AHgQ9tfKEmCl2DoBPWSPQBD6B61AbegeJGytTBqS1+pRDy1tDISbvf7Z3Ao7Ld0xwKgNGA3q8cDInW/+Mvn+8ld5/o5alSwLL750bpgwI4cSP0S+uBsf+en9636HtAkgLp0OJHt0zhsOAiPwICzePdsklxkTf/gvNOcEDA/W1QXcTKdLO4VEpHo7vErSsDlz5YGIQnPh5PJZqnr/2tJO3XXQaPf8+XY4sHKfgZ0Pfxdcoajh4ibds6TB0VQRR/n2xAlP1y+3Na+7l1cxhem5TmT3n3i5Fa7PXNlIBhS3rwpsc215raQolI1BoAImJoM2L3aTHGHUvzRC4OHsogdO9VZd5qXHNkTsn+5enSUpaPSvfnUnnIY1gPLWaRQQv+ArntoVy6ONjLAi8eDlo2FNdFQsSQ8RT2y3jxhp+/JJLOR84bQvkS6dEaJ37GbflHcqUEXvP58NWCt3h/2mRmm4deNQUYBwJV89PrEG7QuPvXXQDJhbuPwtUCX99B+0emE1BKjD7id90skoys5EOV14H84UXIe7KyDSP+LnOUvDDpxvLzbYqX9wcWbf626cQRjF+tFzkaDjJ96PFcvdWz9qJ6hwcnclCmTxVWL1AsRcLYrNzbMZg0fcESZNnlpxwDtXxmV68I47gAfn77o22fG32FvFgAtx6dZWcuG75KlvPcciD09vYOGg9uWPWMIUXaKHRvGL7jaPGA3/Cjl/IpZhYePJKeD6zmsTdi/p5JM/uT924R5eMPe+bv6IGGD35YtN00EKe1cuifkM61fvYs3u/G3fG+8/63l4zb+hGvscPbMXotxx8ovxOT/yS4KliCB9+E+5ECk2N4cI0i84j42ffpbla/51f8Skwzq5eXaYFLm0SvnoymOi++oc/IRfnEUR64//bc8YMJPLz7cUMxYPx8nlpxQFzuf2yIR8/NwB7b2FjRdyGUef/uG13V38gd+Gfoe1v/bjv/YchkTvGy+cJoorn/GzFiXCpT1FATRPfBPqFMT9tR5fZT00a/cf/bacPGKksy9vjuIaapeWEobBhdWdkHo5xds/47MEYMACPnE91IbZ8yeTOuB2dO7KFM+HDp7aNFlnPv6N3UJgbsOfvCfkCnH5wk8702bT3zn/5o+4HhqBkKyP/frcoWgttoV8eGf1xZZr+LvlBAS8/mowMa2OsAo753Z2QhgvftIvwTDFuPWeZ+5EgNRevmmMnWFeDKpkbd88iS0oxQc1EbW7Z69mrTWDpVSWtr78UyCmz7j4+hyG0sLS15y9Qdznmgvy6qUHWLjrf3M+6YDU6udhjACn2fNfYSeBejzEvv4R3z4fY9uPCMEsimIypR7L4wwWgNNwOwxVxZ4EQBCGomiWQJ4HwrAPrrudOop5YKNOVPX+wsJWpOhuZTJTpjymXC+VZGELvDQIFJ0jxRT6ASTnFAG5GxlM2uz3U1LbrY6iANphpFTMUWXzeG9hIgOtLEUnho0EpmI3XQJHNS3lXmJ/jd4aJAuQ22YlRTKdokCRzU7o4QObX7Yg88hwHg4JBSWVsSRHg1yIYta0sQpxt6WodlKQzFRUlHvITYOgq6dJNrrHwvJaYX9hH3h2p6b6wr1rb08l5JNJ6+wyeTAq7KfrlDp1HS6wv2ABtDOMck6UdyOQ6VZ2A8DoNGWKHrZloIcHcWZBVAZZdmxaIGVVWNoB2ro/TBaW0/jetYUKadSZovoTEy0kAIu2jx5Omkwij/Ba/ZnbKIV4jiAg5p3x1PS7zednGxPbXdqYGrAjAfJgNBACH62c3wmpmz22GiVIMd6mqtN00BXs9iBCDGwzDq2YfsHnLtUJGK5j493BmTYbtSku3gxKa686YCDlwfjSKEdJ2MTWLcCC+YTvnlkECUig1P/cPM1AGI/rzgakQqNhnxRJHuJIqDPlyS408aA1kAZ5MAUrbfw88yUR1MOh//IKsdv44MS9JgGkQbeVgoVjSMQYDsrcrJxF7WjzIMeAoenSGobDFMeyTha3MZDyOFIqLAAfbu0OxMNXDzaGSHpkh92LbTbeGhEpducO+7A0ef5mv+kQ7dLpWAUEoHNnkknQnvafHxCac1fOLbUGaXsXqxf1uZ22IK1vtxDS5kozU4au+VV/U4rN8UmAfLW7EgWkdy1dfKIVgAFi7N5xy40wCGBlUgCuL25HgQUGqEd7tRD5t/jfDhtRtblqC5ApJvfo6YubOQiUV+/EZKPVJ5ssKnrliXURdj/355slASgc7iUjytPwbHAJJ88/J5xfHtaRckuG7sY47C/45ObtJhvweK+sp0dbF0gPJz92boB4hDfdvNgIOHeOolyfO+3k/uTmB9LfzdndcLq3VS8v0LN78I6xEQo7tz9Lctr7Orx2aWgc6/WVsP8suCB3R3tjA2Z35axBu3d3+3TQ8j/4wj3At58430I+3vvwEt/buPxZxIIKIepLn9zJlDuxedkqWf6Oz39sKCODAA26B3sA3U87WjIVTbj4IXnluZ4wyYW5h+Oz0YDDYx9+ZbDsZ1/95O8xTUdF59ufcTchv+vO7wiSQYye6aIodwp3b1Pqk5ufFEjxi05GPYyE2Dsz8ALp8rfhcgvgwZ1DXHCJPLjxeXX7cErPnBvziO/uyWv6g+jB0V6KwjC9dSU7puHnfDPuHvajYvxX/WY/5tMW7q+VyKMnP+Xnn4XlBbs+fvz7NqI999lfzDSS65X+SVyjVOCdcy8kiv2T57cBrbz+pZ0uon78Pw5loYs/64lZVNp7xyqAU3P2k44zNuVd2vu8b8RGk8vIo+d+xLIR1nfLL33u7nYSohj77Jx7rLaYXrgxoPLo9vmncSIm5tUMn7g6BIj+wt8ksAY//B3/83oI6jV+P37wR0j275RbNQaiXtjaqxVJApavrZx/OZSk7V+Yc4ZwdjujggwI7py58Sax9tzf97k6Ymu6d6qS3vq6vH5J9x4+C+mHnAvYfmQnPr7SRNEdJURxdOUcpPHlb8NnNCLi7nXv/vEL+/T2rU+5Ydukz1r8ybPUthc+/OOnbSIGToZOBVOc3jqXDEh3z+8CcXL3JAwDNOn9aShO3vmTDeE9G5/dWcTB7jfmnW+uTe8ujD/+4/cce8R29zufKIr9p44jtkEGcqzfcyqgey+OclepO9l8+rrE/WvzA/H5yxZA+1EXO8ucvvZgo6VqPv+zPohs0saOKO1G796g9wK7529TfvNjD4XSwaKQqbrzwuqHRnD+W/CSAEI6l1Kolm99ymlIDx/ri9+9xCO+aaWZGFjKGBDdxtZeUHeUF2/nBpx2o/aXq0wPuyiZ0BxfNB3p0mqeTU3KJ4HKg0GdLZx4cJgiuL+91A4Tbne2NwtevPhEl1xP9x5kg9r29s2aqsPdwwurKdHT5pWJlOaV3RQcAQNp4DA4ZXmNNF6lehp0awALni+FqwGgHg62spycD5eGA3APs3L1LsRuFCwX6o0ppaI4HM5cEoftJBDyAET18c87C42cwtmrBtSGHYnqS2G0M9Gc1tifLzyqHfVIT7+eECCmJEDgemnDcEr/IIeS3cgC2CUaZKP7Wuj66zGb5FGdcwSnGK1eMkvZCaxhnQ0iDE8iQrHpGwNxOETEpZ0UZWSa3WGskmk3pg5dD0UwGFCY2ciIhDzUtK11DRJdrrTPi1Jh3hUaR8BBo5jAohvUgYqKHvYjposYkL2U6mBRNJFZpDw2rVCbZObYkQcRH7gNMkqgOAeWasauYjD/frwAnhe9+ll4xCemiAFTKOY6YXUxxmiwHaisDIlrMmoiiihlspPtbFs9gC6hQhblsQGQhw2lciykjCwsOUYMKhMm5+iyhOntZS+YoiyIJCwAUVdC4IcEYwAFFO+tWUhGVZCaYKChp5NlBAZQbnsREVgCV0vXJaCRKbeoLDuz8Abm0ZR6bkg8Am0EYExPwz4IMOBEeVKMMtjJsmSLUrmktygaUe6EEAgskBGlwiBwGViyQBiMQGXy8gJFGUCmtyh12UO6sE9VGV/DPBzNHC336i3mVwUXcCULYF/zobJUzeIRZYEQYI2zLEh5UOcWBONMfJaUY5cIaofZgGKsBynWw2YaQQD3H0/7j5NpMIZhuxSF3e+UQfRWm5vQBjkwCKDQKBUclMGguk1CMYyGs5wCUXUqaVoV6vCVz7bZUTkEF3ACA6HJ2Wo0qCDwvLz63xgTGLswR933dUCFFNJcYpOjskGAIOcgwLhXqaJIBQeZREihM6Wpbquk1mgYY5qb66BOwNMLpGhI9x4P9SNMzksbS8mg2a0dDKTTJ1/ONtKjh174HmefwY0nQ6ZtnngqYtv16oVztZObzRPKZ8ez6yKNtjDQrJy0GNTu7rxWFQxhZ/FsM5Q3tx6VU3vy/NmYDHk0HQPy6MFStFD0zefaGDw4N6U4XGxdcL7wZI2TF9dtXBD7C9BOTvqKtcbn6l7znVZ/WocIK4thHrjGcGVzaMD16HQu3j2eZSmOjlLqrLy3UVOMzDGFw3M1NjrYHsp0G+NMadpZWqpiYjh/ucVzA53uZeD6yWKbbfn64NLoESbYOJNagdvXnqZ9A5ceeyLXqB2/kOL+2hpefesw0U7u3j2QkvLk3Bu3RJt1+aQr+46ZLKbazjcozk52G4Brrzy/ztG76SFw243Pf5FavHnm01u72/zo2zKoTXurOOVwmo/aFtJ086WnmrqzRqdjwOubQwDtTh99rLams+3dPtWb3X/3BycTB3f6Ow9V/rW2QgTurjCvigc3czKk/uBMNZN271oQB3s/Zs2ivnTauKC52Kd7L/5XDeh8n6A4OqW82xrXlUZt+wrO93M7N4Wlr8VjY6xw0j8eW2r7e6tLjzR1D/ZODdDuXaqXwfnSe7OtDrm7dZTYh8PXfnFfePgzPmum4BimZz7vVhdzXrm4ggo+eWqmJoW9CyXDi8f9BPxi0/VvfbF6GKeo/Ga6CPHGR7UQLr4fLzUC2nD0ACtq9YUBtcEnn/XcsAmkvRsbgk/4Trm4XmA8fuPH74TUz+s3d+dy9mDXxMHHfzHWQyHGe3eyreH61dm8MDy7sgngbutSPawC8eDiRaWs0wc/3/ODDEt7ewPmVUzf/ZN4+nVwc3ETPNi50gUDyhu/4a/nCor54DPe1kbmUXtfHjCs/WOfJ2SiUr504ZEmzjx52Kiw8cZ6ATS98L5kjPLwwWOdn7V3vi6/fhw6+y/ML8JiAql99Df6cIE3z4b7rytw8P5sqk1x6w6y2f0A7orSj/3RV+gR7czsIz7jrIRe+ylvHZruNT/hk1pA6i6NsJ22PnagDhxXvjm/GLeTSJdeOwY/fvDy7VRoRt/nR58GzQbPv76Zg1//QelLzfgPQx/z0G49udpBOjl/s5HnQcPX350lQOHwKFC9vXv7rNo2nnnjr4fE4Wv3NC/OMT92+HTGnL97t05qTvc6A4q68Ls5oyrEtPg5P2tS57lpducPT4MVX3Vuvi21CatLr70h65GlnTtjCzkMNpo3GL/90hcKIlFLh9x/1ubOh8flV6VbefObgwDi3jveKH1IlmnddmXbV9PAHg0oDhcPmoLrq0cf7l6R2M0On3pbHdHf5ML7gNW//ZonojDk1RGS2do6CsEM68lzb1upcX14eApo++I2gDh8b94xsKaz44szuUQutNt3w8DN4KU+c/WcBpeWxsJcPBuZVx2fbwXg03GcA9s36YbB3YWt+9dYvnbjEuUuMWvLwNr9WO901zPwK/2S6TuStgaiVOd+Zm3Bwn5Bs+nwFXzWSo6AcKX+a1+eoGVelcWT41GDUn/vaNV6RMgIRUOqBzbY5JQk+KrPl7G/AMt+UXgtCE3b4evud55tUlRIO3XyvVHTLP92HsAKs9xYIqZCcn9CybhNU5GwwNYn/Pafj/T2Sgb1l3aEU3Oya1nOQbVitru4FN0l5eFsZWZRT31vDYV2UheI9V427obDPKQ0DfO1+z9uv236XR27Zki5VaYuFZJij9QtDY3Sl31wKJeMKgwJ0SWpY679odrcEfL4esZK0ygEpMTymvDyPvAv8bWs+9cAmv5gGBXqukfqcsbm3wgGp65ZmeQW7EhSBTNsgIV7j78pDGWQBhogHgFej6Q4GNY2KZGFhcz1iN80evr6siAtAAhUs/ypzoPJigvOXU7J9663XjCAQ9ekFqhRBDtYgGK/UxZZgv1r+2v3f3vncNrMJNTmKdC1Jy2A8sBxFNpBnG1E5URivNIGoSZMXwyQsjZLCPV4QCSFfkoR4RQb4nLXl0gxjYax7P6CgRzsjqxQM3TbY2ogfGLsQRDupTZbJUooz0EhDFOOS2H/2cCa6s7mPumaYjBKUmFtf02Y4ocmhDpFABWsQSYtX/d1QzRdP+9/1ySKSXYF1MQMaW05r9AAVn/c1sEog0GP3LAOG4O6gzDcpQaBD05a8Gj6c7yQtLxAb7Mg4aUdStPm8UGrBSs2EjiOpyMUjASFrSUXvLQ0vAphMDjsWF4DIplkcLQAK0fArU7HAyumdMyIYjgdjxTUP77dF46DMbGkvzt0rPujG0dLw5pIOm7Oh2v3F5iuoiLla7PhNnK6urt6plNcSgeXA2B1qwMBXZ6VpDjb3e2sHgxWj6YChG1VUYI2CtLm+e8WtfLgqBasAbP18NWeVx7Xg6V3eW1fa6Ln4WDQRcWTFcUCGMVnUzs8iAKs+Lk7RNDO0iBS6cFhR6ksIOKVfp/stLXDI7w30YNpZ6B/QPns7t0WND762vxTfxysMee09SAhoF184mJIBtuAlLtzYAABmp4uUbozvfsctIOl166yRqnBmN4WpUtbI0thuIhVYOuww/j2B7I4Bk+nlIfh3c2kzAsfW8dkJ7Zff7bt1jze2cFUVTx4vR3ySn5hW4pLOze/Dcmg2G3tFexsU+yfHBj3Gl14dAPASFQ3JEE72H5/XvaI2J0eiaIPTpp9RY1Pf+7zVR6tUXX1cNBKCruLrUoAWWlytcHC0ukpMunwcJSrKDzYqwsGoiC5udqPyN2tF+pHdpQZbf2jXtcgLp4tsYZnP2umlPPnzb76QwTNKe8d7oCkuPitef3TrAFJhUE7eiDLgAujwxtTF7xx8zNg4Aef8u6UXEIlW5YL6ejMICY3xz9wn9Lp0VEXk+IH8NHbn0B6cfBCj/j8imhHvPDac/VMqtvNzzq/ohTz0RZ2tHuF5z6rHS71yV8XK5BGL6kG8M7eVqaYIoA5vtoOTU8fful7cgCwBvJcgDhcevnNd/sNPjzay2W768eG2dGlD31qQICAxNaVaV/OmzdXZKsH5Ku/+forAwrdztFUKcDWlUGsFI8uGbvEhbhy9ngc23jpS2eHekQHGD34v/3YZdFunyCKk4/+JuxK8fA3+TIQcxZ67LXRAtevefQ1HxosCwM0+c4RyfSMG88cCcC6/PkXQX7Hv5a1p6/1mke5u/TYUlSnxV/mgAWMbtw4DFL/i77v5cedRjvnSkz7xMvD7Jl+25+yqgH0R1f/gnxzmhRZ2hphKlqbn/RN5jVNDIef9322FPLuSx99NRWYXrlS4uSy7XdudxU4/cxP2bIonZshTSfPPfrmnImj116i/Pnnd02Kh29ce4sTVfceO6yT89VXcBCpHC9+u+dXUweaDS6N6z50T54ZBFWg2Xp3h7QssCLkuH3x4izDmT8YkUd805k7Pwk0vLpJ0Zpd/va00Czd+JnjxHzqyoWBAYbHH/FOIEoUFdK5DSrKoysPOgvUvP4jzosYt773EWs8pPno1obCMB9/15AovfPCODjv/jn4QK4HlFaGMqUrj+8qx/zxn3k0TKjtFj/rk/qOPjzsmOPk8i8bK2vnjV++00L7zm/J7QAWS3fuyAJUAuH581m9PP74zx41ZRFAVSRQbl/+FjyXAulw706Pxc/6DFD4KccfORXVbu1IcHDxrOVeVrj9rdYnU+PsemMQkdPRhQ1TNY6mNWKNnpH40vdtEs3ovbiUrEd2Vt/ADhEP2rYEtNsXxHowAM3HQIyMoZ4tziyb1DkkQjccJNwL6E6jDLRt/yAqdrUHnf2QqO5StrsZpaLO49bO27G/2wIhoIKbSSdaRhyOEaSmmUxyg0KtalYThrNRNxkt7SmmNNld8cCI2N8YAZjem3Xc7ao8UCcMxha8Kr3uQULtcDQ8WUlSZKcrc9dsoxg32wFYVeLp6G33cTsbKlI1ht2TzhJ4YIp5SqpEp0RvWc7eRFkNeZQMeiTHy1/iZVjz8lqPEAUoeCDmd5CDABT7LVEGIyPLUqzSpSCKedYAxqOEHhpLWSQUJYp+yzXbua7DJALRlIpJKyEPdt60BhhNQgICc5ZbQGFJTrgbDlsDqIZE0QiDYh+hHpC7Wk4gWDb8oF6C5TW0fF3DfoN5ZT70fNpGSRw2jRTiMChR2aPID7rHmtIXvIbKJrQNxZhlIGXsKkI1RUkIMAHRqDXU4pHdm8n3ri2Ar9OzkQutMnheVBuM5aGFKRTFXGuZUg2HYBRTBiPAvby2rApIdFRWSth50IUhgKgYsJBqU6qJgrDmhgM2zTSTROcZEQzZlDrSMwKxh2I9JglgeY01WO5VrgXctiTja6a0adoWRZoorCrKySxAYiFUw8PYGoREUXVEVdZYptSRErCxFI1zeoQHtAAgykXnBpObwRT23WNNFUqX0XXXDqLc4F7ChXZqVAAHgJSNxBp0Q1xIeFkKKQUVlDJz/ek/iGKsZaqaotFg83UdIDTdjYIcCnbXIUDEdkA0MSVksAqY0AnByP0yg8GAAKxEaSBdA9YqLcD+GiGZCPtJZeM6YBspIipbWkOERtlAtCMCD42oaGLqYl3l1eASmj6NcQQEIMQjv207HCR6O8fpIIrhaLY9al6XethzuQZBI0VB1yUjEqFtSuhGGYah35dLBoNoFGdNymTcxHojysh9p+W1wCibUnlObwrDnDUbKregXqQ6gRzDJMZWlkI3AmhT3ZH7aXYyaBK4bgedAdphGpLydBqyJQXP+gqMmsGhBSK0LZiqVkle6/e5B1qrcB+u08XVEVEts9nHXC/c76cppFBj5to0+9ecNa0twCk3fZtJm0ss6oGhzZPJaJIqLPNilwoarQ6yDGYYBSAe8bWuDvtD9xL14WM3OjTafO4JNHMPNBfj8XhcA4w2Dg0wns1OJiDvLA2SSbvPnQ0UB4MMhcVhblp3g1BfkkxcbIb9hTgd5ayoebFWTpqh0ve/vd5SPddbNYyby08MU4vsfFQy2jjFoc7Pv9QnAjmPdgDS8WZfnTl6cith8ObLd2fJob7yZGfwSLODdalS79niUAuAK6wBhI0rj0Xw5PmLyYUPyX/o6NEUx+GFpTCXg1n/bZF86ZmdAJCjfkleQXQMN48JgPDpUZtSCq9/qk2xAnm6dDoi3tfGM4/lVMh3b1s8Emy121fHir1QU7/xlogOl5+apKRe8yjyXofBDw6zMvFkdbJ9ACbvbRnn2eufbwQoDG7JmP7srLPUkm4cOgoNL69PpXZ6pw5iXtUeHNft4284uBpzrKY7h8T0dPjL5PJ2O7DrmqUxyJw7leial59az4BmOw8sm+H24iDaS3fObAWB88r15yW19TteqJ3ErJscDPsAcjVrZXM7RSJJqQeQ2+Gjj/08cy3Bwfvzcl3y917fe4949Yfk3E49l8277ahN4fC1FwRYu/nqm+1xezaCIIXucPpgKNrnP5BJomraecGw8HR36Wvxxo1oYpw8J9tY1iM8MLt9cyZAvc59Az58yTFNPuJjfxtd80PgtHMpA2w9uDFuwZnf+hWZgbzz5B4RXfxmvD+NAcdLVwBzcH6x7YJ4+sXDPQXhu5fbxu4GL2R5Xqz+3V86X+Zf+OTvkk/aprryjUcH1kL4/K+4TQ0hHu6NAOpzZ5ZMHL75c65mw/LC0hWE2bx6dpij60//lHMBIK3/onxpJO9/3Cd+8cigwOSJq8zvyvnFVohArEK+93/72X835Pr25/zAVKLBW2vRxStn8lxu/3VPXof9zJe/ozOgWfPmGe7CRy+mCJilMw86OzXfms+/2cUq2vo+3xD4QTk89omL49ZCd//8iKJlQI/crEcm208cZCD2CFc++6OWnOqV7/uTv31e7dhjf04LaHJmTyCPz5zZmQkG7bfL+l0s73wdHgjyzW/MJw1VCI9uyUD73Pmolq4ZfS06YXnx5tWA4o0t0nx9wU/4pc5mCvLiZlAl11+T1w7oS5/zfbfzimjCuTsjkMeXXhi06sLn/0N+tc5wLW3ckKUYLj8/SXL6+B/9gNKDH/GLEYhe+tk/cRCBmDafuyr3cKX11x8Ay3EhVvLoxTO/xjuC3V38wZ9hiumzf9tbOY7T0iWqW8d/6fzqSP3Pu/4OIdzxW/4FuCgcFtclC2t05d1RMPyMv/NfLu9KhYWyS3+fFq+Jcz9xmBroBu98RjKPAG8KLx40ESkLjB2XHruyZA9nt5+fvCpOPRbmBNT1UgKkG6dx0KIh4WZfmNW9up/JK3dfHwqSRllB2r26SazdfGU4VRJm8+ruWBr+TtjIrQTKQ6dK4kPyy+XfbQnZyVXk7sw4u2ubi8+dracRuTsdyIYb02lybF5//ldINohRLbDi8fosKew89thOI6LTyRPPD7PXRm98bBAT7rx9shu6tmCDQS5otr3S4mellKsoxr0rLxBJmx/A860Ab+ze+HSDlbHKbGE217/T828Erb7xSiuDJ+nsmxPZbgKlefUoq03N83/5zK57YRlJAoZnDiIWafRGHI2W/kM73TCBHvFBqCGCY7QAZG1N7ZRWJkPMQynFJDAadO1bFlh7mv3vHAQMu1UvX3/DtYMTAcSsJLCHKREzMbvFkNTOFHFSncBAsOpKwJucIoQQo0AuA2qItWknIUrOJiYhpwE2IoRGy3A9KgmQ24Bw1+W3XKPYb4IhUo+SjLsU4hAEplgrIMCkk3YUFYRUxW6XpqmribPJxCWLk9FhlNGrnSj18sIyEOLTFkMdDVqAXKdZm6KDSVGA/faFtP+s4mZklvYzUNBwMmsB0tgy4NFXWrZ4RNitZIhOAIYwSEM51l1osx8KLKUOZwL3XvWIZdJ1DWs7ZJr0It8jk7H6Mih1lnKKMbSSEe4GwTI57BrIgxqIbUrJzFFttCE4D4yVaFwidwmLZpYwPQU1vscaMTVtXANEkoEYDVablq7dK3ll2hnFuJQMamPUOFhySIUJNQGgdkhKkGM/oF7FHHO2ErQGCAwGLmDK9aHBxLQLDUaTemSh4STQ76IDptyve/b+WsStlM0uyAaIbUSyaqz7YGrxCLGcz3VZVtPfnCGA2eZuEl7aOrMU1EtzMpCIht263V0QOOnFn2vq2MmTJ2679egwjWQK+aiDnBRlwCAryRycDAtpZzUHpdQ07e5ciI1k8ulqTsRhu7tNGYk3XCc1EYwQAoNTvSDjwdIhAg/DcB0ZBYpW4hoIUgMR3F8MgAca3XqQQbPNbWG8vUIEUhy8N3sRusnuARhcosDuLk0jj5+8EFWI5waOEpZKolZuq7Hr9REgT2YrwnaOF1fC0AL16n4QgnovMIjk/srEgJxzAoRIPAuRJAnDteVHeqxucFRLro8vtpQfHwRIPHlhSurlOQlDJ6MwXJ9RFP+Cnb1GpMX34+w0ppA3liiY1Rt1jK2yDSAcyQKfXI2Alh6MgqxMXDyeU2rBxI33YgqE289ZJSCuGSzmGJVAcLQqinnz9kxAZM5GAPH2CYBie+WFrdGwjsOV9SgY3b4YMuBw9O5zEeXdizEWymX117cT+PCxC6b0XIqi6jLHzw9DpHt5D2OGBys2OI1XwFR2SiC0ca5rEuPj5yKAi8zzPo/0RvKdS3UnTW6fncmF/tXbJ8KnH/sptXloFRGaHlxunECJ73VlLzbks9+KD2CW7aUXRpR6b+9csoNFqRAR4PbJooHVB4e1wWL95pzK6wfvOAPq/4wNyoV5aC/d6krUnr8JMvPuq68PAvXTo5/41gbLH8i2LB8c3G6SscK7P/0dIvTDzbuJyvnguZUkhRuf9+mpJD65kawK5qf/rz/iIhm9/grFlYvHQwFx8NQJlYW4XnLjhVpo9x87Zd5tWzwC7JhGj34jtrPUfBNOSRGkk1ewGWF2+tlfvprkh8TCWLvnh4ji6TNHwvVz35i3YbXTx7oyHX0tzkEUIFAMCYkIK08stkiHVy5JRKd09gDNS3fjhY3g1G0/cbbsoRXUWxcetIBG3yl/+XP5g2Mz//3LPzgl47q98qPfSIdXLt4Mwep/0vfNTUapeeZ9eQcwODl/vikRBsz6E8c5EM79lM+WCxxsm8pr3/Vz8+pJ3cCt1UK++cRuFFLk/BwAJ4B04b2YtjD+5fOadSw8Hz0lPcID1Jc+dpZE/9aIolO4fLlGOn33uw8TpZrDwnIPBEQ3uy3lq3tTUshX35+btFI9SD129nYg0zsiKRr/5t8uQxmPz61mEk7t+ibzKacHD0YozsLl3YcDUD84nUaB809dP+kz/07D5w4twOnWGy+kbNZvb0Ygn/0lyBak4fvy4Awkby5uDiXAAFacXV0JUXHn6/N1SBTTyTAmVxBvPr4aUoAMBg2fujhAUupO2jlhAVrdWwLa5uamZB5q6xEepk+/MkYrg4QBQkyzFoduZzW4zFaV5R+Uet1fA0F7f6HsJ31lwFY7+20+NJ1Tl+iZa5FI6lG0gCYMjV3nTkJ5+TVEq5pMMdWDFOS0GV1mQEZ4LhYIqL/f4wByE4bMVYBQAafZYgaIHuzlKKRhE2T69Uw4mnY4GAm734BMT6MQZu6Qlqa5xIE57l/TSrKIloHWCsJBQZF5tCC9/dn61Wv0+y0useZgbGMwjwCbPLC1MU10ESAGyVITd3JqMQklV1lbvm9YYH9NyUBs/ao0qeRaJ9K965p996QMqS6RneuIjeK9NUAYYH9BP/17nJBRm+tgIss//U2PJ0pDNsIhDHJUxLFL0alOQwtQ6AghJjXuUoqVusZEgPyG64CVvv+XuIoIBIFTEwo4haEAwYvfLxk0C+oMbZ8IKMak5JRSnEFBKXbJODMMwiknShWDjUXKJWsMHaNMspKgjTQ4mixVE6lJqTVcr7P3+coYgiyIuYnJkWSpIFInpRS6aPRIjzLFvHR0Y6lgx5AEzcnzbZIU0+BwVInvnM0IsBC7Hz4A3fvE4fGwqwFFI64xXb1URwK1bLC8uHJs2tRtfa4FHchiDb7faBTBK1cPgszj194w2MlYhJsxB+jM6Q4yak/6UgiXHhy60JyLd4+GI++uNBhQr3QwawtaQ4U8vjalqvubbZsgdmdXDJho7ELad2eoj+rdbNL6til4mDtkBrkfVDIY7xBTJEJUCDGWiJXNkAl5MBqXQDMIAThcGkTj/skEEERQJePFyajfmdpeMPHozkgCheH62TbG2C2tGgTkO4/2YXhukHjE+PCt76gNCGQY7z7/RH93mp1n0wdjVQm3b48EMBxvnYr4bLw7q0M0IIoev/HR0JCIIEDjs9+KTVH3l44+Zg1RdWnpMNqrZz+ARQx60+B0o4Onnz0Y3q6DSaNBt0WA4fZBsxNpj96zRLHbCU/ttZavziJVzcpP/Y7Jnak47M6McqjQPzlpRwB6BSvCiKLAIAP4xt5itsLNJ4YCDBaAnUgRUti4RJRlBB4MLgcV7M31YVAdlrZGqUQYgcdn6sYezS73mV9rdnKysiPKPbv12i0Z3C2+fHaiuskvNAMn+NC8vVt97Syk5tEL00eMtPPazx5FjATY/eH192OimUleenApuUI8Xtw24KXDndUOYnP7JMZN0TM1T74P56YDjACEty++7SqYnZ0jX9uvosNL4ynavPvcB9FPgLqdc4d4QdvrK5aZ5XRjT1Fu/93fMdtRaWnvPe82oMb8jNptSm8bplgF+t856yeRqm19ZkRvq795cNAInI8POuZ3cG7rZAzH34qOeU7s3NqgYjw+HuYCXlncttXs3DjMiKqrN0Z1pj1ZXw/zg4aLx7FtZRAwPfN5lyKAJh/AF+1mS5/5macCPngYXPnwSZfD6VZ+xOjeCz/lONkFReOllU/+Zhyv9oOa0/GNGyn3sIaXz8+yQf2jZ/ZS7OLi1bu7jKkYHv2NPn1GuRDo2/KL8JIJ9ca7j5IpVcFb78PWTPbr/yHXTTGcecfYCdbfn/4kZXIOjy0J0367vH4G5Hf8xNdSun39K1ay6tlTm5Hq7VOvD6lKinuP1e4FvvuBzJIA7V5vygSu9GDvXNc6rf9bx2DNRzs9t7rXyWXOk5dnSQWuvvNk4KAzV/ZsQC6RH7xwZoja9YuXBZ4Hx/jES6kZWGCg/fJvxGMUvfIjPn8zz5b49fup8Gq2PuqDGI7s6QvpEaN06fMOsiQ5GqPuM/49b57NgDwcPbPjXhDv3owAGh4+tiP8hlflqZu1XWnri9+Ye4BJ4fkvegm6/vS1P5z9slLtrT6IkXzxbW9rk1EzuLM6jTlxfPd2PbDV39nqKN5+yo3C4LWfecOAu8v/5C+6Wrvur/Sprnjz4tBVVI9WE5Vvn+83hcRBXyXVjTZuHV7fJ12+0jHf7cbHjgK91Z9Q7u2zBxHV+cm9mOgtvPrP/H7D6NHK60/EvMrtxZv9QUu5N2593hkQro8f/xm7ym16ok0Gd4y+Dtv9cYr1zvgRo7V644EEkkC4+TeuryvWiTzcqWOiyqxPea7HwtealUhPFRgfjYwroOH2ppGX2h/1ItXrRJ2I4WRTBpBHY5qaFW0mLDfjkQpudmdjKw32PnUBuP+5l5rj9Y6ubcMciO3EWRWYKauS21l/SjHG5HkAlE5/i5TStE7zJHtnIKtCaGIqa5iFFMNgI8u9LBh8apM6E/ttBDQ3iO730zCVMRgc1RBR9Ob2UClo2GBA7A8uNUHk3GY9QqT0o14ZQ8QgyWlhm4mTaTXwuKui0EQDhuEGAjRp1EsWX+N8jWdJAPfXMNHUJwdJMGiojSqlnRgxw10MBk5Fypb6hAApRRXEMMWh3E6neRnwYMpHzrIBlbhCXzEmUJlTktTDQD+KUjOvAj5GgnQ6AjAGF2QgUhxRh3iPNZavJUxvNZukmBJh0FE0ojj6hE+rgxzaaJn5FLMmkSTZkmeHp44GJ23HYGAI958F/KJZsgWZR47XMlVFTo2paEAllWUAYXoaA9cFCK4hSBCyhhRlmTlKCDTEAhxSAthfAANGCTPfLsyjUQCXkRAP9wVJKCUhelpUlQWsYdbM/KZIubBM8dl9SEQAzwNgIAIYkt1JCYgyIAMG1owgIfGIt5GRENVdZqe1ZXrLlK/dXxMVBXKEGF0/i+aCKAZKYyzraUDm4WqVzNWip9GcXEm4IAAJwMxRNgZjEgiM8JyMQBQtIygrWjwcLQABiJgiARx5xNxKyfVgVmhEZXUpJwzxQ3NvkvapEkkbMTB83Ze5khXawxrFYUdgjh7WwSSFuqxoUni2i+NovBSaJoBTlzGK/fQ9UvAn9MNa3blXSm2oJzK4W4oBVcAl3SQ3NghwiVLuVMG5meUIIGa1UZS7URRqT1+3b0Q9XA2pj6CNaH8BM+eUkkRoXbZ/fVoHi9B+SHb3kwh1lgUm1dL8hNZE8rAfhfFgpFRn2kEX45sNUUXAeaBHqASnR3InnPo3Z6qy/72OkgH5N1jZtKpYS6tdTtaXnbRUFVr9SZ+LU2quxrlsHmwaNNjIckEU3Y13TjGktrm9C5CWDjfA8fgDWVwDlrvt/Mxmprej4+1ZI+gOdwbIVVSICosrger50l6iomJuFlsE8eIuQsd+93a2UHPmRwEL+93RktVh8uZN9n+cmcedrZEcu9nVFgst6HBjUIPOP3EQ7cGv/GmIYrd1usS8enulieCVlYkBNHrsQu2UZ/nltzUGo4TA3bmNQX5kCtg5d//6QMR696Sl6juPjkxRX/ADJ6ZSnl7q6khaOYlWBcg7Sx3kbncxmFRtZWVfvGZ0Y9BSfeN0tQ2JNOwP12Nh43AKDouvYHEfQE1691AVYsBXm6HwaHrYMa/59u6wmvOl17auYOp2MRoUboZ+Qrvx3Scg0uTOxyzAq87yr/ILzNgMINYHF30NMMKVtLMzguXP7d9sBAi2lrqBnS8/sQKa/I6e3+nJoezozu90eX6+axYbIG6u9MGQukdfSGiw2728AyUqWXrthcQj1dd+aP6oRZNEf3DpRqogli5t7UiC/O3zRBNB7oEe3DjtT2mvbCXmePiv/Cki+c6NFKh+8fVtWtjvn7uU5Cri0p1RGlkTT+8+0UfOF844O9dv+2acVyHnD//ikSuoq2+enAcYvHCu1jw0qb15PsgV5I0bl8ZUTMO48nwIWZzdvZyjvfRR7zmSgLT47Z4PPgOv7f+YvdWjoc145eI2Fog5r75wBGuTxZVIaX10Y6sv9P48Pks4/4cWu75AeOu1P215Hvzsb/Dyxb6MN587QYm8u/TlX3zUhv7gh+UfuJUtJIxRvPFffSMVVev1B89DYSoh5UtUrl97wQCOze1gU9Wr79iK0R7vMcd04VOORYpHvxXJBvW6/frLn8tCd7jDXC+99jBEOXXNB3A5ANx55jRAc/2Tr5c0D74B34jToF4o9a9f3ZVJd74OS3EeXvem5vLLu6by+NErKaoXyYuLTz/rqNnjZ53x6af8kEELxPrky4hibePOa4VhEndniHm98o5BSMO2nRgVBkePnQ5Nfuff922jCLdvNqLYPfpCtzAPsHD8zl0gvvxBzJKB8Ju+b96XpZi88qnfP3emFX3GR74QL4ei2rdfNU1dS4TBoMOqEE7PjaIg6aAPCCeX6XDpKLagPBct/bzEJKl7nSSqeriy3Ud5XKdYRcSN1aPQQh6vb263QD48HDcSd584BqMPnh/67sc6U9Xp7vagL0ZLhzXz+DHNbOUucqXp4Y6o6Fz32zYZdHA3yAyeeXdnAK08vSBDvTc1Mmm0Yqz5SONf8yeZum5aytPpgzrK6fxf94t2IqlpRWm9Oh1Z86GDi7GwMjmJAtJXXnpmKXo0fPPju/MNEu7mn+NMg1X0WIO5Hbl/onWT5lqdElVfvTaNBhgiwGrbcYkCow4j7VvwyrzyPKsyNI3ga294NZKqqD3pEs5dFykVINhfW3r6QzKAFFJLITGqIx427Qwl8Wkne1NTtRX0Q8I+DRGilVRiYgTXLbkPuMIgUYnoJr4OoCWvKFk7g0FUXOZafDwmLHZsI1KYWKKi7y/kEt7wX064o1EPRvUQQfPmZjegSCyzlsAREZPE/QUkAXFiipFoSlcdSXI6U2vi4NhFTFtR/LqJ0gBurnr9IklMFxxipe7etQ6zf71zoNjl1K+FiEAnsDB6NaEtiJTG9xfsd2WBABzftABaXhjFAFHMdY06OIGcIRCRhulTo9Yc7Ohoj52TKtiKk0wCd86iS25CCV2XININ1VDMqcSOoVMF4+XrBrnpbyjg9Oy/8cVsYP9xY7DjNKUgiLl5E3At5YK1FhsX7l1LAxgapR7qsiNEOQSqWl3av9Y5hHsLtrDwvtYg5MYAQ6dC1CCnFGYpjxWEcopBra39/VgAPdTsmiWLhBVIO3s2juqVWBAGFmC0McrAYGcnAsj5LgjS9X2A9uqmAMPp6YjqGn67dI5xYbQqGTP3+PKCAVKzN01RDFfa4TtFfrB3I8kitmdf31BRiml1BAaTwB/5tt1NAdZgcAmMbIDRTt0VrOb82SD3AtbaNglzpksAywnQGtiA3N89MBEk62s8LKtZOpcBxcUTC6TrSTauxx/39ntrJaAOCKboXoCuQdNsLwTbz+Zm9UEjAQjQznRE6cHx8QRlt/eIgLNuzA9i0NPXc9Fj4vmHco4DsMEIbIkKIppSubu0A6Le2anbhIdLJ7sUvY+A5uCpRNFHjz6YQ7vSP1GWx4fMq7U+O8jR7pTGpwnQ7u0VFOtzzxwFJZF3P5CbbRVI8cJOaEEUvbZ44GQgpnN1TqKnV49SBNDJ+bN9U12A2p2dJQQSCMCUyiuL/ZxNcZkUBmlwJGCyst5RGmTownT1Y/5VVBTY2Mzd+WRxUvcBpkejT8MIbND0TBeBV52fPnwFzzd0OWydBZDD7PL13ZR54FKLih0YX3m8EQM0GDBCVAF6oHM3ljLE6a2lwzahwe7VlZJSa3b58/sq6LWfbWFQj3j39kE26cEVeT7g6vHtGuQw2poC+PblJlvphc+8lCGSZh/9+ZvZFZJHD3aMjAykhd/65YkEioNbR1nuFbde2MklZ78ln9WqggAESkurI6KYx/7N41aBngpp68ypsFYunvTLBKDh4f/l1KrwECodX15PArXTMw/GNsgAXr1zmoCFsPJFn7TZ9fsPzl4CYXzh6cemWXr4TZ9HwWv2H/o97yxH55xUZk4vnKnBo0dfqA3WcKUSrH/pX3+z4PpHb1Pd3VPPTQZDvPVAzO/6+/MjX+yMJ6eP1Sgyu3pzBYXmM78RHxuMYPJ9vzGzVCGpffAg01PwBVefWskRpKUnXwiABciDo6/D6lBAPP7kz6gEWNYnvG06fmHA/B68dDfboBLScPW15xLQfFte7gSmKL/6ldl67IathwHh7tnbDKLrZrT3dekQPdOFW1MQC+PFX4TP2c7k+uwBnfKF9+PyVrDu/hezmAqddZjeemiR+nAvlqZevbX04DRZr144esGKZji9OEOAytrz35rtBIrp+oqrobNnGzpYHc+LSYs3v3tSgJhGWwLQ7uV1kZfufN5RdBRx+Nz7cZKpaG0cVoDlhcWzjQAPDx+sDugpp72tpQw4r/8T3y9O1WTis11cWh0JLFzNmp1djK7lCDKxY+PSjrDC7ast5Rbp8XrpaJqptqx5sdrNiwfkpKDuwbkkymUdbj3A0XjzudfMyN3sbMIIef7wvWSUJqsUu5tCNcF9LKOYs9puA2BtmoddCijZpnLqb/ZVyP0sXEUxBrcZifkeSmqhrWMDlnQQajD1Ti2AOOy3rSpEkpOqLKThsI4CmnFuSoRlNMoBA2q/R9ogqwrG8jCTkg2gObihzbYcE9DmRM7O4CYAIhbkOEg1MpUFGM0FHB2CRchhS7gHJHUdFjEz2Q1yqxkgY1rPGiFVSsVOZ41iLw9OFdwDHOraSAMZySCqmqZpNpORx8MJc3WTHDHzrj4W2BZggmURh4PRwPcWoA6zPrEC2MwxNzMbkhpPwTICyDnKAtBwJnClUlEeUTXYX+snIkYG5FgnZDQUEWR6OtYDq9r8p75TAHAaUHlgI4TibEgLCGSAONnTKux9a1H8eoqNMCANrKKSe8UswEIURXXxdNsSwW6dPQd7ecHMj0qWPzSECKLcYBspCi2Ac24ioYqYo9xAoBhSxgKDBddejSgGFCKqYJcAAqyYqb78qoTkKAljoWj4tGULxwjE1AskilZJdJfwvMQ206qApfvXsCUgOwtsyEMDmD4nF9eFN/cogFODjM2Qxs4GhFEdERXt/WvVftyfeBIyYCctLwDLawU7peuOFOUyFYxCQgv7ithUNsU6tUrsLwiEKcoFkEsECGxjwNgZwAAmLteU29nGVehtgBhrVEULBClQFBFQ5N8IVgrGyAK5pKeMAPEv+RPwzSbOi9uaFMBEEtcTGFIk9WsAQXZAGMDq0i4+bf1i2rMMqNjBAKomrUCDiVEkcEFx0phyI6qvLVbx4FcaGsDQbB5jQBRT2+1t1AL6w1DoRoOSmJoZsI9Oh3UGVRASbiaTg4DlQT1aTRnUnDC/eVS3tSFFhrMyARj1qDuPs9XLidij6HRw1aEKdTfqTLEbZRGT1TxuQMsLzLe/7DtFOTm+5U8ImpduKYUEKHST3USpRXWZOeoKsl3NK4lC2JODtRmDFsLR5JLhbGXWY6739SHP4pfJveqbB0NMsb/+lOnlnDj35ABgc3fXMBiNp8lAak+GFLtz2Z2Za8y+e/kkec2aTR87M7AizcHE8+E03tqJAg/byQxEkiNVRdpbbXgoffmpoCq2dnasguq92imk2Up8+lke2u+WdTdtTA8C85vrnVEYJIh5/bhH0aAeGFdb/4hZ5FV7cunUjGJY40uPbdUakDGSFEomz73EPK+lv/lfcr4ihh5oZ29MqddfTikCCFA79bl3THcSPngqyoTuxqkFTq/5kdtEoV9rdWsYQZVixLr8thPAHjSf/u46ys3iZgNgUMFCmMTeuShQS1iMKKRIRVGs9w5HUXNQpYMP4PlhcoVEutMpFsL00R1Gs7R9O/64H+QeBs0t3V45cVt34wvz47Szda6NJnn2A38qAlwmAAECU9V83HzLj5kYxI/M+ZwKIs8fft28GVSpQYDTyp8fI89L8vGX/vMQLlE7ulUjDPnsxdtWwSDcD+/Lb3Q0EWyevwrEG7d2koH9f+OH/+aAuPDgNKbEnJPfnx/8CkTE3ejr8duuBo2Hz19vk5lHHT26FwCllacAIXCPonV65WsSqS5TVZvfku+7nasQVl8QRaVLR0dqpMl17lk95rd/8+JBnQlHd/A8yPnGnVU1ItT9v/mXLWSLcoOY7/MnH11k/HO+fUxR3N57Ykvust5lcwkSBgPrrx0w3/cXv/XzF5ucUNlw6VKSAdqT8+v0jmT05T/7yonx4sWLgE7PXOosWJv9L3adDKO3brUJXE1WuP6l70zK5N0H34CPXwqpbhZfPqlbFQwYlbi78WhCWNPvkt8G+nWyE4DkEnn6wrlUsHpYlVj5rI/YRhXc39mjqKhzP//88NwonVxtlZlXA8Ia3r65kpN9aWdewDvPPHBAMe/efJyHXhjCjz+Ph6T4JS9OcUHUXLouRISkLursw+AIgsWtNF+OzY98YgBEDHFUdwhAaeV4SCpRFITBozunEpocBxm0OrWEYv6yYNksHe7kYDv2EBhIt5+a2MLD0S/Erc55kg6aYZNckmwhlhfA977XdCkCyt9/04wiirFQ0082oG5vNdoRoTJwwSooPHexza6gpLoE4s73jkqj4UF7fw3Qj3vV8RxkeflVQQrNYgtSBwLPwUjnpmZE7Gb67lmOkGKaB1moJALa3d52Eie3TfFrYSm0MwGI9GAXVlmiMZI07TxfPMtsMhA4CGR6us1uLHCALqUo8k4UuE1tgFgPRDEFMCiOO9iHBSrL+80n9ltkEox3OqLybBtTqiig9VontJbHwSA3a//GBYAcXQgmZ0rj2CghXLb/OIBkFXbboaksSS5RnNZRZvnxBebVdLAGkOOmjNxlBwBVStxfiFNEzDHpQw4CUgTL1SIRlyCB9h0tj5spKnx6pooKIE7DqgB39kU31n68TkczTwZmYQYMBgacRmUQWlIEO4Y2WsTBDhkYAoY0SiU9nQimqB4GxfR4szNucSRssNI3clzaGkpgeULENFZsQcvP1gJHe6GVSMONOhTaFBsVupFGYNy3QXB9MADMzACpaWkrIZlyBQN+HfPsvDvMlpwbOgJm1Ck5Na0ruB8RrL2BUn1oGkFibOY8SMkqSTZmP2Co60gxbLKbLBCpOnfLdIol5tHe6xBWBxiDXUloaGRcL20NgiLGICAmDB5u7xpsaOkSEEHCxCoCa3J7lhYk0VNgEXXn0ipKiO2TlzdzaKd7L2w54v7ObHs3Imtx0gfrmikm9m07htHOFkA6OWgbAA2mRzJqjzeRAI9PxwI12ytG9tYOczQ90+x2vyG53nggwD9Z1ZJ3N2dDsmO7Ux9SrI+WUopptngCCNLJ2Q7WYBkVDBijwSUwyWUiPzhtEnaHSWp0a9uY6IwLoX6tePK/nnZJS4jjWyNkIPHQyvWNnZAsTE8ZcHdyPAGQkakcE3M9OFmvg0E9Sp3Gh4+9AKBZeumdQW2qX3jjDqC6P7u6GwEfXB0mg4UByQJiN/h+r8OClYuz2kAcXRhZEK9ejYnC6pkOcPMr5j/nFNnY2vIcqm5fNVac3qkLc5a3b7cpgOyjByXTO6OAp5tPtTJAe3XbgCkVGECxO9rDVPXg0k6OVHR7/s52AJAofg3uR5z/9z51MQDL+Zlz5qFVCRy9MGU+Q717+WrkYRid12+ud9GIngZZzu/+4lsGYr35pd+cmZoufz2+AUdDkwaz5u7ViLV9fLtFFAWY0jjufuxpwOwen52MKA6OLnQ4pqtPDWVMu/PuLcvmH3zWCQZbYzwvRuvPtRKun9liPqM2n1hJpJiIR5cw8qUrgwh5dvFsC5j2+PaBQGUREhjhS5coNwjC+MGljSpWPn/rSt1RQFvjH4vvlw0tLbXd0rknO+sh6V2/+7FJnptH8erN2+HhkMTl59djLeas9J7fx/yuU/iqxM1vwg886epJ+sSffS5MHa2Dm+exCZdvnkQZmcrj3dNbI4Bw/uLmJCF548kbGZg9dbvfqsM+enBjAPn81WMCpMc24vxAe/v4pdN2qDNnHmg+4PbV88OuSamOtwYUz71wrknm7MuLKQLq3128KZJVIjAIPH4vRgXRU4MLd8ZI6sa02nj07wGwXTxRP/4b7Q8AvLS3JB6O8s7ql9wDVTOKgbubPCxFc7dVNK4kp8Clv9sDANe7Z9+5mUjpsfdo0Aqn9vakSSZfvl2nKExlETRGGK/cjrJNrM+dYqnZXQ92gDw43cKJ5ng4FB4sJeY7nEyGK3UOW6sj5tWzxSFYMeYxpVsbY5k429xsKXrxaoYog9yjqCkpUjWnrdVIT4HZ+4B5+exRVIem3u6i/pKdxmlerCoGA91/qwNXE/Sd+6GKQJ4n0EwMqWycYhoNlqIBlJ/+jmlS6EYxbey/Boi5G06UaNt+7gyyqsSAkzA4D3drYxgExrLaSZaDFPK4M4Do9yNKmfmPK05Jjnmq+bC0OUxKKI67MtWDhNzMwAU4GYAj2KJUBmJKQcagElSPDciAQWzeWaewdqRhgCKsvTrPC+Heaz7ydYIYw2hg0XZh7S2Pw3KlBUjdLkGGZKlJE/CGoyoZDaNCXW8OmAHulVKSFZtpqlXwsD/IDh6pQwZJ/f4AExsNrdSmblgmpFQPJjkFgCYaJLQ7qmNU3H9xokGKDNy4zak/YCLAkqxenoNjjFHgjvnNTewUbRJ1IdSmQ0Qi5fZEKOd2Q0OC6DykKIRM76aLGsUcmkmoZEg0b7zvuV1YERsGvbw2L2o3v1O+oA6YuLL1Qujw7ImLrwnClYBM3ksAThxshnaABkvMUbsHTchmdIopqsR5ujOSaFf6lHefe1iTY7uyyYIA0ulSTmi4MhsaM92bugQwKN5cUSGa8mZzMjOjazeeqQVyu3jzOCZS2jm1jIXcaz5tkOfHg6OxZbCVDLh/AlgJuwwwMF0dxFo4N7dXZHpHoRI1uyf9bKcLj0XR6W/9D8TiCg1sfi3Ovt/57s+r81eBNp2cvjWKtHL9vPKrwr05NeNLdTTEerg+2R4EtHc4B8WTf/dHJw/j1qHKeqbp4Y6d8sF2icLG4UYOYybtAeXhhaNZK9heaaOcDzdGPQT0nWfrw0JFX709SI4bL3wtssGdLr50O4QBvnUYzIfhFLsLY1MUBtDmCuXCvUBx55KFHAabJ/2G+ez6Kyd9OY0npyp6ygXWUCukyVOf9T9LEXL0Y1HB3cuf9QqC95m7b+x0yaBWx3dngz7aOJdiJbz4S6WPpUuXcgSEC3K69SCAtHi1BOVzl2o7zRZXUMnGztGOo2bb50Oy8+qZ1aCCbVDc3b26qQo2/YtXWynmz/7yURCa6OK34HxI2r2xt8SHabO6eoNWIEsCa/FmiYgIlwhi9+BoqRlIifbi+TaHeSDcvWmAyw+vWd1Kg4ntm79kkEH5a/MbvRfKsf4AfsJnhcwcDUqLl4lAjr7w2rFa9NTzQ1fy7tWbJym6fvl8YI6X3npqmG1vW4X0hls/JQDpQrZcOLq1OkhoeP6DmGVcv3BrYHo70Tx/dpPqu9+Wg8Zw+g35iWOwx/k1fyHe3I7UnN5KH8Z0+MKFEEtIAOnyCSrYRlTU3qe8JyRB3Tz1fEztPMSVyxeHJPP6f4ayofHm1ZNsIPqxT7/UJHd3v+iuPDdBOwkAyd4ZZ7W4nTWVnHT1al+BvNsyx7R0aRU9/vQQU/rsuc8DuZtmitb43FGTktuDiw3O3fjGIAoEGPDo/MtUV7N40EfeePK96UKSxfFn3Q5NB4c8bK15SXH1SgKBRalOvkf2KcrIvZTYeePnDRzVbsyuLraBeUzh9tXdlGL6PT9hcMlAQW6bVh0M2fJWKxMXZwOBK0USjq0LwrU6GdyGSkCY4ChFeS6jjri/72EUKmgnGQGyBeDBILpL7dABp+G7vjJn318wRqDUD0PkXiKGuNKJeP9nLtW5NU03XJmpbbrUqeBqmhfLFI2qwbjefx0BMLFA8wkUrVgJGI/3OkeFsT8kX2bPB+4Ps4O6JpQOIOV24mhExzR3UdD0W8z8i1IJm8qitQKR+VRHdsoxChfSiHJTFKpTtlFLFE34aSJrDQz7cI0Q09CgMlAILYBGXUcyEMOJFEAlD+cF5ur0aWRh2Yb7awoqQ1SOSd00SsDgfmPm0YqtiQHFFpUN9hasZEWMGZABnGzNlwBUqOgeIGEJzwOGNUtr9ylGYo+qKRNxMiAiMgKJNTA5RuaaAKxo9tcESIAxvfWQGEVLgPZflbmABQghuEZvS0RVAAwY5P01KhsVAMkCYzptlwc2sQIGcGq6YZdAZr6TXZhvi2CiSXFOYnlNAPupZN4TKUYMCTNHpxIL93CB0Gn5xwHCjhRTSAaMHxJhBjEmHr77C4M+5TIq6R2vGYNsSHZNqUhPP06EREZAViaWBCw0Hgw7QUyeYQmBPS8aHMY+oLnIw6Yg9l+Xs0I3WpnMxc3QTQHPk8pI3UBEEKAqUXE8VjIyimVF9a+rXTACNE04OYVNC1yP9JDkNIyEmB8Ki9jMUuixMJgOpiXyrI1zUD1uc0oeDmOMRJqZgf2F+uN2nB3qtL0YG3LanrokgBjtnGsT4O74hAFRzHMOoztbg6B58MpBiwC/eHo4Jbzl+vFLcQ5h9vm7g5KH2GK6BYi5+/BXWXOmqCpOXD2hfLB11GQrnG8awXjjtPZDYfLmeRKgH/eTPT/EtHjcZnr79D0PcoH24vGsRAgw4/HeqFWM2yetwesrfYAFjR57pkZ5Uv3XPyo1UG/9grdIsRxgjXZWFRNGv1w+kqjEvDG9cKFOzMfscr+zwN3pVia+4YNz/nR9DvFgZdiooHlymTw+PWR+3/A7fn7uk5xcqF7zW39hj/HpTopKmweTYMhbh9l6KJavzRZjYf6tdnEF99Lw6I03Ykl87iULMKWm+zGrrwtWXFnsA55sb1pAGj12ZWTlWXr8N7Jguvb2M4hSoC4ub527tNRmS8MfeZ5M1HxZGx/+2f1RwgX1MIq7TzQIuNf9Wq/tomi/6M/P+1MH9zLtzed3ZRBymg/bJbi+tVFmGfVK/Jq/4Dk6DI3m5NT/JdP2OPranA7a1L188aKB9o0vjOJDoLig47uRhzQxO355l9ADP/mNeB8C4BR/Yb4x2BAAAdS/m/wCE+vw1ei/fHECcPX9aJKBZvX7fOJWUw83b/3w1FhknTkZIyCpgNJwcf9x/4c+szfohgKFCQ9ly+mX/votGQpV49LtXVNcy6e3HgRS+C0Pqa64+PyxKDp5XkSvvRoj5j6+dTROgHAl0uzAFmD2njkNsnjNxSCzcelrMbDnD5HX13moffya7bpzD979E58cAKT+f3iDYhbFe+Qnf9VB28H5D6KxiXcvHxiQH3zURx3GqPAD8MNwJTcm5Vt3IqLAVoe7qMMgbmoQcVM+HNc54MRmv0SxRHNJnO6dSW1CBZUYUNz9goUS/JN+eFIUpxsE5F6EzX4ow8zRMqLieMrcXdDSTheFmWujT1gwRQ9+zLNCQfE4AhuDOlkFCZe4RCWYOLMA36tiYcklVjzhQJly9Q/fi1WKjkfjElG6BuOtHDvH5mQi0HC4QtHdhUuZOIjVnbdPppA0nQY6pSIqTHFHd3dgIA8E9PSL4zSpSWnYvmUBROonGTynJoy7KU+vIQj5Da96lgv30YdkcJ1Sx42k9AkL43cZm3IBqVnpEmAirhbpBHIvNA9RAPVomIUk7a9VcIrN08+WqP7QTFOmHQ5VCONpBEi29iNcp2cS3f5CjIQ2IhGdyhTBkBTrAsTfYK1bSSpDuR53BuhOQQAuAf0dv8bjeiITIpCalaQCdBvT+4+nEHbPzxKdUzqnCBVOquZrLL11WAsM+JoSMpi4AqZjTxHQXHJrpX56HMmpcxLFZa6LnsqvaboYaX4OUxXMMALuujZSKubo0JcM6hGZc9smAA+mBOFP+O5xR2X/J9+eXXBwZ0A5ItykpEKUtfYuEAiMCM1szSnFUW0b+S0vZgGi6QOKs4bOT6Nnm587w9GAiimHIMBtBJBEudO1JOSuHrYZGonyJNNBypFYd5mkVtSnUoNVLAk98geeEdjGQFZHwl/zp/5CR0wehCTK4y+TFtDhja06MY+6dfJEUGdSmD7aMa/NZn8Tk7/Ds/codY6EfPtsEHh0tIMBuZrz5s1JNA9pM7trhI/2ugT9//d3P5N3uoKanV95aX8NSLHdXs9APp0CeHs7FPDp6uAaPQXQ3B4qOA72dgTwqx5OAMxsMotA/2QzseZnX3nijTfWg90e7vq3Q6Y8YFFVaxRVP5jKJLvEeXi8yzVINAQD8hPznKhfd29uURQfKkxn+258R+wKQPSWNm82l167enOTJUsW5THfbk7cqr30xje2fXlO7eDcyttGDbgd3/j4T13QfKTNs7McPLq693XzdkEKzSsYbwLaekCbQE6oglq/TBfiQ8PdYTscuT5anl6Dr85vc1FSlZj2ll40gNZXmpbGh4dLNuTzJyEZFMcPVqmu9e1AE8ZLoy2DVpf2hgU8vNkX9u7KSUOXvkDnfsx/93RzpDLFg81WPeYoemp0bjWAsW1Q6IcDqse1B56Ytrl5by60GFQM9dRDX/JvqAHUzXR+X4fqU6+7+nkA6q9v+fj5Rb46hDs/5bUJNCd1/fVvSlRnx/rLJwvMa7z41AR3tb4uv7+jBSNtf2M6kPPRrd8xQ4B91qhSNxfPnyQeSmvy/CKatRuP/qtro3D75YMUK7D/uq/FCx2A08oTF7vQjgaXxhhmF28OBaCtG3upkn18+XZYys25F6YJefToBvuFa9+GPx+yyMdftC3kLtS/h3zxEZ3LzPZlUyq7WtFC5Effl193gdIEWOHlzTmw9SW+V1AOd9/kkCmWxfTxZ0IH3boK8eT1mxZIGlg8fupqrh2u/JSvm7cMzJytD+A/8a1YGchO/MHYVpyP5eaXe/7Bmwpx8Jm/yVt/g99uEnH08ls7ZL46W4+dU2GByn3as+dXmE8DKsDk9S+LNFw9fE+Nid+e168nqq51LzyaLYDN61c7N799xhfGMuxefLlNBjz+9COrgvHVs1etoPpjf8CnGW08+eANFNM3zmkK2MM3n51kk+PgU754taMHHCzyEJTmx74hM5cZIMWXJ8hYIEBsfYm/YuYc55cvJIrn3Yc+b3VJsHp/VO3ZZunq5fsfnNuzQN2uvvVrTkjMo74ZB29uyeB03CfU87DmX2cbBYbbP998+CbG9d07tSKkvQ1GjgZcJWVvn8zmBRACrN3N2WwQu7w0HlvE9eNUSX1d2qJ8c324kk9PdnYGCRQPbrcC7L2NJSon714cpmbAaOnHAx4drqaSa3+mqZ0inp1d6RwVnR+7cGW3WVteWBbQzWYhlxRlA7LKVNDWuxurpNSTlRYjLDDA/Inf4SCYtJVdQLFIDOCronSVTi2lokWD+mYwXootmlsex5lbUEz9xHxa3I9DYj1sP20wHsD9F1c7FEUaRBJJzPHegpoZ82pAlNp9K6a4JIDYpBCrOCnVPRztEGOSJOzg1kBq9PYvMagXTv2ogLtUW8BgBxV+vcOdrgX3T8iWgXSYY31P9wTgN31IokEFmXndz90gC5ZhoZAdbVG9aqsEuTXF8WofxPWOnf5MT0mD0rU4jErGg87IgKulUWxoQFbLvLuJHoXhINUdvC7Vopg66z7AWrUFK7bzAxY9dSInmlEuhBa1qgAhjnqk0EiWgbJUgP5YVBVOjRHOnQ1YA0qHSoliawEGLZHuL4jS+68KNkVhhIXnstYN2jGwvEapbQOY1Kutqj02E8Vxjm++KcAg1lc7hPtRFwnsgdHPFIcp50RR1cDDSIkzqZpBhbYFhh4EOkGCqWJuCZr6uvbXlqku2jANaB7cDWa4oNiMY8ISRbsLcpXU/KgPTUmMdA0yRQMOVsm9/2Q1y8MkYys5gZ2wCrmLTQSMI0bEVJMXbFS4ho0KvZNQNXjDguH+2rV9BGAB9qCd4m5pnve0aVQYhfRZRLoKBIb+usspqhoUOEdh6jY4KkkYVMGNbRmbGPymZ3spSaaolBvFHCwcwCn2kbBCUyev8XhEVawEXZwHtUFWQXLGMgrIVq7dUjmkx+O+gdfloTJFU26KQlGyiE9fA8nKORqk2AYPiE6SBbhxSha9hYfd088iHATSvQWq24hYklS2htGzLJtiXF67tpwiokXd1tMem4jiOE43cvQwtOcemg5MprQZNm2E0TjVzHMa3l1ZSb3oRoPsQhoMRvbgoP51T9Y7CKPLs70H7qKaYQQIu30DKotdvXM6TWFuTmF9vYlAzHFwaEy6PRwHJw4f1HkON4+vFcz0wV4TkzWZxJI5Wv23zZJtkdJjo2FS6p/s9u2Upp1EcXx4LlioB+KET4t40u+nDIPXveXFClbdtNuyIiIO9lRSNMPhsIQF7iei4q2IAaFNiub00K2YQAJwFzFAOW1sbA+s3MwODlK28vhBsuZHs+ff3O96hene1AKRllazYm7P/XL5QE4kMovjJy8nmc3F5euYk+EBmFiiLN16NI2GmtvIz13clSHF0cZIbfZwNjxpuzA+d+FBUJXYv3y+nwrd4QtnYt12K5snbQXhMoi/7nfOJAWo661HD6d91+efP05Dcbix01FMhzcew6KnAifrIHRwMss4DrZ+p8+rTgVFPFnvm079PNpqBj0EcXexcYkMZLqH6i6AvVow8dCj0ygQGNMptDScFo8mvCzQv3lx1LlNF/YS82q8/cQPDL3U33iwlSg9vbQTI5ze/haECJ1bP7mLFdbvLhiF7bOWTblTWz/2jlPEnBXDc+/HQTZoOD3TyWLz4GqT5fqN79gJVHTdf9v7E2RMc+cdl0Y4b94dxgqVm182m03C6sd3PHMnyeHqFz0xqNWkf9X3plSr7/h44V5EL16l2L+4EpoUdy78eu4hQ5tuNpMgY1bfYypvX25TSalj/U126WmK5njry58BMNDHAOW8eEvNcq+8tIhTu/HuB9K8QDz/Ew6Te3h0+ugepenOozuOyXc/erFLEHN95Yu7Jmt2++D+NWhPXr9OVbX6lB99aXfguYXhB/Dn53IH0C09NgoEmtffbQeNBx//DbnUuQLdwS/MJ88SyOGNP+Xd05kTj18dzs/mU893CPCHfyNemGzE2fFv+c4wFKv/3RtlfE2un6VqyPu/VFYsrLMfxEoScevWuVRiUfTiP/grcPSg/+APjLF6+fLl9VjBA/HmaRchimWZcO6hjQhm2aVrUR0CaSCmf/64DQqHNy51zNFliZtfmlLsQTq8coRVuHRnhHP6LV/+5kxbiNr7O3zUubZNzeXdJl3b9/H5AyRUFmP+8M++0ybm3raf9KVX6wjy9FwG1B5cXpTi+PM+8yhRNYbP/2b0k3GX73x93prUNbvHTwn3MOCC0+z81eAstXrjF7+A3L30sc8pyPWZCz1+wGtDHStIH5qzISbM7acORolw+tgGKkAOhYO/XNY7kHXlqT6md7z98q4KwjJu07jpEolir0hKON65FmZmGd1rbRHoKuylCeTZQd9SWhqMZVVTKUq7Z8G9BoNulCimjVEnwmhn+MsyDeBwIa1eSpHUb18ZltHuZAaid9bWg5yZuwfp5voEwGG0BIKwspLpSFvnBkNVcI4XDwJFb6wexjqFTe9a9BRYBQibw2HMQFrdGw/6HmyfLMYU83Qwwgg0/QXmQ5JdgS7cXwBEuzlsDeOdEaVOYOPd3WFCRheHRhU83JzJhUQEZ8ca012rhZEhClTHxDBwxsEdEbNkQwRaCxAh1VSPWZ0Mdmwg9pLpysgfYxbuv25jNgytIfbVpdxhUyr1qd6ODwPzGtphkwAk6hiJtIDdjVKmChq2QwvSjNF4FJdZ0zAPKxh8TSAIakTE09SOs++xECfDkJ1qL38upWtL7zRVI49bAEOlYHe5zSpTxErSzNhE7TaJytLQAjAiYmgNkKY5GhsVQanFEwSWvBy9DUQMml4/yP1F1R1ZCBkc+szR1OPTkFrZKIF7taFBZTwr/Kw0HXdj43Y6GNSInpJGlRTq0CLNg2N2HQHbSknGSrbVzkZKVE6OAM4h1ZFXBUaOSeASoKlnlHajpICGgTouf5Vnny64q9U24TX0fHZEZdumKHJnUkukNOWB1TnaBpTCUhcrPZ1GnTGlxsICQ9q9PomIYrg9tZUmAqc6ajnUAwwd+Nk1UB8O6fRoSTk62hHUn52gSmnnzHszI2QQsRLNdp+qXibfeqtqiMNHt3JnyoUOf9QPrUQY3b4qMR8+tzSwwAkBShqG5Eg82GWOWj3KBo/CymaAmLq9UZ2rOLUXwWiwupQ7gCbe5np8lo3TPbfE5qSPyuYqem4dTpGGuyth+VrJ1taUiQSQZPnOkSul6dYgSaggydCt2f3ss62KonDh6UkQYLGsg+CJHLH6IHzq981vlACDUfNzPNzStxidntZxEABE1SYcNKhCepGtC59nCWvvKKMewI2fWn2lnJ8+YKCpPXggAyiCACMAMbk5pxtbZENq7owyCC69DwpCPeB4YpEY/Lu+8ZzURiHdEgLSlU9vpfbK6qtZXusH45n3DKz2Vg4CBA9Wk0SpUVsf3Lsg1CunP/UbC5vu7uOgOnMyUBS3zz6iIKMOD9fTX3OG6Lf5BX9IPmJuN3QadPneEmB65QxOzF03L5o5bn3mxQZZ9ehKTZ9efZfjN77clyb6gslgaC89cDYACEzFNLl6MJfuwWMDAfKNS1hm6fO+0axRudt+BQaWx+8178skG7Xd520YFPc+84cMk8KNB68KRssAv+cXfyAJpycfra9TTEcPHgSpBEx3oc19nW5/BH5BC9RP99heO9fIKoLkuw88cRAkLIM8uH57hbVff32Tvr14tJnWFiRb9ewB9yd2HrsRcwsGqUo+OJnTuS+OjTHiwWEVfsuH33Svr6jJ/CWFBrL357zueiRIkg0CE7Mcbw4xqIe889i5AaAmbZxiw6U3/j4zjZU4Pll+Fr8yv8XH/uhsQ8yHDwROD96xLcH4F6SOwqDB3fnCWZTC6erTz5YsXbqzlFLsAc312ojeuvRfL1r6wGAQOOyfw4lCWLq7NWsiw2xwR9xqzVLH0yYmgQwxz6v+YGkPI+ZutVFzOLzSlKS0kw3qpqv518qr/c0mZrBqz04iMn3LKE7edF1UNQ92WoGiBrWF8OGTuXEF5/4nPAtS/nnnewSM46DrADy6suuE8ygkI5bTl0JCMdfPUqrDoxjpLXGhpW/PdmtpCd21uveFV0VBrOn11DBsdMm3WXKsIx03vcqDO9jqr6slehpViMPMHPOobSno1VH0q0/DfaWUGPDOzEHCqB/AuX08VpP9qc8CaP9/+WoZoFNTpwpkrlvAWhqU8JYFwBC6nZAg2Syz76tRMMrZVgmaDlXBKeXc32mvX4yiz16KDzY7FMcHkLoI0DB0NXh9B2sJPU2nAaMqKNUFgankV8e1OaCa8jVQHyK39CuWMbUJlOhTBYGxKqFnBUa8CwSopgPUy6YovUi5ESCSKLe1PD1NMkYAaUTVZNO/Ej3dBTAIO5miX5CussxieK/xV6SNevUWH+YFIBA9JYZVzLO0hH77GKUtW2gIVEkPieagIdPw6KFQmR4SDYeq6WFywv8n/H/C/yf8f8L/J/z/H/H/Cf+f8P8nzzgAwse7ebxXxoCh7SOSgMPHbxkdhUBAHTLVMQQEHfIS4eO9RNUEgPeIwSQA0KJfj5D/eopGFHvByeOvtNEG5qe/xubl8Dzp8xRKzrB0Qpov0IikSb9q5hbZl23UH29FM6I0YopGBo9ZXNL+xSxFDEvIxbdoALTF+zb36vX7Qz//aS/f94Z4/JU2oM6+aoAMz2Pj2xVukWL1DQS5Aaohz5vzy1r/5fznP38za9S7KAaomZzGqHBHOwAKdSXHQ1RFC5dUd7/A6KFcVYCXbJs3mXnYY06bV++imI6FRqOxXY1wVANAuKNcFQlQZ7QCUC8/IiSw1EzJKd4Bqi0862qeiHuMUACgOip5F4H7OA1VIo3GETWBagIA9WQKCDFa7RBXraKaAAy1EYWScmfkiC05ojCWMaMQBoFoX816XmUtp5oHx7jcnxanxen/91DdYKWCBKqtxnsBu2ADyGA6qQFQfKXkRFyivUPc6GaM5nRbCqqZJmq2SYG4YE6bcUICAOXB3by34GY7EoumCZy5/DXgXHgFD/yES66ua7ygWU0lX/OJBtHVKlgAsAWT1x+VbfnIeukdUqhIBGhQhqFbX5C6qOuFhR3fEqAWABzp9gKp2onlKdZZru25r5og4GyuycN3aEeWYEYs6CC8/PmLyjecO+4eAixanppFgIO0yv8lqQlHd2DsKlNuu/jAS5c+bVK6CdYky6ourv32f8b5aezoXk0ANIG4CehpgPB0LcH4BJZvnYMUCOUDfqYJhJerKmgw+H/6Mf/if+//L39ns9iaVQwEgL4z/2ef+4//2PN3t/0BR8ZoDEVVS4438rdH9f8f9LeUL5ItHVSn6lcx+xO68q3vf7wJNC5PUTiBKNwxqYHZszECjB03eBVM8XJ2eRSXGoACAAnOnGJLhIiisV6C4LKmoBeWwb/Y/99/ufjf/mXzf/4nse/Zn0xXkbDbHX/J+f/PH3v//o9XmJoF1SoAFt5wcGTuTf5z0/7ViW/gCiTCBJo5b+Zcvfxuy3/+7YnJ5QkRwjEaSOIdk9CoysAfKo4W0WwAIdGLvA/OaluSx4pACCwwCChg9xOf+FQtoIwwAwBBqBUn04fJXNagELyAypudeyrfU/qjiQexKLy6isZ1S5kv2p+84R0siy9XMXpGFs5JhXitF/lSByGqNJgJ38z3M2V+b3335ShSzaqUgmkCrWso4CV2TNatI8v7T1VjaAU0OWpI0rrNfCR3mofZgsCCbgNAVZziofve06yWwxBq1AyUfjZHMyDnmmsuWwA0dYT0j8r/57g/IUxWbSlIMMO3sx+Ibda2Hq62oQE01aLw4YmRuXjqObNQSKoU/SzuSI69II3q5Uft9kfCEmRZYoGYhCxar17SzZkz4Q5HylN+a6RTvDlEo11LzWloxnAsu3nLnOW/V/rT9p/Q8Wda3nSHofpNC0GIGk97d0b+WoP/8/al2GGeSBzIkADBEBCLGdx97Tsz+3OQLycdVi9LCmhweJpINa68iy74zDRhmb0IwXDuO8XGgOaThd11lsRVACA45Rw5Ex5RzKg6mEBb9GIevqCWic+2GLicVhERfcpFhbgwT+suY+BHXsfs1WGbkcWIdVNAsLKW7Gg0Y9YF/Og/7sf+8fN/zLpuJKqh0dbVlbvNKYZzf+oH/9+48P+2Yfje4EgCIRIC2M2Q82bTf/rtUf/6Pwb+51vw3t2aWmYqabWQaIimcmH181w/+39+7pw5QeTIkcuQ5mRR+ZIKA32LVWOaGLLY1gP6zl/DbP8dMTRz3BeLoVHuAxC+4Pq7pREsOVyhKYCj6jTz/bPqjLU7IHD5CZkWqDj594vHzu6Y3cGzurlTsb9ivh66x/qxdyCnRder2Yotm1zsUNTgMlwdpIbeq+/7Gtk2LGm9GFBgkASajfSfyx6t/1uz9u9KhFe17+NWcw+g/zRv3f8//mPbf/574Y/rSVTSwi8kI/H8kRVA1T/E9t3ByTqlDrMCXPYbHFR51GDvMLGvkQSAKBY/RGtGMHaDl1XFhjVQACjMnry5wYpbp1qXF+yb9zWF5X4bSo8UbJ5GSkIpndoW3TnZ5zP9G9Y+HkDYwo7F0e7Xj8xzgbXlFN/a9wBhLqFjpaWaCv2l/YXMuc3B89qCUUAzREKWdBf/egp//Zx9cbWxYpTCvqa2X9UQKYN2tkWnTElxRF/mmpw0aEdEq42aUhrQSgFJdRxguZaAmVsB4GQcTUHhcqtq0dasR0q/+W5f/tHDU4+qyofZ7jXxxsVFt/+mB3Xyd45hh2MJjLCoFl9Ywa/m53HLmWNCYTQvE/+l+3usQfbPy/RQj3CmVVvrBpKI5VF5L3npvphlI4NZYSVw925WBfqp8ed7TCftz8sXp7C6unpZajKM+IhsRCBiuUENKmyEaCZndlMFhKN0c0mHrIAaBWgg0JcfCb/xEH7kZdr5N330FeVjOf/2I/99rBta8cPLi8vuiy/tdHvt0TscVU8Y0IPuMccUa9a68+raGEgSLfQL+Og6kbnveVoDOEawtd+9EzHdXL4VNMDUFDOk1MpxTq0uukWgBMCE2QJgwXjVKoA2WLQdoxtVY0glte+ZVgCU1lAIpxuYsFIAGAIAfdmpVgHsm0g9tmkxH9aUdczfkV4O7TDDsR3tN9ndsbcZyiWX8TRWdjBamV9xx28UglwMn6oKphloQlAhW05PHzGHt/LwKoQAoPeTatZpVG0u88VZNSUPeXl8ZbrNOzSIJLRuN7C9BzE6ScbYrQClMZlt6MW4jfG1OiIIw2M0Q30yrCoA0DpAqHC53Sfh2TXiQpQTF+29bW9pWUya3hyV4q8S9YKBsG/Hrb2opfSOQ0qhjtXTHMlENsYxV0xJbOzatRAQAMNK7VH38R7aVoprVAFM1eoP3DJzkAYsuQGJrvLy6fO1M1e3r/6WPrL2+B1WoDqBgwcPAqgCyTKmqmi3gSpOT6iu1BjQJBDP80y1OkorKIy/rGMZ8Iana1MAmQMA0GhcOo2xpqqoJhMjCYjQry2udSF7UQy89zZ9pPtmtiN8i6ucxwkGfXrSaMsW7cYOxqf4xalEZseh4pc04VXc4AiqrqDCZrNdD/k2xQAI3NQQRfWm04sqkaMpYIpEgrC6fN0ealMW54jFYd5MIEmSKkYnCVBFW42a1IYgjQM4coaKEAAYREMJdB8x8VijmahOBwA0AK0x+Q1MMKkC1YmNbm9V//6lK7/81vl+nc+1xnV1Jyirf7P6d6oO0TPIAa7a08kORkCVD7hLFns/6alUVjVfNaE0lAZQ30OC9FMBBAzvOXYVqyiMDigmawCmo6v3msU9R5ht2C83CaggMDGgETYwwRDbXdcYve+gYiGtphVCiRAqTFwrVHEyBDQ0oHBpSoBwHOxD2EBSbU1sdRBs2ZbN+lQ37OjXBdwZt+X5I/7ds//9LjPuYjLTbA/bxWZqOxYFxsJXwZmq39gc2yOfP/i7mlN3AQxqjD0znRwCkFCGIbfjBxaLjd/kP6rztVJnleKng2keyqKxvv1rSq2tc0aUT/GANcDqGEDUTFj5nNp4LcRAXAVWx9MY3TrZftUprfXi4j1aL9ahx9MaepFXVYUxtW5qdSnIBAFvcRQAEQCI0jvypQFEJUATEGQC1+fW5yV++YjLjfN69445rrviHuha+/48f6cDpBxjySqtsWNx+C0hCreb9srOJfc4S/78zmPXqvvHIghMA4uoJUiQaH7KpPgxW37X5gqACOHV0K4xkCnWgTWgTw73OMjVtdsEBAsARJCAJvtXIgHeyMR4TfhjgJcGDFGrIRljNIFGA4Buao3t11y0VldXVzHBZqi0aoTjsQYaADMIbkPAI44ackYGDYyOFiLzwgS3eSNA6RpqSEaFN3fKdSMb/LsvLvnJeX72HvJUP0/jvc9/L2dqQz87EanTLaV3LEIYqPR22vczM8C02XwjTEVNE9AaGhpQbTCkOIr0Kb1fntjw9VuDEZe0WHQDAI1IczLl99xrOR1VF/InW89dYV9DoIaVBlabgPsBr5cKs0tbw8feYIGis2eB6Zgao8nBjju5RRALqJuCtGrYbsWdtpoEAAmScCLbzRqN0cF+70TmGK0tnxo5D1N6cH4GYAUwu0uEpmPt5ES6N0vsbxhFYw61BKMjUdhzekk0UBauvHuL97ZmGe/XD88cW9kd/mYtqOICOxLrUeAZkZP56XWc3sEamTbki3UYN1DTyYnZKgVVXrBMla+l5y454JiiQ8aD8tC4tHMXPRe3HvG47JOz9tZvuIHlLC2zfc0y3tn3OPf61HxiT7kzQ/lwR7QW18w5xtKylMS0WpHzoXXlHngHW/t8mFd5mZ7NZtVv2V/X0SmD0P3Mbb406emX9cooix/6kXUhSmHAVkkyEW6371WY5Cm+uLUaTE1N0u7duxUQgODJk9bK+XT/mYH+fpsfI7KohCtgVKsFzPDQMDkmw53vu9fu3K9m9g9Uhqv2BrXjLAHAgSiyvb28M3dyR+JxnjYYca/ufVdvFcOPNjqiAwB8uQIkyY5AY4ZnTG5zOw26mZ7Pne4QaDwVK8ByEwCmVChD3lpFxBxme7YFylFRS78Pnedw8cOMognM3oTZvUosy0zP3NnqqDsoj36TFxnk6zHulSUWvr504p79Vn36+K6hi0Gz5Fau1FhBm2EQR9A50bXuOmYckeRI+kXTj4xzRIkEE2xg8ucAgEFM+koCpZqLlUMvvFuOiYcclaq+ze+1VZNrQAMtnxkBvzM7sUUOdu7XXld0/aBtvkgYQA2j7c67+xOzzEQisAtkegMtIQVaHbWjsSjmRG5jO1OmciSHiGYLMBEAy6NYMQWW8K1g+k7NWhIZC+/XPMJ/2ZrqmJM1eecGburT1Zuqodghc2QdPpfKZx4z6APy+1n5aPkEc/YvP12w2ODifH/kUzyLXdX38Xd3n9Op7JjKqeTYUjij2EYYCcs7P3zgbpbDz3Rn1pjszD/asM7NIWP06litxqXQQri6uro6Vr2ptmcFjcbLtcBzI197q2sjy/mYUXJXB72Gk47bvhDLAABmlAUKqKQro/LuIh+W//By5S6+XO8sR5wThs0kBACz4sObqblGSJhCt9gyCTHDlzschYiNoim8rOsQgGoCjcYohKidDFffclvlsbie6T/Pzefdd9BpztOpkmViVre5N1+1OSMLsfFaPZOHJGbYJwa7KsdYXiZ8lg5kRHxUUheFW8uSIwIjMrE5+MIL+yGi0AhUwhdkYiQ3mLO2OY/kqlT+2gPdzLm/3ON9u90ExqWBOSIALgE0cOkrXQdQ1/qeiTQwes4H7gN3HPD8kPd/2QwvMYOUldUd9fT6m46/t13JcM8MIKASlpkMmMLax32oIG89c+6oV3TxH5nf8Ye7Zo1mGQgBUV1zTQBwCZwBXo36coLWDkVAWFPKqDhqghMGmwkIoAEgBDhkcoVQ1c/aM3LWJV+v8h8/M/C9U0FXnCHUAaDaz2WLPWvQb9g7CIkv7305sfMJRySj50jNeZWONn/2Nu7MOqX9W5aUyfGVjOd3ppEf1qvGnT9SxagRxVj3FMfDhLv44uYSTV0mzXo67LX2r8Eqxq+iWp08pTDRPQQYUggxdkOC+v6heQx3edmOD5PLS2eUCdhr9YszF3xiIn8gyhuWEywr0fwqXsl4CC///JIPimnHtx2/5+ez9/fP9HtZjghDjFYMYoIaOyJHYgmG9gIhlwdCKYBkFC+oQLIvgesmvptNX56Pld/3m50H3vZaCwo7OIlQbA7OE/e50UPDt2/aLr52Rt656jMzy02Uv1iYx6bFYLE+ey0WCUdy3ZabLBAzghFIJnwpA3HD4N3hys9/q0SE/JT2Rn13hl+MeJeYZH38pYN85+wsrwisjhWGYVgNJ0MB7ekz1bEawHSbI1CDcQmACrdjqq0+H/2ozC6NzPR62N1860+afosd2CtUI5q8uoYGooBRtPwSf8Us8/PhuDZzXwQ+v8u1YX/N3iuVfnUTosCYDWBqB6aQwmQPdDNUeh8TQANjJOoEMXv9swf9cH2+f4Fw9zfoovNvM77Y9g3cPolTU5zO8rXmvdLePNtPhu8u5vmbGZ6WGbLurBwP/Wl9z8FXpel0Pgx7bScXfvOIiAFCi76Dt8U9NGHrW+6OlVZHZ9zAD0kTNdzHQPmkilM5sR/Wz2k6fnea2yzuaiyAiwZai1SxKmYLTIXbB+w7efLI0uIigKSuAQUNNLAHWqMROm+XvzPyB/poI+XNKSeiP9ZRv9TcoW3WNtY8/OgjITnQQLUe8SqWsai/qytPG1P94aCsjK1nhPuV9ndy9zP73mgqQJRAhNGvBmgwRgQg3IFobBaCNTpJMGa1ej3qUh51Rzx/HKEehg1njV4zjzRh91gd84WfroLR9biR7pzffkiubcW2na87ko/KwwDt2J8p/9IzSvu4eFnMew3PrlnWKptjLiNRRclULbyaccSiXqWRvqG9j6/l8FCUMPdn/KQSyp1HbRO9de80fOhBujG7jV0CYnQjnkKtXm9i+5XCtFLQmKDSGFeCsP7Ex/zTP1307/+xbrSO5cyxbEubVIoYm1fzEup0XGU5vFYADWdrrDrEI4ZmTsuSJ1KVx4PDQe3PytU/xWpn9535aYwdjrHjMnOwCKxie0lE/mwDD4w25R7qlSrPYXfrJ1uNrEWBGsTOsVkqMs6XOtPhbKH6f1DcV+ULIEPejJ83Hqp8dcXHptWQ75zKhx24K0U/pE2LdRam5NT+WhJGoYpVVK9RxPSKzOKpvb6uOaCCWNbIm8G+velc9vmH2Qs5zVcrDbQaLWBqKsQkqz17MHa9rrCnOQE0fOD8wUf+6z+N/I9fcqn0oGMrnzH8uce4i2Mhxd1ywiUtBaA5fGtPFNOAX1OgaaQ1uYA44mE5LspiPULR5IuzUP3yX8dLALM17ODcwnZXgaX4xoGPth4N9ml41oSm+KhUSTd/PEc1ttS1PVXu2D3vm5aUS76r4Kv8RUi5q81d/nDoeYy8NZhyRf6o4zKdZEKjYBe8vNq8s5syLUP8mhuo3qO0Ah2CUxT51S8RsUwR0qSkdaVEDi7SA6JcpIL80+vfyS6IEJCgAWgdURhMThgqAFoDINhc1JhgA3MN72bwf32l//z7kf/z1bapz+XI3GMuEl6RaYbcWIyk6YJx9oYzfJWAxRxL/D58xBVDM6Qptd/tKqpCNDT0TJbuJVm/DMZYnAEvsZ3LQAyAIBDuMDSJrKji5NWcPRT++8JSsO7stVTeMQBfGB62addqmpFTotPuYix7qOT7Iap/hMT+N8nAT3kD+bwKrEs6JdAx7t7KPckvqfELQcTyVt4+M/c2v/EZjkUYv0Op5NWJE3tjK8vEFDN4i4wjwTpxpa88PXCxlQzurJMPPv0b/JIAA6M1k1F9csYdpTW2UwLnxpYschbegso/JxBXbMEazRDu5bZ82/PYCwvcqbQCcJt/zEcHpCb8BBrxrluY5Y+cror4iCHbmFlPOvaLXVdv4mJ5PpnYDtHVqgymIz8s4T956HTK1RFmkHUhGaNhAW+i+apYcUDlurlbJjPo+D8fzgdBQPAkz7izCrMKlF+UDJk86hzmrhnDls8NGCfWV9PO2ntSJDVlkZkGRwqsBIXPomVpOHRq+LfZoZS6PsNa+2js9lHRg43czg87GBMQaDRaABJc1psc3+TeKf9xO9936fev7OPuv/OHVH2G76ot8fpFnKKSZdh7p3ynqrTJQEk4PMlbACvEwE71iaHAx3IWabYPilhd59oflI9+cPmm0lyfmWe+PzN7qdBYXb84vaPVQu10YN6q/DpOt3JmvYd1yTsG53uT5OUyL256NRWS65M2wHMD5rNvqzT2xQ072fpuPxCZbfnxyNOuq9fqhF13UluKr+5IxB7Fcsxtf9u66GUe5OruWlmABoCD4sikto4eQ18042Fb15nCyjNYwVKej3LH221D/nXzOT5oAGgkQZIkQDIZ1Smgun3hgdvagaH6/2c//J/9/853X/D//ev6f/S946ay2MtZYkEKUwLQpmqi88mXwnZA19eHe4FIqB98SXBxM6B4imfTPOozM20hpLuc9eOH9DZSaNbNuZB3epttWtdzhDFZALSAGAh3eFr1h/IDf1T89aTv/02s2XQK2+vdRmfhvpMrr+YOr5S599ve4O+c539pHW/1dgEZIm88qgmwweCZja3CSffxmssMYBdvNJxp7tn7PPHmt6WXWSf/l33uP/kXc27nm4xVByu1hoDyXjR34X/Ptv/6C8Ujzq938c9nhqNwhrL0d3KDkvJR+lyOkAAEgAYaaAT7GpNSZYtqsl0hqnzgx750T215sQWmn9e5Sa5HbL9FbJ0UBXP4buYxmNealiXXVOvymdrIPPh6nh4Csc+MdAZalWEZlbSH/CnfCjmK9vIpwhVWcbil98ieDccbGrNkTKPGQPe9vT1AEuXnlpfccvFnDe43E3SK9bdNv4RklSwJCnQsrE69+q++cP+ztf6n0eP8P/3fX4UH3gGRqYNMLAmWZ5xexQOelekSQWg2U7hOsdyKE1M8BPeW7l/fj/tX/2/5j5P6RWNAlYZSIBDyTvrXyv7lW8bqExd5KvNgEiCpcZpbpektew+ALr8N/5/8EURChLjMJ0lUnv1jPOcaaWyUKzm6lQesg7hatZisfW53F2uEbN7xWBxrGrwASKY+cP08zHl64dBmwC5C30jFUH156hr/uLi4UmDP5On0q/tlul7vVp4msMrVT/WDfr4/iraC89dre1md5Cha7Hrq2HXceVZq+RD+2/P8T7fk75f0L4XBlAwWDs6ChJhadHL7tdltPGU0PF1lzU+LnsojQdxONzgXbGgN/o/fNv3b/7/yvy/5wl/wJCAZAvAaY7n2Hz7P/b/+1Zz1WM4m58fLKAEiOSTFrNKqn9PX6+CW//IrbXyyZ08DSZLsmywGtd6+KET0QNnlZFljcWj93MZrQxy79zp9gNFXv5Zt94YP8pE3m5tN39/dffLnwkEAkPIlG4I1WWK8jbNt7/9fgfIkhRzPKAoEmikW94uInja4xdK6ryVWlq1k4Q+c0cjszbNpjw2y5TqS6dDtGhkDK16yJV/x9JN7RC//4vZT8nb4GonKD+ZewFb7KFzmB5LQ4hif7VLmSoy4Z5Z5WFvskHxyCvSGP9J/43j3/9dbXJd+mtr3aYK6qQEDuD3p4Zq//8GH/j6HJpUHbikDYJlcWobEGsmUNoLj/Jz0WDa/TXAJRpEIgsakaD1K6+0JEQUlM0wNWpmo49i6ydzixmDIoWbuKMfE1ePpbnWshx2jkncPux3F5d2KlxFw32dlTrpz8dZb+Piz+6ekZvqeu5gTwWQPARcItfXAOlnzM7mFTL73P1Cy+ib2pG/rUR9sKXrAhcP8tsl71dyiUjOGrcNZyuF1t7pw1NNvl/D/buLP9LL8Beqwe9gOkxoIveDp13NtUoS4WeAecBKsshcbwFcY7b8o7y3X/g8ql3EcMsgQaxoKEFBIyW1hnqEUd9EHFQ5/6xhFmvTTOfIDr/6I9/UqD6wSUNO4lDW2n6BR+INL6K2Mxd6QZ/48jduCHJtSqq5Yz1rqywwrdN/Vpi6PYhlvoEhyiBAgZVx8Wuqe9LzXzOSnLnIPICo+SEYaUxS7wk658FH3a9PtNacePEyXS7spU0vJRNOJvHwfOf/1Zt7S0/NWR/HVqqlGRLxqA2TEymxneq/N3YGF3X+7mDgfTNEO21GgkLCx8DLlzzhENLkrQ7JeDa5nXsIc8Gsj7uHO7sn09PkcZrvl68N7rmSs9rQC0ODqHqN3fmF+Jf12Ze/iseNDsll1auXAKSpkWTFm5S8/2W8kmMal2ECTRMKKxvaQDJUonOytmdLb6bM7z06btrGsqlAGzekznaIHfdjwzx7iURk5T5PgKCQFhFGswrCr7zwljTHc2KlYQkdt6BVCZuiojTt/r1isfaa3rKJMvTPxlPtwy/IRh97woX2cW/m97cu04Cla8I5SKjRY5vSGnoekvXc29draHHWFPwjZFmMYYIYCdnDV4K974/xza/+W5eNH5PdTcJgSu+QwuGta0yt+7y7exqiYR/HrQUCABjQYCUIAoIIhn7zuIb/zEDWwXxffHjhL+o0iUfsDBgVSzcNeKJcCHpSweeRSwDKFpxeZCLcnhD7h+fI3/kxquNNGbN+zTc1xW5KGJaoGMN5d+hqjlpmzAVgzDchRyFFLbEJf/fZ/ruBvclJmpbNNsrRbV9nYaH1yeVRiWWeyG8HFFkfW78vvUZpKPpsFTmoo2nh/8YoNPLta2WkTErhBEd3msM3X5HXf+qwLP3TszT+r8v2r+8AnB+eXOVLLDL/DO/CYTf3ToL/leK6rOoxh5IZ03JBjBpnd5Fk+y/dmmhzavD7R4d5qFcDhJDCELMxi/ZxOVX5/N7Rd3OEjbog0NMkkqUaYIyArjvSlMblRiFDGTWJcx1CmUtTRkMF9986wlpFi9HWlr3gzCdtiFTQrAYQnOUHL3p4mypV2J0u5hef8NzQFNQGlZOZPdU/z6iVieAT3c78oTTe9h8XUwC2aOdbJovdYMkcxzwsUdDu8L/SWx7KpzPeyqlJ24B6ErAgw5m/2OiXeRd/ZPjuIGYidOYagoXhMB1t4bPNZyR+uYSuvvzFuAFrtBtCmQggq+ZRVr6a6z6/S6BOoZ2+oMfoaMToW1rVGCMWZy9DoUAbzEpoxV9QoADr8Tv5RAW45u/8X2F+V0Ewj3pugCt5EIUV1hg3EhcH14N75xgLevPcAWGLl3v3SocuT3PqaZ2unKU1HApTHj8UjuY31Bc/vRO8MtqHfEeRIuFMp4ryEFfzCnEntQ44cHsbqqFGQaADLvEToPgitrMriT2OZJ2cYvuCKhA6qCGi8NY/HzGOApw/8DFPXAM1pNADoOlueBjtM3TJ3Ovn5ZfuRm6IdwURcItkPtSqiubnVOGy32wqX7ei1fiSLuXcSiUIA5AhcJ/UY+Fj0bXjGEVxLWhqOQRLQIEtzLU9JbY7WFRt+/7qhsAfkzXIYEVAHe5WqH6kFMZYoRdcALLFaDr3BcDEkjGxLvm9nq6HCNmKlrKVrp8uuMP1We5vyWoEMbl1OMCbJ6VhmHeAeZtOKJxw3FHA68Yrys7fOa0iLOmIWVQyq3UyCCwASiHbAGbAlbxmc3kV2mMKmI5rpQ6jSIIZfeG9/+hNxuQzPLjR4eKSB0Qy1tK/7J4Ng5FoM+WG7Ge1VYQJo3plZFjuJpvaa5bpT1HmJQRgdJDhOGYKtA2EY4OReKQqsRPsExxy5h0PtEac7H1kfqci959kx0FZtsTzmFobz5fo8N360uHglA4J7FjFRBusBwuqS0vUZUcqIwitdSh6zgK8I17G47yAA8IIl7TZvrrt3d+MlRvhJrAM9HXG8TBOK5Wv3dzsLWaA+Su1pq8vS6LmA4KjGXdKiczgW7ELhPrIOhbOTK+ZovqQQgGrfy9tPvGq/FCJ4De/ZE7NKV2P5nBc9q8ZXtWPYQZota2AelvYPnKcgL8qO3DmR55Hm+Z9mOzgDVQ0FqTSZyw3R2rs6Ly7+YOgU2qy98nSgKjbJKKVUXR/S996kZ/R3vaGunByv7Yd0ZGCCVIZVIlyuQt/GcaRFeNP1hqlGdmF4KENb4GTaP2IUuXj0Qc673BfeQhKfSPCsPXsUJpkv+OaqPVUCYwgZCBWshoeqCggpCgGAQuPNcwAGb1ghIZAnvJRnuYknJTRkAgCnmIBWgdHc9NwlS1p7Ce930pJSDKn282ZYnyyHc2q1KvTNlMpPqH09xnXDkwaCx4XD3+8N4fnz4w3tv6o2BdynBRK1d2cN+EosI/0Yuh977Eoq4KWGBsKjGLONeh1QCnXMMFyjQHF0Uq0S2F0FwjqUHNLmwBQ1nGYVFH7bGY6g+ZKJZdI0XBYX1xGAlriBBiY7xPRUNQnH2P7k1K0AsB9LmhiOVu4+UFf1AC8EwgiYCqOnqqnq0tVt3LDMa5Zr9hQNDnJ7fx07SCfHmPeLZIrxHHjyyPdneXHh+b4mO7vh3Aws6ikOw7bY5ZU5sRaceyZDXxwXZ30DT+MU7j2ACSuN0UprUN1aiVrtI9NLvAQkVNAvSRSq9WoVVYQRECE+xpJ7rqa+TwcENDQmWykAUGqSxlUgeJtaPbYEfQ+zdQygmgAHawrTiEKtNKN5tayvub4qgDyHb93PMHQJqgkeLJI5tOmXtmWxb9thhytTppIUzTjidv3WcEpdJz3no04sZVk4Kzdxjt4UNFa1ro9Kxhk93wRiFcgcjoSk4iR+G8IjQAgQwOjdswBmMQsVa3WopsSxncsCBrla4VJV7bbCpUvVNbddA9PsbRAztxt6CVjFrUDyqmkgmtYKAW+p6aA+HXmHnDKeYZSrA45v/vclJ6XDADJxDvk8N7suahz84Lw6gEVnCpEvvqjyNXbfK26Ek9t7HfWgfLjm0RdDrtIz4mQ3WQ2Mq8bQgMK4v+0aryOhGBmLqvoQvBBjKmgAs7N8dT2F0wq140m9Ok3Q+FWpz6QODKFjANXq5Glcim0NgIfx7ns5+hd9whPRKEGAehsAZlFLUEOINhAHUAwmf6oInKHDtqYszOIIZWelAiD+zt7UHz7wqhL+rWuoTE9KGtxsezo+ftMiu/NSC/S0X2mPS3DIkrfc3LU7iWgA08A1bT0GV0daVN7cBBBHirV5rs4qh4RpzvJFjUQIREBYx32AXm4zcVbNACtJbVrTLkP1f2B9khGGbISo3jo1VZ2aJCA5mEyabseAAC02LVayyc3DAGyPIYRZhUIdogCiGgAkuA81RLFCXKMBAcvNXf1VYTADPOet3MR2FAt3+4enW4XRI/LoA2vL7nKNpJ50ytgWd3gVhTw3VaJ0TzasN6wyqmxfxDVytt/ypq27pI97V1FHG9BKY8zdwT5fxNEqR2iHLImMd7o95799TiUWjCWz6w0FTCuoNgC0V0gzM6M1NMBq5pjQd3u8tuU+5x99nzPA3NwxfllnFS/ZAnwxNRksIBEeTFgxaQoAyOw1rtO447BruYGs2eUwfhkxgN1avwi1JE4ARKdYKxFBS1SrM/NSEyDGp+xd5lmXwIuIP1w9/frXl5q0woo03sA7caiNL7ZwulMXZmVuWlbFOLO1+WAPZTh+QebgobvzcjOfWxG95UUyLTMtggoAplWkMbZ6B9fPiJkiGbdVO4zCDZtzTfcbfusWGXG5WwMKCBW0QqI0aZasQM3wNUXM5lsr9zzgROv/1u8lgABzIQ6ixhDG1Go7Lm01Kmh3dHe5c2Zt+x8Q+xKiCR2p6Ciux/LsMpZn4+ubzZpM2uHdouLdTK9Ky+/6w4uOd3iVDF5/iJKTwmHvwbdyWSUP0fmWZQSxIFvGuK6e3DcVcZJemFHGd8ld4SFr74DQTQdpiLH3VFfqgNKJ6JE2Z72AUglf0QAKvDx4fy7J3sN3/E+JjbjTSBSgAaUBhIgSvT9CPUhixZxTM+wcr685A5ggvCashnxx6xSUArRujxPEk0GD6vx2TEeARuwZt/MJayK6MlEa3AUAIXdQA5ax3Iqq6iU+9KP9V7KVMBCDb8JCTwkkky/wRmhTbq5GjRWu3suJS6705KNFzmtNQZ3d4krrkOyqUZGHL7mTORBdlX1e6Xwh5giIgHDU2ATsF+40pU1CjemjEoiWHIYACBqlwJWdDGKczHfcB6mGJxpjRmgilMEioJ8uVnHL3LgP72qFdxsZqsvZc3NhSEVjphlRSEIzoKDBGD0OAsTjqFFhNLWMyY39oNIu7vW5Hf3WeYeSl7UUYo1x47tEAVa86Nh+54PvZRB3DF4Fc03ni3LLGTMR42f5WcpMQdjYezX5KPTqnyqm10SZ6JMsyO0p1jnOSzDDlUxby86tbiOX5fkavk8n62TtKAlWsaSGcZMqkn1c7rZWf0knr5L30MQrSXMUABwEvObs0tbgiGVy+Vr/18ihVmMBLR3F4aIOZlX5oN9UQLpch1b9eOnXkHKjOQnqBFDXmsmIoTEUxg1iTFQBgAaq+1AbI5aJqE7XqstjsEouvDnEWGtDpO8+eoAbjYnWYkCUfjj0a0auy9fMMuzv0SHNjFnyis0oL46CWzn+WSg1L9PgvVfm+ue3Sy4qyfnnsbbbgD4zVeWI2VUGlOIlTZ/Dfujsqx++18C7lAxPzNRPtfkQOgL2YXQL5sI9yN/Heec/PXf+80H/+aj9GikPnYYCZlU8kNfDoBmex1m3l9nyRxFCRIBGiAhohHtFFW79xa2Li+1zqXXZnc1ClCBGiGlmCFCzIDsA2iEQQQlRBUFoFcQT0QpANQELodhqWc9ifhm30nJFrA34dACqSim/8W/SaRP66lXP4AiAGg+IYjQ3gk13PmA4Tu11AfPgU9kbLzrKOORwCpFCaVlB4+hheWAGpUlllj//7t3q4+ScTpFB70HtNyZVxY2p3I6xzHF4vnJJl49yZvD9GDrLm8S6rq5npVidUFoxrDWQtDUrDktgFxv8997zu0rvLb6HA39NmkASI9jHlsPDIdBfdfPD/JOyXvbtpwHtwwAQaYb26OgTnalKakXc51bzehH/Ax2LHF+535zxRgkHQKiAIEkSIEHrhogfDTOiepvFxHs1EENFvEDQempSB9CEolPevq/6IwXiMm7GJ3nwbHPuFJCLByrYzxMhOPIH3JKlb3vETbEn1lX2nqcjxuEoHivC4eKf6A7YreLLi4OI0UZ2LpVpd3NbndQdyCgKYxW9vqSkFFQUyoDAzf7hlr4ftX956rnZvVBwp9G0sQhEMy8nzDnzS1L2+TvnVk7uS4rBvNx9lL50liNE17MVExGHQKwCjPlG2D8Iv+bTuKokUvguqe7k5d2kWof8U4W9ZgpZl8z2u3uCdYcd4KooJjEKKr7b2LnyUb+eW7q8Y8oz996pYX6eI23vXrl2N+naYy5ihAibEhBAsrrSCJYb0DHXpUyf9PJKd/LzNrL8QPDNWIkyjo8fI8kbBCyIGaMB6Fga073sGu+EVM1axFzwddo+t+6dlG8u+enhyJvN1TUMNTk6eJSKP/ziojhrPX0+8c/U4mNHxXIFr2YEWFn2R6Ez7g8uft9W0XEqU6cmpSxnXdxJ6Qv5zL5trPU1JNpo/CqvLyeNfVqI8oMy3LJ/edz+nz3zh4e6bWK/FnCF1wyA5TQkcBt7kKrOt8/RWzs3O98fpY+8Bzf6oZSnmzSJEANBrAAEgEr95tPC9Asw4RR+w09pTZbGLUyR+wkFUBIFsYXP/OhB88f08ChiHY7BufdT6ksei7YAwiyR8MJ55FqVZT+XFayt8naqt/0ezqqDANDABFlJg37HheVd6aPMOZmWn7k68+34KLaXobaR7bKLT4z52s2ahrUQZZRZfGnQOWu4ecS9i4yh/6QVJHp/3XvS/87j9k2Hvan8r5V6YTcG4DWWeQEacgQQqDkHLBAXFy0u4iv3rAfnYQth3GKILtze3eGj4+k0J/MHVhqIA0rLGpBCDtjFRt9b+LvxuJPvHXmk25mCNkKdVRgtgYm4LIYjSWFBsfupL6AlK+RMk5cBNBjSqq3QRsIkw23289k7P7p4ZXelfmQUb0gpR7ttL2AuXb8xehINXu6NimVZVgqXdiOPx9POEENtmYy6GoqeZ6U7/YNUfJqIrTspKy73/OSSXMjO5Ped3+S+lwASSAIgAZBAMZozYGilHAwmIx4HunzwJ+ZPiyr/QS8ndclLTljMFkj4AodH6To5XJd6FQ5G9mPk17B9m+/pVN/sNWq2s9e3G+6zbIojmaPJNcMwC65JGHubPbSoCNMaDjtdrZLD05ilEK8OgFU5xd544zfelz6V1Tn47tJwWS6KQYV4Ly1X3tPDnb6gymygdX/9tSWlCBzN3b35/LKFf1TsrvOva+ffskvynb5UNQ7HWDWkT8rokqxtkB6P/OhDuaK5ucMiIfY1YiBSDIYkAFRB0f+Dcufhg/jPNvB7xrF/ZE66WWEpKC8qCVMH/FNckdA0wzVzD/Tw5zl856L3t0Lb38NMwBVvRs3oliyM4Jz4HGy1pcrCawzknK5wb2uGcIGzDn6pW6nbXySBBjUESATB0pKa1tDt06XHfTuD3P/JIjPwIrOnY2ZDfqx/nO7MJ0bNOhrAyTGmzmpvatv7y8PREDLmS5xcQJ0XdXz3c8wFvxavhP+UlkTioSZ82j9g8r6zLHatP7v/YhvX4N5F8hQbSBHWEmgoTeolpq7k2FXPvM4/v8utLdvIiEJS/5QH/pd9nF29P3iw5yeTZEhNoxslpVAFmgeD+9vgeReek9mPrvndO9KbzxJLVimM5oIrCSrhtroSVy7L8Yw8XKFpseKYo1V5wivEAAkVakCzYunO553LH3ruvtN+acO/1Y5+ZUW6gKs/qUE6uVPN0rGMRlabZ/ursrcreCNUwnQLAGPJLNZjcPJ0rkzTKeaqyIDvMErX+TF9ruEqR9lzMk8+PTwGHXLNwxUoBaB99m4HVgK3tbVvXwrjvpMxa2bnLbsgKChGafVOMgRoNK0YQhtopOZbHz836mJxll3YmbzL+lPyP6f79z1l251IYhr05XoxW0mLhfiQGVa/jzdwt7bNuLj8jptmgteQT/glXjgFNJeMyKBke03YubKid2vP/38kj29dEv0ZvzkfrvmGSAyktKbEHHpHqaV0bT2/OlGOV3qeYuepVVaKzt5YKY16Q0hPVY5K2nWZQ34wXf+uvCSamQa/frpqA3WtNUiIm5Cc66yaT6cz6W8bmxyrK/yVm+/7pfY873/5C8/ylb6RZFuE3rhCFWe+yE5xRUV0hAQQHqozyfc8N0eLZFZAVipO6sz6nOHp7zQoN4r8XiP/6ycaCAXQ9RsJY3pRA/XEiD+4YvzU53Pl5M68/J2pQlxJ3ZwWgdxz/WmRdZ88qAMA3/xXaeQEfp/FlLxa7dve0i8760J7fWItuelCF3TlVo/12sQlo3qTwgPLTC1G7pmyKF+bExnON0npFagVVoVnGkZlXvxhVmEnRrt5+KxOvMih3eqL0kVqly1I1LDDcq2KZMm48B76mXJKuCxtLMnDHHEtFac5E4gGK5ByRbPE3zWi+bPknyCnBSPezdfTfKTaNbYAoHCjDAGxOPb/1WQZkbV09zdby8z5P787p2+/Z4C7uCo+D3egyDp04ABRf6GijJgQM+IxtNz4FhsdPsIRcPfVnMNYvqAm20mV/uD4NNuoQ/J8e6ffe2hmmypR+dv9//Wf8wQkESgktEiQWErVdRsRx5LxGXdkzCpMFo0jYRvviLeuN41VyiK1MIjn+xY/UBxFB0hxwPd+IYso8kRFcxejSmqg9+C+/7wL59Uh7Iv6OemHEPdq5A9v4S6fU5kskrqtKQecJWcozS6LGa5N6rv6CQPvpAFwmonVqXnam0cWy2wMm+1w+8ANeyiHJ15raon3RbrBpG7rr11SAqqo8kH19zSrihx9elddQwMKuqr1jSybQKBkmw1qJ66v1dWsnkEd7VDroCa4eEnRMNgCKvnWm+7lSt3p+uPuQGtkytm299agLGms67ewKjl9P+gURwSZVrLaSZIAoKahIAwRYyEqRrePTGvWuv+wGKRa2ZRjihxaSBmFWDT2Zt4zUV1mTyPU9yPBzVxJvfQHD3Z+WFo96KezPV5s3tnAWacKnE3LwuEiw5EG1CFKc0EhX0uLZ7vBcCPqPGNz7zQ79qajX1mSWtg8+gdbEjebKNG0CMtn6qe/K0tcJZEphcY1VEI3IAVCHoCvbhYb4fBiDntCaqXT64NPHRHDhQzOcMSAprzMCiYALXMonBXgEGXqCcZdBB7AkjreOnJquqlxaha6rqCgoqVpaUOofrhx0k/3sh4Me/96O+4c82UWazzbej+uM/xAggPSRa5khuIDhxgCIr1KoA6AgwgKHDJD4rppxoRkX8dbWlY/d+3xBam/vD9NF88J1X2sTXu40+RsengPBVAa9SjRU94zedfTHm4PNmvJWtD9g+DMubkfzF2+uthsxYf0oQOaceoAIA9WeKqyVUplqFRv4jKuRHvPgbX8fGgpqOHyMcMRc7MXklmZ4e5DEaMYXG0oaEBhdFMtHUb7ajUdioVT98LzJ+lkKxqx2Ba7dUNdlZcSAOAdQjJRq6uoYnEcrUERZvgSSBK2WEY9ZA2gAAUd4unc+E84dvQ29Pw8ME3aK/fdmXc6ezq2F3a5aBt+Pg3qcnS2foCs227RUIDC+KFSitHcY1wQnSllk1ddVCocSYbPKrWOxnFgLLM7P+BHDovB2Mvi8cklaB0cCAPNJ8Xofz7glBfr7G6PWFkvrJyM91p/ul0baw/dXa/LrPrV6oBSEdO/Z/lKD5fBtirT6pjfOn/TusO8TKaT6V0KZDh9OSODEeW7eLRyv8AzkVYaSmNc1kA19rxj/j7JZJf/sf9cR7jqb/oeln34MwZhLbUDE6DBCSvkpAp9eIpVVYyptdZQ9QDQwXR9WqmAmerVHASoL0UKHMmhZpFLFSbaMPw1DVI9+e9jv0j7Ps/pzSpsPba4WNhjOmGqccv9dUoBeAfOjNLAIWiNGvfw5R4zyKysvTrB+dHtm8nWi/LY0+4DUcarUqz/yZeOMuYS5xGwiK0Dtg6g93KtZBQHYOpIYYo6Jkl7E2O9she21wsUdwqHu5ozRDHRBgAmKTy08+7GQPTYxcCu84Pz585+U3Se/ZEd4u2dC/b243INniUfU30/VVJizzEAurqEIAYQaGAKrMO8dh80igvRVxiUwEXNAB4+j88jiB2dAwnOGI1iTEyBekDQAJTao6FYFVRxAAogqaahnveSBSWN2MFysASA3AwFt1aoSniQD2kf//uOve0b+wcdn9PFeqmz2dQuz9DMIT8P37orUoA6Wm2OgsY0ANzMlvfxCyv4IWZzrvzJji4UfQOHLQN/EAO19/vSXLmtjaRAjwCPJYcLJ5ZF66oTsWbB8Vue9MzijGysxADh7XZ7iueim9/VuMUf8rn16ahG4AwoOtBYklPe+uLhoFx3ca69y/4pUdxpc7p7P4S7tB9b7rt/uP9uH5+44TqaU19GTQIRKnAYUbnEpVjUlDrNOqZjlVbnmZJZk+QTtl+DfAz3o3Lkh6xa2oFpSR1nInl6Ve4lps0ZtrexEFuSdaCGCWq58LtufKH+WF6yiibRNPNMUSOEseLbZBhzL2qoRYxHwr2bNHamHuNd3unN6u2yTBzbnSydve5gziv/gOt9yalN89hGfcgZ1plmzoxm+rbvOstCJpUBmOPec8JIBKjZy0/vKdbLdVuecQYetQWXhsUpqt2x88B6ySsGFU9ehw7Our3P61ep87A+NkHjyHXZiS18SDsnGCKKWT71pr/KTJxTsmWcJsdYiNJozr2/rO9J/fXbYx5d8qvPfNp9/ry+Bc4s75dTK7yRHcMqHPnYnMjtVJla+iNOWbe5/Qm8fpBXR5+d3CP3/GNFvdkpnvjCr3YamkU+MmTCGggYtfwFs4XgQDCzfFCB650NZY/JXDhkU/KfreTp73YP3wmWwbP0Dktj+uTn2udJ+yn369e476d3L2LfSGAMBhMEiWa+/Pke3aMTMKKhZq5iHq8/2R67OqKAPfMJ6b18PfMsQsbUxfIiT559wVn/V5lZSX0rxd0x9wV1B5Q3TjEEHscMnjnCmtvkcdR44JRIcUUjXlx3h4Q1e8y2P1GST1NsYdRfLq9zpi1ZzGvLYEAOulyq7qVBEoBYfrgfWtNfZqej7OdsbYqmtMoMvFtlaYQiS8uZ+b2ioo4jTpspESt/QI7xOr2n2/NgmPY87OVFxA84Rw5eZIqXCikxBbw+xdJyJQiLK6pkWZHJSgGpEg5vOsIyHXseYtlb7lU5PdCrCIYY48QYUbGTSk9Ii1c7QWIPGeH4Gyps505V4HSI7taXSt5PaunaCjfDQj/+Bu+MKBjW2LFZg7mFSLHO4V8zC5+3PctCL67rMbCMZcVmP/Lf/tL/PynHL9dJoDUisZAes+zlo7OVYckOR6yJNSVsFX/aIqNepOv+4bb6r/TGv5bUOzi2f5Y5d9Z0GO/H9mWu8DOvYyaRs3n18i8e9C6TwoHHsA4SD3TIc7ZEaGsDElD3sqru6mLnG/vucuSFz/9Q7+Q+rQPMA2aTuvmwzOPOqtyvbJUO3OqPcoN+/BEfTBU57GV6uivTy945MN0fVjCHBOeMjiG6+MrbGWQufA9zROcDf9pQqw/Kciczu3efo3KxJxdk99anRlpe0KrJkKO23ZGT/E73azslFhVipz/Glb4Qxl0MkRH4/m6qxkCi/qobu0kHdIkvz2R3pE2tkVg2LODhCLt8H4cqX7jz7pAZBvbvyMQyNX3ES7rO60H9ly+X//JVxCUGTUIYn4AhHvsf/v5v+ad/+7f+/3/ydvg87n51ssQA9H6+Y/Sc0x9ffv7rHKLm5a1Yz9OMYnexTJO6rHgk8N3244uDS3p/jq+Z5IQr+8dmzhRLcqsMvAB0J+9o7Xn9F7u1qx7n5yX9fB+Blhz4lz0EPTRKQY5meES7XP1fKYwvApewjILNuK4vuJKkHwRthZAAW8b89O2t9J6e0w/uWSvKsOx4i08ZGG9aDO/sq3UOM82nrpmdz9pcbgTlT57LxE4v+u9Y7c79+lLF2jMmb96Rjtd8z4fLR73lKRZSkSpy4Xp1nisNrOzh1KY+SxnvUJQMMCiDBWNpdUTG9vwDGd191SOe2eDaCzOmDzycq6/xsjTOWnqNyHN6UZdMB+0mKbu+JPg3ivfH/uYh5wPvwHoh0ydIPCvGDs5CzGeyHpTf5RGr7yPemGggwMP/zS8b/t4j/zeXc6+zcsiQAgBWsMa+WMv3ddmZ3oxV5bugwEGb2bVTbBed+Jbny8120+Vuz+JVwOO9n2UuX2N2+HXq011V7komYsO8iDT4lNyHFw/N8cE+WoQHUr267A7uMhCY1weomx75aoD8n66Uyo8aFIIrKkDiTIOvaYuXZ5d4Yl108XmBX/PVfO+R56O4pqYCilDaQgplWynKjvn0kyuslne+RElOXRSC5Pbd7c/8Mrs/mcMFz/tHl3gOje8SKwpeKl6Jj7p11t+KvKTPv7eSHbME1yNeMJa3P9NIpzi96RxtAcLC5o2Tq+Lvnzwo7QWZ+pGWYFmJDc2nO/mFs4kl+3p+SYy8uzCrfCwzd/qDBjMkAQTxDk06OAx7mRF7WcGaBQ5GNZgYlSS9f0HHL/F7e45BCex/GCoA4BtOU7/EIsV3ohHGIAFWLdXZSn4OWwtgzSXlj/fj2+7aTy0RMhAvxP4k8/7+w4QRK7V0uPlu+UeWjx6fX9sbLrTfONJ57P2P4Xm40CbNpJk0v6nbvZMP7g01G8WULIUEEImtk7w6zs6ZS33zWMhmzKvU3NZg7Z5fkX1CV7I0RCkeQoNwePC59wf7I05YV3STWAinYz+dPo7O+rjDX7PJBYEdSXjdbeLhwOJxvot9OpoPy3nwSZIkwGEEC3e+gc9IcXc8R+uX7uydr3NYaxrL6x510ih9uLmPgYORdqHfjt7+hZ/xuyqnrr9dpqnUXDWV0tiRWQMIG8aCB7ebwBzE1GAMAGh4Reu/L/7Xzf7XxX8VOyHFN6eWALQae9K7Uz8Ub/MRy/ghCSzhGKuYncyr5oeeXXRT8sxd83MYzZR1HxZtt/f//FcZmd8qnGvPARtqX4p3nGfElAEfN97qy38nQ/zSICyhidy6K6J3yQHbMEjpulJMAsDXY1d1CMK24th+ZdpGUzrVsV/dvXi05iRf8dQHFkD5TkFsC0Z8elqCK7liDQmu2IKXYvj1jc1V/FpKfyCe86XO54aGc+3mLacu6C3ov+i4U+d+yifecj0SiAIARwzFxtKyQ6O4fR583UlvOOxIewHL3TTrSjhUyGr4reF9feK1cnLoKGE/kOIW1pLEuE60YuZZOzSNG5I4LADGJjCtms05gBX8u8XPiEey2duSB1UAUAKZs8QlvfdKlQUBAHUMzJ5nGOCQSzRwEqNXRBQebDTiU6HRmBmDsTtWcRMTLzLlkTL6uq8X5NDR+bNsyG5df/0qldCKFQnGPMlVWItJxLwQ0ljdJGArM8cyR/mSApf4SyWh6/g82kQYVu0Qyy2zQbN2+LW1f8A8l3Rea1Dw1+UDD7tj+FEUJYBSGrGOESNGjDj+tCywhJ8WkKY1LV1tvqaMV0kExBogcVoq0iGgsQP0dIRJTeaoTYPpIMToiCEqlpiq8rqxBEADtWWOEQNRAtRGIY4SALwAF2JpABoZ6tfg9uD1PvCdKIpqAMAEwMP9NZoo8HqMJbWIVV4BQRCjZb1kgZA8oKJOxFPBztVFAHeqRgNBGAYIzYvQNKLwQykW+aDmoeUIiDFmHVBADWOupgsj4CVbQi/d7Ebv5YsjVLUQAzE3CO4DwKvWjk+r00F1IgrTBJthojg3782RWtZKj1IvSgIkwW3zAHAS4zeAYAygEawCaE4/1Sw0gfBm2sgoQnQ3VrGCcTnCds8qxFHzDqMS4rgkdKAXIQHGbAFV4HAQ4rC5uEMFJ+TW0285HkUtjNYYuwWAwyaBtwjYqkKslgLc76MAQa2F0Wew43SI7Q0BzjD619RWoIJwFGkdqghLuAwGuIp1mAIQRlEUAkhQG2sSYwCzUnA8d4QMK1bRaDTGAhACCAEEgVjV5uktuhVHQJIkAKDHigEEMRAc5wlQQ20pABDEYyDecWpSW8TczBeSDk+JiwDAMtcrRDPEFCbYuhRGMwKNGKMbSFiRANg3KWNWMboFNACEY43JGgDVoyH2zVZXgNOYzFABb8ToU9jhO6wrBZLGzuFSmBIul+iVYlf5OtJIEMt+St9ifsjzlAKad6JRIRTCUeHE9HisUeGy1iGABgCMmtRwVMBfIAGQJNj+q6ABYN/B3SsAkADQCno8TgCCvEFtKhmlQqzs4AUoAFMtfkPThs098n3TYra+vAdovI6fFJ8l52mxZdKsVhMA06ACkxmOR0S1tMaYIZDg0mUXCQUhJretx2iALw5qIMGYChOcgmogYXIfGhgd7vAFIFzZmT1c+8O1XZLj+mm0yWHMNIIqc4x8OLP6/eeAvwYa43MxKZMa4vLPIViIKiY5BLAPaI2xA7jeoxNvnFt8WepcJaAAbWYnvBMh0d6x59rWv13MX2TQgkYVwM34qrZWE9qxXNWhItFEv7d77zXCZrHblG6BFJMhpGGzxayt/NrHr35wGM3rAIANv6qlsaP7U39rivOU+eeZZWOKwoQVoOEZ/86N7iNvhis8vmsoiNU2xGurkogFCV1F8sZ5f+ieRDJZeDyWOtp6Gs3WlNkxJarB1HXVsIrAHwS3ElGEHn9l7NYLGlNHAC4xZngdjrwAqD6ey/ZWpwC2wOO11hWA1QawOh6YxH84yasTSh5f5j/i/xP+P+H/E/7/ZEUbNHIzevuxhLUXAgaNzHj9w9C7cVeM1urDmXwiZoTW6JW8/Jk2r+I+NErjH59zP1vjdo8R2tc2r5wP4eP5UG7s3jejNLyccfAzL2PskZrpIqQP4u52HK2pt+MH8p58DKM14/H++Mvr2e+UlxDSaIytcRMX8Q3p/XlfXkwr0AgMDs9sPI9ZfruefewdWMsjMnn7o/g4dNcbunGhfWfmTozChu2P4Nra3ZTq/YcOfod3xEmjMGn7J+Chd+cFJNj/aG58h5xKWRp9Ca+eT8zGuE0pttR3J2G+lq2Rl40PTj5VIRTr2C7q9+I9aNc3D30Ajaq4iencx+Utl1MKgHJzZn5ja/Lk/R+JkVWnxZUPxvuTZyUZSCHMZ2ly/YW5maQRFCMQ/Lj8GMR3mhvvQop0Oi48s7TYjaIdQYm5jouPzUdNXel6BeqC7f39Z36GN5xbzGaT0ZNE3N94w4/7vPy49368N/NWdjdUbzz6hm9y3swuTBJCIyIEEcF7r5rFnfG/uv/suzKpRN8xNtP98ZlnTh7MZ9nXJx4FEW+Kug3NptOM1z3cIAn1A+Pd/Uff8Av+qFSPXF8kXZKQRj2Afnx2NK0tdO9eBTJyX7ZRs92Q8ixKtvCoh+i3ejpdjhsAV4DpDg=="]];
 const byId=id=>document.getElementById(id);
 const dialog=byId('supportDialog'),detail=byId('supportDetail'),status=byId('supportStatus');
 const choices=Array.from(dialog.querySelectorAll('[data-support-method]'));
 let selected=null;
 function choose(key){
  selected=methods.find(m=>m[0]===key)||null;if(!selected)return;
  const [id,name,identifier,url,encoded]=selected;
  choices.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.supportMethod===id)));
  byId('supportIdentifier').textContent=identifier;detail.hidden=false;status.textContent='';
  const qr=byId('supportQR');qr.hidden=false;
  qr.src='data:image/webp;base64,'+encoded;qr.alt=name+' official payment QR code';
  byId('supportInstructions').textContent=url?'Scan the code or open '+name+' to contribute.':'Scan the code in your banking app or copy the number to use Zelle.';
  byId('supportExternal').hidden=!url;byId('supportExternal').textContent='Open '+name;
 }
 byId('supportOpen').addEventListener('click',()=>{selected=null;detail.hidden=true;status.textContent='';choices.forEach(b=>b.setAttribute('aria-pressed','false'));dialog.showModal();});
 byId('supportClose').addEventListener('click',()=>dialog.close());
 choices.forEach(b=>b.addEventListener('click',()=>choose(b.dataset.supportMethod)));
 byId('supportCopy').addEventListener('click',async()=>{
  if(!selected)return;const [provider,,identifier]=selected;
  if(window.ThriveHealth){window.ThriveHealth.postMessage(JSON.stringify({action:'supportCopy',provider}));return;}
  try{await navigator.clipboard.writeText(identifier);status.textContent='Copied.';}catch(e){const field=document.createElement('textarea');field.value=identifier;field.readOnly=true;field.style.cssText='position:fixed;opacity:0;';dialog.append(field);field.select();let copied=false;try{copied=document.execCommand('copy');}catch(_){}field.remove();status.textContent=copied?'Copied.':'Select and copy the identifier above.';}
 });
 byId('supportExternal').addEventListener('click',()=>{
  if(!selected||!selected[3])return;
  if(window.ThriveHealth){window.ThriveHealth.postMessage(JSON.stringify({action:'supportOpen',provider:selected[0]}));return;}
  const link=document.createElement('a');link.href=selected[3];link.target='_blank';link.rel='noopener noreferrer';link.referrerPolicy='no-referrer';dialog.append(link);link.click();link.remove();
 });
})();

 };
 if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',initSupport,{once:true}); else initSupport();
})();
