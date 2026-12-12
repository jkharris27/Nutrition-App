// Merge records conservatively; concurrent edits of the same atomic field stop sync.
export const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const own=(x,k)=>object(x)&&Object.hasOwn(x,k)?x[k]:undefined;
const unsafe=new Set(['__proto__','constructor','prototype']);
export function mergeRecords(base,local,remote){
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
