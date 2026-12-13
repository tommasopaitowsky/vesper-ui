const assert = require('node:assert/strict');

(async () => {
  const {registerSenseUnits, installSenseUnits} = await import('../vesper-ui/scripts/sense-units.mjs');
  const convertLength = (n,from,{to,legacy}) => {
    assert.equal(legacy,false);
    return {unit:to,value:from==='m'?n/.3:n*.3};
  };
  class Token {
    static computeSenseOverrides({ranges:r}){
      const range = Math.max(r.darkvision || 0,r.truesight || 0);
      const detectionModes = {};
      for (const [k,id] of Object.entries({blindsight:'blindsight',truesight:'seeAll',tremorsense:'feelTremor'}))
        if (r[k]) detectionModes[id]=r[k];
      return {sight:range?{range,enabled:true}:{},detectionModes};
    }
    static applySenseOverrides(senses,token){
      const {sight,detectionModes}=this.computeSenseOverrides(senses);
      if (sight.enabled) token.sight.range=sight.range;
      for(const [id,range] of Object.entries(detectionModes)) token.detectionModes[id]={enabled:true,range};
      return 'original';
    }
  }
  const game={settings:{get:(id,key)=>flags[key]},system:{id:'dnd5e'},dnd5e:{utils:{convertLength}}};
  const flags={senseUnits:true,senseVisionSync:true};
  const events={};
  let setting;
  const opts={game,config:{Token:{documentClass:Token}},hooks:{on:(name,fn)=>events[name]=fn},
    register:(key,data)=>{assert.equal(key,'senseUnits');setting=data;}};
  registerSenseUnits({...opts,game:{system:{id:'other'}}});
  assert.equal(setting,undefined);
  registerSenseUnits(opts);
  assert.equal(setting.scope,'world');
  assert.equal(setting.default,true);
  assert.equal(setting.requiresReload,true);
  const wrapped=Token.applySenseOverrides;
  installSenseUnits(Token,{enabled:()=>false});
  assert.equal(Token.applySenseOverrides,wrapped);
  const prepare=(units,raw,doc=Token)=>{
    const token={parent:{grid:{units}},sight:{range:17,enabled:false},detectionModes:{other:{range:8}}};
    const senses=Object.freeze({units:raw.units,ranges:Object.freeze(raw.ranges)});
    const state=JSON.stringify(senses);
    for(let i=0;i<2;i++){
      assert.equal(doc.applySenseOverrides(senses,token),'original');
      assert.equal(JSON.stringify(senses),state);
      assert.equal(token.sight.enabled,false);
      assert.equal(token.detectionModes.other.range,8);
    }
    return token;
  };
  for (const [units,n] of [['m',18],['ft',60]]) {
    for(const [grid,d] of [['metri',1.5],['ft',5]]){
      const token=prepare(grid,{units,ranges:{darkvision:n,blindsight:n/2,truesight:n/3,tremorsense:n}});
      assert.equal(token.sight.range,12*d);
      assert.equal(token.detectionModes.blindsight.range,6*d);
      assert.equal(token.detectionModes.seeAll.range,4*d);
      assert.equal(token.detectionModes.feelTremor.range,12*d);
    }
  }
  const senses={units:'ft',ranges:{truesight:60,darkvision:30}};
  assert.equal(prepare('m',senses).sight.range,18);
  assert.equal(prepare('m',{units:'ft',ranges:{blindsight:30}}).sight.range,17);
  assert.equal(prepare('ft',{units:'m',ranges:{darkvision:0}}).sight.range,17);
  for(const u of ['hex',null,undefined]) assert.equal(prepare(u,senses).sight.range,60);
  assert.equal(prepare('m',{ranges:senses.ranges}).sight.range,60);
  for(const k of Object.keys(flags)){
    flags[k]=false;
    assert.equal(prepare('m',senses).sight.range,60);
    flags[k]=true;
  }
  game.dnd5e.utils.convertLength=()=>{throw Error('unsupported')};
  assert.equal(prepare('m',senses).sight.range,60);
  game.dnd5e.utils.convertLength=convertLength;
  class AlreadyConverted extends Token {
    static applySenseOverrides(s,token){
      token.sight.range=18;
      token.detectionModes.seeAll={enabled:true,range:18};
      return 'original';
    }
  }
  installSenseUnits(AlreadyConverted,{enabled:()=>true,convert:convertLength});
  assert.equal(prepare('m',senses,AlreadyConverted).sight.range,18);
  const token=prepare('m',senses);
  token.actor={system:{attributes:{senses}}};
  const field={disabled:true,value:60};
  const render=()=>events.renderTokenConfig5e({token},{querySelector:()=>field});
  render();
  assert.equal(field.value,18);
  field.disabled=false;field.value=60;render();
  assert.equal(field.value,60);
  const calls=[];
  const actor={getActiveTokens:()=>[{parent:{isView:true},reset:()=>calls.push(1),object:{initializeVisionSource:()=>calls.push(2)}}]};
  events.updateActor(actor,{system:{attributes:{senses:{units:'m'}}}});
  events.updateActor(actor,{system:{attributes:{hp:{value:0}}}});
  assert.deepEqual(calls,[1,2]);
  console.log('PASS scene-aware D&D senses, manual ranges, sync, opt-out, conversion guards and token config');
})().catch(err=>{console.error(err);process.exitCode=1;});
