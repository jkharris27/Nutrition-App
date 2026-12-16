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
 badge.dataset.surface=native?'native':'web';
 badge.title=(native?'Native Android app':test?'Web test build':'Web app')+' · '+base;
 badge.setAttribute('aria-label',badge.title);
 if(!test)document.title=native?'Fuel Forward':'Fuel Forward Web';
})();

// The 30-stage challenge adds an introductory workout before the 29 original workouts.
const original=[ [30,10,10,10,10],[30,10,10,10,10],[45,12,11,10,10],[60,14,12,11,15],[60,16,13,11,15],[60,20,14,12,20],[60,22,15,12,20],[60,24,16,13,25],[120,26,17,13,25],[120,30,18,13,30],[120,32,19,13,35],[120,34,20,14,40],[120,40,21,14,45],[120,42,22,15,50],[120,45,23,15,50],[180,48,24,16,50],[180,50,25,16,60],[180,55,26,16,60],[180,58,27,17,60],[180,60,28,17,60],[180,65,29,17,60],[180,68,30,17,60],[240,70,31,18,90],[240,75,32,18,90],[240,77,33,18,90],[240,80,34,18,90],[240,82,35,18,90],[240,84,36,18,90],[240,88,37,18,90],[300,90,40,18,120] ];
const names=['Jumping jacks','Crunches','Push-ups','Donkey kicks','Plank'];const timed=[true,false,false,false,true];const $=id=>document.getElementById(id);const key='fuel-forward-web-test-workout-v1';const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;const parse=s=>{let [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};const add=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);const utc=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());const diff=(a,b)=>Math.round((utc(a)-utc(b))/86400000);const fmt=(d,opts={month:'short',day:'numeric',year:'numeric'})=>d.toLocaleDateString(undefined,opts);const today=()=>iso(new Date());let state={start:today(),remind:'20:00',logs:{}};try{let s=JSON.parse(localStorage.getItem(key));if(s&&s.start&&s.logs)state=s}catch(e){};function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch(e){$('storageWarning').hidden=false}window.ffRefreshFuelCheckin?.()};function monthEnd(){let d=parse(state.start),last=new Date(d.getFullYear(),d.getMonth()+2,0,12).getDate();return new Date(d.getFullYear(),d.getMonth()+1,Math.min(d.getDate(),last),12)};function baseCount(){return original.length}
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
const routineKey='fuel-forward-web-test-routine-v1';
let routine={days:{},goal:8000,waterGoal:64,notified:{},snackFavorites:["String cheese","Small bag of nuts"]};try{let r=JSON.parse(localStorage.getItem(routineKey));if(r&&r.days)routine={...routine,...r}}catch(e){}
routine.extraLimits=routine.extraLimits||{snack:null,condiment:null,carb:null};routine.extraFoods=routine.extraFoods||{snack:[...new Set([...routine.snackFavorites,"Gum"])].map(name=>({name,serving:"",grams:null})),condiment:[]};
// Representative plain liquid creamer / half-and-half single; not for sweetened flavored creamer.
const defaultCreamer={name:"Coffee creamer",serving:"1 packet or pod",grams:0.4,calories:10,fat:1,protein:0.3,estimated:true};
const creamerIndex=routine.extraFoods.condiment.findIndex(food=>food.name.trim().toLowerCase()==="coffee creamer");
if(creamerIndex<0)routine.extraFoods.condiment.unshift({...defaultCreamer});
else if(routine.extraFoods.condiment[creamerIndex].serving==="1 small packet"&&routine.extraFoods.condiment[creamerIndex].grams==null)routine.extraFoods.condiment[creamerIndex]={...defaultCreamer};
// Generic individually wrapped natural cheese stick, with representative nutrition.
const defaultCheese={name:"Cheese stick",serving:"1 stick (~25 g)",grams:0.5,calories:85,fat:6.5,protein:6,estimated:true};
const cheeseIndex=routine.extraFoods.snack.findIndex(food=>["string cheese","cheese stick"].includes(food.name.trim().toLowerCase()));
if(cheeseIndex<0)routine.extraFoods.snack.unshift({...defaultCheese});
else if(routine.extraFoods.snack[cheeseIndex].grams==null&&!routine.extraFoods.snack[cheeseIndex].serving)routine.extraFoods.snack[cheeseIndex]={...defaultCheese};
// Package-specific favorites. Keep user-customized entries and all historical logs.
const exactNuts=[
{name:"Blue Diamond Smokehouse Almonds",serving:"1 packet (1.5 oz / 43 g)",grams:7,calories:260,fat:23,protein:9,fiber:4,estimated:false,source:"https://smartlabel.labelinsight.com/product/6127128/nutrition"},
{name:"Planters Dry Roasted Peanuts",serving:"1 packet (1.75 oz / 49 g)",grams:9,calories:290,fat:24,protein:13,fiber:4,estimated:false,source:"https://www.instacart.com/products/17313527-planters-dry-roasted-peanuts-1-75-oz"}
];
routine.extraFoods.snack=routine.extraFoods.snack.filter(food=>!(food.name.trim().toLowerCase()==="small bag of nuts"&&((food.estimated===true&&food.grams===8&&food.calories===275&&food.serving==="1 bag (1.5–1.75 oz)")||(food.grams==null&&!food.serving))));
for(const food of exactNuts){if(!routine.extraFoods.snack.some(saved=>saved.name.trim().toLowerCase()===food.name.toLowerCase()))routine.extraFoods.snack.push({...food});}
// Mentos Pure Fresh sugar-free gum; US SmartLabel lists 1 g total carbohydrate per piece across common flavors.
const defaultMentos={name:"Mentos gum",serving:"1 piece",grams:1,estimated:false,source:"https://smartlabel.labelinsight.com/product/6701751/"};
const gumIndex=routine.extraFoods.snack.findIndex(food=>["gum","mentos gum"].includes(food.name.trim().toLowerCase()));
if(gumIndex<0)routine.extraFoods.snack.push({...defaultMentos});
else if(routine.extraFoods.snack[gumIndex].grams==null&&!routine.extraFoods.snack[gumIndex].serving)routine.extraFoods.snack[gumIndex]={...defaultMentos};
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
 return {...s,fuelProgress:nutritionDayPosition(day,now,day),fuelState:overallFuelState,stepsProgress:position,stepsState:steps.state,waterProgress:water.progress*100,waterState:water.state,challengeProgress:challenge.progress*100,challengeState:challenge.state,overallProgress:position,overallState:overall.state,overallSeverity:overall.severity,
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
 $('fuelList').replaceChildren();let events=d.fuel.map((x,j)=>({label:'✓ '+mealName(d.fuel,j)+(x.name?' · '+x.name:''),kind:'fuel',item:x,list:d.fuel})).concat(d.snacks.map(x=>({label:'Snack · '+x.name,kind:'snack',item:x,list:d.snacks})),d.condiments.map(x=>({label:'Condiment · '+x.name,kind:'condiment',item:x,list:d.condiments}))).sort((a,b)=>a.item.time-b.item.time);
 for(let event of events){let row=document.createElement('div');row.className='fuelRow'+(event.kind==='fuel'?'':' snackRow');let a=document.createElement('span'),b=document.createElement('small');a.textContent=event.label+((event.item.quantity??1)!==1?' · '+num(event.item.quantity)+' servings':'');b.textContent=originalLabel(event.item)+(event.item.zoneEstimated?' *':'');if(event.item.zoneEstimated)b.title='Original time zone was not recorded; current zone was assumed during update.';row.append(a);
 if(event.item.sharedId){const tag=document.createElement('small');tag.className='syncPill';tag.textContent=partnerSyncLabel(event.item);row.append(tag)}
 row.append(b);row.tabIndex=0;row.setAttribute('role','button');row.style.cursor='pointer';row.onclick=()=>editFoodEntry(event.item,event.list,day);row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();row.click()}};$('fuelList').append(row)}
 if(day===activeDay&&!plannedMealsComplete(d.fuel)){for(let j=n;j<meals.length;j++){let row=document.createElement('div');row.className='fuelRow'+(j===n?' current':'');let a=document.createElement('span'),b=document.createElement('small');a.textContent=j===n?'Next '+nextName(d.fuel):meals[j].name;b.textContent=timeLabel(futureMealTarget(target,j-n))+(j===n?' target':' estimated');row.append(a,b);$('fuelList').append(row)}}else if(!events.length){$('fuelList').textContent='No food logged for this date.'}
}
let lastMeterMinute=-1;
function fuelTick(){let day=activeFoodDate(),d=foodDay(day),i=d.fuel.length,target=nextFuel(day,d.fuel,d.snacks),now=Date.now();if(lastRoutineDate!==today()||lastFoodDate!==activeFoodDate()||lastZone!==phoneZone())renderRoutine();let minute=Math.floor(now/60000);if(lastMeterMinute!==minute){lastMeterMinute=minute;syncFuelAlarm();const shown=historyDate||day;renderNutritionMeter(foodDay(shown),routine.extraLimits,shown,day);renderStepMeter(foodDay(today()),today(),now);renderWaterMeter(foodDay(today()),today(),now);publishHomeWidget(day,d,target,now)}if(target===null)return;$('fuelCountdown').textContent=now>=target?(optionalLongDayFueling(d.fuel)?'Optional':'Due now'):countdown(target-now);if(!nativeFuelAlarms&&Date.now()-fuelAlarmStartup>2000)browserFuelAlarm(target,now,d);}
function recordMeal(type,food=null,quantity=1,sharedId=null){let d=routineDay(),c=mealCounts(d.fuel);if((type==='fuel'?(!optionalLongDayFueling(d.fuel)&&(c.fuel>=5||c.lean>=2&&c.fuel>=4)):c.lean>=2||c.fuel>=5&&c.lean>=1)&&!confirm('This is beyond your planned daily meals. Record it anyway?'))return;if(d.fuel.length&&Date.now()-d.fuel.at(-1).time<60000&&!confirm("Another meal was logged within the last minute. Log this meal too?"))return;d.fuel.push({...(sharedId?{sharedId}:{}),...(food||{}),...(food?{quantity}:{}),...newFoodTime(),type});d.fuel.sort((a,b)=>a.time-b.time);routineSave();renderRoutine();return true}$('fuelNow').onclick=()=>recordMeal('fuel');$('leanNow').onclick=()=>recordMeal('lean');
function editFoodEntry(item,list,day){
 let dlg=document.createElement('dialog'),z=item?entryZone(item):phoneZone(),p=zoneParts(item?.time??Date.now(),z),originalKind=item?(list===foodDay(day).fuel?item.type:list===foodDay(day).snacks?'snack':'condiment'):'fuel';
 dlg.innerHTML='<form><h2>'+ (item?'Edit logged food':'Add missed food')+'</h2><label>Food type<select name="kind" style="width:100%"><option value="fuel">Fueling</option><option value="lean">Lean &amp; Green</option><option value="snack">Snack / gum</option><option value="condiment">Condiment</option></select></label><div data-extra><label>Food name<input name="food" style="width:100%"></label><label>Total carbs per serving (g)<input name="grams" type="number" min="0" step="0.1" placeholder="Unknown" style="width:100%"></label></div><label>Date<input name="date" type="date" required></label><label>Time<input name="time" type="time" required></label><label>Time zone<input name="zone" list="entryZones" required style="width:100%"><datalist id="entryZones"></datalist></label><label>Portions / servings<input name="quantity" type="number" min="0.25" step="0.25" required style="width:100%"></label><p data-error class="notice"></p><div class="row wrap"><button class="primary" type="submit">Save</button><button type="button" data-delete>Delete</button><button type="button" data-close>Cancel</button></div></form>';
 document.body.append(dlg);let form=dlg.querySelector('form'),q=n=>form.elements.namedItem(n),kind=q('kind'),date=q('date'),time=q('time'),zone=q('zone'),quantity=q('quantity'),food=q('food'),grams=q('grams');
 kind.value=originalKind;date.value=item?(item.localDate||p.date):day;time.value=String(p.h).padStart(2,'0')+':'+String(p.m).padStart(2,'0');zone.value=z;quantity.value=item?.quantity??1;food.value=item?.name||'';grams.value=item?.grams??'';
 for(let tz of [...new Set([z,phoneZone(),...(Intl.supportedValuesOf?Intl.supportedValuesOf('timeZone'):['America/New_York','America/Chicago','America/Denver','America/Los_Angeles','UTC'])])]){let o=document.createElement('option');o.value=tz;dlg.querySelector('datalist').append(o)}
 function fields(){let extra=kind.value==='snack'||kind.value==='condiment';dlg.querySelector('[data-extra]').hidden=!extra;food.required=extra}kind.onchange=fields;fields();dlg.querySelector('[data-delete]').hidden=!item;
 if(item&&!item.sharedId&&partnerFood?.active()){
  const share=document.createElement('button');share.type='button';share.className='wide';share.textContent='Share logged entry with partner';
  share.onclick=()=>{if(list.includes(item)&&confirm('Share the saved entry at '+originalLabel(item)+' with your partner?')&&partnerFood.queueFood(item,originalKind))dlg.close()};
  form.append(share)
 }
 form.onsubmit=e=>{e.preventDefault();try{let [h,m]=time.value.split(':').map(Number),tz=zone.value.trim(),unchanged=item&&date.value===(item.localDate||p.date)&&h===p.h&&m===p.m&&tz===z,t=unchanged?item.time:zoneStamp(date.value,h,m,tz);if(t>Date.now()+60000)throw Error('Choose a time that has already occurred.');let destination=item&&date.value===(item.localDate||p.date)?day:date.value,nd=foodDay(destination),k=kind.value,arr=k==='fuel'||k==='lean'?nd.fuel:k==='snack'?nd.snacks:nd.condiments,entry={...(item||{}),time:t,zone:tz,localDate:date.value,quantity:quantity.valueAsNumber};if(!unchanged)delete entry.zoneEstimated;if(k==='fuel'||k==='lean'){entry.type=k;if(!item?.name){delete entry.name;delete entry.grams}}else{delete entry.type;entry.name=food.value.trim();entry.grams=grams.value===''?null:grams.valueAsNumber}if(item&&!list.includes(item))throw Error('This entry was removed. Close and reopen history.');if(item)list.splice(list.indexOf(item),1);arr.push(entry);arr.sort((a,b)=>a.time-b.time);routineSave();historyDate=destination===activeFoodDate()?null:destination;dlg.close();renderRoutine()}catch(err){dlg.querySelector('[data-error]').textContent=err.message}};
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
 return {gumPieces,solidSnacks,snackUnits,condimentUnits,snackLoad,condimentLoad,customLoad,load,over,hit,extraCarbs,extraCalories,unknownNutrition};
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
   if(!lockedRed&&eventTimes.has(t)&&s.severity<prevTarget&&shown>s.severity)shown=s.severity+(shown-s.severity)*.4;
   prevTarget=lockedRed?1:s.severity;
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
  else if(fraction>=.15)waterTip='Water is on pace.';
 }
 return parts?{meal,steps,water:waterTip}:[meal,steps,waterTip].filter(Boolean).join(' ');
}
function compactFuelAdvice(m,visual,message){
 if(!message)return 'Fueling: ready to start.';
 const state=visual.state||m.state;
 const reasons=[...(visual.redReasons||[]),...(m.reasons||[])].join(' ');
 if(state==='green')return /completed your planned meals/i.test(message)?'Fueling: daily plan complete.':'Fueling: on track.';
 if(state==='red')return /condiment/i.test(message)?'Fueling: excess condiments; off plan.':/extra food|extra intake/i.test(message)?'Fueling: extras exceeded plan.':/irregular/i.test(message)?'Fueling: timing off plan.':'Fueling: daily target out of reach.';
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
  outlook='Fat-burning outlook: less favorable.';
  explanation=(currentDisruption?(behavior?'Today you had '+behavior+'. ':'Today’s logged carbohydrate intake is elevated. '):(yesterday?'Yesterday you had '+yesterday+'. ':'Yesterday’s carbohydrate intake was elevated. '))+'Extra carbohydrates stimulate insulin and suppress ketone production.';
 }else if(consecutive&&!behavior&&n.counts.lean<2){
  favorable=true;outlook='Fat-burning outlook: favorable.';
  explanation='Your recent consistent 5 & 1 meals support increased reliance on fat for fuel.';
 }else if(earlierDisruption||yesterday||earlier||behavior){
  outlook='Fat-burning outlook: rebuilding.';
  explanation=(yesterday?'Yesterday you had '+yesterday+'. ':earlier?'Recent meals included '+earlier+'. ':behavior?'Today you had '+behavior+'. ':'')+'Returning to consistent planned meals supports a shift toward fat metabolism.';
 }else if(n.plan==='4&2'||past[0]?.plan==='4&2'){
  outlook='Fat-burning outlook: variable.';
  explanation='Your 4 & 2 meal pattern differs from the 5 & 1 plan in its balance of carbohydrates and energy.';
 }else{
  outlook='Fat-burning outlook: still developing.';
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
function logExtra(food,quantity=1,sharing=$('snackDialog').shareWith){
 if(sharing&&sharing!==partnerFood.active()){alert('Partner disconnected. Reopen to log privately.');return}
 let d=routineDay(),before=extraMessages(d),entries=extraKind==='snack'?d.snacks:d.condiments;const entry={...food,quantity,...newFoodTime()};entries.push(entry);const itemKey=extraKind+':'+food.name.trim().toLowerCase(),total=(extraSessionCounts.get(itemKey)||0)+quantity;extraSessionCounts.set(itemKey,total);routineSave();renderRoutine();const notice=$('extraLogged');if(notice)notice.textContent='Logged '+num(total)+' × '+food.name;if(sharing&&!partnerFood.queueFood(entry,extraKind))notice.textContent='Logged on this phone only';alertExtras(before,extraMessages(d))}
function openExtra(kind,shared=false){$('snackDialog').shareWith=shared===true?partnerFood.active():null;if(!$('snackDialog').open||extraKind!==kind)extraSessionCounts.clear();extraKind=kind;$('extraLogged').textContent='';$('snackTitle').textContent=kind==='snack'?'Log snack or gum':'Log condiment';if(shared===true)$('snackTitle').textContent+=' · For both';$('snackOptions').replaceChildren();for(let food of routine.extraFoods[kind]){let b=document.createElement('button');b.type='button';b.textContent=food.name+(food.serving?' · '+food.serving:'')+' · '+(food.grams==null?'carbs unknown':(food.estimated?'~':'')+num(food.grams)+' g carbs');b.onclick=()=>logExtra(food);$('snackOptions').append(b)}$('snackCustom').value='';$('extraServing').value='';$('extraGrams').value='';$('extraQuantity').value=1;$('extraDetails').open=!routine.extraFoods[kind].length;if(!$('snackDialog').open)$('snackDialog').showModal()}
function readExtra(){let name=$('snackCustom').value.trim();if(!name)return null;return {name,serving:$('extraServing').value.trim(),grams:$('extraGrams').value===''?null:$('extraGrams').valueAsNumber}}
$('snackNow').onclick=()=>openExtra('snack');$('condimentNow').onclick=()=>openExtra('condiment');$('snackClose').onclick=()=>$('snackDialog').close();$('snackForm').onsubmit=e=>{e.preventDefault();let f=readExtra();if(f)logExtra(f,$('extraQuantity').valueAsNumber)};$('snackFavorite').onclick=()=>{if(!$('snackForm').reportValidity())return;let f=readExtra();if(!f)return;let a=routine.extraFoods[extraKind],i=a.findIndex(x=>x.name.toLowerCase()===f.name.toLowerCase());if(i<0)a.push(f);else a[i]=f;routineSave();openExtra(extraKind);$('extraLogged').textContent='Favorite saved.'};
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
function syncFuelAlarm(force=false){
 const day=activeFoodDate(),d=foodDay(day),next=nextFuel(day,d.fuel,d.snacks),now=Date.now();
 // Stop old alerts after the meal is recorded; after the final meal schedule tomorrow's first reminder.
 const tomorrow=iso(add(parse(today()),1));
 const target=next===null||next<now-40*60000?dayTime(tomorrow,preferredForDay(tomorrow)[0]):next;
 const kind=target===next?(optionalLongDayFueling(d.fuel)?'optional':' '+nextName(d.fuel)).trim():'meal';
 const checkin=kind==='optional'?'':target===next?fuelCheckinText(day,d.fuel):fuelCheckinText(tomorrow,[],true);
 const p={target,kind,checkin,fallbackCheckin:fuelCheckinText(tomorrow,[],true),fallbackTarget:kind==='optional'?dayTime(tomorrow,preferredForDay(tomorrow)[0]):0,sound:!!routine.fuelAlerts.sound,vibrate:!!routine.fuelAlerts.vibrate,volume:Math.min(100,Math.max(10,Number(routine.fuelAlerts.volume)||80))};
 if(webAlarmTarget&&webAlarmTarget!==next){if($('fuelAlarmDialog').open)$('fuelAlarmDialog').close();webAlarmTarget=0}
 if(nativeFuelAlarms){const key=JSON.stringify(p);if(force||key!==lastFuelAlarmPayload){lastFuelAlarmPayload=key;alarmBridge('scheduleFuelAlarm',p)}}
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
function readingLog(date){
 if(!Object.entries(routine.days).some(([day,log])=>day<=date&&log?.fuel?.length))return 'Tracking history unavailable';
 const key=n=>iso(add(parse(date),-n)),d=routine.days[date]||{},entry=state.logs[date];
 const n=coachingNutrition(d),{fuel,lean}=n.counts;
 const extras=planExtraAssessment({snacks:d.snacks||[],condiments:d.condiments||[]});
 const lines=[fuel?num(fuel)+' fueling'+(fuel===1?'':'s'):'No fuelings recorded',
 lean?num(lean)+' Lean & Green'+(lean===1?'':'s'):'No Lean & Green recorded'];
 if(n.complete)lines.push(n.plan+' complete');
 else if(lean>2||lean===2&&fuel>4)lines.push('Above plan for Lean & Greens');
 lines.push(...extras.over);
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
  const date=d=>fmt(parse(d),{month:'short',day:'numeric',year:'numeric'});
  const title=metricNode('h2','',label+' · '+metricFormat(p.value,unit));
  title.id='readingTitle';
  dlg.replaceChildren(metricNode('strong','',date(p.date)),title);
  if(prior){
   const delta=Math.round((p.value-prior.value)*10)/10;
   dlg.append(metricNode('p','muted',(delta?(delta>0?'Up ':'Down ')+metricFormat(Math.abs(delta),unit==='%'?' percentage points':unit):'Unchanged')+' since '+date(prior.date)));
  }
  for(const day of [p.date,before]){
   dlg.append(metricNode('strong','',day===p.date?'Reading day':'Previous day · '+date(day)),metricNode('p','',readingLog(day)));
  }
  dlg.append(metricNode('p','muted','Daily logs can include entries after the reading. They can’t confirm a cause.'));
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
  const head=metricNode('div','row metric-range-title'),caption=metricNode('small','',range?(m.scaleLevel===level?scaleLabels[level]:bandLabels[level]):m.scaleLevel?'Scale report · '+scaleLabels[m.scaleLevel]:'Latest reading'),v=metricNode('strong','',metricFormat(m.value,unit));
  caption.dataset.level=v.dataset.level=metricHue(key,level);head.append(caption,v);panel.append(head);
  if(range)panel.append(metricNode('small','muted',range.basis));
  if(m.scaleLevel&&range&&m.scaleLevel!==level)panel.append(metricNode('small','muted','Scale report · '+scaleLabels[m.scaleLevel]));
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
  }else if(!m.scaleLevel)panel.append(metricNode('small','muted','Set a range in Settings → Body metric ranges.'));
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
 const points=[{minute:start,severity:0}];
 let previous=start;
 for(const e of events){
  if(e.minute>finish)break;
  const gap=e.minute-previous;
  // A bottle log marks completion; larger amounts plausibly cover part of the gap.
  // Keep at least a modest penalty for unusually long gaps, even with a large bottle.
  const relief=Math.min(120,Math.max(0,(e.oz-12)*120/28));
  const onset=180+relief*.5;
  const severity=.46*Math.max(0,Math.min(1,(gap-onset)/(120+relief*.5)));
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
 return points.map(x=>({position:(x.minute-start)/(finish-start),severity:x.severity}));
}
function waterMeterBackground(m){
 const p=Math.max(0,Math.min(100,m.progress*100)),gray='#87969a',green='#70bd79';
 if(m.state==='neutral')return gray;
 const color=nutritionSeverityColor(m.state==='yellow'?Math.max(.46,m.severity):m.state==='red'?Math.max(.9,m.severity):m.severity);
 if(!p)return m.state==='green'?gray:'linear-gradient(to right,'+color+' 5%,'+gray+' 5%)';
 if(m.history?.length){
  const stops=m.history.map((x,i)=>nutritionSeverityColor(i===m.history.length-1?Math.max(x.severity,m.progress>=1?0:m.state==='yellow'?Math.max(.46,m.severity):m.state==='red'?Math.max(.9,m.severity):0):x.severity)+' '+(x.position*p)+'%');
  return 'linear-gradient(to right,'+stops.join(',')+','+gray+' '+p+'%,'+gray+' 100%)';
 }
 return 'linear-gradient(to right,'+green+' 0%,'+color+' '+p+'%,'+gray+' '+p+'%,'+gray+' 100%)';
}
function renderWaterMeter(d,day=today(),now=Date.now()){
 const water=(d.water||[]).reduce((n,e)=>n+(Number.isFinite(e.oz)?Math.max(0,e.oz):0),0),goal=Number.isFinite(routine.waterGoal)&&routine.waterGoal>=0?routine.waterGoal:64,bar=$('waterBar');
 const m=waterPaceState(water,goal,learnedPace(day,'water',now,goal));
 m.history=waterTimingHistory(d.water,goal,dailySchedule(day).wake,localPaceMinute(day,now),adaptiveMinute);
 $('waterTotal').textContent=num(water)+' oz';
 bar.style.background=waterMeterBackground(m);
 bar.setAttribute('aria-valuemax',String(goal>0?goal:Math.max(1,water)));
 bar.setAttribute('aria-valuenow',String(goal>0?Math.min(water,goal):water));
 bar.setAttribute('aria-valuetext',num(water)+' ounces'+(goal>0?' of '+num(goal)+' ounce goal; '+(m.progress>=1?'goal reached':m.state==='red'?'significantly behind pace':m.state==='yellow'?'behind pace':'on pace')+(m.history.some(x=>x.severity>0)?'; earlier or ongoing estimated hydration gaps':''):'; goal disabled'));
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
const suggestionKey='fuel-forward-web-test-suggestions-v1';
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
 return [...new Set(lines.filter(x=>x.length<=80&&/[a-z]{2,}/i.test(x)&&!/\b(?:nutrition facts|serving size|ingredients|net wt|net weight|calories|daily value|gluten free|sugar free|high protein|low carb|per serving|made with|best before|distributed by)\b/i.test(x)&&!/^\d/.test(x)&&!/\b\d+\s*(?:g|mg|oz|kcal)\b/i.test(x)&&!/https?:|www\./i.test(x)&&!/(?:\bnet\s*\d|\bfl\s*oz\b|^natural\s*&\s*artificial|^original flavor$)/i.test(x)))].slice(0,5);
}
function parseScanAmount(value){
 const s=String(value??'').trim();if(!s)return {value:null};
 const m=s.match(/^(<\s*)?(\d+(?:\.\d+)?|\.\d+)$/);
 if(!m||!Number.isFinite(+m[2])||+m[2]>10000||(m[1]&&+m[2]<=0))return {invalid:true};
 return m[1]?{value:null,upperBound:+m[2]}:{value:+m[2]};
}

const MEAL_VISION_URL='https://fuel-forward-meal-vision.harrisj1122.workers.dev/analyze';
const scanFields=['calories','grams','fiber','sugar','protein','fat','sugarAlcohol'];
const scanStateLabels={reported:'Printed on label',notListed:'Not listed',notSignificant:'Not significant',unreadable:'Unreadable',unknown:'Not detected',database:'Database — verify',estimated:'Estimated',manual:'Entered manually'};
function setScanField(k,v,state){
 const el=$('scan_'+k);el.value=v??'';el.dataset.nutrientStatus=Object.hasOwn(scanStateLabels,state)?state:'unknown';el.placeholder=el.value===''?scanStateLabels[el.dataset.nutrientStatus]:'Unknown';
 $('scan_state_'+k).textContent=el.value===''?'':scanStateLabels[el.dataset.nutrientStatus];
}
function scanNeedsReview(k){const el=$('scan_'+k);return el.value===''&&!['notListed','notSignificant'].includes(el.dataset.nutrientStatus)}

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
function catalogBarcode(code){const id=barcodeIdentity(code);if(!id)return null;for(const kind of scanKinds){const food=scanCatalog(kind).find(x=>barcodeIdentity(x.barcode)===id);if(food)return {food,kind}}return null}
function renderScanCatalog(){
 const kind=$('scanKind').value,box=$('scanSaved');box.replaceChildren();if(!kind)return;
 for(const food of scanCatalog(kind)){const b=document.createElement('button');b.type='button';b.textContent=food.name+(food.serving?' · '+food.serving:'');b.onclick=()=>{scanLabel={};fillScanFood(food);$('scanStatus').textContent='Saved item selected. Check serving and quantity before logging.'};box.append(b)}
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
 resetMealReview();
 scanMeta={barcode:normalizeBarcode(food.barcode),source:food.source||'saved catalog',estimated:!!food.estimated,notes:food.notes||''};
 $('scanBarcode').value=scanMeta.barcode||'';$('scanName').value=food.name||'';$('scanServing').value=food.serving||'';
 for(const k of scanFields){const v=food[k]??(food[k+'UpperBound']!=null?'<'+food[k+'UpperBound']:'');setScanField(k,v,food.nutrientStatus?.[k]||(v===''?'unknown':food.estimated?'estimated':food.source?.includes('Open Food Facts')?'database':'manual'));}
 $('scanMealEstimate').textContent=scanMeta.notes;$('scanMealEstimate').hidden=!scanMeta.notes;scanControls();
}
function scanControls(){
 const busy=scanPending!==null;
 for(const id of ['scanFrontCamera','scanFrontGallery','scanCamera','scanGallery'])$(id).disabled=busy||(!!window.ThriveHealth&&!scanSupported);
 for(const id of ['scanBarcodeCamera','scanBarcodeGallery'])$(id).disabled=busy||!(scanBarcodeSupported||(!window.ThriveHealth&&typeof BarcodeDetector!=='undefined'));
 for(const id of ['scanMealCamera','scanMealGallery','scanAnalyzeMeal'])$(id).disabled=busy;
 const editing=!$('mealEditPanel').hidden;
 for(const id of ['mealConfirm','mealEdit','mealCancelEdit','mealCorrection','scanLookup'])$(id).disabled=busy;
 $('mealRecalculate').disabled=busy||!$('mealCorrection').value.trim();
 for(const id of ['scanLog','scanSave','scanBoth'])$(id).disabled=busy||editing;
}
function openFoodScanner(shared=false){
 if($('scanFoodDialog').open)return;
 $('scanFoodDialog').shareWith=shared===true?partnerFood.active():null;
 $('scanFoodTitle').textContent=shared===true?'Scan food · For both':'Scan food';
 $('scanLog').textContent=shared===true?'Log for both':'Log now';
 $('scanBoth').textContent=shared===true?'Log for both + save':'Log + save';
 $('scanFoodForm').reset();$('scanSaved').replaceChildren();$('scanBarcode').value='';$('scanMealNotes').value='';$('scanBarcodeState').textContent='';$('scanFallback').open=true;$('scanMealSection').open=false;$('scanMealEstimate').hidden=true;$('scanMealEstimate').textContent='';$('scanFrontText').textContent='';$('scanFrontDetails').hidden=true;$('scanFrontDetails').open=false;$('scanRawDetails').open=false;$('scanNameChoices').replaceChildren();$('scanFrontState').textContent='';$('scanLabelState').textContent='';scanPending=null;scanMeta={};scanLabel={};for(const k of scanFields)setScanField(k,'','unknown');clearMealPhoto();
 const last=routine.lastScanDiagnostics;$('scanRawText').textContent=last?'Previous scan (not applied to this food):\n'+last.text:'';$('scanRawDetails').hidden=!last;
 $('scanStatus').textContent=scanBarcodeSupported?'Choose a barcode, nutrition label, or meal photo.':window.ThriveHealth?'Install the latest Android APK for barcode and meal scanning.':'Look up UPC digits or choose a barcode photo on supported browsers. Photograph the label or enter values manually.';
 $('scanFoodDialog').showModal();scanControls();
}
function rememberScan(raw){if(!raw)return;routine.lastScanDiagnostics={text:String(raw).slice(0,16000),time:Date.now()};routineSave();$('scanRawText').textContent=raw;$('scanRawDetails').hidden=false;}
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
function sameServing(a,b){const norm=s=>String(s||'').toLowerCase().replace(/[\s.,()]/g,'');return !!norm(a)&&norm(a)===norm(b)}
function applyLabelValues(parsed){
 if(!parsed||!parsed.states)return;
 // Never silently retain database numbers after a photographed nutrition panel.
 for(const k of scanFields)setScanField(k,parsed.ambiguous?'':parsed[k],parsed.ambiguous?'unreadable':parsed.states[k]||'unknown');
 $('scanServing').value=parsed.ambiguous?'':parsed.serving||'';
 scanMeta.source='photographed nutrition label';scanMeta.estimated=false;
}
function missingScan(){return !$('scanName').value.trim()||!$('scanServing').value.trim()||scanFields.some(k=>k!=='sugarAlcohol'&&scanNeedsReview(k))}
function lookupResult(food,code,kind){
 const same=barcodeIdentity(scanMeta.barcode)===barcodeIdentity(code);
 const prior=same&&scanMeta.source==='photographed nutrition label'?{serving:$('scanServing').value,fields:Object.fromEntries(scanFields.map(k=>[k,[$('scan_'+k).value,$('scan_'+k).dataset.nutrientStatus]]))}:null;
 const manual=same?Object.fromEntries(scanFields.filter(k=>$('scan_'+k).dataset.nutrientStatus==='manual').map(k=>[k,$('scan_'+k).value])):{};
 const priorName=same?$('scanName').value:'';
 if(food){fillScanFood({...food,barcode:code});if(kind){$('scanKind').value=kind;renderScanCatalog()}}
 else{scanMeta.barcode=code;$('scanBarcode').value=code}
 if(prior){$('scanServing').value=prior.serving;for(const k of scanFields)setScanField(k,...prior.fields[k]);scanMeta.source='photographed nutrition label';scanMeta.estimated=false;}else if(scanLabel.states)applyLabelValues(scanLabel);
 for(const [k,v] of Object.entries(manual))setScanField(k,v,'manual');
 if(priorName)$('scanName').value=priorName;
 const incomplete=missingScan();$('scanFallback').open=true;
 $('scanBarcodeState').textContent=food?(kind?'Found in your catalog.':'Found in Open Food Facts.'): 'Product not found or lookup unavailable.';
 $('scanStatus').textContent=(scanMeta.source==='photographed nutrition label'?'Photographed label takes priority. ':food?'Database or catalog values are preliminary until checked against the package. ':'')+(incomplete?'Some details are missing. Use a label or front photo, or enter them manually.':'Confirm the category and log or save.');
}
async function lookupFoodBarcode(raw,parsed={}){
 const code=normalizeBarcode(raw);if(!code){$('scanStatus').textContent='Enter a valid UPC or EAN including its check digit.';return}
 if(scanPending!==null)return;
 const existingId=barcodeIdentity(scanMeta.barcode);const changed=existingId&&existingId!==barcodeIdentity(code);
 if(changed)scanLabel={};else if(!scanLabel.states&&parsed.states&&(parsed.serving||Object.values(parsed.states).some(x=>x==='reported')))scanLabel=parsed;
 if(existingId&&existingId!==barcodeIdentity(code)){fillScanFood({barcode:code});$('scanKind').value='';renderScanCatalog()}
 $('scanBarcode').value=code;scanMeta.barcode=code;
 const hit=catalogBarcode(code);if(hit){lookupResult(hit.food,code,hit.kind);return}
 const id=++scanSerial;scanPending=id;scanControls();$('scanStatus').textContent='Looking up product…';
 if(window.ThriveHealth){
  if(!scanBarcodeSupported){scanPending=null;scanControls();lookupResult(null,code);return}
  try{window.ThriveHealth.postMessage(JSON.stringify({action:'lookupFoodBarcode',id,code}))}catch(e){scanPending=null;scanControls();lookupResult(null,code)}return;
 }
 try{
  const response=await fetch('https://world.openfoodfacts.org/api/v2/product/'+code+'.json?fields=code,product_name,product_name_en,brands,serving_size,nutriments',{signal:AbortSignal.timeout(12000),credentials:'omit',referrerPolicy:'no-referrer'});
  const data=response.ok?await response.json():null;
  if(scanPending!==id||!$('scanFoodDialog').open)return;scanPending=null;scanControls();lookupResult(data?.status===1?offProduct(data.product,code):null,code);
 }catch(e){if(scanPending!==id)return;scanPending=null;scanControls();lookupResult(null,code)}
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
 fillScanFood(food);if(!scanKinds.includes($('scanKind').value))$('scanKind').value='lean';renderScanCatalog();$('scanMealEstimate').hidden=false;
 $('scanAnalyzeMeal').hidden=true;
 $('mealReview').hidden=false;
 $('mealConfirm').hidden=false;
 $('mealEdit').hidden=false;
 $('mealReviewTitle').textContent='Does this look right? '+food.name;
 reviewedMealText=[food.name,...obj.items,obj.assumptions, correction || $('scanMealNotes').value.trim()].filter(Boolean).join('\n').slice(0,2400);
 $('mealCorrection').value='';
 $('scanStatus').textContent=correction?'Updated nutrition estimate. Review the foods and portions before logging.':'Review the identified foods and portions before logging.';
 if(!hasNutrition)$('scanStatus').textContent='Foods identified. Nutrition values are unavailable. Review the foods or tap Correct meal to try again.';
 else if(obj.detailsUnverified)$('scanStatus').textContent='Photo estimate ready. Check your meal notes and portions before logging.';
 scanControls();return true;
}
function clearMealPhoto(){ resetMealReview(); $('scanAnalyzeMeal').hidden=true; if(webMealPhotoURL){URL.revokeObjectURL(webMealPhotoURL);webMealPhotoURL=''}const img=$('scanMealPhoto');img.removeAttribute('src');img.hidden=true;$('scanWebMeal').value='';$('scanWebLabel').value=''}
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
function startFoodScan(action,target='nutrition'){
 if(scanPending!==null)return;
 if(target==='meal'){
   if(!window.ThriveHealth){const input=$('scanWebMeal');input.value='';if(action==='scanFoodCamera')input.setAttribute('capture','environment');else input.removeAttribute('capture');input.click();return}
   if(!scanMealSupported){prepareMealEntry(null);return}
   scanTarget=target;scanPending=++scanSerial;scanControls();$('scanStatus').textContent='Waiting for meal photo…';
   try{window.ThriveHealth.postMessage(JSON.stringify({action,id:scanPending,target}))}catch(e){scanPending=null;scanControls();$('scanStatus').textContent='Meal photo unavailable. Enter values manually.'}return;
 }
 if(target==='barcode'&&!window.ThriveHealth){const input=$('scanWebBarcode');input.value='';if(action==='scanFoodCamera')input.setAttribute('capture','environment');else input.removeAttribute('capture');input.click();return}
 if(!window.ThriveHealth){const input=$('scanWebLabel');input.value='';input.dataset.target=target;if(action==='scanFoodCamera')input.setAttribute('capture','environment');else input.removeAttribute('capture');input.click();return}
 if(!scanSupported)return;
 scanTarget=target;scanPending=++scanSerial;scanControls();$('scanStatus').textContent='Waiting for photo…';
 try{window.ThriveHealth.postMessage(JSON.stringify({action,id:scanPending,target}))}catch(e){scanPending=null;scanControls();$('scanStatus').textContent='Camera unavailable. Enter values manually.'}
}
function applyFoodScan(msg){
 if(msg.type==='foodScanCapability'){window.partnerCameraAvailable=msg.partnerQR===true;scanSupported=msg.available===true;scanBarcodeSupported=msg.barcode===true;scanMealSupported=msg.meal===true;scanMealVisionSupported=msg.mealVision===true;nativeMealRevision=msg.mealRevision===true;scanControls();return}
 if(msg.id!==scanPending||!$('scanFoodDialog').open)return;
 scanPending=null;scanControls();
 if(msg.type==='foodMealEstimate'){if(!mealResult(msg.meal))$('scanStatus').textContent=msg.status||'Meal analysis unavailable. Enter values manually.';return}
 if(msg.type==='foodBarcodeResult'){const code=normalizeBarcode(msg.code);if(code)lookupResult(offProduct(msg.product,code),code);return}
 if(scanTarget==='meal'){if(typeof msg.photo==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(msg.photo)){clearMealPhoto();prepareMealEntry(msg.photo)}else if(/cancel/i.test(msg.status||'')){$('scanStatus').textContent='Photo cancelled.'}else{clearMealPhoto();prepareMealEntry(null);$('scanStatus').textContent='Meal photo preview unavailable. Enter values manually or install the updated Android app.'}return}
 const raw=typeof msg.text==='string'?msg.text:'';
 if(scanTarget==='front'){
  if(!raw.trim()){$('scanStatus').textContent=msg.status||'No product name found.';return}
  const candidates=productNameCandidates(raw);$('scanFrontText').textContent=raw;$('scanFrontDetails').hidden=false;$('scanFrontState').textContent='Front photo read';const box=$('scanNameChoices');box.replaceChildren();
  const suggestions=[...new Set([candidates.slice(0,4).join(' ').slice(0,80),candidates.slice(0,2).join(' ').slice(0,80)])].filter(Boolean);
  for(const name of suggestions){const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=()=>{$('scanName').value=name;};box.append(b)}
  if(!$('scanName').value.trim()&&suggestions.length)$('scanName').value=suggestions[0];
  $('scanStatus').textContent='Confirm or edit the suggested product name.';return;
 }
 if(raw.trim())rememberScan(raw);
 const parsed=parseNutritionLabel(raw);
 const codes=[...new Set((Array.isArray(msg.barcodes)?msg.barcodes:[]).map(normalizeBarcode).filter(Boolean))];
 if(codes.length===1&&scanTarget==='barcode'){lookupFoodBarcode(codes[0],parsed);return}
 if(codes.length>1&&scanTarget==='barcode'){$('scanStatus').textContent='Multiple barcodes found. Enter the product’s UPC manually.';scanLabel=parsed;return}
 if(scanTarget==='barcode'){$('scanFallback').open=true;$('scanStatus').textContent='No single UPC recognized. Enter the printed digits or use a clear label photo.'}
 else $('scanStatus').textContent=parsed.ambiguous?'Multiple nutrition columns detected. Enter per-serving values manually.':raw.trim()?'Review extracted values and fill any gaps.':msg.status||'No label text found.';
 if(scanTarget==='nutrition'&&!/cancel/i.test(msg.status||'')){scanLabel=parsed;applyLabelValues(parsed);const missing=scanFields.filter(k=>k!=='sugarAlcohol'&&scanNeedsReview(k)).map(k=>({grams:'total carbs',sugar:'total sugars',fat:'total fat'}[k]||k));$('scanLabelState').textContent=missing.length?'Review: '+missing.join(', '):'Label values read — verify';if(!parsed.ambiguous&&(missing.length||!parsed.serving))$('scanStatus').textContent='Review unreadable or undetected values and serving size.';}
}
async function readWebFoodPhoto(file,target){
 if(!file||scanPending!==null||!$('scanFoodDialog').open)return;
 if(file.type&&!file.type.startsWith('image/')){$('scanStatus').textContent='Choose an image file.';return}
 const id=++scanSerial;scanPending=id;scanTarget=target;scanControls();$('scanStatus').textContent='Reading photo…';
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();
  const canvas=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
  let data=canvas.toDataURL('image/jpeg',.9);
  for(const q of [.8,.65,.5])if(data.length>1300000)data=canvas.toDataURL('image/jpeg',q);
  if(data.length>1300000)throw Error('Photo too large. Try a closer photo.');
  if(scanPending!==id)return;
  const response=await fetch(MEAL_VISION_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:target==='front'?'front':'label',image:data}),credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(90000)});
  const result=await response.json();
  if(scanPending!==id)return;
  if(!response.ok)throw Error(result.error||'Photo reading unavailable.');
  if(typeof result.labelText!=='string')throw Error('Photo reading service is not ready. Enter the label values manually.');
  applyFoodScan({type:'foodScanResult',id,text:result.labelText,status:'No readable text found. Retake a closer, well-lit photo.'});
 }catch(e){if(scanPending===id)$('scanStatus').textContent=e?.message||'Photo reading unavailable. Enter the values manually.'}
 finally{URL.revokeObjectURL(url);if(scanPending===id){scanPending=null;scanControls()}}
}
$('scanWebLabel').onchange=()=>{const input=$('scanWebLabel');const file=input.files?.[0],target=input.dataset.target||'nutrition';input.value='';if(file)readWebFoodPhoto(file,target)};
$('scanWebBarcode').onchange=async()=>{
 const file=$('scanWebBarcode').files?.[0];if(!file||scanPending!==null)return;
 try{const bmp=await createImageBitmap(file);try{const hits=await new BarcodeDetector({formats:['upc_a','ean_13','ean_8']}).detect(bmp);const codes=[...new Set(hits.map(x=>normalizeBarcode(x.rawValue)).filter(Boolean))];if(codes.length===1)lookupFoodBarcode(codes[0]);else $('scanStatus').textContent='No single barcode found. Enter the printed digits.'}finally{bmp.close()}}catch(e){$('scanStatus').textContent='Barcode photos are not supported in this browser. Enter the printed digits.'}
};
$('scanWebMeal').onchange=()=>{
 const file=$('scanWebMeal').files?.[0];if(!file||scanPending!==null)return;
 if(file.type&&!file.type.startsWith('image/')){$('scanStatus').textContent='Choose an image file.';return}
 if(webMealPhotoURL)URL.revokeObjectURL(webMealPhotoURL);
 webMealPhotoURL=URL.createObjectURL(file);prepareMealEntry(webMealPhotoURL);
};
function finishFoodScan(mode){
 if(scanPending!==null||!$('mealEditPanel').hidden||!$('scanFoodForm').reportValidity())return;
 const kind=$('scanKind').value,name=$('scanName').value.trim();if(!name||!scanKinds.includes(kind))return;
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
 if(mode!=='log'){const list=scanCatalog(kind),idx=scanCatalogIndex(list,food);if(idx<0)list.push(food);else list[idx]=food;routineSave();renderScanCatalog()}
 $('scanStatus').textContent=mode==='save'?'Saved to catalog.':mode==='log'?'Food logged.':'Food logged and saved to catalog.';
 if(mode!=='save')$('scanFoodDialog').close();
}
for(const k of scanFields)$('scan_'+k).addEventListener('input',()=>{const el=$('scan_'+k);el.dataset.nutrientStatus=el.value.trim()?'manual':'unknown';el.placeholder='Not detected';$('scan_state_'+k).textContent=el.value.trim()?'Entered manually':''});
$('scanKind').onchange=renderScanCatalog;$('scanFoodClose').onclick=()=>$('scanFoodDialog').close();
$('scanFoodDialog').addEventListener('close',()=>{scanPending=null;clearMealPhoto();scanControls()});
$('scanLookup').onclick=()=>lookupFoodBarcode($('scanBarcode').value,scanLabel);
$('scanBarcodeCamera').onclick=()=>startFoodScan('scanFoodCamera','barcode');$('scanBarcodeGallery').onclick=()=>startFoodScan('scanFoodGallery','barcode');
$('scanFrontCamera').onclick=()=>startFoodScan('scanFoodCamera','front');$('scanFrontGallery').onclick=()=>startFoodScan('scanFoodGallery','front');$('scanCamera').onclick=()=>startFoodScan('scanFoodCamera','nutrition');$('scanGallery').onclick=()=>startFoodScan('scanFoodGallery','nutrition');
let previousMealDescription='';
$('mealConfirm').onclick=()=>{
 $('mealReviewTitle').textContent='Meal confirmed: '+$('scanName').value;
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
$('scanMealCamera').onclick=()=>startFoodScan('scanFoodCamera','meal');$('scanMealGallery').onclick=()=>startFoodScan('scanFoodGallery','meal');
$('scanLog').onclick=()=>finishFoodScan('log');$('scanSave').onclick=()=>finishFoodScan('save');$('scanBoth').onclick=()=>finishFoodScan('both');

const healthBridge=window.ThriveHealth;
function requestHealth(action){if(!healthBridge){$('healthStatus').textContent='Install the native Android app to sync steps, weight and body fat.';return}try{healthBridge.postMessage(JSON.stringify({action}))}catch(e){$('healthStatus').textContent='Health Connect is unavailable.';renderDashboardHealthStatus({connected:false,status:'Health Connect is unavailable.'})}}
// Keep routine sync diagnostics in Settings, not on the main dashboard.
function renderDashboardHealthStatus(data){
 const el=$('dailyHealthStatus'),status=String(data.status||'');
 if(data.connected===true){
  const valid=Number.isInteger(data.steps)&&data.steps>=0&&data.steps<=200000;
  el.hidden=valid;
  el.textContent=valid?'':(/permission/i.test(status)&&/steps permission/i.test(status)?'Steps permission missing. Check Settings.':'Steps not refreshed. Showing last available count.');
  return;
 }
 el.hidden=false;
 el.textContent=/unavailable|could not be read/i.test(status)?'Health Connect unavailable. Check Settings to reconnect.':'Connect Health Connect in Settings to sync current data.';
}
function applyHealthResult(data){if(!data||typeof data!=='object')return;$('healthStatus').title=String(data.status||'Health Connect').slice(0,300);$('healthStatus').textContent=data.connected?'Health Connect connected.':String(data.status||'Health Connect').slice(0,150);$('healthRefresh').hidden=!data.connected;renderDashboardHealthStatus(data);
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
if(healthBridge){$('healthConnect').hidden=false;healthBridge.onmessage=e=>{try{const msg=JSON.parse(e.data);if(msg.type==='update'){finishNativeUpdate(msg.status);}else if(msg.type==='fuelAlarmStatus'){applyFuelAlarmStatus(msg)}else if(msg.type==='suggestionResult'){return}else if(msg.type==='foodScanCapability'||msg.type==='foodScanResult'||msg.type==='foodBarcodeResult'||msg.type==='foodMealEstimate'){applyFoodScan(msg)}else {applyHealthResult(msg);if(typeof msg.connected==='boolean')document.dispatchEvent(new CustomEvent('ff-health-read',{detail:msg.connected}))}}catch(err){}};$('healthStatus').textContent='Connect to sync steps and body metrics.';$('dailyHealthStatus').textContent='Connect Health Connect in Settings to sync measurements.';$('dailyHealthStatus').hidden=routine.days[today()]?.stepSource==='Health Connect';}else{$('dailyHealthStatus').hidden=true;}
$('healthConnect').onclick=()=>requestHealth('connect');$('healthRefresh').onclick=()=>requestHealth('refresh');
setupComposition();setupMetricPanels();wireSectionToggle($('coachExpand'),$('coachDetails'));if(healthBridge)alarmBridge('fuelAlarmStatus');else $('fuelNotifyStatus').textContent='Browser reminders require the app to remain active.';renderRoutine();fuelTick();setInterval(fuelTick,1000);if(healthBridge){requestHealth('foodScanCapability');requestHealth('refresh');setInterval(()=>{if(!document.hidden)requestHealth('refresh')},60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)requestHealth('refresh')})};document.addEventListener('visibilitychange',()=>{if(!document.hidden){renderRoutine();fuelTick()}});

