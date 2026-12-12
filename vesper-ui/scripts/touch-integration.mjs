import {element} from './ui.mjs';

const ID='touch-vtt';
const OPTIONS=[
 ['gestureMode','Zoom e spostamento',{combined:'Due dita: zoom e spostamento',split:'Due dita: zoom · tre dita: spostamento',off:'Gesti disattivati'}],
 ['easyTarget','Bersagli al tocco',{off:'Selezione nativa',single:'Un bersaglio',multiple:'Più bersagli'}],
 ['directionalArrows','Rotazione token',{on:'Frecce nel menu del token',off:'Disattivata'}],
 ['measurementHud','Misura con tappe',{right:'Comandi a destra',left:'Comandi a sinistra',off:'Disattivata'}]
];
const NATIVE='vesper-ui';
const cached=new WeakMap();
const nativeKey=key=>`touch${key[0].toUpperCase()}${key.slice(1)}`;
export function registerTouchSettings(game,changed=()=>{}){
 const values=new Map();cached.set(game,values);
 for(const [key,label,choices]of [['enabled','Motore touch Vesper',{on:'Attivo nel profilo Tablet',off:'Disattivato'}],...OPTIONS]){
  const name=nativeKey(key),defaultValue={enabled:'on',gestureMode:'combined',easyTarget:'single',directionalArrows:'on',measurementHud:'right'}[key];
  const change=name=>value=>{values.set(name,value);changed();};
  game.settings.register(NATIVE,name,{name:label,hint:'Controlli touch autonomi di Vesper. Non richiedono TouchVTT.',scope:'client',config:true,type:String,choices,default:defaultValue,onChange:change(name)});
  game.settings.register(NATIVE,`${name}Override`,{name:`Touch · ${label} per tutti`,hint:'Il GM può imporre questa preferenza ai client. Automatico mantiene la scelta personale.',scope:'world',config:true,type:String,choices:{override_off:'Preferenza personale',...choices},default:'override_off',onChange:change(`${name}Override`)});
 }
}
function nativeState(game){
 const read=key=>cached.get(game)?.has(key)?cached.get(game).get(key):game.settings.get(NATIVE,key);
 const fields=[];
 for(const [key,label,choices]of [['enabled','Motore touch Vesper',{on:'Attivo nel profilo Tablet',off:'Disattivato'}],...OPTIONS]){
  const name=nativeKey(key);if(!game.settings.settings?.has(`${NATIVE}.${name}`))continue;
  const override=read(`${name}Override`),locked=override!==undefined&&override!=='override_off';
  fields.push({key,label,choices,locked,value:locked?override:read(name)});
 }
 return {backend:'native',active:true,enabled:fields.find(field=>field.key==='enabled')?.value==='on',version:'',verified:'14',fields};
}

export function touchState(game){
 const module=game.modules.get(ID),active=Boolean(module?.active),registry=game.settings.settings;
 if(!active)return nativeState(game);
 const fields=[];
 for(const [key,label,choices] of OPTIONS){
  const config=registry?.get(`${ID}.${key}`);if(!active||config?.scope!=='client')continue;
  const hasOverride=registry.has(`${ID}.${key}_override`);
  const override=hasOverride?game.settings.get(ID,`${key}_override`):'override_off';
  const locked=override!==undefined&&override!=='override_off';
  fields.push({key,label,choices:Object.fromEntries(Object.entries(choices).filter(([id])=>!config.choices||Object.hasOwn(config.choices,id))),locked,value:locked?override:game.settings.get(ID,key)});
 }
 const coreOverride=active&&registry?.has(`${ID}.core_override`)?game.settings.get(ID,'core_override'):'override_off';
 const core=coreOverride==='on'?true:coreOverride==='off'?false:active&&registry?.has(`${ID}.core`)?game.settings.get(ID,'core'):true;
 return {backend:'external',active,enabled:active&&core!==false,version:module?.version||'',verified:module?.compatibility?.verified||'',fields};
}

