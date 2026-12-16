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
 const dom={},store=new Map(),day={fuel:[],snacks:[],condiments:[]};
 const element=()=>({style:{},dataset:{},append(){},after(){},before(){},addEventListener(){},setAttribute(){},replaceChildren(){},querySelector:element,getContext:()=>({fillRect(){}})});
 const env={routine:{days:{today:day}},fetch,crypto,JSON,TextEncoder,TextDecoder,Response,AbortSignal,atob,btoa,document:{body:element(),createElement:element,addEventListener(){}},window:{},routineKey:'fake',addEventListener(){},setTimeout(){},setInterval(){},clearTimeout(){},$:id=>id==='startupLogo'?null:dom[id]??=element(),localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},confirm:()=>true,phoneZone:()=>'UTC',zoneParts:()=>({date:'2026-12-15'}),today:()=> '2026-12-15',activeFoodDate:()=> '2026-12-15',foodDay:()=>day,routineDay:()=>day,mealCounts:()=>({lean:0,fuel:0}),optionalLongDayFueling:()=>false,routineSave(){},renderRoutine(){},newFoodTime:()=>({time:Date.now()}),persistSuggestions(){},renderSuggestions(){},suggestionStatus(){},suggestionSaved:{items:[]}};
 const api=vm.runInNewContext(block('function recordMeal(','\n')+'\n'+block(" const endpoint='https://fuel-forward-record-sync"," const clone=x=>")+block(' const digest=s=>crypto.subtle.digest',' function apply(value,before)')+';({partnerFood,startPair,shareMeal,syncPair,get:()=>pair,submitIdea,boardStatus})',env);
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
assert.equal(item.publicState,'Published');
const payload=[...records.values()].at(-1).payload;
assert.deepEqual(JSON.parse(Buffer.from(payload.split('.')[1],'base64url').toString()),[{text:item.text}]);
assert.equal(a.boardStatus({state:'closed',labels:[{name:'Implemented'}],milestone:{title:'v1.8.3'},closed_at:'2026-12-15T01:00Z'}),'Implemented · v1.8.3 · 2026-12-15');
console.log('PASS pairing, privacy, offline retry, independent removal, deduplication, board payload and status');
const extra={name:'Dressing',quantity:2,grams:3,notes:'secret',photo:'private',time:Date.now()};
for(let i=0;i<2;i++){
 const entry={...extra};a.day.condiments.push(entry);
 a.partnerFood.queueFood(entry,'condiment');await settle();await b.syncPair()
}
assert.equal(b.day.condiments.length,2);
assert.equal(b.day.condiments[0].quantity,2);
assert.equal(b.day.condiments[0].grams,3);
assert.equal(b.day.condiments[0].notes,undefined);
assert.equal(b.day.condiments[0].photo,undefined);
function remove(phone,list,index,button){
 const buttons=[{style:{}},{style:{}},{style:{}}];
 phone.env.document.createElement=()=>({querySelectorAll:()=>buttons,querySelector:()=>({}),showModal(){},close(){}});
 phone.env.originalLabel=()=> 'today';
 phone.partnerFood.requestRemoval(list[index],list,{close(){}});
 assert.equal(buttons[1].disabled,false);
 buttons[button].onclick()
}
remove(b,b.day.condiments,0,2);assert.equal(b.day.condiments.length,2);
offline=true;remove(b,b.day.condiments,0,1);await settle();assert.equal(b.day.condiments.length,1);
offline=false;await b.syncPair();await a.syncPair();
assert.equal(a.day.condiments.length,1);assert.equal(a.day.condiments[0].sharedId,b.day.condiments[0].sharedId);
remove(a,a.day.condiments,0,0);await a.syncPair();await b.syncPair();
assert.equal(a.day.condiments.length,0);assert.equal(b.day.condiments.length,1);
const qrLib=readFileSync(new URL('../vendor/jsQR.js',import.meta.url),'utf8');
const decode=vm.runInNewContext(qrLib+';this.jsQR');
const QR=vm.runInNewContext(block(' function inviteEncoder(){',' function apply(value,before)')+';inviteEncoder()');
const qr=new QR(0,1),code='FFP1-0123456789abcdef0123456789abcdef';
qr.addData(code);qr.make();
const n=qr.getModuleCount(),width=(n+8)*7,data=new Uint8ClampedArray(width*width*4).fill(255);
for(let y=0;y<n*7;y++)for(let x=0;x<n*7;x++)if(qr.isDark(Math.floor(y/7),Math.floor(x/7))){
 const i=((y+28)*width+x+28)*4;data.fill(0,i,i+3)
}
assert.equal(decode(data,width,width).data,code);
console.log('PASS repeated servings, private fields, delete both offline, cancel, local delete and browser QR roundtrip')
const c=phone(),d=phone();
c.startPair(null);await settle();d.startPair(c.dom.pairText.textContent);await settle();await c.syncPair();
c.shareMeal('fuel');await settle();
assert.equal(c.day.fuel[0].awaitingPartner,true);
await d.syncPair();await d.syncPair();await c.syncPair();
assert.equal(d.day.fuel.length,1);assert.equal(c.day.fuel[0].awaitingPartner,undefined);
assert.equal(c.day.fuel[0].sharedId,d.day.fuel[0].sharedId);
assert.equal(c.day.fuel[0].sharedDirection,'outgoing');assert.equal(d.day.fuel[0].sharedDirection,'incoming');
delete c.day.fuel[0].sharedDirection;delete d.day.fuel[0].sharedDirection;await c.syncPair();await d.syncPair();assert.equal(c.day.fuel[0].sharedDirection,'outgoing');assert.equal(d.day.fuel[0].sharedDirection,'incoming');
const snack={name:'Snack',time:Date.now(),quantity:1};d.day.snacks.push(snack);
d.partnerFood.queueFood(snack,'snack');await settle();await c.syncPair();
assert.equal(c.day.snacks.length,1);assert.equal(c.day.snacks[0].sharedDirection,'incoming');assert.equal(d.day.snacks[0].sharedDirection,'outgoing');
console.log('PASS partner acknowledgement, reverse-direction snack');
for (const path of ['../app.js','../web-test/app.js']){
 const js=readFileSync(new URL(path,import.meta.url),'utf8');
 const nodes={};
 const element=()=>({children:[],dataset:{},append(...items){this.children.push(...items)},replaceChildren(){this.children=[]}});
 const view={document:{createElement:element},$:key=>nodes[key]??=element(),suggestionSaved:{items:['Submitted','Published','Queued',''].map((publicState,id)=>({id:String(id),text:String(id),publicState}))}};
 vm.runInNewContext(js.slice(js.indexOf('function renderSuggestions(){'),js.indexOf("$('suggestionForm').onsubmit"))+';renderSuggestions()',view);
 assert.equal(nodes.suggestionList.children.length,2);
 assert.deepEqual(nodes.suggestionList.children.map(card=>card.children[0].textContent),['2','3']);
 view.suggestionSaved.items.splice(2);vm.runInNewContext('renderSuggestions()',view);
 assert.equal(nodes.suggestionCount.hidden,true);
 assert.equal(nodes.suggestionList.children.length,0);
 assert.ok(!js.includes('max-height:45dvh;overflow:auto'));
}
console.log('PASS private queue hides existing and newly published items on both builds')

for(const prefix of ['../','../web-test/']){
 const js=readFileSync(new URL(prefix+'app.js',import.meta.url),'utf8'),css=readFileSync(new URL(prefix+'styles.css',import.meta.url),'utf8');
 const label=new Function(js.slice(js.indexOf('function partnerSyncLabel('),js.indexOf('function renderFoodHistory('))+';return partnerSyncLabel')();
 assert.equal(label({sharedDirection:'outgoing'}),'✓ Synced by me');
 assert.equal(label({sharedDirection:'incoming'}),'✓ Synced to me');
 assert.equal(label({}),'✓ Synced');
 assert.match(css,/grid-template-columns:minmax\(0,1fr\) 96px 78px/);
}
console.log('PASS direction labels and aligned shared-entry columns on both builds');
