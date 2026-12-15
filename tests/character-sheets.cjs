const assert = require('node:assert/strict');

(async () => {
  const {createCharacterSheet, installCharacterSheetRouting, characterSheetSupported, characterPortrait, quickHitPoints, registerCharacterSheets} = await import('../vesper-ui/scripts/character-sheets.mjs');
  assert(characterSheetSupported({id: 'dnd5e', version: '6.1.2'}));
  for (const id of ['CoC7','cyberpunk-red-core','pf2e']) assert(!characterSheetSupported({id,version:'6.1.2'}));
  assert(!characterSheetSupported({id:'dnd5e',version:'5.2.0'}));
  assert(!characterSheetSupported({id:'dnd5e',version:'7.0.0'}));

  const actor = {type:'character', limited:false, system:{attributes:{hp:{value:22,max:30,effectiveMax:25,temp:4},movement:{speeds:{walk:9,fly:12},units:'m'}},details:{race:{name:'Elfa'}}}};
  actor.img='worlds/test/portrait.webp';actor.prototypeToken={texture:{src:'worlds/test/token.webp'}};
  actor.flags={dnd5e:{showTokenPortrait:true}};
  assert.equal(characterPortrait(actor).src,actor.img);
  assert.equal(characterPortrait(actor).path,'img');
  assert.equal(characterPortrait(actor).token,false);
  assert.equal(characterPortrait({...actor,img:'portrait.webm'}).isVideo,true);
  assert.deepEqual(quickHitPoints(actor,'value','0'),{'system.attributes.hp.value':0});
  assert.deepEqual(quickHitPoints(actor,'value','25'),{'system.attributes.hp.value':25});
  assert.deepEqual(quickHitPoints(actor,'temp','50'),{'system.attributes.hp.temp':50});
  for (const invalid of ['', ' ', '-1', '26', '1.2', 'NaN', 'Infinity']) assert.throws(()=>quickHitPoints(actor,'value',invalid));
  assert.throws(()=>quickHitPoints(actor,'max','100'));
  assert.equal(actor.system.attributes.hp.value,22, 'Validation never changes prepared actor data');

  class Native {
    static PARTS=Object.fromEntries(['header','sidebar','details','inventory','features','spells','effects','biography','bastion','renown','specialTraits','abilityScores','warnings','tabs'].map(key=>[key,{template:`native/${key}.hbs`} ]));
    constructor(options){this.actor=options.document;this.options=options;this.isEditable=true;}
    async _preparePartContext(id,context){return {...context,nativePrepared:id};}
    async _preparePortrait(){throw new Error('Vesper must not use the token-preference resolver');}
  }
  const game={i18n:{localize:key=>key}};
  global.CONFIG={DND5E:{movementUnits:{m:{abbreviation:'m'}}}};
  const Vesper=createCharacterSheet(Native,{game,setStyle:()=>{}});
  const sheet=new Vesper({document:actor});
  assert(sheet instanceof Native);
  for(const key of Object.keys(Native.PARTS)){
    assert.equal(Vesper.PARTS[key].template,`modules/vesper-ui/templates/character/${key}.hbs`);
    assert(require('node:fs').existsSync(Vesper.PARTS[key].template.replace('modules/','')));
  }
  assert.equal(Object.keys(Vesper.PARTS).length,Object.keys(Native.PARTS).length);
  const context=await sheet._preparePartContext('header',{editable:false},{});
  assert.equal(context.nativePrepared,'header');
  assert.equal(context.vesper.maxHp,25);
  assert.equal(context.vesper.speed,12);
  assert.equal(context.vesper.portrait.src,'worlds/test/portrait.webp');
  assert.equal(context.vesper.units,'m');
  assert.equal(context.vesper.canEdit,true);
  sheet.isEditable=false;
  assert.equal((await sheet._preparePartContext('header',{},{})).vesper.canEdit,false);
  actor.limited=true;
  assert.equal((await sheet._preparePartContext('header',{},{})).vesper,undefined, 'Limited actors get native limited context');
  actor.limited=false;

  let world=false, style='vesper', closed=0, reopened=0;
  class OtherSheet {constructor(){this.rendered=true;}async close(){closed++;this.rendered=false;}render(){reopened++;this.rendered=true;}}
  class Actor {
    constructor(type='character'){this.type=type;this.limited=false;this.flags={core:{sheetClass:'other'}};}
    _getSheetClass(){return OtherSheet;}
    get sheet(){return this._sheet ??= new (this._getSheetClass())({document:this});}
  }
  const doc=new Actor(), tokenActor=new Actor();
  doc._sheet=new OtherSheet();
  const routing=installCharacterSheetRouting({Actor,Native,Vesper,enabled:()=>world,preference:()=>style,actors:()=>[doc]});
  assert.equal(doc._getSheetClass(),OtherSheet);
  assert.equal(tokenActor._getSheetClass(),OtherSheet);
  world=true;
  assert.equal(doc._getSheetClass(),Vesper);
  assert.equal(new Actor('npc')._getSheetClass(),OtherSheet);
  doc.limited=true;assert.equal(doc._getSheetClass(),OtherSheet);doc.limited=false;
  // Use native-like application lifecycle for routing checks.
  Vesper.prototype.render=function(){this.rendered=true;return this;};
  Vesper.prototype.close=async function(){this.rendered=false;return this;};
  await routing.refresh();
  assert(doc._sheet instanceof Vesper);assert.equal(closed,1);
  tokenActor.sheet.render();
  style='legacy';await routing.refresh();
  assert(doc._sheet instanceof OtherSheet);
  assert(tokenActor._sheet instanceof OtherSheet, 'Synthetic token actors switch too');
  assert.equal(doc.flags.core.sheetClass,'other', 'Routing does not rewrite shared sheet flags');
  assert.equal(installCharacterSheetRouting({Actor}),routing, 'Routing installation is idempotent');
  world=false;assert.equal(doc._getSheetClass(),OtherSheet);

  const registrations={};const once=[];
  registerCharacterSheets({game:{system:{id:'CoC7',version:'7'}},hooks:{once:(...args)=>once.push(args)},config:{},register:(key,value)=>registrations[key]=value});
  assert.equal(registrations.characterSheetsEnabled.default,false);
  assert.equal(registrations.characterSheetsEnabled.scope,'world');
  assert.equal(registrations.characterSheetsEnabled.config,false);
  assert.equal(registrations.characterSheetStyle.scope,'client');
  assert.equal(once.length,0,'Other systems do not install routing');
  const hooks={}, client={characterSheetStyle:'vesper'}, worldSettings={characterSheetsEnabled:true};
  const user=style=>({id:Math.random().toString(),flags:{style},getFlag(){return this.flags.style;},async setFlag(scope,key,value){this.flags.style=value;}});
  const firstUser=user('legacy'),secondUser=user('vesper');
  const session={system:{id:'dnd5e',version:'6.1.2'},user:firstUser,actors:{contents:[]},i18n:{localize:key=>key},settings:{
    get(scope,key){return key in worldSettings?worldSettings[key]:client[key];},
    async set(scope,key,value){client[key]=value;await registrations[key].onChange?.(value);}
  }};
  class SessionActor{constructor(){this.type='character';this.limited=false;} _getSheetClass(){return Native;}}
  global.dnd5e={applications:{actor:{CharacterActorSheet:Native}}};
  registerCharacterSheets({game:session,hooks:{once:(key,fn)=>hooks[key]=fn,on:()=>{}},config:{Actor:{documentClass:SessionActor}},register:(key,value)=>registrations[key]=value});
  await hooks.ready();
  const sessionActor=new SessionActor();
  assert.equal(sessionActor._getSheetClass(),Native,'User flag selects Legacy even when client defaults to Vesper');
  assert.equal(client.characterSheetStyle,'legacy','Settings UI synchronizes with the user preference');
  session.user=secondUser;
  assert.notEqual(sessionActor._getSheetClass(),Native,'A second player independently selects Vesper');
  await registrations.characterSheetStyle.onChange('vesper');
  assert.equal(firstUser.flags.style,'legacy');assert.equal(secondUser.flags.style,'vesper');
  assert.equal(worldSettings.characterSheetsEnabled,true,'Personal choice does not modify the world toggle');
  let wrapper;
  class WrappedActor{constructor(){this.type='character';} _getSheetClass(){return OtherSheet;}}
  global.CONFIG.Actor={documentClass:WrappedActor};
  global.libWrapper={register(scope,target,fn,type){assert.equal(type,'WRAPPER');wrapper=fn;}};
  const original=WrappedActor.prototype._getSheetClass;
  installCharacterSheetRouting({Actor:WrappedActor,Native,Vesper,enabled:()=>true,preference:()=> 'vesper'});
  assert.equal(WrappedActor.prototype._getSheetClass,original,'Existing libWrapper method ownership is retained');
  assert.equal(wrapper.call(new WrappedActor(),()=>OtherSheet),Vesper);
  delete global.libWrapper;delete global.dnd5e;
  delete global.CONFIG;
  console.log('PASS native character sheets: system detection, Vesper-owned layouts and forced actor portrait, owner/limited context, HP validation, world opt-in, per-user routing, cached and synthetic actors, unchanged core flags.');
})().catch(error=>{console.error(error);process.exitCode=1;});
