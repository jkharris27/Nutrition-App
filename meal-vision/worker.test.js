import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";
const good={name:"Chicken and vegetables",items:["Chicken 120 g","Vegetables 150 g"],assumptions:"Portions estimated",calories:300,grams:15,fiber:4,sugar:5,protein:35,fat:10};
const modelMeal=({grams,...rest})=>({...rest,totalCarbsGrams:grams});
const origin="https://jkharris27.github.io";
const request=(body,source=origin)=>new Request("https://worker.test/analyze",{method:"POST",headers:{"Content-Type":"application/json",...(source?{Origin:source}:{})},body:JSON.stringify(body)});
const image="data:image/jpeg;base64,/9j/2Q==";
const env=(response=good,allow=true)=>({MEAL_LIMIT:{limit:async()=>({success:allow})},AI:{run:async(model,args)=>{assert.equal(model,"@cf/meta/llama-3.2-11b-vision-instruct");assert.equal(args.image,image);return {response:JSON.stringify(modelMeal(response))}}}});
test("returns structured meal and CORS",async()=>{const r=await worker.fetch(request({image}),env());assert.equal(r.status,200);assert.equal(r.headers.get("Access-Control-Allow-Origin"),origin);assert.deepEqual((await r.json()).meal,good)});
test("rejects bad images",async()=>assert.equal((await worker.fetch(request({image:"https://some.site/image"}),env())).status,400));
test("rejects unrelated origins",async()=>assert.equal((await worker.fetch(request({image},"https://other.example"),env())).status,403));
test("requires origin",async()=>assert.equal((await worker.fetch(request({image},null),env())).status,403));
test("rate limit",async()=>assert.equal((await worker.fetch(request({image}),env(good,false))).status,429));
test("missing service",async()=>assert.equal((await worker.fetch(request({image}),{})).status,503));
test("reject nonfood",async()=>assert.equal((await worker.fetch(request({image}),env({name:"",items:[]}))).status,422));
test("unknown carbs not silently invented",async()=>{const r=await worker.fetch(request({image}),env({...good,grams:2,fiber:4}));assert.equal((await r.json()).meal.grams,null)});
test("provider failure",async()=>{const e=env();e.AI.run=async()=>{throw Error("offline")};assert.equal((await worker.fetch(request({image}),e)).status,503)});

test("extracts a JSON estimate from model commentary",async()=>{
  const e=env();
  e.AI.run=async()=>({response:"Estimated nutrition follows.\n"+JSON.stringify(modelMeal(good))+"\nPortions are approximate."});
  const r=await worker.fetch(request({image}),e);
  assert.deepEqual((await r.json()).meal,good);
});

test("formats a descriptive vision response without sending the image again",async()=>{
  const e=env(); let calls=0;
  e.AI.run=async(model,args)=>{
    calls++;
    if(calls===1)return {response:"The image shows roast chicken with vegetables. The portion is about 300 kcal."};
    assert.equal(args.image,undefined);
    assert.equal(args.response_format.type,"json_schema");
    return {response:modelMeal(good)};
  };
  const r=await worker.fetch(request({image}),e);
  assert.deepEqual((await r.json()).meal,good);
  assert.equal(calls,2);
});

test("does not treat portion weight as carbohydrate or return an energy conflict as confirmed carbs",async()=>{
  const e=env();
  e.AI.run=async()=>({response:{...modelMeal(good),calories:1000,totalCarbsGrams:500,protein:50,fat:100}});
  const r=await worker.fetch(request({image}),e);
  const {meal}=await r.json();assert.equal(meal.grams,null);assert.match(meal.assumptions,/Verify the portion/);
  e.AI.run=async()=>({response:{...good,grams:500}});
  const r2=await worker.fetch(request({image}),e);
  assert.equal((await r2.json()).meal.grams,null);
});

