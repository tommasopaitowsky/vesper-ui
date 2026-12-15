import { createHUD, field, setText, setCampaign, avatar, partyRow, sceneRow, messageCard, applyAppearance, setMode, wirePresentation, element, diceFormula } from './ui.mjs';
import { createWorkspace } from './panels.mjs';
import { createDifficultyController, difficultyTier } from './difficulty.mjs';
import { difficultyCard } from './difficulty-ui.mjs';
import {createWorldNotes} from './notes.mjs';
import {createScenePreview} from './scene-preview.mjs';
import {installInitiativeContext,markInitiative,labelInitiativeResolver} from './initiative.mjs';
import {themeDocumentWindow,clearSheetTheme} from './sheets.mjs';
import {createLevelPicker} from './levels.mjs';
import {createCombatModeController} from './combat-mode.mjs';
import {manageCombat} from './combat-management.mjs';
import {createNativeChat} from './native-chat.mjs';
import {createPlayTools,nativeToolSnapshot,activateNativeTool} from './play-tools.mjs';
import {applyNativeAppearance,clearNativeAppearance,DEFAULT_BACKGROUND,DEFAULT_ACCENT} from './theme.mjs';
import {createSceneActions,sceneCommand} from './scene-actions.mjs';
import {documentDragData,bindDocumentDrag,tokenPortrait} from './document-drag.mjs';
import {createSessionActions,sessionAvailability,sessionCommand} from './session-actions.mjs';
import {setManualInitiative} from './manual-initiative.mjs';
import {createTabletLayout} from './tablet.mjs';
import {createTouchPreferences,touchState,setTouchPreference,templateTouchTools,activateTemplateTouchTool,registerTouchSettings} from './touch-integration.mjs';
import {createNativeTouch} from './touch-native.mjs';
import {registerCharacterUnits} from './character-units.mjs';
import {registerSenseUnits} from './sense-units.mjs';
import {registerMovementUnits} from './movement-units.mjs';
import {registerCharacterSheets} from './character-sheets.mjs';

const ID = 'vesper-ui';
let hud;
let presentation;
let workspace;
let difficulty;
let lastDifficultyAlert;
let messageRevision = 0;
let notes;
let scenePreview;
let levelPicker;
let combatMode;
let nativeChat;
let playTools;
let sceneActions;
let sessionActions;
let tablet;
let touchPreferences;
let nativeTouch;
let appearanceValues;
const windowApps=new WeakMap();
const get = key => game.settings.get(ID, key);
const contents = collection => collection?.contents ?? [];

function plainText(node) {
  if (!node) return '';
  const clone = node.cloneNode(true);
  clone.querySelectorAll('script,style,[hidden],.secret:not(.revealed)').forEach(n => n.remove());
  return (clone.textContent || '').replace(/\s+/g, ' ').trim();
}

function permitted(actor) {
  return Boolean(actor && (game.user.isGM || actor.testUserPermission(game.user, 'LIMITED')));
}

function openSheet(document) {
  if (!document || !permitted(document)) return;
  const sheet = document.sheet;
  if (!sheet) return;
  if (sheet instanceof foundry.applications.api.ApplicationV2) sheet.render({ force: true });
  else sheet.render(true);
}

function renderNotes(state=notes?.state()) {
  if(!hud||!state)return;
  const input=hud.querySelector('#v-notes');if(input.value!==state.text)input.value=state.text;
  setText(hud,'notes-state',state.status);hud.querySelector('.v-notes-pane [data-action=recover-notes]').hidden=!state.recovery;
}
function campaign(changes) {
  if(!hud)return;
  const title=changes?changes.title:get('campaignTitle');
  const tagline=changes?changes.tagline:get('campaignTagline');
  setCampaign(hud,title===undefined?undefined:title||game.world.title,tagline);
}
function sheetsChanged(){
  document.querySelectorAll('.vesper-document-sheet').forEach(clearSheetTheme);
  if(!hud)return;
  for(const node of document.querySelectorAll('.application,.app'))decorateWindow(windowApps.get(node)||{},node);
}

function appearance(changes) {
  if(!appearanceValues||!changes)appearanceValues={palette:get('palette'),scale:get('scale'),vignette:get('vignette'),background:get('customBackground'),accent:get('customAccent')};
  if(changes)Object.assign(appearanceValues,changes);
  if(!hud)return;
  applyAppearance(hud,appearanceValues);applyNativeAppearance(document.body,appearanceValues);
}

