const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.VESPER_TEST_URL||'http://127.0.0.1:3000';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.VESPER_CHROMIUM||undefined,args:['--no-sandbox']});
 const errors=[];let failurePage;
 try{
  const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:1024,height:768}});
  const page=await context.newPage();failurePage=page;page.setDefaultTimeout(10000);page.on('pageerror',error=>errors.push(error.message));
  const root=page.locator('#vesper-ui');
  const button=id=>page.locator(`.v-tablet-dock [data-tablet-action=${id}]`);
  const open=async query=>{await page.goto(`${base}/tests/fixture.html?${query}`,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.fixtureReady);await page.locator('#native-window').evaluate(node=>node.remove());};
  const panel=async id=>page.waitForFunction(id=>document.querySelector('#vesper-ui').dataset.tabletPanel===id,id);
  const settings=async()=>{await page.locator('.v-session [data-action=settings]').tap();await page.locator('[data-settings-tab=appearance]').tap();};
  const fit=async(selector,width,height)=>{const box=await page.locator(selector).boundingBox();assert.ok(box&&box.x>=-1&&box.y>=-1&&box.x+box.width<=width+1&&box.y+box.height<=height+1,`${selector} fits ${width}×${height}: ${JSON.stringify(box)}`);return box;};
  await open('gm=1&touch=1&levels=1&folders=1&full-chat=1&combat=prepare&persist-settings=1&settings-before-cache=1');
  assert.equal(await root.evaluate(node=>node.classList.contains('is-tablet')),true);
  assert.equal(await root.getAttribute('data-tablet-panel'),'');assert.equal(await page.locator('.v-journal').isVisible(),false);assert.equal(await page.locator('.v-workspace').isVisible(),false);
  assert.equal(await page.locator('#controls').isVisible(),false);assert.equal(await page.locator('#sidebar').isVisible(),false);
  const dock=await fit('.v-tablet-dock',1024,768);assert.ok(dock.width<330&&dock.height<70);
  for(const node of await page.locator('.v-tablet-dock button').all()){const box=await node.boundingBox();assert.ok(box.width>=44&&box.height>=44);}
  await page.evaluate(()=>window.originalTouchBar=document.getElementById('touch-vtt-controls'));
  await button('more').tap();await panel('more');await page.locator('.v-tablet-menu [data-tablet-action=tools]').tap();await panel('tools');
  assert.equal(await page.locator('.v-tablet-tools .v-play-tools button').count(),3);
  assert.equal(await page.evaluate(()=>document.querySelector('.v-tablet-touch-host #touch-vtt-controls')===originalTouchBar),true);
  await page.getByRole('button',{name:'Misura distanze',exact:true}).tap();assert.equal(await page.evaluate(()=>calls.nativeTools.at(-1).tool),'ruler');
  await panel('');await button('more').tap();await page.locator('.v-tablet-menu [data-tablet-action=tools]').tap();
  await page.locator('.v-tablet-template-tools').getByRole('button',{name:'Cerchio',exact:true}).tap();await panel('');assert.equal(await page.evaluate(()=>calls.nativeTools.at(-1).control),'templates');
  await button('more').tap();await page.locator('.v-tablet-menu [data-tablet-action=tools]').tap();await page.getByRole('button',{name:'Touch pause',exact:true}).tap();assert.equal(await page.evaluate(()=>game.paused),true,'The native TouchVTT listener is retained');
  await button('more').tap();await page.locator('.v-tablet-menu [data-tablet-action=pause]').tap();assert.equal(await page.evaluate(()=>game.paused),false);
  await page.evaluate(()=>{window.replacementTouchBar=replaceTouchBar();});await page.waitForFunction(()=>document.querySelector('.v-tablet-touch-host #touch-vtt-controls')===replacementTouchBar);
  assert.equal(await page.locator('#touch-vtt-controls').count(),1);
  await page.locator('.v-tablet-menu [data-tablet-action=tools]').tap();
  await page.evaluate(()=>document.querySelector('#touch-measurement-hud').hidden=false);await page.getByRole('button',{name:'Tappa',exact:true}).tap();await page.getByRole('button',{name:'Muovi',exact:true}).tap();assert.deepEqual(await page.evaluate(()=>calls.touchActions),['waypoint','move']);await page.evaluate(()=>document.querySelector('#touch-measurement-hud').hidden=true);
  await page.evaluate(async()=>{canvas.ready=false;await Hooks.call('canvasTearDown');});assert.equal(await page.locator('.v-tablet-template-tools button').count(),0);assert.equal(await page.getByRole('button',{name:'Seleziona token',exact:true}).isDisabled(),true);
  await page.evaluate(async()=>{canvas.ready=true;await Hooks.call('canvasReady');});assert.ok(await page.locator('.v-tablet-template-tools button').count()>0);
  await button('lore').tap();await panel('workspace');assert.equal(await page.locator('[data-mode=story]').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('.v-tablet-tools').isVisible(),false);
  await page.locator('.v-folder-heading').filter({hasText:'Notes'}).tap();await page.getByRole('button',{name:/Accessible Journal/}).tap();assert.equal(await page.locator('.application[data-document-id=note]').isVisible(),true);await page.getByRole('button',{name:'Chiudi scheda',exact:true}).tap();
  await button('chat').tap();await panel('chat');assert.equal(await page.locator('.v-workspace').isVisible(),false);
  await page.locator('[data-mode=tactical]').tap();await panel('');await button('chat').tap();await panel('chat');
  const chat=page.locator('.v-native-chat-host #chat');assert.ok(await chat.locator('.chat-message').count()>30);
  for(const name of ['Tira danni 1d8 + 3','Tiro salvezza','Posiziona area','Dettagli incantesimo'])await chat.getByRole('button',{name,exact:true}).tap();
  assert.deepEqual(await page.evaluate(()=>calls.nativeChatActions),['damage','save','template','spell']);
  await chat.locator('textarea').fill('/r 4d20+3');await chat.getByRole('button',{name:'Invia nella chat nativa',exact:true}).tap();assert.equal(await page.evaluate(()=>calls.commands.at(-1)),'/r 4d20+3');
  await button('dice').tap();await panel('');await page.locator('#v-dice-count').fill('4');await page.locator('#v-dice-modifier').fill('3');await page.locator('[data-die="20"]').tap();await page.locator('.v-roll-submit').tap();assert.equal(await page.evaluate(()=>calls.rolls.at(-1).formula),'4d20+3');assert.equal(await page.locator('.v-dice-menu').isVisible(),false);
  await button('more').tap();await page.locator('.v-tablet-menu [data-tablet-action=notes]').tap();await panel('chat');await page.locator('#v-notes').fill('Appunti dal tablet');await page.locator('[data-action=save-notes]').tap();await page.waitForFunction(()=>document.querySelector('[data-field=notes-state]').textContent.includes('Salvato nel mondo'));assert.ok(await page.evaluate(()=>calls.journalWrites.length)>0);
  await button('combat').tap();await panel('workspace');assert.equal(await page.locator('.v-journal').isVisible(),false);
  const fighter=page.locator('[data-combatant-id=hero-fighter]');await fighter.locator('button.v-initiative-value').tap();await fighter.locator('input').fill('26');await fighter.getByRole('button',{name:'Annulla modifica iniziativa',exact:true}).tap();
  await page.waitForFunction(()=>!document.querySelector('.v-initiative-input'));assert.equal(await page.evaluate(()=>calls.initiativeEdits?.length||0),0,'Touch cancel must not trigger blur save');
  await fighter.locator('button.v-initiative-value').tap();await fighter.locator('input').fill('-2,5');await fighter.getByRole('button',{name:'Salva iniziativa',exact:true}).tap();await page.waitForFunction(()=>!document.querySelector('.v-initiative-input'));assert.deepEqual(await page.evaluate(()=>calls.initiativeEdits),[{id:'hero-fighter',value:-2.5}]);
  await page.locator('.v-tablet-turn').tap();await panel('');
  await page.locator('.v-tablet-map').tap();await panel('scene');await page.locator('#v-scene-level').selectOption('tower');await page.waitForFunction(()=>canvas.level.id==='tower'&&!document.querySelector('#v-scene-level').disabled);
  await page.getByRole('button',{name:'Richiama tutti',exact:true}).tap();assert.equal(await page.evaluate(()=>calls.scenePulls.at(-1).options.level),'tower');
  await page.evaluate(async()=>{canvas.scene.active=false;await Hooks.call('updateScene',canvas.scene);});await page.getByRole('button',{name:'Attiva scena',exact:true}).tap();assert.deepEqual(await page.evaluate(()=>calls.sceneActivateOptions),{viewOptions:{level:'tower'}});
  // A native sheet larger than the viewport must fit, preserving its actual listeners.
  await button('character').tap();const sheet=page.locator('.application[data-document-id=hero]');await fit('.application[data-document-id=hero]',1024,768);await sheet.getByRole('button',{name:'Tira attacco',exact:true}).tap();assert.equal(await page.evaluate(()=>calls.nativeRolls),1);await sheet.getByRole('button',{name:'Chiudi scheda',exact:true}).tap();
  await page.evaluate(async()=>{
   const node=document.createElement('section');node.id='oversized-sheet';node.className='application';node.style.cssText='left:900px;top:700px;width:900px;height:900px;max-width:none';node.innerHTML='<header class="window-header">Native sheet</header><div class="window-content">Content</div>';document.body.append(node);
   const app={position:{left:900,top:700,width:900,height:900},setPosition(position){Object.assign(this.position,position);for(const [key,value]of Object.entries(position))node.style[key]=`${value}px`;}};window.largeApp=app;await Hooks.call('renderApplicationV2',app,node);
  });await fit('#oversized-sheet',1024,768);
  await page.evaluate(()=>game.settings.set('vesper-ui','layout','desktop'));
  await page.waitForFunction(()=>!document.querySelector('#vesper-ui').classList.contains('is-tablet'));assert.equal(await page.locator('#ui-left>#touch-vtt-controls').count(),1);
  assert.equal(await page.locator('#oversized-sheet').evaluate(node=>node.style.left),'900px');assert.equal(await page.locator('#oversized-sheet').evaluate(node=>node.style.width),'900px');await page.locator('#oversized-sheet').evaluate(node=>node.remove());
  await settings();const layout=page.locator('.v-layout-preference select');await layout.selectOption('tablet');await page.waitForFunction(()=>document.querySelector('#vesper-ui').classList.contains('is-tablet'));
  const gesture=page.locator('[data-touch-setting=gestureMode]');await gesture.selectOption('split');assert.equal(await page.evaluate(()=>game.settings.get('touch-vtt','gestureMode')),'split');
  await page.evaluate(async()=>{await game.settings.set('touch-vtt','gestureMode_override','off');});assert.equal(await gesture.isDisabled(),true);assert.equal(await gesture.inputValue(),'off');
  await page.keyboard.press('Escape');await page.reload({waitUntil:'networkidle'});await page.waitForFunction(()=>window.fixtureReady);assert.equal(await layout.inputValue(),'tablet');await page.locator('#native-window').evaluate(node=>node.remove());
  // Existing drag rows are adapted; only the portrait is draggable, with native UUID data.
  await button('more').tap();await page.locator('.v-tablet-menu [data-tablet-action=library]').tap();await page.getByRole('tab',{name:'Personaggi',exact:true}).tap();await page.locator('#v-work-query').fill('Visible Hero');
  const entry=page.locator('.v-work-entry').filter({hasText:'Visible Hero'});const portrait=entry.locator('.v-work-picture');
  // The tablet MutationObserver moves dragging to the portrait on the next animation frame.
  await entry.locator('.v-work-picture[draggable="true"]').waitFor();
  assert.equal(await entry.evaluate(node=>node.draggable),false);assert.equal(await portrait.evaluate(node=>node.draggable),true);assert.equal(await entry.locator('img').evaluate(node=>node.draggable),false);
  assert.equal(await entry.evaluate(node=>getComputedStyle(node).touchAction),'pan-y');assert.equal(await portrait.evaluate(node=>getComputedStyle(node).touchAction),'none');
  const payload=await portrait.evaluate(node=>{const transfer=new DataTransfer();node.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:transfer}));const data=JSON.parse(transfer.getData('text/plain'));node.dispatchEvent(new DragEvent('dragend',{bubbles:true,dataTransfer:transfer}));return data;});assert.deepEqual(payload,{type:'Actor',uuid:'Actor.hero'});
  // Real browser touch scroll: a text-column swipe scrolls a long folder, not a document drag.
  await page.locator('#v-work-query').fill('Archived Hero');const content=page.locator('.v-work-content');await page.waitForFunction(()=>document.querySelector('.v-work-content').scrollHeight>document.querySelector('.v-work-content').clientHeight+200);
  const box=await content.boundingBox(),cdp=await context.newCDPSession(page);const x=box.x+box.width-70,start=box.y+box.height-30;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:start}]});for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:start-i*20}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForFunction(()=>document.querySelector('.v-work-content').scrollTop>0);
  await page.waitForFunction(()=>{const top=document.querySelector('.v-work-content').scrollTop;window.scrollSettled=top===window.lastScroll?(window.scrollSettled||0)+1:0;window.lastScroll=top;return window.scrollSettled>5;});await page.locator('#v-work-query').blur();
  for(const viewport of [{width:1366,height:1024},{width:768,height:1024},{width:390,height:844}]){
   await page.setViewportSize(viewport);await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await button('more').tap();await panel('more');await fit('.v-tablet-menu',viewport.width,viewport.height);await fit('.v-tablet-dock',viewport.width,viewport.height);await fit('.v-mode-switch',viewport.width,viewport.height);
   await page.screenshot({path:`artifacts/vesper-080-tablet-${viewport.width}.png`});await button('more').tap();
   await button('combat').tap();await fit('.v-workspace',viewport.width,viewport.height);const tabs=await page.locator('.v-work-tabs').evaluate(node=>({scroll:node.scrollWidth,client:node.clientWidth}));assert.ok(tabs.scroll<=tabs.client+1);await button('combat').tap();
  }
  await page.setViewportSize({width:768,height:1024});await settings();await fit('.v-settings',768,1024);await page.keyboard.press('Escape');
  // A keyboard-sized visual viewport reflows dock, settings and native windows.
  await page.evaluate(()=>{Object.defineProperty(window.visualViewport,'height',{configurable:true,get:()=>520});window.visualViewport.dispatchEvent(new Event('resize'));});await fit('.v-tablet-dock',768,520);await settings();await fit('.v-settings',768,520);await page.keyboard.press('Escape');
  await page.evaluate(()=>{delete window.visualViewport.height;window.visualViewport.dispatchEvent(new Event('resize'));});
  await page.evaluate(()=>game.settings.set('vesper-ui','enabled',false));assert.equal(await page.locator('#ui-left>#touch-vtt-controls').count(),1);assert.equal(await page.locator('.v-tablet-dock').count(),0);assert.equal(await page.evaluate(()=>document.body.classList.contains('vesper-tablet')),false);
  await page.evaluate(()=>game.settings.set('vesper-ui','enabled',true));assert.equal(await page.locator('.v-tablet-touch-host>#touch-vtt-controls').count(),1);assert.equal(await page.locator('.v-tablet-dock').count(),1);
  // Player controls remain permission filtered, with a working layout even without TouchVTT.
  await open('combat=1&levels=1&full-chat=1');assert.equal(await root.evaluate(node=>node.classList.contains('is-tablet')),true);
  await page.locator('.v-tablet-map').tap();assert.equal(await page.locator('.v-level-picker').isVisible(),false);assert.equal(await page.getByRole('button',{name:'Richiama tutti',exact:true}).isVisible(),false);
  await button('more').tap();assert.equal(await page.locator('.v-tablet-menu [data-tablet-action=pause]').isVisible(),false);await page.locator('.v-tablet-menu [data-tablet-action=tools]').tap();assert.equal(await page.locator('.v-tablet-template-tools').getByRole('button',{name:'Cono',exact:true}).count(),0);
  await button('combat').tap();assert.equal(await page.locator('button.v-initiative-value').count(),0);assert.ok(!(await page.locator('.v-workspace').innerText()).includes('SECRET_COMBATANT_NAME'));
  await button('chat').tap();await page.locator('[data-mode=tactical]').tap();await button('chat').tap();assert.ok(!(await chat.innerText()).includes('NATIVE_GM_SECRET'));
  await settings();assert.match(await page.locator('.v-touch-preferences').innerText(),/Gesti autonomi Vesper/);await page.keyboard.press('Escape');
  const desktop=await browser.newPage({viewport:{width:768,height:1024}});await desktop.goto(`${base}/tests/fixture.html`,{waitUntil:'networkidle'});await desktop.waitForFunction(()=>window.fixtureReady);assert.equal(await desktop.locator('#vesper-ui').evaluate(node=>node.classList.contains('is-tablet')),false,'Small screens with a mouse keep the existing desktop layout');await desktop.close();
  await page.goto(base,{waitUntil:'networkidle'});assert.equal(await page.locator('.is-tablet').count(),1);await button('lore').tap();await panel('workspace');await page.keyboard.press('Escape');await panel('');
  assert.deepEqual(errors,[]);
  console.log('PASS Tablet UI: four touch viewport sizes, compact/single drawers, native chat actions, journals, combat touch save/cancel, GM/player permissions, scene levels/activate/pull, settings and overrides, native tools/HUD listeners, portrait drag payload/text touch scroll, profile persistence/reversibility, oversized native windows and visual viewport. TouchVTT/Foundry APIs are doubles; real gestures still need tablet collaudo.');
 }catch(error){await failurePage?.screenshot({path:'artifacts/tablet-test-failure.png'});console.error('Tablet state:',await failurePage?.locator('#vesper-ui').getAttribute('data-tablet-panel'));throw error;}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
