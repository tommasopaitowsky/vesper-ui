import {element} from './ui.mjs';

/** Local GM navigation: the host supplies native availableLevels and Scene.view. */
export function createLevelPicker(root,{snapshot,view,notify}) {
  const abort=new AbortController();const {signal}=abort;
  const panel=element('section','v-level-picker');
  panel.setAttribute('aria-label','Livelli della mappa · vista GM');
  panel.innerHTML='<button type="button" class="v-level-step" data-level-step="-1" aria-label="Livello precedente" title="Livello precedente">‹</button><div class="v-level-choice"><label for="v-scene-level">LIVELLO · VISTA GM</label><select id="v-scene-level" aria-describedby="v-level-help"></select></div><button type="button" class="v-level-step" data-level-step="1" aria-label="Livello successivo" title="Livello successivo">›</button><span id="v-level-help" class="v-sr-only">Cambia il livello soltanto su questo schermo.</span>';
  root.append(panel);
  const select=panel.querySelector('select');
  const previous=panel.querySelector('[data-level-step="-1"]');
  const next=panel.querySelector('[data-level-step="1"]');
  let state,busy=false,disposed=false;

  function hide(){panel.hidden=true;root.classList.remove('has-levels');}
  function refresh(){
    if(disposed)return;
    state=snapshot();
    if(!state||state.levels.length<2){hide();return;}
    panel.hidden=false;root.classList.add('has-levels');
    const options=state.levels.map(level=>{const option=element('option','',level.name||'Livello senza nome');option.value=level.id;return option;});
    const index=state.levels.findIndex(level=>level.id===state.selected);
    if(index<0){const option=element('option','','Scegli livello');option.value='';option.disabled=true;options.unshift(option);}
    select.replaceChildren(...options);select.value=index<0?'':state.selected;
    select.title=state.levels[index]?.name||'Scegli il livello da visualizzare';
    select.disabled=busy;previous.disabled=busy||index<=0;next.disabled=busy||index===state.levels.length-1;
    panel.setAttribute('aria-busy',String(busy));
  }
  async function choose(id){
    if(busy||!id||id===state?.selected)return;
    const sceneId=state?.sceneId;
    busy=true;refresh();
    try{await view(sceneId,id);}
    catch(error){notify?.(error.message||'Impossibile aprire questo livello.');}
    finally{busy=false;refresh();}
  }
  select.addEventListener('change',()=>choose(select.value),{signal});
  for(const button of [previous,next])button.addEventListener('click',()=>{
    const index=state.levels.findIndex(level=>level.id===state.selected);
    const target=state.levels[index+Number(button.dataset.levelStep)];
    if(target)choose(target.id);
  },{signal});
  hide();refresh();
  return {refresh,hide,dispose(){disposed=true;abort.abort();hide();panel.remove();}};
}
