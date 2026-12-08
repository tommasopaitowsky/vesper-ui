const assert=require('node:assert/strict');

(async()=>{
 const {createCombatModeController}=await import('../vesper-ui/scripts/combat-mode.mjs');
 let current,active=true,count=0;
 const mode=createCombatModeController({combat:()=>current,enabled:()=>active,activate:async()=>count++});
 await mode.refresh();assert.equal(count,0);
 current={id:'a',visible:true,combatants:{contents:[]}};
 await mode.refresh();assert.equal(count,0,'An empty encounter does not trigger a switch');
 current.combatants.contents.push({hidden:true});
 await mode.refresh();assert.equal(count,1,'Any first combatant triggers, before initiative or combat start');
 current.combatants.contents.push({});await mode.refresh();await mode.refresh();assert.equal(count,1,'Adding combatants and turn updates preserve a subsequent manual Story choice');
 current.combatants.contents=[];await mode.refresh();current.combatants.contents.push({});await mode.refresh();assert.equal(count,2);
 current={...current,id:'b'};await mode.refresh();assert.equal(count,3,'A different current encounter triggers');
 current={...current,id:'hidden',visible:false};await mode.refresh();assert.equal(count,3);
 active=false;current={...current,id:'c',visible:true};await mode.refresh();assert.equal(count,3);
 active=true;await mode.refresh({force:true});assert.equal(count,4,'Re-enabling the preference or UI handles an ongoing encounter');
 active=false;await mode.refresh({force:true,allow:true});assert.equal(count,5,'An onChange value can enable switching before the setting getter updates');
 current=null;await mode.refresh();assert.equal(count,5,'Ending a combat does not force another mode change');
 current={id:'loaded',visible:true,combatants:{contents:[{}]}};
 const reloaded=createCombatModeController({combat:()=>current,enabled:()=>true,activate:async()=>count++});
 await reloaded.refresh();assert.equal(count,5,'An already populated encounter at load does not force Tactical');
 current={...current,id:'selected'};await reloaded.refresh({observe:true});await reloaded.refresh();assert.equal(count,5,'Observing an existing encounter or canvas redraw preserves the chosen mode');
 current.combatants.contents=[];await reloaded.refresh();current.combatants.contents.push({});await reloaded.refresh();assert.equal(count,6,'The first new combatant still switches to Tactical');
 console.log('PASS automatic Tactical mode: first new combatant, no forced switch at load or canvas observation, manual mode choice, permissions, opt-out and explicit preference activation');
})().catch(error=>{console.error(error);process.exitCode=1;});
