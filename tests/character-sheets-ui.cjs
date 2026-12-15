const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Handlebars = require('handlebars');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const base = process.env.VESPER_TEST_URL || 'http://127.0.0.1:3000';
const reference = process.env.VESPER_DND5E_REFERENCE;
const nativeCSS = process.env.VESPER_DND5E_CSS;

const labels = {
  'DND5E.Inspiration':'Ispirazione', 'DND5E.Initiative':'Iniziativa', 'DND5E.HitPoints':'Punti ferita',
  'DND5E.HitPointsTempShort':'PF temporanei', 'DND5E.Speed':'Velocità', 'DND5E.Proficiency':'Competenza',
  'DND5E.ArmorClass':'Classe armatura', 'DND5E.SheetModeEdit':'Modifica', 'DND5E.Skills':'Abilità',
  'DND5E.ClassSaves':'Tiri salvezza', 'VESPER.CharacterAutoSave':'Le modifiche sono salvate automaticamente nel mondo.'
};
Handlebars.registerHelper('localize',(key,options)=>key==='DND5E.LevelNumber'?`Livello ${options.hash.level}`:labels[key]||key);
Handlebars.registerHelper('not',value=>!value);
Handlebars.registerHelper('and',(...values)=>values.slice(0,-1).every(Boolean));
Handlebars.registerHelper('or',(...values)=>values.slice(0,-1).some(Boolean));
Handlebars.registerHelper('concat',(...values)=>values.slice(0,-1).join(''));
Handlebars.registerHelper('ifThen',(condition,yes,no)=>condition?yes:no);
Handlebars.registerHelper('disabled',value=>value?'disabled':'');
Handlebars.registerHelper('dnd5e-formatModifier',value=>Number(value)>=0?`+${Number(value)}`:String(value));
Handlebars.registerHelper('checked',value=>value?'checked':'');
Handlebars.registerHelper('selectOptions',(choices,options)=>new Handlebars.SafeString(Object.entries(choices||{}).map(([key,value])=>`<option value="${Handlebars.escapeExpression(key)}" ${key===options.hash.selected?'selected':''}>${Handlebars.escapeExpression(value[options.hash.labelAttr]||value)}</option>`).join('')));
Handlebars.registerPartial('dnd5e.actor-trait-pills','');

