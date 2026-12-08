import {element,icon} from './ui.mjs';

const ACTIONS = [
  ['invite','Link d’invito','link','Indirizzi locali e Internet, copia dei link e verifica della connessione.'],
  ['logout','Logout','exit','Esci dal tuo account e torna alla schermata di accesso.'],
  ['setup','Torna alla configurazione','server','Termina il mondo per tutti e torna al setup di Foundry.']
];

export function sessionAvailability(game,foundry){
  const manager=(game.user.isGM||game.data?.isAdmin===true)&&!game.data?.demoMode;
  return {invite:manager&&typeof foundry.applications.sidebar?.apps?.InvitationLinks==='function',logout:typeof game.logOut==='function',setup:manager&&typeof game.shutDown==='function'};
}

/** Use the same entry points as the native v14 Settings sidebar. */
export function sessionCommand(game,foundry,action){
  if(!sessionAvailability(game,foundry)[action])throw new Error('Questa funzione non è disponibile per il tuo utente.');
  if(action==='invite')return new foundry.applications.sidebar.apps.InvitationLinks().render({force:true});
  if(action==='logout')return game.logOut();
  if(action==='setup')return game.shutDown();
}

export function createSessionActions(root,{available,command,beforeLeave,notify}) {
  const abort=new AbortController();const {signal}=abort;
  const bar=element('nav','v-session-actions');bar.setAttribute('aria-label','Accesso e sessione Foundry');
  const session=root.querySelector('.v-session');session.insertBefore(bar,session.querySelector('[data-action=settings]'));
  const settings=root.querySelector('.v-settings-session-actions');
  root.classList.add('has-session-actions');let busy=false;const buttons=[];
  function refresh(){
    const state=available();
    for(const [action,button] of buttons){button.hidden=!state[action];button.disabled=busy;}
  }
  async function run(action){
    if(busy)return;busy=true;refresh();
    try{
      if(!available()[action])throw new Error('Questa funzione non è disponibile per il tuo utente.');
      if(action!=='invite')await beforeLeave?.();
      if(!available()[action])throw new Error('I permessi sono cambiati. Riapri le impostazioni.');
      // Native windows must not remain behind Vesper's modal settings dialog.
      const dialog=root.querySelector('.v-settings');if(dialog.open)dialog.close();
      await command(action);
    }catch(error){notify?.(error.message || 'Impossibile completare l’operazione.');}
    finally{busy=false;refresh();}
  }
  for(const [action,label,glyph,description] of ACTIONS){
    for(const target of action==='invite'?[settings]:[bar,settings]){
      const compact=target===bar;
      const button=element('button',compact?'v-icon-button':'v-session-command');button.type='button';button.dataset.sessionAction=action;
      button.setAttribute('aria-label',label);button.title=description;button.innerHTML=icon(glyph);
      if(!compact){const text=element('span');text.append(element('strong','',label),element('small','',description));button.append(text);}
      target.append(button);buttons.push([action,button]);button.addEventListener('click',()=>run(action),{signal});
    }
  }
  refresh();
  return {refresh,dispose(){abort.abort();bar.remove();settings.replaceChildren();root.classList.remove('has-session-actions');}};
}
