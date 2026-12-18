const {chromium}=require('playwright-core'),fs=require("fs"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome'});
 try{await Promise.all([false,true].map(async native=>{
 const origin=native?'https://appassets.androidplatform.net':'https://jkharris27.github.io',route=origin+(native?'/assets/':'/Nutrition-App/');
 const page=await browser.newPage({viewport:{width:native?360:390,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 page.setDefaultTimeout(4500);let errors=[];
 page.on('pageerror',e=>{console.log(native,e.message);errors.push(e.message)});
 const data={items:[{name:'Mentos gum',type:'snack',grams:1},{name:'New snack',type:'snack',grams:0},{name:'Coffee creamer',type:'condiment'}]};
 await page.route('**/*',async r=>{
 const u=r.request().url().split('?')[0];
 if(u.startsWith(route)){
 let f=u.slice(route.length)||'index.html';
 if(['app.js','styles.css','index.html','vendor/jsQR.js'].includes(f)&&fs.existsSync(f))return r.fulfill({path:f});
 }
 if(u.endsWith('/v1/catalog')&&!native)return r.fulfill({json:data,headers:{'Access-Control-Allow-Origin':origin}});
 return r.abort()
 });
 if(native)await page.addInitScript(data=>{window.ThriveHealth={postMessage(str){const m=JSON.parse(str);if(m.action==='foodCatalog')setTimeout(()=>window.ThriveHealth.onmessage({data:JSON.stringify({type:'testVaultResponse',id:m.id,body:JSON.stringify(data),status:200})}),10)}}},data);
 const open=async()=>{await page.goto(route);await page.locator('#startupSkip').click({force:true});await page.waitForTimeout(600);await page.evaluate(()=>document.querySelectorAll("dialog[open]").forEach(d=>d.close()));await page.locator('#snackNow').click();};
 try{
 await open();
 await page.getByRole('checkbox',{name:/Select Mentos gum/}).check();await page.getByRole('button',{name:'Add one serving of Mentos gum'}).click();
 await page.getByText('Browse master catalog').click();await page.getByRole('searchbox').fill('new');
 await page.getByRole('button',{name:'Favorite New snack',exact:true}).click();
 await page.getByRole('button',{name:'Done',exact:true}).click();
 assert.equal(await page.locator('.extra-pick-controls:visible input').inputValue(),'2');
 await page.getByText('Browse master catalog').click();
 await page.locator('.catalog-dialog small[role=status]').filter({hasText:'Changes affect'}).waitFor();await page.getByRole('button',{name:'Unfavorite Mentos gum',exact:true}).click();
 await page.getByRole('button',{name:'Done',exact:true}).click();
 await open();
 assert.equal(await page.getByRole('checkbox',{name:/Select Mentos gum/}).count(),0);
 assert.equal(await page.getByRole('checkbox',{name:/Select New snack/}).count(),1);
 assert.deepEqual(errors,[]);console.log('PASS',origin)
 }catch(e){console.log('ERR',native,e.message.slice(0,550),await page.locator('dialog[open]').allInnerTexts().then(x=>x.join(' ').slice(0,300)));process.exitCode=1}
 }))}finally{await browser.close()}
})();
