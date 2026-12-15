import {themeColors,DEFAULT_BACKGROUND,DEFAULT_ACCENT} from './theme.mjs';
/** Shared presentation: the preview and Foundry use the same markup and CSS. */
export const VERSION = '1.0.0-alpha.1';
export const DICE_SIDES = [4, 6, 8, 10, 12, 20, 100];

export function diceFormula(sides, amount = 1, modifier = 0) {
  if (!DICE_SIDES.includes(sides)) throw new Error('Scegli un dado disponibile.');
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 1000) throw new Error('Scegli da 1 a 1000 dadi interi.');
  if (!Number.isSafeInteger(modifier)) throw new Error('Il modificatore deve essere un numero intero.');
  return `${amount}d${sides}${modifier > 0 ? '+' : ''}${modifier || ''}`;
}

export const icons = {
  cursor: '<path d="m5 3 14 9-7 1-3 7L5 3Z M12 13l5 7"/>',
  target: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4 M12 18v4 M2 12h4 M18 12h4"/>',
  ruler: '<path d="m3 16 13-13 5 5L8 21l-5-5Z M6 13l2 2 M9 10l3 3 M12 7l2 2 M15 4l3 3"/>',
  pull: '<circle cx="8" cy="7" r="3"/><path d="M2 19v-2a6 6 0 0 1 11-3 M16 4a3 3 0 0 1 0 6 M18 14v8 m-4-4 4 4 4-4"/>',
  folder: '<path d="M3 7V5a1 1 0 0 1 1-1h5l2 3h9a1 1 0 0 1 1 1v11H3Z"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  swords: '<path d="m4 3 12 12 3 1 2 4-4-2-1-3L4 3Zm16 0L8 15l-3 1-2 4 4-2 1-3L20 3ZM5 12l7 7m7-7-7 7"/>',
  bag: '<path d="M5 8h14l2 13H3L5 8Z M8 8V6a4 4 0 0 1 8 0v2"/>',
  library: '<path d="M4 3h4v18H4z M11 3h4v18h-4z M17 4l4-1 4 17-4 1Z"/>',
  diamond: '<path d="m12 2 8 10-8 10L4 12Z"/><path d="m4 12 8-4 8 4-8 4Z M12 2v20"/>',
  dice: '<path d="m12 2 9 5v10l-9 5-9-5V7Z M3 7l9 5 9-5 M12 12v10 M7 5l10 14 M17 5 7 19"/>',
  book: '<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Z M12 5v15"/>',
  chat: '<path d="M4 4h16v12H9l-5 4Z M8 8h8 M8 12h5"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3 M16 5a3 3 0 0 1 0 6 M18 14a5 5 0 0 1 3 5"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18 M15 3v18 M3 9h18 M3 15h18"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 7"/>',
  audio: '<path d="M4 13v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="12" width="4" height="8" rx="2"/><rect x="17" y="12" width="4" height="8" rx="2"/>',
  settings: '<path d="m10 3-1 3-3 1-3 3 2 2-1 4 3 1 2 4 3-1 3 1 2-4 3-1-1-4 2-2-3-3-3-1-1-3Z"/><circle cx="12" cy="12" r="3"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  panel: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M15 3v18 M18 7h0 M18 11h0 M18 15h0"/>',
  send: '<path d="m4 4 17 8-17 8 3-8Z M7 12h14"/>',
  close: '<path d="m6 6 12 12 M18 6 6 18"/>',
  plus: '<path d="M12 5v14 M5 12h14"/>',
  arrow: '<path d="M5 12h14 m-5-5 5 5-5 5"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  moon: '<path d="M20 14A8 8 0 0 1 10 4 8 8 0 1 0 20 14Z"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  exit: '<path d="M9 4H4v16h5 M10 12h11 m-5-5 5 5-5 5"/>',
  link: '<path d="m10 13 4-4 M8 16l-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0 M16 8l2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0" transform="translate(1 0) scale(.9)"/>',
  server: '<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6.5h0 M7 17.5h0 M16 6.5h2 M16 17.5h2"/>'
};

export function icon(name, className = '') {
  return `<svg class="v-icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.diamond}</svg>`;
}

