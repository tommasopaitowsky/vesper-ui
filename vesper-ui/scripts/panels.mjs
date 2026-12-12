import { element, icon, avatar } from './ui.mjs';
import { difficultyCard } from './difficulty-ui.mjs';
import { bindDocumentDrag } from './document-drag.mjs';
import {parseInitiative} from './manual-initiative.mjs';

const TABS = [
  ['actors', 'Personaggi', 'people'], ['journal', 'Diari', 'book'],
  ['items', 'Oggetti', 'bag'], ['packs', 'Compendi', 'library'],
  ['combat', 'Combattimento', 'swords']
];

function directoryTree(entries, folders, query, sorting) {
  const root = { children:[], entries:[], sorting };
  const nodes = new Map(folders.map(folder => [folder.id, { folder:{...folder}, children:[], entries:[], sorting:folder.sorting || 'a' }]));
  // Keep orphaned or malformed folders usable without changing Foundry data.
  for (const [id,node] of nodes) {
    const seen = new Set([id]); let parentId = node.folder.parentId;
    while (parentId && nodes.has(parentId)) {
      if (seen.has(parentId)) { node.folder.parentId = null; break; }
      seen.add(parentId); parentId = nodes.get(parentId).folder.parentId;
    }
  }
  for (const node of nodes.values()) (nodes.get(node.folder.parentId) || root).children.push(node);
  for (const entry of entries) (nodes.get(entry.folderId) || root).entries.push(entry);
  function prepare(node, ancestors = []) {
    const path = node.folder ? [...ancestors, node.folder.name] : ancestors;
    const trail = path.join(' / ').toLocaleLowerCase();
    const children = node.children.map(child => prepare(child, path)).filter(child => !query || child.count || child.children.length || child.path.toLocaleLowerCase().includes(query));
    children.sort((a,b) => (node.sorting === 'm' ? (a.folder.sort || 0) - (b.folder.sort || 0) : 0) || a.folder.name.localeCompare(b.folder.name));
    const documents = node.entries.filter(entry => !query || `${entry.name} ${entry.subtitle || ''} ${trail}`.toLocaleLowerCase().includes(query));
    documents.sort((a,b) => (node.sorting === 'm' ? (a.sort || 0) - (b.sort || 0) : 0) || a.name.localeCompare(b.name));
    return { ...node, children, entries:documents, path:path.join(' / '), count:documents.length + children.reduce((sum,child) => sum + child.count, 0) };
  }
  return prepare(root);
}

