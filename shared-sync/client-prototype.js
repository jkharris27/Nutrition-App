
// Shared-records prototype. Enable only after the separate Worker is deployed and verified.
(()=>{
 const endpoint='https://fuel-forward-record-sync.harrisj1122.workers.dev/v1/vault';
 const configKey=routineKey+'-shared-vault-config-v1', baseKey=routineKey+'-shared-vault-base-v1', recoveryKey=routineKey+'-shared-vault-recovery-v1';
 const enc=new TextEncoder(), dec=new TextDecoder();
 const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
 const b64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')};
 const unb64=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
 const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
 const clone=x=>JSON.parse(JSON.stringify(x));
 function snapshot(){const data=clone(routine);delete data.notified;return {workout:clone(state),routine:data}}
 function valid(x){return x&&x.workout&&typeof x.workout.start==='string'&&x.workout.logs&&x.routine&&x.routine.days&&typeof x.routine.days==='object'&&!Array.isArray(x.routine.days)}
 // Merge records conservatively; concurrent edits of the same atomic field stop sync.
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const own=(x,k)=>object(x)&&Object.hasOwn(x,k)?x[k]:undefined;
const unsafe=new Set(['__proto__','constructor','prototype']);
function mergeRecords(base,local,remote){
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

 const pane=document.createElement('details');pane.innerHTML='<summary>Sync personal records (experimental)</summary><p class="muted">Use a separate private pairing code for each person. Enter the same code on your other installations. Keep a private copy of it for recovery. Never share it with another person.</p><label>Private pairing code<input id="vaultPairCode" type="password" autocomplete="off" spellcheck="false" autocapitalize="none"></label><button type="button" id="vaultReveal" class="wide">Show or hide code</button><button type="button" id="vaultCreate" class="wide">Create my private sync code</button><button type="button" id="vaultJoin" class="wide">Connect this installation</button><button type="button" id="vaultSyncNow" class="wide">Sync now</button><button type="button" id="vaultStop" class="wide">Disconnect this installation</button><p id="vaultStatus" class="muted" role="status"></p><button type="button" id="vaultConflictLocal" class="wide" hidden>Keep this installation’s conflicting fields</button><button type="button" id="vaultConflictRemote" class="wide" hidden>Keep shared conflicting fields</button>';
 const anchor=$('backup')?.closest('details');if(!anchor)return;anchor.before(pane);
 let config=read(configKey),busy=false,conflict=null;
 const status=s=>$('vaultStatus').textContent=s;
 const controls=()=>{$('vaultSyncNow').disabled=!config||busy;$('vaultStop').disabled=!config||busy;$('vaultCreate').disabled=!!config||busy;$('vaultJoin').disabled=!!config||busy;$('vaultConflictLocal').hidden=$('vaultConflictRemote').hidden=!conflict};
 const digest=s=>crypto.subtle.digest('SHA-256',enc.encode(s));
 async function keys(code){return {auth:hex(await digest('fuel-forward-auth-v1:'+code)),aes:await crypto.subtle.importKey('raw',await digest('fuel-forward-encrypt-v1:'+code),'AES-GCM',false,['encrypt','decrypt'])}}
 async function seal(data,aes,revision){const iv=crypto.getRandomValues(new Uint8Array(12));const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('fuel-forward-records-v1:'+revision)},aes,enc.encode(JSON.stringify(data)));return b64(iv)+'.'+b64(new Uint8Array(cipher))}
 async function open(data,aes,revision){const [iv,cipher]=data.split('.');return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(iv),additionalData:enc.encode('fuel-forward-records-v1:'+revision)},aes,unb64(cipher))))}
 async function api(method,auth,body){return fetch(endpoint,{method,mode:'cors',credentials:'omit',cache:'no-store',headers:{Authorization:'Bearer '+auth,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(20000)})}
 function apply(value,before){
  if(!valid(value))throw Error('Invalid records');
  // Always preserve the pre-sync snapshot before modifying either local record.
  write(recoveryKey,before);
  const oldState=state,oldRoutine=routine;
  try{state=clone(value.workout);routine={...clone(value.routine),notified:oldRoutine.notified||{}};localStorage.setItem(key,JSON.stringify(state));localStorage.setItem(routineKey,JSON.stringify(routine))}
  catch(e){state=oldState;routine=oldRoutine;try{localStorage.setItem(key,JSON.stringify(state));localStorage.setItem(routineKey,JSON.stringify(routine))}catch{}throw e}
  render();renderRoutine();fuelTick();
 }
 function resolveAtPath(value,source,paths){const out=clone(value);for(const path of paths){const parts=path.split('.').slice(1);if(parts.some(p=>['__proto__','prototype','constructor'].includes(p)))throw Error('Unsafe field');let dest=out,src=source;for(const p of parts.slice(0,-1)){dest=dest[p];src=src?.[p]}const last=parts.at(-1);if(src&&Object.hasOwn(src,last))dest[last]=clone(src[last]);else delete dest[last]}return out}
 async function sync(choice){
  if(!config||busy||document.hidden)return;
  busy=true;controls();
  try{
   const before=snapshot(),k=await keys(config.code),base=read(baseKey);
   const res=await api('GET',k.auth);if(!res.ok)throw Error('Service unavailable');
   const row=await res.json();if(!Number.isSafeInteger(row.revision)||row.revision<0)throw Error('Invalid revision');
   const remote=row.payload?await open(row.payload,k.aes,row.revision):null;
   if(remote&&!valid(remote))throw Error('Invalid remote records');
   if(!remote&&(base||!config.create))throw Error('No shared history found for this code; check the code or create a new vault on your original device');
   if(base&&row.revision<base.revision)throw Error('Shared revision older than saved baseline');
   let merged=before,paths=[];
   if(remote){const result=mergeRecords(base?.value,before,remote);merged=result.value;paths=result.conflicts}
   if(paths.length){
    if(!choice||!conflict||conflict.revision!==row.revision||!equal(conflict.local,before)){
     conflict={revision:row.revision,local:before,paths};status('Overlapping changes: '+paths.length+' field(s). No records overwritten. Choose which conflicting fields to keep. Nonconflicting fields are retained.');return
    }
    if(choice==='remote')merged=resolveAtPath(merged,remote,paths);
   }
   conflict=null;
   if(!equal(before,snapshot())){status('Records changed during sync; will retry.');return}
   // Reserve room for a recovery snapshot and baseline before a remote write.
   write(recoveryKey,before);
   let revision=row.revision;
   if(!remote||!equal(remote,merged)){
    const payload=await seal(merged,k.aes,row.revision+1);
    const put=await api('PUT',k.auth,{expected:row.revision,payload});
    if(put.status===409){status('Another installation updated records; will retry.');return}
    if(!put.ok)throw Error('Save unavailable');revision=(await put.json()).revision;
    if(revision!==row.revision+1)throw Error('Invalid save revision');
   }
   if(!equal(before,snapshot())){status('Records changed while saving; will reconcile next sync.');return}
   if(!equal(before,merged))apply(merged,before);
   write(baseKey,{revision,value:merged});if(config.create){config={code:config.code,create:false};write(configKey,config)}status('Synced '+new Date().toLocaleTimeString());
  }catch(e){status('Sync paused: '+String(e.message||'unavailable')+'. Local records retained.')}
  finally{busy=false;controls()}
 }
 function connect(code,create=false){if(!/^[a-f0-9]{64}$/.test(code)){status('Enter the complete private pairing code.');return}if(config)return;try{localStorage.removeItem(baseKey);write(configKey,{code,create});config={code,create};$('vaultPairCode').value=code;controls();sync()}catch{status('Unable to save sync configuration; existing records unchanged.')}}
 $('vaultReveal').onclick=()=>{const i=$('vaultPairCode');i.type=i.type==='password'?'text':'password';i.focus();i.select()};
 $('vaultCreate').onclick=()=>{if(config)return;const code=hex(crypto.getRandomValues(new Uint8Array(32)));$('vaultPairCode').value=code;$('vaultPairCode').type='text';connect(code,true)};
 $('vaultJoin').onclick=()=>connect($('vaultPairCode').value.trim().toLowerCase());
 $('vaultSyncNow').onclick=()=>sync();
 $('vaultStop').onclick=()=>{if(busy)return;localStorage.removeItem(configKey);localStorage.removeItem(baseKey);config=null;conflict=null;$('vaultPairCode').value='';status('Disconnected. Local records remain on this installation.');controls()};
 $('vaultConflictLocal').onclick=()=>sync('local');$('vaultConflictRemote').onclick=()=>sync('remote');
 if(config){$('vaultPairCode').value=config.code;status('Connected to private vault.');sync()}else status('Not connected; records are stored locally.');
 controls();setInterval(()=>sync(),60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
})();
