import {convertDistance, lengthUnit} from './movement-units.mjs';

const installed = new WeakSet();

// D&D 5e applies these overrides during token preparation, before Foundry
// initializes basicSight. Never infer units from the movement or the active canvas.
function adaptSenses(senses, token, env) {
  const from = lengthUnit(senses?.units);
  const to = lengthUnit(token?.parent?.grid?.units);
  if (!from || !to || from === to || !senses.ranges) return;
  const {sight, detectionModes} = env.compute(senses);
  const adjust = (mode, raw) => {
    // Respect manual, disabled, custom and already converted values.
    if (!(raw > 0) || mode?.range !== raw) return;
    const value = convertDistance(raw, from, to, env.convert);
    if (value !== undefined) mode.range = value;
  };
  if (sight?.enabled) adjust(token.sight, sight.range);
  for (const [id, raw] of Object.entries(detectionModes ?? {})) {
    const mode = token.detectionModes?.[id];
    if (mode?.enabled) adjust(mode, raw);
  }
}

export function installSenseUnits(Token, env) {
  if (!Token || installed.has(Token) || typeof Token.computeSenseOverrides !== 'function') return;
  const descriptor = Object.getOwnPropertyDescriptor(Token, 'applySenseOverrides');
  if (!descriptor?.writable || typeof descriptor.value !== 'function') return;
  const adapter = {...env, compute: senses => Token.computeSenseOverrides(senses)};
  Token.applySenseOverrides = function(senses, target, ...args) {
    const result = descriptor.value.call(this, senses, target, ...args);
    if (env.enabled()) adaptSenses(senses, target, adapter);
    return result;
  };
  installed.add(Token);
}

export function registerSenseUnits({game, hooks, config, register}) {
  if (game.system.id !== 'dnd5e') return;
  register('senseUnits', {
    name: 'VESPER.SenseUnits', hint: 'VESPER.SenseUnitsHint',
    scope: 'world', config: true, type: Boolean, default: true, requiresReload: true
  });
  const enabled = () => game.settings.get('vesper-ui', 'senseUnits') !== false
    && game.settings.get('dnd5e', 'senseVisionSync') === true;
  // Install at init. World documents are already prepared by the setup hook.
  const Token = config.Token?.documentClass;
  installSenseUnits(Token, {enabled, convert: (...args) => game.dnd5e.utils.convertLength(...args)});
  if (!installed.has(Token)) return;

  // Native change detection compares ranges, so changing only the unit can be missed.
  hooks.on('updateActor', (actor, changes) => {
    if (changes.system?.attributes?.senses?.units === undefined || !enabled()) return;
    for (const token of actor.getActiveTokens(false, true)) {
      if (!token.parent?.isView) continue;
      token.reset();
      token.object?.initializeVisionSource();
    }
  });

  // D&D fills this read-only control from the actor's raw range after rendering.
  hooks.on('renderTokenConfig5e', (app, html) => {
    const token = app.token;
    if (!token?.parent?.grid || !enabled()) return;
    const field = html.querySelector?.('[name="sight.range"]');
    const senses = token.actor?.system?.attributes?.senses;
    if (!field?.disabled || !senses || !Token.computeSenseOverrides(senses).sight?.enabled) return;
    const value = token.sight?.range;
    if (!Number.isFinite(value) || Number(field.value) === value) return;
    if (typeof field._setValue === 'function') {
      field._setValue(value);
      field._refresh?.();
    } else field.value = value;
  });
}