test("a user correction overrides even a structured first estimate",async()=>{
 const notes="6 oz tofu instead of chicken, with half a cup of broccoli";
 const corrected={...good,name:"Tofu and broccoli",items:["Tofu 6 oz","Broccoli 1/2 cup"],grams:8,protein:20};
 const calls=[];
 const e=env();
 e.AI.run=async(model,args)=>{
   calls.push(model);
   if(args.image)return {response:modelMeal(good)};
   const data=JSON.parse(args.messages[1].content);
   assert.equal(data.mealDetails,notes);
   assert.equal(JSON.parse(data.imageReport).name,good.name);
   return {response:modelMeal(corrected)};
 };
 const res=await worker.fetch(request({image,notes}),e);
 assert.equal(res.status,200);
 assert.deepEqual((await res.json()).meal,corrected);
 assert.equal(calls.length,2);
});

test("first scan with food notes keeps valid recognition without a second model call",async()=>{
 const r=await worker.fetch(request({image,notes:"a little olive oil",correcting:false}),env());
 assert.deepEqual((await r.json()).meal,good);
});

test("repairs a structured vision report whose items use a different shape",async()=>{
 const e=env(); e.AI.run=async(_,args)=>({response:args.image?'{"foods":[{"name":"chicken"}]}':modelMeal(good)});
 const r=await worker.fetch(request({image}),e);
 assert.deepEqual((await r.json()).meal,good);
});

test("recognized foods survive a nutrition formatter outage without guessed numbers",async()=>{
 const e=env();e.AI.run=async(_,args)=>{
   if(args.image)return {response:{name:"Chicken and vegetables",items:["Chicken","Carrots"]}};
   throw Error("provider unavailable");
 };
 const r=await worker.fetch(request({image}),e);
 const {meal}=await r.json();assert.equal(r.status,200);assert.deepEqual(meal.items,["Chicken","Carrots"]);assert.equal(meal.grams,null);
});

test("legacy photo result survives a failed refinement; an explicit correction is never reported as applied",async()=>{
 const e=env();e.AI.run=async(_,args)=>{
   if(args.image)return {response:modelMeal(good)};
   throw Error("provider unavailable");
 };
 const legacy=await worker.fetch(request({image,notes:"tofu"}),e);
 assert.deepEqual((await legacy.json()).meal,{...good,detailsUnverified:true});
 const revision=await worker.fetch(request({image,notes:"tofu",correcting:true}),e);
 assert.equal(revision.status,503);assert.match((await revision.json()).error,/first estimate/);
});

test("returns the observed description when nutrition formatting is unavailable",async()=>{
 const e=env();e.AI.run=async(_,args)=>{
   if(args.image)return {response:"There are sliced cucumbers and carrots on a plate."};
   throw Error("provider unavailable");
 };
 const r=await worker.fetch(request({image}),e);
 assert.equal(r.status,200);assert.match((await r.json()).meal.photoDescription,/sliced cucumbers/);
});

test("edits only the reviewed meal with no new image inference, including older Android notes",async()=>{
 const previousMeal="Potatoes, carrots, cucumbers, cheese and butter";
 const notes="Add chicken, remove butter";
 const expected={...good,name:"Chicken and vegetables",items:["Chicken","Potatoes","Carrots","Cucumbers","Cheese"]};
 for(const body of [{previousMeal,notes,correcting:true},{image,notes:"Previous scan: "+previousMeal+"\nMy correction: "+notes}]){
  let calls=0;
  const e=env();
  e.AI.run=async(_,args)=>{
    calls++;assert.equal(args.image,undefined);
    assert.deepEqual(JSON.parse(args.messages[1].content),{imageReport:previousMeal,mealDetails:notes});
    return {response:modelMeal(expected)};
  };
  const r=await worker.fetch(request(body),e);
  assert.deepEqual((await r.json()).meal,expected);assert.equal(calls,1);
 }
});


test("label and front scan return transcription without meal estimation",async()=>{
 for(const mode of ["label","front"]){const e=env();let calls=0;const labelText="Serving size 1 bar (40g)\nCalories 150\nProtein 10g";e.AI.run=async(model,args)=>{calls++;assert.equal(args.image,image);assert.match(args.prompt,/Transcribe/);return {response:labelText}};const r=await worker.fetch(request({mode,image}),e);assert.equal(r.status,200);assert.deepEqual(await r.json(),{labelText});assert.equal(calls,1);}
});
test("unreadable label is not represented as zero nutrition",async()=>{const e=env();e.AI.run=async()=>({response:""});assert.equal((await worker.fetch(request({mode:"label",image}),e)).status,422)});