const shareUrl='https://jkharris27.github.io/Nutrition-App/web-test/';async function copyShareLink(){if(window.ThriveHealth){window.ThriveHealth.postMessage(JSON.stringify({action:'copyLink'}));return}try{await navigator.clipboard.writeText(shareUrl);$('shareStatus').textContent='Link copied.'}catch(e){prompt('Copy this app link:',shareUrl)}}$('openShare').onclick=()=>{$('shareStatus').textContent='';$('shareDialog').showModal()};$('closeShare').onclick=()=>$('shareDialog').close();$('copyShare').onclick=copyShareLink;$('shareApp').onclick=async()=>{if(window.ThriveHealth){window.ThriveHealth.postMessage(JSON.stringify({action:'shareLink'}));return}try{if(navigator.share){await navigator.share({title:'Fuel Forward WEB TEST',url:shareUrl});return}await copyShareLink()}catch(e){if(e.name!=='AbortError')await copyShareLink()}};
$('restoreInput').onchange=async()=>{let file=$('restoreInput').files?.[0];if(!file)return;try{let b=JSON.parse(await file.text());if(b.version!==1||!b.workout?.logs||typeof b.workout.start!=='string'||!b.routine?.days||typeof b.routine.days!=='object'||Array.isArray(b.routine.days))throw Error('Invalid Fuel Forward backup');if(!confirm('Replace the records on this device with this backup? Export current records first if needed.'))return;localStorage.setItem(key,JSON.stringify(b.workout));localStorage.setItem(routineKey,JSON.stringify(b.routine));if(b.suggestions){const restored=normalizeSuggestions(b.suggestions);const merged={items:[...new Map([...restored.items,...suggestionSaved.items].map(x=>[x.id,x])).values()]};persistSuggestions(merged)}location.reload()}catch(e){$('restoreStatus').textContent='Could not restore this backup.'}finally{$('restoreInput').value=''}};
$('backup').onclick=()=>download('fuel-forward-web-test-backup-'+today()+'.json','application/json',JSON.stringify({version:1,workout:state,routine,suggestions:suggestionSaved},null,2));
// A single Back action returns all transient app UI to the dashboard.
// The old native bridge name is kept as an alias for already-installed APKs.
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
 // WEB TEST: OAuth callback is production-only; do not initiate or read production sessions.
 // startProductionGoogleHealth();


