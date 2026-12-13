const assert = require('node:assert/strict');

(async () => {
  const {registerCharacterUnits, prepareInherited, prepareDistanceScales, normalizeCharacter} =
    await import('../vesper-ui/scripts/character-units.mjs');
  const convertLength = (n,from,{to,legacy}) => {
    assert.equal(legacy,false);
    return {unit:to,value:from==='m'?n/.3:n*.3};
  };
  let target='m', enabled=true, setting;
  class Character {
    prepareEmbeddedData(){return 1;}
    prepareDerivedData(){return 2;}
  }
  class Actor {}
  // Same shape as the DAE/libWrapper accessor in the actual game.
  const effects = phase => phase;
  Object.defineProperty(Actor.prototype,'applyActiveEffects',{
    get:()=>effects, set:()=>assert.fail('Vesper must not replace the DAE chain'), configurable:false
  });
  const config={Actor:{documentClass:Actor,dataModels:{character:Character}}};
  const game={system:{id:'dnd5e'},settings:{get:()=>enabled},dnd5e:{utils:{convertLength,defaultUnits:()=>target}}};
  const deps={game,config,register:(key,value)=>{assert.equal(key,'characterUnits');setting=value;}};
  registerCharacterUnits({...deps,game:{system:{id:'pf2e'}}});
  assert.equal(setting,undefined);
  registerCharacterUnits(deps);
  assert.equal(setting.default,true);
  assert.equal(setting.scope,'world');
  const installed=Character.prototype.prepareDerivedData;
  registerCharacterUnits(deps);
  assert.equal(Character.prototype.prepareDerivedData,installed);
  assert.equal(Actor.prototype.applyActiveEffects,effects);
  const phb='Compendium.dnd-players-handbook.origins.Item.phbspAasimar0000';
  function build({type='character',source=phb,walk=30,darkvision=60,units=null,manual=null}={}){
    const actor=new Actor(), system=new Character();
    actor.type=type;
    system.parent=actor;actor.system=system;
    system._source={attributes:{movement:{units,speeds:{walk:manual}},senses:{units,ranges:{darkvision:null}}}};
    system.details={race:{type:'race',_stats:{compendiumSource:source},system:{
      movement:{units:null,speeds:{walk:String(walk)}},senses:{units:null,ranges:{darkvision}}}}};
    system.attributes={
      movement:{units:units??target,speeds:{walk:manual??String(walk),swim:0},fromSpecies:manual?undefined:{walk:String(walk)}},
      senses:{units:units??target,ranges:{darkvision,blindsight:0}}};
    return actor;
  }
  function finish(actor){
    const {movement:m,senses:s}=actor.system.attributes;
    m.speed=m.max=m.speeds.walk=Number(m.speeds.walk);
    assert.equal(actor.system.prepareDerivedData(),2);
    assert.equal(actor.applyActiveEffects('final'),'final');
    const before=JSON.stringify(actor.system.attributes);
    actor.system.prepareDerivedData();
    assert.equal(JSON.stringify(actor.system.attributes),before);
    return [m.speeds.walk,m.speed,m.max,m.units,s.ranges.darkvision,s.units];
  }
  for(const [options,walk,dark] of [[{},9,18],[{manual:'9'},9,18],
    [{source:'Compendium.dnd5e.origins24.Item.phbspDwarf000000',darkvision:120},9,36],
    [{source:'Compendium.dnd-players-handbook.origins.Item.phbspWoodElf0000',walk:35},10.5,18],
    [{source:'Compendium.homebrew.origins.Item.phbspAasimar0000'},30,60],
    [{walk:12,darkvision:24},12,24],[{units:'m'},9,18]]){
    const actor=build(options);
    const {system}=actor;
    const before=JSON.stringify([system._source,system.details]);
    assert.equal(system.prepareEmbeddedData(),1);
    actor.applyActiveEffects('initial');
    assert.deepEqual(finish(actor),[walk,walk,walk,'m',dark,'m']);
    assert.equal(JSON.stringify([system._source,system.details]),before);
  }
  const both=build({manual:'9'});
  both.system.attributes.senses.ranges.blindsight=3;
  both.system._source.attributes.senses.ranges.blindsight=3;
  prepareInherited(both.system,convertLength);
  assert.deepEqual(both.system.attributes.senses.ranges,{darkvision:18,blindsight:3});
  const direct=build({manual:'30'});
  direct.system._source.attributes.senses.ranges.darkvision=60;
  direct.system.prepareEmbeddedData();
  assert.deepEqual(finish(direct),[30,30,30,'m',60,'m']);
  for(const [type,pack,active] of [['npc',null,true],['vehicle',null,true],['character','book.actors',true],['character',null,false]]){
    enabled=active;
    const actor=build({type,units:'ft'});actor.pack=pack;
    actor.system.prepareEmbeddedData();actor.applyActiveEffects('initial');
    assert.deepEqual(finish(actor),[30,30,30,'ft',60,'ft']);
  }
  enabled=true;
  const scale=(value,units,type='distance')=>({value,parent:{configuration:{type,distance:{units}}}});
  for(const [n,bonus] of [[10,3],[15,4.5],[20,6],[25,7.5],[30,9]]){
    const a=build({manual:'9'});
    a.system.prepareEmbeddedData();
    a.system.scale={monk:{'unarmored-movement':scale(n,'ft'),die:scale(8,'ft','dice')}};
    const m=a.system.attributes.movement;
    m.speeds.walk='9 + @scale.monk.unarmored-movement';
    m.bonus='@scale.monk.unarmored-movement.value + @scale.monk.die';
    a.applyActiveEffects('initial');
    a.system.prepareDerivedData();
    assert.equal(m.speeds.walk,'9 + '+bonus);
    assert.equal(m.bonus,bonus+' + @scale.monk.die');
    assert.equal(a.system.scale.monk['unarmored-movement'].value,n);
  }
  const metric=build({manual:'9',units:'m',darkvision:18});
  target='ft';
  const m=metric.system.attributes.movement;
  m.speeds.fly=18;
  m.speeds.walk=12;
  assert.deepEqual(finish(metric),[40,40,40,'ft',60,'ft']);
  assert.equal(m.speeds.fly,60);
  metric.system.scale={test:{step:scale(3,'m')}};
  m.bonus='@scale.test.step';
  prepareDistanceScales(metric.system,convertLength);
  assert.equal(m.bonus,'10');
  const bad=build({units:'ft'});
  bad.system.attributes.movement.speeds.walk=30;
  bad.system.attributes.movement.speeds.fly='@custom';
  const before=JSON.stringify(bad.system.attributes);
  normalizeCharacter(bad,'m',()=>{throw Error('missing');});
  assert.equal(JSON.stringify(bad.system.attributes),before);
  normalizeCharacter(bad,'m',convertLength);
  assert.equal(bad.system.attributes.movement.units,'ft');
  assert.equal(bad.system.attributes.movement.speeds.walk,30);
  console.log('PASS PC units, inherited PHB/SRD distances, direct values, five Monk scales, extra modes, no writes, NPC and compendium exclusion');
})().catch(err=>{console.error(err);process.exitCode=1;});
