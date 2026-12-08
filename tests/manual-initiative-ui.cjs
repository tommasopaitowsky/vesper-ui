const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.VESPER_TEST_URL||'http://127.0.0.1:3000';

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.VESPER_CHROMIUM?{executablePath:process.env.VESPER_CHROMIUM}:{}),args:['--no-sandbox']});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960}});page.on('pageerror',error=>errors.push(error.message));
  const open=async query=>{await page.goto(`${base}/tests/fixture.html?${query}`,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.fixtureReady);await page.locator('[data-mode=tactical]').click();await page.getByRole('tab',{name:'Combattimento',exact:true}).click();};
  const row=id=>page.locator(`.v-combatant[data-combatant-id="${id}"]`);
  const edit=async id=>{await row(id).locator('button.v-initiative-value').click();const input=row(id).locator('.v-initiative-input');await input.waitFor();return input;};
  const saved=()=>page.waitForFunction(()=>!document.querySelector('.v-initiative-input')&&!document.querySelector('.v-workspace').hasAttribute('aria-busy'));
  const edits=()=>page.evaluate(()=>calls.initiativeEdits?.length||0);
  await open('gm=1&combat=prepare');
  let input=await edit('hero-fighter');assert.equal(await input.inputValue(),'18');
  for(const [text,value] of [['23',23],['0',0],['-3,25',-3.25],['',null]]){
   if(!(await input.count()))input=await edit('hero-fighter');
   await input.fill(text);await input.press('Enter');await saved();
   assert.deepEqual(await page.evaluate(()=>calls.initiativeEdits.at(-1)),{id:'hero-fighter',value});
   assert.equal(await row('hero-fighter').locator('.v-initiative-value').innerText(),value===null?'—':String(value));
  }
  assert.equal(await page.evaluate(()=>calls.rolls.length),0);assert.equal(await page.evaluate(()=>calls.combatActions.length),0,'Manual changes never roll dice or advance turns');
  input=await edit('hero-fighter');await input.fill('17');await page.locator('.v-work-heading h2').click();await saved();
  assert.equal(await row('hero-fighter').locator('.v-initiative-value').innerText(),'17','Clicking outside commits once');
  let count=await edits();input=await edit('hero-fighter');await input.fill('99');await input.press('Escape');await saved();
  assert.equal(await edits(),count);assert.equal(await row('hero-fighter').locator('.v-initiative-value').innerText(),'17');
  await page.waitForFunction(()=>document.querySelector('[data-combatant-id="hero-fighter"] button.v-initiative-value')===document.activeElement);
  input=await edit('hero-fighter');await input.press('Enter');await saved();assert.equal(await edits(),count,'An unchanged value causes no write');
  input=await edit('hero-fighter');await input.fill('4d20+3');await input.press('Enter');
  await page.waitForFunction(()=>document.querySelector('.v-initiative-input')?.getAttribute('aria-invalid')==='true');
  assert.equal(await edits(),count);assert.equal(await input.inputValue(),'4d20+3');assert.match(await page.locator('.v-toast').innerText(),/numero valido/);
  await input.fill('14');await page.evaluate(()=>{globalThis.failNextInitiativeSave=true;});await input.press('Enter');
  await page.waitForFunction(()=>document.querySelector('.v-initiative-input')?.getAttribute('aria-invalid')==='true'&&!document.querySelector('.v-initiative-input').disabled);
  assert.equal(await input.inputValue(),'14');assert.match(await page.locator('.v-toast').innerText(),/Salvataggio iniziativa non riuscito/);
  await input.press('Enter');await saved();assert.equal(await row('hero-fighter').locator('.v-initiative-value').innerText(),'14');
  input=await edit('hero-fighter');await input.fill('16.5');count=await edits();
  await page.evaluate(async()=>{game.combat.combatants.get('foe').initiative=5;await Hooks.call('updateCombatant',game.combat.combatants.get('foe'));});
  assert.equal(await input.inputValue(),'16.5');assert.equal(await input.evaluate(node=>node===document.activeElement),true);assert.equal(await edits(),count,'A live refresh keeps the draft and never submits it');
  await page.evaluate(async()=>{game.combat.combatants.get('hero-fighter').initiative=30;await Hooks.call('updateCombatant',game.combat.combatants.get('hero-fighter'));});
  await input.press('Enter');await page.waitForFunction(()=>document.querySelector('.v-initiative-input')?.getAttribute('aria-invalid')==='true');
  assert.equal(await edits(),count);assert.match(await page.locator('.v-toast').innerText(),/iniziativa è cambiata/);
  await input.press('Escape');await saved();assert.equal(await row('hero-fighter').locator('.v-initiative-value').innerText(),'30');
  input=await edit('hero-fighter');await input.fill('21');await page.evaluate(()=>{globalThis.pauseInitiativeSave=true;});await input.press('Enter');
  await page.waitForFunction(()=>typeof globalThis.resumeInitiativeSave==='function');assert.equal(await input.isDisabled(),true);
  assert.equal(await page.getByRole('button',{name:'Tira iniziativa per Visible Hero',exact:true}).isDisabled(),true);
  await page.evaluate(()=>{globalThis.pauseInitiativeSave=false;globalThis.resumeInitiativeSave();});await saved();assert.equal(await edits(),count+1);
  input=await edit('secret-fighter');await input.fill('22');await input.press('Enter');await saved();
  assert.equal(await row('secret-fighter').locator('.v-initiative-value').innerText(),'22','GM can edit hidden combatants');
  input=await edit('hero-fighter');await input.fill('44');count=await edits();
  await page.evaluate(async()=>{game.combat={...game.combat,id:'other-encounter'};await Hooks.call('updateCombat',game.combat);});await saved();
  assert.equal(await edits(),count,'Switching encounters cancels the draft without changing initiative');
  await open('gm=1&combat=1');
  const current=await page.evaluate(()=>game.combat.combatant.id),round=await page.evaluate(()=>game.combat.round);
  input=await edit('foe');await input.fill('25');await input.press('Enter');await saved();
  assert.equal(await page.locator('.v-combatant').first().getAttribute('data-combatant-id'),'foe');
  assert.equal(await page.evaluate(()=>game.combat.combatant.id),current);assert.equal(await page.evaluate(()=>game.combat.round),round);
  assert.equal(await page.locator('.v-combatant.is-current').getAttribute('data-combatant-id'),current,'Native initiative reordering keeps the current participant and round');
  input=await edit('foe');await input.fill('8');count=await edits();
  await page.evaluate(()=>game.combat.deleteEmbeddedDocuments('Combatant',['foe']));await saved();assert.equal(await edits(),count);assert.equal(await row('foe').count(),0,'Removing the edited combatant cancels the draft');
  for(const viewport of [{width:1440,height:960},{width:1024,height:700},{width:390,height:844}]){
   await page.setViewportSize(viewport);if(viewport.width<=850&&await page.locator('.v-native-chat-host #chat').isVisible())await page.locator('.v-dock [data-action=native]').click();
   input=await edit('hero-fighter');const box=await input.boundingBox(),panel=await page.locator('.v-workspace').boundingBox();
   assert.ok(box.x>=panel.x&&box.x+box.width<=panel.x+panel.width+1,`Inline field fits ${viewport.width}`);await input.press('Escape');await saved();
  }
  for(const system of ['CoC7','cyberpunk-red-core']){
   await page.setViewportSize({width:1440,height:960});await open(`gm=1&combat=prepare&system=${system}`);input=await edit('hero-fighter');await input.fill('19');await input.press('Enter');await saved();
   assert.deepEqual(await page.evaluate(()=>calls.initiativeEdits),[{id:'hero-fighter',value:19}]);
  }
  const player=await browser.newPage();player.on('pageerror',error=>errors.push(error.message));await player.goto(`${base}/tests/fixture.html?combat=1`,{waitUntil:'networkidle'});await player.waitForFunction(()=>window.fixtureReady);await player.locator('[data-mode=tactical]').click();
  assert.equal(await player.locator('button.v-initiative-value,.v-initiative-input').count(),0);assert.ok(!(await player.locator('.v-combat-list').innerText()).includes('SECRET_COMBATANT_NAME'));
  const denied=await player.evaluate(async()=>{const {setManualInitiative}=await import('/vesper-ui/scripts/manual-initiative.mjs');try{await setManualInitiative(game,{combatId:'encounter',combatantId:'hero-fighter',value:99,expected:18});return false;}catch{return true;}});assert.equal(denied,true);
  await player.getByRole('button',{name:'Tira iniziativa per Visible Hero',exact:true}).click();assert.deepEqual(await player.evaluate(()=>calls.combatActions),[['initiative','hero-fighter']],'Native player initiative rolls remain available');
  await page.goto(base,{waitUntil:'networkidle'});await page.locator('[data-mode=tactical]').click();await page.getByRole('tab',{name:'Combattimento',exact:true}).click();
  input=await edit('0');await input.fill('20');await input.press('Enter');await saved();assert.equal(await row('0').locator('.v-initiative-value').innerText(),'20','The standalone preview uses the same inline editor');
  assert.deepEqual(errors,[]);
  console.log('PASS inline initiative UI: Enter/blur/Escape, zero/negative/decimal/comma/reset, no rolls, unchanged values, validation, retry, live refresh and concurrent edits, pending locks, stale/deleted combatants, native sorting/current turn, three systems, three screen sizes, GM/player permissions and preview. Native APIs use test doubles.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
