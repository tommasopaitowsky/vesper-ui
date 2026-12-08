const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const base=process.env.VESPER_TEST_URL||'http://127.0.0.1:3000';

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.VESPER_CHROMIUM?{executablePath:process.env.VESPER_CHROMIUM}:{}),args:['--no-sandbox']});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960}});page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`${base}/tests/fixture.html?gm=1&levels=1&settings-before-cache=1`,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.fixtureReady);
  const picker=page.locator('.v-level-picker');const select=page.locator('#v-scene-level');
  assert.equal(await picker.isVisible(),true);assert.equal(await select.inputValue(),'ground');
  assert.deepEqual(await select.locator('option').allTextContents(),['Cripta','Piano terra','Torre']);
  const modes=await page.locator('.v-mode-switch').boundingBox();const pickerBox=await picker.boundingBox();
  assert.ok(pickerBox.y>=modes.y+modes.height+5,'The GM level control sits below Story/Tactical');
  assert.ok(Math.abs((pickerBox.x+pickerBox.width/2)-720)<2,'The control is centered');
  await select.selectOption('tower');await page.waitForFunction(()=>canvas.level.id==='tower'&&!document.querySelector('#v-scene-level').disabled);
  assert.deepEqual(await page.evaluate(()=>calls.levelViews),[{scene:'public',level:'tower'}]);assert.equal(await page.evaluate(()=>calls.sceneActivate),undefined,'Selecting a level never activates a scene for players');
  assert.equal(await page.getByRole('button',{name:'Livello successivo',exact:true}).isDisabled(),true);
  await page.getByRole('button',{name:'Livello precedente',exact:true}).click();await page.waitForFunction(()=>canvas.level.id==='ground'&&!document.querySelector('#v-scene-level').disabled);
  await page.evaluate(()=>{globalThis.failNextLevelView=true;});await select.selectOption('crypt');
  await page.waitForFunction(()=>!document.querySelector('#v-scene-level').disabled);
  assert.equal(await select.inputValue(),'ground');assert.equal(await page.evaluate(()=>canvas.level.id),'ground');
  assert.match(await page.locator('.v-toast').innerText(),/Livello non disponibile/);
  await page.evaluate(async()=>{
   const scene=canvas.scene;const levels=scene.levels.contents;levels[2].name='La torre <segreta>';
   scene.availableLevels=new Set([levels[2],levels[1],levels[0]]);await Hooks.call('updateLevel',levels[2]);
  });
  assert.deepEqual(await select.locator('option').allTextContents(),['La torre <segreta>','Piano terra','Cripta'],'Level labels and native order update live and remain plain text');
  // Foundry changes (or token-driven navigation) refresh the selected native level.
  await page.evaluate(async()=>{canvas.level=canvas.scene.levels.get('crypt');await Hooks.call('canvasReady');});assert.equal(await select.inputValue(),'crypt');
  await page.locator('[data-mode=tactical]').click();assert.equal(await picker.isVisible(),true);
  for(const viewport of [{width:1920,height:1080},{width:1024,height:700},{width:768,height:900},{width:390,height:844}]){
   await page.setViewportSize(viewport);
   const box=await picker.boundingBox();const switchBox=await page.locator('.v-mode-switch').boundingBox();
   assert.ok(box.x>=0&&box.x+box.width<=viewport.width+1&&box.y>=switchBox.y+switchBox.height,`Level selector fits ${viewport.width}`);
   if(viewport.width<=850){const workspace=await page.locator('.v-workspace').boundingBox();assert.ok(workspace.y>=box.y+box.height,'Mobile panels stay below level navigation');}
  }
  await page.setViewportSize({width:1440,height:960});
  await page.screenshot({path:path.resolve(__dirname,'../artifacts/vesper-050-multilevel.png'),fullPage:true});
  await page.evaluate(async()=>{await game.scenes.get('next').view();});assert.equal(await picker.isVisible(),false,'Single-level scenes have no extra controls');
  await page.evaluate(async()=>{await game.scenes.get('public').view({level:'ground'});});assert.equal(await picker.isVisible(),true);
  await page.evaluate(async()=>{canvas.scene.availableLevels=new Set([canvas.level]);await Hooks.call('deleteLevel');});assert.equal(await picker.isVisible(),false);
  // A combat created without participants keeps Story; its first token opens the fight.
  await page.locator('[data-mode=story]').click();
  await page.evaluate(async()=>{game.combat={id:'new-fight',visible:true,started:false,round:0,turns:[],combatants:{contents:[]},flags:{},getFlag(namespace,key){return this.flags[namespace]?.[key];},async setFlag(namespace,key,value){this.flags[namespace]||={};this.flags[namespace][key]=value;return this;}};await Hooks.call('createCombat',game.combat);});
  assert.equal(await page.locator('[data-mode=story]').getAttribute('aria-pressed'),'true');
  await page.locator('.v-dock [data-action=lore]').click();await page.locator('.v-dock [data-action=immersion]').click();
  await page.evaluate(async()=>{
   const fighter={id:'first',name:'Primo token',visible:true,hidden:false,testUserPermission:()=>true};
   game.combat.combatants.contents.push(fighter);game.combat.turns.push(fighter);await Hooks.call('createCombatant',{...fighter,parent:game.combat});
  });
  assert.equal(await page.locator('[data-mode=tactical]').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('.v-workspace').isVisible(),true);
  assert.equal(await page.locator('.v-workspace').getAttribute('data-section'),'combat');assert.match(await page.locator('.v-combat-round').innerText(),/PREPARAZIONE/);
  assert.equal(await page.locator('#vesper-ui').evaluate(node=>node.classList.contains('is-immersed')||node.classList.contains('show-story-library')),false);
  assert.equal(await page.locator('#controls').isVisible(),false);
  await page.locator('[data-mode=story]').click();await page.evaluate(()=>Hooks.call('updateCombat',game.combat));
  assert.equal(await page.locator('[data-mode=story]').getAttribute('aria-pressed'),'true','Manual Story mode remains usable during a fight');
  await page.evaluate(async()=>{game.combat.combatants.contents=[];game.combat.turns=[];await Hooks.call('deleteCombatant');});
  await page.evaluate(async()=>{await game.settings.set('vesper-ui','autoTactical',false);const fighter={id:'second',name:'Secondo token',visible:true};game.combat.combatants.contents.push(fighter);game.combat.turns.push(fighter);await Hooks.call('createCombatant',{...fighter,parent:game.combat});});
  assert.equal(await page.locator('[data-mode=story]').getAttribute('aria-pressed'),'true','The client preference can disable automatic switching');
  await page.evaluate(()=>game.settings.set('vesper-ui','autoTactical',true));
  await page.waitForFunction(()=>document.querySelector('#vesper-ui').classList.contains('is-tactical'));
  await page.evaluate(async()=>{await game.settings.set('vesper-ui','enabled',false);game.combat={...game.combat,id:'another'};await Hooks.call('createCombat',game.combat);});assert.equal(await page.locator('#vesper-ui').count(),0,'Combat never enables a disabled Vesper UI');
  await page.evaluate(()=>game.settings.set('vesper-ui','enabled',true));assert.equal(await page.locator('[data-mode=story]').getAttribute('aria-pressed'),'true','Re-enabling Vesper restores the manually chosen mode');
  const player=await browser.newPage();player.on('pageerror',error=>errors.push(error.message));await player.goto(`${base}/tests/fixture.html?levels=1&combat=prepare`,{waitUntil:'networkidle'});await player.waitForFunction(()=>window.fixtureReady);
  assert.equal(await player.locator('.v-level-picker').isVisible(),false,'Level navigation is reserved to the GM');
  assert.equal(await player.locator('[data-mode=story]').getAttribute('aria-pressed'),'true','Player clients retain their selected mode at load too');await player.locator('[data-mode=tactical]').click();
  assert.ok(!(await player.locator('.v-combat-list').innerText()).includes('SECRET_COMBATANT_NAME'));
  assert.deepEqual(errors,[]);
  console.log('PASS native levels and automatic Tactical UI: GM-only local navigation, native ordering, live updates, failures, responsive placement, empty/first combatant, manual Story override, opt-out, disabled UI and player permissions');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
