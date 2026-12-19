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
 vm.runInContext(section('function productName(value)','const scanStateLabels=')+section('let extraPickerRows=','// Transport is bound')+section('function compactInfo(', 'async function browseSharedFoods(')+section('function extraPickerDetails(', "$('logSelectedExtras').onclick="),c);
 const render=kind=>{c.renderExtraPicker(kind);return nodes.snackOptions.children.slice(1)};
 const data=row=>{
  const [label,controls,info]=row.children,[check,body]=label.children,[size,stats]=info.children;
  return {check,controls,name:body.children[0].textContent,size:size.textContent,values:stats.textContent};
 };
 const rows=render('snack').map(data);
 assert.equal(rows[0].name,'Snack Pack Zero Sugar Juicy Gel');
 assert.equal(c.productName("  JOHN'S    mAc and CHEESE with BBQ  "), "John's Mac And Cheese With BBQ");
 assert.equal(c.productName("low-fat crème brûlée / optavia 2 oz"), "Low-Fat Crème Brûlée / OPTAVIA 2 oz");
 assert.equal(rows[0].size,'1 cup (92g)');
 assert.equal(rows[0].values,'5 Cal · F 0g · C 1g · P 0g');
 assert.equal(rows[1].size,'Size unknown');
 assert.equal(rows[1].values,'<5 Cal · F <1g · C — · P —');
 assert.equal(rows[2].size,'28g');
 assert.match(rows[2].check['aria-label'],/Carbs 0 g/);
 const {check,controls}=rows[0];check.checked=true;check.onchange();assert.equal(controls.hidden,false);
 controls.children[2].onclick();assert.equal(controls.children[1].value,'2');
 assert.equal(data(nodes.snackOptions.children[1]).values,rows[0].values);
 assert.equal(nodes.logSelectedExtras.textContent,'Log selected (1)');
 const coffee=data(render('condiment')[0]);assert.equal(coffee.size,'≈ 1 packet');
 assert.equal(coffee.values,'10 Cal · F 1g · C 0.4g · P 0.3g');
 assert.equal(JSON.stringify(routine),before);
 assert.match(html,/Nutrition per serving/);
 console.log('PASS',dir||'production','nutrition order, size, missing data, bounds, zero, controls and servings');
}
