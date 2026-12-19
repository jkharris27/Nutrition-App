const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const dir of ['','web-test']){
 const read=f=>fs.readFileSync(path.join(__dirname,'..',dir,f),'utf8');
 const app=read('app.js'),html=read('index.html');
 const section=(start,end)=>app.slice(app.indexOf(start),app.indexOf(end,app.indexOf(start)));
 const node=()=>({children:[],textContent:'',append(...nodes){this.children.push(...nodes)},replaceChildren(){this.children=[]},setAttribute(key,v){this[key]=v},get valueAsNumber(){return Number(this.value)}});
 const nodes={snackOptions:node(),logSelectedExtras:node()};
 const snack=[{name:'Snack Pack zero sugar juicy gel',serving:'1 cup (92 g)',calories:5,grams:1,protein:0,fat:0},
  {name:'No label',grams:null,fatUpperBound:1,caloriesUpperBound:5},
  {name:'Long test name '.repeat(6),productSize:'28 g',grams:0,calories:120,fat:2.5,protein:11}];
 const condiment=[{name:'Coffee creamer',serving:'1 packet',estimated:true,grams:0.4,calories:10,fat:1,protein:0.3}];
 const routine={extraFoods:{snack,condiment}},before=JSON.stringify(routine);
 const c=vm.createContext({document:{createElement:node},$:id=>nodes[id],routine});
 vm.runInContext(section('function productName(value)','const scanStateLabels=')+section('let extraPickerRows=','// Transport is bound')+section('function extraPickerDetails(', "$('logSelectedExtras').onclick="),c);
 const render=kind=>{c.renderExtraPicker(kind);return nodes.snackOptions.children.slice(1)};
 const data=row=>{
  const [label,controls]=row.children,[check,body]=label.children,[name,size,stats]=body.children;
  const values=stats.children.map(n=>n.children.map(x=>x.textContent));
  return {check,controls,name:name.textContent,size:size.textContent,values};
 };
 const rows=render('snack').map(data);
 assert.equal(rows[0].size,'1 cup (92 g)');
 assert.deepEqual(rows[0].values,[['Calories','5'],['Fat','0 g'],['Carbs','1 g'],['Protein','0 g']]);
 assert.equal(rows[1].size,'Size unknown');
 assert.deepEqual(rows[1].values.map(n=>n[1]),['<5','<1 g','—','—']);
 assert.equal(rows[2].size,'28 g');
 assert.match(rows[2].check['aria-label'],/Carbs 0 g/);
 const {check,controls}=rows[0];check.checked=true;check.onchange();assert.equal(controls.hidden,false);
 controls.children[2].onclick();assert.equal(controls.children[1].value,'2');
 assert.equal(data(nodes.snackOptions.children[1]).values[0][1],'5');
 assert.equal(nodes.logSelectedExtras.textContent,'Log selected (1)');
 const coffee=data(render('condiment')[0]);assert.equal(coffee.size,'1 packet · Estimated');
 assert.deepEqual(coffee.values.map(n=>n[1]),['10','1 g','0.4 g','0.3 g']);
 assert.equal(JSON.stringify(routine),before);
 assert.match(html,/Nutrition per serving\. Select items/);
 console.log('PASS',dir||'production','nutrition order, size, missing data, bounds, zero, controls and servings');
}
