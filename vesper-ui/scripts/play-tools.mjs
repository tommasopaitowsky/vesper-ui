import {element,icon} from './ui.mjs';

const TOOLS=[{id:'select',glyph:'cursor'},{id:'target',glyph:'target'},{id:'ruler',glyph:'ruler'}];

export function nativeToolSnapshot(controls,localize=value=>value){
  const control=controls?.controls?.tokens;if(!control||control.visible===false)return [];
  const tools=TOOLS.flatMap(({id,glyph})=>{
    const tool=control.tools?.[id];if(!tool||tool.visible===false||tool.button||tool.toggle)return [];
    return [{id,glyph,name:localize(tool.title)||id,active:controls.control?.name===control.name&&controls.tool?.name===tool.name}];
  });
  return tools.length?[{id:'tokens',tools}]:[];
}

export async function activateNativeTool(controls,control,tool,event){
  const available=nativeToolSnapshot(controls);
  if(!available.some(group=>group.id===control&&group.tools.some(item=>item.id===tool)))throw new Error('Questo strumento non è disponibile per il tuo utente.');
  await controls.activate({control,tool,event});
}

export function createPlayTools(root,{snapshot,activate,ready=()=>true,notify}){
  const abort=new AbortController();const {signal}=abort;
  const panel=element('nav','v-play-tools');panel.setAttribute('role','toolbar');panel.setAttribute('aria-label','Controlli token');root.append(panel);
  let busy=false;
  function refresh(){
    const groups=snapshot();const tactical=root.classList.contains('is-tactical');panel.hidden=!tactical||!groups.length;root.classList.toggle('has-play-tools',!panel.hidden);
    if(panel.hidden)return;
    const focus=document.activeElement?.dataset?.playTool;
    panel.replaceChildren();
    for(const group of groups)for(const tool of group.tools){
      const control=element('button','v-tool');control.type='button';control.dataset.playTool=`${group.id}:${tool.id}`;control.setAttribute('aria-pressed',String(tool.active));control.setAttribute('aria-label',tool.name);control.title=tool.name;control.disabled=busy||!ready();control.innerHTML=icon(tool.glyph);panel.append(control);
    }
    if(focus)panel.querySelector(`[data-play-tool="${CSS.escape(focus)}"]`)?.focus();
  }
  panel.addEventListener('click',async event=>{
    const button=event.target.closest('[data-play-tool]');if(!button||button.disabled||busy)return;
    const [control,tool]=button.dataset.playTool.split(':');busy=true;refresh();
    try{await activate(control,tool,event);}catch(error){notify?.(error.message||'Impossibile attivare lo strumento.');}finally{busy=false;refresh();}
  },{signal});
  refresh();return {refresh,dispose(){abort.abort();root.classList.remove('has-play-tools');panel.remove();}};
}
