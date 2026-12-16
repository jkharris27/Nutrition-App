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
   const cards=[...m.querySelectorAll(':scope>.card')].map(x=>x.getBoundingClientRect());
   return {width:root.clientWidth,height:root.clientHeight,extra:root.scrollHeight-root.clientHeight,wide:root.scrollWidth-root.clientWidth,
    fit:m.dataset.fit,scale:m.style.zoom||1,chart:doc.querySelectorAll('.metric-chart circle').length,
    headerTop:doc.querySelector('main>header').getBoundingClientRect().top,bottom:Math.ceil(Math.max(...cards.map(c=>c.bottom)))}
  });
  document.body.textContent='RESULT'+JSON.stringify(report)+'END'
 },1500)
 </script>`);
 const out=execFileSync('google-chrome',['--headless','--disable-gpu','--allow-file-access-from-files','--hide-scrollbars','--virtual-time-budget=3500','--user-data-dir='+dir+'/profile','--dump-dom',pathToFileURL(dir+'/page.html').href],{encoding:'utf8',timeout:45000,stdio:['ignore','pipe','ignore']});
 const rows=JSON.parse(out.match(/<body>RESULT(.*?)END<\/body>/)[1]);
 console.table(rows);
 assert.equal(rows.length,sizes.length);
 for(const row of rows)assert.ok(row.fit&&row.chart>0&&row.extra===0&&row.wide===0&&row.bottom<=row.height&&row.headerTop>=0,JSON.stringify(row));
}finally{rmSync(dir,{recursive:true,force:true})}
