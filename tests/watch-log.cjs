const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const js=fs.readFileSync("app.js","utf8");
const code=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b,js.indexOf(a)));
const acks=[],day="2026-12-21",tomorrow="2026-12-22";
let fail=true,saved,rendered=0;
const ctx={window:{ThriveHealth:{}},routine:{days:{}},routineKey:"routine",clearAdaptiveCache(){},
 localStorage:{setItem(k,s){if(fail)throw Error("storage full");saved=JSON.parse(s)}},
 $:()=>({}),alarmBridge:(k,x)=>acks.push([k,x.id]),renderRoutine:()=>rendered++};
vm.runInNewContext(code('function foodDay(','function activeFoodDate(')+code('window.ffImportMeals=function','function syncFuelAlarm('),ctx);
const one={type:"fuel",day,zone:"America/Chicago",localDate:day,time:1797880800000,id:"12345678-1234-1234-1234-123456789012"};
const two={...one,type:"lean",day:tomorrow,localDate:tomorrow,time:one.time+86400000,id:"22345678-1234-1234-1234-123456789012"};
const log=ctx.window.ffImportMeals;
log([one]);assert.equal(acks.length,0);
fail=false;log([one,one]);assert.equal(saved.days[day].fuel.length,1);
assert.equal(acks[0][0],"quickMealsSaved");
ctx.routine=JSON.parse(JSON.stringify(saved));
log([one,two]);log([two]);assert.equal(saved.days[day].fuel.length,1);
assert.equal(saved.days[day].fuel[0].time,one.time);
assert.equal(saved.days[tomorrow].fuel[0].type,"lean");
assert.equal(saved.days[tomorrow].fuel.length,1);
assert.equal(acks.at(-1)[1],two.id);
log([{...two,type:"bad"}]);assert.equal(rendered,3);
console.log("PASS: phone storage failures, duplicate watch deliveries, restart, original day, fueling and Lean & Green");

// Water follows its calendar date even during a carried-over meal day.
// Replays must not duplicate amounts or move the next meal.
const drinks=[8,12,20,40].map((oz,i)=>({...two,type:"water",oz,time:two.time+i*60000,id:(3+i)+two.id.slice(1)}));
const beforeMeals=JSON.stringify(saved.days[tomorrow].fuel);
const beforeAcks=acks.length;
fail=true;log([drinks[0]]);assert.equal(acks.length,beforeAcks);
fail=false;log([drinks[0],drinks[0]]);
assert.equal(saved.days[tomorrow].water.length,1);
ctx.routine=JSON.parse(JSON.stringify(saved));log([one,...drinks]);log(drinks);
const d=saved.days[tomorrow];
assert.deepEqual(d.water.map(w=>w.oz),[8,12,20,40]);
assert.equal(d.water.reduce((n,w)=>n+w.oz,0),80);
assert.equal(d.water[0].time,two.time);
assert.equal(d.water[0].zone,two.zone);
assert.equal(JSON.stringify(d.fuel),beforeMeals);
assert.equal(saved.days[day].water.length,0);
assert.equal(acks.at(-1)[1],drinks.at(-1).id);
const ackCount=acks.length;
for(const oz of [-1,0,8.5,2000,"8",null]){
 log([{...drinks[0],oz,id:"7"+two.id.slice(1)}]);
 assert.equal(acks.length,ackCount);
}
assert.equal(ctx.routine.days[tomorrow].water.length,4);
console.log("PASS: watch water log, dates, meal separation, replays, retry and invalid amounts.");
vm.runInNewContext(code('function catalogFields(','async function suggestCatalogFood(')+code('function extraPickerDetails(','function extraPickerLabel(')+code('function productSize(','function productLabel(').split('\n')[0],ctx);
ctx.routine.extraFoods={snack:[{name:'Peanuts',serving:'10 peanuts',calories:60,grams:2,privateNote:'omit'}]};
const favorite=ctx.watchFavorites()[0];
assert.equal(favorite.privateNote,undefined);assert.equal(favorite.serving,'10 peanuts');
const snack={...drinks[0],id:"82345678-1234-1234-1234-123456789012",type:"snack",quantity:1.5,food:favorite};
log([snack]);log([snack]);assert.equal(saved.days[tomorrow].snacks.length,1);
assert.equal(saved.days[tomorrow].snacks[0].quantity,1.5);
assert.equal(saved.days[tomorrow].snacks[0].calories,60);
assert.equal(saved.days[tomorrow].snacks[0].grams,2);
assert.equal(saved.days[tomorrow].snacks[0].protein,undefined);
assert.equal(JSON.stringify(saved.days[tomorrow].fuel),beforeMeals);
assert.equal(saved.days[tomorrow].water.length,4);
const ackSnack=acks.length;
log([{...snack,id:"92345678-1234-1234-1234-123456789012",quantity:0}]);
assert.equal(acks.length,ackSnack);
console.log("PASS: favorite serving, private fields, missing nutrition, snack count and duplicate protection.");

// Reconnect after midnight with a newer phone entry and a repeated watch batch.
const earlier={...one,id:"a2345678-1234-1234-1234-123456789012",time:one.time-9000000};
log([earlier,one]);log([earlier]);
assert.deepEqual(saved.days[day].fuel.map(e=>e.time),[earlier.time,one.time]);
assert.equal(saved.days[tomorrow].fuel.length,1);
let schedule;
Object.assign(ctx,{activeFoodDate:()=>tomorrow,nextFuel:()=>Date.now()+100000,
 today:()=>tomorrow,iso:x=>x,parse:x=>x,add:(d,n)=>n<0?'2026-12-15':'2026-12-23',
 nextName:()=>'meal',fuelCheckinText:()=>'',optionalLongDayFueling:()=>false,
 preferredForDay:()=>[360],mealCounts:()=>({fuel:0,lean:1}),webAlarmTarget:0,
 nativeFuelAlarms:true,alarmBridge:(name,data)=>{schedule=data}});
ctx.routine.fuelAlerts={};
ctx.routine.days['2026-12-10']={fuel:[one]};
vm.runInNewContext(code('function syncFuelAlarm(','window.ffRefreshFuelCheckin='),ctx);
ctx.syncFuelAlarm(true);
assert.deepEqual(Object.keys(schedule.mealHistory).sort(),[day,tomorrow]);
assert.deepEqual(JSON.parse(JSON.stringify(schedule.mealHistory[day][0])),{time:earlier.time,type:'fuel'});
console.log("PASS: late offline fueling, chronological history and minimal phone duplicate checks.");
