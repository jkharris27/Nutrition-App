const {chromium}=require('playwright-core'),fs=require("fs"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome'});
 try{await Promise.all([false,true].map(async native=>{
 const origin=native?'https://appassets.androidplatform.net':'https://jkharris27.github.io',route=origin+(native?'/assets/':'/Nutrition-App/');
 const page=await browser.newPage({viewport:{width:native?360:390,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 page.setDefaultTimeout(4500);let errors=[];
 page.on('pageerror',e=>{console.log(native,e.message);errors.push(e.message)});
 const data={items:[{name:'Mentos gum',type:'snack',grams:1},{name:'NEW SNACK',type:'snack',grams:0,serving:'1 oz'},{name:'Coffee creamer',type:'condiment'}]};
 let posts=0,offline=false;
 const reply=method=>{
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
 if(u.endsWith('/v1/catalog')&&!native)return r.fulfill({...reply(r.request().method()),headers:{'Access-Control-Allow-Origin':origin,'Content-Type':'application/json'}});
 return r.abort()
 });
 if(native)await page.addInitScript(data=>{window.ThriveHealth={postMessage(str){const m=JSON.parse(str);if(m.action==='foodCatalog')window.catalogResponse(m.method).then(r=>window.ThriveHealth.onmessage({data:JSON.stringify({type:'testVaultResponse',id:m.id,...r})}))}}},data);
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
 for(const name of ['Cheese stick','Mentos gum','Blue Diamond','Planters','New snack'])await star(name);
 await done();
 await pick('Mentos').locator('input[type=checkbox]').check();
 await pick('Mentos').getByRole('button',{name:/Add one/}).click();
 await page.evaluate(()=>document.querySelector('#extraDetails').open=false);
 await page.waitForTimeout(120);
 if(process.env.PREVIEW)await page.screenshot({path:'picker-'+native+'.png'});
 const layout=()=>page.locator('.extra-pick-row').evaluateAll(rows=>rows.every(row=>{
  const box=s=>row.querySelector(s).getBoundingClientRect(),name=box('.extra-pick-name'),qty=box('.extra-pick-qty'),facts=box('.food-facts');
  return (!qty.width||Math.abs(qty.y+qty.height/2-name.y-name.height/2)<3&&qty.left>name.right)&&facts.top>=name.bottom-1&&facts.height<23&&row.scrollWidth<=row.clientWidth+1;
 }));
 assert.ok(await layout());
 await browse();await star('Cheese stick');await done();
 assert.equal(await pick('Cheese stick').count(),0);assert.equal(await pick('Mentos').locator('.extra-pick-qty').inputValue(),'2');
 await page.locator('#logSelectedExtras').click();
 await page.evaluate(()=>{logExtra({name:'Local snack',serving:'1 package',grams:0,calories:45,notes:'PRIVATE',sharedId:'secret'},2,false)});
 assert.equal(await pick('Local snack').count(),0);
 await browse();await star('Local snack');await done();
 assert.equal(await pick('Local snack').count(),1);
 await open();assert.equal(await pick('Cheese stick').count(),0);
 assert.equal(await pick('Local snack').count(),1);
 assert.deepEqual(await page.evaluate(()=>routineDay().snacks.map(x=>x.quantity)),[2,2]);
 await browse();await star('Local snack');await done();
 offline=true;
 await browse();await row('Local snack').waitFor();
 assert.equal(await row('Local snack').locator('button').getAttribute('aria-pressed'),'false');
 await done();offline=false;
 await page.locator('#snackClose').click();
 await page.locator('#condimentNow').click();
 assert.equal(await page.locator('.extra-pick-row').count(),0);
 await browse();assert.equal(await page.locator('.catalog-row').count(),1);
 await star('Coffee creamer');await done();assert.equal(await pick('Coffee creamer').count(),1);
 await page.locator('#snackClose').click();
 await page.evaluate(()=>{openFoodScanner();reviewPhoto({kind:'snack',name:'Scan alone',serving:'1 cup',calories:88,grams:0},'Ready');$('scanFoodDialog').close()});
 await page.waitForFunction(()=>routine.catalogProducts['snack:scan alone']?.calories===88);
 await page.evaluate(()=>{openFoodScanner();$('scanKind').value='snack';fillScanFood({name:'Saved alone',serving:'1 cup',calories:90,grams:5});finishFoodScan('save');$('scanFoodDialog').close()});
 await page.locator('#snackNow').click();
 assert.equal(await pick('Saved alone').count(),1);
 assert.equal(await pick('Scan alone').count(),0);
 await browse();await row('Scan alone').waitFor();await row('Saved alone').waitFor();
 await done();
 assert.equal(posts,0);
 assert.equal(await page.getByText('Catalog publishing',{exact:true}).count(),1);
 assert.equal(await page.locator('input[aria-label="Publisher code"]').count(),1);
 await page.evaluate(()=>{const before=routineDay().snacks.length;logExtra({name:'History sample',grams:4},1,false);if(routineDay().snacks.length!==before+1)throw Error('Log failed')});
 await page.setViewportSize({width:320,height:700});assert.ok(await layout());
 assert.doesNotMatch(await page.evaluate(()=>JSON.stringify(routine.catalogProducts)),/PRIVATE|sharedId|quantity|time":/);
 await page.locator('#snackOptions .catalog-actions button').last().click();
 await row('Saved alone').locator('.catalog-submit').click();
 await row('Saved alone').getByText('Submitted for review').waitFor();
 await done();assert.equal(posts,1);
 assert.deepEqual(errors,[]);console.log('PASS',origin)
 }catch(e){console.log('ERR',native,e.message.slice(0,550),await page.locator('dialog[open]').allInnerTexts().then(x=>x.join(' ').slice(0,300)));process.exitCode=1}
 }))}finally{await browser.close()}
})();
