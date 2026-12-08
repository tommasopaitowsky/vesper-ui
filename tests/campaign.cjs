const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.VESPER_TEST_URL||'http://127.0.0.1:3000';

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.VESPER_CHROMIUM?{executablePath:process.env.VESPER_CHROMIUM}:{}),args:['--no-sandbox']});
 const errors=[];
 try{
  for(const order of ['settings-before-cache','settings-after-cache']){
   const page=await browser.newPage({viewport:{width:1440,height:960}});
   page.on('pageerror',error=>errors.push(error.message));
   await page.goto(`${base}/tests/fixture.html?gm=1&${order}=1`,{waitUntil:'networkidle'});
   await page.waitForFunction(()=>window.fixtureReady);
   const tagline=page.locator('[data-field=campaign-tagline]');
   const title=page.locator('[data-field=campaign-title]');
   // Save just the oneliner: the unchanged title must not be needed to refresh it.
   await page.locator('.v-masthead [data-action=settings]').click();await page.getByRole('tab',{name:'Campagna',exact:true}).click();
   await page.locator('#v-campaign-tagline').fill('La notte custodisce il nostro segreto.');
   await page.locator('.v-campaign-settings button').click();
   await page.waitForFunction(()=>!document.querySelector('.v-campaign-settings button').disabled);
   assert.equal(await tagline.textContent(),'La notte custodisce il nostro segreto.',order);
   assert.equal(await title.textContent(),'Fixture campaign');
   assert.equal(await page.evaluate(()=>game.settings.get('vesper-ui','campaignTagline')),'La notte custodisce il nostro segreto.');
   // Both values remain correct when saved together, even with early callbacks.
   await page.locator('#v-campaign-title').fill('Le cronache di Vesper');
   await page.locator('#v-campaign-tagline').fill('Ogni scelta lascia una traccia.');
   await page.locator('.v-campaign-settings button').click();
   await page.waitForFunction(()=>!document.querySelector('.v-campaign-settings button').disabled);
   assert.equal(await title.textContent(),'Le cronache di Vesper');
   assert.equal(await tagline.textContent(),'Ogni scelta lascia una traccia.');
   await page.keyboard.press('Escape');
   // These calls also represent changes from Foundry's native settings / another GM.
   await page.evaluate(()=>game.settings.set('vesper-ui','campaignTagline','Un nuovo capitolo.'));
   assert.equal(await tagline.textContent(),'Un nuovo capitolo.',`Native setting update: ${order}`);
   await page.evaluate(()=>game.settings.set('vesper-ui','campaignTitle','Oltre la soglia'));
   assert.equal(await title.textContent(),'Oltre la soglia');
   assert.equal(await tagline.textContent(),'Un nuovo capitolo.');
   await page.evaluate(()=>game.settings.set('vesper-ui','campaignTagline',''));
   assert.equal(await tagline.textContent(),'','A blank oneliner stays blank');
   await page.evaluate(()=>game.settings.set('vesper-ui','campaignTitle',''));
   assert.equal(await title.textContent(),'Fixture campaign','An empty campaign name uses the world name');
   await page.evaluate(async()=>{
    await game.settings.set('vesper-ui','enabled',false);
    await game.settings.set('vesper-ui','campaignTagline','Salvata con Vesper disattivato.');
    await game.settings.set('vesper-ui','enabled',true);
   });
   await page.waitForSelector('#vesper-ui');
   assert.equal(await tagline.textContent(),'Salvata con Vesper disattivato.');
   await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS campaign updates: oneliner-only and combined saves, native setting callbacks before/after cache updates, blank values and Vesper reactivation');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