export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function createHUD({ preview = false, editableCampaign = false } = {}) {
  const root = element('section', 'vesper-root');
  root.id = 'vesper-ui';
  root.dataset.palette = 'gold';
  root.setAttribute('aria-label', 'Vesper · Interfaccia cinematica');
  // Only static strings enter innerHTML. Document names and messages use textContent.
  root.innerHTML = `
    <div class="v-vignette" aria-hidden="true"></div>
    <header class="v-masthead">
      <a class="v-brand" href="#" data-action="about" aria-label="Campagna e informazioni su Vesper">
        <span class="v-sigil">${icon('diamond')}</span><span class="v-campaign-brand"><strong data-field="campaign-title">La tua campagna</strong><small data-field="campaign-tagline">Una storia da vivere, insieme.</small></span>
      </a>
      <div class="v-scene-heading"><p class="v-eyebrow" data-field="chapter">IL TUO MONDO, UNA STORIA</p><h1 data-field="scene-title">La tua prossima storia</h1><div class="v-ornament" aria-hidden="true"><i></i><b>◇</b><i></i></div></div>
      <div class="v-session"><span class="v-session-state"><i></i>${preview ? 'ANTEPRIMA INTERATTIVA' : 'SESSIONE DI GIOCO'}</span><button class="v-icon-button" data-action="settings" title="Aspetto e preferenze" aria-label="Aspetto e preferenze">${icon('settings')}</button></div>
    </header>
    <nav class="v-mode-switch" aria-label="Modalità di visualizzazione"><button class="is-active" data-mode="story" aria-pressed="true">${icon('image')}Storia</button><button data-mode="tactical" aria-pressed="false">${icon('grid')}Tattica</button></nav>
    <aside class="v-journal v-rail" aria-label="Diario di sessione">
      <div class="v-tabs" role="tablist" aria-label="Chat e appunti"><button id="v-tab-journal" class="is-active" role="tab" aria-selected="true" aria-controls="v-journal-pane" data-tab="journal">Chat <span data-field="message-count">0</span></button><button id="v-tab-notes" role="tab" aria-selected="false" aria-controls="v-notes-pane" data-tab="notes" tabindex="-1">Appunti</button><button class="v-lore-tab" data-action="lore" title="Apri il Journal narrativo">Journal</button></div>
      <div id="v-journal-pane" class="v-journal-pane" role="tabpanel" aria-labelledby="v-tab-journal"><div class="v-feed" data-field="feed" role="log" aria-label="Messaggi di sessione" aria-live="polite" aria-relevant="additions"></div><form class="v-compose"><label class="v-sr-only" for="v-message">Messaggio o comando di tiro</label><input id="v-message" name="message" placeholder="Scrivi la tua storia…" maxlength="4000" autocomplete="off"><button type="submit" title="Invia messaggio" aria-label="Invia messaggio">${icon('send')}</button></form><p class="v-compose-hint">Una parola può cambiare ogni cosa.</p></div>
      <div id="v-notes-pane" class="v-notes-pane" role="tabpanel" aria-labelledby="v-tab-notes" hidden><label class="v-eyebrow" for="v-notes">IL TUO TACCUINO PERSONALE</label><textarea id="v-notes" placeholder="Nomi, indizi, promesse da mantenere…"></textarea><p class="v-muted" data-field="notes-state">Appunti personali · salvati nel mondo.</p><button class="v-text-button" data-action="recover-notes" hidden>Recupera appunti locali / unisci versioni</button><button class="v-text-button" data-action="save-notes">Salva ora</button></div>
    </aside>
    <aside class="v-party v-rail" aria-label="Personaggi e scene">
      <div class="v-section-title"><h2>Personaggi <span data-field="party-count"></span></h2><span aria-hidden="true">◇ ◇</span></div>
      <div class="v-party-list" data-field="party-list"></div>
      <section class="v-scene-library"><div class="v-section-title"><h2>Scene</h2><button class="v-icon-button v-small" data-action="scenes" aria-label="Vai alla galleria delle scene" title="Galleria delle scene">${icon('image')}</button></div><p class="v-scene-guide" data-field="scene-guide">Scorri per esplorare · clic per l’anteprima</p><div class="v-scene-list" data-field="scene-list" tabindex="0" aria-label="Galleria delle scene, scorribile"></div></section>
      <div class="v-session-note">${icon('moon')}<p>Ogni storia comincia<br>con qualcuno che ascolta.</p></div>
    </aside>
    <div class="v-story-caption" aria-hidden="true"><span class="v-eyebrow" data-field="location">OLTRE IL CONFINE DEL CONOSCIUTO</span><p data-field="caption">Il mondo trattiene il respiro.</p></div>
    <footer class="v-player-area"><button class="v-player" data-action="character" aria-label="Apri la tua scheda"><span class="v-player-line"></span><span class="v-main-avatar" data-field="player-avatar">${icon('diamond')}</span><span class="v-player-line"></span><span class="v-player-name" data-field="player-name">Il narratore</span><span class="v-player-detail" data-field="player-detail">LA STORIA È NELLE TUE MANI</span></button>
      <nav class="v-dock" aria-label="Comandi di gioco"><button class="v-icon-button" data-action="journal" title="Mostra o nascondi chat" aria-label="Mostra o nascondi chat" aria-pressed="true">${icon('chat')}</button><button class="v-icon-button" data-action="lore" title="Journal narrativo" aria-label="Journal narrativo">${icon('book')}</button><button class="v-icon-button" data-action="party" title="Mostra o nascondi personaggi" aria-label="Mostra o nascondi personaggi" aria-pressed="true">${icon('people')}</button><i class="v-dock-divider"></i><button class="v-dice-button" data-action="dice" aria-label="Scegli un dado" aria-expanded="false" title="Tira un dado">${icon('dice')}<span data-field="die-label">D20</span></button><i class="v-dock-divider"></i><button class="v-icon-button" data-action="audio" title="Apri playlist audio" aria-label="Apri playlist audio">${icon('audio')}</button><button class="v-icon-button" data-action="native" title="Biblioteca di Vesper" aria-label="Biblioteca di Vesper" aria-pressed="false">${icon('panel')}</button><button class="v-icon-button" data-action="immersion" title="Immersione · H" aria-label="Immersione · H">${icon('eye')}</button></nav>
      <div class="v-dice-menu" role="dialog" aria-labelledby="v-dice-title" hidden><form class="v-roll-form"><header class="v-dice-heading"><div><p class="v-eyebrow">NELLE MANI DEL DESTINO</p><h2 id="v-dice-title">Tira i dadi</h2></div><button type="button" class="v-icon-button v-small" data-action="close-dice" aria-label="Chiudi selettore dadi">${icon('close')}</button></header><div class="v-dice-types" aria-label="Tipo di dado">${DICE_SIDES.map(d => `<button type="button" data-die="${d}" aria-label="Seleziona d${d}" aria-pressed="${d === 20}">d${d}</button>`).join('')}</div><div class="v-dice-fields"><label for="v-dice-count">Quantità<input id="v-dice-count" type="number" min="1" max="1000" step="1" value="1" inputmode="numeric" required></label><label for="v-dice-modifier">Modificatore <span>+/−</span><input id="v-dice-modifier" type="number" step="1" value="0" inputmode="decimal"></label></div><div class="v-dice-confirm"><output data-field="roll-formula" aria-label="Formula del tiro" aria-live="polite">1d20</output><button type="submit" class="v-roll-submit">${icon('dice')}Tira</button></div></form></div>
    </footer>
    <div class="v-edition">VESPER <span>·</span> ${VERSION} <span class="v-edition-line"></span> CINEMATIC UI</div><div class="v-shortcuts"><kbd>H</kbd> Immersione<span>·</span><kbd>${preview ? 'ESC' : 'ALT V'}</kbd> ${preview ? 'Chiudi pannelli' : 'Ripristina Foundry'}</div>
    <button class="v-wake v-icon-button" data-action="immersion" aria-label="Mostra interfaccia" title="Mostra interfaccia · H">${icon('eye')}</button>
    <dialog class="v-dialog v-settings" aria-labelledby="v-settings-title"><div class="v-dialog-heading"><div><p class="v-eyebrow">A TUA IMMAGINE</p><h2 id="v-settings-title">Impostazioni</h2></div><button class="v-icon-button" data-action="close-dialog" aria-label="Chiudi preferenze">${icon('close')}</button></div><p class="v-dialog-intro">Piccole scelte, un mondo diverso.</p><div class="v-section-title"><h3>Tavolozza</h3><span aria-hidden="true">◇</span></div><div class="v-palette-options"><button data-palette="gold" aria-pressed="true"><i></i>Oro antico<small>Calore, mistero e avventura</small></button><button data-palette="occult" aria-pressed="false"><i></i>Verde occulto<small>Segreti oltre il velo</small></button><button data-palette="neon" aria-pressed="false"><i></i>Neon<small>La città dopo mezzanotte</small></button></div><label class="v-range-label" for="v-text-scale">Dimensione del testo <output data-field="scale-value">100%</output></label><input id="v-text-scale" type="range" min="1" max="1.3" step="0.05" value="1"><label class="v-range-label" for="v-vignette">Sfumature laterali <output data-field="vignette-value">65%</output></label><input id="v-vignette" type="range" min="0" max="0.9" step="0.05" value="0.65"><div class="v-dialog-footnote">${icon('diamond')}<span>Le preferenze riguardano solo la tua interfaccia.</span></div>${preview ? '' : `<button class="v-text-button" data-action="disable">${icon('exit')}Ripristina l’interfaccia di Foundry</button>`}</dialog>
    <dialog class="v-dialog v-detail" aria-labelledby="v-detail-title"><div class="v-dialog-heading"><div><p class="v-eyebrow" data-field="detail-kicker">VESPER · CINEMATIC UI</p><h2 id="v-detail-title" data-field="detail-title"></h2></div><button class="v-icon-button" data-action="close-dialog" aria-label="Chiudi dettaglio">${icon('close')}</button></div><div data-field="detail-body"></div></dialog>
    <div class="v-toast" role="status" aria-live="polite" hidden></div>`;
  const customPalette=element('button');customPalette.type='button';customPalette.dataset.palette='custom';customPalette.setAttribute('aria-pressed','false');customPalette.innerHTML='<i></i>Personalizzato<small>Scegli sfondo e accento</small>';root.querySelector('.v-palette-options').append(customPalette);
  const customColors=element('fieldset','v-custom-colors');customColors.hidden=true;
  customColors.innerHTML='<legend>Colori personali</legend><label for="v-background-color">Sfondo<input id="v-background-color" type="color" value="#142120"><output data-field="background-hex">#142120</output></label><label for="v-accent-color">Accento<input id="v-accent-color" type="color" value="#d0b782"><output data-field="accent-hex">#d0b782</output></label>';
  root.querySelector('.v-palette-options').after(customColors);
  if(editableCampaign) {
    const form=element('form','v-campaign-settings');
    form.innerHTML=`<div class="v-section-title"><h3>La campagna</h3><span aria-hidden="true">◇</span></div><label for="v-campaign-title">Nome della campagna<input id="v-campaign-title" maxlength="160" placeholder="Nome del mondo"></label><label for="v-campaign-tagline">Una frase per la tua storia<input id="v-campaign-tagline" maxlength="240" placeholder="Oneliner personalizzata"></label><button type="submit" class="v-text-button">Salva campagna</button><p class="v-muted">Nome e frase sono condivisi con il gruppo.</p>`;
    root.querySelector('.v-settings').append(form);
  }
  const settings=root.querySelector('.v-settings');
  const heading=settings.querySelector('.v-dialog-heading'),intro=settings.querySelector('.v-dialog-intro');
  const campaignForm=settings.querySelector('.v-campaign-settings'),disable=settings.querySelector('[data-action=disable]');
  const tabs=element('nav','v-settings-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Sezioni delle impostazioni');
  const body=element('div','v-settings-body');
  const sections=[['appearance','Aspetto'],...(editableCampaign?[['campaign','Campagna']]:[]),['session','Sessione']];
  for(const [id,label] of sections){
    const tab=element('button','',label);tab.type='button';tab.id=`v-settings-tab-${id}`;tab.dataset.settingsTab=id;
    tab.setAttribute('role','tab');tab.setAttribute('aria-controls',`v-settings-panel-${id}`);tabs.append(tab);
    const panel=element('section','v-settings-panel');panel.id=`v-settings-panel-${id}`;panel.dataset.settingsPanel=id;
    panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tab.id);body.append(panel);
  }
  const appearancePanel=body.querySelector('[data-settings-panel=appearance]');
  for(const child of [...settings.children])if(![heading,intro,campaignForm,disable].includes(child))appearancePanel.append(child);
  if(campaignForm)body.querySelector('[data-settings-panel=campaign]').append(campaignForm);
  const sessionPanel=body.querySelector('[data-settings-panel=session]');
  sessionPanel.append(element('p','v-settings-description',preview?'Anteprima delle funzioni di sessione. Nel modulo trovi gli inviti e i comandi di accesso di Foundry.':'Inviti e accesso alla sessione di gioco.'));
  sessionPanel.append(element('div','v-settings-session-actions'));
  if(disable)sessionPanel.append(disable);
  settings.replaceChildren(heading,intro,tabs,body);
  setSettingsTab(root,'appearance');
  return root;
}

