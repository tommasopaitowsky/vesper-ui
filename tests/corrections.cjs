const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const base=process.env.VESPER_TEST_URL||'http://127.0.0.1:3000';

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.VESPER_CHROMIUM?{executablePath:process.env.VESPER_CHROMIUM}:{}),args:['--no-sandbox']});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960}});page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`${base}/tests/fixture.html?gm=1&many-scenes=1`,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.fixtureReady);
  assert.equal(await page.locator('[data-field=campaign-title]').innerText(),'Fixture campaign');
  await page.locator('.v-masthead [data-action=settings]').click();await page.getByRole('tab',{name:'Campagna',exact:true}).click();
  const title='Le cronache degli ultimi viandanti e del regno dimenticato oltre le montagne del nord';
  await page.locator('#v-campaign-title').fill(title);await page.locator('#v-campaign-tagline').fill('Nessuna storia è perduta finché qualcuno la ricorda.');
  await page.locator('.v-campaign-settings button').click();await page.keyboard.press('Escape');
  assert.equal(await page.locator('[data-field=campaign-title]').innerText(),title);
  const size=await page.locator('[data-field=campaign-title]').evaluate(node=>({height:node.getBoundingClientRect().height,line:parseFloat(getComputedStyle(node).lineHeight),width:node.getBoundingClientRect().width,scroll:node.scrollWidth,client:node.clientWidth}));
  assert.ok(size.height>size.line&&size.width<300&&size.scroll<=size.client+1,'Campaign title wraps inside its allotted width');
  assert.match(await page.locator('[data-field=campaign-tagline]').innerText(),/Nessuna storia/);
  await page.evaluate(()=>{for(const id of ['scene-controls','scene-navigation','hotbar','players','ui-left','ui-top','ui-right','ui-bottom']){const node=document.createElement('div');node.id=id;node.innerHTML='<button>Native button</button>';document.body.append(node);}});
  const nativeIds=['controls','scene-controls','scene-navigation','hotbar','players','sidebar','ui-left','ui-top','ui-right','ui-bottom'];
  for(const mode of ['story','tactical']){await page.locator(`[data-mode=${mode}]`).click();for(const id of nativeIds)assert.equal(await page.locator(`#${id}`).isVisible(),false,`${id} hidden in ${mode}`);}
  await page.locator('[data-mode=story]').click();await page.locator('.v-dock [data-action=lore]').click();
  assert.equal(await page.locator('.v-workspace').isVisible(),true);assert.equal(await page.locator('#vesper-ui').evaluate(node=>node.classList.contains('is-tactical')),false);
  assert.equal(await page.getByRole('tab',{name:'Diari',exact:true}).isVisible(),true);assert.equal(await page.getByRole('tab',{name:'Personaggi',exact:true}).isVisible(),false);
  await page.getByRole('button',{name:/Accessible Journal/}).click();
  assert.equal(await page.locator('[data-document-id=note]').getAttribute('data-vesper-document'),'journal');
  await page.getByRole('button',{name:'Chiudi Journal narrativo',exact:true}).click();assert.equal(await page.locator('.v-workspace').isVisible(),false);
  const gallery=page.locator('[data-field=scene-list]');assert.equal(await gallery.locator('.v-scene-card').count(),14,'GM sees the full adventure, not a four-scene slice');
  const scrolling=await gallery.evaluate(node=>({height:node.clientHeight,scroll:node.scrollHeight}));assert.ok(scrolling.scroll>scrolling.height&&scrolling.height>100);
  await gallery.evaluate(node=>node.scrollTop=node.scrollHeight);const last=gallery.locator('.v-scene-card').last();
  const outer=await gallery.boundingBox();const lastBox=await last.boundingBox();assert.ok(lastBox.y+lastBox.height<=outer.y+outer.height+2,'The final thumbnail is reachable');
  await last.click();assert.equal(await page.locator('.v-scene-preview').isVisible(),true);assert.equal(await page.evaluate(()=>calls.sceneActivate),undefined);assert.equal(await page.evaluate(()=>calls.sceneView),undefined);
  await page.getByRole('button',{name:'Apri mappa su questo schermo',exact:true}).click();assert.equal(await page.evaluate(()=>calls.sceneView),'map-9');assert.equal(await page.evaluate(()=>calls.sceneActivate),undefined);
  await gallery.getByRole('button',{name:/Next Scene/}).click();await page.getByRole('button',{name:'Mostra al gruppo',exact:true}).click();assert.equal(await page.evaluate(()=>calls.sceneActivate),'next');
  // Two simultaneous manual resolvers retain their own actor context.
  await page.evaluate(async()=>{
   const first=new CONFIG.Combatant.documentClass('Elara');const second=new CONFIG.Combatant.documentClass('Guardiano');
   const rolls=[first.getInitiativeRoll(),second.getInitiativeRoll(),{data:{name:'Nyx',roll:{type:'initiative'}},options:{}}];
   for(let index=0;index<rolls.length;index++){
    const node=document.createElement('section');node.className='application roll-resolver';node.id=`resolver-${index}`;node.innerHTML='<header class="window-header"><h2 class="window-title">Tiro manuale</h2></header><form class="window-content"><p>1d20 + 2</p><input type="number" value="12"><button type="button">Conferma</button></form>';document.body.append(node);
    await Hooks.call('renderApplicationV2',{roll:rolls[index]},node);
   }
  });
  for(const [index,name]of ['Elara','Guardiano','Nyx'].entries()){assert.match(await page.locator(`#resolver-${index} .window-title`).innerText(),new RegExp(name));assert.match(await page.locator(`#resolver-${index} .v-initiative-subject`).innerText(),new RegExp(name));assert.equal(await page.locator(`#resolver-${index} input`).inputValue(),'12');}
  await page.evaluate(()=>document.querySelectorAll('.roll-resolver').forEach(node=>node.remove()));
  await page.locator('[data-tab=notes]').click();await page.locator('#v-notes').fill('Appunti nel mondo, inclusi nel backup.');await page.locator('[data-action=save-notes]').click();
  assert.match(await page.locator('[data-field=notes-state]').innerText(),/Salvato nel mondo/);
  assert.equal(await page.evaluate(()=>calls.journalWrites.length>0),true);
  await page.reload({waitUntil:'networkidle'});await page.waitForFunction(()=>window.fixtureReady);await page.locator('[data-tab=notes]').click();assert.equal(await page.locator('#v-notes').inputValue(),'Appunti nel mondo, inclusi nel backup.');
  for(const [system,adapter]of [['dnd5e','dnd5e'],['CoC7','coc7'],['cyberpunk-red-core','cyberpunk']]){
   await page.evaluate(system=>{game.system.id=system;const actor=game.actors.get('hero');actor.type='character';actor.sheet.render({force:true});},system);
   const sheet=page.locator('[data-document-id=hero]');assert.equal(await sheet.getAttribute('data-vesper-sheet-system'),adapter);assert.equal(await sheet.getAttribute('data-vesper-actor-type'),'character');
   await sheet.locator('input[name=hp]').fill('17');await sheet.getByRole('button',{name:'Tira attacco',exact:true}).click();assert.equal(await sheet.locator('input[name=hp]').inputValue(),'17');
   assert.equal(await sheet.locator('.window-content').evaluate(node=>getComputedStyle(node).backgroundColor),'rgb(20, 33, 32)');
  }
  assert.equal(await page.evaluate(()=>calls.nativeRolls),3,'The original sheet roll handlers remain active');
  await page.evaluate(()=>{game.system.id='dnd5e';const actor=game.actors.get('hero');actor.type='npc';actor.sheet.render({force:true});});assert.equal(await page.locator('[data-document-id=hero]').getAttribute('data-vesper-actor-type'),'npc');
  await page.screenshot({path:path.resolve(__dirname,'../artifacts/vesper-040-sheet.png'),fullPage:true});
  await page.evaluate(()=>game.settings.set('vesper-ui','enabled',false));assert.equal(await page.locator('#vesper-ui').count(),0);assert.equal(await page.locator('#controls').isVisible(),true);assert.equal(await page.locator('#sidebar').isVisible(),true);assert.equal(await page.locator('.vesper-document-sheet').count(),0);
  await page.evaluate(()=>toggleVesper());await page.waitForSelector('#vesper-ui');assert.equal(await page.locator('[data-document-id=hero]').getAttribute('data-vesper-document'),'actor','Alt+V re-applies the theme to an already open sheet');
  const player=await browser.newPage();player.on('pageerror',error=>errors.push(error.message));await player.goto(`${base}/tests/fixture.html?many-scenes=1`,{waitUntil:'networkidle'});await player.waitForFunction(()=>window.fixtureReady);
  assert.equal(await player.locator('.v-campaign-settings').count(),0);assert.equal(await player.locator('.v-scene-card').count(),12);assert.ok(!(await player.locator('[data-field=scene-list]').innerText()).includes('SECRET_SCENE_NAME'));
  await player.locator('.v-scene-card').first().click();assert.equal(await player.getByRole('button',{name:'Mostra al gruppo',exact:true}).count(),0);await player.getByRole('button',{name:'Chiudi anteprima',exact:true}).click();
  await player.locator('.v-dock [data-action=lore]').click();assert.ok(!(await player.locator('.v-work-content').innerText()).includes('SECRET_JOURNAL_NAME'));
  assert.deepEqual(errors,[]);
  console.log('PASS seven corrections: campaign name and tagline with wrapping, native chrome hidden in both modes, Story journal, all scrollable scenes, local preview vs explicit group activation, named simultaneous manual initiative dialogs, world notes, actor/NPC themes for three systems and reversible Alt+V');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
