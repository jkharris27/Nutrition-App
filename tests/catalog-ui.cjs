const {chromium}=require('playwright-core'),fs=require("fs"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome'});
 try{await Promise.all([false,true].map(async native=>{
 const origin=native?'https://appassets.androidplatform.net':'https://jkharris27.github.io',route=origin+(native?'/assets/':'/Nutrition-App/');
 const page=await browser.newPage({viewport:{width:native?360:390,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 page.setDefaultTimeout(4500);let errors=[];
 page.on('pageerror',e=>{console.log(native,e.message);errors.push(e.message)});
 const data={items:[{name:'Mentos Gum',type:'snack',grams:1},{name:'NEW SNACK',type:'snack',grams:0,serving:'1 oz'},{name:'Coffee Creamer',type:'condiment'}]};
 let posts=0,offline=false;
 const secret='test-only-connection';
 const reply=(method,body)=>{
  if(method==='POST'&&body&&JSON.parse(body).action==='rename'){
   const {type,from,to,version,time,proof}=JSON.parse(body);
   assert.equal(proof,require('node:crypto').createHmac('sha256',secret).update(JSON.stringify(['rename-v1',type,from,to,version,time])).digest('hex'));
   assert.ok(!body.includes(secret));
   const item=data.items.find(x=>x.type===type&&x.name===from);
   Object.assign(item,{name:to,nameVersion:version+1,previousNames:[from]});
   return {status:200,body:JSON.stringify({status:'renamed',item})};
  }
  if(offline)return {status:503,body:'{}'};
  if(method==='POST'){posts++;return {status:200,body:JSON.stringify({status:posts===1?'pending':'exists'})}}
  return {status:200,body:JSON.stringify(data)};
 };
 await page.exposeFunction('catalogResponse',reply);
 page.on('dialog',d=>d.accept());
 await page.route('**/*',async r=>{
 const u=r.request().url().split('?')[0];
 if(u.startsWith(route)){
 let f=u.slice(route.length)||'index.html';
 if(['app.js','styles.css','index.html','vendor/jsQR.js'].includes(f)&&fs.existsSync(f))return r.fulfill({path:f});
 }
 if(u.endsWith('/v1/catalog')&&!native)return r.fulfill({...reply(r.request().method(),r.request().postData()),headers:{'Access-Control-Allow-Origin':origin,'Content-Type':'application/json'}});
 return r.abort()
 });
 if(native)await page.addInitScript(data=>{window.ThriveHealth={postMessage(str){const m=JSON.parse(str);if(m.action==='foodCatalog')window.catalogResponse(m.method,m.body).then(r=>window.ThriveHealth.onmessage({data:JSON.stringify({type:'testVaultResponse',id:m.id,...r})}))}}},data);
 const open=async()=>{await page.goto(route);await page.locator('#startupSkip').click({force:true});await page.waitForTimeout(600);await page.evaluate(()=>document.querySelectorAll("dialog[open]").forEach(d=>d.close()));await page.locator('#snackNow').click();};
 try{
 const browse=async()=>{await page.locator('#snackOptions .catalog-actions button').first().click();await page.locator('.catalog-dialog').waitFor();await page.waitForFunction(()=>!document.querySelector('.catalog-dialog [role=status]').textContent.includes('Loading'))};
 const done=async()=>{await page.locator('.catalog-dialog').getByText('Done',{exact:true}).click();await page.locator('.catalog-dialog').waitFor({state:'detached'})};
 const row=name=>page.locator('.catalog-row').filter({hasText:name});
 const star=async name=>row(name).locator('.favorite-star').click();
 const pick=name=>page.locator('.extra-pick-row').filter({hasText:name});
 await open();
 assert.equal(await page.locator('.extra-pick-row').count(),0);
 await browse();
 for(const name of ['Cheese Stick','Mentos Gum','Blue Diamond','Planters','New Snack'])await star(name);
 await done();
 const rowHeight=await pick('Mentos').evaluate(e=>e.getBoundingClientRect().height);
 await pick('Mentos').locator('input[type=checkbox]').check();
 const metrics=await pick('Mentos').evaluate(row=>{
  const qty=row.querySelector('.extra-pick-qty').getBoundingClientRect();
  const controls=[...row.querySelectorAll('.extra-pick-controls button')];
  return {height:row.getBoundingClientRect().height,qty:qty.height,buttons:controls.every(b=>{
   const css=getComputedStyle(b),box=b.getBoundingClientRect(),stroke=getComputedStyle(b,'::before');
   const center=(coord,margin,size)=>parseFloat(coord)+parseFloat(margin)+parseFloat(size)/2;
   if(Math.abs(center(stroke.left,stroke.marginLeft,stroke.width)-box.width/2)>.5||Math.abs(center(stroke.top,stroke.marginTop,stroke.height)-box.height/2)>.5)return false;
   return css.borderTopWidth==='0px'&&css.backgroundColor==='rgba(0, 0, 0, 0)'&&css.display==='grid'&&css.alignItems==='center'&&css.justifyItems==='center'&&Math.abs(box.y+box.height/2-qty.y-qty.height/2)<1;
  })};
 });
 assert.equal(metrics.height,rowHeight);assert.ok(metrics.qty<=24);assert.ok(metrics.buttons);
 await pick('Mentos').getByRole('button',{name:/Add one/}).click();

 await page.waitForTimeout(120);
 if(process.env.PREVIEW)await page.screenshot({path:'picker-'+native+'.png'});
 const layout=()=>page.locator('.extra-pick-row').evaluateAll(rows=>rows.every(row=>{
  const box=s=>row.querySelector(s).getBoundingClientRect(),name=box('.extra-pick-name'),qty=box('.extra-pick-qty'),facts=box('.food-facts');
  return (!qty.width||Math.abs(qty.y+qty.height/2-name.y-name.height/2)<3&&qty.left>name.right)&&facts.top>=name.bottom-1&&facts.height<23&&row.scrollWidth<=row.clientWidth+1;
 }));
 assert.ok(await layout());
 await browse();await star('Cheese Stick');await done();
 assert.equal(await pick('Cheese Stick').count(),0);assert.equal(await pick('Mentos').locator('.extra-pick-qty').inputValue(),'2');
 await page.locator('#logSelectedExtras').click();
 await page.evaluate(()=>{logExtra({name:'Local Snack',serving:'1 package',grams:0,calories:45,notes:'PRIVATE',sharedId:'secret'},2,false)});
 assert.equal(await pick('Local Snack').count(),0);
 await browse();await star('Local Snack');await done();
 assert.equal(await pick('Local Snack').count(),1);
 await open();assert.equal(await pick('Cheese Stick').count(),0);
 assert.equal(await pick('Local Snack').count(),1);
 assert.deepEqual(await page.evaluate(()=>routineDay().snacks.map(x=>x.quantity)),[2,2]);
 await browse();await star('Local Snack');await done();
 offline=true;
 await browse();await row('Local Snack').waitFor();
 assert.equal(await row('Local Snack').locator('button').getAttribute('aria-pressed'),'false');
 await done();offline=false;
 await page.locator('#snackClose').click();
 await page.locator('#condimentNow').click();
 assert.equal(await page.locator('.extra-pick-row').count(),0);
 await browse();assert.equal(await page.locator('.catalog-row').count(),1);
 await star('Coffee Creamer');await done();assert.equal(await pick('Coffee Creamer').count(),1);
 await page.locator('#snackClose').click();
 await page.evaluate(()=>{openFoodScanner();reviewPhoto({kind:'snack',name:'Scan Alone',serving:'1 cup',calories:88,grams:0},'Ready');$('scanFoodDialog').close()});
 await page.waitForFunction(()=>routine.catalogProducts['snack:scan alone']?.calories===88);
 await page.evaluate(()=>{openFoodScanner();$('scanKind').value='snack';fillScanFood({name:'Saved Alone',serving:'1 cup',calories:90,grams:5});finishFoodScan('save');$('scanFoodDialog').close()});
 await page.locator('#snackNow').click();
 assert.equal(await pick('Saved Alone').count(),1);
 assert.equal(await pick('Scan Alone').count(),0);
 await browse();await row('Scan Alone').waitFor();await row('Saved Alone').waitFor();
 await done();
 assert.equal(posts,0);
 assert.equal(await page.getByText('Catalog publishing',{exact:true}).count(),1);
 assert.equal(await page.locator('input[aria-label="Publisher code"]').count(),1);
 await page.evaluate(()=>{const before=routineDay().snacks.length;logExtra({name:'History sample',grams:4},1,false);if(routineDay().snacks.length!==before+1)throw Error('Log failed')});
 await page.setViewportSize({width:320,height:700});assert.ok(await layout());
 assert.doesNotMatch(await page.evaluate(()=>JSON.stringify(routine.catalogProducts)),/PRIVATE|sharedId|quantity|time":/);
 await page.locator('#snackOptions .catalog-actions button').last().click();
 await row('Saved Alone').locator('.catalog-submit').click();
 await row('Saved Alone').getByText('Submitted for review').waitFor();
 await done();assert.equal(posts,1);
 const mine=async()=>{await page.locator('#snackOptions .catalog-actions button').last().click();await page.waitForFunction(()=>!document.querySelector('.catalog-dialog [role=status]').textContent.includes('Loading'))};
 const edit=async name=>{await row(name).getByRole('button',{name:/^Edit /}).click();await page.locator('#extraDetails').waitFor()};
 const entry=page.locator('#extraDetails');
 assert.equal(await page.locator('#snackDialog #extraAdd').count(),0);
 await page.locator('#snackClose').click();
 await page.getByRole('button',{name:'Add Food',exact:true}).click();
 assert.equal(await page.locator('#scanFoodTitle').textContent(),'Add Food');
 await page.locator('#scanFoodDialog #extraAdd').click();
 await page.locator('#scanKind').selectOption('snack');
 await page.locator('#scanName').fill('trIAL nuts');
 await page.locator('#scanServing').fill('1 bag');
 await page.locator('#scan_grams').fill('<1');
 await page.locator('#scan_calories').fill('90');
 await page.locator('#scan_fat').fill('0');
 await page.locator('#scanSave').click();
 await page.locator('#scanFoodClose').click();
 await page.locator('#snackNow').click();
 await pick('Trial Nuts').getByRole('checkbox').check();
 await pick('Trial Nuts').locator('.extra-pick-qty').fill('2.5');
 await page.evaluate(()=>{const f=scanCatalog('snack').find(x=>x.name==='Trial Nuts');Object.assign(f,{fiber:2,sugar:0,barcode:'012345678905'});logExtra(f,1,false)});
 const beforeEdit=await page.evaluate(()=>JSON.stringify(routineDay().snacks));
 await mine();await edit('Trial Nuts');
 assert.equal(await page.locator('#extraGrams').inputValue(),'<1');
 assert.equal(await page.locator('#extraFat').inputValue(),'0');
 assert.equal(await page.locator('#extraCalories').inputValue(),'90');
 assert.equal(await page.locator('#extraProtein').inputValue(),'');
 assert.equal(await page.locator('#extraQuantity').count(),0);
 assert.equal(await entry.evaluate(d=>d.scrollWidth<=d.clientWidth),true);
 await page.locator('#snackCustom').fill('MENTOS GUM');
 await page.locator('#snackFavorite').click();
 await page.getByText(/Already a favorite/).waitFor();
 await page.locator('#snackCustom').fill('Trial Mix');
 await page.locator('#extraServing').fill('28 g');
 await page.locator('#extraGrams').fill('2.5');
 await page.locator('#extraProtein').fill('5');
 await page.getByRole('button',{name:'Save changes'}).click();
 await row('Trial Mix').waitFor();
 assert.equal(await row('Trial Nuts').count(),0);
 await done();
 assert.equal(await pick('Trial Mix').locator('.extra-pick-qty').inputValue(),'2.5');
 assert.equal(await page.evaluate(()=>JSON.stringify(routineDay().snacks)),beforeEdit);
 const updated=await page.evaluate(()=>scanCatalog('snack').find(x=>x.name==='Trial Mix'));
 assert.equal(updated.serving,'28 g');assert.equal(updated.grams,2.5);assert.equal(updated.gramsUpperBound,undefined);
 assert.equal(updated.protein,5);assert.equal(updated.fiber,2);assert.equal(updated.sugar,0);assert.equal(updated.fat,0);assert.equal(updated.barcode,'012345678905');
 await open();await mine();await edit('Trial Mix');await page.locator('#extraCalories').fill('55');await page.locator('#extraCancel').click();await done();
 assert.equal(await page.evaluate(()=>scanCatalog('snack').find(x=>x.name==='Trial Mix').calories),90);
 await page.locator('#snackClose').click();await page.locator('#condimentNow').click();
 await mine();await edit('Coffee Creamer');await page.locator('#extraServing').fill('2 tsp');await page.locator('#snackFavorite').click();await done();
 assert.equal(await pick('Coffee Creamer').locator('.food-portion').textContent(),'≈ 2 tsp');
 assert.equal(await page.evaluate(()=>routineDay().condiments.length),0);
 await browse();assert.equal(await row('Coffee Creamer').getByRole('button',{name:/^Rename /}).count(),0);await done();
 await page.evaluate(secret=>localStorage.setItem(routineKey+'-catalog-publisher-v1',JSON.stringify({secret,queue:[]})),secret);
 await pick('Coffee Creamer').getByRole('checkbox').check();
 await pick('Coffee Creamer').locator('.extra-pick-qty').fill('1.5');
 await browse();
 const rename=async(current,name)=>{
  await row(current).getByRole('button',{name:/^Rename /}).click();
  await page.locator('.catalog-rename input').fill(name);
  await page.locator('.catalog-rename button[type=submit]').click();
  await page.locator('.catalog-rename').waitFor({state:'detached'});
 };
 await rename('Coffee Creamer','new and better CREAMER');
 await row('New And Better Creamer').waitFor();
 await done();
 assert.equal(await pick('New And Better Creamer').locator('.extra-pick-qty').inputValue(),'1.5');
 assert.equal(await pick('New And Better Creamer').locator('.food-portion').textContent(),'≈ 2 tsp');
 await browse();
 assert.equal(await row('Coffee Creamer').count(),0);
 await done();await page.locator('#snackClose').click();
 await page.locator('#openFoodScanner').click();await page.locator('#extraAdd').click();
 await page.locator('#scanKind').selectOption('condiment');
 await page.locator('#scanName').fill('red wine vinegar');
 await page.locator('#scan_grams').fill('0');
 await page.locator('#scanBoth').click();
 await page.locator('#condimentNow').click();
 await pick('Red Wine Vinegar').waitFor();
 assert.equal(await page.evaluate(()=>routineDay().condiments.at(-1).name),'Red Wine Vinegar');
 assert.deepEqual(errors,[]);console.log('PASS',origin)
 }catch(e){console.log('ERR',native,e.message.slice(0,550),await page.locator('dialog[open]').allInnerTexts().then(x=>x.join(' ').slice(0,300)));process.exitCode=1}
 }))}finally{await browser.close()}
})();
