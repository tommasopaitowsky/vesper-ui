/** D&D 2024 encounter XP budgets per character level: Low, Moderate, High.
 * Numeric reference: official dnd5e system CONFIG.DND5E.ENCOUNTER_DIFFICULTY.
 * https://github.com/foundryvtt/dnd5e/blob/master/module/config.mjs
 * The five display tiers and configurable multipliers are Vesper conventions.
 */
export const XP_BUDGETS_2024 = [
  null,[50,75,100],[100,150,200],[150,225,400],[250,375,500],
  [500,750,1100],[600,1000,1400],[750,1300,1700],[1000,1700,2100],
  [1300,2000,2600],[1600,2300,3100],[1900,2900,4100],[2200,3700,4700],
  [2600,4200,5400],[2900,4900,6200],[3300,5400,7800],[3800,6100,9800],
  [4500,7200,11700],[5000,8700,14200],[5500,10700,17200],[6400,13200,22000]
];

export const DIFFICULTY_TIERS = [
  {id:'trivial',label:'Facilissimo'}, {id:'easy',label:'Facile'},
  {id:'normal',label:'Normale'}, {id:'hard',label:'Difficile'},
  {id:'impossible',label:'Impossibile'}
];
export const difficultyTier = id => DIFFICULTY_TIERS.find(tier => tier.id === id);

const CR_XP = [10,200,450,700,1100,1800,2300,2900,3900,5000,5900,7200,8400,10000,11500,13000,15000,18000,20000,22000,25000,33000,41000,50000,62000,75000,90000,105000,120000,135000,155000];

export function calculateDifficulty(levels, enemyXP, percentages = {}) {
  if (!levels.length || levels.some(level => !Number.isInteger(level) || !XP_BUDGETS_2024[level])) throw new Error('Aggiungi all’incontro PG con livelli da 1 a 20.');
  if (!Number.isFinite(enemyXP) || enemyXP < 0) throw new Error('Controlla gli XP o il grado di sfida degli avversari.');
  const budget = levels.reduce((sum,level) => sum.map((value,index) => value + XP_BUDGETS_2024[level][index]), [0,0,0]);
  const low = budget[0] * (percentages.low ?? 100) / 100;
  const moderate = budget[1] * (percentages.moderate ?? 100) / 100;
  const high = budget[2] * (percentages.high ?? 100) / 100;
  const impossible = high * (percentages.impossible ?? 150) / 100;
  if (![low,moderate,high,impossible].every(Number.isFinite) || !(0 < low && low < moderate && moderate < high && high < impossible)) throw new Error('Le soglie di difficoltà devono essere positive e crescenti.');
  const thresholds = [low,moderate,high,impossible];
  const index = thresholds.filter(threshold => enemyXP >= threshold).length;
  return {tier:DIFFICULTY_TIERS[index].id,enemyXP,thresholds};
}

function npcXP(actor) {
  const details = actor.system?.details;
  const value = details?.xp?.value ?? details?.xp;
  if (value !== undefined && value !== null && value !== '' && Number.isFinite(Number(value)) && Number(value) >= 0) return Number(value);
  let cr = details?.cr?.value ?? details?.cr;
  if (typeof cr === 'string' && /^1\/(2|4|8)$/.test(cr)) cr = 1 / Number(cr.slice(2));
  if (cr !== undefined && cr !== null && cr !== '') {
    cr = Number(cr);
    if ([.125,.25,.5].includes(cr)) return {'.125':25,'0.125':25,'0.25':50,'0.5':100}[String(cr)];
    if (Number.isInteger(cr) && CR_XP[cr] !== undefined) return CR_XP[cr];
  }
  throw new Error('Controlla gli XP o il grado di sfida degli avversari.');
}

/** Called only by the active GM. Characters are counted once; each NPC token counts. */
export function assessCombat(combat, percentages) {
  const fighters = combat.combatants?.contents || [...(combat.combatants?.values?.() || [])];
  const characters = new Map(); let enemyXP = 0;
  for (const fighter of fighters) {
    const actor = fighter.actor;
    if (!actor) throw new Error('Un partecipante all’incontro non ha una scheda disponibile.');
    const disposition = fighter.token?.disposition ?? actor.prototypeToken?.disposition;
    if (actor.type === 'character') {
      if (disposition === -1) continue;
      const raw = actor.system?.details?.level;
      characters.set(actor.id || actor.uuid || fighter.id, Number(raw?.value ?? raw));
    } else if (actor.type === 'npc' && disposition !== 1) enemyXP += npcXP(actor);
  }
  return calculateDifficulty([...characters.values()], enemyXP, percentages);
}

/** Persist only a validated tier on Combat. XP, levels and hidden actors stay with the GM. */
export function createDifficultyController(game, moduleId, onChange = () => {}) {
  let timer;
  let pending = false;
  let running;
  const settings = () => ({low:game.settings.get(moduleId,'difficultyLow'),moderate:game.settings.get(moduleId,'difficultyModerate'),high:game.settings.get(moduleId,'difficultyHigh'),impossible:game.settings.get(moduleId,'difficultyImpossible')});
  function isPrimaryGM() {
    if (!game.user.isGM) return false;
    const primary = game.users.activeGM || game.users.contents.filter(user => user.isGM && user.active).sort((a,b) => a.id.localeCompare(b.id))[0];
    return primary?.id === game.user.id;
  }
  function read(combat = game.combat) {
    if (game.system.id !== 'dnd5e' || !game.settings.get(moduleId,'difficultyEnabled') || !combat || combat.visible === false) return null;
    const stored = combat.getFlag(moduleId,'difficulty');
    const result = stored?.rules === 'dnd2024-v1' && stored.enabled !== false && difficultyTier(stored.tier) ? {tier:stored.tier} : {tier:null};
    if (game.user.isGM) {
      try { Object.assign(result, assessCombat(combat, settings())); }
      catch (error) { result.tier = null; result.reason = error.message; }
    }
    return result;
  }
  async function synchronize() {
    if (game.system.id !== 'dnd5e' || !isPrimaryGM()) return;
    const combat = game.combat;
    if (!combat) return;
    const enabled = game.settings.get(moduleId,'difficultyEnabled');
    let tier = null;
    if (enabled) { try { tier = assessCombat(combat, settings()).tier; } catch { /* Missing data produces no misleading rating. */ } }
    const flag = {rules:'dnd2024-v1',enabled,tier};
    const previous = combat.getFlag(moduleId,'difficulty');
    if ((previous?.rules !== flag.rules || previous?.enabled !== flag.enabled || previous?.tier !== flag.tier) && game.combat?.id === combat.id) await combat.setFlag(moduleId,'difficulty',flag);
  }
  async function refresh() {
    clearTimeout(timer); pending = true;
    if (running) return running;
    running = (async () => {
      try { while (pending) { pending = false; await synchronize(); } }
      finally { running = undefined; onChange(); }
    })();
    return running;
  }
  function schedule() {
    pending = true; clearTimeout(timer);
    timer = setTimeout(() => { refresh().catch(error => console.warn('Vesper | Unable to update encounter difficulty.', error)); }, 80);
  }
  return {read,refresh,schedule};
}