function mode(value) {
  if (!hud) return;
  setMode(hud, value);
  tablet?.close(false);
  document.body.classList.toggle('vesper-story', value === 'story');
  hud.classList.remove('show-story-library');
  const panelsButton = hud.querySelector('.v-dock [data-action=native]');
  panelsButton.title = value === 'tactical' ? 'Mostra o nascondi i pannelli tattici' : 'Journal narrativo';
  panelsButton.setAttribute('aria-label', panelsButton.title);
  if(matchMedia('(max-width:850px)').matches){
    hud.classList.toggle('hide-journal',value==='tactical');
    hud.querySelector('.v-dock [data-action=journal]').setAttribute('aria-pressed',String(value!=='tactical'));
  }
  nativeChat?.refresh();playTools?.refresh();
  // Both modes keep native chrome hidden; Alt+V disables Vesper to restore it.
  if (value === 'tactical') {
    document.body.classList.remove('vesper-native-open');
    hud.querySelector('.v-dock [data-action=native]').setAttribute('aria-pressed', 'false');
    workspace?.refresh();
  }
}

function levelSnapshot(){
  const scene=canvas?.scene;
  if(!game.user.isGM||!scene||canvas.ready===false||!scene.availableLevels?.[Symbol.iterator])return null;
  return {sceneId:scene.id,selected:canvas.level?.id,levels:[...scene.availableLevels].map(level=>({id:level.id,name:level.name}))};
}
async function viewLevel(sceneId,id){
  const scene=canvas?.scene;
  if(!game.user.isGM)throw new Error('Il selettore dei livelli è riservato al GM.');
  if(canvas.ready===false||scene?.id!==sceneId)throw new Error('La scena è cambiata. Scegli un livello della mappa corrente.');
  if(![...scene.availableLevels].some(level=>level.id===id))throw new Error('Questo livello non è più disponibile.');
  await scene.view({level:id});
}
function syncCombatMode(force=false,allow,observe=false){
  return combatMode?.refresh({force,allow,observe}).catch(error=>{console.warn('Vesper | Unable to open Tactical mode.',error);presentation?.notify('Impossibile aprire automaticamente Tattica. Usa il selettore Storia / Tattica.');});
}

const directoryMap = { actors:'actors', journal:'journal', items:'items', packs:'compendium', combat:'combat' };

function folderId(folder) { return typeof folder === 'string' ? folder : folder?.id || folder?._id || null; }
function values(collection) { return collection?.contents || (Array.isArray(collection) ? collection : collection?.values ? [...collection.values()] : []); }

function directoryData(entries, source, type, sorting = 'a') {
  const folders = values(source).filter(folder => (!type || folder.type === type)&&!folder.getFlag?.(ID,'personalNotesFolder')&&!folder.flags?.[ID]?.personalNotesFolder).map(folder => ({
    id:folder.id || folder._id, name:folder.name, parentId:folderId(folder.folder),
    sort:folder.sort || 0, sorting:folder.sorting || 'a', color:folder.color ? String(folder.color) : '', expanded:Boolean(folder.expanded)
  }));
  if (game.user.isGM) return { entries, folders, sorting };
  // A folder containing only inaccessible documents must not disclose its name.
  const byId = new Map(folders.map(folder => [folder.id, folder]));
  const accessible = new Set();
  for (const entry of entries) {
    let id = entry.folderId;
    while (id && byId.has(id) && !accessible.has(id)) { accessible.add(id); id = byId.get(id).parentId; }
  }
  return { entries, folders:folders.filter(folder => accessible.has(folder.id)), sorting };
}

async function catalogue(tab, packId) {
  if (tab === 'packs') {
    if (packId) {
      const pack = game.packs.get(packId);
      if (!pack?.visible) throw new Error('Questo compendio non è accessibile.');
      const index = await pack.getIndex({ fields:['img','folder','sort'] });
      if (!pack.visible) throw new Error('Questo compendio non è più accessibile.');
      const entries = [...index.values()].map(entry => ({ id:entry._id, name:entry.name, image:entry.img, subtitle:pack.title || pack.metadata.label, folderId:folderId(entry.folder), sort:entry.sort || 0 }));
      return directoryData(entries, pack.folders || pack.metadata?.folders, undefined, pack.sortingMode || 'a');
    }
    const labels = { Actor:'Personaggi', Item:'Oggetti', JournalEntry:'Diari', Scene:'Scene', RollTable:'Tabelle', Macro:'Macro', Playlist:'Playlist', Cards:'Mazzi' };
    const entries = contents(game.packs).filter(pack => pack.visible).map(pack => ({ id:pack.collection, name:pack.title || pack.metadata.label, subtitle:labels[pack.documentName] || 'Compendio', kind:'pack', folderId:folderId(pack.folder), sort:pack.sort || 0 }));
    return directoryData(entries, game.packs.folders || game.folders, 'Compendium', game.packs.sortingMode || 'a');
  }
  const source = { actors:game.actors, journal:game.journal, items:game.items }[tab];
  const entries = contents(source).filter(document => document.visible && permitted(document)&&!document.getFlag?.(ID,'personalNotesOwner')&&!document.flags?.[ID]?.personalNotesOwner).map(document => ({
    id:document.id, name:document.name, image:document.img,
    subtitle:{ actors:'Personaggio', journal:'Diario', items:'Oggetto' }[tab], folderId:folderId(document.folder), sort:document.sort || 0
  }));
  return directoryData(entries, source?.folders || game.folders, { actors:'Actor', journal:'JournalEntry', items:'Item' }[tab], source?.sortingMode || 'a');
}

