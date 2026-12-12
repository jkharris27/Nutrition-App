import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker,{Vault} from './worker.mjs';
const origin='https://jkharris27.github.io';
function setup(){
 const objects=new Map();
 const env={VAULT:{idFromName:x=>x,get(id){if(!objects.has(id)){const map=new Map();const storage={get:k=>map.get(k),put:(k,v)=>map.set(k,v),transaction:fn=>fn(storage)};objects.set(id,new Vault({storage}));}return objects.get(id)}}};
 const call=(method,token='a'.repeat(64),body,from=origin)=>worker.fetch(new Request('https://fuel-forward-record-sync.example/v1/vault',{method,headers:{Origin:from,Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env);
 return {call,objects};
}
const payload='a'.repeat(16)+'.'+'b'.repeat(60);
test('blocks unauthorized origins and malformed credentials',async()=>{const {call}=setup();assert.equal((await call('GET','a'.repeat(64),undefined,'https://other.example')).status,403);assert.equal((await call('GET','bad')).status,401)});
test('independent vaults, revision checks, encrypted payload round trip',async()=>{const {call}=setup();const a='a'.repeat(64),b='b'.repeat(64);assert.deepEqual(await (await call('GET',a)).json(),{revision:0,payload:null});assert.equal((await call('PUT',a,{expected:0,payload})).status,200);assert.deepEqual(await (await call('GET',a)).json(),{revision:1,payload});assert.deepEqual(await (await call('GET',b)).json(),{revision:0,payload:null});assert.equal((await call('PUT',a,{expected:0,payload})).status,409)});
test('rejects malformed payload',async()=>{const {call}=setup();assert.equal((await call('PUT','a'.repeat(64),{expected:0,payload:'plaintext'})).status,400)});
test('preflight supports native and web clients',async()=>{const {call}=setup();for(const from of [origin,'https://appassets.androidplatform.net']){const r=await call('OPTIONS','a'.repeat(64),undefined,from);assert.equal(r.status,204);assert.equal(r.headers.get('Access-Control-Allow-Origin'),from)}});
