import {convertDistance, lengthUnit} from './movement-units.mjs';

// The PHB 2024 and SRD 5.2 store some species distances without a unit.
// Match both the exact compendium entry and its verified, unmodified value.
const feet = new Map([
  ['phbspAasimar0000', [30, 60]], ['phbspDragonborn0', [30, 60]],
  ['phbspDwarf000000', [30, 120]], ['phbspElf00000000', [30, 60]],
  ['phbspWoodElf0000', [35, 60]], ['phbspGnome000000', [30, 60]],
  ['phbspGoliath0000', [35, 0]], ['phbspHalfling000', [30, 0]],
  ['phbspHuman000000', [30, 0]], ['phbspOrc00000000', [30, 120]],
  ['phbspTiefling000', [30, 60]]
]);
const origin = /^Compendium\.(?:dnd-players-handbook\.origins|dnd5e\.origins24)\.Item\.([a-zA-Z0-9]+)$/;
const installed = new WeakSet();

function sourceUnit(species, kind, key, value) {
  const unit = species.system[kind]?.units;
  if (unit) return lengthUnit(unit);
  const match = origin.exec(species._stats?.compendiumSource ?? '');
  const distances = match && feet.get(match[1]);
  if (!distances) return;
  if (kind === 'movement' && key === 'walk' && value === distances[0]) return 'ft';
  if (kind === 'senses' && key === 'darkvision' && value === distances[1]) return 'ft';
}

// Immediately after D&D has inherited the species fields, before effects,
// exhaustion, armour, formula evaluation and the computation of movement.max.
export function prepareInherited(system, convert) {
  const species = system.details?.race;
  if (species?.type !== 'race') return;
  for (const [kind, field] of [['movement', 'speeds'], ['senses', 'ranges']]) {
    const group = system.attributes?.[kind];
    const raw = system._source?.attributes?.[kind];
    const values = group?.[field];
    const unit = lengthUnit(group?.units);
    if (!raw || !values || !unit || values === raw[field]) continue;
    const inherited = [];
    for (const [key, entry] of Object.entries(species.system[kind]?.[field] ?? {})) {
      const n = Number(entry);
      if (!(n > 0) || Number(values[key]) !== n) continue;
      if (kind === 'movement' ? !group.fromSpecies?.[key] || raw.speeds?.[key] : raw.ranges?.[key] != null) continue;
      const from = sourceUnit(species, kind, key, n);
      if (from && from !== unit) inherited.push({key, n, from});
    }
    if (!inherited.length) continue;
    // Keep an entirely inherited group in its original unit until modifiers
    // have been applied. Never relabel another value that shares this group.
    if (!raw.units && inherited.every(i => i.from === inherited[0].from)
        && Object.entries(values).every(([k,v]) => !v || v === '0' || inherited.some(i => i.key === k))) {
      group.units = inherited[0].from;
      continue;
    }
    for (const {key, n, from} of inherited) {
      const value = convertDistance(n, from, unit, convert);
      if (value === undefined) continue;
      values[key] = kind === 'movement' ? String(value) : value;
      if (kind === 'movement') group.fromSpecies[key] = String(value);
    }
  }
}

// D&D resolves a scale as a bare number. Convert only named distance
// references in the prepared formula, before the system adds them to speed.
export function prepareDistanceScales(system, convert) {
  const movement = system.attributes?.movement;
  const unit = lengthUnit(movement?.units);
  if (!unit || !movement.speeds || movement.speeds === system._source?.attributes?.movement?.speeds) return;
  const adapt = (obj, key) => {
    const formula = obj[key];
    if (typeof formula !== 'string' || !formula.includes('@scale.')) return;
    obj[key] = formula.replace(/@scale\.([\w-]+)\.([\w-]+)(?:\.value)?(?![\w.-])/g, (term, owner, id) => {
      const entry = system.scale?.[owner]?.[id];
      const config = entry?.parent?.configuration;
      if (config?.type !== 'distance') return term;
      const from = lengthUnit(config.distance?.units);
      if (!from || from === unit) return term;
      const n = convertDistance(entry.value, from, unit, convert);
      return n === undefined ? term : String(n);
    });
  };
  adapt(movement, 'bonus');
  for (const key of Object.keys(movement.speeds)) adapt(movement.speeds, key);
}