async function openCatalogue(tab, id, packId) {
  if (packId) {
    const pack = game.packs.get(packId);
    if (!pack?.visible) throw new Error('Questo compendio non è accessibile.');
    const document = await pack.getDocument(id);
    if (!pack.visible) throw new Error('Questo compendio non è più accessibile.');
    if (!permitted(document)) throw new Error('Non hai accesso a questo documento.');
    openSheet(document); return;
  }
  const document = { actors:game.actors, journal:game.journal, items:game.items }[tab]?.get(id);
  if (!document?.visible || !permitted(document)) throw new Error('Questo documento non è accessibile.');
  openSheet(document);
}

function combatSnapshot() {
  const combat = game.combat;
  if (!combat || combat.visible === false) return null;
  const turns = combat.turns || contents(combat.combatants);
  const visible = turns.filter(fighter => fighter.visible && (game.user.isGM || !fighter.hidden));
  const current = combat.started ? combat.combatant || turns[combat.turn] : null;
  return {
    id:combat.id, started:combat.started, round:combat.round, canManage:game.user.isGM, difficulty:difficulty?.read(combat),
    currentName:visible.some(fighter => fighter.id === current?.id) ? current.name : undefined,
    combatants:visible.map(fighter => ({
      id:fighter.id, name:fighter.name, image:fighter.img, initiative:fighter.initiative,
      current:combat.started && fighter.id === current?.id, defeated:fighter.isDefeated, hidden:fighter.hidden,
      canRoll:game.user.isGM || fighter.testUserPermission(game.user, 'OWNER'), canOpen:permitted(fighter.actor)
    }))
  };
}

function refreshThreat() {
  if (!hud) return;
  hud.querySelector('.v-threat-floating')?.remove();
  const state = difficulty?.read();
  const combat = game.combat;
  const tier = difficultyTier(state?.tier);
  if (!combat?.started || !tier) { if (!combat?.started) lastDifficultyAlert = undefined; return; }
  hud.append(difficultyCard({tier:tier.id},true));
  const key = `${combat.id}:${tier.id}`;
  if (lastDifficultyAlert !== key) {
    lastDifficultyAlert = key;
    presentation?.notify(`Difficoltà dello scontro: ${tier.label}`,{tone:tier.id});
  }
}

function difficultySettingsChanged() { difficulty?.schedule(); workspace?.refresh(); refreshThreat(); }

async function combatAction(action, id, combatId) {
  if(action==='remove'||action==='cancel')return manageCombat(game,action,{
    combatId,combatantId:id,
    confirm:()=>foundry.applications.api.DialogV2.confirm({
      window:{title:'Cancella incontro'},
      content:'<p>Cancellare l’intero incontro e rimuovere tutti i partecipanti dal combattimento?</p><p>Le schede dei personaggi e i token sulla mappa rimangono al loro posto.</p>',
      yes:{label:'Cancella incontro',default:false},no:{label:'Mantieni incontro',default:true},rejectClose:false
    })
  });
  const combat = game.combat;
  if (!combat || combat.visible === false) throw new Error('L’incontro non è più attivo.');
  const fighter = combat.combatants?.get(id);
  if (action === 'sheet' || action === 'initiative') {
    if (!fighter?.visible || (!game.user.isGM && fighter.hidden)) throw new Error('Questo partecipante non è accessibile.');
    if (action === 'sheet') { openSheet(fighter.actor); return; }
    if (!game.user.isGM && !fighter.testUserPermission(game.user, 'OWNER')) throw new Error('Puoi tirare soltanto l’iniziativa dei tuoi personaggi.');
    return combat.rollInitiative([id]);
  }
  if (!game.user.isGM) throw new Error('Questo comando è riservato al Gamemaster.');
  switch (action) {
    case 'start': return combat.startCombat();
    case 'next': return combat.nextTurn();
    case 'previous': return combat.previousTurn();
    case 'roll-all': return combat.rollAll();
    case 'end': return combat.endCombat();
  }
}

async function nativeTab(tab, messageId) {
  if (!hud) return;
  const application=ui[tab];
  if(!application?.renderPopout){presentation?.notify('Per questo pannello usa Alt+V per aprire l’interfaccia originale.');return;}
  let popout;
  try{popout=await application.renderPopout();}catch(error){presentation?.notify(error.message||'Impossibile aprire il pannello esteso.');return;}
  popout?.bringToFront?.();
  if (messageId) requestAnimationFrame(() => {
    const root = popout?.element||application.popout?.element;
    const entry = root?.querySelector(`[data-message-id="${CSS.escape(messageId)}"]`);
    entry?.scrollIntoView({ block: 'center', behavior: 'instant' });
  });
}