export async function setTouchPreference(game,key,value){
 const state=touchState(game),field=state.fields.find(field=>field.key===key);
 if(!field||field.locked||!Object.hasOwn(field.choices,value))throw new Error('Questa preferenza touch non è modificabile: controlla le impostazioni del GM.');
 return game.settings.set(state.backend==='native'?NATIVE:ID,state.backend==='native'?nativeKey(key):key,value);
}

/** Native Vesper preferences; keep the external bridge while TouchVTT is still active. */
export function createTouchPreferences(root,{snapshot,save,notify}){
 const abort=new AbortController();const {signal}=abort;
 const section=element('section','v-touch-preferences');
 const title=element('h3','','Comandi al tocco');const status=element('p','v-settings-description');
 const fields=element('div','v-touch-fields');const help=element('p','v-touch-help','Mappa: due dita per zoom e spostamento, secondo la preferenza scelta. Token: trascina per muovere, tieni premuto per il menu. Liste: scorri sui nomi e trascina dai ritratti.');
 section.append(title,status,fields,help);root.querySelector('[data-settings-panel=appearance]').append(section);
 let signature;
 function refresh(){
  const state=snapshot(),key=JSON.stringify(state);if(key===signature)return;signature=key;
  status.textContent=state.backend==='preview'?'Anteprima del layout Tablet. I gesti autonomi sono disponibili nel mondo Foundry.':state.backend==='native'?(state.enabled?'Gesti autonomi Vesper · attivi nel profilo Tablet. TouchVTT non è necessario.':'Motore touch Vesper disattivato. Il layout Tablet rimane disponibile.'):`TouchVTT ${state.version} è ancora attivo. Disattivalo in Gestione moduli e ricarica il mondo per usare i gesti autonomi Vesper. Un solo motore gestisce il tocco.`;
  if(state.backend==='external'&&state.verified)status.textContent+=` Compatibilità dichiarata da TouchVTT: ${state.verified}.`;
  fields.replaceChildren();help.hidden=!state.enabled;
  for(const field of state.fields){
   const label=element('label','v-touch-setting');const caption=element('span','',field.label+(field.locked?' · gestita dal GM':''));const select=element('select');select.setAttribute('aria-label',field.label);select.dataset.touchSetting=field.key;
   for(const [value,text] of Object.entries(field.choices)){const option=element('option','',text);option.value=value;select.append(option);}
   select.value=field.value;select.disabled=field.locked;
   select.addEventListener('change',async()=>{select.disabled=true;try{await save(field.key,select.value);}catch(error){notify?.(error.message);}finally{signature=undefined;refresh();}},{signal});
   label.append(caption,select);fields.append(label);
  }
 }
 root.addEventListener('click',event=>{if(!event.target.closest('.v-native-chat-host')&&event.target.closest('[data-action=settings]'))refresh();},{signal});
 refresh();return {refresh,dispose(){abort.abort();section.remove();}};
}

/** Preserve the actual TouchVTT utility buttons and restore their original parent. */
export function createTouchDock(root,host){
 let node,marker;
 function release(){if(!node)return;if(node.isConnected&&marker?.isConnected)marker.replaceWith(node);else marker?.remove();node=marker=undefined;}
 function refresh(enabled){
  const next=document.getElementById('touch-vtt-controls');
  if(!enabled){release();return;}
  if(node!==next){release();if(!next)return;node=next;marker=document.createComment('Vesper: TouchVTT controls');node.before(marker);}
  if(node.parentNode!==host)host.append(node);
 }
 return {refresh,dispose:release};
}

export function templateTouchTools(controls,localize=value=>value){
 const group=controls?.controls?.templates;if(!group||group.visible===false)return [];
 return Object.values(group.tools||{}).filter(tool=>tool.visible!==false&&!tool.button&&!tool.toggle).map(tool=>({control:group.name,tool:tool.name,label:localize(tool.title)||tool.name,active:controls.control?.name===group.name&&controls.tool?.name===tool.name}));
}

export async function activateTemplateTouchTool(controls,tool,event){
 const item=templateTouchTools(controls).find(item=>item.tool===tool);
 if(!item)throw new Error('Questo strumento non è disponibile per il tuo utente.');
 return controls.activate({control:item.control,tool:item.tool,event});
}
