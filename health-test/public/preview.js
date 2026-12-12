const $=id=>document.getElementById(id),status=s=>$('status').textContent=s;
const dateStr=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');

let busy=false
function connected(on){
 $('connect').hidden=on
 $('refresh').hidden=$('disconnect').hidden=!on
 if(!on){$('rows').replaceChildren();$('breakdown').replaceChildren();$('sources').hidden=true}
}
async function refresh(){
 if(busy||document.hidden)return
 busy=true
 const now=new Date(),from=new Date(now),to=new Date(now)
 from.setDate(from.getDate()-29)
 to.setDate(to.getDate()+1)
 try{
  const response=await fetch('/sync',{method:'POST',body:JSON.stringify({start:dateStr(from),end:dateStr(to)})})
  if(response.status===401){
   connected(false)
   return status('Connect to begin or renew your test session.')
  }
  if(response.status===503)return status('Test server setup is incomplete.')
  if(!response.ok)throw Error()
  connected(true)
  const {rows,missing,sources}=await response.json()
  const box=$('breakdown')
  box.replaceChildren()
  $('sources').hidden=false
  const line=text=>{const el=document.createElement('p');el.textContent=text;box.append(el)}
  if(!sources)line('Source lookup unavailable.')
  else{
   for(const group of sources.groups)line(group.label+' — '+group.count.toLocaleString()+' steps')
   if(!sources.groups.length)line('No usable individual step records today.')
   else if(!sources.groups.some(g=>g.label==='Samsung Health'))line('No records identified as Samsung Health.')
   if(sources.skipped)line('Incomplete breakdown. Some records could not be read.')
  }
  rows.reverse()
  $('rows').replaceChildren();for(const row of rows){const tr=document.createElement('tr');for(const v of [row.date,row.steps,row.weightLb?.value,row.bodyFatPct?.value]){const td=document.createElement('td');td.textContent=v==null?'—':String(v);tr.append(td)}$('rows').append(tr)}
  status('Checked at '+now.toLocaleTimeString()+'. '+(missing.length?'Unable to read '+missing.join(', '):rows.length+' days returned.'))
 }catch{status('Sync failed. Previously displayed readings may be outdated.')}
 finally{busy=false}
}
$('disconnect').onclick=async()=>{
 if(busy)return status('Wait for this refresh to finish, then disconnect.')
 busy=true
 connected(false)
 try{
  const res=await fetch('/disconnect',{method:'POST'})
  status(res.ok?'Disconnected.':'Check Google Account permissions to confirm removal.')
 }catch{status('Disconnect failed. Reload to retry.')}
 finally{busy=false}
}
$('refresh').onclick=refresh
if(location.hash){
 connected(false)
 const messages=new Map(Object.entries({
  invalid_client:'Google rejected the client credentials. Check the secret for this web client in Cloudflare.',
  unauthorized_client:'Google has not authorized this client for web sign-in.',
  redirect_uri_mismatch:'The callback address does not match the Google web client.',
  invalid_request:'Google rejected the sign-in request format.',
  invalid_scope:'Google rejected a requested permission.',
  expired:'The sign-in code expired or was already used. Start again.',
  token:'Google did not issue an access token.',
  denied:'Google did not grant access. Check the test account and permissions.',
  cancelled:'Google returned without a sign-in code.',
  offline:'Google did not grant access for automatic renewal.',
  exchange:'The test server could not complete the Google token request.',
  identity:'Could not verify your Google Health profile. Check that the same account is linked in Google Health.',
  session:'The server could not save the encrypted sign-in session.'
 }))
 status(messages.get(location.hash.slice(1))||'Please start a new connection.')
 history.replaceState(null,'','/')
}else refresh()
function auto(){if($('connect').hidden)refresh()}
document.addEventListener('visibilitychange',auto)
setInterval(auto,300000)