function sceneHeading() {
  if (!hud) return;
  const scene = canvas?.scene;
  setText(hud, 'chapter', game.world.title || 'IL TUO MONDO, UNA STORIA');
  setText(hud, 'scene-title', scene?.navName || scene?.name || 'La tua prossima storia');
  campaign();
  // Atmospheric copy belongs to the demo. Real games keep their own scene image.
  field(hud, 'caption').parentElement.hidden = true;
}

function party() {
  if (!hud) return;
  const list = field(hud, 'party-list');
  const scroll = list.scrollTop;
  const players = contents(game.users).filter(user => !user.isGM);
  const actors = contents(game.actors).filter(actor => actor.visible && permitted(actor) &&
    players.some(user => user.character?.id === actor.id || actor.testUserPermission(user, 'OWNER')));
  const online = new Set(players.filter(user => user.active).map(user => user.character?.id));
  actors.sort((a,b) => Number(online.has(b.id)) - Number(online.has(a.id)) || a.name.localeCompare(b.name));
  list.replaceChildren(...actors.map(actor => {
    const row = partyRow({ name:actor.name, subtitle:actor.folder?.name || 'Personaggio', image:tokenPortrait(actor), active:online.has(actor.id),
      onClick:() => { const current = game.actors.get(actor.id); if (current?.visible) openSheet(current); } });
    row.dataset.actorId = actor.id;
    bindDocumentDrag(row, { data:() => documentDragData(game, 'actors', actor.id), notify:message => presentation?.notify(message) });
    return row;
  }));
  if (!actors.length) list.append(element('p','v-work-empty','Nessun personaggio dei giocatori accessibile.'));
  list.scrollTop = scroll;
  setText(hud, 'party-count', `(${actors.length})`);
  const actor = permitted(game.user.character) ? game.user.character : null;
  setText(hud, 'player-name', actor?.name || game.user.name);
  setText(hud, 'player-detail', game.user.isGM ? 'LA STORIA È NELLE TUE MANI' : actor ? 'IL TUO PERSONAGGIO · APRI SCHEDA' : 'SCEGLI UN PERSONAGGIO NELLE IMPOSTAZIONI UTENTE');
  avatar(field(hud, 'player-avatar'), actor?.img, actor?.name || game.user.name);
}

function scenes() {
  if (!hud) return;
  const accessible = contents(game.scenes).filter(scene => game.user.isGM || scene.active || (scene.navigation && scene.testUserPermission(game.user, 'LIMITED')));
  accessible.sort((a,b) => Number(b.id === canvas?.scene?.id) - Number(a.id === canvas?.scene?.id) || (a.sort || 0) - (b.sort || 0));
  const list=field(hud,'scene-list');const scroll=list.scrollTop;
  list.replaceChildren(...accessible.map(scene => sceneRow({
    name: scene.navName || scene.name,
    subtitle: scene.id === canvas?.scene?.id ? 'SCENA IN VISTA' : 'APRI ANTEPRIMA',
    image: scene.thumb || undefined,
    active: scene.id === canvas?.scene?.id,
    onClick: () => scenePreview.show({name:scene.navName||scene.name,image:scene.background?.src,thumbnail:scene.thumb,canActivate:game.user.isGM,onView:()=>scene.view(),onActivate:()=>{if(!game.user.isGM)throw new Error('Solo il GM può mostrare una scena al gruppo.');return scene.activate();}})
  })));
  list.scrollTop=scroll;
  setText(hud,'scene-guide',`${accessible.length} scene · in vista prima, poi ordine dell’avventura. Scorri e apri un’anteprima.`);
  if (!accessible.length) field(hud, 'scene-list').append(element('p', 'v-muted', 'Nessuna scena disponibile.'));
  sceneHeading();
}

async function messages() {
  if (!hud) return;
  const root = hud;
  const revision = ++messageRevision;
  const feed = field(root, 'feed');
  const oldScroll = feed.scrollTop;
  const nearBottom = feed.scrollHeight - feed.clientHeight - oldScroll < 70;
  const visible = contents(game.messages).filter(message => message.visible).slice(-30);
  const cards = [];
  for (const message of visible) {
    if (revision !== messageRevision || root !== hud) return;
    const canRead = message.isContentVisible;
    let text = '';
    let flavor = '';
    // Foundry v14's renderer performs enrichment and permission filtering.
    // Never strip raw message.content: it can contain unrevealed GM secrets.
    if (canRead) {
      try {
        const html = await message.renderHTML();
        text = plainText(html.querySelector('.message-content'));
        flavor = plainText(html.querySelector('.flavor-text'));
      } catch (error) {
        console.warn('Vesper | Unable to summarize a chat message.', error);
        text = 'Apri questo messaggio nella chat di Foundry.';
      }
    }
    const actor = game.actors?.get(message.speaker?.actor);
    const roll = canRead && message.rolls?.length ? message.rolls[0] : null;
    cards.push(messageCard({
      name: message.speaker?.alias || message.author?.name || 'Narratore',
      time: new Intl.DateTimeFormat(game.i18n.lang || 'it', { hour: '2-digit', minute: '2-digit' }).format(new Date(message.timestamp)),
      text, flavor,
      total: roll?.total ?? undefined,
      formula: roll ? `${roll.formula}${message.rolls.length > 1 ? ` · altri ${message.rolls.length - 1} tiri nella chat` : ''}` : undefined,
      hidden: !canRead,
      private: Boolean(message.whisper?.length || message.blind),
      image: permitted(actor) ? actor.img : undefined,
      onClick: () => nativeTab('chat', message.id)
    }));
  }
  if (revision !== messageRevision || root !== hud) return;
  feed.replaceChildren(...cards);
  if (!cards.length) feed.append(element('p', 'v-muted', 'La pagina è ancora bianca. Inizia la tua storia.'));
  setText(root, 'message-count', String(cards.length).padStart(2, '0'));
  feed.scrollTop = nearBottom ? feed.scrollHeight : oldScroll;
}

