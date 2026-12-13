// Display adapters for dnd5e. All distances in Foundry's movement history stay in scene units.
const installed = new WeakSet();
const unitNames = new Map([
  ...['ft', 'foot', 'feet', 'piede', 'piedi', '′', "'"].map(name => [name, 'ft']),
  ...['m', 'meter', 'meters', 'metre', 'metres', 'metro', 'metri'].map(name => [name, 'm'])
]);

export function lengthUnit(value) {
  return typeof value === 'string' ? unitNames.get(value.trim().toLowerCase().replace(/\.$/, '')) : undefined;
}

export function convertDistance(value, from, to, convert) {
  from = lengthUnit(from);
  to = lengthUnit(to);
  if (!from || !to || !Number.isFinite(value)) return;
  if (from === to || value === 0) return value;
  // Respect the system's tabletop conversion, including its rounding policy.
  try {
    const result = convert(value, from, {to, legacy: false});
    if (result?.unit === to && Number.isFinite(result.value) && result.value > 0) return result.value;
  } catch { /* Unsupported system versions retain their original presentation. */ }
}

function speed(actor, action, config) {
  const values = actor?.system?.attributes?.movement?.speeds;
  if (!values || !actor.system.isCreature || config.Token.movement?.actions?.[action]?.teleport) return;
  const type = config.DND5E.movementTypes?.[action];
  const value = values[action] ?? 0;
  return !type || type.walkFallback ? Math.max(value, values.walk ?? 0) : value;
}

function speedColor(cost, limit, colors) {
  // Same boundary tolerance as TokenRuler5e, expressed in the scene's unit.
  const increment = (cost - 0.1) / limit;
  return increment <= 1 ? colors.normal : increment <= 2 ? colors.double : colors.triple;
}

export function correctStyle(style, token, waypoint, env) {
  const {config, userId, convert} = env;
  if (style?.color == null || !(userId in (token?._plannedMovement ?? {}))) return style;
  const actor = token.actor;
  const source = actor?.system?.attributes?.movement?.units;
  const target = env.grid()?.units;
  if (lengthUnit(source) === lengthUnit(target)) return style;
  const raw = speed(actor, waypoint.action, config);
  const cost = waypoint.measurement?.cost;
  const colors = config.DND5E.tokenRulerColors;
  if (!colors || !(raw > 0) || !Number.isFinite(cost)) return style;
  const limit = convertDistance(raw, source, target, convert);
  // Only replace an uncorrected dnd5e color. Preserve third-party styles and hidden segments.
  if (!limit || style.color !== speedColor(cost, raw, colors)) return style;
  const color = speedColor(cost, limit, colors);
  return color == null || color === style.color ? style : {...style, color};
}

export function movementSpaces(native, actor, mode, env) {
  const grid = env.grid();
  const movement = actor?.system?.attributes?.movement;
  if (!movement || !(grid?.distance > 0) || !Number.isFinite(native)) return native;
  if (lengthUnit(movement.units) === lengthUnit(grid.units)) return native;
  const raw = movement.speeds?.[mode] ?? movement[mode];
  if (!(raw > 0) || Math.abs(native * grid.distance - raw) > 1e-6) return native;
  const converted = convertDistance(raw, movement.units, grid.units, env.convert);
  return converted ? Number((converted / grid.distance).toFixed(8)) : native;
}

export function installRuler(Ruler, env) {
  const proto = Ruler?.prototype;
  if (!proto || installed.has(proto)) return;
  for (const key of ['_getSegmentStyle', '_getGridHighlightStyle', '_getWaypointStyle']) {
    const descriptor = Object.getOwnPropertyDescriptor(proto, key);
    if (!descriptor?.writable || typeof descriptor.value !== 'function') continue;
    const original = descriptor.value;
    proto[key] = function(waypoint, ...args) {
      const style = original.call(this, waypoint, ...args);
      return env.enabled() ? correctStyle(style, this.token, waypoint, env) : style;
    };
  }
  installed.add(proto);
}

export function installArgonGetter(Component, env) {
  const proto = Component?.prototype;
  if (!proto || installed.has(proto)) return;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'movementMax');
  if (!descriptor?.configurable || !descriptor.get) return;
  Object.defineProperty(proto, 'movementMax', {...descriptor, get() {
    const native = descriptor.get.call(this);
    return env.enabled() ? movementSpaces(native, this.actor, this.movementMode, env) : native;
  }});
  installed.add(proto);
}

// Argon registers its system-specific class at ready and keeps it in a private registry.
export function installArgon(Core, env) {
  if (!Core || installed.has(Core)) return;
  const descriptor = Object.getOwnPropertyDescriptor(Core, 'defineMovementHud');
  if (!descriptor?.writable || typeof descriptor.value !== 'function') return;
  Core.defineMovementHud = function(Component, ...args) {
    installArgonGetter(Component, env);
    return descriptor.value.call(this, Component, ...args);
  };
  installed.add(Core);
}

export function registerMovementUnits({game, hooks, config, grid, register}) {
  if (game.system.id !== 'dnd5e') return;
  let enabled = true;
  register('movementUnits', {
    name: 'VESPER.MovementUnits', hint: 'VESPER.MovementUnitsHint',
    scope: 'client', config: true, type: Boolean, default: true,
    onChange(value) {
      enabled = value;
      const hud = globalThis.ui?.ARGON?.components?.movement;
      if (hud?.element?.isConnected) hud.updateMovement?.();
    }
  });
  const env = {
    config, grid, enabled: () => enabled,
    get userId() { return game.user?.id; },
    convert: (...args) => game.dnd5e.utils.convertLength(...args)
  };
  // Run before Argon's ready hook, regardless of module load order.
  hooks.once('setup', () => {
    enabled = game.settings.get('vesper-ui', 'movementUnits') !== false;
    if (game.modules?.get('enhancedcombathud-dnd5e')?.active) installArgon(config.ARGON?.CORE?.CoreHud, env);
  });
  hooks.once('ready', () => installRuler(config.Token?.rulerClass, env));
}