export function setSettingsTab(root,id,focus=false){
  const settings=root.querySelector('.v-settings');
  const target=settings.querySelector(`[data-settings-tab="${id}"]`);
  if(!target)return;
  settings.dataset.section=id;
  for(const tab of settings.querySelectorAll('[data-settings-tab]')){
    const active=tab===target;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
  }
  for(const panel of settings.querySelectorAll('[data-settings-panel]'))panel.hidden=panel.dataset.settingsPanel!==id;
  settings.querySelector('.v-settings-body').scrollTop=0;
  if(focus)target.focus();
}

export function field(root, name) { return root.querySelector(`[data-field="${name}"]`); }

export function setText(root, name, value) { field(root, name).textContent = value ?? ''; }

export function setCampaign(root,title,tagline) {
  // Settings callbacks can arrive separately: update only the supplied field.
  if(title!==undefined){
    setText(root,'campaign-title',title);
    const heading=field(root,'campaign-title');heading.title=title;
    root.querySelector('.v-brand').dataset.long=String(title.length>70);
    root.querySelector('#v-campaign-title')?.setAttribute('placeholder',title);
    if(root.querySelector('#v-campaign-title'))root.querySelector('#v-campaign-title').value=title;
  }
  if(tagline!==undefined){
    setText(root,'campaign-tagline',tagline);
    if(root.querySelector('#v-campaign-tagline'))root.querySelector('#v-campaign-tagline').value=tagline;
  }
}