function decorateWindow(app, html) {
  if(app===ui.chat)nativeChat?.refresh();
  if(app===ui.controls)playTools?.refresh();
  const node = html instanceof HTMLElement ? html : html?.[0] || app.element;
  if (node instanceof HTMLElement && node.matches('.application,.app')) {
    if(app&&Object.keys(app).length)windowApps.set(node,app);
    if(!hud)return;
    node.classList.add('vesper-window');
    themeDocumentWindow(app,node,game.system.id,get('sheetTheme'));
    labelInitiativeResolver(app,node);
    tablet?.fitWindow(app,node);
  }
}

function unmount() {
  notes?.flush();
  ++messageRevision;
  nativeTouch?.dispose();nativeTouch=undefined;
  tablet?.dispose();tablet=undefined;
  touchPreferences?.dispose();touchPreferences=undefined;
  nativeChat?.dispose();nativeChat=undefined;
  playTools?.dispose();playTools=undefined;
  sceneActions?.dispose();sceneActions=undefined;
  sessionActions?.dispose();sessionActions=undefined;
  workspace?.dispose(); workspace = undefined;
  scenePreview?.dispose();scenePreview=undefined;
  levelPicker?.dispose();levelPicker=undefined;
  presentation?.dispose(); presentation = undefined;
  hud?.remove(); hud = undefined;
  document.body.classList.remove('vesper-enabled', 'vesper-story', 'vesper-native-open');
  clearNativeAppearance(document.body);
  document.querySelectorAll('.vesper-window').forEach(node => node.classList.remove('vesper-window'));
  document.querySelectorAll('.vesper-document-sheet').forEach(clearSheetTheme);
  document.querySelectorAll('[data-vesper-initiative]').forEach(node=>{const title=node.querySelector('.window-title');if(title&&node.dataset.vesperOriginalTitle!==undefined)title.textContent=node.dataset.vesperOriginalTitle;node.querySelector('.v-initiative-subject')?.remove();delete node.dataset.vesperInitiative;delete node.dataset.vesperOriginalTitle;});
}

