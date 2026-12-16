// Publish a single bot-maintained release-history issue; existing native and web clients
// already have a fixed, read-only GitHub issue feed. No new APK bridge or user data is needed.
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
export const marker='<!-- ff-release-history-v1 -->';
export function parseReleases(subjects){
 const seen=new Set(), result=[];
 const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'});
 const dayFor=stamp=>{if(!stamp||!Number.isFinite(Date.parse(stamp)))return undefined;const parts=formatter.formatToParts(new Date(stamp));return ['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-')};
 for(const line of subjects.split('\n')){
  const split=line.indexOf('\t'),stamp=split<0?'':line.slice(0,split),subject=split<0?line:line.slice(split+1);
  const m=subject.match(/^Release v?(\d+\.\d+\.\d+):\s*(.+)$/i);
  if(!m||seen.has(m[1]))continue;
  seen.add(m[1]);
  const summary=m[2].trim().replace(/^[a-z]/,c=>c.toUpperCase()).slice(0,180);
  const day=dayFor(stamp);if(summary)result.push({version:m[1],summary,...(day?{day}:{})});
  if(result.length>=30)break;
 }
 return result;
}
export function releaseBody(items){
 return marker+'\n<!-- ff-release-data:'+JSON.stringify(items).replaceAll('-->','--\\u003e')+' -->\n\n## Recent Fuel Forward releases\n'+items.map(x=>'- **'+x.version+'** — '+x.summary.replaceAll('@','＠')).join('\n')+'\n';
}
async function publish(){
 const repo=process.env.GITHUB_REPOSITORY;
 if(repo!=='jkharris27/Nutrition-App'||!process.env.GH_TOKEN)throw Error('Missing release-history publishing configuration');
 const items=parseReleases(execFileSync('git',['log','--first-parent','--format=%cI%x09%s','-n','400'],{encoding:'utf8'}));
 if(!items.length)throw Error('No release commits found');
 const body=releaseBody(items);
 async function github(path,method='GET',data){
  const r=await fetch('https://api.github.com/repos/'+repo+path,{method,headers:{Authorization:'Bearer '+process.env.GH_TOKEN,'Content-Type':'application/json','User-Agent':'Fuel-Forward-Release-History'},...(data?{body:JSON.stringify(data)}:{})});
  if(!r.ok)throw Error('GitHub '+r.status);
  return r.json();
 }
 let existing;
 for(let page=1;!existing;page++){
  const rows=await github('/issues?state=all&creator=github-actions%5Bbot%5D&per_page=100&page='+page);
  existing=rows.find(row=>row.user?.login==='github-actions[bot]'&&row.body?.startsWith(marker+'\n'));
  if(rows.length<100)break;
 }
 if(existing){
  if(existing.body!==body)await github('/issues/'+existing.number,'PATCH',{body});
 }else{
  const created=await github('/issues','POST',{title:'Fuel Forward release history (automatic)',body});
  await github('/issues/'+created.number,'PATCH',{state:'closed',state_reason:'completed'});
 }
 console.log('Published',items.length,'release summaries');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await publish();
