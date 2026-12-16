// This queue is PUBLIC. Treat every field as untrusted user input.
import {createHash} from 'node:crypto';
const hash=s=>createHash('sha256').update(s).digest('hex');
const repo='jkharris27/Nutrition-App';
const endpoint='https://fuel-forward-record-sync.harrisj1122.workers.dev/v1/vault';
async function github(path,body){
 const r=await fetch('https://api.github.com/repos/'+repo+path,{headers:{Authorization:'Bearer '+process.env.GH_TOKEN,'Content-Type':'application/json'},...(body?{method:'POST',body:JSON.stringify(body)}:{})});
 if(!r.ok)throw Error('GitHub '+r.status);
 return r.json()
}
if(!(await github('')).has_issues)throw Error('Issues disabled');
const seen=new Set();
for(let page=1;;page++){
 const issues=await github('/issues?state=all&per_page=100&creator=github-actions%5Bbot%5D&page='+page);
 for(const issue of issues)seen.add(issue.body?.split('\n')[0]);
 if(issues.length<100)break
}
let count=0;
for(let back=0;back<7;back++){
 const day=new Date(Date.now()-back*86400000).toISOString().slice(0,10);
 const r=await fetch(endpoint,{headers:{Origin:'https://jkharris27.github.io',Authorization:'Bearer '+hash('ff-public-ideas-v1:'+day)}});
 if(!r.ok)throw Error('Queue '+r.status);
 const {payload}=await r.json();
 if(!payload)continue;
 let items;
 try{items=JSON.parse(Buffer.from(payload.split('.')[1],'base64url').toString())}catch{continue}
 if(!Array.isArray(items))continue;
 console.log(day,items.length,"public entries");
 for(const item of items.slice(0,100)){
  if(typeof item?.text!=='string'||!item.text.trim()||item.text.length>4000)continue;
  const text=item.text.trim().normalize('NFC').replace(/\r\n?/g,'\n');
  const marker='<!-- ff-idea-'+hash(text)+' -->';
  if(seen.has(marker)||count>=8)continue;
  // No live mentions, markdown, slash commands or automatic issue closing.
  const clean=text.replaceAll('@','＠').replaceAll('#','＃').replace(/[\x00-\x09\x0b-\x1f\x7f]/g,' ');
  await github('/issues',{title:'[Suggestion] '+clean.replace(/\s+/g,' ').slice(0,90),body:marker+'\n\n'+clean.split('\n').map(line=>'    '+line).join('\n')});
  seen.add(marker);count++;
 }
}
console.log('Published',count,'suggestions');
