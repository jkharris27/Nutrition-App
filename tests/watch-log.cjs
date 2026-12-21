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
