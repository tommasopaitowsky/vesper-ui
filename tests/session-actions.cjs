const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.VESPER_TEST_URL||'http://127.0.0.1:3000';

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.VESPER_CHROMIUM?{executablePath:process.env.VESPER_CHROMIUM}:{}),args:['--no-sandbox']});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960}});page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`${base}/tests/fixture.html?gm=1`,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.fixtureReady);
  const header=page.locator('.v-session'),preferences=page.locator('.v-settings');
  const open=()=>header.getByRole('button',{name:'Aspetto e preferenze',exact:true}).click();
  const tab=name=>preferences.getByRole('tab',{name,exact:true});
  const session=preferences.locator('[data-settings-panel=session]');
  assert.equal(await header.locator('button:visible').count(),3,'Logout and setup shortcuts beside the settings gear');
  assert.equal(await page.evaluate(()=>calls.sessionActions?.length||0),0,'Opening the world never executes a session command');
  assert.equal(await page.evaluate(()=>Object.keys(ui.menu.items).some(key=>key.includes('invit'))),false,'The fixture reproduces v14: invitations are not a MainMenu action');
  await open();assert.deepEqual(await preferences.getByRole('tab').allTextContents(),['Aspetto','Campagna','Sessione']);
  assert.equal(await tab('Aspetto').getAttribute('aria-selected'),'true');
  await tab('Campagna').click();await page.locator('#v-campaign-title').fill('Bozza conservata tra le schede');
  await tab('Campagna').press('End');assert.equal(await tab('Sessione').getAttribute('aria-selected'),'true');
  assert.equal(await session.getByRole('button',{name:'Link d’invito',exact:true}).isVisible(),true);
  await session.getByRole('button',{name:'Link d’invito',exact:true}).click();
  assert.equal(await preferences.isVisible(),false,'Close the modal preferences before opening the native invitation window');
  const invites=page.locator('.fixture-invitations.vesper-window');assert.equal(await invites.isVisible(),true);
  assert.deepEqual(await invites.locator('input').evaluateAll(inputs=>inputs.map(input=>input.value)),['http://192.168.10.5:30000','https://native-foundry.example/join','https://[2001:db8::1]:30000']);
  assert.deepEqual(await page.evaluate(()=>calls.invitationOptions),{force:true});
  await invites.getByRole('button',{name:'Copia',exact:true}).click();await invites.getByRole('button',{name:'Ricontrolla connessione',exact:true}).click();
  assert.equal(await page.evaluate(()=>calls.copiedNativeLink&&calls.recheckedNativeLink),true,'The native copy and connectivity controls stay active');
  await page.getByRole('button',{name:'Chiudi inviti',exact:true}).click();
  await open();assert.equal(await tab('Sessione').getAttribute('aria-selected'),'true','Reopening preserves the selected tab');
  await tab('Sessione').press('ArrowLeft');assert.equal(await tab('Campagna').getAttribute('aria-selected'),'true');
  assert.equal(await page.locator('#v-campaign-title').inputValue(),'Bozza conservata tra le schede');
  await tab('Campagna').press('Home');assert.equal(await tab('Aspetto').getAttribute('aria-selected'),'true');
  await page.keyboard.press('Escape');
  await page.locator('[data-tab=notes]').click();await page.locator('#v-notes').fill('Appunti salvati prima del logout');
  await header.getByRole('button',{name:'Logout',exact:true}).click();await page.waitForFunction(()=>calls.sessionActions?.includes('logout'));
  assert.ok(await page.evaluate(()=>calls.notesSavedAtLogout>0));
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('fixture.server.notes'))[game.user.id].page.flags['vesper-ui'].noteText),'Appunti salvati prima del logout');
  await header.getByRole('button',{name:'Torna alla configurazione',exact:true}).click();
  assert.equal(await page.getByRole('dialog',{name:'Native return to setup',exact:true}).isVisible(),true);
  assert.ok(!(await page.evaluate(()=>calls.sessionActions)).includes('setup'),'Call game.shutDown directly; retain its native confirmation');
  await page.getByRole('button',{name:'Resta nel mondo',exact:true}).click();
  await open();await tab('Sessione').click();await session.getByRole('button',{name:'Torna alla configurazione',exact:true}).click();
  assert.equal(await preferences.isVisible(),false,'Setup confirmation is not blocked by the preferences modal');
  await page.getByRole('button',{name:'Torna al setup',exact:true}).click();await page.waitForFunction(()=>calls.sessionActions.includes('setup'));
  assert.deepEqual(await page.evaluate(()=>calls.sessionActions),['invite','logout','setup']);
  assert.equal(await page.evaluate(()=>calls.confirmations.length),2,'No extra Vesper confirmation is added');
  await page.evaluate(()=>{window.failNextSessionAction=true;});await header.getByRole('button',{name:'Logout',exact:true}).click();
  assert.match(await page.locator('.v-toast').innerText(),/Uscita non riuscita/);assert.equal(await header.getByRole('button',{name:'Logout',exact:true}).isEnabled(),true);
  for(const viewport of [{width:1440,height:960},{width:1024,height:700},{width:768,height:1024},{width:390,height:500},{width:320,height:844}]){
   await page.setViewportSize(viewport);
   const title=await page.locator('.v-scene-heading').boundingBox();
   const controls=await header.locator('button:visible').evaluateAll(buttons=>buttons.map(button=>button.getBoundingClientRect().toJSON()));
   assert.ok(controls.every(box=>box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width&&box.y+box.height<=viewport.height));
   assert.ok(controls.every(box=>box.x>=title.x+title.width-1||box.y+box.height<=title.y||box.y>=title.y+title.height),`Header buttons never cover the scene title at ${viewport.width}`);
   await open();let height;
   for(const name of ['Aspetto','Campagna','Sessione']){
    await tab(name).click();const box=await preferences.boundingBox();
    assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width&&box.y+box.height<=viewport.height);
    assert.ok(box.height<=600&&box.height<=viewport.height-39,'Preferences retain a bounded height');
    if(height)assert.ok(Math.abs(height-box.height)<1,'Tab switching does not resize the dialog');height=box.height;
    assert.equal(await preferences.getByRole('tabpanel').count(),1);
   }
   await page.keyboard.press('Escape');
  }
  await page.setViewportSize({width:1440,height:960});
  await page.evaluate(async()=>{game.user.isGM=false;await Hooks.call('updateUser',game.user);});
  assert.equal(await header.getByRole('button',{name:'Torna alla configurazione',exact:true}).count(),0);
  const before=await page.evaluate(()=>calls.sessionActions.length);
  await header.locator('button[aria-label="Torna alla configurazione"]').evaluate(button=>button.click());
  assert.equal(await page.evaluate(()=>calls.sessionActions.length),before,'Hidden controls recheck permissions before executing');
  await page.evaluate(()=>game.settings.set('vesper-ui','enabled',false));assert.equal(await page.locator('.v-session-actions').count(),0);
  await page.evaluate(()=>game.settings.set('vesper-ui','enabled',true));assert.equal(await page.locator('.v-session-actions').count(),1);
  const player=await browser.newPage();player.on('pageerror',error=>errors.push(error.message));await player.goto(`${base}/tests/fixture.html`,{waitUntil:'networkidle'});await player.waitForFunction(()=>window.fixtureReady);
  await player.locator('.v-session [data-action=settings]').click();
  assert.deepEqual(await player.locator('.v-settings').getByRole('tab').allTextContents(),['Aspetto','Sessione']);
  await player.locator('.v-settings').getByRole('tab',{name:'Sessione',exact:true}).click();
  const playerSettings=player.locator('[data-settings-panel=session]');
  assert.equal(await playerSettings.getByRole('button',{name:'Link d’invito',exact:true}).count(),0);
  assert.equal(await playerSettings.getByRole('button',{name:'Torna alla configurazione',exact:true}).count(),0);
  assert.equal(await playerSettings.getByRole('button',{name:'Logout',exact:true}).isVisible(),true);
  assert.equal(await playerSettings.getByRole('button',{name:'Ripristina l’interfaccia di Foundry',exact:true}).isVisible(),true);
  const denied=await player.evaluate(async()=>{const {sessionCommand}=await import('/vesper-ui/scripts/session-actions.mjs');for(const action of ['invite','setup']){try{await sessionCommand(game,foundry,action);return false;}catch{}}return true;});assert.equal(denied,true);
  assert.deepEqual(errors,[]);
  console.log('PASS tabbed preferences: fixed height and one visible section, keyboard tabs, preserved campaign drafts, player sections and five viewport sizes; actual v14-shaped session API doubles without menu invitation entries, direct game.shutDown confirmation, native local/IPv4/IPv6 invitation window with copy/recheck, modal handoff, notes before logout, permissions and errors.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
