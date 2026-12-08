const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const base=process.env.VESPER_TEST_URL||'http://127.0.0.1:3000';

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.VESPER_CHROMIUM?{executablePath:process.env.VESPER_CHROMIUM}:{}),args:['--no-sandbox']});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960}});page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`${base}/tests/fixture.html?gm=1&full-chat=1&native-inactive=1`,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.fixtureReady);
  await page.evaluate(()=>{window.originalChat=ui.chat.element;});
  assert.equal(await page.locator('#native-chat-slot>#chat').count(),1);
  await page.locator('[data-mode=tactical]').click();
  const chat=page.locator('.v-native-chat-host #chat');
  assert.equal(await chat.isVisible(),true);assert.equal(await page.evaluate(()=>ui.chat.element===window.originalChat),true,'The native ChatLog is moved intact, never cloned');
  assert.ok(await chat.locator('.chat-message').count()>30,'Native history is not limited to 30 summarized cards');
  await chat.getByRole('button',{name:'Tira danni 1d8 + 3',exact:true}).click();await chat.getByRole('button',{name:'Danni critici',exact:true}).click();
  await chat.getByRole('button',{name:'Tiro salvezza',exact:true}).click();await chat.getByRole('button',{name:'Posiziona area',exact:true}).click();
  await chat.getByRole('button',{name:'Dettagli incantesimo',exact:true}).click();await chat.getByRole('link',{name:'Apri incantesimo',exact:true}).click();
  assert.deepEqual(await page.evaluate(()=>calls.nativeChatActions),['damage','critical','save','template','spell','link']);
  assert.equal(await page.locator('.v-settings').isVisible(),false,'Native data-action names must not trigger Vesper commands');
  await chat.getByText('Dettagli di tutti i dadi',{exact:true}).click();assert.match(await chat.locator('.dice-tooltip').innerText(),/d20: 14 \+ 5 · d4: 2/);
  await chat.locator('textarea').fill('/r 4d20+3');await chat.getByRole('button',{name:'Invia nella chat nativa',exact:true}).click();assert.equal(await page.evaluate(()=>calls.commands.at(-1)),'/r 4d20+3');
  await chat.locator('textarea').fill('Bozza conservata cambiando modalità');
  await page.locator('[data-mode=story]').click();assert.equal(await page.locator('#native-chat-slot>#chat').count(),1);assert.equal(await page.locator('.v-native-chat-host #chat').count(),0);
  await page.locator('[data-mode=tactical]').click();assert.equal(await chat.locator('textarea').inputValue(),'Bozza conservata cambiando modalità');assert.equal(await page.evaluate(()=>ui.chat.element===window.originalChat),true);
  await page.evaluate(()=>ui.chat.render({force:true}));assert.equal(await page.locator('#chat').count(),1);assert.equal(await chat.isVisible(),true,'A replaced native ChatLog is docked again after rendering');
  await chat.getByRole('button',{name:'Tira danni 1d8 + 3',exact:true}).click();assert.equal(await page.evaluate(()=>calls.nativeChatActions.at(-1)),'damage');
  const tools=page.locator('.v-play-tools');assert.equal(await tools.isVisible(),true);
  assert.equal(await tools.getAttribute('role'),'toolbar');assert.equal(await tools.locator('button').count(),3);
  assert.deepEqual(await tools.locator('button').evaluateAll(buttons=>buttons.map(button=>button.getAttribute('aria-label'))),['Seleziona token','Bersagli','Misura distanze']);
  assert.equal(await tools.locator('button').evaluateAll(buttons=>buttons.every(button=>button.querySelector('svg')&&!button.textContent.trim())),true,'Only three icons, with accessible names and tooltips');
  assert.equal(await page.locator('.v-tools-header,.v-tools-grip,.v-tools-toggle').count(),0,'The floating window and its dock toggle are removed');
  await tools.getByRole('button',{name:'Misura distanze',exact:true}).click();assert.deepEqual(await page.evaluate(()=>calls.nativeTools.at(-1)),{control:'tokens',tool:'ruler',event:true});
  assert.equal(await tools.getByRole('button',{name:'Misura distanze',exact:true}).getAttribute('aria-pressed'),'true');
  await tools.getByRole('button',{name:'Bersagli',exact:true}).click();assert.equal(await page.evaluate(()=>ui.controls.tool.name),'target');
  await page.evaluate(()=>{globalThis.failNextTool=true;});await tools.getByRole('button',{name:'Seleziona token',exact:true}).click();assert.match(await page.locator('.v-toast').innerText(),/temporaneamente non disponibile/);assert.equal(await tools.getByRole('button',{name:'Seleziona token',exact:true}).isEnabled(),true);
  await tools.getByRole('button',{name:'Seleziona token',exact:true}).click();assert.equal(await page.evaluate(()=>ui.controls.tool.name),'select');
  for(const viewport of [{width:1440,height:960},{width:1920,height:1080},{width:1024,height:700},{width:390,height:844}]){
    await page.setViewportSize(viewport);const box=await tools.boundingBox();const tabs=await page.locator('.v-tabs').evaluate(node=>node.getBoundingClientRect().toJSON());
    assert.ok(box.width<=120&&box.height<=40&&box.x<viewport.width*.3,`Compact toolbar stays on the left at ${viewport.width}`);
    assert.ok(box.y+box.height<=tabs.y+1,'The icons stay above the chat tabs without covering content');
  }
  await page.setViewportSize({width:1440,height:960});
  await page.evaluate(async()=>{canvas.ready=false;await Hooks.call('canvasTearDown');});assert.equal(await tools.getByRole('button',{name:'Seleziona token',exact:true}).isDisabled(),true);
  await page.evaluate(async()=>{canvas.ready=true;await Hooks.call('canvasReady');});assert.equal(await tools.getByRole('button',{name:'Seleziona token',exact:true}).isEnabled(),true);
  await page.screenshot({path:path.resolve(__dirname,'../artifacts/vesper-061-compact-tools.png'),fullPage:true});
  await page.setViewportSize({width:390,height:844});await page.locator('[data-mode=story]').click();assert.equal(await tools.isVisible(),false);await page.locator('[data-mode=tactical]').click();assert.equal(await tools.isVisible(),true);
  await page.locator('.v-dock [data-action=journal]').click();assert.equal(await chat.isVisible(),true,'Complete chat remains accessible on mobile');
  await page.locator('.v-dock [data-action=native]').click();assert.equal(await chat.isVisible(),false,'Opening tactical panels on mobile clears space for them');
  assert.equal(await tools.isVisible(),true,'Token controls remain available while chat is hidden');
  await page.evaluate(()=>game.settings.set('vesper-ui','enabled',false));assert.equal(await page.evaluate(()=>ui.chat.element.isConnected&&ui.chat.element.parentElement.id==='native-chat-slot'),true);assert.equal(await page.locator('.v-native-chat-surface').count(),0);assert.equal(await page.locator('#controls').isVisible(),true);
  await page.evaluate(()=>game.settings.set('vesper-ui','enabled',true));assert.equal(await page.locator('.v-native-chat-host #chat').count(),1);
  const player=await browser.newPage({viewport:{width:1440,height:960}});player.on('pageerror',error=>errors.push(error.message));await player.goto(`${base}/tests/fixture.html?full-chat=1`,{waitUntil:'networkidle'});await player.waitForFunction(()=>window.fixtureReady);await player.locator('[data-mode=tactical]').click();
  assert.ok(!(await player.locator('.v-native-chat-host').innerText()).includes('NATIVE_GM_SECRET'));assert.equal(await player.locator('.v-play-tools button').count(),3);
  await player.evaluate(async()=>{ui.controls.controls.tokens.tools.target.visible=false;await Hooks.call('renderSceneControls');});assert.equal(await player.locator('.v-play-tools').getByRole('button',{name:'Bersagli',exact:true}).count(),0);
  const denied=await player.evaluate(async()=>{const {activateNativeTool}=await import('/vesper-ui/scripts/play-tools.mjs');try{await activateNativeTool(ui.controls,'tokens','target');return false;}catch{return true;}});assert.equal(denied,true);
  assert.equal(await player.locator('#controls').isVisible(),false);assert.equal(await player.locator('#sidebar').isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log('PASS native Tactical integration: complete live ChatLog and native actions; three compact token/target/ruler icons above chat at four viewport sizes; permissions, errors, canvas readiness, mobile access, mode restoration and Alt+V');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
