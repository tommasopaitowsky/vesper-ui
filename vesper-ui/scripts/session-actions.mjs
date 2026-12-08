import {element,icon} from './ui.mjs';

const ACTIONS = [
  ['invite','Link d’invito','link'],
  ['logout','Logout','exit'],
  ['setup','Torna alla configurazione','server']
];

/** v14 MainMenu.items contains the native actions enabled for the current user. */
export function nativeSessionItem(menu,action) {
  const pattern={invite:/invit/i,logout:/logout/i,setup:/setup/i}[action];
  if(!pattern)return;
  return Object.entries(menu?.items || {}).find(([key,item]) => {
    const name=`${key} ${item.label || ''}`.replace(/[^a-z]/gi,'');
    return pattern.test(name) && typeof item.onClick==='function' && item.enabled!==false &&
      (typeof item.enabled!=='function' || item.enabled());
  })?.[1];
}

export function createSessionActions(root,{menu,isGM,beforeLeave,notify}) {
  const abort=new AbortController();const {signal}=abort;
  const bar=element('nav','v-session-actions');bar.setAttribute('aria-label','Accesso e sessione Foundry');
  const session=root.querySelector('.v-session');session.insertBefore(bar,session.querySelector('[data-action=settings]'));
  root.classList.add('has-session-actions');let busy=false;
  const buttons=new Map();
  function available(action){return (action!=='setup'||isGM()) && nativeSessionItem(menu(),action);}
  function refresh(){
    for(const [action,button] of buttons){button.hidden=!available(action);button.disabled=busy;}
  }
  for(const [action,label,glyph] of ACTIONS){
    const button=element('button','v-icon-button');button.type='button';button.setAttribute('aria-label',label);
    button.title=action==='setup'?'Termina il mondo e torna alla configurazione':label;button.innerHTML=icon(glyph);bar.append(button);buttons.set(action,button);
    button.addEventListener('click',async event=>{
      if(busy)return;
      busy=true;refresh();
      try{
        if(!available(action))throw new Error('Questa funzione non è disponibile per il tuo utente.');
        if(action!=='invite')await beforeLeave?.();
        const item=available(action);
        if(!item)throw new Error('I permessi sono cambiati. Riapri il menu della sessione.');
        // Preserve Foundry's own invitation dialog, logout, setup confirmation and routes.
        await item.onClick(event);
      }catch(error){notify?.(error.message || 'Impossibile completare l’operazione.');}
      finally{busy=false;refresh();}
    },{signal});
  }
  refresh();
  return {refresh,dispose(){abort.abort();bar.remove();root.classList.remove('has-session-actions');}};
}