/** Tactical workspace. Hosts provide documents already filtered for this user. */
export function createWorkspace(root, adapter) {
  const abort = new AbortController();
  const { signal } = abort;
  const panel = element('aside', 'v-workspace');
  panel.setAttribute('aria-label', 'Pannelli della modalità Tattica');
  panel.innerHTML = `<nav class="v-work-tabs" role="tablist" aria-label="Biblioteca e combattimento">${TABS.map(([id,label,glyph]) => `<button type="button" role="tab" id="v-work-tab-${id}" data-work-tab="${id}" aria-label="${label}" title="${label}" aria-controls="v-work-content" aria-selected="${id === 'actors'}" tabindex="${id === 'actors' ? 0 : -1}" ${id === 'combat' ? 'hidden' : ''}>${icon(glyph)}</button>`).join('')}</nav><header class="v-work-heading"><div><p class="v-eyebrow">IL TUO MONDO</p><h2>Personaggi</h2></div><span class="v-work-count"></span></header><form class="v-work-search" role="search"><label class="v-sr-only" for="v-work-query">Cerca nel pannello</label><input id="v-work-query" type="search" placeholder="Cerca per nome o cartella…" autocomplete="off"><span aria-hidden="true">⌕</span></form><button type="button" class="v-work-back" hidden>← Tutti i compendi</button><div id="v-work-content" class="v-work-content" role="tabpanel" aria-labelledby="v-work-tab-actors"></div><footer class="v-work-footer"><button type="button" class="v-work-native">Gestione completa ${icon('arrow')}</button></footer>`;
  root.append(panel);
  const storyClose=element('button','v-icon-button v-work-close');storyClose.type='button';storyClose.setAttribute('aria-label','Chiudi Journal narrativo');storyClose.innerHTML=icon('close');panel.append(storyClose);
  const combatButton = element('button', 'v-icon-button v-combat-shortcut');
  combatButton.type = 'button'; combatButton.dataset.workCombat = ''; combatButton.hidden = true;
  combatButton.title = 'Combattimento'; combatButton.setAttribute('aria-label', 'Apri combattimento'); combatButton.innerHTML = icon('swords');
  const dock = root.querySelector('.v-dock'); dock.insertBefore(combatButton, dock.querySelector('.v-dock-divider'));
  const content = panel.querySelector('.v-work-content');
  const search = panel.querySelector('#v-work-query');
  let tab = 'actors';
  let pack;
  let entries = [];
  let folders = [];
  let sorting = 'a';
  const expanded = new Map();
  try {
    const saved = adapter.folderStateKey && JSON.parse(localStorage.getItem(adapter.folderStateKey) || '[]');
    if (Array.isArray(saved)) for (const row of saved) {
      if (Array.isArray(row) && typeof row[0] === 'string' && Array.isArray(row[1])) expanded.set(row[0], new Set(row[1].filter(id => typeof id === 'string')));
    }
  } catch { /* Folder expansion also works when storage is unavailable. */ }
  let limit = 100;
  let revision = 0;
  let encounterId;
  let disposed = false;
  let busy = false;
  let initiativeEdit;
  let renderingCombat=false;
  const errorMessage = error => adapter.notify?.(error.message || 'Impossibile completare l’operazione.');
  const empty = text => element('p', 'v-work-empty', text);

  function show() {
    root.classList.remove('hide-workspace');
    if(root.classList.contains('has-native-chat')&&root.classList.contains('is-tactical')&&matchMedia('(max-width:850px)').matches){root.classList.add('hide-journal');root.querySelector('.v-dock [data-action=journal]').setAttribute('aria-pressed','false');}
  }
  function closeStory(){root.classList.remove('show-story-library');}
  function openStory(){root.classList.add('show-story-library');return select('journal');}
  function toggle() {
    if(!root.classList.contains('is-tactical')){if(root.classList.contains('show-story-library'))closeStory();else openStory();}
    else if(root.classList.contains('has-native-chat')&&!root.classList.contains('hide-journal')&&matchMedia('(max-width:850px)').matches)show();
    else root.classList.toggle('hide-workspace');
  }
  storyClose.addEventListener('click',closeStory,{signal});

  async function select(next, nextPack) {
    initiativeEdit=undefined;
    tab = next; pack = nextPack; search.value = ''; limit = 100; show(); await refresh();
  }

  function entryRow(entry) {
      const entryTab = tab, entryPack = pack?.id;
      const row = element('button', 'v-work-entry'); row.type = 'button';
      row.dataset.entryId = entry.id;
      const picture = element('span', 'v-work-picture');
      if (entry.image) avatar(picture, entry.image, entry.name);
      else picture.innerHTML = icon(TABS.find(([id]) => id === tab)?.[2] || 'diamond');
      const text = element('span', 'v-work-entry-text');
      text.append(element('strong', '', entry.name), element('small', '', entry.subtitle || ''));
      const arrow = element('span', 'v-work-entry-arrow'); arrow.innerHTML = icon('arrow');
      row.append(picture, text, arrow);
      if (entry.kind !== 'pack' && adapter.dragData) bindDocumentDrag(row, {
        data:() => adapter.dragData(entryTab, entry.id, entryPack), notify:adapter.notify, signal
      });
      row.addEventListener('click', async () => {
        try {
          if (entry.kind === 'pack') await select('packs', { id:entry.id, name:entry.name });
          else await adapter.open(entryTab, entry.id, entryPack);
        } catch (error) { errorMessage(error); }
      }, { signal });
      return row;
  }

  function renderEntries() {
    const query = search.value.trim().toLocaleLowerCase();
    const tree = directoryTree(entries, folders, query, sorting);
    const context = `${tab}:${pack?.id || 'world'}`;
    if (!expanded.has(context)) expanded.set(context, new Set(folders.filter(folder => folder.expanded).map(folder => folder.id)));
    const opened = expanded.get(context);
    panel.querySelector('.v-work-count').textContent = String(tree.count);
    content.replaceChildren();
    if (!tree.children.length && !tree.entries.length) { content.append(empty(query ? 'Nessun risultato per questa ricerca.' : 'Nessun contenuto accessibile in questa sezione.')); return; }
    function renderBranch(target, node) {
      for (const child of node.children) {
        const details = element('details', 'v-folder');
        details.dataset.folderId = child.folder.id;
        if (child.folder.color && CSS.supports('color', child.folder.color)) details.style.setProperty('--v-folder-color', child.folder.color);
        else details.style.setProperty('--v-folder-color', 'var(--v-accent)');
        const summary = element('summary', 'v-folder-heading');
        const chevron = element('span', 'v-folder-chevron'); chevron.innerHTML = icon('chevron');
        const glyph = element('span', 'v-folder-icon'); glyph.innerHTML = icon('folder');
        summary.append(chevron, glyph, element('strong', '', child.folder.name), element('small', 'v-folder-count', String(child.count)));
        const body = element('div', 'v-folder-content');
        let populated = false;
        const fill = () => { if (!populated) { populated = true; if (!child.children.length && !child.entries.length) body.append(empty('Cartella vuota.')); else renderBranch(body, child); } };
        details.open = Boolean(query) || opened.has(child.folder.id);
        let lastOpen = details.open;
        if (details.open) fill();
        const remember = open => {
          if (query || search.value.trim()) return;
          const wasOpen = opened.has(child.folder.id);
          if (open) opened.add(child.folder.id); else opened.delete(child.folder.id);
          if (wasOpen === open) return;
          try { if (adapter.folderStateKey) localStorage.setItem(adapter.folderStateKey, JSON.stringify([...expanded].map(([key,ids]) => [key,[...ids]]))); } catch { /* Session state remains available. */ }
        };
        summary.addEventListener('click', event => { if (!event.defaultPrevented) { const opening = !details.open; remember(opening); if (opening) fill(); } }, { signal });
        details.addEventListener('toggle', () => {
          if (!details.isConnected) return;
          if (details.open) fill();
          if (details.open === lastOpen) return;
          lastOpen = details.open;
          // Search expands matching paths temporarily; it keeps saved choices.
          remember(details.open);
        }, { signal });
        details.append(summary, body); target.append(details);
      }
      for (const entry of node.entries.slice(0, limit)) target.append(entryRow(entry));
      if (node.entries.length > limit) {
        const more = element('button', 'v-work-more', `Mostra altri · ${node.entries.length - limit}`);
        more.type = 'button'; more.addEventListener('click', () => { limit += 100; renderEntries(); }, { signal }); target.append(more);
      }
    }
    renderBranch(content, tree);
  }

  function command(label, action, id, className = '', combatId) {
    const button = element('button', `v-combat-command ${className}`, label); button.type = 'button'; button.disabled = busy;
    button.addEventListener('click', async () => {
      if (busy) return;
      busy = true; panel.setAttribute('aria-busy', 'true');
      for (const control of content.querySelectorAll('button')) control.disabled = true;
      try { await adapter.combatAction(action, id, combatId); }
      catch (error) { errorMessage(error); }
      finally { busy = false; panel.removeAttribute('aria-busy'); if (!disposed) await refresh(); }
    }, { signal });
    return button;
  }

  function focusInitiative(id,editor=false,selection){
    queueMicrotask(()=>{
      if(disposed||tab!=='combat')return;
      if(editor?initiativeEdit?.id!==id:Boolean(initiativeEdit))return;
      const row=content.querySelector(`[data-combatant-id="${CSS.escape(id)}"]`);
      const target=row?.querySelector(editor?'.v-initiative-input':'button.v-initiative-value');
      if(!target||target.disabled)return;
      target.focus({preventScroll:true});
      if(editor){if(selection)target.setSelectionRange(selection.start,selection.end);else target.select();}
    });
  }

  async function saveInitiative(edit){
    if(busy||initiativeEdit!==edit||edit.pending)return;
    let value;
    try{value=parseInitiative(edit.text);}
    catch(error){
      edit.error=error.message;errorMessage(error);
      const input=content.querySelector('.v-initiative-input');input?.setAttribute('aria-invalid','true');if(input)input.title=error.message;focusInitiative(edit.id,true);return;
    }
    if(value===edit.original){initiativeEdit=undefined;await refresh();focusInitiative(edit.id);return;}
    edit.pending=true;busy=true;panel.setAttribute('aria-busy','true');
    for(const control of content.querySelectorAll('button,input'))control.disabled=true;
    try{
      await adapter.setInitiative(edit.combatId,edit.id,value,edit.original);
      if(initiativeEdit===edit)initiativeEdit=undefined;
    }catch(error){edit.error=error.message;errorMessage(error);}
    finally{
      edit.pending=false;busy=false;panel.removeAttribute('aria-busy');
      if(!disposed){await refresh();focusInitiative(edit.id,initiativeEdit===edit);}
    }
  }

  function initiativeControl(encounter,fighter){
    const editable=encounter.canManage&&Boolean(adapter.setInitiative);
    const editing=editable&&initiativeEdit?.combatId===encounter.id&&initiativeEdit.id===fighter.id;
    if(editing){
      const edit=initiativeEdit;
      const hint='Invio o clic fuori per salvare · Escape per annullare · vuoto rimuove l’iniziativa';
      const input=element('input','v-initiative-input');input.type='text';input.inputMode='decimal';input.value=edit.text;input.disabled=busy;
      input.setAttribute('aria-label',`Iniziativa di ${fighter.name}`);input.setAttribute('aria-invalid',String(Boolean(edit.error)));
      input.title=edit.error||hint;
      input.addEventListener('input',()=>{edit.text=input.value;edit.error=undefined;input.title=hint;input.setAttribute('aria-invalid','false');},{signal});
      input.addEventListener('keydown',async event=>{
        if(!['Enter','Escape'].includes(event.key))return;
        event.preventDefault();event.stopPropagation();
        if(event.key==='Enter')await saveInitiative(edit);
        else if(!edit.pending){initiativeEdit=undefined;await refresh();focusInitiative(fighter.id);}
      },{signal});
      input.addEventListener('blur',()=>{if(!renderingCombat&&input.isConnected&&initiativeEdit===edit&&!edit.pending)saveInitiative(edit);},{signal});
      const wrapper=element('span','v-initiative-editor'),actions=element('span','v-initiative-touch-actions');
      for(const [label,glyph,save]of [['Salva iniziativa','check',true],['Annulla modifica iniziativa','close',false]]){
        const button=element('button');button.type='button';button.disabled=busy;button.setAttribute('aria-label',label);button.title=label;button.innerHTML=icon(glyph);
        button.addEventListener('pointerdown',event=>event.preventDefault(),{signal});
        button.addEventListener('click',async event=>{event.stopPropagation();if(save)await saveInitiative(edit);else if(!edit.pending){initiativeEdit=undefined;await refresh();focusInitiative(fighter.id);}},{signal});actions.append(button);
      }
      wrapper.append(input,actions);return wrapper;
    }
    const control=element(editable?'button':'span','v-initiative-value',Number.isFinite(fighter.initiative)?String(fighter.initiative):'—');
    control.setAttribute('aria-label',editable?`Modifica iniziativa di ${fighter.name}`:`Iniziativa ${fighter.initiative??'da tirare'}`);
    if(editable){
      control.type='button';control.disabled=busy;control.title=`Modifica iniziativa di ${fighter.name}`;
      control.addEventListener('click',async()=>{
        if(busy)return;
        initiativeEdit={combatId:encounter.id,id:fighter.id,original:fighter.initiative??null,text:Number.isFinite(fighter.initiative)?String(fighter.initiative):''};
        await refresh();focusInitiative(fighter.id,true);
      },{signal});
    }
    return control;
  }

  function renderCombat(encounter) {
    renderingCombat=true;
    try{
    const focused=content.contains(document.activeElement)&&document.activeElement?.classList.contains('v-initiative-input');
    const focusedValue=content.contains(document.activeElement)&&document.activeElement?.matches('button.v-initiative-value')?document.activeElement.closest('[data-combatant-id]')?.dataset.combatantId:null;
    const selection=focused?{start:document.activeElement.selectionStart,end:document.activeElement.selectionEnd}:null;
    if(initiativeEdit&&(!encounter?.canManage||encounter.id!==initiativeEdit.combatId||!encounter.combatants.some(fighter=>fighter.id===initiativeEdit.id)))initiativeEdit=undefined;
    content.replaceChildren(); panel.querySelector('.v-work-count').textContent = '';
    if (!encounter) { content.append(empty('Nessun incontro attivo.')); return; }
    const round = element('div', 'v-combat-round');
    round.append(element('span', 'v-eyebrow', encounter.started ? 'IN CORSO' : 'PREPARAZIONE'), element('strong', '', encounter.started ? `Round ${encounter.round}` : 'L’incontro ha inizio'));
    round.append(element('p', '', encounter.started ? encounter.currentName ? `Turno di ${encounter.currentName}` : 'Turno in corso' : 'Tira le iniziative, poi avvia il combattimento.'));
    if(encounter.canManage&&adapter.setInitiative)round.append(element('p','v-initiative-guide','Clicca un’iniziativa per modificarla. Invio salva · Escape annulla.'));
    content.append(round);
    if (encounter.difficulty) content.append(difficultyCard(encounter.difficulty));
    const list = element('ol', 'v-combat-list');
    for (const fighter of encounter.combatants) {
      const row = element('li', `v-combatant${fighter.current ? ' is-current' : ''}${fighter.defeated ? ' is-defeated' : ''}`);
      row.dataset.combatantId=fighter.id;
      if (fighter.current) row.setAttribute('aria-current', 'true');
      const main = element('button', 'v-combatant-main'); main.type = 'button'; main.disabled = !fighter.canOpen || busy;
      const image = element('span', 'v-avatar'); avatar(image, fighter.image, fighter.name);
      const text = element('span', 'v-person-text'); text.append(element('strong', '', fighter.name), element('small', '', fighter.defeated ? 'Fuori combattimento' : fighter.hidden ? 'Nascosto ai giocatori' : fighter.current ? 'Turno corrente' : 'In attesa'));
      main.append(image, text); main.addEventListener('click', async () => { try { await adapter.combatAction('sheet', fighter.id); } catch (error) { errorMessage(error); } }, { signal });
      row.append(main);
      row.append(initiativeControl(encounter,fighter));
      if (fighter.canRoll) {
        const roll = command('Tira', 'initiative', fighter.id, 'v-combat-roll'); roll.title = `Tira iniziativa per ${fighter.name}`; roll.setAttribute('aria-label', roll.title); row.append(roll);
      }
      if(encounter.canManage){
        const remove=command('', 'remove',fighter.id,'v-combat-remove',encounter.id);
        remove.innerHTML=icon('close');remove.title=`Rimuovi ${fighter.name} dall’incontro`;remove.setAttribute('aria-label',remove.title);row.append(remove);
      }
      list.append(row);
    }
    if (!encounter.combatants.length) list.append(empty('Nessun partecipante visibile.'));
    content.append(list);
    if(focused&&initiativeEdit)focusInitiative(initiativeEdit.id,true,selection);
    else if(focusedValue)focusInitiative(focusedValue);
    if (encounter.canManage) {
      const controls = element('div', 'v-combat-controls');
      controls.append(command('Tira iniziative', 'roll-all'));
      if (encounter.started) {
        const turns = element('div', 'v-combat-turns'); turns.append(command('← Precedente', 'previous'), command('Prossimo →', 'next')); controls.append(turns, command('Termina incontro', 'end', undefined, 'v-combat-end'));
      } else {
        const start = command('Avvia combattimento', 'start'); start.disabled = busy || !encounter.combatants.length; controls.append(start);
      }
      controls.append(command('Cancella incontro','cancel',undefined,'v-combat-cancel',encounter.id));
      content.append(controls);
    }
    }finally{renderingCombat=false;}
  }

  async function refresh() {
    if (disposed) return;
    const ticket = ++revision;
    const encounter = adapter.combat?.();
    const newId = encounter?.id;
    panel.querySelector('[data-work-tab=combat]').hidden = !encounter;
    combatButton.hidden = !encounter;
    // A new encounter gets its own tab without switching Story to Tactical.
    if (newId !== encounterId) {
      initiativeEdit=undefined;
      if(root.classList.contains('show-story-library')&&!root.classList.contains('is-tactical'))tab='journal';
      else if (newId) tab = 'combat'; else if (tab === 'combat') tab = 'actors';
      pack = undefined; search.value = ''; encounterId = newId;
    }
    const label = pack?.name || TABS.find(([id]) => id === tab)[1];
    const story=root.classList.contains('show-story-library')&&!root.classList.contains('is-tactical');
    storyClose.hidden=!story;
    panel.setAttribute('aria-label',story?'Journal narrativo':'Pannelli della modalità Tattica');
    panel.dataset.section = tab;
    panel.querySelector('.v-work-heading h2').textContent = label;
    panel.querySelector('.v-work-search').hidden = tab === 'combat';
    panel.querySelector('.v-work-back').hidden = !pack;
    content.setAttribute('aria-labelledby', `v-work-tab-${tab}`);
    for (const button of panel.querySelectorAll('[data-work-tab]')) { const active = button.dataset.workTab === tab;button.hidden=story?button.dataset.workTab!=='journal':button.dataset.workTab==='combat'&&!encounter;button.setAttribute('aria-selected', String(active)); button.tabIndex = active ? 0 : -1; }
    search.disabled = false;
    if (tab === 'combat') { renderCombat(encounter); return; }
    entries = []; folders = []; search.disabled = true;
    content.replaceChildren(empty('Caricamento…'));
    try {
      const result = await adapter.list(tab, pack?.id);
      if (ticket !== revision || disposed) return;
      entries = Array.isArray(result) ? result : result.entries;
      folders = Array.isArray(result) ? [] : result.folders || [];
      sorting = result.sorting || 'a'; search.disabled = false; renderEntries();
    } catch (error) { if (ticket === revision && !disposed) { search.disabled = false; content.replaceChildren(empty(error.message || 'Contenuti non disponibili.')); panel.querySelector('.v-work-count').textContent = ''; } }
  }

  panel.querySelector('.v-work-tabs').addEventListener('click', event => { const button = event.target.closest('[data-work-tab]'); if (button) select(button.dataset.workTab); }, { signal });
  panel.querySelector('.v-work-tabs').addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault(); const buttons = [...panel.querySelectorAll('[data-work-tab]')].filter(button => !button.hidden);
    const index = buttons.indexOf(document.activeElement); const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowLeft' ? -1 : 1) + buttons.length) % buttons.length;
    buttons[next].focus(); select(buttons[next].dataset.workTab);
  }, { signal });
  search.addEventListener('input', () => { limit = 100; renderEntries(); }, { signal });
  panel.querySelector('.v-work-search').addEventListener('submit', event => event.preventDefault(), { signal });
  panel.querySelector('.v-work-back').addEventListener('click', () => select('packs'), { signal });
  panel.querySelector('.v-work-native').addEventListener('click', () => adapter.native?.(tab), { signal });
  combatButton.addEventListener('click', () => select('combat'), { signal });
  refresh();
  return { refresh, show, toggle, select, openStory, closeStory, dispose() { disposed = true; ++revision; abort.abort(); panel.remove(); combatButton.remove(); } };
}