export function avatar(container, src, name) {
  container.replaceChildren();
  if (src) {
    const img = element('img');
    img.loading = 'lazy';
    img.src = src;
    img.alt = '';
    img.addEventListener('error', () => { container.textContent = (name || '?').slice(0, 1); }, { once: true });
    container.append(img);
  } else container.textContent = (name || '?').slice(0, 1);
}

export function partyRow({ name, subtitle, image, active, isGM, onClick }) {
  const row = element('button', `v-person${active ? ' is-online' : ''}${isGM ? ' is-gm' : ''}`);
  row.type = 'button';
  const portrait = element('span', 'v-avatar');
  avatar(portrait, image, name);
  const text = element('span', 'v-person-text');
  text.append(element('strong', '', name), element('small', '', subtitle));
  row.append(portrait, text, element('i', 'v-online-indicator'));
  row.setAttribute('aria-label', `${name} · ${subtitle}${active ? ' · online' : ''}`);
  row.addEventListener('click', onClick);
  return row;
}

export function sceneRow({ name, subtitle, image, active, onClick }) {
  const row = element('button', `v-scene-card${active ? ' is-active' : ''}`);
  row.type = 'button';
  row.setAttribute('aria-pressed', String(Boolean(active)));
  if (image) { const img = element('img'); img.src = image; img.alt = ''; row.append(img); }
  const text = element('span', 'v-scene-card-text');
  text.append(element('small', '', subtitle), element('strong', '', name));
  const marker = element('span', 'v-scene-marker');
  marker.innerHTML = icon(active ? 'check' : 'arrow');
  row.append(text, marker);
  row.addEventListener('click', onClick);
  return row;
}

