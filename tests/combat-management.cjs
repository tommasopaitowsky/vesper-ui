const assert=require('node:assert/strict');

(async()=>{
 const {manageCombat}=await import('../vesper-ui/scripts/combat-management.mjs');
 const calls=[];let confirmations=0;
 const combat={id:'fight',visible:true,started:false,combatants:new Map([['hero',{id:'hero'}],['foe',{id:'foe'}]]),
  async deleteEmbeddedDocuments(type,ids){calls.push([type,ids]);for(const id of ids)this.combatants.delete(id);},
  async delete(){calls.push('delete');}
 };
 const game={user:{isGM:true},combat};
 const run=(action,options={})=>manageCombat(game,action,{combatId:'fight',combatantId:'hero',confirm:async()=>{confirmations++;return true;},...options});
 await run('remove');assert.deepEqual(calls,[['Combatant',['hero']]]);assert.equal(combat.combatants.has('foe'),true);assert.equal(game.combat,combat);assert.equal(confirmations,0);
 await assert.rejects(run('remove'),/già stato rimosso/);await assert.rejects(run('remove',{combatantId:'foe',combatId:'stale'}),/cambiato/);
 game.user.isGM=false;await assert.rejects(run('remove',{combatantId:'foe'}),/Gamemaster/);await assert.rejects(run('cancel'),/Gamemaster/);assert.equal(confirmations,0);
 game.user.isGM=true;
 for(const result of [false,null])await run('cancel',{confirm:async()=>result});assert.equal(calls.length,1,'Cancel or dismiss a confirmation causes no deletion');
 await run('cancel');assert.deepEqual(calls,[['Combatant',['hero']],'delete']);assert.equal(confirmations,1);
 combat.started=true;await run('remove',{combatantId:'foe'});assert.equal(combat.combatants.size,0);assert.equal(game.combat,combat,'Removing the last participant leaves the encounter to be cancelled separately');
 await assert.rejects(run('cancel',{confirm:async()=>{game.combat={...combat,id:'other'};return true;}}),/cambiato/);assert.equal(calls.filter(call=>call==='delete').length,1);
 game.combat=combat;await assert.rejects(run('cancel',{confirm:async()=>{game.user.isGM=false;return true;}}),/Gamemaster/);
 game.user.isGM=true;combat.visible=false;await assert.rejects(run('cancel'),/non è più attivo/);
 combat.visible=true;await assert.rejects(run('unknown'),/non disponibile/);
 console.log('PASS encounter management: native embedded participant deletion, confirmed/cancelled/dismissed encounter deletion, GM authorization, missing participant, stale encounter, role changes and last-participant behavior');
})().catch(error=>{console.error(error);process.exitCode=1;});
