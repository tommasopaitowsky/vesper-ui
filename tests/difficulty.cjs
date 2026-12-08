const assert = require('node:assert/strict');

(async()=>{
  const {calculateDifficulty,assessCombat}=await import('../vesper-ui/scripts/difficulty.mjs');
  for(const [xp,tier] of [[0,'trivial'],[499,'trivial'],[500,'easy'],[749,'easy'],[750,'normal'],[1099,'normal'],[1100,'hard'],[1649,'hard'],[1650,'impossible']])assert.equal(calculateDifficulty([5],xp).tier,tier,`XP boundary ${xp}`);
  assert.deepEqual(calculateDifficulty([1,5],1200).thresholds,[550,825,1200,1800]);
  assert.equal(calculateDifficulty([5],1700,{impossible:200}).tier,'hard');
  assert.equal(calculateDifficulty([5],300,{low:50}).tier,'easy');
  assert.throws(()=>calculateDifficulty([],500));assert.throws(()=>calculateDifficulty([21],500));assert.throws(()=>calculateDifficulty([5],NaN));assert.throws(()=>calculateDifficulty([5],500,{high:30}));
  const pc={id:'pc',type:'character',system:{details:{level:5}}};
  const npc={id:'npc',type:'npc',system:{details:{xp:{value:550}}}};
  const combat={combatants:{contents:[{id:'p1',actor:pc,token:{disposition:1}},{id:'p2',actor:pc,token:{disposition:1}},{id:'n1',actor:npc,token:{disposition:-1}},{id:'n2',actor:npc,token:{disposition:-1},hidden:true,isDefeated:true},{id:'ally',actor:{type:'npc',system:{details:{xp:{value:100000}}}},token:{disposition:1}}]}};
  const result=assessCombat(combat);assert.equal(result.enemyXP,1100);assert.equal(result.tier,'hard');assert.deepEqual(result.thresholds,[500,750,1100,1650]);
  for(const [cr,xp] of [['1/8',25],['1/4',50],['1/2',100],[3,700]])assert.equal(assessCombat({combatants:{contents:[{id:'pc',actor:pc},{id:'npc',actor:{type:'npc',system:{details:{cr}}}}]}}).enemyXP,xp);
  assert.throws(()=>assessCombat({combatants:{contents:[{actor:pc},{actor:{type:'npc',system:{details:{}}}}]}}));
  console.log('PASS D&D 2024 XP difficulty: all five tier boundaries, mixed party levels, configurable thresholds, invalid/missing data, per-token enemy XP without multipliers, deduplicated PCs, allied NPCs, hidden/defeated enemies and fractional CR fallback');
})().catch(error=>{console.error(error);process.exitCode=1;});
