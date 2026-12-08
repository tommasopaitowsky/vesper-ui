const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.VESPER_TEST_URL||'http://127.0.0.1:3000';

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.VESPER_CHROMIUM?{executablePath:process.env.VESPER_CHROMIUM}:{}),args:['--no-sandbox']});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960}});page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`${base}/tests/fixture.html?gm=1`,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.fixtureReady);
  const header=page.locator('.v-session');
  assert.equal(await header.locator('button:visible').count(),4,'Three session actions beside the settings gear');
  assert.equal(await page.evaluate(()=>calls.sessionActions?.length||0),0,'Opening the world never executes a session command');
  await header.getByRole('button',{name:'Link d’invito',exact:true}).click();
  assert.equal(await page.locator('.fixture-invitations.vesper-window').isVisible(),true,'Use Foundry’s invitation dialog with the Vesper window theme');
  assert.equal(await page.locator('.fixture-invitations input').inputValue(),'https://native-foundry.example/join','The link comes from the native dialog');
  assert.equal(await page.evaluate(()=>calls.invitationPointer),true);
  await page.getByRole('button',{name:'Chiudi inviti',exact:true}).click();
  await page.locator('[data-tab=notes]').click();await page.locator('#v-notes').fill('Appunti salvati prima del logout');
  await header.getByRole('button',{name:'Logout',exact:true}).click();
  await page.waitForFunction(()=>calls.sessionActions?.includes('logout'));
  assert.ok(await page.evaluate(()=>calls.notesSavedAtLogout>0));
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('fixture.server.notes'))[game.user.id].page.flags['vesper-ui'].noteText),'Appunti salvati prima del logout');
  await header.getByRole('button',{name:'Torna alla configurazione',exact:true}).click();
  assert.equal(await page.getByRole('dialog',{name:'Native return to setup',exact:true}).isVisible(),true);
  assert.ok(!(await page.evaluate(()=>calls.sessionActions)).includes('setup'),'The native confirmation precedes world shutdown');
  await page.getByRole('button',{name:'Resta nel mondo',exact:true}).click();
  await header.getByRole('button',{name:'Torna alla configurazione',exact:true}).click();
  await page.getByRole('button',{name:'Torna al setup',exact:true}).click();
  await page.waitForFunction(()=>calls.sessionActions.includes('setup'));
  assert.deepEqual(await page.evaluate(()=>calls.sessionActions),['invite','logout','setup']);
  assert.equal(await page.evaluate(()=>calls.confirmations.length),2,'No extra Vesper confirmation is added to the native menu action');
  await page.evaluate(()=>{window.failNextSessionAction=true;});await header.getByRole('button',{name:'Logout',exact:true}).click();
  assert.match(await page.locator('.v-toast').innerText(),/Uscita non riuscita/);
  assert.equal(await header.getByRole('button',{name:'Logout',exact:true}).isEnabled(),true);
  for(const viewport of [{width:1440,height:960},{width:1024,height:700},{width:768,height:1024},{width:390,height:844},{width:320,height:844}]){
   await page.setViewportSize(viewport);
   const title=await page.locator('.v-scene-heading').boundingBox();
   const controls=await header.locator('button:visible').evaluateAll(buttons=>buttons.map(button=>button.getBoundingClientRect().toJSON()));
   assert.ok(controls.every(box=>box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width&&box.y+box.height<=viewport.height));
   assert.ok(controls.every(box=>box.x>=title.x+title.width-1||box.y+box.height<=title.y||box.y>=title.y+title.height),`Header buttons never cover the scene title at ${viewport.width}`);
  }
  await page.setViewportSize({width:1440,height:960});
  await page.evaluate(async()=>{game.user.isGM=false;await Hooks.call('updateUser',game.user);});
  assert.equal(await header.getByRole('button',{name:'Torna alla configurazione',exact:true}).count(),0);
  assert.equal(await header.getByRole('button',{name:'Link d’invito',exact:true}).count(),0);
  const before=await page.evaluate(()=>calls.sessionActions.length);
  await header.locator('button[aria-label="Torna alla configurazione"]').evaluate(button=>button.click());
  assert.equal(await page.evaluate(()=>calls.sessionActions.length),before,'Hidden controls also recheck permissions before executing');
  await page.evaluate(()=>game.settings.set('vesper-ui','enabled',false));assert.equal(await page.locator('.v-session-actions').count(),0);
  await page.evaluate(()=>game.settings.set('vesper-ui','enabled',true));assert.equal(await page.locator('.v-session-actions').count(),1);
  const player=await browser.newPage();player.on('pageerror',error=>errors.push(error.message));await player.goto(`${base}/tests/fixture.html`,{waitUntil:'networkidle'});await player.waitForFunction(()=>window.fixtureReady);
  assert.equal(await player.locator('.v-session-actions button:visible').count(),1,'A player receives only the session actions enabled in the native menu');
  assert.equal(await player.locator('.v-session').getByRole('button',{name:'Logout',exact:true}).isVisible(),true);
  const resolver=await player.evaluate(async()=>{
   const {nativeSessionItem}=await import('/vesper-ui/scripts/session-actions.mjs');const action={enabled:true,label:'GAME.InvitationLinks',onClick(){}};
   return [nativeSessionItem({items:{custom:action}},'invite')===action,nativeSessionItem({items:{logout:{...action,enabled:false}}},'logout')===undefined];
  });assert.deepEqual(resolver,[true,true]);
  assert.deepEqual(errors,[]);
  console.log('PASS session header: native invitation dialog and link, notes saved before logout, native setup confirmation/cancellation, permissions and role changes, errors/retry, reversible mounting and five viewport sizes without title overlap. Native actions use API test doubles.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
