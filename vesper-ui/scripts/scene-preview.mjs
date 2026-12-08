import {element,icon} from './ui.mjs';

export function createScenePreview(root) {
  const dialog=element('dialog','v-dialog v-scene-preview');
  dialog.setAttribute('aria-label','Anteprima della scena');
  root.append(dialog);
  let focus;
  dialog.addEventListener('close',()=>focus?.isConnected&&focus.focus());
  function show({name,image,thumbnail,canActivate,onView,onActivate}) {
    focus=document.activeElement;dialog.replaceChildren();
    const heading=element('header','v-dialog-heading');
    const title=element('h2','',name);
    const close=element('button','v-icon-button');close.type='button';close.setAttribute('aria-label','Chiudi anteprima');close.innerHTML=icon('close');close.addEventListener('click',()=>dialog.close());heading.append(title,close);
    const media=element('div','v-scene-preview-media');
    if(image||thumbnail){
      const source=image||thumbnail;
      const asset=element(/\.(webm|mp4)(?:\?|$)/i.test(source)?'video':'img');asset.src=source;
      if(asset.tagName==='VIDEO'){asset.controls=true;asset.muted=true;}else{asset.alt=name;asset.addEventListener('error',()=>{if(thumbnail&&asset.getAttribute('src')!==thumbnail)asset.src=thumbnail;},{once:true});}
      media.append(asset);
    }else{media.innerHTML=icon('image');media.append(element('p','','Anteprima non disponibile. Puoi aprire la mappa.'));}
    const actions=element('div','v-scene-preview-actions');
    const action=(label,callback)=>{const button=element('button','v-roll-submit',label);button.type='button';button.addEventListener('click',async()=>{button.disabled=true;try{await callback();dialog.close();}catch(error){const message=element('p','v-muted',error.message||'Impossibile aprire la scena.');actions.append(message);}finally{button.disabled=false;}});return button;};
    actions.append(action('Apri mappa su questo schermo',onView));
    if(canActivate)actions.append(action('Mostra al gruppo',onActivate));
    dialog.append(heading,media,actions,element('p','v-muted','L’anteprima e l’apertura sul tuo schermo mantengono la vista degli altri giocatori.'));
    dialog.showModal();
  }
  return {show,dispose(){dialog.close();dialog.remove();}};
}