export function messageCard({ name, time, text, flavor, total, formula, private: privateMessage, hidden, image, onClick }) {
  const card = element('article', `v-message${total !== undefined ? ' v-roll-message' : ''}${privateMessage ? ' v-whisper' : ''}`);
  const header = element('header', 'v-message-heading');
  if (image) { const portrait = element('span', 'v-message-avatar'); avatar(portrait, image, name); header.append(portrait); }
  header.append(element('strong', '', name), element('time', '', time));
  if (privateMessage) { const lock = element('span', 'v-private-mark'); lock.innerHTML = icon('lock'); lock.title = 'Messaggio riservato'; header.append(lock); }
  card.append(header);
  if (hidden) card.append(element('p', 'v-muted', 'Tiro riservato'));
  else if (total !== undefined) {
    card.append(element('p', 'v-roll-flavor', flavor || 'Tiro di dado'));
    const roll = element('div', 'v-roll-result');
    const die = element('span', 'v-roll-die'); die.innerHTML = icon('dice'); die.append(element('b', '', String(total)));
    const detail = element('span', 'v-roll-breakdown'); detail.append(element('span', 'v-eyebrow', 'RISULTATO'), element('span', '', formula || ''));
    roll.append(die, detail); card.append(roll);
  } else card.append(element('p', 'v-message-body', text || 'Messaggio senza testo'));
  if (onClick) {
    const action = element('button', 'v-message-open', 'Apri dettaglio del messaggio');
    action.type = 'button'; action.addEventListener('click', onClick); card.append(action);
  }
  return card;
}

