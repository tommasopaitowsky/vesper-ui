const assert=require('node:assert/strict');

(async()=>{
 const {parseInitiative,setManualInitiative}=await import('../vesper-ui/scripts/manual-initiative.mjs');
 for(const [text,expected] of [['',null],['  ',null],['0',0],['-3',-3],['12.5',12.5],['12,5',12.5],['+.5',.5],['-0,25',-.25]])assert.equal(parseInitiative(text),expected);
 for(const text of ['4d20+3','NaN','Infinity','1,2.3','0x10','--1'])assert.throws(()=>parseInitiative(text),/numero/);
 const fighter={id:'hero',initiative:18,visible:true},writes=[];
 const game={user:{isGM:true},combat:{id:'fight',visible:true,combatants:new Map([['hero',fighter]]),async setInitiative(id,value){writes.push([id,value]);fighter.initiative=value;return this;}}};
 const edit=(value,options={})=>setManualInitiative(game,{combatId:'fight',combatantId:'hero',value,expected:fighter.initiative,...options});
 for(const value of [0,-5,19.5,null])await edit(value);
 assert.deepEqual(writes,[['hero',0],['hero',-5],['hero',19.5],['hero',null]],'Use the native setter, including zero and reset');
 const before=writes.length;
 await assert.rejects(edit(10,{expected:5}),/cambiata/);
 await assert.rejects(edit('2d20'),/numero/);
 await assert.rejects(edit(10,{combatId:'other'}),/cambiato/);
 await assert.rejects(edit(10,{combatantId:'removed'}),/disponibile/);
 game.user.isGM=false;await assert.rejects(edit(10),/Solo il GM/);game.user.isGM=true;
 game.combat.visible=false;await assert.rejects(edit(10),/cambiato/);game.combat.visible=true;
 assert.equal(writes.length,before,'Invalid, stale and unauthorized requests never reach the native setter');
 console.log('PASS manual initiative: native setter, zero/negative/decimal/comma/reset values, invalid formulas, GM authorization, stale combatant/encounter and concurrent-value protection');
})().catch(error=>{console.error(error);process.exitCode=1;});
