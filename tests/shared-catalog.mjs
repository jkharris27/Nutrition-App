import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const paths=['../app.js','../web-test/app.js'];
for(const path of paths){
 test(path+' shared catalog UI and partner favorites',()=>{
  const src=readFileSync(new URL(path,import.meta.url),'utf8');
  new vm.Script(src);
  assert.match(src,/function browseSharedFoods\(kind\)/);
  assert.match(src,/Browse master catalog/);
  assert.match(src,/function suggestCatalogFood\(food,kind\)/);
  assert.match(src,/function favoriteIncomingFood\(meal\)/);
  assert.match(src,/favoriteIncomingFood\(meal\);return true/);
  assert.match(src,/suggestCatalogFood\(f,extraKind\)/);
 });
}
