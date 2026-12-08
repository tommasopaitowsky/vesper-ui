const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.VESPER_TEST_URL || 'http://127.0.0.1:3000';

// Observe real HTML drag events arriving through the HUD at native drop targets.
async function dropTargets(page) {
  await page.evaluate(() => {
    calls.documentDrops = [];
    for (const [id,style] of [
      ['fixture-native-canvas','position:fixed;inset:0'],
      ['fixture-native-inventory','position:fixed;left:380px;top:380px;width:220px;height:100px;background:#223;z-index:1']
    ]) {
      const target = document.createElement('div'); target.id = id; target.style.cssText = style;
      target.addEventListener('dragover',event => event.preventDefault());
      target.addEventListener('drop',event => {
        event.preventDefault();
        calls.documentDrops.push({target:id,payload:JSON.parse(event.dataTransfer.getData('text/plain')),effect:event.dataTransfer.effectAllowed});
      });
      document.body.prepend(target);
    }
  });
}
async function drag(page, source, target='fixture-native-canvas') {
  const before = await page.evaluate(() => calls.documentDrops.length);
  await source.dragTo(page.locator(`#${target}`), {targetPosition:target==='fixture-native-canvas'?{x:700,y:480}:{x:110,y:50}});
  await page.waitForFunction(count => calls.documentDrops.length === count + 1, before);
  assert.equal(await source.evaluate(node => Boolean(node.closest('.is-dragging'))), false);
  return page.evaluate(() => calls.documentDrops.at(-1));
}

