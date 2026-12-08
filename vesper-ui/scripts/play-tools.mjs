import {element,icon} from './ui.mjs';

const GROUPS=[
  {keys:['tokens'],title:'Token e misure',tools:['select','target','ruler']},
  {keys:['templates','measure'],title:'Aree di effetto',tools:['select','circle','cone','rect','ray']},
  {keys:['drawings'],title:'Disegno',tools:['select','ellipse','rect','polygon','freehand','circle','cone','ray']}
];

export function nativeToolSnapshot(controls,localize=value=>value){
  if(!controls?.controls)return [];
  return GROUPS.flatMap(group=>group.keys.flatMap(key=>{
    const control=controls.controls[key];if(!control||control.visible===false)return [];
    const tools=group.tools.flatMap(name=>{
      const tool=control.tools?.[name];if(!tool||tool.visible===false||tool.button||tool.toggle)return [];
      return [{id:name,name:localize(tool.title)||name,icon:tool.icon,active:controls.control?.name===control.name&&controls.tool?.name===tool.name}];
    });
    return tools.length?[{id:key,name:group.title,tools}]:[];
  }));
}

export async function activateNativeTool(controls,control,tool,event){
  const available=nativeToolSnapshot(controls);
  if(!available.some(group=>group.id===control&&group.tools.some(item=>item.id===tool)))throw new Error('Questo strumento non è disponibile per il tuo utente.');
  await controls.activate({control,tool,event});
}

export function createPlayTools(root,{snapshot,activate,ready=()=>true,notify,storageKey}){
  const abort=new AbortController();const {signal}=abort;
  const panel=element('section','v-play-tools');panel.setAttribute('aria-label','Strumenti di gioco');
  panel.innerHTML=`<header class="v-tools-header"><span class="v-tools-grip" tabindex="0" role="button" aria-label="Sposta strumenti di gioco: trascina o usa le frecce">${icon('grid')}<span>Strumenti di gioco</span></span><button type="button" class="v-icon-button v-small" aria-label="Chiudi strumenti di gioco">${icon('close')}</button></header><div class="v-tools-body"></div>`;
  const body=panel.querySelector('.v-tools-body');const grip=panel.querySelector('.v-tools-grip');
  const button=element('button','v-icon-button v-tools-toggle');button.type='button';button.title='Strumenti di gioco';button.setAttribute('aria-label','Strumenti di gioco');button.setAttribute('aria-pressed','true');button.innerHTML=icon('grid');
  const dock=root.querySelector('.v-dock');dock.insertBefore(button,dock.querySelector('[data-action=native]'));root.append(panel);
  let shown=!matchMedia('(max-width:850px)').matches,busy=false,position,drag;
  try{const saved=JSON.parse(localStorage.getItem(storageKey)||'null');if(Number.isFinite(saved?.x)&&Number.isFinite(saved?.y))position=saved;}catch{/* Position is optional. */}
  function place(x,y){
    const box=panel.getBoundingClientRect();position={x:Math.max(8,Math.min(x,innerWidth-box.width-8)),y:Math.max(8,Math.min(y,innerHeight-box.height-8))};
    panel.style.left=`${position.x}px`;panel.style.top=`${position.y}px`;panel.style.bottom='auto';panel.style.transform='none';
  }
  function save(){try{if(storageKey&&position)localStorage.setItem(storageKey,JSON.stringify(position));}catch{/* Tools work without browser persistence. */}}
  function refresh(){
    const tactical=root.classList.contains('is-tactical');button.hidden=!tactical;panel.hidden=!tactical||!shown;button.setAttribute('aria-pressed',String(shown));
    if(panel.hidden)return;
    const focus=document.activeElement?.dataset?.playTool;
    body.replaceChildren();const groups=snapshot();
    for(const group of groups){
      const section=element('section','v-tools-group');section.append(element('h3','v-eyebrow',group.name));
      const list=element('div','v-tools-grid');
      for(const tool of group.tools){
        const control=element('button','v-tool');control.type='button';control.dataset.playTool=`${group.id}:${tool.id}`;control.setAttribute('aria-pressed',String(tool.active));control.title=tool.name;control.disabled=busy||!ready();
        const glyph=element('i');glyph.className=tool.icon||'fa-solid fa-crosshairs';glyph.setAttribute('aria-hidden','true');control.append(glyph,element('span','',tool.name));
        control.addEventListener('click',async event=>{if(busy)return;busy=true;refresh();try{await activate(group.id,tool.id,event);}catch(error){notify?.(error.message||'Impossibile attivare lo strumento.');}finally{busy=false;refresh();}},{signal});list.append(control);
      }
      section.append(list);body.append(section);
    }
    if(!groups.length||!ready())body.append(element('p','v-muted',ready()?'Nessuno strumento disponibile per questa scena.':'In attesa della mappa…'));
    if(position)place(position.x,position.y);
    if(focus)body.querySelector(`[data-play-tool="${CSS.escape(focus)}"]`)?.focus();
  }
  button.addEventListener('click',()=>{shown=!shown;refresh();},{signal});
  panel.querySelector('button').addEventListener('click',()=>{shown=false;refresh();button.focus();},{signal});
  grip.addEventListener('pointerdown',event=>{if(event.button!==0)return;const box=panel.getBoundingClientRect();drag={x:event.clientX-box.x,y:event.clientY-box.y};grip.setPointerCapture(event.pointerId);event.preventDefault();},{signal});
  grip.addEventListener('pointermove',event=>{if(drag)place(event.clientX-drag.x,event.clientY-drag.y);},{signal});
  const stop=()=>{if(drag){drag=undefined;save();}};grip.addEventListener('pointerup',stop,{signal});grip.addEventListener('pointercancel',stop,{signal});
  grip.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();const box=panel.getBoundingClientRect();place(box.x+(event.key==='ArrowRight'?10:event.key==='ArrowLeft'?-10:0),box.y+(event.key==='ArrowDown'?10:event.key==='ArrowUp'?-10:0));save();},{signal});
  window.addEventListener('resize',()=>{if(position&&!panel.hidden)place(position.x,position.y);},{signal});refresh();
  return {refresh,dispose(){abort.abort();panel.remove();button.remove();}};
}
