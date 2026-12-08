const assert=require('node:assert/strict');

(async()=>{
 const {themeColors,colorHex}=await import('../vesper-ui/scripts/theme.mjs');
 assert.equal(colorHex('#ABC','#000000'),'#aabbcc');assert.equal(colorHex('red; background:url(x)','#142120'),'#142120');
 assert.equal(themeColors({palette:'neon',accent:'#ff0000'}).accent,'#a3d8e4');
 const colors=themeColors({palette:'custom',background:'#282138',accent:'#f472b6'});
 assert.equal(colors.bgRGB,'40,33,56');assert.equal(colors.accentRGB,'244,114,182');assert.equal(colors.text,'#eeeade');
 assert.equal(themeColors({palette:'custom',background:'#ffffff'}).text,'#182222');
 const {sceneCommand}=await import('../vesper-ui/scripts/scene-actions.mjs');
 const calls=[];const users=[{id:'one'},{id:'two'}];const scene={id:'map',active:false,async activate(options){calls.push(['activate',options]);this.active=true;},pullUsers(targets,options){calls.push(['pull',targets,options]);}};
 const game={user:{isGM:true},users};const canvas={scene,level:{id:'tower'},ready:true};
 await sceneCommand(game,canvas,'pull','map');assert.deepEqual(calls,[['pull',users,{level:'tower'}]]);assert.equal(scene.active,false,'Pull everyone never implicitly activates the scene');
 await sceneCommand(game,canvas,'activate','map');assert.deepEqual(calls[1],['activate',{viewOptions:{level:'tower'}}]);
 await assert.rejects(sceneCommand(game,canvas,'pull','stale'),/cambiata/);
 game.user.isGM=false;await assert.rejects(sceneCommand(game,canvas,'activate','map'),/GM/);await assert.rejects(sceneCommand(game,canvas,'pull','map'),/GM/);
 game.user.isGM=true;canvas.ready=false;await assert.rejects(sceneCommand(game,canvas,'pull','map'),/cambiata/);assert.equal(calls.length,2);
 console.log('PASS custom colors and scene actions: validated colors, preset preservation, light/dark text, native activate vs pull with current level, no implicit activation and GM/stale/canvas guards');
})().catch(error=>{console.error(error);process.exitCode=1;});
