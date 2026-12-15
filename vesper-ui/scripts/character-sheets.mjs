const ID = 'vesper-ui';
const ROOT = 'modules/vesper-ui/templates/character';
const installed = new WeakMap();
const PARTIALS = ['inventory-list','column','activity','traits','fieldlist','effect-row'].map(name => `${ROOT}/${name}.hbs`);

export function characterPortrait(actor) {
  const src = actor.img || 'icons/svg/mystery-man.svg';
  return {src, path: 'img', action: 'editImage', type: 'image', token: false,
    isVideo: /\.(?:webm|mp4|ogg)(?:$|[?#])/i.test(src)};
}

export function characterSheetSupported(system) {
  return system?.id === 'dnd5e' && Number(String(system.version).split('.')[0]) === 6;
}

export function quickHitPoints(actor, field, raw) {
  if (!['value', 'temp'].includes(field)) throw new Error('Campo PF non valido.');
  const value = Number(raw);
  const hp = actor.system.attributes.hp;
  const max = field === 'value' ? Number(hp.effectiveMax ?? hp.max) : 999999;
  if (String(raw).trim() === '' || !Number.isInteger(value) || value < 0 || value > max) {
    throw new Error(`Inserisci PF interi da 0 a ${max}.`);
  }
  return { [`system.attributes.hp.${field}`]: value };
}

/** Extend the installed system sheet, retaining its activities, forms and advancement manager. */
export function createCharacterSheet(Native, {game, setStyle, notify = message => ui.notifications.warn(message)}) {
  return class VesperCharacterSheet extends Native {
    static DEFAULT_OPTIONS = {
      classes: ['vesper-character-sheet'],
      position: {width: 920, height: 980},
      actions: {
        vesperLegacy: function () { return setStyle('legacy'); }
      }
    };

    // Own every layout; the native class still prepares data and handles document actions.
    static PARTS = (() => {
      const parts = {};
      for (const key of ['header','tabs','abilityScores',...Object.keys(Native.PARTS).filter(key => !['header','tabs','abilityScores'].includes(key))]) {
        parts[key] = {...Native.PARTS[key], classes: [], template: `${ROOT}/${key}.hbs`,
          templates: [...(Native.PARTS[key]?.templates ?? []), ...PARTIALS]};
      }
      return parts;
    })();

    constructor(options = {}) {
      super({...options, position: {
        width: Math.min(920, (globalThis.innerWidth || 980) - 24),
        height: Math.min(980, (globalThis.innerHeight || 1040) - 36),
        ...options.position
      }});
    }

    async _preparePartContext(partId, context, options) {
      context = await super._preparePartContext(partId, context, options);
      if (this.actor.limited) return context;
      if (partId === 'features') context.vesperShowExperience = game.settings.get('dnd5e', 'levelingMode') !== 'noxp';
      if (partId === 'details') {
        context.vesperTraits = [
          ['senses','DND5E.Senses',context.senses,'senses'],
          ['dr','DND5E.Resistances',context.traits?.dr],['di','DND5E.Immunities',context.traits?.di],
          ['ci','DND5E.TRAIT.Condition.Immunity.title',context.traits?.ci],['dv','DND5E.Vulnerabilities',context.traits?.dv],
          ['dm','DND5E.DamageModification.Label',context.traits?.dm],['armor','DND5E.Armor',context.traits?.armor],
          ['weapon','TYPES.Item.weaponPl',context.traits?.weapon],['languages','DND5E.Languages',context.traits?.languages]
        ].map(([key,label,values,config])=>({key,label,values:values??[],config})).filter(trait=>context.editable||trait.values.length);
      }
      if (partId !== 'header') return context;
      const hp = this.actor.system.attributes.hp;
      const movement = this.actor.system.attributes.movement;
      const speeds = Object.values(movement.speeds ?? {}).map(Number).filter(Number.isFinite);
      const max = Number(hp.effectiveMax ?? hp.max ?? 0);
      context.vesper = {
        canEdit: this.isEditable,
        portrait: characterPortrait(this.actor),
        species: this.actor.system.details.race?.name || '',
        maxHp: max,
        hpPercent: max > 0 ? Math.max(0, Math.min(100, 100 * Number(hp.value) / max)) : 0,
        speed: Math.max(0, ...speeds),
        units: CONFIG.DND5E.movementUnits?.[movement.units]?.abbreviation || movement.units || '',
        editLabel: game.i18n.localize(context.editable ? 'DND5E.SheetModePlay' : 'DND5E.SheetModeEdit')
      };
      return context;
    }

    async _onRender(context, options) {
      await super._onRender(context, options);
      const root = this.element;
      const body = root.querySelector('.sheet-body');
      const abilities = root.querySelector('.vsp-abilities');
      if (body && abilities && abilities.parentElement !== body) body.prepend(abilities);
      for (const input of root.querySelectorAll('[data-vesper-hp]')) {
        if (input.dataset.vesperBound) continue;
        input.dataset.vesperBound = 'true';
        input.addEventListener('keydown', event => {
          if (!['Enter', 'Escape'].includes(event.key)) return;
          event.preventDefault();
          event.stopPropagation();
          if (event.key === 'Escape') input.value = this.actor.system.attributes.hp[input.dataset.vesperHp] ?? 0;
          input.blur();
        });
        input.addEventListener('change', async event => {
          event.stopPropagation();
          if (!this.isEditable) return;
          try {
            const update = quickHitPoints(this.actor, input.dataset.vesperHp, input.value);
            input.disabled = true;
            await this.actor.update(update);
          } catch (error) {
            input.value = this.actor.system.attributes.hp[input.dataset.vesperHp] ?? 0;
            notify(error.message);
          } finally { if (input.isConnected) input.disabled = !this.isEditable; }
        });
      }
    }
  };
}

/** Per-user routing without modifying core.sheetClass or other players' actors. */
export function installCharacterSheetRouting({Actor, Native, Vesper, enabled, preference, actors = () => []}) {
  if (installed.has(Actor)) return installed.get(Actor);
  const original = Actor.prototype._getSheetClass;
  if (typeof original !== 'function') throw new Error('API delle schede Foundry non disponibile.');
  const seen = new Set();
  const choose = function (legacy) {
    if (this.type !== 'character') return legacy;
    seen.add(this);
    return enabled() && preference() === 'vesper' && !this.limited ? Vesper : legacy;
  };
  if (globalThis.libWrapper?.register && Actor === globalThis.CONFIG?.Actor?.documentClass) {
    globalThis.libWrapper.register(ID, 'CONFIG.Actor.documentClass.prototype._getSheetClass', function (wrapped, ...args) {
      return choose.call(this, wrapped(...args));
    }, 'WRAPPER');
  } else {
    Actor.prototype._getSheetClass = function (...args) {return choose.call(this, original.apply(this, args));};
  }
  let pending = Promise.resolve();
  const refresh = () => {
    pending = pending.catch(() => {}).then(async () => {
      for (const actor of actors()) if (actor?.type === 'character') seen.add(actor);
      for (const actor of seen) {
        const old = actor._sheet;
        if (!old || old.constructor === actor._getSheetClass()) continue;
        const reopen = old.rendered;
        const closed = await old.close();
        if (closed === false || old.rendered) continue;
        if (actor._sheet === old) actor._sheet = null;
        if (reopen) actor.sheet?.render({force: true});
      }
    });
    return pending;
  };
  const state = {refresh, Native, Vesper};
  installed.set(Actor, state);
  return state;
}

export function registerCharacterSheets({game, hooks, config, register}) {
  const supported = characterSheetSupported(game.system);
  let routing;
  const preference = () => game.user?.getFlag(ID, 'characterSheetStyle') === 'legacy' ? 'legacy' : 'vesper';
  const refresh = () => routing?.refresh().catch(error => console.error('Vesper | Sheet switch failed', error));
  const setStyle = async value => {
    if (!['legacy', 'vesper'].includes(value)) return;
    if (game.user.getFlag(ID, 'characterSheetStyle') !== value) await game.user.setFlag(ID, 'characterSheetStyle', value);
    if (game.settings.get(ID, 'characterSheetStyle') !== value) await game.settings.set(ID, 'characterSheetStyle', value);
    await refresh();
  };
  register('characterSheetsEnabled', {
    name: 'Schede personaggio Vesper · alpha',
    hint: 'D&D 5e 6.x: abilita la nuova scheda dei PG in questo mondo. Ogni giocatore può scegliere Legacy. Gli altri sistemi e i PNG mantengono le schede native.',
    scope: 'world', config: supported, type: Boolean, default: false, onChange: refresh
  });
  register('characterSheetStyle', {
    name: 'La mia scheda personaggio',
    hint: 'Preferenza personale, salvata sul tuo utente. Vesper richiede l’abilitazione del GM. Riapre le schede già aperte.',
    scope: 'client', config: supported, type: String, choices: {vesper: 'Vesper', legacy: 'Legacy'},
    default: 'vesper', onChange: setStyle
  });
  if (!supported) return;
  hooks.once('ready', async () => {
    const Native = globalThis.dnd5e?.applications?.actor?.CharacterActorSheet;
    if (!Native || !config.Actor?.documentClass) {
      console.warn('Vesper | D&D CharacterActorSheet is unavailable; using native sheets.');
      return;
    }
    const enabled = () => Boolean(game.settings.get(ID, 'characterSheetsEnabled'));
    const Vesper = createCharacterSheet(Native, {game, setStyle});
    globalThis.foundry?.applications?.apps?.DocumentSheetConfig?.registerSheet(config.Actor.documentClass, ID, Vesper, {
      types: ['character'], label: 'Vesper · D&D 5e', canBeDefault: false, canConfigure: false, makeDefault: false
    });
    routing = installCharacterSheetRouting({Actor: config.Actor.documentClass, Native, Vesper, enabled, preference,
      actors: () => [...(game.actors?.contents ?? []), ...(globalThis.canvas?.tokens?.placeables ?? []).map(token => token.actor)]});
    // Client settings are shared by browsers; the User flag keeps each player's choice independent.
    if (game.settings.get(ID, 'characterSheetStyle') !== preference()) {
      await game.settings.set(ID, 'characterSheetStyle', preference());
    }
    hooks.on('updateUser', (user, changes) => {
      if (user.id === game.user.id && changes.flags?.[ID]?.characterSheetStyle) refresh();
    });
    hooks.on('renderApplicationV2', (app, element) => {
      if (!enabled() || !(app instanceof Native) || app instanceof Vesper || app.actor?.limited) return;
      const header = element?.querySelector?.('.window-header');
      if (!header || header.querySelector('[data-vesper-sheet-choice]')) return;
      const button = document.createElement('button');
      button.type = 'button';button.textContent = 'Vesper';button.className = 'header-control always-interactive';
      button.dataset.vesperSheetChoice = 'vesper';button.title = 'Usa la scheda Vesper per il mio utente';
      button.addEventListener('click', event => {event.stopPropagation();setStyle('vesper').catch(console.error);});
      header.querySelector('[data-action="close"]')?.before(button);
    });
    await refresh();
  });
}
