const assert = require('node:assert/strict');

(async () => {
  const {registerMovementUnits, convertDistance, lengthUnit, movementSpaces} =
    await import('../vesper-ui/scripts/movement-units.mjs');
  const convert = (n,from,{to,legacy}) => {
    assert.equal(legacy,false);
    return {value: from === 'ft' ? n*.3 : n/.3, unit:to};
  };
  let grid = {distance:5,units:'ft'};
  const actor = (units,walk,fly=0) => ({system:{isCreature:true,attributes:{movement:{units,speeds:{walk,fly}}}}});
  const player=actor('m',9,24), monster=actor('ft',30,80);
  const original=JSON.stringify([player,monster]);
  const colors = {normal:'green',double:'yellow',triple:'red'};
  const methods=['_getSegmentStyle','_getGridHighlightStyle','_getWaypointStyle'];
  class Ruler {
    constructor(actor){this.token={actor,_plannedMovement:{local:{}}};}
  }
  for(const name of methods) Ruler.prototype[name]=function(w,custom){
    if(custom)return custom;
    const speeds=this.token.actor.system.attributes.movement.speeds;
    const ratio=(w.measurement.cost-.1)/(speeds[w.action] || speeds.walk);
    return {color:ratio<=1?'green':ratio<=2?'yellow':'red',alpha:0.5};
  };
  class Core { static defineMovementHud(H){ this.registered=H; return 42; } }
  class Hud {
    constructor(actor){this.actor=actor;this.movementMode='walk';}
    get movementMax(){return this.actor.system.attributes.movement.speeds[this.movementMode]/grid.distance;}
  }
  const config={Token:{rulerClass:Ruler,movement:{actions:{teleport:{teleport:true}}}},
    DND5E:{movementTypes:{walk:{},fly:{},climb:{walkFallback:true}},tokenRulerColors:colors},
    ARGON:{CORE:{CoreHud:Core}}};
  const game={settings:{get:()=>true},system:{id:'dnd5e'},user:{id:'local'},modules:new Map([['enhancedcombathud-dnd5e',{active:true}]]),dnd5e:{utils:{convertLength:convert}}};
  const callbacks={};
  let setting;
  const deps={game,config,grid:()=>grid,hooks:{once:(k,fn)=>callbacks[k]=fn},register:(k,v)=>{setting=v;}};
  registerMovementUnits({...deps,game:{system:{id:'CoC7'}}});
  assert.equal(setting,undefined);
  registerMovementUnits(deps);
  callbacks.setup();
  assert.equal(Core.defineMovementHud(Hud),42);
  callbacks.ready();
  const installed=Ruler.prototype._getSegmentStyle;
  callbacks.ready();
  assert.equal(Ruler.prototype._getSegmentStyle,installed);
  const check=(r,cost,want,action='walk',custom)=>{
    const w=Object.freeze({action,measurement:Object.freeze({cost})});
    for(const key of methods)assert.deepEqual(r[key](w,custom),{color:want,alpha:.5});
  };
  const pg=new Ruler(player), npc=new Ruler(monster);
  for(grid of [{distance:5,units:'ft'},{distance:1.5,units:'m'}]){
    for (const r of [pg,npc]){
      const hud=new Core.registered(r.token.actor);
      assert.equal(hud.movementMax,6);
      for(const [cells,color] of [[2,'green'],[6,'green'],[7,'yellow'],[12,'yellow'],[13,'red']])check(r,cells*grid.distance,color);
      check(r,7*grid.distance,'yellow','climb');
      hud.movementMode='fly';
      assert.equal(hud.movementMax,16);
      check(r,16*grid.distance,'green','fly');
      check(r,17*grid.distance,'yellow','fly');
    }
  }
  grid={units:'ft',distance:5};
  check(pg,10,'custom','walk',{color:'custom',alpha:.5});
  check(pg,10,'yellow','teleport');
  pg.token._plannedMovement={};
  check(pg,10,'yellow');
  pg.token._plannedMovement={local:{}};
  setting.onChange(false);
  check(pg,10,'yellow');
  assert.equal(new Hud(player).movementMax,1.8);
  setting.onChange(true);
  check(pg,10,'green');
  assert.equal(JSON.stringify([player,monster]),original);
  player.system.attributes.movement.speeds.walk=4.5;
  check(pg,20,'yellow');
  assert.equal(new Hud(player).movementMax,3);
  assert.equal(movementSpaces(3,player,'walk',{grid:()=>grid,convert}),3);
  assert.equal(lengthUnit(' Piedi '),'ft');
  assert.equal(lengthUnit('METRI'),'m');
  assert.equal(convertDistance(9,'m','ft',convert),30);
  assert.equal(convertDistance(0,'ft','m',convert),0);
  assert.equal(convertDistance(9,'m','hex',convert),undefined);
  assert.equal(convertDistance(9,'m','ft',()=>{throw Error()}),undefined);
  assert.equal(convertDistance(9,null,'ft',convert),undefined);
  console.log('PASS mixed D&D speeds, three ruler styles, Argon, grid changes and opt-out');
})().catch(err=>{console.error(err);process.exitCode=1;});
