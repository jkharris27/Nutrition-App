import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
for(const path of ['../app.js','../web-test/app.js']){
 const src=readFileSync(new URL(path,import.meta.url),'utf8');
 const block=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i);return src.slice(i,j)};
 const build=(saved,native,request)=>{
  const ctx=vm.createContext({localStorage:{getItem:()=>saved},window:{ThriveHealth:native},Response,AbortController,setTimeout,clearTimeout,fetch:request,routineSave:()=>{},request});
  return vm.runInContext(block('const routineKey=', 'function routineSave(){')+
   block('let nativeCatalogCall;', 'function refreshExtraFavorites')+
   block('const catalogKinds=', 'function collectProducts(')+
   block('function scanCatalog(kind)', 'function scanCatalogIndex')+
   block(' function isMain(type)', ' function sameMeal')+
   block(' function favoriteIncomingFood(meal)', ' function addIncoming(')+
   'nativeCatalogCall=request;({routine,scanCatalog,favoriteIncomingFood,removeFavorite,allowFavorite,catalogRequest,suggestCatalogFood})',ctx);
 };
 test(path+' startup, partner favorites, removals and duplicate protection',()=>{
  new vm.Script(src);
  const a=build(null),b=build(null);
  const incoming={type:'snack',name:'Dried  fruit',grams:0,calories:60,quantity:3,notes:'personal',sharedId:'private',proteinUpperBound:1};
  assert.ok(a.favoriteIncomingFood(incoming));
  assert.equal(a.favoriteIncomingFood({...incoming,name:'DRIED fruit'}),false);
  const saved=a.scanCatalog('snack').at(-1);
  assert.equal(saved.grams,0);assert.equal(saved.proteinUpperBound,1);
  for(const field of ['notes','quantity','sharedId'])assert.ok(!(field in saved));
  assert.equal(a.favoriteIncomingFood({type:'fuel'}),false);
  assert.equal(a.favoriteIncomingFood({type:'fuel',name:'Fueling #3'}),false);
  assert.ok(a.favoriteIncomingFood({type:'lean',name:'Lentil salad'}));
  assert.ok(a.favoriteIncomingFood({type:'fuel',name:'Caramel bar'}));
  assert.equal(a.scanCatalog('lean').length,1);
  assert.equal(a.scanCatalog('fuel').length,1);
  for(const kind of ['snack','condiment'])for(const f of [...a.scanCatalog(kind)])a.removeFavorite(kind,f);
  const after=build(JSON.stringify(a.routine));
  for(const kind of ['snack','condiment']){
   assert.equal(after.scanCatalog(kind).length,0);
   assert.equal(b.scanCatalog(kind).length,0);
  }
  assert.equal(after.favoriteIncomingFood(incoming),false);
  after.allowFavorite('snack',incoming.name);
  assert.equal(after.favoriteIncomingFood(incoming),true);
  assert.match(src,/favoriteIncomingFood\(meal\);return true/);
 });
 test(path+' removes only the sparse ranch snack without rewriting history',()=>{
  const bad={type:'snack',name:'RANCH FLAVORED NET WT1207',calories:160,protein:20};
  const good={type:'snack',name:'Ranch net nt 12 flavored',serving:'1 Bag (36g)',grams:4,fat:8};
  const data={days:{today:{snacks:[bad]}},extraFoods:{snack:[bad,good],condiment:[]},catalogProducts:{'snack:ranch flavored net wt1207':bad,'snack:ranch net nt 12 flavored':good}};
  const a=build(JSON.stringify(data));
  assert.equal(a.scanCatalog('snack').length,1);assert.equal(a.scanCatalog('snack')[0].serving,good.serving);
  assert.equal(a.routine.days.today.snacks[0].name,bad.name);
  assert.equal(a.favoriteIncomingFood(bad),false);
  assert.equal(Object.keys(a.routine.catalogProducts).length,1);
 });
 for(const native of [true,false])test(path+' '+(native?'Android':'web')+' catalog transport and privacy',async()=>{
  const calls=[];
  const a=build(null,native,async(url,options)=>{
   calls.push({url,options});
   const body=JSON.stringify(options.method==='GET'?{items:[]}:{status:'pending'});
   return native?{status:200,body}:new Response(body);
  });
  assert.deepEqual(await (await a.catalogRequest()).json(),{items:[]});
  const food={name:'Sample',type:'snack',notes:'private',grams:0,quantity:3,time:12345,caloriesUpperBound:1};
  a.favoriteIncomingFood(food);assert.equal(calls.length,1);
  assert.equal(await a.suggestCatalogFood(food,'snack'),'pending');
  assert.deepEqual(JSON.parse(calls[1].options.body),{name:'Sample',type:'snack',grams:0,caloriesUpperBound:1,serving:''});
  for(const {url,options} of calls){
   assert.equal(url,native?'foodCatalog':'https://fuel-forward-record-sync.harrisj1122.workers.dev/v1/catalog');
   assert.ok(!options.auth&&!options.headers?.Authorization);
  }
 });
}