function render(editable=false,owner=true) {
  const context={
    actor:{name:'Elara Moonwhisper',_source:{name:'Elara Moonwhisper'},isOwner:owner},editable,
    system:{attributes:{inspiration:true,init:{total:7},hp:{value:36,max:44,temp:3},ac:{value:16},prof:3},details:{level:5}},
    labels:{class:'Ranger 5'},vesper:{canEdit:owner,portrait:{src:'/vesper-ui/assets/portraits/elara.svg',action:'editImage',path:'img'},species:'Elfa',maxHp:44,hpPercent:82,speed:9,units:'m',editLabel:'Modifica'},
    CONFIG:{restTypes:{short:{label:'Riposo breve',icon:'fas fa-sun'},long:{label:'Riposo lungo',icon:'fas fa-moon'}},abilities:{}},
    showRests:owner,rollableClass:owner?'rollable':'',
    tabs:Object.fromEntries([['details','Personaggio'],['inventory','Equipaggiamento'],['spells','Incantesimi'],['features','Capacità'],['biography','Storia']].map(([id,label])=>[id,{id,label,cssClass:id==='details'?'active':'',active:id==='details'}])),
    abilityRows:{top:[],bottom:[['str','FOR',12,1],['dex','DES',18,4],['con','COS',14,2],['int','INT',10,0],['wis','SAG',16,3],['cha','CAR',10,0]].map(([key,abbr,value,mod])=>({key,abbr,value,mod,label:abbr,source:{value}}))},
    skills:[['prc','Percezione','SAG',6],['ste','Furtività','DES',7],['sur','Sopravvivenza','SAG',6]].map(([key,label,abbreviation,total])=>({key,label,abbreviation,total,prof:{multiplier:1},source:{value:1},passive:10+total})),
    saves:{dex:{key:'dex',abbr:'DES',label:'Destrezza',source:{proficient:1},proficient:1,save:{value:7}}},
    tools:[],tab:{id:'details',group:'primary',cssClass:'active'},source:{traits:{size:'med'}},traits:{}
  };
  const compile=file=>Handlebars.compile(fs.readFileSync(file,'utf8'))(context);
  const header=compile(path.join(root,'vesper-ui/templates/character/header.hbs'));
  const tabs=compile(path.join(root,'vesper-ui/templates/character/tabs.hbs'));
  const abilities=reference?compile(path.join(reference,'templates/actors/character-ability-scores.hbs')):
    `<section class="ability-scores"><div class="rows"><div class="bottom">${context.abilityRows.bottom.map(a=>`<div class="ability-score"><a class="label">${a.abbr}</a><div class="mod">+${a.mod}</div><div class="score">${a.value}</div></div>`).join('')}</div></div></section>`;
  const details=reference?compile(path.join(reference,'templates/actors/tabs/character-details.hbs')):
    '<section class="tab active"><div><filigree-box><h3>Abilità</h3><ul><li>Percezione +6</li><li>Furtività +7</li></ul></filigree-box></div><div><h3>Tiri salvezza</h3></div></section>';
  return `<form class="application dnd5e2 sheet actor character vertical-tabs vesper-character-sheet tab-details ${editable?'editable':'interactable'} ${owner?'':'locked'} theme-dark" style="width:920px;height:930px;position:relative;margin:12px auto;display:flex;flex-direction:column">
    <header class="window-header" style="height:32px;flex-shrink:0"><h1 class="window-title">Elara</h1></header>
    <section class="window-content" style="flex:1">${header}${tabs}
    <div class="sheet-body">${abilities}<div class="main-content"><aside class="sidebar"><div class="card"><h3>Risorse</h3><p>Dadi vita 4 / 5</p></div><section class="favorites"><h3>Azioni</h3><p>Arco lungo · +7 · 1d8+4</p></section></aside><div class="tab-body">${details}</div></div></div></section>
  </form>`;
}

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
        constructor(options){this.actor=options.document;this.isEditable=true;this.element=document.querySelector('form');}
        async _onRender(){}
      }
      const updates=[];
      const actor={system:{attributes:{hp:{value:36,max:44,temp:3}}},update:async data=>{
        updates.push(data);for(const [key,value]of Object.entries(data))actor.system.attributes.hp[key.split('.').at(-1)]=value;
      }};
      const Sheet=createCharacterSheet(Native,{game:{},setStyle:()=>{},notify:message=>window.lastWarning=message});
      window.nativeSheet=new Sheet({document:actor});window.actorUpdates=updates;
      await window.nativeSheet._onRender({},{});
    });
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
    }
    await page.evaluate(html=>document.body.innerHTML=html,render(true));
    await page.setViewportSize({width:1280,height:1040});
    assert.equal(await page.locator('[name="name"]').isEditable(),true);
    assert.equal(await page.locator('[data-action="changeMode"]').count(),1);
    await page.screenshot({path:'artifacts/character-native-edit.png',fullPage:true});
    await page.evaluate(html=>document.body.innerHTML=html,render(false,false));
    assert.equal(await page.locator('[data-vesper-hp="value"]').isEditable(),false);
    assert.equal(await page.locator('.vsp-inspiration').isDisabled(),true);
    assert.equal(await page.locator('[data-action="changeMode"]').count(),0);
    assert.deepEqual(errors,[]);
    console.log(`PASS character sheet UI: native header templates, prepared initiative, actual HP update handlers, readonly fields and 4 layouts${reference?' with D&D 6.1.2 templates':''}${nativeCSS?' and installed native CSS':''}.`);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
