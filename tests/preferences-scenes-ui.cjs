const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const base=process.env.VESPER_TEST_URL||'http://127.0.0.1:3000';

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.VESPER_CHROMIUM?{executablePath:process.env.VESPER_CHROMIUM}:{}),args:['--no-sandbox']});const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960}});page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`${base}/tests/fixture.html?gm=1&levels=1&combat=prepare&persist-settings=1&settings-before-cache=1`,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.fixtureReady);
  assert.equal(await page.locator('[data-mode=story]').getAttribute('aria-pressed'),'true','An existing fight does not force Tactical at startup');
  assert.equal(await page.locator('.v-play-tools').isVisible(),true,'Token controls are available in Story');
  await page.locator('.v-play-tools').getByRole('button',{name:'Misura distanze',exact:true}).click();assert.equal(await page.evaluate(()=>ui.controls.tool.name),'ruler');
  await page.reload({waitUntil:'networkidle'});await page.waitForFunction(()=>window.fixtureReady);assert.equal(await page.locator('[data-mode=story]').getAttribute('aria-pressed'),'true');
  await page.evaluate(async()=>{const fighter=game.combat.turns[0];game.combat.turns.splice(0);await Hooks.call('deleteCombatant');game.combat.turns.push(fighter);await Hooks.call('createCombatant',fighter);});
  assert.equal(await page.locator('[data-mode=tactical]').getAttribute('aria-pressed'),'true','A first new token still opens Tactical');assert.equal(await page.evaluate(()=>game.settings.get('vesper-ui','mode')),'story','The automatic transition does not overwrite the manual startup preference');
  await page.locator('[data-mode=story]').click();assert.equal(await page.locator('.v-native-chat-host #chat').count(),0,'Selecting Story after a temporary Tactical switch fully restores the narrative chat');
  await page.reload({waitUntil:'networkidle'});await page.waitForFunction(()=>window.fixtureReady);assert.equal(await page.locator('[data-mode=story]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-mode=tactical]').click();await page.reload({waitUntil:'networkidle'});await page.waitForFunction(()=>window.fixtureReady);assert.equal(await page.locator('[data-mode=tactical]').getAttribute('aria-pressed'),'true','An explicitly chosen Tactical mode is remembered too');
  await page.locator('[data-mode=story]').click();await page.reload({waitUntil:'networkidle'});await page.waitForFunction(()=>window.fixtureReady);assert.equal(await page.locator('[data-mode=story]').getAttribute('aria-pressed'),'true');
  await page.evaluate(async()=>{await game.settings.set('vesper-ui','enabled',false);await game.settings.set('vesper-ui','enabled',true);});assert.equal(await page.locator('[data-mode=story]').getAttribute('aria-pressed'),'true','Alt+V preserves the selected mode during an ongoing fight');
  await page.locator('.v-masthead [data-action=settings]').click();await page.locator('[data-palette=custom]').click();
  const setColor=async(id,value)=>page.locator(id).evaluate((node,value)=>{node.value=value;node.dispatchEvent(new Event('change',{bubbles:true}));},value);
  await setColor('#v-background-color','#282138');await setColor('#v-accent-color','#f472b6');
  assert.equal(await page.locator('#vesper-ui').evaluate(node=>node.style.getPropertyValue('--v-accent')),'#f472b6');
  assert.equal(await page.locator('#vesper-ui').evaluate(node=>node.style.getPropertyValue('--v-bg-rgb')),'40,33,56');
  assert.equal(await page.evaluate(()=>document.body.style.getPropertyValue('--vesper-core-background')),'#282138');
  assert.match(await page.locator('.v-settings').evaluate(node=>getComputedStyle(node).backgroundColor),/40, 33, 56/);
  await page.keyboard.press('Escape');await page.locator('[data-mode=tactical]').click();
  assert.match(await page.locator('.v-native-chat-host .chat-message').first().evaluate(node=>getComputedStyle(node).backgroundColor),/40, 33, 56/);
  await page.reload({waitUntil:'networkidle'});await page.waitForFunction(()=>window.fixtureReady);assert.equal(await page.locator('#vesper-ui').getAttribute('data-palette'),'custom');assert.equal(await page.locator('#vesper-ui').evaluate(node=>node.style.getPropertyValue('--v-accent')),'#f472b6');
  await page.locator('.v-masthead [data-action=settings]').click();await page.locator('[data-palette=neon]').click();assert.equal(await page.locator('#vesper-ui').evaluate(node=>getComputedStyle(node).getPropertyValue('--v-accent').trim()),'#a3d8e4');
  await page.locator('[data-palette=custom]').click();assert.equal(await page.locator('#v-background-color').inputValue(),'#282138');assert.equal(await page.locator('#v-accent-color').inputValue(),'#f472b6');
  await setColor('#v-background-color','#ffffff');assert.equal(await page.locator('#vesper-ui').evaluate(node=>node.style.getPropertyValue('--v-text')),'#182222','Light backgrounds use dark readable text');
  await setColor('#v-background-color','#282138');await page.keyboard.press('Escape');
  const actions=page.locator('.v-scene-actions');assert.equal(await actions.isVisible(),true);
  await page.locator('#v-scene-level').selectOption('tower');await page.waitForFunction(()=>canvas.level.id==='tower'&&!document.querySelector('#v-scene-level').disabled);
  await page.evaluate(async()=>{game.scenes.get('public').active=false;game.scenes.get('next').active=true;await Hooks.call('updateScene',canvas.scene);});
  assert.match(await actions.innerText(),/Anteprima GM/i);
  await actions.getByRole('button',{name:'Richiama tutti',exact:true}).click();
  assert.deepEqual(await page.evaluate(()=>calls.scenePulls.at(-1)),{scene:'public',users:['player-1','other','gm'],options:{level:'tower'}});
  assert.equal(await page.evaluate(()=>canvas.scene.active),false,'Pull everyone retains a local preview instead of silently activating it');
  await actions.getByRole('button',{name:'Attiva scena',exact:true}).click();assert.equal(await page.evaluate(()=>canvas.scene.active),true);assert.deepEqual(await page.evaluate(()=>calls.sceneActivateOptions),{viewOptions:{level:'tower'}});
  assert.equal(await actions.getByRole('button',{name:'Attiva scena',exact:true}).isDisabled(),true);assert.match(await actions.innerText(),/Attiva/i);
  await page.evaluate(()=>{globalThis.failNextSceneCommand=true;});await actions.getByRole('button',{name:'Richiama tutti',exact:true}).click();assert.match(await page.locator('.v-toast').innerText(),/Comando scena non riuscito/);assert.equal(await actions.getByRole('button',{name:'Richiama tutti',exact:true}).isEnabled(),true);
  for(const viewport of [{width:1440,height:960},{width:1024,height:700},{width:390,height:844}]){
   await page.setViewportSize(viewport);const box=await actions.boundingBox();const mode=await page.locator('.v-mode-switch').boundingBox();assert.ok(box.x>=0&&box.x+box.width<=viewport.width&&box.y+box.height<mode.y,'GM buttons stay by the title without covering the mode selector');
  }
  await page.setViewportSize({width:1440,height:960});await page.screenshot({path:path.resolve(__dirname,'../artifacts/vesper-070-custom-and-scene-actions.png'),fullPage:true});
  await page.evaluate(()=>game.settings.set('vesper-ui','enabled',false));assert.equal(await page.evaluate(()=>document.body.style.getPropertyValue('--vesper-core-background')),'');
  const player=await browser.newPage();player.on('pageerror',error=>errors.push(error.message));await player.goto(`${base}/tests/fixture.html?levels=1&combat=prepare`,{waitUntil:'networkidle'});await player.waitForFunction(()=>window.fixtureReady);
  assert.equal(await player.locator('.v-scene-actions').isVisible(),false);assert.equal(await player.locator('.v-play-tools').isVisible(),true);
  assert.deepEqual(errors,[]);
  console.log('PASS preferences and scene UI: Story/Tactical reload choice with an existing fight, Story tools, persisted custom colors and presets, light/dark text, native GM activate/pull at current level, preview preservation, errors, responsive header and player permissions');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
