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
 await open();
 await page.getByRole('checkbox',{name:/Select Mentos gum/}).check();await page.getByRole('button',{name:'Add one serving of Mentos gum'}).click();
 await page.getByText('Browse master catalog').click();await page.getByRole('searchbox').fill('new');
 await page.getByRole('button',{name:'Favorite New snack',exact:true}).click();
 await page.getByRole('button',{name:'Done',exact:true}).click();
 assert.equal(await page.locator('.extra-pick-controls:visible input').inputValue(),'2');
 await page.getByText('Browse master catalog').click();
 await page.locator('.catalog-row').first().waitFor();
 assert.equal(await page.locator('.catalog-submit').count(),0);
 assert.equal(await page.locator('.catalog-row').count(),2);
 assert.equal(await page.locator('.catalog-row small').innerText(),'1 oz');
 assert.doesNotMatch(await page.locator('.catalog-results').innerText(),/carbs|kcal|cheese stick/i);
 await page.getByRole('button',{name:'Unfavorite Mentos gum',exact:true}).click();
 await page.getByRole('button',{name:'Done',exact:true}).click();
 await open();
 assert.equal(await page.getByRole('checkbox',{name:/Select Mentos gum/}).count(),0);
 assert.equal(await page.getByRole('checkbox',{name:/Select New snack/}).count(),1);
 const mine=async()=>{await page.getByText('My favorites',{exact:true}).filter({visible:true}).click();await page.locator('.catalog-dialog').waitFor()};
 const done=()=>page.getByRole('button',{name:'Done',exact:true}).click();
 const row=name=>page.locator('.catalog-row').filter({hasText:name});
 const cheese=row('Cheese stick');
 await mine();
 await row('New snack').getByText('Already in the master catalog').waitFor();
 assert.equal(await row('New snack').locator('.catalog-submit').count(),0);
 await cheese.locator('.catalog-submit').click();
 await cheese.getByText('Submitted for review').waitFor();
 await done();await mine();
 await cheese.getByText('Submitted for review').waitFor();
 assert.equal(await cheese.locator('.catalog-submit').count(),0);
 await done();await open();await mine();
 await cheese.getByText('Submitted for review').waitFor();
 await row('Blue Diamond smokehouse almonds').locator('.catalog-submit').click();
 await row('Blue Diamond smokehouse almonds').getByText('Submitted for review').waitFor();
 data.items.push({name:'  PLANters   dry roasted peanuts ',type:'snack'});
 await row('Planters dry roasted peanuts').locator('.catalog-submit').click();
 await row('Planters dry roasted peanuts').getByText('Already in the master catalog').waitFor();
 assert.equal(posts,2);
 data.items.push({name:'  CHEESE  STICK ',type:'snack',serving:'1 stick'});
 await done();await open();await mine();
 await cheese.getByText('Already in the master catalog').waitFor();
 assert.equal(await cheese.locator('.catalog-submit').count(),0);
 await done();
 await page.getByText('Browse master catalog').click();
 await cheese.waitFor();
 assert.equal(await page.locator('.catalog-submit').count(),0);
 assert.equal(await page.locator('.catalog-dialog').evaluate(e=>e.scrollWidth<=e.clientWidth),true);
 await done();offline=true;
 await page.getByText('Browse master catalog').click();
 await page.getByText(/Master catalog unavailable/).waitFor();
 assert.equal(await page.locator('.catalog-row').count(),0);
 await done();await mine();
 await page.getByText(/Master catalog unavailable/).waitFor();
 assert.equal(await page.locator('.catalog-submit').count(),0);
 await done();offline=false;
 await page.locator('#snackClose').click();
 await page.locator('#condimentNow').click();
 await page.getByText('Browse master catalog').click();
 await row('Coffee creamer').waitFor();
 assert.equal(await page.locator('.catalog-row').count(),1);
 assert.equal(posts,2);
 assert.deepEqual(errors,[]);console.log('PASS',origin)
 }catch(e){console.log('ERR',native,e.message.slice(0,550),await page.locator('dialog[open]').allInnerTexts().then(x=>x.join(' ').slice(0,300)));process.exitCode=1}
 }))}finally{await browser.close()}
})();
