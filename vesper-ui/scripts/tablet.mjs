import {element,icon} from './ui.mjs';
import {adaptDocumentDrag} from './document-drag.mjs';
import {createTouchDock} from './touch-integration.mjs';

export function tabletProfile(profile,{width,height,coarse,touchPoints}){
 if(profile==='tablet')return true;
 if(profile==='desktop')return false;
 return Boolean(coarse&&touchPoints>0&&Math.min(width,height)<=1280);
}

/** Layout coordinator; pointer handling belongs to the separate touch controller. */
export function createTabletLayout(root,adapter={}){
 const abort=new AbortController(),{signal}=abort;
 let profile=adapter.profile||'auto',enabled=false,frame,disposed=false,opener;
 const coarse=matchMedia('(pointer:coarse)');
 const dock=element('nav','v-tablet-dock');dock.setAttribute('aria-label','Comandi Tablet');
 const more=element('aside','v-tablet-menu v-tablet-drawer');more.setAttribute('aria-label','Altri comandi');
 const tools=element('aside','v-tablet-tools v-tablet-drawer');tools.setAttribute('aria-label','Controlli al tocco');
 const scene=element('aside','v-tablet-scene v-tablet-drawer');scene.setAttribute('aria-label','Mappa e livelli');
 const turn=element('button','v-tablet-turn');turn.type='button';turn.dataset.tabletAction='combat';turn.hidden=true;
 const map=element('button','v-icon-button v-tablet-map');map.type='button';map.dataset.tabletAction='scene';map.setAttribute('aria-label','Mappa e livelli');map.title='Mappa e livelli';map.innerHTML=icon('image');root.querySelector('.v-session').prepend(map);
 const panels={chat:root.querySelector('.v-journal'),party:root.querySelector('.v-party'),workspace:root.querySelector('.v-workspace'),more,tools,scene};
 const extras=[dock,more,tools,scene,turn,map],closes=[];
 const buttons=new Map();
 function actionButton(target,id,label,glyph,compact=false){
  const button=element('button',compact?'v-tablet-button':'v-tablet-command');button.type='button';button.dataset.tabletAction=id;button.setAttribute('aria-label',label);button.title=label;
  button.innerHTML=icon(glyph);button.append(element('span','',label));target.append(button);return button;
 }
 for(const [id,label,glyph] of [['character','Scheda','people'],['chat','Chat','chat'],['lore','Journal','book'],['dice','Dadi','dice'],['combat','Fight','swords'],['more','Altro','panel']])buttons.set(id,actionButton(dock,id,label,glyph,true));
 more.append(element('h2','','Il tuo tavolo'));
 for(const [id,label,glyph] of [['tools','Selezione, bersagli e misura','cursor'],['party','Personaggi e scene','people'],['library','Biblioteca tattica','library'],['notes','Appunti personali','book'],['audio','Playlist audio','audio'],['touch-prefs','Gesti e preferenze','settings']])actionButton(more,id,label,glyph);
 const pause=actionButton(more,'pause','Pausa / Riprendi','eye');
 tools.append(element('h2','','Controlli al tocco'),element('p','v-settings-description','Seleziona, scegli bersagli o misura. Vesper gestisce i gesti senza moduli aggiuntivi.'));
 const primaryHost=element('div','v-tablet-primary-tools'),templateHost=element('div','v-tablet-template-tools'),utilityHost=element('div','v-tablet-touch-host');
 tools.append(primaryHost,element('h3','','Aree'),templateHost,utilityHost);actionButton(tools,'touch-prefs','Preferenze dei gesti','settings');
 scene.append(element('h2','','Mappa e livelli'));
 const sceneHost=element('div','v-tablet-scene-host');scene.append(sceneHost);actionButton(scene,'scenes','Galleria delle scene','image');
 const sceneHelp=element('p','v-settings-description','Apri le mappe in anteprima. I comandi per il gruppo restano riservati al GM.');scene.append(sceneHelp);
 for(const [id,panel] of Object.entries(panels)){
  if(!panel)continue;
  const close=element('button','v-icon-button v-tablet-close');close.type='button';close.dataset.tabletAction='close';close.setAttribute('aria-label',`Chiudi ${panel.getAttribute('aria-label')||id}`);close.innerHTML=icon('close');panel.append(close);closes.push(close);
 }
 root.append(dock,more,tools,scene,turn);
 const label=element('label','v-layout-preference');label.innerHTML='<span>Layout del dispositivo</span><select aria-label="Layout del dispositivo"><option value="auto">Automatico</option><option value="desktop">Desktop</option><option value="tablet">Tablet</option></select><small>Il profilo Tablet include orientamento verticale e orizzontale. La scelta riguarda questo client.</small>';
 root.querySelector('[data-settings-panel=appearance]').prepend(label);extras.push(label);
 const select=label.querySelector('select');select.value=profile;
 const touchDock=createTouchDock(root,utilityHost);
 const portals=new Map();let toolSignature='';
 const windows=new Map();
 function fitWindow(app,node){
  if(!enabled||!(node instanceof HTMLElement)||root.contains(node)||!node.querySelector('.window-header')||node.matches('#touch-measurement-hud,#touch-measured-template-hud'))return;
  if(!windows.has(node))windows.set(node,{app,position:Object.fromEntries(['left','top','width','height'].filter(key=>Number.isFinite(app.position?.[key])).map(key=>[key,app.position[key]])),styles:Object.fromEntries(['left','top','width','height'].map(key=>[key,node.style[key]]))});
  const vv=window.visualViewport,w=vv?.width||innerWidth,h=vv?.height||innerHeight,x=vv?.offsetLeft||0,y=vv?.offsetTop||0,rect=node.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  const width=Math.min(rect.width,w-16),height=Math.min(rect.height,h-16),left=Math.max(x+8,Math.min(rect.left,x+w-width-8)),top=Math.max(y+8,Math.min(rect.top,y+h-height-8));
  if(Math.abs(rect.width-width)<1&&Math.abs(rect.height-height)<1&&Math.abs(rect.left-left)<1&&Math.abs(rect.top-top)<1)return;
  const desired={left,top,width,height};
  if(typeof app.setPosition==='function')app.setPosition(desired);else for(const [key,value]of Object.entries(desired))node.style[key]=`${value}px`;
 }
 function restoreWindows(){for(const [node,{app,position,styles}]of windows){if(!node.isConnected)continue;try{app.setPosition?.(position);}catch{/* The app may already be closing. */}Object.assign(node.style,styles);}windows.clear();}
 function portal(node,host){
  if(!node||portals.has(node))return;
  const marker=document.createComment('Vesper: Tablet position');node.before(marker);portals.set(node,marker);host.append(node);
 }
 function restore(){for(const [node,marker] of portals){if(node.isConnected&&marker.isConnected)marker.replaceWith(node);else marker.remove();}portals.clear();}
 function renderPanels(){
  const current=root.dataset.tabletPanel||'';
  for(const [id,panel] of Object.entries(panels))if(panel)panel.inert=enabled&&id!==current;
  for(const [id,button] of buttons){if(['chat','party','more','combat'].includes(id))button.setAttribute('aria-pressed',String(enabled&&(id==='combat'?current==='workspace'&&root.querySelector('.v-workspace')?.dataset.section==='combat':current===id)));}
 }
 function close(focus=true){root.dataset.tabletPanel='';adapter.closeStory?.();renderPanels();if(focus&&opener?.isConnected)opener.focus({preventScroll:true});}
 function open(id,trigger,toggle=true){
  if(!enabled)return;
  root.querySelector('.v-dice-menu').hidden=true;root.querySelector('.v-dock [data-action=dice]').setAttribute('aria-expanded','false');
  if(toggle&&root.dataset.tabletPanel===id){close();return;}
  opener=trigger||document.activeElement;root.dataset.tabletPanel=id;root.classList.remove('is-immersed');renderPanels();
  panels[id]?.querySelector('.v-tablet-close')?.focus({preventScroll:true});
 }
 async function library(tab){await adapter.library?.(tab);open('workspace',null,false);}
 function source(action){root.querySelector(action==='character'?'.v-player[data-action=character]':`.v-dock [data-action="${action}"]`)?.click();}
 async function run(action,trigger){
  try{
   if(['chat','party','more','tools','scene'].includes(action)){open(action,trigger);return;}
   if(action==='close'){close();return;}
   if(action==='combat'){if(root.dataset.tabletPanel==='workspace'&&root.querySelector('.v-workspace')?.dataset.section==='combat'){close();return;}await library('combat');return;}
   if(action==='lore'){if(root.dataset.tabletPanel==='workspace'&&root.querySelector('.v-workspace')?.dataset.section==='journal'){close();return;}await adapter.lore?.();open('workspace',trigger,false);return;}
   if(action==='library'){await library('actors');return;}
   if(action==='notes'){open('chat',trigger,false);root.querySelector('[data-tab=notes]').click();return;}
   if(action==='scenes'){open('party',trigger);root.querySelector('.v-scene-library').scrollIntoView({block:'nearest'});return;}
   if(action==='pause'){await adapter.pause?.();refresh();return;}
   if(action==='touch-prefs'){
    close(false);root.querySelector('.v-session [data-action=settings]').click();root.querySelector('[data-settings-tab=appearance]').click();root.querySelector('.v-touch-preferences')?.scrollIntoView({block:'start'});return;
   }
   close(false);source(action);
  }catch(error){adapter.notify?.(error.message||'Impossibile aprire il comando.');}
 }
 root.addEventListener('click',event=>{
  if(!enabled||event.target.closest('.v-native-chat-host'))return;
  const button=event.target.closest('[data-tablet-action]');
  if(button){event.preventDefault();event.stopImmediatePropagation();run(button.dataset.tabletAction,button);return;}
  const action=event.target.closest('[data-action]')?.dataset.action;
  if(event.target.closest('[data-mode]'))close(false);
  if(action==='settings')close(false);
  if(['journal','party','lore','scenes','native'].includes(action)){
   event.preventDefault();event.stopImmediatePropagation();run(({journal:'chat',native:'library'})[action]||action,event.target.closest('button'));
  }
 },{capture:true,signal});
 document.addEventListener('pointerdown',event=>{if(enabled&&root.dataset.tabletPanel&&!root.contains(event.target)&&!event.target.closest('.application,.app,[role=dialog]'))close(false);},{signal});
 document.addEventListener('drop',event=>{if(enabled&&!root.contains(event.target))close(false);},{signal});
 select.addEventListener('change',async()=>{const value=select.value;try{await adapter.saveProfile?.(value);setProfile(value);}catch(error){select.value=profile;adapter.notify?.(error.message);}},{signal});
 function refresh(){
  if(disposed)return;
  if(enabled){
   portal(root.querySelector('.v-play-tools'),primaryHost);
   portal(root.querySelector('.v-level-picker'),sceneHost);
   portal(root.querySelector('.v-scene-actions'),sceneHost);
  }
  for(const row of root.querySelectorAll('.v-draggable'))adaptDocumentDrag(row,enabled);
  touchDock.refresh(enabled);
  const encounter=adapter.combat?.();buttons.get('combat').hidden=!encounter;
  turn.hidden=!encounter;
  if(encounter){const text=encounter.started?`Round ${encounter.round} · ${encounter.currentName||'Turno in corso'}`:'Combattimento · preparazione';if(turn.textContent!==text)turn.textContent=text;turn.setAttribute('aria-label',`Apri combattimento · ${text}`);}
  const gm=adapter.isGM?.();pause.hidden=!gm;pause.setAttribute('aria-pressed',String(Boolean(adapter.paused?.())));const pauseText=adapter.paused?.()?'Riprendi il gioco':'Metti in pausa';if(pause.querySelector('span').textContent!==pauseText)pause.querySelector('span').textContent=pauseText;
  const toolItems=adapter.templateTools?.()||[],signature=JSON.stringify(toolItems);
  if(signature!==toolSignature){
   toolSignature=signature;templateHost.replaceChildren();
   for(const tool of toolItems){const button=element('button','v-combat-command',tool.label);button.type='button';button.setAttribute('aria-pressed',String(tool.active));button.addEventListener('click',async event=>{button.disabled=true;try{await adapter.activateTemplate?.(tool.tool,event);close(false);}catch(error){adapter.notify?.(error.message);}finally{button.disabled=false;}},{signal});templateHost.append(button);}
   if(!toolItems.length)templateHost.append(element('p','v-settings-description','Nessuno strumento area disponibile per questo utente.'));
  }
  renderPanels();
  adapter.changed?.(enabled);
 }
 function setProfile(value){profile=['auto','desktop','tablet'].includes(value)?value:'auto';select.value=profile;resize();}
 function resize(){
  const next=tabletProfile(profile,{width:innerWidth,height:innerHeight,coarse:coarse.matches,touchPoints:navigator.maxTouchPoints});
  if(next!==enabled){
   enabled=next;root.classList.toggle('is-tablet',enabled);document.body.classList.toggle('vesper-tablet',enabled);root.dataset.tabletPanel='';
   if(!enabled){restore();touchDock.refresh(false);restoreWindows();}
   renderPanels();
  }
  const vv=window.visualViewport;root.style.setProperty('--v-tablet-height',`${Math.round(vv?.height||innerHeight)}px`);root.style.setProperty('--v-tablet-top',`${Math.round(vv?.offsetTop||0)}px`);
  if(enabled){document.body.style.setProperty('--vesper-tablet-height',`${Math.round(vv?.height||innerHeight)}px`);adapter.fitWindows?.();}else document.body.style.removeProperty('--vesper-tablet-height');
  refresh();
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=undefined;refresh();});}
 const observer=new MutationObserver(schedule);observer.observe(root,{childList:true,subtree:true});
 // TouchVTT may replace its utility bar after a setting or native controls render.
 const external=new MutationObserver(records=>{if(records.some(record=>[...record.addedNodes].some(node=>node instanceof HTMLElement&&(node.id==='touch-vtt-controls'||node.querySelector('#touch-vtt-controls')))))schedule();});external.observe(document.body,{childList:true,subtree:true});
 window.addEventListener('resize',resize,{signal});coarse.addEventListener('change',resize,{signal});window.visualViewport?.addEventListener('resize',resize,{signal});window.visualViewport?.addEventListener('scroll',resize,{signal});
 resize();
 return {setProfile,refresh,close,open,fitWindow,get active(){return enabled;},dispose(){disposed=true;abort.abort();observer.disconnect();external.disconnect();if(frame)cancelAnimationFrame(frame);restore();restoreWindows();touchDock.dispose();for(const row of root.querySelectorAll('.v-draggable'))adaptDocumentDrag(row,false);for(const panel of Object.values(panels))if(panel)panel.inert=false;for(const node of [...extras,...closes])node.remove();root.classList.remove('is-tablet');delete root.dataset.tabletPanel;document.body.classList.remove('vesper-tablet');document.body.style.removeProperty('--vesper-tablet-height');}};
}