async function mount() {
  if (hud || !game.ready) return;
  try {
    hud = createHUD({editableCampaign:game.user.isGM});
    document.body.append(hud);
    if (matchMedia('(max-width: 850px)').matches) {
      hud.classList.add('hide-party'); hud.querySelector('.v-dock [data-action=party]').setAttribute('aria-pressed', 'false');
    }
    document.body.classList.add('vesper-enabled');
    appearance();
    mode(get('mode'));
    renderNotes();campaign();scenePreview=createScenePreview(hud);
    const id = game.system.id.toLowerCase();
    const die = id.includes('coc') || id.includes('cthulhu') ? 100 : id.includes('cyberpunk') ? 10 : 20;
    setText(hud, 'die-label', `D${die}`);
    presentation = wirePresentation(hud, {
      appearance: (key, value) => game.settings.set(ID, key, value),
      async mode(value){await game.settings.set(ID,'mode',value);mode(value);},
      async message(text) {
        // Native parser preserves /roll, whispers, roll modes and system commands.
        const result = await ui.chat.processMessage(text);
        if (result === false) throw new Error('Messaggio non inviato: controlla il comando nella chat di Foundry.');
      },
      async roll(sides, amount, modifier) {
        const roll = await new foundry.dice.Roll(diceFormula(sides, amount, modifier)).evaluate();
        await roll.toMessage({ speaker: CONFIG.ChatMessage.documentClass.getSpeaker() }, { rollMode: game.settings.get('core', 'rollMode') });
      },
      notes:text=>notes.edit(text),
      async campaign({title,tagline}){
        if(!game.user.isGM)throw new Error('Solo il GM può modificare la campagna.');
        await game.settings.set(ID,'campaignTitle',title);
        await game.settings.set(ID,'campaignTagline',tagline);
        campaign({title,tagline});
      },
      action(action, { notify, button }) {
        switch (action) {
          case 'audio': nativeTab('playlists'); break;
          case 'scenes': hud.classList.remove('hide-party','show-story-library');hud.querySelector('.v-dock [data-action=party]').setAttribute('aria-pressed','true');hud.querySelector('.v-scene-library').scrollIntoView({block:'nearest'});break;
          case 'lore': if(hud.classList.contains('is-tactical'))workspace.select('journal');else workspace.openStory();break;
          case 'save-notes': return notes.flush();
          case 'recover-notes': return notes.recover();
          case 'character': if (permitted(game.user.character)) openSheet(game.user.character); else notify('Assegna un personaggio al tuo utente per aprire la scheda.'); break;
          case 'native': {
            workspace.toggle();break;
          }
          case 'disable': return game.settings.set(ID, 'enabled', false);
        }
      },
      escape: () => {
        tablet?.close(false);
        workspace?.closeStory();
      }
    });
    workspace = createWorkspace(hud, {
      folderStateKey:`${ID}.folders.${game.world.id}.${game.user.id}`,
      list:catalogue, open:openCatalogue, dragData:(tab,id,packId) => documentDragData(game,tab,id,packId), combat:combatSnapshot, combatAction,
      setInitiative:(combatId,combatantId,value,expected)=>setManualInitiative(game,{combatId,combatantId,value,expected}),
      notify:message => presentation?.notify(message),
      native:tab => nativeTab(directoryMap[tab])
    });
    levelPicker=createLevelPicker(hud,{snapshot:levelSnapshot,view:viewLevel,notify:message=>presentation?.notify(message)});
    nativeChat=createNativeChat(hud,{application:()=>ui.chat,active:()=>hud?.classList.contains('is-tactical')});
    playTools=createPlayTools(hud,{
      snapshot:()=>nativeToolSnapshot(ui.controls,title=>game.i18n.localize?.(title)||title),
      ready:()=>canvas?.ready!==false,
      activate:async(control,tool,event)=>{if(canvas?.ready===false)throw new Error('Attendi che la mappa sia pronta.');await activateNativeTool(ui.controls,control,tool,event);},
      activated:()=>{if(tablet?.active)tablet.close(false);},
      notify:message=>presentation?.notify(message)
    });
    sceneActions=createSceneActions(hud,{
      snapshot:()=>game.user.isGM&&canvas?.scene?{sceneId:canvas.scene.id,active:canvas.scene.active,ready:canvas.ready!==false}:null,
      command:(action,id)=>sceneCommand(game,canvas,action,id),notify:message=>presentation?.notify(message)
    });
    sessionActions=createSessionActions(hud,{
      available:()=>sessionAvailability(game,foundry),command:action=>sessionCommand(game,foundry,action),
      beforeLeave:()=>notes.flush(),notify:message=>presentation?.notify(message)
    });
    touchPreferences=createTouchPreferences(hud,{snapshot:()=>touchState(game),save:(key,value)=>setTouchPreference(game,key,value),notify:message=>presentation?.notify(message)});
    tablet=createTabletLayout(hud,{
      profile:get('layout'),saveProfile:value=>game.settings.set(ID,'layout',value),
      changed:()=>nativeTouch?.refresh(),
      library:async tab=>{if(!hud.classList.contains('is-tactical')){await game.settings.set(ID,'mode','tactical');mode('tactical');}await workspace.select(tab);},
      lore:()=>hud.classList.contains('is-tactical')?workspace.select('journal'):workspace.openStory(),closeStory:()=>workspace.closeStory(),
      combat:combatSnapshot,isGM:()=>game.user.isGM,paused:()=>game.paused,
      pause:()=>{if(!game.user.isGM)throw new Error('Solo il GM può mettere il gioco in pausa.');return game.togglePause(!game.paused,{broadcast:true});},
      templateTools:()=>canvas?.ready===false?[]:templateTouchTools(ui.controls,title=>game.i18n.localize?.(title)||title),
      activateTemplate:(tool,event)=>{if(canvas?.ready===false)throw new Error('Attendi che la mappa sia pronta.');return activateTemplateTouchTool(ui.controls,tool,event);},
      fitWindows:()=>{for(const node of document.querySelectorAll('.application,.app'))tablet?.fitWindow(windowApps.get(node)||{},node);},
      notify:message=>presentation?.notify(message)
    });
    nativeTouch=createNativeTouch(hud,{game,canvas:()=>canvas,preferences:()=>touchState(game),profile:()=>tablet?.active,windowApp:node=>windowApps.get(node),closePanels:()=>tablet?.close(false),notify:message=>presentation?.notify(message),activate:async(control,tool)=>{if(canvas?.ready===false)throw new Error('Attendi che la mappa sia pronta.');if(control==='tokens')await activateNativeTool(ui.controls,control,tool);else await activateTemplateTouchTool(ui.controls,tool);}});
    for (const node of document.querySelectorAll('.application,.app')) decorateWindow(windowApps.get(node)||{}, node);
    party(); scenes(); await messages(); refreshThreat();await syncCombatMode(false,undefined,true);
  } catch (error) {
    console.error('Vesper | Unable to initialize the interface.', error);
    unmount(); ui.notifications.error('Vesper non si è avviato. L’interfaccia originale è stata ripristinata.');
  }
}