// Convert the final numerical results together. Never change the unit if any
// field is still a formula or cannot be converted. Preserve D&D's field getters.
export function normalizeCharacter(actor, target, convert) {
  if (actor?.type !== 'character' || actor.pack || !lengthUnit(target)) return;
  const system = actor.system;
  for (const [kind, field] of [['movement', 'speeds'], ['senses', 'ranges']]) {
    const group = system?.attributes?.[kind];
    const values = group?.[field];
    const raw = system?._source?.attributes?.[kind];
    const from = lengthUnit(group?.units);
    if (!from || !values || group === raw || values === raw?.[field] || from === target) continue;
    const changes = [];
    const stage = (obj, key, numericString = false) => {
      const v = obj[key];
      if (v == null || v === '') return true;
      const n = numericString ? Number(v) : v;
      const value = convertDistance(n, from, target, convert);
      if (value === undefined) return false;
      changes.push([obj, key, numericString ? String(value) : value]);
      return true;
    };
    if (!Object.keys(values).every(key => stage(values, key))) continue;
    if (kind === 'movement') {
      if (!stage(group, 'speed') || !stage(group, 'max')) continue;
      for (const key of Object.keys(group.fromSpecies ?? {})) {
        // fromSpecies may hold the original roll formula, never rewrite it.
        if (Number.isFinite(Number(group.fromSpecies[key]))) stage(group.fromSpecies, key, true);
      }
    }
    for (const [obj, key, value] of changes) obj[key] = value;
    group.units = target;
  }
}

// Hook only CharacterData. DAE and libWrapper can own Actor.applyActiveEffects
// through a non-configurable accessor, and that method runs for every actor.
export function installCharacterUnits(Character, env) {
  const data = Character?.prototype;
  if (!data || installed.has(data)) return;
  const embedded = Object.getOwnPropertyDescriptor(data, 'prepareEmbeddedData');
  const derived = Object.getOwnPropertyDescriptor(data, 'prepareDerivedData');
  if (!embedded?.writable || !derived?.writable ||
      typeof embedded.value !== 'function' || typeof derived.value !== 'function') {
    console.warn('Vesper | D&D player character preparation methods unavailable');
    return;
  }
  const targetFor = actor => actor?.type === 'character' && !actor.pack && env.target();
  data.prepareEmbeddedData = function(...args) {
    const result = embedded.value.apply(this, args);
    if (targetFor(this.parent)) prepareInherited(this, env.convert);
    return result;
  };
  data.prepareDerivedData = function(...args) {
    // At this point D&D has applied the initial effects and populated @scale.
    const target = targetFor(this.parent);
    if (target) prepareDistanceScales(this, env.convert);
    const result = derived.value.apply(this, args);
    if (target) normalizeCharacter(this.parent, target, env.convert);
    return result;
  };
  installed.add(data);
}

export function registerCharacterUnits({game, config, register}) {
  if (game.system.id !== 'dnd5e') return;
  register('characterUnits', {
    name: 'VESPER.CharacterUnits', hint: 'VESPER.CharacterUnitsHint',
    scope: 'world', config: true, type: Boolean, default: true, requiresReload: true
  });
  installCharacterUnits(config.Actor?.dataModels?.character, {
    target() {
      const utils = game.dnd5e?.utils;
      if (typeof utils?.convertLength !== 'function' || typeof utils.defaultUnits !== 'function'
          || game.settings.get('vesper-ui', 'characterUnits') === false) return;
      return lengthUnit(utils.defaultUnits('length'));
    },
    convert: (...args) => game.dnd5e.utils.convertLength(...args)
  });
}
