// Exercise the actual page at phone sizes with no access to user data.
import {readFileSync,writeFileSync,mkdtempSync,rmSync,copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const dir=mkdtempSync(tmpdir()+'/ff-screen-');
try{
 for(const f of ['app.js','styles.css','icon-512.png','share-qr.svg'])copyFileSync(f,dir+'/'+f);
 const sizes=[[320,568],[360,640],[375,667],[390,740],[393,852],[412,824],[430,932],[844,390]];
 const html=readFileSync('index.html','utf8').replace('<main>',`<script>
 window.fetch=async()=>Response.json([]);
 const samples={};
 for(let i=0;i<30;i++){
  const tm=Date.now()-i*86400000;
  samples[new Date(tm).toISOString().slice(0,10)]={weightLb:190+i*.3,weightTime:tm,weightSource:'Manual',steps:4500,fuel:[],snacks:[],water:[],condiments:[]}
 }
 localStorage.setItem('step-it-up-routine-v1',JSON.stringify({days:samples,goal:8000,waterGoal:64}));
 </script><main>`);
 writeFileSync(dir+'/fixture.html',html);
 const frames=sizes.map(([w,h])=>'<iframe width="'+w+'" height="'+h+'" src="fixture.html"></iframe>').join('');
 writeFileSync(dir+'/page.html','<!doctype html><style>iframe{position:absolute;top:0;left:0;border:0}</style>'+frames+`<script>
 window.onload=()=>setTimeout(()=>{
  const report=[...document.querySelectorAll('iframe')].map(frame=>{
   const doc=frame.contentDocument,m=doc.querySelector('main'),root=doc.documentElement;
   const split=doc.getElementById('steps').getBoundingClientRect().left>doc.getElementById('fueling').getBoundingClientRect().right;
   const cards=[...m.querySelectorAll(':scope>.card')].map(x=>x.getBoundingClientRect());
   return {split,width:root.clientWidth,height:root.clientHeight,extra:root.scrollHeight-root.clientHeight,wide:root.scrollWidth-root.clientWidth,
    fit:m.dataset.fit,scale:m.style.zoom||1,chart:doc.querySelectorAll('.metric-chart circle').length,
    headerTop:doc.querySelector('main>header').getBoundingClientRect().top,bottom:Math.ceil(Math.max(...cards.map(c=>c.bottom)))}
  });
  const frames=[...document.querySelectorAll('iframe')];
  function open(id){for(const frame of frames){const d=frame.contentDocument;d.getElementById(id).click()}}
  function inspect(cardId,panelId){
   return frames.map(frame=>{
    const d=frame.contentDocument,w=frame.contentWindow,root=d.documentElement;
    const card=d.getElementById(cardId).getBoundingClientRect(),panel=d.getElementById(panelId).getBoundingClientRect();
    const header=d.querySelector('main>header').getBoundingClientRect();
    const top=header.bottom,bottom=root.clientHeight;
    const target=card.height<=bottom-top-8?card:panel;
    const split=d.getElementById('steps').getBoundingClientRect().left>d.getElementById('fueling').getBoundingClientRect().right;
    return {split,width:root.clientWidth,height:root.clientHeight,open:!d.getElementById(panelId).hidden,
     visible:target.height>bottom-top-8?target.top>=top-2&&target.top<bottom:target.top>=top-2&&target.bottom<=bottom+2,
     scroll:w.scrollY};
   });
  }
  for(const frame of frames)frame.contentDocument.getElementById('startupSkip').click();
  open('metricsExpand');
  setTimeout(()=>{
   const metrics=inspect('steps','bodyMetricsExtra');
   open('metricsExpand');open('coachExpand');
   setTimeout(()=>{
    const coaching=inspect('coaching','coachDetails');
    open('coachExpand');
    setTimeout(()=>{
     const collapsed=frames.map(frame=>{const d=frame.contentDocument,r=d.documentElement;return {fit:d.querySelector('main').dataset.fit,extra:r.scrollHeight-r.clientHeight,scroll:frame.contentWindow.scrollY}});
     document.body.textContent='RESULT'+JSON.stringify({report,metrics,coaching,collapsed})+'END'
    },300);
   },300);
  },300);
 },1500)
 </script>`);
 const out=execFileSync('google-chrome',['--headless','--disable-gpu','--allow-file-access-from-files','--hide-scrollbars','--virtual-time-budget=3500','--user-data-dir='+dir+'/profile','--dump-dom',pathToFileURL(dir+'/page.html').href],{encoding:'utf8',timeout:45000,stdio:['ignore','pipe','ignore']});
 const {report:rows,metrics,coaching,collapsed}=JSON.parse(out.match(/<body>RESULT(.*?)END<\/body>/)[1]);
 console.table(rows);
 assert.equal(rows.length,sizes.length);
 for(const row of [...rows,...metrics,...coaching])assert.equal(row.split,row.width>row.height,JSON.stringify(row));
 for(const row of rows)assert.ok(row.fit&&row.chart>0&&row.extra===0&&row.wide===0&&row.bottom<=row.height&&row.headerTop>=0,JSON.stringify(row));
 for(const row of [...metrics,...coaching])assert.ok(row.open&&row.visible,JSON.stringify(row));
 for(const row of collapsed)assert.ok(row.fit&&row.extra===0&&row.scroll===0,JSON.stringify(row));
}finally{rmSync(dir,{recursive:true,force:true})}
