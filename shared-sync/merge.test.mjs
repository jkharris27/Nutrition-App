import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mergeRecords} from './merge.mjs';
test('separate days combine on initial pairing',()=>{const r=mergeRecords(undefined,{days:{a:{fuel:[1]}}},{days:{b:{fuel:[2]}}});assert.deepEqual(JSON.parse(JSON.stringify(r.value)),{days:{a:{fuel:[1]},b:{fuel:[2]}}});assert.equal(r.conflicts.length,0)});
test('no silent overwrite of competing food edits',()=>{assert.equal(mergeRecords({fuel:[1]},{fuel:[2]},{fuel:[3]}).conflicts.length,1)});
test('deletion propagates after baseline',()=>{assert.deepEqual(JSON.parse(JSON.stringify(mergeRecords({days:{a:1}},{days:{}},{days:{a:1}}).value)),{days:{}})});
test('offline changes to distinct fields combine',()=>{const x=mergeRecords({steps:1,water:[]},{steps:2,water:[]},{steps:1,water:[8]});assert.equal(x.conflicts.length,0);assert.deepEqual(JSON.parse(JSON.stringify(x.value)),{steps:2,water:[8]})});
test('empty local array does not delete initial remote record',()=>assert.deepEqual(JSON.parse(JSON.stringify(mergeRecords(undefined,{fuel:[]},{fuel:[1]}).value)),{fuel:[1]}));
