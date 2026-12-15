const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {render,reference}=require('./character-sheets-fixture.cjs');
const root=path.resolve(__dirname,'..');
const base=process.env.VESPER_TEST_URL||'http://127.0.0.1:3000';
const nativeCSS=process.env.VESPER_DND5E_CSS;

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.VESPER_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
  try {
    const page=await browser.newPage({viewport:{width:1280,height:1040}});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/native-character-fixture',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="it"><body></body></html>'}));
    await page.goto(`${base}/native-character-fixture`);
    await page.addStyleTag({content:`@font-face{font-family:'Vesper Sans';src:url('/vesper-ui/assets/fonts/Manrope-400.ttf')}@font-face{font-family:'Vesper Serif';src:url('/vesper-ui/assets/fonts/CormorantGaramond-400.ttf')}*{box-sizing:border-box}body{margin:0;background:#071310}input,button{font:inherit}`});
    if(nativeCSS) await page.addStyleTag({content:fs.readFileSync(nativeCSS,'utf8').replace(/url\([^)]*\)/g,'none')});
    await page.addStyleTag({path:path.join(root,'vesper-ui/styles/character.css')});
    await page.evaluate(html=>document.body.innerHTML=html,render());
    await page.evaluate(async()=>{
      const {createCharacterSheet}=await import('/vesper-ui/scripts/character-sheets.mjs');
      class Native {
        static PARTS={header:{},tabs:{},abilityScores:{}};
        constructor(options){this.actor=options.document;this.options=options;this.isEditable=true;this.element=document.querySelector('form');}
        async _onRender(){}
      }
      const updates=[];
      globalThis.Actor=class Actor{};globalThis.Item=class Item{};
      const actor=Object.assign(new Actor(),{isOwner:true,system:{attributes:{hp:{value:36,max:44,temp:3}}},update:async data=>{
        updates.push(data);for(const [key,value]of Object.entries(data))actor.system.attributes.hp[key.split('.').at(-1)]=value;
      }});
      const calls=[];window.inventoryCalls=calls;
      actor.items=new Map(['bow','bless'].map(id=>[id,{id,system:{equipped:true,activities:new Map([['attack',{use:async()=>calls.push(['activity',id])}]])},use:async()=>calls.push(['use',id]),update:async changes=>calls.push(['update',id,changes])}]));
      window.ContextMenu5e=class{static triggerEvent(){}constructor(){}};
      window.foundry={applications:{elements:{},instances:new Map()}};
      const Sheet=createCharacterSheet(Native,{game:{},setStyle:()=>{},notify:message=>window.lastWarning=message});
      window.nativeSheet=new Sheet({document:actor});window.actorUpdates=updates;window.nativeSheet.document=actor;window.nativeSheet.inventorySource=actor;foundry.applications.instances.set('vesper-native-fixture',window.nativeSheet);
      actor.type='character';for(const [id,item]of actor.items)item.name=id==='bow'?'Arco lungo':'Benedizione';
      window.nativeSheet.options.elements={inventory:'dnd5e-inventory',effects:'dnd5e-effects'};
      window.nativeSheet._filters={};
      window.nativeSheet._filterChildren=collection=>collection==='effects'?[{id:'aura',name:'Aura protettiva'}]:[...actor.items.values()];
      window.nativeSheet._sortChildren=window.nativeSheet._filterChildren;
      window.game={user:{getFlag:()=>({})},i18n:{lang:'it'}};
      window.FilterMenu=class{};window._loc=key=>key;
      foundry.utils={debounce:fn=>fn,isEmpty:obj=>!Object.keys(obj).length};
      await window.nativeSheet._onRender({},{});
    });
    if(reference){
      const source=fs.readFileSync(path.join(reference,'module/applications/components/inventory.mjs'),'utf8').replace(/^import .*;\n/gm,'').replace('export default class InventoryElement','globalThis.TestInventoryElement=class InventoryElement');
      await page.addScriptTag({content:source});
      await page.evaluate(()=>customElements.define('dnd5e-inventory',TestInventoryElement));
      const controls=fs.readFileSync(path.join(reference,'module/applications/components/item-list-controls.mjs'),'utf8').replace(/^import .*;\n/gm,'').replace('export default class ItemListControlsElement','globalThis.TestItemListControls=class ItemListControlsElement');
      await page.addScriptTag({content:controls});
      await page.evaluate(()=>customElements.define('item-list-controls',TestItemListControls));
      const baseActor=fs.readFileSync(path.join(reference,'module/applications/actor/api/base-actor-sheet.mjs'),'utf8');
      const start=baseActor.indexOf('_renderSpellbook(context, options) {');
      const end=baseActor.indexOf('\n  }',start)+4;
      await page.evaluate(source=>{
        const method=new Function(`return {${source}}`)()._renderSpellbook;
        method.call(window.nativeSheet,{editable:false,spellbook:{first:{usesSlots:true,slot:'spell1',dataset:{level:1,method:'prepared'},pips:[1,2,3].map(n=>({classes:'pip'+(n<3?' filled':''),n,filled:n<3,label:`Slot ${n}`}))}}},{});
      },baseActor.slice(start,end));
    }
    await page.evaluate(()=>document.querySelector('form').addEventListener('click',event=>{
      const tab=event.target.closest('[data-action=tab]')?.dataset.tab;if(!tab)return;
      const root=document.querySelector('form');root.className=root.className.replace(/tab-\w+/g,'');root.classList.add('tab-'+tab);
      root.querySelectorAll('.tab-body>.tab').forEach(node=>node.classList.toggle('active',node.dataset.tab===tab));
    }));
    assert.equal(await page.locator('filigree-box,.card,.meter,.lozenge,.death-tray').count(),0,'No legacy visual containers remain');
    assert.equal(await page.locator('.vsp-hero-art').getAttribute('src'),'/vesper-ui/assets/portraits/elara.svg');
    const hp=page.locator('[data-vesper-hp="value"]');
    await hp.fill('19');await hp.press('Enter');
    assert.deepEqual(await page.evaluate(()=>window.actorUpdates),[{'system.attributes.hp.value':19}]);
    assert.equal(await hp.isEnabled(),true);
    await hp.fill('99');await hp.press('Enter');
    assert.equal(await hp.inputValue(),'19');
    assert.equal(await page.evaluate(()=>window.actorUpdates.length),1);
    await hp.fill('2');await hp.press('Escape');
    assert.equal(await hp.inputValue(),'19');
    await page.locator('[data-vesper-hp="temp"]').fill('8');
    await page.locator('[data-vesper-hp="temp"]').press('Enter');
    assert.deepEqual(await page.evaluate(()=>window.actorUpdates.at(-1)),{'system.attributes.hp.temp':8});
    assert.equal(await page.locator('.vsp-initiative strong').textContent(),'+7','Use prepared total, not just Dexterity');
    assert.equal(await page.locator('.vsp-initiative').getAttribute('data-action'),'roll');
    assert.equal(await page.locator('.vsp-inspiration').getAttribute('data-action'),'toggleInspiration');
    assert.equal(await page.locator('.vsp-header [name="system.attributes.hp.value"]').count(),0,'Quick HP cannot be submitted again by native forms');
    await page.locator('.vsp-tabs [data-tab=spells]').click();
    await page.locator('[data-application-part=spells] .vsp-item-name').click();
    if(reference){
      await page.waitForFunction(()=>window.inventoryCalls.some(call=>call[0]==='use'&&call[1]==='bless'));
      assert.equal(await page.locator('[data-application-part=spells] .vsp-item-facts [data-column-id=target]').innerText(),'3 creature');
      assert.equal(await page.locator('[data-application-part=spells] .items-section>.pips button').count(),3);
      assert.equal(await page.locator('[data-application-part=spells] .items-section>.pips').getAttribute('data-prop'),'system.spells.spell1.value');
      const search=page.locator('[data-application-part=spells] item-list-controls input');
      await search.fill('Non esiste');
      assert.equal(await page.locator('[data-application-part=spells] .item[data-item-id=bless]').isHidden(),true);
      await search.fill('Benedizione');
      assert.equal(await page.locator('[data-application-part=spells] .item[data-item-id=bless]').isVisible(),true);
    }
    assert.equal(await page.locator('[data-application-part=spells] .vsp-spellcasting dd').first().textContent(),'+3');
    await page.locator('.vsp-tabs [data-tab=inventory]').click();
    if(reference){
      await page.locator('[data-application-part=inventory] [data-action=activity-use]').click();
      await page.waitForFunction(()=>window.inventoryCalls.some(call=>call[0]==='activity'&&call[1]==='bow'));
      await page.locator('[data-application-part=inventory] [data-action=equip]').click();
      await page.waitForFunction(()=>window.inventoryCalls.some(call=>call[0]==='update'&&call[1]==='bow'));
    }
    await page.locator('.vsp-tabs [data-tab=details]').click();
    for (const [label,width,height]of[['desktop',1280,1040],['tablet',768,1024],['phone',390,844],['landscape',1024,600]]) {
      await page.setViewportSize({width,height});
      await page.screenshot({path:`artifacts/character-native-${label}.png`,fullPage:true});
      const sizes=await page.evaluate(()=>{
        const app=document.querySelector('form'),body=document.querySelector('.sheet-body');
        return {screen:innerWidth,scroll:document.documentElement.scrollWidth,bodyHeight:body.clientHeight,bodyWidth:body.clientWidth,bodyScroll:body.scrollWidth,width:app.clientWidth};
      });
      assert(sizes.scroll<=sizes.screen,`${label}: document overflow ${JSON.stringify(sizes)}`);
      assert(sizes.bodyHeight>70,`${label}: usable body height ${JSON.stringify({...sizes,parts:await page.locator('.window-content').evaluate(node=>[...node.children].map(c=>({class:c.className,height:c.getBoundingClientRect().height,scroll:c.scrollHeight})))})}`);
      assert(sizes.bodyScroll<=sizes.bodyWidth+1,`${label}: body overflow ${JSON.stringify(sizes)}`);
      const bonus=await page.locator('.vsp-initiative').boundingBox();
      const tabs=await page.locator('.vsp-tabs').boundingBox();
      assert(bonus.y+bonus.height<tabs.y,`${label}: initiative above tabs`);
      await page.screenshot({path:`artifacts/character-native-${label}.png`,fullPage:true});
      for(const tab of ['inventory','features','spells','effects','biography','specialTraits','bastion','renown']){
        await page.locator(`.vsp-tabs [data-tab=${tab}]`).click();
        const box=await page.locator('.sheet-body').evaluate(node=>({client:node.clientWidth,scroll:node.scrollWidth}));
        assert(box.scroll<=box.client+1,`${label} ${tab}: overflow ${JSON.stringify(box)}`);
        assert.equal(await page.locator('filigree-box,.card,.meter,.lozenge,.death-tray').count(),0,`${tab}: no legacy containers`);
        if(['spells','features','effects'].includes(tab))await page.screenshot({path:`artifacts/character-native-${label}-${tab}.png`,fullPage:true});
      }
      await page.locator('.vsp-tabs [data-tab=details]').click();
    }
    await page.evaluate(html=>document.body.innerHTML=html,render(true));
    await page.setViewportSize({width:1280,height:1040});
    assert.equal(await page.locator('[name="name"]').isEditable(),true);
    assert.equal(await page.locator('[data-action="changeMode"]').count(),1);
    await page.screenshot({path:'artifacts/character-native-edit.png',fullPage:true});
    await page.evaluate(()=>{window.nativeSheet.actor.isOwner=false;window.nativeSheet.isEditable=false;});
    await page.evaluate(html=>document.body.innerHTML=html,render(false,false));
    assert.equal(await page.locator('[data-vesper-hp="value"]').isEditable(),false);
    assert.equal(await page.locator('.vsp-inspiration').isDisabled(),true);
    assert.equal(await page.locator('[data-action="changeMode"]').count(),0);
    assert.deepEqual(errors,[]);
    console.log(`PASS character sheet UI: all Vesper templates, portrait selection, native item/activity/equip handlers, prepared initiative, HP updates, readonly fields and every tab at 4 layouts${reference?' with D&D 6.1.2 templates':''}${nativeCSS?' and installed native CSS':''}.`);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