(async () => {
  const browser = await chromium.launch({headless:true,...(process.env.VESPER_CHROMIUM?{executablePath:process.env.VESPER_CHROMIUM}:{}),args:['--no-sandbox']});
  const errors = [];
  try {
    const page = await browser.newPage({viewport:{width:1440,height:960}});
    page.on('pageerror',error => errors.push(error.message));
    await page.goto(`${base}/tests/fixture.html?gm=1&folders=1`, {waitUntil:'networkidle'});
    await page.waitForFunction(() => window.fixtureReady);
    await dropTargets(page);
    await page.evaluate(async () => {
      const hero = game.actors.get('hero');
      hero.prototypeToken = {texture:{src:'/vesper-ui/assets/portraits/nyx.svg'}};
      hero.toDragData = function(){return {type:'Actor',uuid:this.uuid,systemExtra:'preserved'};};
      const npc = {...hero,id:'unassigned',uuid:'Actor.unassigned',name:'Unassigned Creature',folder:null,prototypeToken:{texture:{src:'/vesper-ui/assets/portraits/dorian.svg'}}};
      npc.sheet = new hero.sheet.constructor(); npc.sheet.document = npc;
      game.actors.contents.push(npc);
      const owned={...npc,id:'owned',uuid:'Actor.owned',name:'Owned Character',ownership:{'offline-owner':3}};
      owned.sheet=new hero.sheet.constructor();owned.sheet.document=owned;game.actors.contents.push(owned);
      game.users.contents.push({id:'duplicate',name:'DUPLICATE_PLAYER_NAME',active:true,isGM:false,character:hero},{id:'offline-owner',name:'Offline Player',active:false,isGM:false,character:null});
      await Hooks.call('createActor',npc);
    });
    const roster = page.locator('.v-party-list');
    assert.match(await page.locator('.v-party > .v-section-title h2').innerText(),/Personaggi/i);
    assert.equal(await roster.locator('[data-actor-id]').count(),3,'Only player-assigned or player-owned characters are in Story');
    assert.equal(await roster.locator('[data-actor-id=unassigned]').count(),0,'GM-owned and unassigned NPCs are excluded from Story');
    assert.equal(await roster.locator('[data-actor-id=archive-1]').count(),0,'An accessible world Actor without player ownership is excluded');
    assert.equal(await roster.locator('[data-actor-id=hero]').count(),1,'One row per Actor, even with multiple assigned users');
    assert.ok(!(await roster.innerText()).match(/Player One|Masked Player|Game Master|DUPLICATE_PLAYER_NAME/));
    const storyHero = roster.locator('[data-actor-id=hero]');
    assert.match(await storyHero.locator('img').getAttribute('src'),/nyx\.svg$/,'Use the prototype token, rather than the actor portrait');
    assert.equal(await storyHero.locator('img').evaluate(image => image.draggable),false);
    let result = await drag(page,storyHero.locator('img'));
    assert.deepEqual(result,{target:'fixture-native-canvas',payload:{type:'Actor',uuid:'Actor.hero',systemExtra:'preserved'},effect:'all'});
    assert.equal(await page.evaluate(() => calls.sheets.length),0,'Dragging must not open the sheet');
    assert.equal(await page.locator('#vesper-ui').evaluate(node => node.classList.contains('is-tactical')),false);
    const npc = roster.locator('[data-actor-id=owned]');
    assert.equal((await drag(page,npc)).payload.uuid,'Actor.owned','Offline player-owned characters can be placed without a user.character assignment');
    await npc.click();assert.equal(await page.locator('.application[data-document-id=owned]').isVisible(),true);
    await page.getByRole('button',{name:'Chiudi scheda',exact:true}).click();
    await page.evaluate(async () => {
      const npc = game.actors.get('owned');npc.prototypeToken={texture:{src:'tokens/random/*.webp'}};await Hooks.call('updateActor',npc);
    });
    assert.match(await npc.locator('img').getAttribute('src'),/elara\.svg$/,'Wildcard token images fall back to the actor portrait');
    await page.evaluate(async () => {const npc=game.actors.get('owned');npc.name='Renamed Creature';await Hooks.call('updateActor',npc);});
    assert.match(await npc.innerText(),/Renamed Creature/);
    await page.evaluate(async () => {const npc=game.actors.get('owned');npc.ownership={};await Hooks.call('updateActor',npc);});
    assert.equal(await npc.count(),0,'Ownership changes update Story immediately');
    await page.evaluate(async () => {game.users.get('offline-owner').character=game.actors.get('owned');await Hooks.call('updateUser');});
    assert.equal(await npc.count(),1,'An offline user character assignment also updates Story');

    await page.locator('[data-mode=tactical]').click();
    await page.getByRole('tab',{name:'Personaggi',exact:true}).click();
    await page.locator('#v-work-query').fill('Visible Hero');
    const actorRow = page.locator('.v-work-entry[data-entry-id=hero]');
    assert.equal(await actorRow.isVisible(),true,'Search exposes actors inside nested folders');
    result = await drag(page,actorRow.locator('img'));
    assert.deepEqual(result.payload,{type:'Actor',uuid:'Actor.hero',systemExtra:'preserved'});
    assert.equal(await actorRow.evaluate(node => node.classList.contains('is-dragging')),false);
    await page.locator('#v-work-query').fill('Unassigned Creature');
    assert.equal((await drag(page,page.locator('.v-work-entry[data-entry-id=unassigned]'))).payload.uuid,'Actor.unassigned','The full Tactical directory still allows unassigned NPCs');
    await page.getByRole('tab',{name:'Oggetti',exact:true}).click();
    await page.locator('#v-work-query').fill('Accessible Item');
    result = await drag(page,page.locator('.v-work-entry[data-entry-id=item]'),'fixture-native-inventory');
    assert.equal(result.target,'fixture-native-inventory');assert.deepEqual(result.payload,{type:'Item',uuid:'Item.item'});
    await page.getByRole('tab',{name:'Diari',exact:true}).click();
    await page.locator('#v-work-query').fill('Accessible Journal');
    assert.deepEqual((await drag(page,page.locator('.v-work-entry[data-entry-id=note]'))).payload,{type:'JournalEntry',uuid:'JournalEntry.note'});
    await page.getByRole('tab',{name:'Compendi',exact:true}).click();
    await page.locator('#v-work-query').fill('Accessible Pack');
    const pack = page.locator('.v-work-entry[data-entry-id=public-pack]');
    assert.equal(await pack.evaluate(node => node.draggable),false,'The pack itself is navigation, not a document token');
    await pack.click();await page.locator('#v-work-query').fill('Indexed Hero');
    const indexed = page.locator('.v-work-entry[data-entry-id=entry]');
    result = await drag(page,indexed);
    assert.deepEqual(result.payload,{type:'Actor',uuid:'Compendium.public-pack.Actor.entry'});
    assert.equal(await page.evaluate(() => calls.packDocuments?.length || 0),0,'Dragstart uses the index synchronously, without loading or importing the Actor');
    const rejected = await indexed.evaluate(node => {
      game.packs.get('public-pack').visible=false;
      const transfer=new DataTransfer(),event=new DragEvent('dragstart',{bubbles:true,cancelable:true,dataTransfer:transfer});
      node.dispatchEvent(event);return {cancelled:event.defaultPrevented,text:transfer.getData('text/plain')};
    });
    assert.deepEqual(rejected,{cancelled:true,text:''},'Recheck access if pack permissions change after rendering');
    assert.match(await page.locator('.v-toast').innerText(),/accessibile/);
    await page.evaluate(() => {game.packs.get('public-pack').visible=true;});
    await indexed.click();assert.equal(await page.evaluate(() => calls.packDocuments.length),1,'A normal click still opens the native document');
    await page.getByRole('button',{name:'Chiudi scheda',exact:true}).click();
    assert.equal(await page.evaluate(() => calls.sceneActivate),undefined,'Dropping never activates a preview scene');

    const player = await browser.newPage({viewport:{width:1440,height:960}});
    player.on('pageerror',error => errors.push(error.message));
    await player.goto(`${base}/tests/fixture.html`,{waitUntil:'networkidle'});await player.waitForFunction(() => window.fixtureReady);
    await dropTargets(player);
    assert.equal(await player.locator('.v-party-list [data-actor-id=hidden]').count(),0,'Private Actors never appear in the Story roster');
    const playerHero = player.locator('.v-party-list [data-actor-id=hero]');
    assert.equal((await drag(player,playerHero)).payload.uuid,'Actor.hero');
    const denied = await playerHero.evaluate(node => {
      game.actors.get('hero').testUserPermission=()=>false;
      const transfer=new DataTransfer(),event=new DragEvent('dragstart',{bubbles:true,cancelable:true,dataTransfer:transfer});
      node.dispatchEvent(event);return {cancelled:event.defaultPrevented,text:transfer.getData('text/plain')};
    });
    assert.deepEqual(denied,{cancelled:true,text:''});
    await player.evaluate(() => Hooks.call('updateActor',game.actors.get('hero')));
    assert.equal(await player.locator('.v-party-list [data-actor-id]').count(),0);
    assert.match(await player.locator('.v-party-list').innerText(),/Nessun personaggio dei giocatori accessibile/);
    assert.deepEqual(errors,[]);
    console.log('PASS real HTML5 document dragging: Story limited to player-owned/assigned characters including offline owners, deduplicated accounts and live ownership changes; full Tactical NPC directory; native payloads, folders/search, Items, Journals, compendia, permissions, token icons and normal clicks. Drop targets use API test doubles.');
  } finally {await browser.close();}
})().catch(error => {console.error(error);process.exitCode=1;});
