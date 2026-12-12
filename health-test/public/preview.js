const $=id=>document.getElementById(id),status=s=>$('status').textContent=s;
const dateStr=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');

let busy=false
function connected(on){
 $('connect').hidden=on
 $('refresh').hidden=$('disconnect').hidden=!on
 if(!on)$('rows').replaceChildren()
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
  const {rows,missing}=await response.json()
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
 status(location.hash==='#identity'?'Could not confirm your Google Health profile.':'Sign-in did not finish. Try again.')
 history.replaceState(null,'','/')
}else refresh()
function auto(){if($('connect').hidden)refresh()}
document.addEventListener('visibilitychange',auto)
setInterval(auto,300000)