export function applyAppearance(root, { palette, scale, vignette,background,accent }) {
  if (palette) root.dataset.palette = palette;
  if(background!==undefined)root.dataset.customBackground=themeColors({background}).background;
  if(accent!==undefined)root.dataset.customAccent=themeColors({accent}).customAccent;
  const colors=themeColors({palette:root.dataset.palette,background:root.dataset.customBackground||DEFAULT_BACKGROUND,accent:root.dataset.customAccent||DEFAULT_ACCENT});
  const properties={'--v-accent':colors.accent,'--v-accent-rgb':colors.accentRGB,'--v-bg-rgb':colors.bgRGB,'--v-ink':colors.background,'--v-text':colors.text,'--v-muted':colors.muted,'--v-faint':colors.faint};
  for(const [name,value]of Object.entries(properties)){if(root.dataset.palette==='custom')root.style.setProperty(name,value);else root.style.removeProperty(name);}
  root.querySelector('.v-custom-colors').hidden=root.dataset.palette!=='custom';
  root.querySelector('#v-background-color').value=colors.background;root.querySelector('#v-accent-color').value=colors.customAccent;
  setText(root,'background-hex',colors.background);setText(root,'accent-hex',colors.customAccent);
  if (scale !== undefined) {
    root.style.setProperty('--v-text-scale', String(scale));
    root.querySelector('#v-text-scale').value = scale;
    setText(root, 'scale-value', `${Math.round(scale * 100)}%`);
  }
  if (vignette !== undefined) {
    root.style.setProperty('--v-vignette', String(vignette));
    root.querySelector('#v-vignette').value = vignette;
    setText(root, 'vignette-value', `${Math.round(vignette * 100)}%`);
  }
  for (const button of root.querySelectorAll('.v-palette-options [data-palette]')) button.setAttribute('aria-pressed', String(button.dataset.palette === root.dataset.palette));
}

export function setMode(root, mode) {
  root.classList.toggle('is-tactical', mode === 'tactical');
  for (const button of root.querySelectorAll('.v-mode-switch [data-mode]')) {
    const active = button.dataset.mode === mode;
    button.classList.toggle('is-active', active); button.setAttribute('aria-pressed', String(active));
  }
}