Hooks.once('init', () => {
  const register = (key, data) => game.settings.register(ID, key, data);
  registerCharacterSheets({game,hooks:Hooks,config:CONFIG,register});
  registerCharacterUnits({game,config:CONFIG,register});
  registerSenseUnits({game,hooks:Hooks,config:CONFIG,register});
  registerMovementUnits({game,hooks:Hooks,config:CONFIG,grid:()=>globalThis.canvas?.grid,register});
  registerTouchSettings(game,()=>{touchPreferences?.refresh();nativeTouch?.refresh();});
  register('enabled', { name:'VESPER.Enabled', hint:'VESPER.EnabledHint', scope:'client', config:true, type:Boolean, default:true, onChange: value => value ? mount() : unmount() });
  register('layout',{name:'Layout del dispositivo',hint:'Automatico riconosce i tablet al tocco in entrambi gli orientamenti. Puoi scegliere manualmente Desktop o Tablet.',scope:'client',config:true,type:String,choices:{auto:'Automatico',desktop:'Desktop',tablet:'Tablet'},default:'auto',onChange:value=>tablet?.setProfile(value)});
  register('palette', { name:'VESPER.Palette', hint:'VESPER.PaletteHint', scope:'client', config:true, type:String, choices:{gold:'VESPER.Gold',occult:'VESPER.Occult',neon:'VESPER.Neon',custom:'Personalizzato'}, default:'gold', onChange:palette=>appearance({palette}) });
  register('customBackground',{name:'Colore di sfondo personalizzato',hint:'Colore esadecimale, ad esempio #142120. Usato dalla tavolozza Personalizzato.',scope:'client',config:true,type:String,default:DEFAULT_BACKGROUND,onChange:background=>appearance({background})});
  register('customAccent',{name:'Colore di accento personalizzato',hint:'Colore esadecimale, ad esempio #d0b782. Usato dalla tavolozza Personalizzato.',scope:'client',config:true,type:String,default:DEFAULT_ACCENT,onChange:accent=>appearance({accent})});
  register('scale', { name:'VESPER.Scale', scope:'client', config:true, type:Number, range:{min:1,max:1.3,step:.05}, default:1, onChange:scale=>appearance({scale}) });
  register('vignette', { name:'VESPER.Vignette', scope:'client', config:true, type:Number, range:{min:0,max:.9,step:.05}, default:.65, onChange:vignette=>appearance({vignette}) });
  register('mode', { scope:'client', config:false, type:String, default:'story', choices:{story:'Storia',tactical:'Tattica'}, onChange:mode });
  register('campaignTitle',{name:'Nome della campagna',hint:'Lascia vuoto per usare il nome del mondo.',scope:'world',config:true,type:String,default:'',onChange:title=>campaign({title})});
  register('campaignTagline',{name:'Oneliner della campagna',scope:'world',config:true,type:String,default:'Una storia da vivere, insieme.',onChange:tagline=>campaign({tagline})});
  register('sheetTheme',{name:'Stile Vesper per schede e journal',hint:'Applica font, colori e divisori alle schede native di personaggi e mostri e ai journal.',scope:'client',config:true,type:Boolean,default:true,onChange:sheetsChanged});
  register('autoTactical',{name:'Tattica automatica in combattimento',hint:'Apre Tattica e il pannello Combattimento quando il primo token entra nell’incontro corrente. Puoi poi tornare liberamente a Storia.',scope:'client',config:true,type:Boolean,default:true,onChange:value=>{if(value)syncCombatMode(true,Boolean(hud));}});
  const dnd = game.system.id === 'dnd5e';
  register('difficultyEnabled', {name:'VESPER.DifficultyEnabled',hint:'VESPER.DifficultyEnabledHint',scope:'world',config:dnd,type:Boolean,default:true,onChange:difficultySettingsChanged});
  for (const [key,label,base,defaultValue,min,max] of [['Low','Facile','Bassa',100,10,400],['Moderate','Normale','Moderata',100,10,400],['High','Difficile','Alta',100,10,400],['Impossible','Impossibile','Alta personalizzata',150,105,400]]) register(`difficulty${key}`, {name:`Soglia ${label} (%)`,hint:`Percentuale della soglia ${base} D&D 2024. Le quattro soglie devono crescere in ordine.`,scope:'world',config:dnd,type:Number,range:{min,max,step:5},default:defaultValue,onChange:difficultySettingsChanged});
  game.keybindings.register(ID, 'toggle', { name:'Attiva / disattiva Vesper', hint:'Ripristina l’interfaccia nativa senza ricaricare il mondo.', editable:[{key:'KeyV',modifiers:['ALT']}], onDown:() => { game.settings.set(ID, 'enabled', !get('enabled')); return true; }, restricted:false });
});

