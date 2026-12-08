const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const base=process.env.VESPER_TEST_URL||'http://127.0.0.1:3000';

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.VESPER_CHROMIUM?{executablePath:process.env.VESPER_CHROMIUM}:{}),args:['--no-sandbox']});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960}});page.on('pageerror',error=>errors.push(error.message));
  const open=async query=>{await page.goto(`${base}/tests/fixture.html?${query}`,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.fixtureReady);await page.locator('[data-mode=tactical]').click();};
  const cancel=page.locator('.v-workspace').getByRole('button',{name:'Cancella incontro',exact:true});
  const dialog=page.locator('.fixture-confirm');
  const settle=async()=>{
    await page.waitForFunction(()=>!document.querySelector('.v-workspace[aria-busy=true]'));
    // Flush the scheduled XP refresh before inspecting or scrolling rebuilt rows.
    await page.evaluate(()=>globalThis.game?.modules?.get('vesper-ui')?.api.refresh());
  };
  await open('gm=1&combat=prepare');
  assert.equal(await page.locator('.v-combat-remove').count(),3);assert.equal(await cancel.isVisible(),true);
  const documents=await page.evaluate(()=>game.actors.contents.map(actor=>actor.id));
  await page.getByRole('button',{name:'Rimuovi Visible Hero dall’incontro',exact:true}).click();await settle();
  assert.equal(await page.locator('.v-combatant').count(),2);assert.deepEqual(await page.evaluate(()=>calls.combatActions),[['remove','hero-fighter']]);
  assert.deepEqual(await page.evaluate(()=>game.actors.contents.map(actor=>actor.id)),documents,'Removing a combatant preserves actor documents');
  await page.getByRole('button',{name:'Rimuovi Visible Foe dall’incontro',exact:true}).click();await settle();
  await page.getByRole('button',{name:'Rimuovi SECRET_COMBATANT_NAME dall’incontro',exact:true}).click();await settle();
  assert.equal(await page.locator('.v-combatant').count(),0);assert.match(await page.locator('.v-combat-list').innerText(),/Nessun partecipante/);assert.equal(await page.evaluate(()=>game.combat.id),'encounter');assert.equal(await cancel.isEnabled(),true);
  await cancel.click();await dialog.waitFor();assert.equal(await page.evaluate(()=>game.combat.id),'encounter');
  assert.equal(await page.evaluate(()=>calls.confirmations[0].rejectClose),false);assert.equal(await page.evaluate(()=>calls.confirmations[0].no.default),true);
  assert.equal(await dialog.getAttribute('class').then(value=>value.includes('vesper-window')),true,'The native confirmation is themed');
  await dialog.getByRole('button',{name:'Mantieni incontro',exact:true}).click();await settle();assert.equal(await page.evaluate(()=>game.combat.id),'encounter');
  await cancel.click();await dialog.waitFor();await page.keyboard.press('Escape');await settle();assert.equal(await page.evaluate(()=>game.combat.id),'encounter','Escape keeps the encounter');
  await cancel.click();await dialog.getByRole('button',{name:'Cancella incontro',exact:true}).click();await settle();
  assert.equal(await page.evaluate(()=>game.combat),null);assert.equal(await page.getByRole('tab',{name:'Combattimento',exact:true}).isVisible(),false);
  await open('gm=1&combat=1');
  assert.equal(await page.getByRole('button',{name:'Termina incontro',exact:true}).isVisible(),true,'The existing native end-combat command remains available');
  await page.evaluate(()=>{globalThis.failNextCombatEdit=true;});
  await page.getByRole('button',{name:'Rimuovi Visible Hero dall’incontro',exact:true}).click();await settle();
  assert.equal(await page.locator('.v-combatant').count(),3);assert.match(await page.locator('.v-toast').innerText(),/Rimozione non riuscita/);
  await page.getByRole('button',{name:'Rimuovi Visible Hero dall’incontro',exact:true}).click();await settle();assert.equal(await page.locator('.v-combatant').count(),2);assert.match(await page.locator('.v-combat-round').innerText(),/Visible Foe/);
  for(const viewport of [{width:1440,height:960},{width:1024,height:700},{width:390,height:844}]){
   await page.setViewportSize(viewport);
   if(viewport.width<=850&&await page.locator('.v-native-chat-host #chat').isVisible())await page.locator('.v-dock [data-action=native]').click();
   const panel=await page.locator('.v-workspace').boundingBox();
   for(const button of await page.locator('.v-combat-remove').all()){const box=await button.boundingBox();assert.ok(box.x>=panel.x&&box.x+box.width<=panel.x+panel.width+1,`Remove controls fit ${viewport.width}`);}
   await cancel.scrollIntoViewIfNeeded();assert.equal(await cancel.isVisible(),true);
  }
  await page.setViewportSize({width:1440,height:960});
  await page.screenshot({path:path.resolve(__dirname,'../artifacts/vesper-051-combat.png'),fullPage:true});
  await cancel.click();await dialog.waitFor();await page.evaluate(()=>{globalThis.failNextCombatEdit=true;});await dialog.getByRole('button',{name:'Cancella incontro',exact:true}).click();await settle();
  assert.equal(await page.evaluate(()=>game.combat.id),'encounter');assert.match(await page.locator('.v-toast').innerText(),/Cancellazione non riuscita/);assert.equal(await cancel.isEnabled(),true);
  await cancel.click();await dialog.waitFor();await page.evaluate(()=>{game.combat={...game.combat,id:'another-encounter'};});await dialog.getByRole('button',{name:'Cancella incontro',exact:true}).click();await settle();
  assert.equal(await page.evaluate(()=>game.combat.id),'another-encounter');assert.match(await page.locator('.v-toast').innerText(),/cambiato/);
  await cancel.click();await dialog.getByRole('button',{name:'Cancella incontro',exact:true}).click();await settle();assert.equal(await page.evaluate(()=>game.combat),null);
  await open('combat=prepare');assert.equal(await page.locator('.v-combat-remove').count(),0);assert.equal(await cancel.count(),0);assert.ok(!(await page.locator('.v-combat-list').innerText()).includes('SECRET_COMBATANT_NAME'));
  // The standalone preview uses the same combat panel and a demonstrative confirmation.
  await page.goto(base,{waitUntil:'networkidle'});await page.locator('[data-mode=tactical]').click();await page.getByRole('tab',{name:'Combattimento',exact:true}).click();
  assert.equal(await page.locator('.v-combatant').count(),4);await page.locator('.v-combat-remove').first().click();await settle();assert.equal(await page.locator('.v-combatant').count(),3);
  await cancel.click();const previewDialog=page.locator('.v-combat-confirm');await previewDialog.getByRole('button',{name:'Mantieni incontro',exact:true}).click();await settle();assert.equal(await page.locator('.v-combatant').count(),3);
  await cancel.click();await previewDialog.getByRole('button',{name:'Cancella incontro',exact:true}).click();await settle();assert.equal(await page.getByRole('tab',{name:'Combattimento',exact:true}).isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log('PASS combat management UI: individual/last participant, preparation and active fight cancellation, keep/Escape/confirm, unchanged actors, errors and retry, stale confirmation, player privacy, responsive controls and preview');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