export function wirePresentation(root, callbacks = {}) {
  const abort = new AbortController();
  const { signal } = abort;
  const brand=root.querySelector('.v-brand');
  const brandSize=new ResizeObserver(()=>root.style.setProperty('--v-brand-bottom',`${brand.getBoundingClientRect().bottom+18}px`));
  brandSize.observe(brand);
  let toastTimer;
  let lastFocus;
  const notify = (message, options = {}) => {
    const toast = root.querySelector('.v-toast'); toast.textContent = message; toast.hidden = false;
    toast.dataset.tone = options.tone || '';
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast.hidden = true; }, 3600);
  };
  const closeDialogs = () => { for (const d of root.querySelectorAll('dialog[open]')) d.close(); };
  function openDialog(dialog) { lastFocus = document.activeElement; closeDialogs(); dialog.showModal(); }
  function detail(title, content, kicker) {
    setText(root, 'detail-title', title); setText(root, 'detail-kicker', kicker || 'VESPER · CINEMATIC UI');
    const body = field(root, 'detail-body'); body.replaceChildren();
    body.append(typeof content === 'string' ? element('p', '', content) : content);
    openDialog(root.querySelector('.v-detail'));
  }
  const toggleRail = rail => {
    const hide = root.classList.toggle(`hide-${rail}`);
    root.querySelector(`.v-dock [data-action="${rail}"]`).setAttribute('aria-pressed', String(!hide));
  };
  function setTab(tab) {
    for (const button of root.querySelectorAll('.v-tabs [data-tab]')) {
      const active = button.dataset.tab === tab;
      button.classList.toggle('is-active', active); button.setAttribute('aria-selected', String(active)); button.tabIndex = active ? 0 : -1;
    }
    root.querySelector('#v-journal-pane').hidden = tab !== 'journal';
    root.querySelector('#v-notes-pane').hidden = tab !== 'notes';
  }
  const diceMenu = root.querySelector('.v-dice-menu');
  const diceButton = root.querySelector('.v-dock [data-action="dice"]');
  const rollForm = root.querySelector('.v-roll-form');
  const quantity = root.querySelector('#v-dice-count');
  const modifier = root.querySelector('#v-dice-modifier');
  const rollSubmit = root.querySelector('.v-roll-submit');
  let selectedDie = 20;
  let rolling = false;
  const readRoll = () => {
    const amount = quantity.valueAsNumber;
    const bonus = modifier.value === '' && !modifier.validity.badInput ? 0 : modifier.valueAsNumber;
    return { amount, bonus, formula: diceFormula(selectedDie, amount, bonus) };
  };
  function updateFormula() {
    try { setText(root, 'roll-formula', readRoll().formula.replace(/[+-]/g, ' $& ')); rollSubmit.disabled = rolling; }
    catch { setText(root, 'roll-formula', '—'); rollSubmit.disabled = true; }
  }
  function selectDie(sides) {
    if (!DICE_SIDES.includes(sides)) return;
    selectedDie = sides; setText(root, 'die-label', `D${sides}`);
    for (const button of root.querySelectorAll('.v-dice-types [data-die]')) button.setAttribute('aria-pressed', String(Number(button.dataset.die) === sides));
    updateFormula();
  }
  selectDie(Number(field(root, 'die-label').textContent.replace(/^D/i, '')));
  const closeDice = () => { const wasOpen = !diceMenu.hidden; diceMenu.hidden = true; diceButton.setAttribute('aria-expanded', 'false'); if (wasOpen) diceButton.focus(); };
  rollForm.addEventListener('input', updateFormula, { signal });
  rollForm.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeDice(); } }, { signal });
  rollForm.addEventListener('submit', async event => {
    event.preventDefault(); if (rolling || !rollForm.reportValidity()) return;
    try {
      const { amount, bonus } = readRoll(); rolling = true; updateFormula(); rollForm.setAttribute('aria-busy', 'true');
      await callbacks.roll?.(selectedDie, amount, bonus); closeDice();
    } catch (error) { notify(error.message || 'Impossibile eseguire il tiro.'); }
    finally { rolling = false; rollForm.removeAttribute('aria-busy'); updateFormula(); }
  }, { signal });
  root.addEventListener('click', async event => {
    if(event.target.closest('.v-native-chat-host'))return;
    const button = event.target.closest('button, a[data-action]');
    if (!button) return;
    if (button.matches('a')) event.preventDefault();
    if (button.dataset.settingsTab) {setSettingsTab(root,button.dataset.settingsTab);return;}
    if (button.dataset.tab) { setTab(button.dataset.tab); return; }
    if (button.dataset.mode) { setMode(root, button.dataset.mode); await callbacks.mode?.(button.dataset.mode); return; }
    if (button.dataset.palette) { applyAppearance(root, { palette: button.dataset.palette }); await callbacks.appearance?.('palette', button.dataset.palette); return; }
    if (button.dataset.die) { selectDie(Number(button.dataset.die)); return; }
    const action = button.dataset.action;
    switch (action) {
      case 'settings': openDialog(root.querySelector('.v-settings')); break;
      case 'close-dialog': closeDialogs(); break;
      case 'close-dice': closeDice(); break;
      case 'journal': case 'party': toggleRail(action); break;
      case 'immersion': closeDice(); root.classList.toggle('is-immersed'); break;
      case 'dice': {
        if (!diceMenu.hidden) closeDice();
        else { diceMenu.hidden = false; button.setAttribute('aria-expanded', 'true'); quantity.focus(); quantity.select(); }
        break;
      }
      case 'about': detail('L’arte di raccontare.', `Vesper è un’interfaccia cinematica per Foundry: la tua scena, una tipografia curata e lo spazio per immaginare. Versione ${VERSION}.`); break;
      default: if (action) await callbacks.action?.(action, { detail, notify, button });
    }
  }, { signal });
  root.querySelector('.v-settings-tabs').addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    const tabs=[...root.querySelectorAll('[data-settings-tab]')];const current=tabs.indexOf(event.target);if(current<0)return;
    event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(current+(event.key==='ArrowLeft'?-1:1)+tabs.length)%tabs.length;
    setSettingsTab(root,tabs[next].dataset.settingsTab,true);
  },{signal});
  root.querySelector('.v-tabs').addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault(); const tab = event.key === 'Home' ? 'journal' : event.key === 'End' ? 'notes' : (event.target.dataset.tab === 'journal' ? 'notes' : 'journal');
    setTab(tab); root.querySelector(`[data-tab="${tab}"]`).focus();
  }, { signal });
  for (const dialog of root.querySelectorAll('dialog')) {
    dialog.addEventListener('close', () => lastFocus?.isConnected && lastFocus.focus(), { signal });
    dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } }, { signal });
  }
  for (const [id, key] of [['v-text-scale','scale'],['v-vignette','vignette']]) root.querySelector(`#${id}`).addEventListener('input', event => {
    const value = Number(event.target.value); applyAppearance(root, { [key]: value }); callbacks.appearance?.(key, value);
  }, { signal });
  root.querySelector('.v-compose').addEventListener('submit', async event => {
    event.preventDefault(); const input = root.querySelector('#v-message'); const value = input.value.trim(); if (!value) return;
    const submit = root.querySelector('.v-compose button'); submit.disabled = true;
    try { await callbacks.message?.(value); input.value = ''; input.focus(); }
    catch (error) { notify(error.message || 'Impossibile inviare il messaggio.'); }
    finally { submit.disabled = false; }
  }, { signal });
  root.querySelector('#v-notes').addEventListener('input', event => callbacks.notes?.(event.target.value), { signal });
  for(const [id,key,property]of [['v-background-color','customBackground','background'],['v-accent-color','customAccent','accent']])root.querySelector(`#${id}`).addEventListener('change',async event=>{
    applyAppearance(root,{[property]:event.target.value});
    try{await callbacks.appearance?.(key,event.target.value);}catch(error){notify(error.message||'Impossibile salvare il colore.');}
  },{signal});
  root.querySelector('.v-campaign-settings')?.addEventListener('submit',async event=>{
    event.preventDefault();const button=event.target.querySelector('button');button.disabled=true;
    try {await callbacks.campaign?.({title:root.querySelector('#v-campaign-title').value.trim(),tagline:root.querySelector('#v-campaign-tagline').value.trim()});notify('Campagna aggiornata.');}
    catch(error){notify(error.message||'Impossibile salvare la campagna.');}finally{button.disabled=false;}
  },{signal});
  document.addEventListener('keydown', event => {
    if(event.target.closest('.v-native-chat-host'))return;
    if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.repeat) return;
    const target = event.target;
    if (target.closest('input, textarea, select, [contenteditable="true"]') || document.querySelector('dialog[open]')) return;
    if (event.key.toLowerCase() === 'h') { event.preventDefault(); root.classList.toggle('is-immersed'); }
    if (event.key === 'Escape') { closeDice(); root.classList.remove('is-immersed'); callbacks.escape?.(); }
  }, { signal });
  return { notify, detail, selectDie, dispose() { clearTimeout(toastTimer);closeDialogs();brandSize.disconnect();abort.abort(); } };
}
