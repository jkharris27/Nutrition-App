import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const block=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const records=new Map();
let offline=false;
async function fetch(url,options){
 if(offline)throw Error('offline');
 const key=options.headers.Authorization;
 const saved=records.get(key)||{revision:0,payload:null};
 if(options.method==='GET')return Response.json(saved);
 const {expected,payload}=JSON.parse(options.body);
 if(saved.revision!==expected)return Response.json({},{status:409});
 records.set(key,{revision:expected+1,payload});return Response.json({})
}
function phone(){
 const dom={},store=new Map(),day={fuel:[]};
 const element=()=>({style:{},dataset:{},append(){},after(){},before(){},addEventListener(){},setAttribute(){},replaceChildren(){},querySelector:element,getContext:()=>({fillRect(){}})});
 const env={fetch,crypto,JSON,TextEncoder,TextDecoder,Response,AbortSignal,atob,btoa,document:{body:element(),createElement:element,addEventListener(){}},window:{},routineKey:'fake',addEventListener(){},setTimeout(){},setInterval(){},clearTimeout(){},$:id=>dom[id]??=element(),localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},confirm:()=>true,phoneZone:()=>'UTC',zoneParts:()=>({date:'2026-12-15'}),today:()=> '2026-12-15',activeFoodDate:()=> '2026-12-15',foodDay:()=>day,routineDay:()=>day,mealCounts:()=>({lean:0,fuel:0}),optionalLongDayFueling:()=>false,routineSave(){},renderRoutine(){},newFoodTime:()=>({time:Date.now()}),persistSuggestions(){},renderSuggestions(){},suggestionStatus(){},suggestionSaved:{items:[]}};
 const api=vm.runInNewContext(block('function recordMeal(','\n')+'\n'+block(" const endpoint='https://fuel-forward-record-sync"," const clone=x=>")+block(' const digest=s=>crypto.subtle.digest',' function apply(value,before)')+';({startPair,shareMeal,syncPair,get:()=>pair,submitIdea,boardStatus})',env);
 return {...api,day,dom,env}
}
const settle=()=>new Promise(r=>setTimeout(r,60));
const a=phone(),b=phone();
a.startPair(null);await settle();
assert.match(a.dom.pairText.textContent,/^FFP1-/);
b.startPair(a.dom.pairText.textContent);await settle();await a.syncPair();
assert.ok(a.get().ready&&b.get().ready);
a.dom.fuelNow.onclick();await a.syncPair();await b.syncPair();assert.equal(b.day.fuel.length,0);
offline=true;a.shareMeal('lean');await settle();assert.equal(a.get().out.length,1);
offline=false;await a.syncPair();await b.syncPair();assert.equal(b.day.fuel[0].time,a.day.fuel[1].time);
assert.equal(b.day.fuel.length,1);b.shareMeal('lean');assert.equal(b.day.fuel.length,1);
b.day.fuel.length=0;await b.syncPair();assert.equal(b.day.fuel.length,0);
assert.ok(!JSON.stringify([...records.values()]).includes('lean'));
const item={id:'one',text:'Improve the chart',private:'never send'};
a.env.suggestionSaved.items.push(item);a.submitIdea(item);await settle();
assert.equal(item.publicState,'Submitted');
const payload=[...records.values()].at(-1).payload;
assert.deepEqual(JSON.parse(Buffer.from(payload.split('.')[1],'base64url').toString()),[{text:item.text}]);
assert.equal(a.boardStatus({state:'closed',labels:[{name:'Implemented'}],milestone:{title:'v1.8.3'},closed_at:'2026-12-15T01:00Z'}),'Implemented · v1.8.3 · 2026-12-15');
console.log('PASS pairing, privacy, offline retry, independent removal, deduplication, board payload and status');