Hooks.once('ready', async () => {
  combatMode=createCombatModeController({combat:()=>game.combat,enabled:()=>Boolean(hud&&get('autoTactical')),activate:async()=>{
    hud.classList.remove('is-immersed','hide-workspace');
    mode('tactical');await workspace?.select('combat');
  }});
  installInitiativeContext({Combatant:CONFIG.Combatant?.documentClass,Actor:CONFIG.Actor?.documentClass});
  notes=createWorldNotes({game,Journal:CONFIG.JournalEntry.documentClass,Folder:CONFIG.Folder?.documentClass,storage:localStorage,onChange:renderNotes});
  await notes.initialize();
  difficulty = createDifficultyController(game, ID, () => {workspace?.refresh();refreshThreat();});
  game.modules.get(ID).api = { toggle: () => game.settings.set(ID, 'enabled', !get('enabled')), saveNotes:()=>notes.flush(), refresh: async () => {notes.refresh();await difficulty.refresh();party();scenes();await messages();await workspace?.refresh();} };
  await difficulty.refresh();
  if (get('enabled')) await mount();
});

for (const hook of ['createChatMessage','updateChatMessage','deleteChatMessage']) Hooks.on(hook, messages);
for (const hook of ['createUser','updateUser','deleteUser','userConnected','createActor','updateActor','deleteActor']) Hooks.on(hook, () => { party(); messages(); });
for (const hook of ['createUser','updateUser','deleteUser']) Hooks.on(hook, () => sessionActions?.refresh());
for (const hook of ['createFolder','updateFolder','deleteFolder']) Hooks.on(hook, party);
for (const hook of ['canvasReady','createScene','updateScene','deleteScene']) Hooks.on(hook, scenes);
for(const hook of ['canvasReady','createLevel','updateLevel','deleteLevel','updateScene'])Hooks.on(hook,()=>levelPicker?.refresh());
Hooks.on('canvasTearDown',()=>levelPicker?.hide());
for(const hook of ['createCombat','deleteCombat','createCombatant','deleteCombatant'])Hooks.on(hook,()=>syncCombatMode());
for(const hook of ['canvasReady','updateCombat'])Hooks.on(hook,()=>syncCombatMode(false,undefined,true));
for(const hook of ['canvasReady','canvasTearDown','updateScene','updateLevel','updateUser'])Hooks.on(hook,()=>sceneActions?.refresh());
for (const hook of ['renderApplicationV2','renderApplication']) Hooks.on(hook, decorateWindow);
Hooks.on('renderChatLog',()=>nativeChat?.refresh());
for(const hook of ['renderSceneControls','canvasReady','canvasTearDown','updateUser'])Hooks.on(hook,()=>playTools?.refresh());
for (const hook of ['canvasReady','updateUser','createActor','updateActor','deleteActor','createJournalEntry','updateJournalEntry','deleteJournalEntry','createItem','updateItem','deleteItem','createFolder','updateFolder','deleteFolder','updateCompendium','createCompendium','deleteCompendium','createCombat','updateCombat','deleteCombat','createCombatant','updateCombatant','deleteCombatant']) Hooks.on(hook, () => workspace?.refresh());
Hooks.on('updateSetting', setting => { if (setting.key === 'core.compendiumConfiguration') return workspace?.refresh(); });
Hooks.on('updateSetting',setting=>{if(setting.key?.startsWith('touch-vtt.')){touchPreferences?.refresh();tablet?.refresh();nativeTouch?.refresh();}});
Hooks.on('renderTokenHUD',(app,html)=>nativeTouch?.decorateTokenHUD(app,html instanceof HTMLElement?html:html?.[0]||app.element));
for(const hook of ['renderSceneControls','canvasReady','canvasTearDown','controlToken','updateToken','deleteToken','canvasPan'])Hooks.on(hook,()=>nativeTouch?.refresh());
for(const hook of ['renderSceneControls','canvasReady','canvasTearDown','pauseGame','createCombat','updateCombat','deleteCombat','createCombatant','updateCombatant','deleteCombatant','updateUser'])Hooks.on(hook,()=>tablet?.refresh());
for (const hook of ['canvasReady','updateUser','userConnected','updateActor','createCombat','updateCombat','deleteCombat','createCombatant','updateCombatant','deleteCombatant']) Hooks.on(hook, () => {difficulty?.schedule();refreshThreat();});
Hooks.on('updateToken', (_token,changes) => {if (['disposition','actorId','hidden','delta'].some(key=>Object.hasOwn(changes,key))) difficulty?.schedule();});
for(const hook of ['createJournalEntry','updateJournalEntry','deleteJournalEntry','createJournalEntryPage','updateJournalEntryPage','deleteJournalEntryPage'])Hooks.on(hook,()=>notes?.refresh());
Hooks.on('userConnected',()=>{notes?.ensure().then(()=>notes.refresh()).catch(()=>{});});
Hooks.on('dnd5e.preRollInitiative',(actor,roll)=>markInitiative(roll,actor));
Hooks.on('dnd5e.preConfigureInitiative',(actor,config)=>markInitiative(config.data,actor));
window.addEventListener('pagehide',()=>notes?.flush());