// Optional encrypted shared records. Local records remain the source while offline.
(()=>{
 const endpoint='https://fuel-forward-record-sync.harrisj1122.workers.dev/v1/vault';
 const configKey=routineKey+'-shared-vault-config-v1', baseKey=routineKey+'-shared-vault-base-v1', recoveryKey=routineKey+'-shared-vault-recovery-v1';
 const enc=new TextEncoder(), dec=new TextDecoder();
 const native=!!window.ThriveHealth, sharedIdentityKey='fuel-forward-temporary-test-identity-v1', disabledKey=configKey+'-disabled';
 const codeValid=code=>typeof code==='string'&&/^[a-f0-9]{64}$/.test(code);
 const pending=new Map();
 if(native){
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
 // A pair has a separate capability and key space from personal record sync.
 const pairKey=routineKey+'-partner-v1';
 let pair=read(pairKey),running=false,noticeTimer;
 const token=()=>hex(crypto.getRandomValues(new Uint8Array(16)));
 const partnerPane=document.createElement('details');
 partnerPane.innerHTML=`<summary>Partner Sync</summary>
 <p>Tap to log for yourself; hold to log for both. Meal details are shared; photos and notes stay private. Open both apps to sync.</p>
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
 function pairUI(s){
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
 function foodLabel(x){return x.name||({fuel:'Fueling',lean:'Lean & Green',condiment:'Condiment',snack:'Snack'})[x.type]||'Food'}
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
  routineSave();renderRoutine();toast('✓ '+foodLabel(item)+' logged here · Waiting to sync');syncPair();return true
 }
 partnerFood={requestRemoval,queueFood,active:()=>pair?.ready?pair.id:null};
 function destinationFor(meal){
  const zone=phoneZone(),localDate=zoneParts(meal.time,zone).date;
  const d=foodDay(localDate===today()?activeFoodDate():localDate);
  const list=isMain(meal.type)?d.fuel:meal.type==='snack'?d.snacks:d.condiments;
  return {zone,localDate,list}
 }
 function addIncoming(meal,manual=false){
  if(findShared(meal.id))return true;
  const {zone,localDate,list}=destinationFor(meal);
  const nearby=list.find(x=>sameMeal(x,meal));
  if(nearby&&!manual)return false;
  if(nearby&&!nearby.sharedId&&confirm('Link your existing '+foodLabel(nearby)+' at '+originalLabel(nearby)+' to this shared entry? Cancel to keep it separate.')){
   nearby.sharedId=meal.id;nearby.sharedDirection='incoming';return true
  }
  if(nearby&&!confirm('A similar entry is already logged. Add another?'))return false;
  list.push({...foodFields(meal),time:meal.time,...(isMain(meal.type)?{type:meal.type}:{}),zone,localDate,sharedId:meal.id,sharedDirection:'incoming'});
  list.sort((a,b)=>a.time-b.time);return true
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
   if(entry){entry.sharedId=aliases.get(x.id)||x.id;delete entry.sharePending;entry.awaitingPartner=true;changed=true}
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
   if(mine.awaitingPartner&&(meal.received||direction==='incoming')){delete mine.awaitingPartner;changed=true;if(direction==='outgoing')toast('✓ '+foodLabel(mine)+' synced on both phones')}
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
  const tags=row.labels.map(l=>l.name.toLowerCase());
  const status=['Declined','Implemented','In development','Planned','Under review'].find(s=>tags.includes(s.toLowerCase()))||(row.state==='closed'?(row.state_reason==='not_planned'?'Declined':'Closed'):'Submitted');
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
 function showBoot(){
  const splash=$('startupLogo');if(!splash)return;
  const status=$('startupStatus');
  const key=routineKey+'-review-cache';
  let closed=false;
  const dashboard=document.querySelector("main");
  if(dashboard)dashboard.inert=true;
  function dismiss(){closed=true;if(dashboard)dashboard.inert=false;splash.remove()}
  function finish(items,cached=false){
   if(closed)return;
   const count=items.length;
   status.textContent=(cached?'Last check · ':'')+(count?count+' suggestion'+(count===1?'':'s')+' awaiting review':'No suggestions awaiting review');
   $('bootIdeas').replaceChildren();
   for(const text of items.slice(0,3)){const li=document.createElement('li');li.textContent=text;$('bootIdeas').append(li)}
  }
  $('startupSkip').onclick=dismiss;
  const previous=read(key);
  if(previous?.items)finish(previous.items,true);
  async function check(){
   try{
    if(native&&!window.partnerCameraAvailable)await new Promise(resolve=>setTimeout(resolve,500));
    const items=reviewItems(await readBoard());
    finish(items);write(key,{items})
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
  const rows=[];
  let failed=false;
  try{
   for(let page=1;page<=10;page++){
    const list=await getIssues(page);
    rows.push(...list.filter(isIdea));
    if(list.length<50)break
   }
  }catch{failed=true}
  const pending=await pendingIdeas(rows);
  if(failed&&!pending.length&&!rows.length)throw Error();
  return {rows,pending,failed}
 }
 async function loadBoard(){
  if(loading){reloadAfter=true;return}
  loading=true;$('boardInfo').textContent=' Loading…';
  try{
   const {rows,pending,failed}=await readBoard();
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
   write(routineKey+'-review-cache',{items:reviewItems({rows,pending})});return !failed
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
   const timer=setTimeout(()=>done(false),16000);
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
  const missed=[];
  async function check([label,action]){
   let timer;
   try{
    const ok=await Promise.race([action(),new Promise(resolve=>{timer=setTimeout(()=>resolve(false),20000)})]);
    if(!ok)missed.push(label)
   }catch{missed.push(label)}finally{clearTimeout(timer)}
  }
  try{
   if(config)await check(['Records',()=>waitForIdle(()=>busy,()=>sync())]);
   await Promise.all(tasks.map(check));renderRoutine();fuelTick();
   toast(missed.length?'Still pending or unavailable · '+missed.join(', '):'✓ Refreshed · '+tasks.map(t=>t[0]).concat(config?['Records']:[]).join(', '))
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
  try{state=clone(value.workout);routine=clone(value.routine);for(const field of deviceFields)if(Object.hasOwn(oldRoutine,field))routine[field]=oldRoutine[field];routine.notified=routine.notified||{};localStorage.setItem(key,JSON.stringify(state));localStorage.setItem(routineKey,JSON.stringify(routine))}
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
 const methods=[["paypal","PayPal","@jkharris27","https://paypal.me/jkharris27","0,0,0,0,1fc8927f0,105073410,1744d55d0,174ce65d0,1755425d0,104682410,1fd5557f0,8da000,15466b120,173d61c90,13f084570,17132c220,5731beb0,1a24bdc90,10497dbb0,1bbdcba0,d476f6b0,9106dcd0,17408cb30,e9729ea0,10621ff00,12bf170,1fcb7b5b0,1048df1a0,175b65f20,174ae0340,17590b390,1047a3620,1fd5d3db0,0,0,0,0"],["venmo","Venmo","@harrisj1122","https://venmo.com/u/harrisj1122","0,0,0,0,1fdb337f0,105660410,174be25d0,1754185d0,17478e5d0,104c4a410,1fd5557f0,10c9000,16e2dc4b0,a833ff10,35b68c60,10a8e5b10,f731a8c0,32b8f470,13594b970,1c84a1e20,56104ba0,1bd892e0,14680db40,7333ac40,af9b9fc0,1de11f0,1fda8b5a0,1052371a0,17437df50,17596fba0,175051250,1043c14a0,1fdc93ca0,0,0,0,0"],["cashapp","Cash App","$harrisj1122","https://cash.app/$harrisj1122","0,0,0,0,1fc74e7f0,10558a410,174a235d0,174e975d0,1756925d0,104772410,1fd5557f0,72c000,154518120,1a20b1e90,17d27c970,da8daf20,1e736dcb0,17bf6dc90,b61856b0,15172e2a0,1dcc1feb0,f91bd4d0,10c075730,b06dfaa0,13f16df00,1e6f170,1fc38f5b0,104f2b180,17551df20,174ebd340,175bbeb90,10445b920,1fd035530,0,0,0,0"],["zelle","Zelle","+1 970-948-2204","",""]];
 const byId=id=>document.getElementById(id);
 const dialog=byId('supportDialog'),detail=byId('supportDetail'),status=byId('supportStatus');
 const choices=Array.from(dialog.querySelectorAll('[data-support-method]'));
 let selected=null;
 function choose(key){
  selected=methods.find(m=>m[0]===key)||null;if(!selected)return;
  const [id,name,identifier,url,rows]=selected;
  choices.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.supportMethod===id)));
  byId('supportIdentifier').textContent=identifier;detail.hidden=false;status.textContent='';
  const qr=byId('supportQR');qr.hidden=!rows;
  if(rows){let path='';rows.split(',').forEach((row,y)=>{const bits=parseInt(row,16);for(let x=0;x<37;x++)if(Math.floor(bits/Math.pow(2,36-x))%2)path+='M'+x+' '+y+'h1v1h-1z';});
   qr.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 37 37" shape-rendering="crispEdges"><rect width="37" height="37" fill="white"/><path d="'+path+'" fill="black"/></svg>');qr.alt=name+' payment link QR code';
  }else{qr.removeAttribute('src');qr.alt='';}
  byId('supportInstructions').textContent=url?'Scan the code or open '+name+' to contribute.':'Copy the number, then open Zelle in your banking app.';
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
