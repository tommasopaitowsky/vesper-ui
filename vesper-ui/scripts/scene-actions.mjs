import {element,icon} from './ui.mjs';

/** Use native v14 Scene APIs; local scene viewing never activates or pulls users. */
export async function sceneCommand(game,canvas,action,sceneId){
  if(!game.user.isGM)throw new Error('Questi comandi sono riservati al GM.');
  const scene=canvas.scene;
  if(!scene||canvas.ready===false||scene.id!==sceneId)throw new Error('La scena è cambiata. Usa i comandi della mappa corrente.');
  const viewOptions=canvas.level?.id?{level:canvas.level.id}:{};
  if(action==='activate')return scene.activate({viewOptions});
  if(action==='pull')return scene.pullUsers(game.users,viewOptions);
  throw new Error('Comando di scena non disponibile.');
}

export function createSceneActions(root,{snapshot,command,notify}){
  const abort=new AbortController();const {signal}=abort;
  const title=root.querySelector('[data-field=scene-title]');const row=element('div','v-scene-title-row');title.before(row);row.append(title);
  const controls=element('nav','v-scene-actions');controls.setAttribute('aria-label','Comandi GM della scena');
  const status=element('span','v-scene-status');
  const activate=element('button','v-icon-button v-small');activate.type='button';activate.setAttribute('aria-label','Attiva scena');activate.innerHTML=icon('image');
  const pull=element('button','v-icon-button v-small');pull.type='button';pull.setAttribute('aria-label','Richiama tutti');pull.title='Richiama tutti (Pull everyone) alla scena e al livello visualizzati';pull.innerHTML=icon('pull');
  controls.append(status,activate,pull);row.append(controls);let state,busy=false;
  function refresh(){
    state=snapshot();controls.hidden=!state;
    if(!state)return;
    status.textContent=state.active?'Attiva':'Anteprima GM';status.title=state.active?'Scena attiva per il gruppo':'Anteprima locale del GM';status.dataset.active=String(state.active);
    activate.disabled=busy||state.active||!state.ready;activate.title=state.active?'Questa scena è già attiva':'Attiva questa scena per il gruppo';activate.classList.toggle('is-active',state.active);
    pull.disabled=busy||!state.ready;
  }
  async function run(action){if(busy||!state)return;const id=state.sceneId;busy=true;refresh();try{await command(action,id);}catch(error){notify?.(error.message||'Impossibile eseguire il comando della scena.');}finally{busy=false;refresh();}}
  activate.addEventListener('click',()=>run('activate'),{signal});pull.addEventListener('click',()=>run('pull'),{signal});refresh();
  return {refresh,dispose(){abort.abort();row.replaceWith(title);controls.remove();}};
}
